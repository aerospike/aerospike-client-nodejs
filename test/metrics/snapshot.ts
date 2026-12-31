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

/* eslint-env mocha */
/* global expect */

import { expect } from 'chai';
import * as Aerospike from '../../lib/aerospike.js';
import type {
  Client as Cli, MetricsSnapshot, MetricsNode, MetricsLatency, MetricsLatencies, MetricsConnections
} from '../../lib/aerospike.js';
import * as helper from '../test_helper.ts';
import { clientConfig, snapshotOf, USAGE_CONFIG, MICROSECONDS_CONFIG } from './helpers.ts';

const ISO_8601_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/

// A counter is a number up to Number.MAX_SAFE_INTEGER and a bigint above it.
function expectCount (value: any, name: string) {
  expect(['number', 'bigint'], name).to.include(typeof value)
  if (typeof value === 'number') {
    expect(Number.isSafeInteger(value), name + ' is a safe integer').to.equal(true)
    expect(value, name).to.be.at.least(0)
  } else {
    expect(value > BigInt(Number.MAX_SAFE_INTEGER), name + ' is a bigint only above the safe range').to.equal(true)
  }
}

// A histogram that was not recorded has no buckets.
function expectLatency (latency: MetricsLatency, columns: number, name: string) {
  expect(latency, name).to.have.all.keys('buckets', 'sum', 'count', 'min', 'max')
  expect(latency.buckets, name + '.buckets').to.be.an('array')
  expect([0, columns], name + '.buckets.length').to.include(latency.buckets.length)
  let total = 0n
  for (const bucket of latency.buckets) {
    expectCount(bucket, name + '.buckets[]')
    total += BigInt(bucket)
  }
  expectCount(latency.sum, name + '.sum')
  expectCount(latency.count, name + '.count')
  expectCount(latency.min, name + '.min')
  expectCount(latency.max, name + '.max')
  // Exact also for counts above Number.MAX_SAFE_INTEGER, which are bigints.
  expect(BigInt(latency.count) === total, name + '.count equals the sum of the buckets').to.equal(true)
  expect(BigInt(latency.min) <= BigInt(latency.max), name + '.min <= max').to.equal(true)
  if (BigInt(latency.count) === 0n) {
    expect(BigInt(latency.sum) === 0n, name + '.sum without samples').to.equal(true)
    expect(BigInt(latency.min) === 0n, name + '.min without samples').to.equal(true)
    expect(BigInt(latency.max) === 0n, name + '.max without samples').to.equal(true)
  }
}

function expectLatencies (latencies: MetricsLatencies, columns: number, name: string) {
  expect(latencies, name).to.have.all.keys('read', 'write', 'batch', 'query')
  expectLatency(latencies.read, columns, name + '.read')
  expectLatency(latencies.write, columns, name + '.write')
  expectLatency(latencies.batch, columns, name + '.batch')
  expectLatency(latencies.query, columns, name + '.query')
}

function expectConnections (conns: MetricsConnections, name: string) {
  expect(conns, name).to.have.all.keys('inUse', 'inPool', 'opened', 'closed', 'recovered', 'aborted')
  for (const [field, value] of Object.entries(conns)) {
    expect(value, name + '.' + field).to.be.a('number').that.is.at.least(0)
  }
}

function expectNode (node: MetricsNode, columns: number) {
  expect(node).to.have.all.keys(
    'name', 'address', 'port', 'syncConnections', 'asyncConnections', 'connOpenFailures',
    'connTlsHandshakeFailures', 'connAuthFailures', 'namespaces', 'connLatency')
  expect(node.name).to.be.a('string').that.is.not.empty
  expect(node.address).to.be.a('string').that.is.not.empty
  expect(node.port).to.be.a('number').that.is.within(1, 65535)
  expectConnections(node.syncConnections, 'syncConnections')
  expectConnections(node.asyncConnections, 'asyncConnections')
  expect(node.connOpenFailures).to.be.a('number')
  expect(node.connTlsHandshakeFailures).to.be.a('number')
  expect(node.connAuthFailures).to.be.a('number')
  expectLatency(node.connLatency, columns, 'connLatency')
  expect(node.namespaces).to.be.an('array')
  for (const ns of node.namespaces) {
    expect(ns).to.have.all.keys(
      'name', 'errors', 'clientTimeouts', 'serverTimeouts', 'keyBusy', 'recordTooBig',
      'deviceOverload', 'bytesIn', 'bytesOut', 'latencies')
    expect(ns.name).to.be.a('string')
    for (const field of ['errors', 'clientTimeouts', 'serverTimeouts', 'keyBusy', 'recordTooBig',
      'deviceOverload', 'bytesIn', 'bytesOut']) {
      expectCount((ns as any)[field], 'namespace.' + field)
    }
    expectLatencies(ns.latencies, columns, 'namespace.latencies')
  }
}

