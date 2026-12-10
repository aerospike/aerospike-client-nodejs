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

// Servers that break the TLS handshake: never answer, answer with something
// that isn't TLS, or hang up. The client must fail within its timeouts, never
// hang, and never report a write in doubt that it never sent.

import type { NewConnections } from './proxy.ts'

import { expect } from 'chai'
import * as Aerospike from '../../lib/aerospike.js'
import { clientConfig, connectError, errorFrom, skipUnlessProxyUsable, testKey, testNodeAddress, tlsConfig, withClient } from './helpers.ts'
import { TlsProxy } from './proxy.ts'

const { status } = Aerospike

const CONNECT_TIMEOUT_MS = 1000
const COMMAND_TIMEOUT_MS = 1000
// Slack for a loaded test host.
const MARGIN_MS = 4000

async function timed<T> (fn: () => Promise<T>): Promise<{ result: T, ms: number }> {
  const start = Date.now()
  const result = await fn()
  return { result, ms: Date.now() - start }
}

describe('TLS handshake failures', function () {
  this.timeout(30000)
  skipUnlessProxyUsable(this)

  async function withProxy<T> (newConnections: NewConnections, fn: (proxy: TlsProxy) => Promise<T>): Promise<T> {
    const proxy = await TlsProxy.start(testNodeAddress(), { newConnections })
    try {
      return await fn(proxy)
    } finally {
      await proxy.close()
    }
  }

  describe('when connecting', function () {
    const cases: Array<[NewConnections, string]> = [
      ['stall', 'accepts the connection but never answers'],
      ['notTls', 'answers with something that isn\'t TLS'],
      ['hangUp', 'hangs up during the handshake']
    ]
    for (const [newConnections, server] of cases) {
      it(`fails within the connect timeout against a server that ${server}`, async function () {
        await withProxy(newConnections, async proxy => {
          const { result: error, ms } = await timed(() =>
            connectError(clientConfig([proxy.host], tlsConfig(), { connTimeoutMs: CONNECT_TIMEOUT_MS })))
          expect([status.ERR_CONNECTION, status.ERR_TIMEOUT], error?.message).to.include(error?.code)
          expect(ms).to.be.below(CONNECT_TIMEOUT_MS + MARGIN_MS)
          expect((await proxy.sessions()).filter(s => s.protocol !== null)).to.deep.equal([])
        })
      })
    }
  })

  describe('when a command needs a new connection whose handshake stalls', function () {
    const policy = { socketTimeout: COMMAND_TIMEOUT_MS, totalTimeout: COMMAND_TIMEOUT_MS, maxRetries: 0 }

    // A connected client, then new connections stall: a new client has no
    // command connections yet, so its first command opens one.
    async function stalled<T> (fn: (client: Aerospike.Client) => Promise<T>): Promise<T> {
      return withProxy('tls', async proxy => withClient(clientConfig([proxy.host], tlsConfig()), async client => {
        await proxy.setNewConnections('stall')
        return fn(client)
      }))
    }

    it('fails a put (async) with a timeout, not in doubt', async function () {
      const { result: error, ms } = await stalled(client => timed(() => errorFrom(() => client.put(testKey('stall-put'), { a: 1 }, null, policy))))
      expect(error?.code, error?.message).to.equal(status.ERR_TIMEOUT)
      expect(error.inDoubt).to.equal(false)
      expect(ms).to.be.below(COMMAND_TIMEOUT_MS + MARGIN_MS)
    })

    it('fails a batchRemove (sync) as a failed connection or a timeout, not in doubt', async function () {
      // The sync path gives a new connection the command's socket timeout to
      // finish its handshake, and reports running out of it as a failed connection.
      const { result: error, ms } = await stalled(client => timed(() => errorFrom(() => client.batchRemove([testKey('stall-remove')], policy))))
      expect([status.ERR_CONNECTION, status.ERR_TIMEOUT], error?.message).to.include(error?.code)
      expect(error.inDoubt).to.equal(false)
      expect(ms).to.be.below(COMMAND_TIMEOUT_MS + MARGIN_MS)
    })
  })
})
