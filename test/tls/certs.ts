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

// Makes the TLS test certificates, so none are kept in git. The tests and
// server/start.sh run `node --import tsx certs.ts <dir>`.
//
//   ca.pem                  CA that signs the server and client certificates
//   other-ca.pem            CA that signs nothing the tests trust
//   server.pem/.key         server certificate for aerospike-tls-test and 127.0.0.1
//   expired.pem/.key        the same names, expired in 2020
//   rsa-server.pem/.key     the same names, with an RSA key (the others use EC P-256)
//   chain-server.pem/.key   the same names, signed by an intermediate CA that ca.pem
//                           signed; the file holds the certificate and the intermediate
//   chain-leaf.pem          the same certificate without the intermediate
//   client.pem/.key         client certificate, signed by ca.pem
//   client-encrypted.key    client.key encrypted with the password "secret"
//   expired-client.pem/.key client certificate, expired in 2020
//   other-client.pem/.key   client certificate, signed by other-ca.pem

// @peculiar/x509 needs the reflect-metadata polyfill loaded first.
import 'reflect-metadata'
import * as crypto from 'node:crypto'
import * as fs from 'node:fs'
import * as path from 'node:path'
import * as url from 'node:url'
import * as x509 from '@peculiar/x509'

x509.cryptoProvider.set(globalThis.crypto)

const { subtle } = globalThis.crypto
const EC = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }
const RSA = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }
const VALID = { notBefore: new Date('2026-01-01T00:00:00Z'), notAfter: new Date('2126-01-01T00:00:00Z') }
const EXPIRED = { notBefore: new Date('2020-01-01T00:00:00Z'), notAfter: new Date('2020-01-02T00:00:00Z') }
const SERVER_AUTH = '1.3.6.1.5.5.7.3.1'
const CLIENT_AUTH = '1.3.6.1.5.5.7.3.2'

type Algorithm = typeof EC | typeof RSA
type Issued = { cert: x509.X509Certificate, keys: CryptoKeyPair }

function keys (algorithm: Algorithm = EC): Promise<CryptoKeyPair> {
  return subtle.generateKey(algorithm, true, ['sign', 'verify']) as Promise<CryptoKeyPair>
}

// A random positive serial number, as hex.
function serial (): string {
  const bytes = crypto.randomBytes(16)
  bytes[0] &= 0x7f
  return bytes.toString('hex')
}

async function ca (name: string, issuer?: Issued): Promise<Issued> {
  const pair = await keys()
  const options = {
    serialNumber: serial(),
    ...VALID,
    signingAlgorithm: EC,
    extensions: [
      new x509.BasicConstraintsExtension(true, undefined, true),
      new x509.KeyUsagesExtension(x509.KeyUsageFlags.keyCertSign | x509.KeyUsageFlags.cRLSign, true),
      await x509.SubjectKeyIdentifierExtension.create(pair.publicKey)
    ]
  }
  const cert = issuer
    ? await x509.X509CertificateGenerator.create({ ...options, subject: `CN=${name}`, issuer: issuer.cert.subject, signingKey: issuer.keys.privateKey, publicKey: pair.publicKey })
    : await x509.X509CertificateGenerator.createSelfSigned({ ...options, name: `CN=${name}`, keys: pair })
  return { cert, keys: pair }
}

async function leaf (issuer: Issued, name: string, usage: string, { algorithm = EC as Algorithm, validity = VALID, server = false } = {}): Promise<Issued> {
  const pair = await keys(algorithm)
  const extensions: x509.Extension[] = [
    new x509.ExtendedKeyUsageExtension([usage]),
    await x509.AuthorityKeyIdentifierExtension.create(issuer.keys.publicKey)
  ]
  if (server) {
    extensions.push(new x509.SubjectAlternativeNameExtension([{ type: 'dns', value: 'aerospike-tls-test' }, { type: 'ip', value: '127.0.0.1' }]))
  }
  const cert = await x509.X509CertificateGenerator.create({
    serialNumber: serial(),
    subject: `CN=${name}`,
    issuer: issuer.cert.subject,
    ...validity,
    signingAlgorithm: EC,
    signingKey: issuer.keys.privateKey,
    publicKey: pair.publicKey,
    extensions
  })
  return { cert, keys: pair }
}

function privateKey (pair: Issued, passphrase?: string): string {
  const key = crypto.KeyObject.from(pair.keys.privateKey)
  return passphrase
    ? key.export({ type: 'pkcs8', format: 'pem', cipher: 'aes-256-cbc', passphrase }) as string
    : key.export({ type: 'pkcs8', format: 'pem' }) as string
}

// Writes the certificates into dir and returns it.
export async function generateCerts (dir: string): Promise<string> {
  fs.mkdirSync(dir, { recursive: true })
  const write = (file: string, content: string) => fs.writeFileSync(path.join(dir, file), content)
  const writePair = (name: string, pair: Issued) => {
    write(`${name}.pem`, pair.cert.toString('pem'))
    write(`${name}.key`, privateKey(pair))
  }

  const root = await ca('Aerospike Node.js TLS test CA')
  const other = await ca('Aerospike Node.js TLS test other CA')
  const intermediate = await ca('Aerospike Node.js TLS test intermediate CA', root)
  write('ca.pem', root.cert.toString('pem'))
  write('other-ca.pem', other.cert.toString('pem'))

  writePair('server', await leaf(root, 'aerospike-tls-test', SERVER_AUTH, { server: true }))
  writePair('expired', await leaf(root, 'aerospike-tls-test', SERVER_AUTH, { server: true, validity: EXPIRED }))
  writePair('rsa-server', await leaf(root, 'aerospike-tls-test', SERVER_AUTH, { server: true, algorithm: RSA }))

  const chain = await leaf(intermediate, 'aerospike-tls-test', SERVER_AUTH, { server: true })
  write('chain-leaf.pem', chain.cert.toString('pem'))
  write('chain-server.pem', chain.cert.toString('pem') + '\n' + intermediate.cert.toString('pem'))
  write('chain-server.key', privateKey(chain))

  const client = await leaf(root, 'aerospike-tls-test-client', CLIENT_AUTH)
  writePair('client', client)
  write('client-encrypted.key', privateKey(client, 'secret'))
  writePair('expired-client', await leaf(root, 'aerospike-tls-test-client', CLIENT_AUTH, { validity: EXPIRED }))
  writePair('other-client', await leaf(other, 'aerospike-tls-test-other-client', CLIENT_AUTH))
  return dir
}

if (process.argv[1] === url.fileURLToPath(import.meta.url)) {
  generateCerts(process.argv[2] ?? '.').then(dir => console.log(`certificates in ${path.resolve(dir)}`))
}
