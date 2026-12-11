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

// Which suite each connection uses for a cipherSuite setting. One string holds
// TLS 1.2 ciphers and TLS 1.3 suites, and each TLS version uses its own names.

import type { ProxyOptions } from './proxy.ts'

import { expect } from 'chai'
import * as Aerospike from '../../lib/aerospike.js'
import { skipUnlessProxyUsable } from './helpers.ts'
import { throughProxy } from './proxy.ts'

const { status } = Aerospike

const AES128 = 'TLS_AES_128_GCM_SHA256'
const AES256 = 'TLS_AES_256_GCM_SHA384'
const CHACHA = 'TLS_CHACHA20_POLY1305_SHA256'
const CCM = 'TLS_AES_128_CCM_SHA256'
const OPENSSL_DEFAULT_TLS13 = [AES256, CHACHA, AES128]
// The test server certificate has an EC key, so TLS 1.2 uses ECDSA ciphers.
const ECDSA128 = 'ECDHE-ECDSA-AES128-GCM-SHA256'
const ECDSA256 = 'ECDHE-ECDSA-AES256-GCM-SHA384'

const TLS13: ProxyOptions = { minVersion: 'TLSv1.3', maxVersion: 'TLSv1.3' }
const TLS12: ProxyOptions = { minVersion: 'TLSv1.2', maxVersion: 'TLSv1.2' }

function only (server: ProxyOptions, ciphers: string): ProxyOptions {
  return { ...server, ciphers }
}

// Every connection of the client uses one of ciphers.
async function expectCipher (server: ProxyOptions, protocols: string | undefined, cipherSuite: string, ...ciphers: string[]) {
  const { error, sessions } = await throughProxy(server, { protocols, cipherSuite })
  expect(error, error?.message).to.equal(null)
  expect(sessions).to.not.be.empty
  for (const session of sessions) {
    expect(ciphers).to.include(session.cipher)
  }
}

async function expectNoCommonCipher (server: ProxyOptions, protocols: string | undefined, cipherSuite: string) {
  const { error, sessions } = await throughProxy(server, { protocols, cipherSuite })
  expect(error?.code, error?.message).to.equal(status.ERR_CONNECTION)
  expect(sessions.filter(s => s.cipher !== null)).to.deep.equal([])
}

describe('TLS cipher suites', function () {
  this.timeout(30000)
  skipUnlessProxyUsable(this)

  describe('TLS 1.3', function () {
    it('uses the one suite cipherSuite names', async function () {
      for (const suite of [AES128, AES256, CHACHA]) {
        await expectCipher(TLS13, 'TLSv1.3', suite, suite)
      }
    })

    it('offers the suites in cipherSuite order, for a server that takes the client\'s first choice', async function () {
      const server = { ...TLS13, clientOrder: true }
      await expectCipher(server, 'TLSv1.3', `${CHACHA}:${AES256}`, CHACHA)
      await expectCipher(server, 'TLSv1.3', `${AES256}:${CHACHA}`, AES256)
      await expectCipher(server, 'TLSv1.3', `${AES128}:${AES256}`, AES128)
    })

    it('uses the server\'s choice among the suites, for a server with its own order', async function () {
      // Node's TLS server prefers AES-256, then ChaCha20, then AES-128.
      await expectCipher(TLS13, 'TLSv1.3', `${AES128}:${CHACHA}`, CHACHA)
    })

    it('uses a suite that OpenSSL leaves out by default when cipherSuite names it', async function () {
      await expectCipher(only(TLS13, CCM), 'TLSv1.3', CCM, CCM)
    })

    it('fails to connect when the server allows none of the suites', async function () {
      await expectNoCommonCipher(only(TLS13, AES256), 'TLSv1.3', AES128)
    })

    it('uses OpenSSL\'s default suites when cipherSuite names only TLS 1.2 ciphers', async function () {
      await expectCipher(TLS13, undefined, ECDSA128, ...OPENSSL_DEFAULT_TLS13)
      await expectNoCommonCipher(only(TLS13, CCM), undefined, ECDSA128)
    })

    it('skips an unknown suite and uses the next one', async function () {
      await expectCipher(TLS13, 'TLSv1.3', `TLS_BOGUS:${CHACHA}`, CHACHA)
    })

    it('ignores a prefixed suite when TLS 1.3 comes from the default, so it doesn\'t exclude it', async function () {
      await expectCipher(only(TLS13, AES256), undefined, `${ECDSA128}:!${AES256}`, AES256)
    })
  })

  describe('TLS 1.2', function () {
    it('uses the cipher cipherSuite names', async function () {
      await expectCipher(TLS12, 'TLSv1.2', ECDSA256, ECDSA256)
      await expectCipher(TLS12, 'TLSv1.2', ECDSA128, ECDSA128)
    })

    it('fails to connect when the server allows none of the ciphers', async function () {
      await expectNoCommonCipher(only(TLS12, ECDSA128), 'TLSv1.2', ECDSA256)
    })

    it('ignores the TLS 1.3 suites in the list', async function () {
      await expectCipher(TLS12, 'TLSv1.2', `${CHACHA}:${ECDSA128}`, ECDSA128)
    })
  })

  describe('one list for both versions', function () {
    const list = `${ECDSA128}:${CHACHA}`

    it('uses the TLS 1.3 suite with a TLS 1.3 server', async function () {
      await expectCipher(TLS13, undefined, list, CHACHA)
    })

    it('uses the TLS 1.2 cipher with a TLS 1.2 server', async function () {
      await expectCipher(TLS12, undefined, list, ECDSA128)
    })
  })
})
