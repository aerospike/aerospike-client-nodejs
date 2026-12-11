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

/* global describe, it, before, after */

// A server that rejects the client certificate (PRD R17). Over TLS 1.3 the
// client has finished the handshake and sent its command before the server
// checks the certificate, so the rejection arrives on the first read. The
// client must treat it as a failed connection: the server never processed the
// command, so a write is not in doubt.
//
// Needs an Enterprise server with TLS 1.3, started by server/start.sh, and
// runs against each one set up:
//   AEROSPIKE_TLS_HOST, AEROSPIKE_TLS_SERVER_DIR                access control off
//   AEROSPIKE_TLS_SECURE_HOST, AEROSPIKE_TLS_SECURE_SERVER_DIR  access control on
//                                                               (SECURITY=1)
// The host is the TLS service address, host:port, and the directory is the
// host directory with the server's CA file and blacklist. With access control
// on, each new connection logs in, so a rejection arrives during the login.

import type { Client, ConfigOptions } from '../../lib/aerospike.js'

import { expect } from 'chai'
import * as crypto from 'node:crypto'
import * as fs from 'node:fs'
import * as path from 'node:path'
import * as Aerospike from '../../lib/aerospike.js'
import * as helper from '../test_helper.ts'
import { certPath, clientConfig, connectError, pem, TLS_NAME, tlsConfig, withClient } from './helpers.ts'

const { status } = Aerospike

interface Server {
  name: string
  host?: string
  dir?: string
  // With access control on: the admin login, and the user the tests create.
  admin?: { user: string, password: string }
  user?: { user: string, password: string }
}

const SERVERS: Server[] = [
  { name: 'access control off', host: process.env.AEROSPIKE_TLS_HOST, dir: process.env.AEROSPIKE_TLS_SERVER_DIR },
  {
    name: 'access control on',
    host: process.env.AEROSPIKE_TLS_SECURE_HOST,
    dir: process.env.AEROSPIKE_TLS_SECURE_SERVER_DIR,
    admin: { user: 'admin', password: 'admin' },
    user: { user: 'tls-test', password: 'tls-test' }
  }
]

// The server re-reads its CA file and blacklist every second
// (tls-refresh-period 1).
const REFRESH_MS = 2500
// The server won't load an empty blacklist, so it always holds this serial.
const PLACEHOLDER = '01'
const CLIENT_SERIAL = new crypto.X509Certificate(pem('client.pem')).serialNumber

// Ways the server rejects the client certificate, each turned on or off.
const REJECTIONS: Record<string, (dir: string, on: boolean) => void> = {
  'is blacklisted': (dir, on) => {
    fs.writeFileSync(path.join(dir, 'blacklist'), on ? `${PLACEHOLDER}\n${CLIENT_SERIAL}\n` : `${PLACEHOLDER}\n`)
  },
  'is signed by a CA the server no longer trusts': (dir, on) => {
    fs.copyFileSync(certPath(on ? 'other-ca.pem' : 'ca.pem'), path.join(dir, 'ca.pem'))
  }
}

async function rejectClient (server: Server, how: string | null) {
  for (const [name, reject] of Object.entries(REJECTIONS)) reject(server.dir!, name === how)
  await new Promise(resolve => setTimeout(resolve, REFRESH_MS))
}

// The load of the PRD's acceptance check: 64 concurrent workers, more than
// the client's open connections, so it opens new ones after its certificate is
// rejected. A fixed number of writes, since each rejected write opens a
// connection, and a time-based load can run the host out of ports.
const WORKERS = 64
const WRITES = WORKERS * 4

function config (server: Server, tls: Parameters<typeof tlsConfig>[0] = {}, login = server.user): ConfigOptions {
  const at = server.host!.lastIndexOf(':')
  const host = { addr: server.host!.slice(0, at), port: Number(server.host!.slice(at + 1)), tlsname: TLS_NAME }
  return clientConfig([host], tlsConfig(tls), login ?? {})
}

interface Outcome { id: number, error: any }

// Runs write(id) for each id below WRITES, from WORKERS concurrent workers.
async function load (write: (id: number) => Promise<unknown>): Promise<Outcome[]> {
  const outcomes: Outcome[] = []
  let next = 0
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    while (next < WRITES) {
      const id = next++
      try {
        await write(id)
        outcomes.push({ id, error: null })
      } catch (error) {
        outcomes.push({ id, error })
      }
    }
  }))
  return outcomes
}

// Checks each outcome against the server: a write that failed and is not in
// doubt didn't happen, one that succeeded did, and none is in doubt while the
// server never received it.
function expectNoFalseInDoubt (outcomes: Outcome[], applied: Set<number>) {
  const failed = outcomes.filter(o => o.error !== null)
  expect(failed.length, 'commands the rejection failed').to.be.above(0)
  for (const { id, error } of outcomes) {
    if (error === null) {
      expect(applied.has(id), `write ${id} succeeded`).to.equal(true)
    } else if (error.inDoubt) {
      expect(applied.has(id), `write ${id} is in doubt: ${error.message}`).to.equal(true)
    } else {
      expect(applied.has(id), `write ${id} failed: ${error.message}`).to.equal(false)
      expect([status.ERR_CONNECTION, status.ERR_ASYNC_CONNECTION], error.message).to.include(error.code)
    }
  }
}

