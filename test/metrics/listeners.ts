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
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import * as Aerospike from '../../lib/aerospike.js';
import type { Client as Cli, ConfigPolicies } from '../../lib/aerospike.js';
import * as helper from '../test_helper.ts';
import { clientConfig } from './helpers.ts';

// When the listeners of a policy or of the client config are called: around
// connect and close, when a policy is replaced, and when the C client restarts
// metrics because the metrics section of the config file changed.
describe('metrics listeners', function () {
  this.timeout(40000)

  let dir: string
  let configFile: string
  let client: Cli | null = null
  let generation = 0

  type Counts = { enable: number, snapshot: number, nodeClose: number, disable: number }

  function countingListeners (counts: Counts) {
    return new Aerospike.MetricsListeners({
      enableListener: () => { counts.enable++ },
      snapshotListener: () => { counts.snapshot++ },
      nodeCloseListener: () => { counts.nodeClose++ },
      disableListener: () => { counts.disable++ }
    })
  }

  const policyWith = (counts: Counts) => new Aerospike.MetricsPolicy({
    reportDir: '',
    interval: 1,
    metricsListeners: countingListeners(counts)
  })

  const noCounts = (): Counts => ({ enable: 0, snapshot: 0, nodeClose: 0, disable: 0 })

  function writeConfig (dynamic: string) {
    generation++
    fs.writeFileSync(configFile, [
      'metadata:',
      '  app_name: listeners',
      '  generation: ' + generation,
      '  version: 0.0.1',
      'dynamic:',
      dynamic,
      'static:',
      '  client:',
      '    config_interval: 1000',
      ''
    ].join('\n'))
  }

  const NO_METRICS = '  write:\n    send_key: true'
  const metricsWith = (columns: number) => [
    '  metrics:',
    '    enabled: true',
    '    extended:',
    '      operational:',
    '        enabled: true',
    '        latency_columns: ' + columns
  ].join('\n')

  async function until (what: string, condition: () => boolean) {
    const deadline = Date.now() + 15000
    while (!condition()) {
      if (Date.now() > deadline) throw new Error('timed out waiting for ' + what)
      await new Promise(resolve => setTimeout(resolve, 100))
    }
  }

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

  async function connect (policies?: ConfigPolicies): Promise<Cli> {
    const config = clientConfig(configFile, 1000)
    if (policies) config.policies = policies
    client = await Aerospike.connect(config)
    return client
  }

  beforeEach(function () {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'metrics-listeners-'))
    configFile = path.join(dir, 'config.yml')
    writeConfig(NO_METRICS)
  })

  afterEach(async function () {
    if (client) await client.close()
    client = null
    fs.rmSync(dir, { recursive: true, force: true })
  })

  it('keeps calling the listeners of enableMetrics(policy) after each restart', async function () {
    const counts = noCounts()
    const c = await connect()
    await c.enableMetrics(policyWith(counts))
    await until('a first snapshot', () => counts.snapshot > 0)

    for (const [restart, columns] of [5, 6].entries()) {
      writeConfig(metricsWith(columns))
      await until('the restart', () => counts.enable === restart + 2)
      expect(counts.disable).to.equal(restart + 1)

      const seen = counts.snapshot
      await until('a snapshot after the restart', () => counts.snapshot > seen)
      expect((await c.metricsSnapshot())!.latencyColumns).to.equal(columns)

      // The config file controls metrics now, so this call changes nothing
      // and the listeners stay in use.
      await c.disableMetrics()
      expect((await c.metricsSnapshot())!.metricsEnabled).to.equal(true)
    }
    expect(counts.nodeClose).to.equal(0)
  })

  it('keeps calling the listeners of the client config after each restart', async function () {
    const counts = noCounts()
    const c = await connect({
      metrics: { reportDir: '', interval: 1, metricsListeners: countingListeners(counts) }
    })
    await c.enableMetrics()
    await until('a first snapshot', () => counts.snapshot > 0)

    for (const [restart, columns] of [5, 6].entries()) {
      writeConfig(metricsWith(columns))
      await until('the restart', () => counts.enable === restart + 2)
      expect(counts.disable).to.equal(restart + 1)

      const seen = counts.snapshot
      await until('a snapshot after the restart', () => counts.snapshot > seen)
    }
  })

  context('with listeners in the client config and metrics enabled by the config file', function () {
    it('connects and calls them when the file enables metrics from the start', async function () {
      const counts = noCounts()
      writeConfig(metricsWith(5))
      const c = await connect({
        metrics: { reportDir: '', interval: 1, metricsListeners: countingListeners(counts) }
      })
      await until('a first snapshot', () => counts.snapshot > 0)
      expect(counts.enable).to.equal(1)
      expect((await c.metricsSnapshot())!.metricsEnabled).to.equal(true)
    })

    it('calls them when the file enables metrics later, without enableMetrics()', async function () {
      const counts = noCounts()
      const c = await connect({
        metrics: { reportDir: '', interval: 1, metricsListeners: countingListeners(counts) }
      })
      expect((await c.metricsSnapshot())!.metricsEnabled).to.equal(false)
      writeConfig(metricsWith(5))
      await until('a first snapshot', () => counts.snapshot > 0)
      expect(counts.enable).to.equal(1)
      expect(counts.disable).to.equal(0)
    })
  })

  context('with listeners in the client config while connect fails or is cancelled', function () {
    const seed = () => {
      const host: any = (helper.config.hosts as any[])[0]
      return { addr: host.addr, port: host.port }
    }
    const unreachable = { addr: '127.0.0.1', port: 1 }

    // A client that finds its seed through `refresh`, with metrics enabled
    // by the config file and listeners in the client config.
    function clientWith (counts: Counts, refresh: () => any): Cli {
      writeConfig(metricsWith(5))
      const config = clientConfig(configFile, 1000)
      config.hosts = []
      config.connTimeoutMs = 1000
      config.log = { level: Aerospike.log.OFF }
      config.discovery = {
        provider: { refreshSeedCandidates: refresh, needsPeriodicRefresh: () => false },
        refreshTimeoutMs: 3000
      }
      config.policies = { metrics: { reportDir: '', interval: 1, metricsListeners: countingListeners(counts) } }
      return new Aerospike.Client(config)
    }

    const failure = (connecting: Promise<unknown>) => connecting.then(() => null, (error: any) => error)

    it('runs no listener for a connect that failed, before or after close()', async function () {
      const counts = noCounts()
      const c = clientWith(counts, () => [unreachable])
      expect(await failure(c.connect())).to.be.instanceof(Error)
      expect(await failure(c.connect())).to.be.instanceof(Error)
      await sleep(500)
      expect(counts, 'after two failed connects').to.deep.equal(noCounts())
      c.close()
      await sleep(1500)
      expect(counts, 'after close()').to.deep.equal(noCounts())
    })

    it('runs no listener for a connect to plain hosts that failed, before or after close()', async function () {
      const counts = noCounts()
      writeConfig(metricsWith(5))
      const config = clientConfig(configFile, 1000)
      config.hosts = '127.0.0.1:1'
      config.connTimeoutMs = 1000
      config.log = { level: Aerospike.log.OFF }
      config.policies = { metrics: { reportDir: '', interval: 1, metricsListeners: countingListeners(counts) } }
      const c = new Aerospike.Client(config)
      expect(await failure(c.connect())).to.be.instanceof(Error)
      expect(await failure(c.connect())).to.be.instanceof(Error)
      await sleep(500)
      expect(counts, 'after two failed connects').to.deep.equal(noCounts())
      c.close()
      await sleep(1500)
      expect(counts, 'after close()').to.deep.equal(noCounts())
    })

    it('runs the listeners of the connect that succeeds after one that failed', async function () {
      const counts = noCounts()
      let attempt = 0
      client = clientWith(counts, () => [attempt++ === 0 ? unreachable : seed()])
      expect(await failure(client.connect())).to.be.instanceof(Error)
      await client.connect()
      await until('a first snapshot', () => counts.snapshot > 0)
      expect(counts.enable).to.equal(1)
      expect(counts.disable).to.equal(0)
    })

    it('runs no listener before connect() has resolved', async function () {
      const counts = noCounts()
      client = clientWith(counts, async () => {
        await sleep(100)
        return [seed()]
      })
      let atConnect: Counts | null = null
      await client.connect().then(() => { atConnect = { ...counts } })
      expect(atConnect).to.deep.equal(noCounts())
      await until('the enable listener', () => counts.enable === 1)
    })

    it('runs no listener when close() is called while connect runs', async function () {
      const counts = noCounts()
      const c = clientWith(counts, async () => {
        await sleep(300)
        return [seed()]
      })
      const connecting = failure(c.connect())
      c.close()
      expect(await connecting).to.be.instanceof(Error)
      await sleep(1500)
      expect(counts).to.deep.equal(noCounts())
    })
  })

  it('uses config-file labels and restores policy labels when removed', async function () {
    type Labels = { [key: string]: string }
    let enables = 0
    const seen: Array<{ enables: number, labels: Labels }> = []
    const c = await connect()
    await c.enableMetrics(new Aerospike.MetricsPolicy({
      reportDir: '',
      interval: 1,
      labels: { source: 'policy' },
      metricsListeners: new Aerospike.MetricsListeners({
        enableListener: () => { enables++ },
        snapshotListener: (cluster: any) => { seen.push({ enables, labels: cluster.labels }) },
        nodeCloseListener: () => {},
        disableListener: () => {}
      })
    }))
    // The labels of the first snapshot after the nth enable event.
    const labelsAfter = async (n: number): Promise<Labels> => {
      await until('a snapshot after enable event ' + n, () => seen.some(snapshot => snapshot.enables === n))
      return seen.find(snapshot => snapshot.enables === n)!.labels
    }
    expect(await labelsAfter(1)).to.eql({ source: 'policy' })

    writeConfig(metricsWith(5) + '\n    labels:\n      source: file')
    expect(await labelsAfter(2)).to.eql({ source: 'file' })
    expect((await c.metricsSnapshot())!.labels).to.eql({ source: 'file' })

    writeConfig(metricsWith(6))
    expect(await labelsAfter(3)).to.eql({ source: 'policy' })
    expect((await c.metricsSnapshot())!.labels).to.eql({ source: 'policy' })
  })

  it('gives the listeners a label named __proto__', async function () {
    const names = (cluster: any) => Object.getOwnPropertyNames(cluster.labels).sort()
    let atSnapshot: string[] | null = null
    let atDisable: string[] | null = null
    const c = await connect()
    await c.enableMetrics(new Aerospike.MetricsPolicy({
      reportDir: '',
      interval: 1,
      labels: JSON.parse('{"__proto__": "x", "size": "large"}'),
      metricsListeners: new Aerospike.MetricsListeners({
        enableListener: () => {},
        snapshotListener: (cluster: any) => { atSnapshot = names(cluster) },
        nodeCloseListener: () => {},
        disableListener: (cluster: any) => { atDisable = names(cluster) }
      })
    }))
    await until('a snapshot', () => atSnapshot !== null)
    await c.disableMetrics()
    await until('the disable listener', () => atDisable !== null)
    expect(atSnapshot).to.eql(['__proto__', 'size'])
    expect(atDisable).to.eql(['__proto__', 'size'])
  })

  context('lets go of the listeners of a policy that is no longer in use', function () {
    // Runs in a process of its own, which can call gc(): enables metrics
    // with listeners that hold an object, runs `step`, and reports whether
    // the object was collected within `polls` tries.
    function heldAfter (step: string, polls: number, before = ''): string {
      const script = `
        const Aerospike = require(${JSON.stringify(path.resolve(__dirname, '../../lib/aerospike.js'))})
        const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
        let calls = 0
        async function enableHolding (client) {
          const held = { name: 'held by the listeners' }
          const use = () => { calls++; void held.name }
          await client.enableMetrics(new Aerospike.MetricsPolicy({
            reportDir: '',
            interval: 1,
            metricsListeners: new Aerospike.MetricsListeners({
              enableListener: use, snapshotListener: use, nodeCloseListener: use, disableListener: use
            })
          }))
          return new WeakRef(held)
        }
        ;(async () => {
          const config = JSON.parse(process.env.METRICS_TEST_CONFIG)
          // No metrics file from an enableMetrics() without a policy.
          config.policies = { metrics: { reportDir: '' } }
          const client = await Aerospike.connect(config)
          ${before}
          const ref = await enableHolding(client)
          ${step}
          let freed = false
          for (let i = 0; i < ${polls} && !freed; i++) {
            await sleep(100)
            global.gc()
            freed = ref.deref() === undefined
          }
          console.log((freed ? 'freed' : 'held') + (typeof inUse === 'boolean' ? (inUse ? ' in use' : ' unused') : ''))
          await client.close()
        })().catch(error => { console.error(error); process.exit(1) })
      `
      const result = spawnSync(process.execPath, ['--expose-gc', '-e', script], {
        timeout: 30000,
        encoding: 'utf8',
        env: { ...process.env, METRICS_TEST_CONFIG: JSON.stringify(clientConfig()) }
      })
      expect(result.status, result.stderr).to.equal(0)
      return result.stdout.trim()
    }

    it('keeps them while the policy is in use', function () {
      expect(heldAfter('', 15)).to.equal('held')
    })

    it('after disableMetrics()', function () {
      expect(heldAfter('await client.disableMetrics()', 100)).to.equal('freed')
    })

    it('after enableMetrics() with a policy that has no listeners', function () {
      expect(heldAfter("await client.enableMetrics(new Aerospike.MetricsPolicy({ reportDir: '', interval: 1 }))", 100)).to.equal('freed')
    })

    it('after enableMetrics() without a policy', function () {
      expect(heldAfter('await client.enableMetrics()', 100)).to.equal('freed')
    })

    it('exactly when they are no longer called, after two overlapping enableMetrics() calls', function () {
      // The call without listeners is made first, before the client has any
      // listeners. Which of the two runs first is not fixed: the listeners
      // are either still called, and held, or not called, and let go.
      const result = heldAfter(`
        await pending
        await sleep(1500)
        const seen = calls
        await sleep(2500)
        const inUse = calls > seen
      `, 30, "const pending = client.enableMetrics(new Aerospike.MetricsPolicy({ reportDir: '', interval: 1 }))")
      expect(result).to.be.oneOf(['held in use', 'freed unused'])
    })
  })

  it('keeps the listeners of the policy in use when the config file makes the client ignore a later enableMetrics(policy)', async function () {
    const kept = noCounts()
    const ignored = noCounts()
    const c = await connect()
    await c.enableMetrics(policyWith(kept))
    writeConfig(metricsWith(5))
    await until('the restart', () => kept.enable === 2)

    // The config file controls metrics now, so this policy is not taken.
    await c.enableMetrics(policyWith(ignored))
    const seen = kept.snapshot
    await until('more snapshots for the policy in use', () => kept.snapshot > seen + 1)
    expect(ignored).to.deep.equal(noCounts())

    writeConfig(metricsWith(6))
    await until('a second restart', () => kept.enable === 3)
    expect(kept.disable).to.equal(2)
    expect(ignored).to.deep.equal(noCounts())
  })

  // A native call can run JavaScript while it sets itself up: an async_hooks
  // init hook runs inside it. These run in a process of their own, which
  // counts the listener resources still alive and the objects still held by
  // listeners after `body` and a garbage collection, and how often the hook
  // ran its trigger. `body` can add to `seen`.
  context('when an async_hooks init hook runs inside a metrics call', function () {
    function leftAfter (body: string): any {
      const script = `
        const Aerospike = require(${JSON.stringify(path.resolve(__dirname, '../../lib/aerospike.js'))})
        const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
        const live = new Set()
        const refs = []
        let triggerType = 'aerospike:MetricsListeners'
        let trigger = null
        let fired = 0
        const seen = {}
        require('async_hooks').createHook({
          init (id, type) {
            if (type === 'aerospike:MetricsListeners') live.add(id)
            if (type === triggerType && trigger) {
              const run = trigger
              trigger = null
              fired++
              run()
            }
          },
          destroy (id) { live.delete(id) }
        }).enable()
        function policy () {
          const held = { name: 'held by the listeners' }
          const use = () => { void held.name }
          refs.push(new WeakRef(held))
          return new Aerospike.MetricsPolicy({
            reportDir: '',
            interval: 1,
            metricsListeners: new Aerospike.MetricsListeners({
              enableListener: use, snapshotListener: use, nodeCloseListener: use, disableListener: use
            })
          })
        }
        ;(async () => {
          const config = JSON.parse(process.env.METRICS_TEST_CONFIG)
          config.policies = { metrics: { reportDir: '' } }
          const client = await Aerospike.connect(config)
          ${body}
          let left
          for (let i = 0; i < 60; i++) {
            await sleep(100)
            global.gc()
            left = { resources: live.size, held: refs.filter(ref => ref.deref() !== undefined).length }
            if (left.resources === 0 && left.held === 0) break
          }
          console.log(JSON.stringify({ ...left, fired, ...seen }))
        })().catch(error => { console.error(error); process.exit(1) })
      `
      const result = spawnSync(process.execPath, ['--expose-gc', '-e', script], {
        timeout: 30000,
        encoding: 'utf8',
        env: { ...process.env, METRICS_TEST_CONFIG: JSON.stringify(clientConfig()) }
      })
      expect(result.status, result.stderr).to.equal(0)
      return JSON.parse(result.stdout.trim())
    }

    const nothing = { resources: 0, held: 0 }
    // A call the hook closed the client under may resolve or be rejected.
    const settled = "then(() => 'resolved', () => 'rejected')"

    it('leaves nothing behind after an ordinary enable, disable and close', function () {
      expect(leftAfter(`
        await client.enableMetrics(policy())
        await client.disableMetrics()
        await client.close()
      `)).to.eql({ ...nothing, fired: 0 })
    })

    it('leaves nothing behind when the hook calls enableMetrics(policy) inside the first enableMetrics(policy)', function () {
      expect(leftAfter(`
        let nested
        trigger = () => { nested = client.enableMetrics(policy()) }
        await client.enableMetrics(policy())
        seen.nested = nested instanceof Promise
        await nested
        await client.disableMetrics()
        await client.close()
      `)).to.eql({ ...nothing, fired: 1, nested: true })
    })

    it('leaves nothing behind when the hook closes the client inside enableMetrics(policy)', function () {
      const left = leftAfter(`
        trigger = () => { client.close() }
        seen.call = await client.enableMetrics(policy()).${settled}
        seen.connected = client.isConnected(false)
      `)
      expect(left.call).to.be.oneOf(['resolved', 'rejected'])
      delete left.call
      expect(left).to.eql({ ...nothing, fired: 1, connected: false })
    })

    it('settles disableMetrics() when the hook closes the client inside it', function () {
      const left = leftAfter(`
        await client.enableMetrics(policy())
        triggerType = 'aerospike:DisableMetricsCommand'
        trigger = () => { client.close() }
        seen.call = await client.disableMetrics().${settled}
        seen.connected = client.isConnected(false)
      `)
      expect(left.call).to.be.oneOf(['resolved', 'rejected'])
      delete left.call
      expect(left).to.eql({ ...nothing, fired: 1, connected: false })
    })
  })

  it('calls no listener of a policy after disableMetrics()', async function () {
    const counts = noCounts()
    const c = await connect()
    await c.enableMetrics(policyWith(counts))
    await until('a first snapshot', () => counts.snapshot > 0)
    await c.disableMetrics()
    await until('the disable listener', () => counts.disable === 1)

    const seen = { ...counts }
    await sleep(2500)
    expect(counts).to.deep.equal(seen)
    expect(counts.enable).to.equal(1)
  })

  it('calls the listeners of the latest policy only', async function () {
    const first = noCounts()
    const second = noCounts()
    const c = await connect()
    await c.enableMetrics(policyWith(first))
    await until('a first snapshot', () => first.snapshot > 0)
    await c.enableMetrics(policyWith(second))
    await until('the first policy to be disabled', () => first.disable === 1)

    const seen = { ...first }
    await until('a snapshot for the second policy', () => second.snapshot > 0)
    await c.disableMetrics()
    await until('the second disable listener', () => second.disable === 1)
    expect(first).to.deep.equal(seen)
    expect(second.enable).to.equal(1)
  })

  // A policy whose listeners count their calls and then run `act`.
  function listenersThat (counts: Counts, act: (name: keyof Counts) => void) {
    const run = (name: keyof Counts) => () => { counts[name]++; act(name) }
    return new Aerospike.MetricsPolicy({
      reportDir: '',
      interval: 1,
      metricsListeners: new Aerospike.MetricsListeners({
        enableListener: run('enable'),
        snapshotListener: run('snapshot'),
        nodeCloseListener: run('nodeClose'),
        disableListener: run('disable')
      })
    })
  }

  // The client is closed and stays quiet.
  async function expectClosedAndQuiet (c: Cli, counts: Counts, closing: boolean) {
    expect(closing, 'the listener called close()').to.equal(true)
    client = null
    const seen = { ...counts }
    await sleep(2500)
    expect(counts).to.deep.equal(seen)
    expect(await c.metricsSnapshot()).to.equal(undefined)
  }

  context('a listener that closes the client', function () {
    it('can do so from the snapshot listener', async function () {
      const counts = noCounts()
      let closing = false
      const c = await connect()
      await c.enableMetrics(listenersThat(counts, name => {
        if (name === 'snapshot' && !closing) { closing = true; c.close() }
      }))
      await until('the snapshot listener', () => closing)
      await expectClosedAndQuiet(c, counts, closing)
      expect(counts.snapshot).to.equal(1)
      expect(counts.disable).to.equal(0)
    })

    it('can do so from the snapshot listener and then throw', async function () {
      const counts = noCounts()
      let closing = false
      const c = await connect()
      await c.enableMetrics(listenersThat(counts, name => {
        if (name === 'snapshot' && !closing) {
          closing = true
          c.close()
          throw new Error('thrown after close()')
        }
      }))
      await until('the snapshot listener', () => closing)
      await expectClosedAndQuiet(c, counts, closing)
      expect(counts.snapshot).to.equal(1)
    })

    it('can do so from the disable listener', async function () {
      const counts = noCounts()
      let closing = false
      const c = await connect()
      await c.enableMetrics(listenersThat(counts, name => {
        if (name === 'disable') { closing = true; c.close() }
      }))
      await until('a first snapshot', () => counts.snapshot > 0)
      await c.disableMetrics()
      await until('the disable listener', () => closing)
      await expectClosedAndQuiet(c, counts, closing)
      expect(counts.disable).to.equal(1)
    })

    it('can do so from the enable listener of enableMetrics()', async function () {
      const counts = noCounts()
      let closing = false
      const c = await connect()
      await c.enableMetrics(listenersThat(counts, name => {
        if (name === 'enable') { closing = true; c.close() }
      }))
      await expectClosedAndQuiet(c, counts, closing)
      expect(counts).to.deep.equal({ enable: 1, snapshot: 0, nodeClose: 0, disable: 0 })
    })

    it('can do so from the enable listener of a restart', async function () {
      const counts = noCounts()
      let closing = false
      const c = await connect()
      await c.enableMetrics(listenersThat(counts, name => {
        if (name === 'enable' && counts.enable === 2) { closing = true; c.close() }
      }))
      await until('a first snapshot', () => counts.snapshot > 0)
      writeConfig(metricsWith(5))
      await until('the enable listener of the restart', () => closing)
      await expectClosedAndQuiet(c, counts, closing)
      expect(counts.enable).to.equal(2)
      expect(counts.disable).to.equal(1)
    })
  })

  it('gives each of many enableMetrics(policy) calls its own events', async function () {
    const c = await connect()
    const all: Counts[] = []
    for (let round = 0; round < 25; round++) {
      const counts = noCounts()
      all.push(counts)
      await c.enableMetrics(policyWith(counts))
      expect(counts.enable, 'enable listener ran before enableMetrics() resolved').to.equal(1)
      if (round % 2) {
        await c.disableMetrics()
        await until('the disable listener', () => counts.disable === 1)
      }
    }
    await c.disableMetrics()
    await until('the last disable listener', () => all[all.length - 1].disable === 1)
    await until('every disable listener', () => all.every(counts => counts.disable === 1))
    for (const counts of all) {
      expect(counts.enable).to.equal(1)
      expect(counts.disable).to.equal(1)
    }
  })

  it('pairs listener events during overlapping enable and disable calls', async function () {
    const c = await connect()
    const all: Counts[] = []
    for (let round = 0; round < 20; round++) {
      const first = noCounts()
      const second = noCounts()
      all.push(first, second)
      await c.enableMetrics(policyWith(first))
      // The second call disables the first policy on a worker thread. Which
      // of the two overlapping calls runs first is not fixed.
      const replacing = c.enableMetrics(policyWith(second))
      await Promise.all([c.disableMetrics(), replacing])
    }
    await c.disableMetrics()
    await until('every policy to be enabled and disabled once', () =>
      all.every(counts => counts.enable === 1 && counts.disable === 1))
    await sleep(1500)
    for (const counts of all) {
      expect(counts.enable).to.equal(1)
      expect(counts.disable).to.equal(1)
    }
    expect((await c.metricsSnapshot())!.metricsEnabled).to.equal(false)
  })

  it('resolves enableMetrics() and runs no listener when close() is called right behind it', async function () {
    for (let round = 0; round < 10; round++) {
      const counts = noCounts()
      const c = await connect()
      const enabling = c.enableMetrics(policyWith(counts))
      c.close()
      client = null
      expect(counts, 'when close() returns').to.deep.equal(noCounts())
      await enabling
      await sleep(300)
      expect(counts, 'after enableMetrics() resolved').to.deep.equal(noCounts())
    }
  })

  it('calls no listener after close()', async function () {
    const counts = noCounts()
    const c = await connect()
    await c.enableMetrics(policyWith(counts))
    await until('a first snapshot', () => counts.snapshot > 0)
    await c.close()
    client = null

    const seen = { ...counts }
    await sleep(2500)
    expect(counts).to.deep.equal(seen)
    expect(counts.disable).to.equal(0)
  })
})
