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

// Shared plumbing for the TLS tests, so the test files stay short.

import type { Suite } from 'mocha'
import type { Client, ConfigOptions, TLSInfo } from '../../lib/aerospike.js'

import { execFileSync } from 'node:child_process'
import * as fs from 'node:fs'
import * as net from 'node:net'
import * as os from 'node:os'
import * as path from 'node:path'
import * as url from 'node:url'
import * as Aerospike from '../../lib/aerospike.js'
import * as helper from '../test_helper.ts'

// The certificates (certs.ts): the set server/start.sh made when
// AEROSPIKE_TLS_CERTS names it, so the tests and its servers agree, otherwise
// a new set for this run.
const CERTS = process.env.AEROSPIKE_TLS_CERTS ?? newCerts()

// Runs certs.ts in a child process, since making certificates is async and
// the tests need the files before they start.
function newCerts (): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aerospike-tls-'))
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }))
  execFileSync(process.execPath, ['--import', 'tsx', path.join(path.dirname(url.fileURLToPath(import.meta.url)), 'certs.ts'), dir])
  return dir
}

// The name in the test server certificates.
export const TLS_NAME = 'aerospike-tls-test'

// Path of a certificate or key file.
export function certPath (file: string): string {
  return path.join(CERTS, file)
}

export function pem (file: string): Buffer {
  return fs.readFileSync(certPath(file))
}

// Ciphers for TLS 1.0 and 1.1, which need OpenSSL security level 0 on both
// sides.
export const LEGACY_CIPHERS = 'DEFAULT:@SECLEVEL=0'

// The error for a protocols value that selects no TLS version.
export function noVersion (protocols: string): string {
  return `TLS protocols '${protocols}' select no protocol version - name at least one (for example TLSv1.2 or TLSv1.3), or leave protocols unset (NULL) for the default`
}

// TLS settings that trust the test CA and present the test client
// certificate, with overrides.
export function tlsConfig (overrides: Partial<TLSInfo> = {}): TLSInfo {
  return {
    enable: true,
    cafile: certPath('ca.pem'),
    certfile: certPath('client.pem'),
    keyfile: certPath('client.key'),
    ...overrides
  }
}

// A client config for hosts, with a short connect timeout and the test
// suite's error limit, which the tests' failed commands stay below.
export function clientConfig (hosts: ConfigOptions['hosts'], tls: TLSInfo, extra: Partial<ConfigOptions> = {}): ConfigOptions {
  return {
    hosts,
    tls,
    connTimeoutMs: 2000,
    maxErrorRate: helper.config.maxErrorRate,
    errorRateWindow: helper.config.errorRateWindow,
    log: helper.config.log,
    ...extra
  }
}

// A client config for the test node reached through a proxy. The proxy
// forwards to the test node, so the client logs in as the tests do when the
// test node has access control on.
export function proxyConfig (host: { addr: string, port: number, tlsname?: string }, tls: TLSInfo, extra: Partial<ConfigOptions> = {}): ConfigOptions {
  const login = helper.config.user ? { user: helper.config.user, password: helper.config.password } : {}
  return clientConfig([host], tls, { ...login, ...extra })
}

// Runs fn with a connected client and always closes it, also when connect
// fails: a client left open keeps the process running.
export async function withClient<T> (config: ConfigOptions, fn: (client: Client) => Promise<T>): Promise<T> {
  const client = Aerospike.client(config)
  try {
    await client.connect()
    return await fn(client)
  } finally {
    client.close()
  }
}

// The error connect fails with, or null when it connects.
export async function connectError (config: ConfigOptions): Promise<any> {
  try {
    await withClient(config, async () => {})
    return null
  } catch (error) {
    return error
  }
}

// What fn threw or rejected with, or null.
export async function errorFrom (fn: () => Promise<unknown>): Promise<any> {
  try {
    await fn()
    return null
  } catch (error) {
    return error
  }
}

// Sends the client's log to a file while fn runs, and returns what it logged.
// The client logs TLS setup through the default logging, so this is global.
export async function capturedLog (fn: () => Promise<unknown>, level = Aerospike.log.WARN): Promise<string> {
  const file = path.join(os.tmpdir(), `aerospike-tls-${process.pid}-${Date.now()}.log`)
  const fd = fs.openSync(file, 'w+')
  Aerospike.setDefaultLogging({ level, file: fd })
  try {
    await fn()
    return fs.readFileSync(file, 'utf8')
  } finally {
    Aerospike.setDefaultLogging(helper.config.log ?? {})
    fs.closeSync(fd)
    fs.rmSync(file, { force: true })
  }
}

// A local address nothing listens on, so connect fails fast after the client
// has set up TLS: a setting the client rejects fails with ERR_TLS_ERROR before
// that, and one it accepts fails with ERR_CONNECTION.
export async function unusedHost (): Promise<{ addr: string, port: number, tlsname: string }> {
  const server = net.createServer()
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as net.AddressInfo
  await new Promise(resolve => server.close(resolve))
  return { addr: '127.0.0.1', port, tlsname: TLS_NAME }
}

// Proxy tests need a single Enterprise test node that doesn't use TLS itself:
// a client that connects through the proxy only learns about the seed node,
// and asks it for its TLS peers, which Community Edition doesn't answer.
export function skipUnlessProxyUsable (ctx: Suite): void {
  ctx.beforeAll(function () {
    if (helper.options.cafile) this.skip()
    if (helper.client.getNodes().length !== 1) this.skip()
    if (!helper.cluster.isEnterprise()) this.skip()
  })
}

// The address of the test node, "host:port", which the proxy forwards to.
export function testNodeAddress (): string {
  return helper.client.getNodes()[0].address
}

// A key in the shared test namespace and set.
export function testKey (id: string | number): Aerospike.Key {
  return new Aerospike.Key(helper.namespace, helper.set, `tls-${id}`)
}
