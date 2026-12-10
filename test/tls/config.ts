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

/* global describe, it, before */

// The tls protocols and cipherSuite settings, checked when the client sets up
// TLS and before it opens a connection, so no server is needed. A setting the
// client accepts gets as far as connecting to an address nothing listens on.

import type { TLSInfo } from '../../lib/aerospike.js'

import { expect } from 'chai'
import * as Aerospike from '../../lib/aerospike.js'
import { capturedLog, clientConfig, connectError, unusedHost } from './helpers.ts'

const { status } = Aerospike

const TLS13 = 'TLS_AES_128_GCM_SHA256'
const TLS12 = 'ECDHE-ECDSA-AES128-GCM-SHA256'
const DEFAULT_SUITES = 'TLS cipher_suite names no TLS 1.3 suite, so TLS 1.3 uses OpenSSL\'s default suites'

describe('TLS settings #noserver', function () {
  this.timeout(10000)

  let host: Awaited<ReturnType<typeof unusedHost>>
  before(async function () {
    host = await unusedHost()
  })

  function connect (tls: Partial<TLSInfo>) {
    return connectError(clientConfig([host], { enable: true, ...tls }))
  }

  async function expectAccepted (tls: Partial<TLSInfo>) {
    const error = await connect(tls)
    expect(error?.code, error?.message).to.equal(status.ERR_CONNECTION)
  }

  async function expectRejected (tls: Partial<TLSInfo>, message: string) {
    const error = await connect(tls)
    expect(error?.code, error?.message).to.equal(status.ERR_TLS_ERROR)
    expect(error.message).to.equal(message)
  }

  // The client's TLS warnings while it sets up tls.
  async function warnings (tls: Partial<TLSInfo>): Promise<string[]> {
    const log = await capturedLog(() => connect(tls))
    return log.split('\n').filter(line => line.includes('TLS') && line.includes('WARN')).map(line => line.slice(line.indexOf('TLS')))
  }

  describe('protocols', function () {
    it('accepts no protocols setting, which offers TLS 1.2 and 1.3', async function () {
      await expectAccepted({})
      await expectAccepted({ protocols: undefined })
      await expectAccepted({ protocols: null as any })
    })

    for (const protocols of ['TLSv1.3', 'TLSv1.2', 'TLSv1.2 +TLSv1.3', '-all +TLSv1.2 +TLSv1.3', '+TLSv1.3', 'all', 'TLSv1 +TLSv1.1 +TLSv1.2 +TLSv1.3']) {
      it(`accepts '${protocols}'`, async function () {
        await expectAccepted({ protocols })
      })
    }

    it('reads version names in any case', async function () {
      await expectAccepted({ protocols: 'tlsv1.3' })
      await expectAccepted({ protocols: 'ALL -tlsV1.2 +TLSV1.2' })
    })

    it('takes spaces, tabs and commas between versions, and ignores extra ones', async function () {
      for (const protocols of ['TLSv1.2,+TLSv1.3', 'TLSv1.2\t+TLSv1.3', '  TLSv1.2 , +TLSv1.3  ', 'TLSv1.2,,+TLSv1.3']) {
        await expectAccepted({ protocols })
      }
    })

    it('rejects an unknown version', async function () {
      await expectRejected({ protocols: 'bogus' }, 'unknown TLS protocol bogus')
      await expectRejected({ protocols: 'TLSv1.4' }, 'unknown TLS protocol TLSv1.4')
      await expectRejected({ protocols: 'TLSv1.2 +TLSv13' }, 'unknown TLS protocol TLSv13')
    })

    it('rejects SSLv2 and SSLv3, also with a prefix', async function () {
      await expectRejected({ protocols: 'SSLv2' }, 'SSLv2 not supported (RFC 6176)')
      await expectRejected({ protocols: '+SSLv3' }, 'SSLv3 not supported')
    })

    it('rejects a second version without a + or - prefix', async function () {
      await expectRejected({ protocols: 'TLSv1.2 TLSv1.3' },
        'TLS protocol TLSv1.3 overrides already set parameters.Check if a +/- prefix is missing ...')
    })

    it('rejects TLS 1.3 with an older version unless every version between them is allowed', async function () {
      const gaps = [['TLSv1 +TLSv1.3', 'TLSv1.1'], ['TLSv1.1 +TLSv1.3', 'TLSv1.2'], ['TLSv1 +TLSv1.2 +TLSv1.3', 'TLSv1.1'], ['all -TLSv1.1 +TLSv1.3', 'TLSv1.1']]
      for (const [protocols, missing] of gaps) {
        await expectRejected({ protocols }, `TLS protocols '${protocols}' allow TLSv1.3 and an older version but not ${missing} between them - add ${missing} or remove the older version`)
      }
    })

    it('leaves TLS 1.3 out, with a warning, when it comes only from all and a version between is removed', async function () {
      expect(await warnings({ protocols: 'all -TLSv1.2' })).to.deep.equal([
        'TLS protocols \'all -TLSv1.2\' include TLSv1.3 only through \'all\' and leave out TLSv1.2 between it and the older versions, so TLSv1.3 is not offered (the offered versions are the same as in earlier client releases) - add TLSv1.2 to offer TLSv1.3'
      ])
    })

    it('warns that TLS 1.0 and 1.1 are deprecated when protocols names them', async function () {
      expect(await warnings({ protocols: 'TLSv1.1 +TLSv1.2' })).to.deep.equal([
        'TLS protocols \'TLSv1.1 +TLSv1.2\' name TLSv1.1, which is deprecated and will be removed in a future major release'
      ])
      expect(await warnings({ protocols: 'TLSv1 +TLSv1.1 +TLSv1.2 +TLSv1.3' })).to.deep.equal([
        'TLS protocols \'TLSv1 +TLSv1.1 +TLSv1.2 +TLSv1.3\' name TLSv1 and TLSv1.1, which are deprecated and will be removed in a future major release'
      ])
    })

    it('warns when TLS 1.1 is skipped between TLS 1.0 and 1.2', async function () {
      expect(await warnings({ protocols: 'TLSv1 +TLSv1.2' })).to.deep.equal([
        'TLS protocols \'TLSv1 +TLSv1.2\' skip TLSv1.1, so OpenSSL uses only the lowest contiguous run of enabled versions (TLSv1, unless the system OpenSSL configuration sets a higher minimum)',
        'TLS protocols \'TLSv1 +TLSv1.2\' name TLSv1, which is deprecated and will be removed in a future major release'
      ])
    })

    it('logs no warning for the default, for all, or for a version that is added and then removed', async function () {
      for (const protocols of [undefined, 'all', 'TLSv1.2 +TLSv1.3', '+TLSv1 -TLSv1 +TLSv1.2', 'all -TLSv1 -TLSv1.1']) {
        expect(await warnings({ protocols }), String(protocols)).to.deep.equal([])
      }
    })
  })

  describe('cipherSuite', function () {
    it('accepts TLS 1.2 ciphers and TLS 1.3 suites in one list', async function () {
      await expectAccepted({ cipherSuite: `${TLS12}:${TLS13}` })
      await expectAccepted({ cipherSuite: `${TLS13}:${TLS12}` })
      await expectAccepted({ protocols: 'all', cipherSuite: 'TLS_CHACHA20_POLY1305_SHA256:DEFAULT' })
    })

    it('takes colons, commas, spaces and semicolons between names', async function () {
      for (const separator of [':', ',', ' ', ';']) {
        expect(await warnings({ cipherSuite: `${TLS12}${separator}${TLS13}` }), separator).to.deep.equal([])
      }
    })

    it('accepts only TLS 1.3 suites when protocols allows only TLS 1.3', async function () {
      await expectAccepted({ protocols: 'TLSv1.3', cipherSuite: TLS13 })
      await expectAccepted({ protocols: 'TLSv1.3', cipherSuite: 'TLS_AES_256_GCM_SHA384:TLS_CHACHA20_POLY1305_SHA256' })
    })

    it('rejects only TLS 1.3 suites when protocols also allows TLS 1.2', async function () {
      const message = 'TLS cipher_suite names no cipher for TLS 1.2 or older, which protocols allow - add one, or remove those versions from protocols'
      await expectRejected({ cipherSuite: TLS13 }, message)
      await expectRejected({ protocols: 'TLSv1.2 +TLSv1.3', cipherSuite: TLS13 }, message)
    })

    it('rejects a list with no usable TLS 1.2 cipher', async function () {
      await expectRejected({ cipherSuite: '' }, 'no compatible cipher found')
      await expectRejected({ protocols: 'TLSv1.2', cipherSuite: 'BOGUS-CIPHER' }, 'no compatible cipher found')
      await expectRejected({ protocols: 'TLSv1.3', cipherSuite: '' }, 'no compatible cipher found')
    })

    it('warns that TLS 1.3 uses OpenSSL\'s default suites when the list names none', async function () {
      expect(await warnings({ cipherSuite: TLS12 })).to.deep.equal([DEFAULT_SUITES])
    })

    it('warns that TLS 1.3 suites have no effect when protocols leaves out TLS 1.3', async function () {
      expect(await warnings({ protocols: 'TLSv1.2', cipherSuite: `${TLS12}:${TLS13}` })).to.deep.equal([
        'TLS cipher_suite has TLS 1.3 names that have no effect because protocols excludes TLSv1.3'
      ])
    })

    describe('when protocols names TLSv1.3', function () {
      it('rejects a TLS 1.3 suite with a !, - or + prefix', async function () {
        for (const prefix of ['!', '-', '+']) {
          await expectRejected({ protocols: 'TLSv1.3', cipherSuite: `${TLS13}:${prefix}TLS_AES_256_GCM_SHA384` },
            `TLS cipher_suite: TLS 1.3 suite '${prefix}TLS_AES_256_GCM_SHA384' has a '!', '-', or '+' prefix, which TLS 1.3 suites don't take - list the TLS 1.3 suites to allow, in order of preference`)
        }
      })

      it('rejects a list without a usable TLS 1.3 suite', async function () {
        await expectRejected({ protocols: 'TLSv1.3', cipherSuite: 'TLS_BOGUS' }, 'TLS cipher_suite: no usable TLS 1.3 cipher suite')
      })

      it('ignores an unknown TLS 1.3 suite, with a warning, when another is usable', async function () {
        expect(await warnings({ protocols: 'TLSv1.3', cipherSuite: `${TLS13}:TLS_BOGUS` })).to.deep.equal([
          'TLS cipher_suite: ignoring TLS 1.3 suite \'TLS_BOGUS\', which OpenSSL does not know or cannot use here'
        ])
      })

      it('needs TLS 1.3 suite names in OpenSSL\'s upper case', async function () {
        await expectRejected({ protocols: 'TLSv1.3', cipherSuite: TLS13.toLowerCase() }, 'TLS cipher_suite: no usable TLS 1.3 cipher suite')
      })
    })

    describe('when TLS 1.3 comes from the default or all', function () {
      it('ignores a prefixed TLS 1.3 suite, with a warning, and keeps OpenSSL\'s default suites', async function () {
        expect(await warnings({ cipherSuite: `${TLS12}:!${TLS13}` })).to.deep.equal([
          `TLS cipher_suite: ignoring TLS 1.3 name '!${TLS13}', which has a '!', '-', or '+' prefix that TLS 1.3 suites don't take - list the TLS 1.3 suites to allow, in order of preference`,
          DEFAULT_SUITES
        ])
      })

      it('keeps OpenSSL\'s default suites, with a warning, when no TLS 1.3 suite is usable', async function () {
        expect(await warnings({ protocols: 'all', cipherSuite: `${TLS12}:TLS_BOGUS` })).to.deep.equal([
          'TLS cipher_suite: ignoring TLS 1.3 suite \'TLS_BOGUS\', which OpenSSL does not know or cannot use here',
          DEFAULT_SUITES
        ])
      })
    })
  })

  describe('unusual values', function () {
    it('accepts a version named twice', async function () {
      await expectAccepted({ protocols: 'TLSv1.3 +TLSv1.3' })
      await expectAccepted({ protocols: '+TLSv1.3 +TLSv1.3' })
      await expectAccepted({ protocols: 'all +all' })
    })

    it('accepts a very long protocols value', async function () {
      await expectAccepted({ protocols: Array.from({ length: 500 }, () => '+TLSv1.3').join(' ') })
    })

    it('rejects a + or - without a version name', async function () {
      for (const protocols of ['+', '-', '+ TLSv1.3', 'TLSv1.3 +']) {
        await expectRejected({ protocols }, 'unknown TLS protocol ')
      }
    })

    it('rejects names it doesn\'t know, including other separators', async function () {
      for (const protocols of ['*', 'TLSv1.3✓', 'TLSv1.3;TLSv1.2']) {
        await expectRejected({ protocols }, `unknown TLS protocol ${protocols}`)
      }
    })

    it('rejects all twice without a prefix', async function () {
      await expectRejected({ protocols: 'all all' }, 'TLS protocol all overrides already set parameters.Check if a +/- prefix is missing ...')
    })

    it('accepts a value that only removes versions, which then can\'t connect', async function () {
      // The client offers no version; see negotiation.ts.
      for (const protocols of ['-all', '+TLSv1.3 -all', '   ', ',,,', ' \t, ']) {
        await expectAccepted({ protocols })
      }
    })

    it('rejects a cipher list of only separators or spaces', async function () {
      await expectRejected({ cipherSuite: ':::' }, 'no compatible cipher found')
      await expectRejected({ protocols: 'TLSv1.3', cipherSuite: ':::' }, 'no compatible cipher found')
      await expectRejected({ protocols: 'TLSv1.3', cipherSuite: '   ' }, 'no compatible cipher found')
    })

    it('accepts a TLS 1.3 suite named twice, empty entries, a trailing separator and a long list', async function () {
      await expectAccepted({ protocols: 'TLSv1.3', cipherSuite: `${TLS13}:${TLS13}` })
      await expectAccepted({ protocols: 'TLSv1.3', cipherSuite: `${TLS13}::TLS_AES_256_GCM_SHA384` })
      await expectAccepted({ cipherSuite: `${TLS12}:${TLS13}:` })
      await expectAccepted({ protocols: 'TLSv1.3', cipherSuite: Array.from({ length: 300 }, () => TLS13).join(':') })
    })

    it('treats any TLS_ name as a TLS 1.3 suite, so a wrong-case or bare TLS_ name is unusable', async function () {
      await expectRejected({ protocols: 'TLSv1.3', cipherSuite: 'tls_AES_128_GCM_SHA256' }, 'TLS cipher_suite: no usable TLS 1.3 cipher suite')
      await expectRejected({ protocols: 'TLSv1.3', cipherSuite: 'TLS_' }, 'TLS cipher_suite: no usable TLS 1.3 cipher suite')
      expect(await warnings({ protocols: 'TLSv1.3', cipherSuite: 'Tls_AES_128_GCM_SHA256:TLS_AES_256_GCM_SHA384' })).to.deep.equal([
        'TLS cipher_suite: ignoring TLS 1.3 suite \'Tls_AES_128_GCM_SHA256\', which OpenSSL does not know or cannot use here'
      ])
    })

    it('rejects only TLS 1.3 suites with protocols all, which includes older versions', async function () {
      await expectRejected({ protocols: 'all', cipherSuite: TLS13 },
        'TLS cipher_suite names no cipher for TLS 1.2 or older, which protocols allow - add one, or remove those versions from protocols')
    })
  })

  describe('setting types', function () {
    it('rejects a protocols or cipherSuite that is not a string when the client is created', function () {
      for (const tls of [{ protocols: 123 }, { protocols: ['TLSv1.3'] }, { cipherSuite: true }]) {
        expect(() => Aerospike.client(clientConfig([host], { enable: true, ...tls } as any)), JSON.stringify(tls))
          .to.throw(Aerospike.AerospikeError).with.property('code', status.ERR_CLIENT)
      }
    })

    it('ignores protocols and cipherSuite while TLS is disabled', async function () {
      const error = await connect({ enable: false, protocols: 'bogus', cipherSuite: 'TLS_BOGUS' })
      expect(error?.code, error?.message).to.equal(status.ERR_CONNECTION)
    })
  })
})