// Throws the error of a single-record batch, as a single-record command would.
function throwIfFailed ([record]: any[]) {
  if (record.status !== status.OK) {
    throw Object.assign(new Error(`batch record status ${record.status}`), { code: record.status, inDoubt: record.inDoubt })
  }
}

for (const server of SERVERS) {
  describe(`TLS client certificate rejected by the server (${server.name})`, function () {
    this.timeout(60000)

    before(async function () {
      if (!server.host || !server.dir) this.skip()
      await rejectClient(server, null)
      if (server.admin && server.user) {
        await withClient(config(server, {}, server.admin), async admin => {
          const users = await admin.queryUsers()
          if (!users.some(u => u.name === server.user!.user)) {
            await admin.createUser(server.user!.user, server.user!.password, ['read-write'])
          }
        })
      }
    })

    after(async function () {
      if (server.host && server.dir) await rejectClient(server, null)
    })

    it('connects with TLS 1.3 only, with TLS 1.2 only, and with the default', async function () {
      for (const protocols of ['TLSv1.3', 'TLSv1.2', undefined]) {
        await withClient(config(server, { protocols }), client => client.put(new Aerospike.Key(helper.namespace, 'tls_rejection', 'ping'), { p: 1 }))
      }
    })

    for (const [certificate, cert] of [['from another CA', 'other-client'], ['that expired', 'expired-client']]) {
      it(`fails to connect with a client certificate ${certificate}`, async function () {
        for (const protocols of ['TLSv1.3', 'TLSv1.2']) {
          const error = await connectError(config(server, { protocols, certfile: certPath(`${cert}.pem`), keyfile: certPath(`${cert}.key`) }))
          expect(error?.code, `${protocols}: ${error?.message}`).to.equal(status.ERR_CONNECTION)
        }
      })
    }

    it('fails to connect without a client certificate', async function () {
      for (const protocols of ['TLSv1.3', 'TLSv1.2']) {
        const error = await connectError(config(server, { protocols, certfile: undefined, keyfile: undefined }))
        expect(error?.code, `${protocols}: ${error?.message}`).to.equal(status.ERR_CONNECTION)
      }
    })

    for (const protocols of ['TLSv1.3', 'TLSv1.2']) {
      for (const how of Object.keys(REJECTIONS)) {
        // Skipped until the server sends a certificate alert for a blacklisted
        // certificate. Server 8.2.1 sends alert 80 (internal_error), which the
        // C client can't tell from a failure after the server processed the
        // request, so over TLS 1.3 writes come back in doubt. With access
        // control on, the login catches the rejection first.
        const waitsOnServer = protocols === 'TLSv1.3' && how === 'is blacklisted' && !server.admin
        const describeOrSkip = waitsOnServer ? describe.skip : describe
        describeOrSkip(`over ${protocols}, when the client certificate ${how} while the client runs`, function () {
          const set = `tls_rejection_${process.pid}`
          const prefix = `${protocols}-${how.split(' ')[1]}`
          const key = (command: string, id: number) => new Aerospike.Key(helper.namespace, set, `${prefix}-${command}-${id}`)

          // The ids whose key exists on the server, read once the server
          // accepts the client again.
          async function existing (command: string, ids: number[]): Promise<Set<number>> {
            await rejectClient(server, null)
            return withClient(config(server, { protocols }), async client => {
              const found = await client.batchExists(ids.map(id => key(command, id)))
              return new Set(ids.filter((_, i) => found[i].status === status.OK))
            })
          }

          // A light load opens connections, then the server starts rejecting
          // the client and the full load runs.
          async function underRejection (write: (client: Client, id: number) => Promise<unknown>): Promise<Outcome[]> {
            await rejectClient(server, null)
            return withClient(config(server, { protocols }), async client => {
              await client.put(key('light', 0), { light: 1 })
              await rejectClient(server, how)
              return load(id => write(client, id))
            })
          }

          it('reports no put (async) in doubt that the server didn\'t receive', async function () {
            const outcomes = await underRejection((client, id) => client.put(key('put', id), { id }))
            expectNoFalseInDoubt(outcomes, await existing('put', outcomes.map(o => o.id)))
          })

          it('reports no operate (async) in doubt that the server didn\'t receive', async function () {
            const outcomes = await underRejection((client, id) => client.operate(key('operate', id), [Aerospike.operations.write('id', id)]))
            expectNoFalseInDoubt(outcomes, await existing('operate', outcomes.map(o => o.id)))
          })

          it('reports no batchWrite (async) in doubt that the server didn\'t receive', async function () {
            const outcomes = await underRejection((client, id) =>
              client.batchWrite([{ type: Aerospike.batchType.BATCH_WRITE, key: key('batchWrite', id), ops: [Aerospike.operations.write('id', id)] }]).then(throwIfFailed))
            expectNoFalseInDoubt(outcomes, await existing('batchWrite', outcomes.map(o => o.id)))
          })

          it('reports no batchRemove (sync) in doubt that the server didn\'t receive', async function () {
            // Every record exists first, so a remove that happened leaves no key.
            await withClient(config(server, { protocols }), async client => {
              for (let id = 0; id < WRITES; id++) await client.put(key('batchRemove', id), { id })
            })
            const outcomes = await underRejection((client, id) => client.batchRemove([key('batchRemove', id)]).then(throwIfFailed))
            const remaining = await existing('batchRemove', outcomes.map(o => o.id))
            expectNoFalseInDoubt(outcomes, new Set(outcomes.map(o => o.id).filter(id => !remaining.has(id))))
          })
        })
      }
    }
  })
}