function expectSnapshotShape (snapshot: MetricsSnapshot) {
  expect(snapshot).to.have.all.keys(
    'timestamp', 'metricsEnabled', 'operationalMetricsEnabled', 'usageMetricsEnabled',
    'clusterName', 'clientType', 'clientVersion', 'appId', 'labels',
    'recoverQueueSize', 'invalidNodeCount', 'validationOpenFailures',
    'validationTlsHandshakeFailures', 'validationAuthFailures', 'delayQueueTimeoutCount',
    'commandCount', 'retryCount', 'apiBlocking', 'apiDeferred', 'apiBackground', 'cpu', 'mem',
    'eventLoops', 'nodes', 'nodesDeparted', 'nodesDepartedPossiblyTruncated',
    'latencyUnit', 'latencyColumns', 'latencyShift', 'commandLatencies')

  expect(snapshot.timestamp).to.match(ISO_8601_UTC)
  expect(snapshot.metricsEnabled).to.be.a('boolean')
  expect(snapshot.operationalMetricsEnabled).to.be.a('boolean')
  expect(snapshot.usageMetricsEnabled).to.be.a('boolean')

  expect(snapshot.clusterName).to.be.a('string')
  expect(snapshot.clientType).to.equal('nodejs')
  expect(snapshot.clientVersion).to.be.a('string').that.is.not.empty
  expect(snapshot.appId).to.be.a('string').that.is.not.empty
  expect(snapshot.labels).to.be.an('object')
  for (const [name, value] of Object.entries(snapshot.labels)) {
    expect(name).to.be.a('string')
    expect(value).to.be.a('string')
  }

  for (const field of ['recoverQueueSize', 'invalidNodeCount', 'validationOpenFailures',
    'validationTlsHandshakeFailures', 'validationAuthFailures', 'cpu']) {
    expect((snapshot as any)[field], field).to.be.a('number').that.is.at.least(0)
  }
  for (const field of ['delayQueueTimeoutCount', 'commandCount', 'retryCount', 'apiBlocking',
    'apiDeferred', 'apiBackground', 'mem']) {
    expectCount((snapshot as any)[field], field)
  }

  expect(snapshot.eventLoops).to.be.an('array')
  for (const loop of snapshot.eventLoops) {
    expect(loop).to.have.all.keys('processSize', 'queueSize')
    expect(loop.processSize).to.be.a('number')
    expect(loop.queueSize).to.be.a('number')
  }

  expect(Object.values(Aerospike.metricsLatencyUnit)).to.include(snapshot.latencyUnit)
  // Both are 0 on a client that has never enabled metrics.
  expect(snapshot.latencyColumns).to.be.a('number').that.is.at.least(0)
  expect(snapshot.latencyShift).to.be.a('number').that.is.at.least(0)
  expectLatencies(snapshot.commandLatencies, snapshot.latencyColumns, 'commandLatencies')

  expect(snapshot.nodes).to.be.an('array')
  for (const node of snapshot.nodes) expectNode(node, snapshot.latencyColumns)
  expect(snapshot.nodesDeparted).to.be.an('array')
  for (const node of snapshot.nodesDeparted) expectNode(node, snapshot.latencyColumns)
  expect(snapshot.nodesDepartedPossiblyTruncated).to.be.a('boolean')
}

