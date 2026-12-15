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

// Pooled TLS connections. Before the client reuses an idle connection it
// checks for bytes waiting on it: a TLS close from the server or data nobody
// asked for means the connection can't be used, and the command must run on a
// new one with the right result. The async commands and the sync commands
// (batchGet, batchRemove) have pools of their own.

import type { Client } from '../../lib/aerospike.js'

import { expect } from 'chai'
import { clientConfig, skipUnlessProxyUsable, testKey, testNodeAddress, tlsConfig, withClient } from './helpers.ts'
import { TlsProxy } from './proxy.ts'

const IDLE_MS = 200

// Puts, gets and batch commands, checking each result.
async function commands (client: Client, value: number) {
  const key = testKey('pool')
  await client.put(key, { value })
  expect((await client.get(key)).bins).to.deep.equal({ value })
  expect((await client.batchGet([key])).map(r => r.record.bins)).to.deep.equal([{ value }])
}

for (const version of ['TLSv1.2', 'TLSv1.3'] as const) {
  describe(`Pooled TLS connections over ${version}`, function () {
    this.timeout(30000)
    skipUnlessProxyUsable(this)

    // Runs commands, lets the proxy do something to the idle connections,
    // then runs commands again. Returns how many connections were opened.
    async function afterIdle (disturb: (proxy: TlsProxy) => Promise<void>): Promise<{ before: number, after: number }> {
      const proxy = await TlsProxy.start(testNodeAddress(), { minVersion: version, maxVersion: version })
      try {
        return await withClient(clientConfig([proxy.host], tlsConfig()), async client => {
          await commands(client, 1)
          const before = (await proxy.sessions()).length
          await disturb(proxy)
          await new Promise(resolve => setTimeout(resolve, IDLE_MS))
          await commands(client, 2)
          await commands(client, 3)
          const sessions = await proxy.sessions()
          expect(sessions.every(s => s.protocol === version)).to.equal(true)
          return { before, after: sessions.length }
        })
      } finally {
        await proxy.close()
      }
    }

    it('reuses idle connections', async function () {
      const { before, after } = await afterIdle(async () => {})
      expect(after).to.equal(before)
    })

    it('replaces connections the server closed while they were idle', async function () {
      const { before, after } = await afterIdle(proxy => proxy.closeConnections())
      expect(after).to.be.above(before)
    })

    it('replaces connections that got data nobody asked for, and doesn\'t read it as a reply', async function () {
      const { before, after } = await afterIdle(proxy => proxy.sendJunk())
      expect(after).to.be.above(before)
    })
  })
}
