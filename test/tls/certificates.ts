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

// Certificate checks over TLS 1.2 and 1.3: the client checks the server's
// certificate and name, and sends its own certificate when the server asks.

import type { ProxyOptions } from './proxy.ts'

import { expect } from 'chai'
import * as Aerospike from '../../lib/aerospike.js'
import { certPath, clientConfig, connectError, skipUnlessProxyUsable, testNodeAddress, tlsConfig } from './helpers.ts'
import { throughProxy, TlsProxy } from './proxy.ts'

const { status } = Aerospike

for (const version of ['TLSv1.2', 'TLSv1.3'] as const) {
  describe(`TLS certificates over ${version}`, function () {
    this.timeout(30000)
    skipUnlessProxyUsable(this)

    const server: ProxyOptions = { minVersion: version, maxVersion: version }

    // The client refuses the server: connect fails and no request is sent.
    async function expectServerRefused (options: ProxyOptions, tls: Parameters<typeof throughProxy>[1]) {
      const { error, sessions } = await throughProxy({ ...server, ...options }, tls)
      expect(error?.code, error?.message).to.equal(status.ERR_CONNECTION)
      expect(sessions.reduce((bytes, s) => bytes + s.bytesToServer, 0)).to.equal(0)
    }

    it('connects to a server certificate signed by the CA in cafile', async function () {
      const { error, sessions } = await throughProxy(server)
      expect(error, error?.message).to.equal(null)
      expect(sessions.every(s => s.protocol === version)).to.equal(true)
    })

    it('refuses a server certificate from another CA', async function () {
      await expectServerRefused({}, { cafile: certPath('other-ca.pem') })
    })

    it('refuses an expired server certificate', async function () {
      await expectServerRefused({ cert: 'expired' }, {})
    })

    it('refuses a server certificate for another name than the host\'s tlsname', async function () {
      const proxy = await TlsProxy.start(testNodeAddress(), server)
      try {
        const error = await connectError(clientConfig([{ ...proxy.host, tlsname: 'another-name' }], tlsConfig()))
        expect(error?.code, error?.message).to.equal(status.ERR_CONNECTION)
        expect((await proxy.sessions()).reduce((bytes, s) => bytes + s.bytesToServer, 0)).to.equal(0)
      } finally {
        await proxy.close()
      }
    })

    it('sends its certificate on every connection when the server asks for one', async function () {
      const { error, sessions } = await throughProxy({ ...server, requestCert: true })
      expect(error, error?.message).to.equal(null)
      expect(sessions.length).to.be.at.least(3)
      expect(sessions.map(s => s.clientCert)).to.deep.equal(sessions.map(() => 'aerospike-tls-test-client'))
    })

    it('connects to a server with an RSA certificate', async function () {
      const { error, sessions } = await throughProxy({ ...server, cert: 'rsa-server' })
      expect(error, error?.message).to.equal(null)
      expect(sessions.every(s => s.protocol === version)).to.equal(true)
      if (version === 'TLSv1.2') {
        expect(sessions.every(s => s.cipher!.startsWith('ECDHE-RSA-'))).to.equal(true)
      }
    })

    it('connects to a server certificate signed by an intermediate CA the server sends', async function () {
      const { error } = await throughProxy({ ...server, cert: 'chain-server' })
      expect(error, error?.message).to.equal(null)
    })

    it('refuses a server certificate whose intermediate CA the server doesn\'t send', async function () {
      await expectServerRefused({ cert: 'chain-leaf' }, {})
    })

    it('sends a certificate whose key file is encrypted, given its password', async function () {
      const { error, sessions } = await throughProxy({ ...server, requestCert: true }, { keyfile: certPath('client-encrypted.key'), keyfilePassword: 'secret' })
      expect(error, error?.message).to.equal(null)
      expect(sessions.map(s => s.clientCert)).to.deep.equal(sessions.map(() => 'aerospike-tls-test-client'))
    })

    it('fails to set up TLS with an encrypted key file and a wrong or missing password', async function () {
      for (const keyfilePassword of ['wrong', undefined]) {
        const { error, sessions } = await throughProxy({ ...server, requestCert: true }, { keyfile: certPath('client-encrypted.key'), keyfilePassword })
        expect(error?.code, error?.message).to.equal(status.ERR_TLS_ERROR)
        expect(sessions).to.deep.equal([])
      }
    })

    it('cannot connect without a certificate when the server asks for one', async function () {
      const { error, sessions } = await throughProxy({ ...server, requestCert: true }, { certfile: undefined, keyfile: undefined })
      expect(error?.code, error?.message).to.equal(status.ERR_CONNECTION)
      expect(sessions.every(s => s.clientCert === null)).to.equal(true)
    })
  })
}
