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

/* global describe, it */

// A cluster over TLS: from one seed the client finds the other nodes through
// the TLS peers list, connects to each over TLS, and spreads commands over
// them.
//
// Needs an Enterprise cluster with TLS 1.3, started by
// `NODES=3 server/start.sh`:
//   AEROSPIKE_TLS_CLUSTER_HOST  the TLS service address of one node, host:port
// Skipped without it.

import type { Client } from '../../lib/aerospike.js'

import { expect } from 'chai'
import * as Aerospike from '../../lib/aerospike.js'
import * as helper from '../test_helper.ts'
import { clientConfig, TLS_NAME, tlsConfig, withClient } from './helpers.ts'

const SEED = process.env.AEROSPIKE_TLS_CLUSTER_HOST
const NODES = 3
const RECORDS = 300

function config (protocols?: string) {
  const at = SEED!.lastIndexOf(':')
  return clientConfig([{ addr: SEED!.slice(0, at), port: Number(SEED!.slice(at + 1)), tlsname: TLS_NAME }], tlsConfig({ protocols }))
}

// The client finds the other nodes at its next cluster tend.
async function allNodes (client: Client): Promise<string[]> {
  const deadline = Date.now() + 10000
  while (client.getNodes().length < NODES && Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  return client.getNodes().map(node => node.address).sort()
}

describe('A cluster over TLS', function () {
  this.timeout(60000)

  before(function () {
    if (!SEED) this.skip()
  })

  for (const protocols of ['TLSv1.3', 'TLSv1.2', undefined]) {
    describe(`with protocols ${protocols ?? 'not set'}`, function () {
      it('finds every node from one seed', async function () {
        await withClient(config(protocols), async client => {
          expect(await allNodes(client)).to.have.lengthOf(NODES)
        })
      })

      it('runs commands on every node', async function () {
        const set = `tls_cluster_${process.pid}`
        const keys = Array.from({ length: RECORDS }, (_, i) => new Aerospike.Key(helper.namespace, set, `${protocols}-${i}`))
        await withClient(config(protocols), async client => {
          await allNodes(client)
          // 50 at a time: below the client's 100 async connections per node.
          for (let start = 0; start < RECORDS; start += 50) {
            await Promise.all(keys.slice(start, start + 50).map((key, i) => client.put(key, { i: start + i })))
          }
          const records = await client.batchGet(keys)
          expect(records.map(r => r.record.bins.i)).to.deep.equal(keys.map((_, i) => i))
          // The partitions, so the records, are spread over every node.
          const owners = new Set<string>()
          for (const node of client.getNodes()) {
            const info = await client.infoNode(`sets/${helper.namespace}/${set}`, node)
            if (/objects=[1-9]/.test(info)) owners.add(node.name)
          }
          expect(owners.size).to.equal(NODES)
          await client.truncate(helper.namespace, set, 0)
        })
      })
    })
  }
})