describe('Aerospike.metricsLatencyUnit #noserver', function () {
  it('has the two units with the values of the C client', function () {
    expect(Aerospike.metricsLatencyUnit).to.be.an('object')
    expect(Object.keys(Aerospike.metricsLatencyUnit).sort()).to.eql(['MICROSECONDS', 'MILLISECONDS'])
    expect(Aerospike.metricsLatencyUnit.MILLISECONDS).to.equal(0)
    expect(Aerospike.metricsLatencyUnit.MICROSECONDS).to.equal(1)
  })
})

describe('client.metricsSnapshot() without a connection #noserver', function () {
  it('is rejected on a client that has not connected', async function () {
    const client: Cli = Aerospike.client({ hosts: '127.0.0.1:3000' } as any)
    let error: any = null
    try {
      await client.metricsSnapshot()
    } catch (e) {
      error = e
    }
    expect(error).to.be.instanceof(Aerospike.AerospikeError)
    expect(error.message).to.equal('Not connected.')
  })

  it('resolves to undefined once a client that never connected is closed', async function () {
    const client: Cli = Aerospike.client({ hosts: '127.0.0.1:3000' } as any)
    client.close()
    expect(await client.metricsSnapshot()).to.equal(undefined)
  })

  it('returns a promise and takes no callback', async function () {
    const client: Cli = Aerospike.client({ hosts: '127.0.0.1:3000' } as any)
    let called = false
    const result = (client as any).metricsSnapshot(() => { called = true })
    expect(result).to.be.instanceof(Promise)
    await result.catch(() => {})
    expect(called).to.equal(false)
  })

  context('the native method', function () {
    it('throws without a callback', function () {
      const client: any = Aerospike.client({ hosts: '127.0.0.1:3000' } as any)
      expect(() => client.as_client.metricsSnapshot()).to.throw(TypeError, 'Callback must be a function')
    })

    it('passes the C client\'s error for a client that never connected', function (done) {
      const client: any = Aerospike.client({ hosts: '127.0.0.1:3000' } as any)
      client.as_client.metricsSnapshot((error: any, snapshot: any) => {
        try {
          expect(error).to.be.an('object')
          expect(error.code).to.equal(Aerospike.status.ERR_CLIENT)
          expect(snapshot).to.equal(undefined)
          done()
        } catch (e) {
          done(e)
        }
      })
    })
  })
})

