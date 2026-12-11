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

// A TLS proxy in front of the test server, so the tests choose the TLS
// versions and suites the "server" accepts and see what each connection
// negotiated. It ends TLS and forwards the plain bytes to the node, so it works
// with any test server, including Community Edition.

import type { Client, TLSInfo } from '../../lib/aerospike.js'
import type { SecureContextOptions, TlsOptions } from 'node:tls'

import { once } from 'node:events'
import { createRequire } from 'node:module'
import { Worker } from 'node:worker_threads'
import { clientConfig, errorFrom, pem, testKey, testNodeAddress, tlsConfig, TLS_NAME, withClient } from './helpers.ts'

export interface ProxySession {
  // Negotiated version and suite; null when the handshake failed.
  protocol: string | null
  cipher: string | null
  // Common name of the client's certificate, when it sent one.
  clientCert: string | null
  // Why the handshake failed, as Node reports it.
  error: string | null
  // Bytes the client sent after the handshake, all forwarded to the node.
  bytesToServer: number
}

// What the proxy does with a new connection: TLS (the default), never answer
// (stall), send something that isn't TLS (notTls), or hang up once the client
// starts the handshake (hangUp). Open connections keep working.
export type NewConnections = 'tls' | 'stall' | 'notTls' | 'hangUp'

export interface ProxyWorkerData {
  upstream: { host: string, port: number }
  server: TlsOptions
  newConnections: NewConnections
}

export interface ProxyOptions {
  minVersion?: SecureContextOptions['minVersion']
  maxVersion?: SecureContextOptions['maxVersion']
  // TLS 1.2-and-older ciphers and TLS 1.3 suites, as one OpenSSL list.
  ciphers?: string
  // Server certificate, a certs.ts file pair (default server). chain-leaf is
  // chain-server without the intermediate CA, with the same key.
  cert?: 'server' | 'expired' | 'rsa-server' | 'chain-server' | 'chain-leaf'
  // Ask for a client certificate signed by the test CA.
  requestCert?: boolean
  newConnections?: NewConnections
  // Take the client's first choice of suite. By default the proxy, like any
  // Node.js TLS server, takes its own first choice among the client's suites.
  clientOrder?: boolean
}

export class TlsProxy {
  private nextId = 0

  private constructor (private readonly worker: Worker, readonly port: number) {}

  // upstream is the test node's address, "host:port".
  static async start (upstream: string, options: ProxyOptions = {}): Promise<TlsProxy> {
    const [host, port] = splitAddress(upstream)
    const cert = options.cert ?? 'server'
    const server: TlsOptions = {
      cert: pem(`${cert}.pem`),
      key: pem(`${cert === 'chain-leaf' ? 'chain-server' : cert}.key`),
      minVersion: options.minVersion ?? 'TLSv1.2',
      maxVersion: options.maxVersion ?? 'TLSv1.3',
      ciphers: options.ciphers,
      honorCipherOrder: !(options.clientOrder ?? false),
      requestCert: options.requestCert ?? false,
      rejectUnauthorized: options.requestCert ?? false,
      ca: options.requestCert ? pem('ca.pem') : undefined
    }
    const workerData: ProxyWorkerData = { upstream: { host, port }, server, newConnections: options.newConnections ?? 'tls' }
    const worker = typeScriptWorker(new URL('./proxy_worker.mts', import.meta.url), workerData)
    const [message] = await once(worker, 'message')
    return new TlsProxy(worker, message.port)
  }

  // A seed host for a client config.
  get host () {
    return { addr: '127.0.0.1', port: this.port, tlsname: TLS_NAME }
  }

  // Every connection attempt so far, in order.
  sessions (): Promise<ProxySession[]> {
    return this.request('sessions').then(reply => reply.sessions)
  }

  // Changes what happens to connections from now on.
  async setNewConnections (newConnections: NewConnections): Promise<void> {
    await this.request({ newConnections })
  }

  // Closes every open client connection with a TLS close_notify.
  async closeConnections (): Promise<void> {
    await this.request('closeConnections')
  }

  // Sends unrequested application data on every open client connection.
  async sendJunk (): Promise<void> {
    await this.request('sendJunk')
  }

  // From now on, closes any connection the client sends a request on, without
  // a TLS alert and without passing the request on to the node.
  async hangUpOnRequest (): Promise<void> {
    await this.request('hangUpOnRequest')
  }

  async close (): Promise<void> {
    await this.request('close')
    await this.worker.terminate()
  }

  private async request (request: string | { newConnections: NewConnections }): Promise<any> {
    const id = this.nextId++
    this.worker.postMessage({ id, request })
    for (;;) {
      const [reply] = await once(this.worker, 'message')
      if (reply.id === id) return reply
    }
  }
}

// A worker running a TypeScript file. Node 20 doesn't apply the main thread's
// tsx loader to worker threads, so the worker registers tsx itself first.
function typeScriptWorker (file: URL, workerData: unknown): Worker {
  const tsx = createRequire(import.meta.url).resolve('tsx/esm/api')
  const bootstrap = `require(${JSON.stringify(tsx)}).register(); import(${JSON.stringify(file.href)})`
  return new Worker(bootstrap, { eval: true, workerData })
}

function splitAddress (address: string): [string, number] {
  const at = address.lastIndexOf(':')
  return [address.slice(0, at), Number(address.slice(at + 1))]
}

// A command on each path: connect and tend (sync), put and get (async), and
// batchGet (sync, on a libuv worker thread).
export async function roundTrip (client: Client): Promise<void> {
  const key = testKey('round-trip')
  await client.put(key, { tls: 1 })
  await client.get(key)
  await client.batchGet([key])
}

// Connects through a proxy with these options and tls overrides, runs fn
// (roundTrip by default), and returns how that went and every connection the
// proxy saw.
export async function throughProxy (proxyOptions: ProxyOptions, tls: Partial<TLSInfo> = {}, fn: (client: Client) => Promise<unknown> = roundTrip): Promise<{ error: any, sessions: ProxySession[] }> {
  const proxy = await TlsProxy.start(testNodeAddress(), proxyOptions)
  try {
    const error = await errorFrom(() => withClient(clientConfig([proxy.host], tlsConfig(tls)), fn))
    return { error, sessions: await proxy.sessions() }
  } finally {
    await proxy.close()
  }
}
