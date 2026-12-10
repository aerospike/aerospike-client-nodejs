// *****************************************************************************
// Copyright 2026 Aerospike, Inc.
//
// Licensed under the Apache License, Version 2.0 (the "License")
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
// *****************************************************************************

'use strict'

/* global describe, it, before, after */

// Every kind of command over TLS 1.3, against a server that allows only TLS
// 1.3. The client runs commands on three paths, each with its own connections:
// the async commands on the event loop, the sync commands on libuv worker
// threads (batchGet, batchRemove, query foreach, info), and cluster tending.

import type { Client } from '../../lib/aerospike.js'

import { expect } from 'chai'
import * as Aerospike from '../../lib/aerospike.js'
import * as helper from '../test_helper.ts'
import { clientConfig, skipUnlessProxyUsable, testNodeAddress, tlsConfig } from './helpers.ts'
import { TlsProxy } from './proxy.ts'

const { operations: op, batchType } = Aerospike

describe('Commands over TLS 1.3', function () {
  this.timeout(30000)
  skipUnlessProxyUsable(this)

  // Ten records the read tests find, and a set for the write tests.
  const set = `tls_commands_${process.pid}`
  const writeSet = `${set}_writes`
  const key = (id: number) => new Aerospike.Key(helper.namespace, set, id)
  const writeKey = (id: number) => new Aerospike.Key(helper.namespace, writeSet, id)
  let proxy: TlsProxy
  let client: Client

  before(async function () {
    proxy = await TlsProxy.start(testNodeAddress(), { minVersion: 'TLSv1.3', maxVersion: 'TLSv1.3' })
    client = Aerospike.client(clientConfig([proxy.host], tlsConfig()))
    await client.connect()
    for (let i = 0; i < 10; i++) {
      await client.put(key(i), { i })
    }
  })

  after(async function () {
    client?.close()
    await helper.client.truncate(helper.namespace, set, 0)
    await helper.client.truncate(helper.namespace, writeSet, 0)
    await proxy?.close()
  })

  it('runs single-record commands', async function () {
    await client.put(writeKey(100), { a: 1 })
    expect((await client.get(writeKey(100))).bins).to.deep.equal({ a: 1 })
    expect(await client.exists(writeKey(100))).to.equal(true)
    expect((await client.select(writeKey(100), ['a'])).bins).to.deep.equal({ a: 1 })
    expect((await client.operate(writeKey(100), [op.incr('a', 1), op.read('a')])).bins).to.deep.equal({ a: 2 })
    expect((await client.remove(writeKey(100))).key).to.equal(100)
    expect(await client.exists(writeKey(100))).to.equal(false)
  })

  it('runs async batch commands', async function () {
    const reads = await client.batchRead([0, 1].map(i => ({ type: batchType.BATCH_READ, key: key(i), readAllBins: true })))
    expect(reads.map(r => r.record.bins)).to.deep.equal([{ i: 0 }, { i: 1 }])
    const writes = await client.batchWrite([{ type: batchType.BATCH_WRITE, key: writeKey(200), ops: [op.write('w', 1)] }])
    expect(writes.map(r => r.status)).to.deep.equal([Aerospike.status.OK])
    expect((await client.get(writeKey(200))).bins).to.deep.equal({ w: 1 })
  })

  it('runs sync batch commands on worker threads', async function () {
    expect((await client.batchGet([key(0), key(1)])).map(r => r.record.bins)).to.deep.equal([{ i: 0 }, { i: 1 }])
    expect((await client.batchExists([key(0), key(999)])).map(r => r.status)).to.deep.equal([Aerospike.status.OK, Aerospike.status.ERR_RECORD_NOT_FOUND])
    // At runtime the bins are on record.bins, as for batchGet.
    const selected: any[] = await client.batchSelect([key(2)], ['i'])
    expect(selected.map(r => r.record.bins)).to.deep.equal([{ i: 2 }])
    await client.put(writeKey(300), { r: 1 })
    expect((await client.batchRemove([writeKey(300)])).map(r => r.status)).to.deep.equal([Aerospike.status.OK])
    expect(await client.exists(writeKey(300))).to.equal(false)
  })

  it('runs queries and scans', async function () {
    const query = await client.query(helper.namespace, set).results()
    expect(query.map(r => Number(r.bins.i)).sort((a, b) => a - b)).to.deep.equal([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
    const scan = await client.scan(helper.namespace, set).results()
    expect(scan.length).to.equal(10)
    const streamed: number[] = await new Promise((resolve, reject) => {
      const found: number[] = []
      const stream = client.query(helper.namespace, set).foreach()
      stream.on('data', record => found.push(Number(record.bins.i)))
      stream.on('error', reject)
      stream.on('end', () => resolve(found))
    })
    expect(streamed.length).to.equal(10)
  })

  it('runs info commands', async function () {
    expect(await client.infoAny('build')).to.match(/^build\t\d/)
    expect((await client.infoAll('status')).length).to.equal(1)
  })

  it('uses TLS 1.3 on every connection', async function () {
    // A command on each path, whatever ran before: async, then sync.
    await client.get(key(0))
    await client.batchGet([key(0)])
    const sessions = await proxy.sessions()
    expect(sessions.length).to.be.at.least(3)
    expect(sessions.map(s => s.protocol)).to.deep.equal(sessions.map(() => 'TLSv1.3'))
  })
})