describe('client.metricsSnapshot()', function () {
  this.timeout(40000)

  context('on a client that never enabled metrics', function () {
    let client: Cli

    before(async function () {
      client = await Aerospike.connect(clientConfig())
    })

    after(async function () {
      if (client) await client.close()
    })

    it('resolves to a snapshot with every field, metrics shown as disabled', async function () {
      const snapshot = await snapshotOf(client)
      expectSnapshotShape(snapshot)
      expect(snapshot.metricsEnabled).to.equal(false)
      expect(snapshot.usageMetricsEnabled).to.equal(false)
      expect(snapshot.nodes.length).to.be.at.least(1)
      expect(snapshot.nodesDeparted).to.eql([])
      expect(snapshot.nodesDepartedPossiblyTruncated).to.equal(false)
      expect(Number(snapshot.apiBlocking)).to.equal(0)
      expect(Number(snapshot.apiDeferred)).to.equal(0)
      expect(Number(snapshot.apiBackground)).to.equal(0)
      expect(Number(snapshot.commandCount)).to.equal(0)
      expect(snapshot.labels).to.eql({})
      expect(snapshot.eventLoops.length).to.be.at.least(1)
    })

    it('has no operational values while operational metrics are off', async function () {
      const snapshot = await snapshotOf(client)
      expect(snapshot.operationalMetricsEnabled).to.equal(false)
      expect(snapshot.cpu).to.equal(0)
      expect(Number(snapshot.mem)).to.equal(0)
      expect(snapshot.commandLatencies.read.buckets).to.eql([])
      for (const node of snapshot.nodes) {
        expect(node.namespaces).to.eql([])
      }
    })

    it('stamps the snapshot with the current UTC time', async function () {
      const before = Date.now()
      const snapshot = await snapshotOf(client)
      const stamp = Date.parse(snapshot.timestamp)
      // The timestamp has whole seconds.
      expect(stamp).to.be.within(before - 2000, Date.now() + 2000)
    })

    it('lists the nodes that client.getNodes() lists', async function () {
      const snapshot = await snapshotOf(client)
      const expected = client.getNodes().map((node: any) => node.name).sort()
      expect(snapshot.nodes.map(node => node.name).sort()).to.eql(expected)
    })

    it('returns a new, unfrozen object on every call', async function () {
      const first = await snapshotOf(client)
      const second = await snapshotOf(client)
      expect(second).to.not.equal(first)
      expect(second.nodes).to.not.equal(first.nodes)
      expect(second.labels).to.not.equal(first.labels)
      expect(Object.isFrozen(first)).to.equal(false)
      expect(Object.isFrozen(first.nodes)).to.equal(false)

      ;(first as any).clientType = 'changed'
      first.nodes.length = 0
      const third = await snapshotOf(client)
      expect(third.clientType).to.equal('nodejs')
      expect(third.nodes.length).to.be.at.least(1)
    })

    it('answers concurrent calls', async function () {
      const snapshots = await Promise.all(Array.from({ length: 16 }, () => snapshotOf(client)))
      for (const snapshot of snapshots) {
        expect(snapshot.timestamp).to.match(ISO_8601_UTC)
        expect(snapshot.nodes.length).to.be.at.least(1)
      }
    })

    it('leaves client.stats() as it was', async function () {
      const before = client.stats()
      await snapshotOf(client)
      const after = client.stats()
      expect(Object.keys(after).sort()).to.eql(Object.keys(before).sort())
      expect(after.nodes.length).to.equal(before.nodes.length)
      expect(after).to.not.have.property('timestamp')
      expect(after).to.not.have.property('metricsEnabled')
    })
  })

  context('with metrics enabled and disabled through the API', function () {
    let client: Cli

    before(async function () {
      client = await Aerospike.connect(clientConfig())
    })

    after(async function () {
      if (client) await client.close()
    })

    it('keeps a label named __proto__', async function () {
      const labels = JSON.parse('{"__proto__": "x", "size": "large"}')
      await client.enableMetrics({ reportDir: '', labels } as any)
      try {
        const snapshot = await snapshotOf(client)
        expect(Object.getOwnPropertyNames(snapshot.labels).sort()).to.eql(['__proto__', 'size'])
        expect(Object.getOwnPropertyDescriptor(snapshot.labels, '__proto__')!.value).to.equal('x')
      } finally {
        await client.disableMetrics()
      }
    })

    it('shows metrics as enabled, with the labels of the policy, then as disabled', async function () {
      // No metrics file: reportDir is empty.
      await client.enableMetrics({ reportDir: '', interval: 1, labels: { size: 'large', region: 'west' } } as any)
      try {
        const enabled = await snapshotOf(client)
        expectSnapshotShape(enabled)
        expect(enabled.metricsEnabled).to.equal(true)
        expect(enabled.labels).to.eql({ size: 'large', region: 'west' })
        // The defaults of a metrics policy.
        expect(enabled.latencyUnit).to.equal(Aerospike.metricsLatencyUnit.MILLISECONDS)
        expect(enabled.latencyColumns).to.equal(7)
        expect(enabled.latencyShift).to.equal(1)
      } finally {
        await client.disableMetrics()
      }
      const disabled = await snapshotOf(client)
      expectSnapshotShape(disabled)
      expect(disabled.metricsEnabled).to.equal(false)
    })

    it('keeps the last counter values after metrics are disabled', async function () {
      const key = new Aerospike.Key(helper.namespace, helper.set, 'test/metrics/snapshot/kept')
      await client.enableMetrics({ reportDir: '', interval: 1 } as any)
      let enabled: MetricsSnapshot
      try {
        await client.put(key, { i: 1 })
        await client.get(key)
        await client.remove(key)
        enabled = await snapshotOf(client)
      } finally {
        await client.disableMetrics()
      }
      expect(Number(enabled.commandCount)).to.equal(3)
      const disabled = await snapshotOf(client)
      expect(disabled.metricsEnabled).to.equal(false)
      expect(Number(disabled.commandCount)).to.equal(3)
      expect(Number(disabled.commandLatencies.write.count)).to.equal(Number(enabled.commandLatencies.write.count))
    })
  })

  context('with an application id', function () {
    it('reports Config#appId', async function () {
      const client: Cli = await Aerospike.connect({ ...clientConfig(), appId: 'metrics-snapshot-test' })
      try {
        expect((await snapshotOf(client)).appId).to.equal('metrics-snapshot-test')
      } finally {
        await client.close()
      }
    })
  })

  context('with operational and usage metrics enabled by a config file', function () {
    let client: Cli
    const keys = [0, 1, 2, 3, 4].map(i =>
      new Aerospike.Key(helper.namespace, helper.set, 'test/metrics/snapshot/' + i))

    before(async function () {
      client = await Aerospike.connect(clientConfig(USAGE_CONFIG))
    })

    after(async function () {
      if (client) {
        for (const key of keys) {
          await client.remove(key).catch(() => {})
        }
        await client.close()
      }
    })

    it('shows the three flags as enabled', async function () {
      const snapshot = await snapshotOf(client)
      expectSnapshotShape(snapshot)
      expect(snapshot.metricsEnabled).to.equal(true)
      expect(snapshot.operationalMetricsEnabled).to.equal(true)
      expect(snapshot.usageMetricsEnabled).to.equal(true)
      expect(Number(snapshot.mem)).to.be.above(0)
      expect(snapshot.commandLatencies.read.buckets).to.have.lengthOf(snapshot.latencyColumns)
    })

    it('records one batch latency sample for a batch call and one query sample for a query', async function () {
      const before = await snapshotOf(client)
      await client.batchExists(keys)
      await new Promise<void>((resolve, reject) => {
        const stream = client.query(helper.namespace, helper.set).foreach()
        stream.on('data', () => {})
        stream.on('error', reject)
        stream.on('end', () => resolve())
      })
      const after = await snapshotOf(client)
      expect(Number(after.commandLatencies.batch.count) - Number(before.commandLatencies.batch.count)).to.equal(1)
      expect(Number(after.commandLatencies.query.count) - Number(before.commandLatencies.query.count)).to.equal(1)
      expect(Number(after.commandCount) - Number(before.commandCount)).to.equal(2)
    })

    it('counts commands, bytes and latency for the namespace they ran on', async function () {
      const before = await snapshotOf(client)
      for (const key of keys) {
        await client.put(key, { i: 1, s: 'metrics' })
      }
      for (const key of keys) {
        await client.get(key)
      }
      const after = await snapshotOf(client)
      expectSnapshotShape(after)

      expect(Number(after.commandCount) - Number(before.commandCount)).to.equal(10)
      expect(Number(after.commandLatencies.write.count) - Number(before.commandLatencies.write.count)).to.equal(5)
      expect(Number(after.commandLatencies.read.count) - Number(before.commandLatencies.read.count)).to.equal(5)

      // Per namespace, summed over the nodes: the five keys can be on any node.
      const total = (snapshot: MetricsSnapshot, pick: (latencies: MetricsLatencies) => MetricsLatency) =>
        snapshot.nodes.reduce((sum, node) => {
          const ns = node.namespaces.find(entry => entry.name === helper.namespace)
          return sum + (ns ? Number(pick(ns.latencies).count) : 0)
        }, 0)
      expect(total(after, l => l.write) - total(before, l => l.write)).to.equal(5)
      expect(total(after, l => l.read) - total(before, l => l.read)).to.equal(5)

      const bytes = (snapshot: MetricsSnapshot, field: 'bytesIn' | 'bytesOut') =>
        snapshot.nodes.reduce((sum, node) => {
          const ns = node.namespaces.find(entry => entry.name === helper.namespace)
          return sum + (ns ? Number(ns[field]) : 0)
        }, 0)
      expect(bytes(after, 'bytesIn')).to.be.above(bytes(before, 'bytesIn'))
      expect(bytes(after, 'bytesOut')).to.be.above(bytes(before, 'bytesOut'))

      // The commands opened at least one connection, so its latency was recorded.
      const opened = after.nodes.filter(node => Number(node.connLatency.count) > 0)
      expect(opened.length).to.be.at.least(1)
      for (const node of opened) {
        expect(node.connLatency.buckets).to.have.lengthOf(after.latencyColumns)
      }
    })

    it('does not reset counters when read', async function () {
      await client.put(keys[0], { i: 1 })
      const first = await snapshotOf(client)
      expect(Number(first.commandCount)).to.be.above(0)
      expect(Number(first.commandLatencies.write.count)).to.be.above(0)
      const second = await snapshotOf(client)
      expect(Number(second.commandCount)).to.equal(Number(first.commandCount))
      expect(Number(second.apiDeferred)).to.equal(Number(first.apiDeferred))
      expect(Number(second.commandLatencies.write.count)).to.equal(Number(first.commandLatencies.write.count))
    })
  })

  context('with the latency unit set to microseconds by a config file', function () {
    let client: Cli

    before(async function () {
      client = await Aerospike.connect(clientConfig(MICROSECONDS_CONFIG))
    })

    after(async function () {
      if (client) await client.close()
    })

    it('reports the unit, the columns and the shift of the config file', async function () {
      const snapshot = await snapshotOf(client)
      expectSnapshotShape(snapshot)
      expect(snapshot.latencyUnit).to.equal(Aerospike.metricsLatencyUnit.MICROSECONDS)
      expect(snapshot.latencyColumns).to.equal(5)
      expect(snapshot.latencyShift).to.equal(3)
      expect(snapshot.commandLatencies.read.buckets).to.have.lengthOf(5)
    })
  })

  context('around connect and close', function () {
    it('is rejected while the client is still connecting', async function () {
      const client: Cli = Aerospike.client(clientConfig())
      const connecting = client.connect()
      let error: any = null
      try {
        await client.metricsSnapshot()
      } catch (e) {
        error = e
      }
      await connecting
      await client.close()
      expect(error).to.be.instanceof(Aerospike.AerospikeError)
      expect(error.message).to.equal('Not connected.')
    })

    it('resolves to undefined after close()', async function () {
      const client: Cli = await Aerospike.connect(clientConfig())
      expect(await client.metricsSnapshot()).to.be.an('object')
      await client.close()
      expect(await client.metricsSnapshot()).to.equal(undefined)
      // And keeps doing so.
      expect(await client.metricsSnapshot()).to.equal(undefined)
    })

    it('is skipped by the native method once the client is closed', function (done) {
      Aerospike.connect(clientConfig()).then((client: any) => {
        client.close()
        client.as_client.metricsSnapshot((error: any, snapshot: any) => {
          try {
            expect(error).to.equal(null)
            expect(snapshot).to.equal(undefined)
            done()
          } catch (e) {
            done(e)
          }
        })
      }, done)
    })

    it('works again when a client closed before its first connect is connected', async function () {
      const client: Cli = Aerospike.client(clientConfig())
      client.close()
      expect(await client.metricsSnapshot()).to.equal(undefined)
      await client.connect()
      try {
        expect(await client.metricsSnapshot()).to.be.an('object')
      } finally {
        await client.close()
      }
    })

    it('resolves to a snapshot or to undefined when close() is called while it is read', async function () {
      // Either order is valid; neither may fail or crash.
      for (let round = 0; round < 10; round++) {
        const client: Cli = await Aerospike.connect(clientConfig())
        const pending = [client.metricsSnapshot(), client.metricsSnapshot(), client.metricsSnapshot()]
        const closing = client.close()
        const results = await Promise.all(pending)
        await closing
        for (const result of results) {
          if (result !== undefined) {
            expect(result.timestamp).to.match(ISO_8601_UTC)
            expect(result.clientType).to.equal('nodejs')
          }
        }
        expect(await client.metricsSnapshot()).to.equal(undefined)
      }
    })
  })
})
