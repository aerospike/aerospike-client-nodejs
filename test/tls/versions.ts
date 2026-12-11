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

// Every set of TLS versions the client can be told to offer, against a server
// that accepts TLS 1.0 to 1.3. The rules:
// - TLS 1.3 together with an older version needs every version between them,
//   or the setting is rejected;
// - with no version, the setting is rejected;
// - otherwise OpenSSL offers the lowest unbroken run of the chosen versions,
//   and the connection uses the highest version of that run.

import { expect } from 'chai'
import * as Aerospike from '../../lib/aerospike.js'
import { noVersion, skipUnlessProxyUsable } from './helpers.ts'
import { throughProxy } from './proxy.ts'

const { status } = Aerospike

const VERSIONS = ['TLSv1', 'TLSv1.1', 'TLSv1.2', 'TLSv1.3']
// TLS 1.0 and 1.1 need OpenSSL security level 0 on both sides.
const LEGACY_CIPHERS = 'DEFAULT:@SECLEVEL=0'
const SERVER = { minVersion: 'TLSv1', maxVersion: 'TLSv1.3', ciphers: LEGACY_CIPHERS } as const

type Expected = { version: string } | { missing: string } | { none: true }

function expected (chosen: number[]): Expected {
  if (chosen.length === 0) return { none: true }
  const has13 = chosen.includes(3)
  const lowest = chosen[0]
  if (has13 && lowest < 3) {
    for (let v = lowest; v < 3; v++) {
      if (!chosen.includes(v)) return { missing: VERSIONS[v] }
    }
  }
  let highest = lowest
  while (chosen.includes(highest + 1)) highest++
  return { version: VERSIONS[highest] }
}

describe('Every set of TLS versions', function () {
  this.timeout(30000)
  skipUnlessProxyUsable(this)

  for (let mask = 0; mask < 16; mask++) {
    const chosen = [0, 1, 2, 3].filter(v => mask & (1 << v))
    const protocols = ['-all', ...chosen.map(v => `+${VERSIONS[v]}`)].join(' ')
    const want = expected(chosen)
    const outcome = 'version' in want
      ? `uses ${want.version}`
      : 'missing' in want ? `is rejected for leaving out ${want.missing}` : 'is rejected for selecting no version'

    it(`'${protocols}' ${outcome}`, async function () {
      const { error, sessions } = await throughProxy(SERVER, { protocols, cipherSuite: LEGACY_CIPHERS })
      if ('version' in want) {
        expect(error, error?.message).to.equal(null)
        expect(sessions.map(s => s.protocol)).to.deep.equal(sessions.map(() => want.version))
      } else if ('missing' in want) {
        expect(error?.code, error?.message).to.equal(status.ERR_TLS_ERROR)
        expect(error.message).to.equal(`TLS protocols '${protocols}' allow TLSv1.3 and an older version but not ${want.missing} between them - add ${want.missing} or remove the older version`)
        expect(sessions).to.deep.equal([])
      } else {
        expect(error?.code, error?.message).to.equal(status.ERR_TLS_ERROR)
        expect(error.message).to.equal(noVersion(protocols))
        expect(sessions).to.deep.equal([])
      }
    })
  }
})
