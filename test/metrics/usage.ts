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

/* eslint-env mocha */
/* global expect */

import { expect } from 'chai';
import * as Aerospike from '../../lib/aerospike.js';
import type { Client as Cli, Key as K } from '../../lib/aerospike.js';
import * as helper from '../test_helper.ts';
import { clientConfig, snapshotOf, USAGE_CONFIG } from './helpers.ts';

// Seven methods run on a worker thread through a synchronous C function. They
// must count as deferred calls, never as blocking.
describe('metrics usage counters', function () {
  this.timeout(40000)

  let client: Cli
  const testSet = 'test/metrics/usage'
  const keys: K[] = [0, 1, 2, 3, 4].map(i => new Aerospike.Key(helper.namespace, testSet, 'usage/' + i))

  // What one call adds to the three usage counters.
  async function countsOf (call: () => Promise<unknown>) {
    const before = await snapshotOf(client)
    let error: any = null
    let result: any
    try {
      result = await call()
    } catch (e) {
      error = e
    }
    const after = await snapshotOf(client)
    return {
      error,
      result,
      deferred: Number(after.apiDeferred) - Number(before.apiDeferred),
      blocking: Number(after.apiBlocking) - Number(before.apiBlocking),
      background: Number(after.apiBackground) - Number(before.apiBackground)
    }
  }

  // The call succeeded and counted once, as deferred.
  async function expectOneDeferred (call: () => Promise<unknown>) {
    const counts = await countsOf(call)
    if (counts.error) throw counts.error
    expect(counts.deferred, 'apiDeferred').to.equal(1)
    expect(counts.blocking, 'apiBlocking').to.equal(0)
    expect(counts.background, 'apiBackground').to.equal(0)
  }

  // query.foreach(), with a stream UDF when a module is given.
  function foreach (ns: string, set: string, udfModule?: string): Promise<unknown[]> {
    return new Promise((resolve, reject) => {
      const query = client.query(ns, set)
      if (udfModule) query.setUdf(udfModule, 'count')
      const results: unknown[] = []
      const stream = query.foreach()
      stream.on('data', (value: unknown) => results.push(value))
      stream.on('error', reject)
      stream.on('end', () => resolve(results))
    })
  }

  before(async function () {
    await helper.udf.register('udf.lua')
    client = await Aerospike.connect(clientConfig(USAGE_CONFIG))
    for (const key of keys) {
      await client.put(key, { i: 1 })
    }
    const snapshot = await snapshotOf(client)
    expect(snapshot.metricsEnabled, 'metrics are enabled by the config file').to.equal(true)
    expect(snapshot.usageMetricsEnabled, 'usage metrics are enabled by the config file').to.equal(true)
  })

  after(async function () {
    if (client) {
      for (const key of keys) {
        await client.remove(key).catch(() => {})
      }
      await client.close()
    }
    await helper.udf.remove('udf.lua')
  })

  context('the seven calls that run on a worker thread', function () {
    it('counts batchGet() as deferred', async function () {
      await expectOneDeferred(() => client.batchGet(keys))
    })

    it('counts batchSelect() as deferred', async function () {
      await expectOneDeferred(() => client.batchSelect(keys, ['i']))
    })

    it('counts batchExists() as deferred', async function () {
      await expectOneDeferred(() => client.batchExists(keys))
    })

    it('counts batchApply() as deferred', async function () {
      await expectOneDeferred(() => client.batchApply(keys, { module: 'udf', funcname: 'withoutArguments' }))
    })

    it('counts a stream UDF query through query.apply() as deferred', async function () {
      await expectOneDeferred(() => client.query(helper.namespace, testSet).apply('udf', 'count'))
    })

    it('counts a stream UDF query through query.foreach() as deferred', async function () {
      await expectOneDeferred(() => foreach(helper.namespace, testSet, 'udf'))
    })

    it('counts the callback form like the promise form', async function () {
      await expectOneDeferred(() => new Promise<void>((resolve, reject) => {
        client.batchGet(keys, (error?: Error) => error ? reject(error) : resolve())
      }))
    })

    it('counts each of several calls made at once', async function () {
      const counts = await countsOf(() => Promise.all([
        client.batchGet(keys), client.batchExists(keys), client.batchSelect(keys, ['i']), client.batchGet(keys)
      ]))
      if (counts.error) throw counts.error
      expect(counts.deferred, 'apiDeferred').to.equal(4)
      expect(counts.blocking, 'apiBlocking').to.equal(0)
    })

    // Last: it removes the records the other calls read.
    it('counts batchRemove() as deferred', async function () {
      await expectOneDeferred(() => client.batchRemove(keys))
    })
  })

  context('a call that the cluster layer accepts and that then fails', function () {
    const unknownNs = 'nosuchns'
    const badKeys: K[] = [0, 1].map(i => new Aerospike.Key(unknownNs, testSet, 'usage/' + i))

    const missingKeys: K[] = [0, 1].map(i => new Aerospike.Key(helper.namespace, testSet, 'usage/missing/' + i))

    function expectCountedOnce (counts: { deferred: number, blocking: number, background: number }) {
      expect(counts.deferred, 'apiDeferred').to.equal(1)
      expect(counts.blocking, 'apiBlocking').to.equal(0)
      expect(counts.background, 'apiBackground').to.equal(0)
    }

    // The client finds no partitions for the namespace and sends nothing.
    it('counts each batch call that fails in the client on an unknown namespace', async function () {
      const calls = [
        () => client.batchGet(badKeys),
        () => client.batchSelect(badKeys, ['i']),
        () => client.batchExists(badKeys),
        () => client.batchApply(badKeys, { module: 'udf', funcname: 'withoutArguments' }),
        () => client.batchRemove(badKeys)
      ]
      for (const call of calls) {
        const counts = await countsOf(call)
        expect(counts.error, 'the call fails').to.be.instanceof(Error)
        expect(counts.error.code).to.equal(Aerospike.status.BATCH_FAILED)
        expectCountedOnce(counts)
      }
    })

    it('counts each batch call whose records the server does not find', async function () {
      const calls = [
        () => client.batchGet(missingKeys),
        () => client.batchSelect(missingKeys, ['i']),
        () => client.batchExists(missingKeys),
        () => client.batchRemove(missingKeys)
      ]
      for (const call of calls) {
        const counts = await countsOf(call)
        if (counts.error) throw counts.error
        expect(counts.result.map((record: any) => record.status)).to.eql(
          missingKeys.map(() => Aerospike.status.ERR_RECORD_NOT_FOUND))
        expectCountedOnce(counts)
      }
    })

    it('counts a batchApply() that the server fails for every record', async function () {
      const counts = await countsOf(() => client.batchApply(keys, { module: 'nosuchmodule', funcname: 'none' }))
      expect(counts.error, 'the call fails').to.be.instanceof(Error)
      expect(counts.error.code).to.equal(Aerospike.status.BATCH_FAILED)
      expectCountedOnce(counts)
    })

    it('counts a query.foreach() whose UDF module does not exist', async function () {
      const counts = await countsOf(() => foreach(helper.namespace, testSet, 'nosuchmodule'))
      expect(counts.error, 'the query fails').to.be.instanceof(Error)
      expect(counts.error.code).to.equal(Aerospike.status.ERR_UDF)
      expect(counts.deferred, 'apiDeferred').to.equal(1)
      expect(counts.blocking, 'apiBlocking').to.equal(0)
    })

    it('counts a query.apply() whose UDF module does not exist', async function () {
      const counts = await countsOf(() => client.query(helper.namespace, testSet).apply('nosuchmodule', 'count'))
      expect(counts.error, 'the query fails').to.be.instanceof(Error)
      expect(counts.error.code).to.equal(Aerospike.status.ERR_UDF)
      expect(counts.deferred, 'apiDeferred').to.equal(1)
      expect(counts.blocking, 'apiBlocking').to.equal(0)
    })
  })

  context('a call that fails validation before it reaches the cluster layer', function () {
    async function expectNotCounted (call: () => Promise<unknown>) {
      const counts = await countsOf(async () => call())
      expect(counts.error, 'the call fails').to.be.instanceof(Error)
      expect(counts.deferred, 'apiDeferred').to.equal(0)
      expect(counts.blocking, 'apiBlocking').to.equal(0)
      expect(counts.background, 'apiBackground').to.equal(0)
    }

    const notAKey = { not: 'a key' }
    // A key that is not a key, alone and at the start, middle and end of an array.
    const badKeyArrays: any[] = [
      [notAKey],
      [notAKey, keys[0], keys[1]],
      [keys[0], notAKey, keys[1]],
      [keys[0], keys[1], notAKey]
    ]

    it('does not count a batch call whose keys are not an array', async function () {
      await expectNotCounted(() => client.batchGet('not an array' as any))
    })

    it('rejects and does not count any batch call with a key that is not a key', async function () {
      for (const notKeys of badKeyArrays) {
        await expectNotCounted(() => client.batchGet(notKeys))
        await expectNotCounted(() => client.batchSelect(notKeys, ['i']))
        await expectNotCounted(() => client.batchExists(notKeys))
        await expectNotCounted(() => client.batchApply(notKeys, { module: 'udf', funcname: 'withoutArguments' }))
        await expectNotCounted(() => client.batchRemove(notKeys))
      }
    })
  })

  context('other calls', function () {
    const key = new Aerospike.Key(helper.namespace, testSet, 'usage/other')

    it('counts single-record, batchRead(), batchWrite() and plain query calls as deferred', async function () {
      const read = [{ type: Aerospike.batchType.BATCH_READ, key, readAllBins: true }]
      await expectOneDeferred(() => client.put(key, { i: 1 }))
      await expectOneDeferred(() => client.get(key))
      await expectOneDeferred(() => client.exists(key))
      await expectOneDeferred(() => client.select(key, ['i']))
      await expectOneDeferred(() => client.operate(key, [Aerospike.operations.read('i')]))
      await expectOneDeferred(() => client.apply(key, { module: 'udf', funcname: 'withoutArguments' }))
      await expectOneDeferred(() => client.batchRead(read))
      await expectOneDeferred(() => client.batchWrite(read))
      await expectOneDeferred(() => foreach(helper.namespace, testSet))
      await expectOneDeferred(() => client.remove(key))
    })

    it('counts a background query as background', async function () {
      const counts = await countsOf(() => client.query(helper.namespace, testSet).background('udf', 'noop'))
      if (counts.error) throw counts.error
      expect(counts.background, 'apiBackground').to.equal(1)
      expect(counts.deferred, 'apiDeferred').to.equal(0)
      expect(counts.blocking, 'apiBlocking').to.equal(0)
    })

    it('does not count metricsSnapshot() itself, or an info call', async function () {
      const counts = await countsOf(async () => {
        await client.metricsSnapshot()
        await client.infoAny('build')
      })
      if (counts.error) throw counts.error
      expect(counts.deferred, 'apiDeferred').to.equal(0)
      expect(counts.blocking, 'apiBlocking').to.equal(0)
      expect(counts.background, 'apiBackground').to.equal(0)
    })
  })

  context('with usage metrics off', function () {
    it('leaves the counters at zero', async function () {
      const plain: Cli = await Aerospike.connect(clientConfig())
      try {
        await plain.batchExists(keys)
        const snapshot = await snapshotOf(plain)
        expect(snapshot.usageMetricsEnabled).to.equal(false)
        expect(Number(snapshot.apiDeferred)).to.equal(0)
        expect(Number(snapshot.apiBlocking)).to.equal(0)
        expect(Number(snapshot.apiBackground)).to.equal(0)
      } finally {
        await plain.close()
      }
    })

    it('leaves them at zero while metrics are enabled without usage metrics', async function () {
      const plain: Cli = await Aerospike.connect(clientConfig())
      try {
        await plain.enableMetrics({ reportDir: '' } as any)
        await plain.batchExists(keys)
        await plain.exists(keys[0])
        const snapshot = await snapshotOf(plain)
        expect(snapshot.metricsEnabled).to.equal(true)
        expect(snapshot.usageMetricsEnabled).to.equal(false)
        expect(Number(snapshot.commandCount), 'commands are counted').to.be.at.least(1)
        expect(Number(snapshot.apiDeferred)).to.equal(0)
        expect(Number(snapshot.apiBlocking)).to.equal(0)
        expect(Number(snapshot.apiBackground)).to.equal(0)
      } finally {
        await plain.close()
      }
    })
  })
})
