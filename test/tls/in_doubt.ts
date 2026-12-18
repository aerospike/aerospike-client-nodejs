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

// A server that closes the connection without a TLS alert after the client
// sent its command. Unlike a certificate alert, a plain close doesn't tell the
// client whether the server ran the command, so a write is in doubt.

import { expect } from 'chai'
import * as Aerospike from '../../lib/aerospike.js'
import * as helper from '../test_helper.ts'
import { errorFrom, proxyConfig, skipUnlessProxyUsable, testKey, testNodeAddress, tlsConfig, withClient } from './helpers.ts'
import { TlsProxy } from './proxy.ts'

const policy = { maxRetries: 0 }

for (const version of ['TLSv1.2', 'TLSv1.3'] as const) {
  describe(`A connection closed without an alert after the command, over ${version}`, function () {
    this.timeout(30000)
    skipUnlessProxyUsable(this)

    // With access control on, a new connection logs in before the command, so
    // the proxy hangs up on the login and the command is never sent: correctly
    // not in doubt. These tests need the hang-up to come after the command.
    before(function () {
      if (helper.config.user) this.skip()
    })

    // A connected client, then the server closes each connection the client
    // sends a command on. Returns what fn threw.
    async function afterHangUp (fn: (client: Aerospike.Client) => Promise<unknown>): Promise<any> {
      const proxy = await TlsProxy.start(testNodeAddress(), { minVersion: version, maxVersion: version })
      try {
        return await withClient(proxyConfig(proxy.host, tlsConfig()), async client => {
          await proxy.hangUpOnRequest()
          return errorFrom(() => fn(client))
        })
      } finally {
        await proxy.close()
      }
    }

    it('fails a put (async) in doubt', async function () {
      const key = testKey(`hang-up-put-${version}`)
      await helper.client.remove(key).catch(() => {})
      const error = await afterHangUp(client => client.put(key, { a: 1 }, null, policy))
      expect(error?.code, error?.message).to.equal(Aerospike.status.ERR_ASYNC_CONNECTION)
      expect(error.inDoubt).to.equal(true)
      // The node never got it.
      expect(await helper.client.exists(key)).to.equal(false)
    })

    it('fails a batchRemove (sync) in doubt', async function () {
      const key = testKey(`hang-up-remove-${version}`)
      await helper.client.put(key, { a: 1 })
      const error = await afterHangUp(client => client.batchRemove([key], policy))
      expect(error?.code, error?.message).to.equal(Aerospike.status.ERR_CONNECTION)
      expect(error.inDoubt).to.equal(true)
      expect(await helper.client.exists(key)).to.equal(true)
    })
  })
}
