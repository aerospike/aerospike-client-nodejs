# TLS tests

| File | What it checks | Needs |
| --- | --- | --- |
| `config.ts` | Every `protocols` and `cipherSuite` rule, its error and its warning, and unusual values | Nothing (`#noserver`) |
| `versions.ts` | All 16 sets of TLS versions: rejected, can't connect, or which version is used | The test server |
| `negotiation.ts` | Which TLS version each connection uses | The test server |
| `ciphers.ts` | Which cipher suite each connection uses | The test server |
| `certificates.ts` | Server certificate checks (CA, expiry, name, RSA, intermediate CA) and client certificates (encrypted key), over TLS 1.2 and 1.3 | The test server |
| `commands.ts` | Every kind of command over TLS 1.3 | The test server |
| `pool.ts` | Idle pooled connections: reused, closed by the server, or sent data nobody asked for | The test server |
| `failures.ts` | Servers that break the handshake: no answer, not TLS, hang-up | The test server |
| `in_doubt.ts` | A connection closed without an alert after the command: the write is in doubt | The test server |
| `rejection.ts` | A server that rejects the client certificate while the client runs: no write in doubt that the server didn't receive, with access control off and on | An Enterprise server with TLS 1.3 |
| `cluster.ts` | A cluster over TLS: finding every node and using it | An Enterprise cluster with TLS 1.3 |

## The proxy

Most files connect through a TLS proxy (`proxy.ts`). The proxy accepts the
TLS versions, suites and certificates a test chooses, records what every
connection used, and forwards the plain bytes to the test server. So these
tests run against any single-node Enterprise test server, with or without
access control, and skip when the test server is Community Edition (it doesn't
answer a TLS client's request for its peers), uses TLS itself or has more than
one node. A
test can also make the proxy break new connections or disturb open ones.

The proxy can't stand in for `rejection.ts`: a Node.js TLS server that rejects
a client certificate closes the connection without a TLS alert, and the client
treats the alert specially.

## Enterprise servers

`server/start.sh` starts an Enterprise server with TLS 1.2 and 1.3 from
`server/aerospike.conf`, and prints the environment the tests need:

    $ DOCKER=podman FEATURE_KEY=~/features.conf test/tls/server/start.sh <server image>
    export AEROSPIKE_TLS_CERTS=/tmp/... AEROSPIKE_TLS_HOST=127.0.0.1:4333 AEROSPIKE_TLS_SERVER_DIR=/tmp/...

`SECURITY=1` turns access control on (`AEROSPIKE_TLS_SECURE_*`, port 4334), and
`NODES=3` starts a cluster (`AEROSPIKE_TLS_CLUSTER_*`, ports 4341-4343). Export
what the first one prints before starting the next, so all of them share one
set of certificates, then:

    $ npm run test-ci-single -- test/test_helper.ts test/tls/rejection.ts test/tls/cluster.ts

Tests whose server isn't set up are skipped.

## Certificates

No certificates or keys are kept in git. `certs.ts` makes a new set for each
test run, in a temporary directory: CAs, server certificates (EC, RSA,
expired, signed by an intermediate CA) and client certificates (plain,
encrypted key, expired, from another CA). `server/start.sh` makes a set for its
servers and prints `AEROSPIKE_TLS_CERTS`, so the tests use the same set.
