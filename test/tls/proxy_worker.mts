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

// The TLS proxy of proxy.ts. It runs on a thread of its own because the
// client's connect() blocks the JavaScript thread until it has reached a node.

import * as net from 'node:net'
import * as tls from 'node:tls'
import { parentPort, workerData } from 'node:worker_threads'
import type { NewConnections, ProxySession, ProxyWorkerData } from './proxy.ts'

const { upstream, server: serverOptions } = workerData as ProxyWorkerData
let newConnections: NewConnections = workerData.newConnections
const sessions: ProxySession[] = []
const open = new Set<net.Socket>()
// The client side of each open connection, and its TCP socket by client port.
const clients = new Set<tls.TLSSocket>()
const tcpByPort = new Map<number, net.Socket>()
// When set, a request on any connection closes it instead of reaching the node.
let hangUpOnRequest = false

function commonName (socket: tls.TLSSocket): string | null {
  const name = socket.getPeerCertificate().subject?.CN
  return typeof name === 'string' ? name : null
}

const tlsServer = tls.createServer(serverOptions, socket => {
  const session: ProxySession = {
    protocol: socket.getProtocol(),
    cipher: socket.getCipher().name,
    clientCert: commonName(socket),
    error: null,
    bytesToServer: 0
  }
  sessions.push(session)
  clients.add(socket)
  socket.on('close', () => clients.delete(socket))
  const node = net.connect(upstream.port, upstream.host)
  for (const s of [socket, node]) {
    open.add(s)
    s.on('close', () => open.delete(s))
  }
  socket.on('data', data => {
    if (hangUpOnRequest) {
      // Close the TCP connection under TLS, so the client gets no TLS alert.
      tcpByPort.get(socket.remotePort!)?.destroy()
      return
    }
    session.bytesToServer += data.length
    node.write(data)
  })
  node.on('data', data => socket.write(data))
  socket.on('error', () => node.destroy())
  node.on('error', () => socket.destroy())
  socket.on('close', () => node.destroy())
  node.on('close', () => socket.destroy())
})

tlsServer.on('tlsClientError', error => {
  sessions.push({ protocol: null, cipher: null, clientCert: null, error: (error as any).code ?? error.message, bytesToServer: 0 })
})

// Every connection arrives here first, and newConnections decides what
// happens to it: TLS as usual, no answer at all, a reply that isn't TLS, or a
// hang-up once the client starts the handshake.
const server = net.createServer(raw => {
  // A closed socket no longer has its remote port, so keep it.
  const port = raw.remotePort!
  open.add(raw)
  tcpByPort.set(port, raw)
  raw.on('close', () => {
    open.delete(raw)
    tcpByPort.delete(port)
  })
  raw.on('error', () => {})
  switch (newConnections) {
    case 'tls':
      tlsServer.emit('connection', raw)
      break
    case 'stall':
      break
    case 'notTls':
      raw.end('HTTP/1.1 400 Bad Request\r\n\r\n')
      break
    case 'hangUp':
      raw.once('data', () => raw.destroy())
      break
  }
})

server.listen(0, '127.0.0.1', () => {
  parentPort!.postMessage({ port: (server.address() as net.AddressInfo).port })
})

parentPort!.on('message', ({ id, request }: { id: number, request: any }) => {
  if (request === 'sessions') {
    parentPort!.postMessage({ id, sessions })
  } else if (request === 'closeConnections') {
    // A TLS close_notify on every connection, as a server closing idle ones.
    for (const socket of clients) socket.end()
    parentPort!.postMessage({ id })
  } else if (request === 'sendJunk') {
    // Application data the client never asked for, on every connection.
    for (const socket of clients) socket.write('junk')
    parentPort!.postMessage({ id })
  } else if (request === 'hangUpOnRequest') {
    hangUpOnRequest = true
    parentPort!.postMessage({ id })
  } else if (request.newConnections) {
    newConnections = request.newConnections
    parentPort!.postMessage({ id })
  } else if (request === 'close') {
    for (const s of open) s.destroy()
    server.close(() => parentPort!.postMessage({ id }))
  }
})
