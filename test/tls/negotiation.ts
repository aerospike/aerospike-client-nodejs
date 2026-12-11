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

// Which TLS version the client uses against servers that allow different
// versions (PRD R15 and R16). Every connection of the client is checked: the
// tend connection and the connections of async and sync commands.

import type { ProxyOptions, ProxySession } from './proxy.ts'

import { expect } from 'chai'
import * as Aerospike from '../../lib/aerospike.js'
import { noVersion, skipUnlessProxyUsable } from './helpers.ts'
import { throughProxy } from './proxy.ts'

const { status } = Aerospike

// Servers that allow one version, or TLS 1.2 and 1.3.
const TLS13: ProxyOptions = { minVersion: 'TLSv1.3', maxVersion: 'TLSv1.3' }
const TLS12: ProxyOptions = { minVersion: 'TLSv1.2', maxVersion: 'TLSv1.2' }
const TLS12_13: ProxyOptions = { minVersion: 'TLSv1.2', maxVersion: 'TLSv1.3' }

// TLS 1.0 and 1.1 need OpenSSL security level 0 on both sides.
const LEGACY_CIPHERS = 'DEFAULT:@SECLEVEL=0'
const TLS10: ProxyOptions = { minVersion: 'TLSv1', maxVersion: 'TLSv1', ciphers: LEGACY_CIPHERS }
const TLS11: ProxyOptions = { minVersion: 'TLSv1.1', maxVersion: 'TLSv1.1', ciphers: LEGACY_CIPHERS }

async function expectVersion (server: ProxyOptions, protocols: string | undefined, version: string, cipherSuite?: string) {
  const { error, sessions } = await throughProxy(server, { protocols, cipherSuite })
  expect(error, error?.message).to.equal(null)
  // A tend, an async and a sync connection at least.
  expect(sessions.length).to.be.at.least(3)
  expect(sessions.map(s => s.protocol)).to.deep.equal(sessions.map(() => version))
}

// The client can't connect, and no connection got past the handshake.
async function expectNoCommonVersion (server: ProxyOptions, protocols: string | undefined, cipherSuite?: string): Promise<ProxySession[]> {
  const { error, sessions } = await throughProxy(server, { protocols, cipherSuite })
  expect(error?.code, error?.message).to.equal(status.ERR_CONNECTION)
  expect(sessions.filter(s => s.protocol !== null)).to.deep.equal([])
  return sessions
}

describe('TLS version negotiation', function () {
  this.timeout(30000)
  skipUnlessProxyUsable(this)

  describe('with the default protocols', function () {
    it('uses TLS 1.3 when the server allows TLS 1.2 and 1.3', async function () {
      await expectVersion(TLS12_13, undefined, 'TLSv1.3')
    })

    it('uses TLS 1.3 with a server that allows only TLS 1.3', async function () {
      await expectVersion(TLS13, undefined, 'TLSv1.3')
    })

    it('uses TLS 1.2 with a server without TLS 1.3', async function () {
      await expectVersion(TLS12, undefined, 'TLSv1.2')
    })

    it('does not offer TLS 1.0 or 1.1', async function () {
      await expectNoCommonVersion(TLS10, undefined, LEGACY_CIPHERS)
      await expectNoCommonVersion(TLS11, undefined, LEGACY_CIPHERS)
    })

    it('sends no request on a connection whose handshake failed', async function () {
      const sessions = await expectNoCommonVersion(TLS10, undefined, LEGACY_CIPHERS)
      expect(sessions.length).to.be.at.least(1)
      expect(sessions.every(s => s.error !== null && s.bytesToServer === 0)).to.equal(true)
    })
  })

  describe('with protocols TLSv1.3', function () {
    it('uses TLS 1.3', async function () {
      await expectVersion(TLS12_13, 'TLSv1.3', 'TLSv1.3')
      await expectVersion(TLS13, 'TLSv1.3', 'TLSv1.3')
    })

    it('fails to connect to a server without TLS 1.3', async function () {
      await expectNoCommonVersion(TLS12, 'TLSv1.3')
    })
  })

  describe('with protocols TLSv1.2', function () {
    it('uses TLS 1.2, also when the server allows TLS 1.3', async function () {
      await expectVersion(TLS12_13, 'TLSv1.2', 'TLSv1.2')
      await expectVersion(TLS12, 'TLSv1.2', 'TLSv1.2')
    })

    it('fails to connect to a server that allows only TLS 1.3', async function () {
      await expectNoCommonVersion(TLS13, 'TLSv1.2')
    })
  })

  describe('with TLS 1.2 and 1.3 named', function () {
    for (const protocols of ['TLSv1.2 +TLSv1.3', 'TLSv1.2,+TLSv1.3', '-all +TLSv1.2 +TLSv1.3']) {
      it(`'${protocols}' uses the highest version the server allows`, async function () {
        await expectVersion(TLS13, protocols, 'TLSv1.3')
        await expectVersion(TLS12_13, protocols, 'TLSv1.3')
        await expectVersion(TLS12, protocols, 'TLSv1.2')
      })
    }
  })

  describe('with protocols all', function () {
    it('uses TLS 1.3 or TLS 1.2, the highest the server allows', async function () {
      await expectVersion(TLS13, 'all', 'TLSv1.3')
      await expectVersion(TLS12, 'all', 'TLSv1.2')
    })

    it('uses TLS 1.1 or 1.0 with a server that allows only that version', async function () {
      await expectVersion(TLS11, 'all', 'TLSv1.1', LEGACY_CIPHERS)
      await expectVersion(TLS10, 'all', 'TLSv1', LEGACY_CIPHERS)
    })

    it('does not offer TLS 1.3 when a version between is removed', async function () {
      await expectNoCommonVersion(TLS13, 'all -TLSv1.2')
      await expectVersion(TLS10, 'all -TLSv1.2', 'TLSv1', LEGACY_CIPHERS)
    })
  })

  describe('with protocols that select no version', function () {
    for (const protocols of ['', '-TLSv1.3', 'TLSv1.3 -TLSv1.3']) {
      it(`'${protocols}' is rejected before any connection is made`, async function () {
        const { error, sessions } = await throughProxy(TLS12_13, { protocols })
        expect(error?.code, error?.message).to.equal(status.ERR_TLS_ERROR)
        expect(error.message).to.equal(noVersion(protocols))
        expect(sessions).to.deep.equal([])
      })
    }
  })
})
