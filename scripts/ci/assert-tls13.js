#!/usr/bin/env node
'use strict'

/**
 * Fails unless the prebuild just built offers TLS 1.3.
 *
 * The C client compiles TLS 1.3 in only against OpenSSL 1.1.1 or later headers
 * (not LibreSSL). Built against anything older, it silently offers TLS 1.2
 * only, and rejects protocols 'TLSv1.3' before it connects. So the check
 * connects to a local port nothing listens on: with TLS 1.3 compiled in,
 * connect fails to reach the port (ERR_CONNECTION, or ERR_TIMEOUT where the
 * refusal is slow, as on Windows); without it, connect fails on the setting
 * (ERR_TLS_ERROR).
 */
const net = require('net')
const path = require('path')

const root = path.join(__dirname, '..', '..')
const { resolveNativeBinding } = require('../resolve-native-binding')
const Aerospike = require('../../lib/aerospike')

const UNREACHABLE = [Aerospike.status.ERR_CONNECTION, Aerospike.status.ERR_TIMEOUT]

function fail (message) {
  console.error(`ERROR: ${message}`)
  process.exit(1)
}

function unusedPort () {
  return new Promise(resolve => {
    const server = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close(() => resolve(port))
    })
  })
}

async function main () {
  const tag = `${process.platform}-${process.arch}`
  const built = path.join(root, 'prebuilds', tag, `node.abi${process.versions.modules}.node`)
  const loaded = resolveNativeBinding(root)
  if (loaded !== built) {
    fail(`expected to check ${built}, but the client loads ${loaded}`)
  }

  // The C client logs the expected connect failure through the default logging.
  Aerospike.setDefaultLogging({ level: Aerospike.log.OFF })
  const client = Aerospike.client({
    hosts: [{ addr: '127.0.0.1', port: await unusedPort() }],
    tls: { enable: true, protocols: 'TLSv1.3' },
    connTimeoutMs: 5000,
    log: { level: Aerospike.log.OFF }
  })
  try {
    await client.connect()
    fail('connected to a port nothing listens on')
  } catch (error) {
    if (error.code === Aerospike.status.ERR_TLS_ERROR) {
      fail(`TLS 1.3 is not compiled in: ${error.message}`)
    }
    if (!UNREACHABLE.includes(error.code)) {
      fail(`unexpected connect error ${error.code}: ${error.message}`)
    }
  } finally {
    client.close()
  }
  console.log(`TLS 1.3 ok: ${path.relative(root, built)} (Node ${process.version}, runtime OpenSSL ${process.versions.openssl})`)
}

main()
