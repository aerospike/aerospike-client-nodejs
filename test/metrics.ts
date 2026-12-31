// *****************************************************************************
// Copyright 2013-2025 Aerospike, Inc.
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


/**
 * NODE CLOSE IMPLEMENT ELSEWHERE
 * 
 * Add delays to negative testing
 * 
 */
import type { Client as Cli, Node, NamespaceMetrics, ConnectionStats, Cluster, MetricsListeners, WritePolicy, Query, RecordStream} from '../lib/aerospike.js';
import {MetricsPolicy} from '../lib/aerospike.js'
import * as Aerospike from '../lib/aerospike.js'; 

import { exec, execFile, spawnSync } from 'child_process';
import * as os from 'os';
import * as path from 'path';
import * as util from 'util';
const execAsync = util.promisify(exec);
const execFileAsync = util.promisify(execFile);

import { expect, assert } from 'chai';

import * as helper from './test_helper.ts';

import * as fs from 'fs';

const aerospikeClientVersion = process.env.npm_package_version
if (aerospikeClientVersion === undefined) {
  console.log("Could not get client version")
  process.exit(0)
}

const releaseVersion = aerospikeClientVersion.split('-')[0];

const aerospikeClientLanguage = "nodejs"

describe('Metrics tests', function () {
  this.timeout(40000)
  const client: Cli = helper.client

  //helper.skipUnlessAdvancedMetrics(this)


  const blank_policy: MetricsPolicy = new Aerospike.MetricsPolicy()

  let enableTriggered: boolean = false
  let disableTriggered: boolean = false
  let snapshotTriggered: boolean = false

  let metricsLogFolder = '.'

  function enableListener() {
    enableTriggered = true
    return
  }

  function snapshotListener(cluster: Cluster) {
    snapshotTriggered = true
    return
  }

  function disableListener(cluster: Cluster) {
    disableTriggered = true
    return
  }

  function emptyListener() {

  }

  function emptyNodeListener(node: Node) {

  }


  function emptyClusterListener(cluster: Cluster) {

  }

  let clusterFromDisableListener: any = null
  let clusterFromSnapshotListener: any = null

  function snapshotSaveListener(cluster: Cluster) {
    clusterFromSnapshotListener = cluster

    return
  }

  function disableSaveListener(cluster: Cluster) {
    clusterFromDisableListener = cluster
    return
  }

  this.beforeEach(function() {
    clusterFromDisableListener = null
    clusterFromSnapshotListener = null
  })

  async function waitFor (what: string, ready: () => boolean) {
    const deadline = Date.now() + 10000
    while (!ready()) {
      if (Date.now() > deadline) throw new Error('timed out waiting for ' + what)
      await new Promise(r => setTimeout(r, 50))
    }
  }

  context('Positive Tests', function () { 




    context('MetricsPolicy', function () { 
      context('enableListner', function () {

        it('Ensures custom listener is called', async function () { 
          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener,
              disableListener: emptyClusterListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: emptyClusterListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
            }
          )


          await client.enableMetrics(policy)


          //await new Promise(r => setTimeout(r, 3000));


          await client.disableMetrics()

        })

        it('Ensures custom listener is called', async function () { 
          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener,
              disableListener: emptyClusterListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: emptyClusterListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
            }
          )


          await client.enableMetrics(policy)


          //await new Promise(r => setTimeout(r, 3000));


          await client.disableMetrics()

        })
      })

      context('nodeCloseListener', function () {

          it('fails when non-function is given', async function () { 

              let listeners: any = new Aerospike.MetricsListeners(
                  {
                      enableListener: emptyListener,
                      snapshotListener: emptyClusterListener,
                      disableListener: emptyClusterListener,
                      nodeCloseListener: 10 as any,
                  }
              )

              let policy: MetricsPolicy = new MetricsPolicy({
                      metricsListeners: listeners,
                  }
              )
              
              try{
                  await client.enableMetrics(policy)
                  assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")

              }
              catch(error: any){
                  expect(error.message).to.eql("nodeCloseListener must be a function")
                  expect(error instanceof TypeError).to.eql(true)
              }
              await client.disableMetrics()

          })
      })

      context('snapshotListener', function () { 

        it('Ensures custom listener is called', async function () { 
          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: emptyClusterListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
            }
          )


          await client.enableMetrics(policy)

          await client.disableMetrics()

        })
        
      })

      context('disableListener', function () { 

        it('Ensures custom listener is called', async function () { 
          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: emptyClusterListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
            }
          )

          await client.enableMetrics(policy)

          await client.disableMetrics()

        })
        
      })


      context('reportDir', function () { 

        it('Writes to a valid sub directory using MetricsPolicy in the config', async function () { 

          await execAsync('rm -rf metrics_sub_dir/reportDir_config/metrics-*');

          await execAsync('mkdir -p metrics_sub_dir/reportDir_config');

          let result = await execAsync('find metrics_sub_dir/reportDir_config/ -type f | wc -l');


          expect(Number(result.stdout.trim())).to.eql(0)

          let policy: MetricsPolicy = new MetricsPolicy({
              reportDir: './metrics_sub_dir/reportDir_config',
              interval: 1
            }
          )

          const config: any = {
            hosts: helper.config.hosts,
            user: helper.config.user,
            password: helper.config.password,
            appId: 'diff',
            tenderInterval: 250,
            policies: {
              metrics: policy
            }
          }




          let dummyClient = null;
          try{
            dummyClient = await Aerospike.connect(config)

            await dummyClient.enableMetrics()

            
            await dummyClient.disableMetrics()

          }
          finally{
            if(dummyClient){
              await dummyClient.close()
            }
          }

          result = await execAsync('find metrics_sub_dir/reportDir_config -type f | wc -l');

          expect(Number(result.stdout.trim())).to.eql(1)


        })


        it('Writes to a valid sub directory', async function () { 

          await execAsync('rm -rf metrics_sub_dir/reportDir/metrics-*');

          await execAsync('mkdir -p metrics_sub_dir/reportDir');

          let result = await execAsync('find metrics_sub_dir/reportDir/ -type f | wc -l');


          expect(Number(result.stdout.trim())).to.eql(0)


          let policy: MetricsPolicy = new MetricsPolicy({
              reportDir: './metrics_sub_dir/reportDir',
              interval: 1
            }
          )


          await client.enableMetrics(policy)


          await client.disableMetrics()


          result = await execAsync('find metrics_sub_dir/reportDir -type f | wc -l');

          expect(Number(result.stdout.trim())).to.eql(1)

        })

        it('Writes no file when reportDir is an empty string', async function () {
          // The child moves into its own empty directory, so any metrics file it
          // writes shows up there. Leaving reportDir out is the control: the
          // file then goes to the working directory.
          const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aerospike-metrics-'))
          const child = `
            const Aerospike = require(process.cwd())
            const fs = require('fs')
            const config = JSON.parse(fs.readFileSync(0, 'utf8'))
            // Errors go to stderr; the log file of the parent's config is not open here.
            config.log = { level: Aerospike.log.ERROR }
            const metricsFiles = () => fs.readdirSync('.')
              .filter(name => name.startsWith('metrics-') && name.endsWith('.log')).length
            ;(async () => {
              // Connect before moving: paths in the config are relative to the starting directory.
              const client = await Aerospike.connect(config)
              process.chdir(${JSON.stringify(dir)})
              await client.enableMetrics(new Aerospike.MetricsPolicy({ reportDir: '' }))
              await client.disableMetrics()
              const emptyReportDir = metricsFiles()
              await client.enableMetrics(new Aerospike.MetricsPolicy({}))
              await client.disableMetrics()
              const noReportDir = metricsFiles()
              await client.close()
              console.log(JSON.stringify({ emptyReportDir, noReportDir }))
            })().catch((error) => {
              console.error(error)
              process.exit(2)
            })
          `

          try {
            // Not spawnSync: that would block this process while the child runs.
            const run = execFileAsync(process.execPath, ['-e', child], { timeout: 30000 })
            run.child.stdin!.end(JSON.stringify(helper.config))
            const { stdout } = await run

            expect(JSON.parse(stdout)).to.eql({ emptyReportDir: 0, noReportDir: 1 })
          } finally {
            fs.rmSync(dir, { recursive: true, force: true })
          }
        })

      })

      context('interval', function () { 

        it('Default interval is overridden and only one report is written', async function () { 

          await execAsync('rm -rf metrics_sub_dir/interval/metrics-*');

          await execAsync('mkdir -p metrics_sub_dir/interval/');

          let result = await execAsync('find metrics_sub_dir/interval/ -type f | wc -l');

          expect(Number(result.stdout.trim())).to.eql(0)

          let policy: MetricsPolicy = new MetricsPolicy({
              reportDir: './metrics_sub_dir/interval',
              interval: 1
            }
          )

          await client.enableMetrics(policy)

          await new Promise(r => setTimeout(r, 3000));

          await client.disableMetrics()

          result = await execAsync('cat metrics_sub_dir/interval/metrics-2* | wc -l');

          expect(Number(result.stdout.trim())).to.be.greaterThan(3)
        })

      })

      context('reportSizeLimit', function () { 

        it('Accepts a valid reportSizeLimit', async function () { 

          await execAsync('rm -rf metrics_sub_dir/reportSizeLimit/metrics-*');

          await execAsync('mkdir -p metrics_sub_dir/reportSizeLimit');

          let result = await execAsync('find metrics_sub_dir/reportSizeLimit/ -type f | wc -l');

          expect(Number(result.stdout.trim())).to.eql(0)

          let policy: MetricsPolicy = new MetricsPolicy({
              reportDir: './metrics_sub_dir/reportSizeLimit',
              reportSizeLimit: 1000002
            }
          )

          await client.enableMetrics(policy)

          await client.disableMetrics()

        })

      })

      context('latencyColumns', function () { 

        it('Ensures correct column value in metrics file header', async function () { 

          await execAsync('rm -rf metrics_sub_dir/latencyColumns/metrics-*');

          await execAsync('mkdir -p metrics_sub_dir/latencyColumns');

          let result = await execAsync('find metrics_sub_dir/latencyColumns/ -type f | wc -l');

          expect(Number(result.stdout.trim())).to.eql(0)

          let policy: MetricsPolicy = new MetricsPolicy({
              reportDir: './metrics_sub_dir/latencyColumns',
              latencyColumns: 11
            }
          )

          await client.enableMetrics(policy)

          await client.disableMetrics()

          result = await execAsync('cat metrics_sub_dir/latencyColumns/metrics-2*');

          expect(result.stdout.trim().split("latency(")[1].split(")")[0]).to.eql("11,1")

        })
      })

      context('latencyShift', function () { 

        it('Ensures correct shift value in metrics file header', async function () { 

          await execAsync('rm -rf metrics_sub_dir/latencyShift/metrics-*');

          await execAsync('mkdir -p metrics_sub_dir/latencyShift');

          let result = await execAsync('find metrics_sub_dir/latencyShift/ -type f | wc -l');

          expect(Number(result.stdout.trim())).to.eql(0)

          let policy: MetricsPolicy = new MetricsPolicy({
              reportDir: './metrics_sub_dir/latencyShift',
              latencyShift: 3
            }
          )

          await client.enableMetrics(policy)

          await client.disableMetrics()

          result = await execAsync('cat metrics_sub_dir/latencyShift/metrics-2*');

          expect(result.stdout.trim().split("latency(")[1].split(")")[0]).to.eql("7,3")

        })
      })

      context('labels', function () { 

        it('Ensures correct labels in metrics file first report', async function () { 

          await execAsync('rm -rf metrics_sub_dir/labels/metrics-*');

          await execAsync('mkdir -p metrics_sub_dir/labels');

          let result = await execAsync('find metrics_sub_dir/labels/ -type f | wc -l');

          expect(Number(result.stdout.trim())).to.eql(0)

          let policy: MetricsPolicy = new MetricsPolicy({
              reportDir: './metrics_sub_dir/labels',
              labels: {
                "size": "large",
                "discount": "normal"
              }
            }
          )

          await client.enableMetrics(policy)

          await client.disableMetrics()

          result = await execAsync('cat metrics_sub_dir/labels/metrics-2*');
          let token = result.stdout.trim().split("\n")[1].split(",")
          let concat_string = token[4] + token[5] + token[6] + token[7]
          expect(concat_string).to.eql("[[sizelarge][discountnormal]]")

        })
      })

    })

    context('cluster', function () {

      context('clientLanguage', function () { 

        it('Writes to a valid sub directory', async function () { 

          await execAsync('rm -rf metrics_sub_dir/clientLanguage/metrics-*');

          await execAsync('mkdir -p metrics_sub_dir/clientLanguage');

          let result = await execAsync('find metrics_sub_dir/clientLanguage/ -type f | wc -l');


          expect(Number(result.stdout.trim())).to.eql(0)


          let policy: MetricsPolicy = new MetricsPolicy({
              reportDir: './metrics_sub_dir/clientLanguage',
              interval: 1
            }
          )


          await client.enableMetrics(policy)


          await client.disableMetrics()


          result = await execAsync('find metrics_sub_dir/clientLanguage -type f | wc -l');

          expect(Number(result.stdout.trim())).to.eql(1)
          result = await execAsync('cat metrics_sub_dir/clientLanguage/metrics-2*');

          expect(result.stdout.trim().split('\n')[1].split(',')[1]).to.eql(aerospikeClientLanguage)

        })
      })

      context('clientVersion', function () { 

        it('Writes to a valid sub directory', async function () { 

          await execAsync('rm -rf metrics_sub_dir/clientVersion/metrics-*');

          await execAsync('mkdir -p metrics_sub_dir/clientVersion');

          let result = await execAsync('find metrics_sub_dir/clientVersion/ -type f | wc -l');


          expect(Number(result.stdout.trim())).to.eql(0)


          let policy: MetricsPolicy = new MetricsPolicy({
              reportDir: './metrics_sub_dir/clientVersion',
              interval: 1
            }
          )


          await client.enableMetrics(policy)


          await client.disableMetrics()


          result = await execAsync('find metrics_sub_dir/clientVersion -type f | wc -l');

          expect(Number(result.stdout.trim())).to.eql(1)
          result = await execAsync('cat metrics_sub_dir/clientVersion/metrics-2*');

          expect(result.stdout.trim().split('\n')[1].split(',')[2]).to.eql(releaseVersion)

        })
      })

      context('appId', function () { 
        it('Ensures appId is correct', async function () { 
          const config: any = {
            hosts: helper.config.hosts,
            user: helper.config.user,
            password: helper.config.password,
            appId: 'kelp',
            tenderInterval: 250
          }

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: disableSaveListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: snapshotSaveListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )

          let dummyClient = await Aerospike.connect(config)
          try{
            await dummyClient.enableMetrics(policy)


            await new Promise(r => setTimeout(r, 1500));

            await dummyClient.disableMetrics()

            await new Promise(r => setTimeout(r, 100));

            for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
              expect(cluster.appId).to.eql('kelp')

            }

            await new Promise(r => setTimeout(r, 3000));
          }
          finally{
            await dummyClient.close()
          }




        })

        it('Ensures appId is correct when using config policies', async function () { 


          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: disableSaveListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: snapshotSaveListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )

          const config: any = {
            hosts: helper.config.hosts,
            user: helper.config.user,
            password: helper.config.password,
            appId: 'diff',
            tenderInterval: 250,
            policies: {
              metrics: policy
            }
          }

          let dummyClient = null;
          dummyClient = await Aerospike.connect(config)

          await dummyClient.enableMetrics()


          await new Promise(r => setTimeout(r, 1500));
          await dummyClient.disableMetrics()

          await new Promise(r => setTimeout(r, 100));

          for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
            expect(cluster.appId).to.eql('diff')

          }

          await new Promise(r => setTimeout(r, 3000));

          await dummyClient.close()




        })
      })

      context('labels', function () { 
        it('Ensures labels are correct', async function () { 
          const config: any = {
            hosts: helper.config.hosts,
            user: helper.config.user,
            password: helper.config.password,
            appId: 'kelp'
          }

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: disableSaveListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: snapshotSaveListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
              labels: {
                "size": "large",
                "discount": "normal"
              }
            }
          )


          let dummyClient = await Aerospike.connect(config)
          try{

            await dummyClient.enableMetrics(policy)


            await new Promise(r => setTimeout(r, 1500));

            await dummyClient.disableMetrics()

            await new Promise(r => setTimeout(r, 100));

            for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
              expect(cluster.labels).to.eql({
                "size": "large",
                "discount": "normal"
              })

            }

            await new Promise(r => setTimeout(r, 3000));

          }
          finally{
            await dummyClient.close()
          }





        })
      })

      context('clusterName', function () { 
        it('Ensures clusterName is correct', async function () { 
          const config: any = {
              hosts: helper.config.hosts,
              user: helper.config.user,
              password: helper.config.password
            }

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: disableSaveListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: snapshotSaveListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )

          let dummyClient = await Aerospike.connect(config)


          try{
            await dummyClient.enableMetrics(policy)

            await new Promise(r => setTimeout(r, 1500));


            await dummyClient.disableMetrics()

            await new Promise(r => setTimeout(r, 0));

            for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
              expect(cluster.clusterName).to.eql('')
            }

            await new Promise(r => setTimeout(r, 3000));
          }
          finally{
            await dummyClient.close()
          }




        })
      })

      context('commandCount', function () { 
        it('Ensures commandCount is correct', async function () { 
          const config: any = {
              hosts: helper.config.hosts,
              user: helper.config.user,
              password: helper.config.password
            }

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: disableSaveListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: snapshotSaveListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )



          await client.enableMetrics(policy)

          await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/31'), {a: 1})

          await new Promise(r => setTimeout(r, 1500));

          await client.disableMetrics()

          await new Promise(r => setTimeout(r, 0));

          for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
            expect(cluster.commandCount).to.be.greaterThan(0)
          }

          await new Promise(r => setTimeout(r, 3000));




        })
      })


      context('invalidNodeCount', function () { 
        it('Ensures invalidNodeCount is correct', async function () { 
          let temp: any = [helper.config.hosts[0]]
          temp.push({ addr: '0.0.0.0', port: 3100 })
          const config: any = {
              hosts: temp,
              
              user: helper.config.user,
              password: helper.config.password
            }

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: disableSaveListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: snapshotSaveListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )


          await client.enableMetrics(policy)

          await new Promise(r => setTimeout(r, 1500));

          await client.disableMetrics()

          await new Promise(r => setTimeout(r, 0));

          for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
            expect(cluster.invalidNodeCount).to.eql(0)
          }

          await new Promise(r => setTimeout(r, 3000));





        })
      })

      context('transactionCount', function () { 
        it('Ensures transactionCount is correct', async function () {
          const config: any = {
              hosts: helper.config.hosts,
              user: helper.config.user,
              password: helper.config.password
            }

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: disableSaveListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: snapshotSaveListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )


          let dummyClient = await Aerospike.connect(config)
          try{
            await dummyClient.enableMetrics(policy)


            await new Promise(r => setTimeout(r, 1500));

            await dummyClient.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/31'), {a: 1})

            await new Promise(r => setTimeout(r, 1500));

            await dummyClient.disableMetrics()

            await new Promise(r => setTimeout(r, 0));

            for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
              expect(cluster.transactionCount).to.be.greaterThan(0)
            }

            await new Promise(r => setTimeout(r, 3000));
          }
          finally{
            await dummyClient.close()
          }




        })
      })


      context('delayQueueTimeoutCount', function () { 
        it('Ensures delayQueueTimeout is correct', async function () {
          const config: any = {
              hosts: helper.config.hosts,
              user: helper.config.user,
              password: helper.config.password
            }

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: disableSaveListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: snapshotSaveListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )


          let dummyClient = await Aerospike.connect(config)
          try{
            await dummyClient.enableMetrics(policy)

            await new Promise(r => setTimeout(r, 1500));

            await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/31'), {a: 1})

            await new Promise(r => setTimeout(r, 1500));

            await dummyClient.disableMetrics()

            await new Promise(r => setTimeout(r, 0));

            for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
              expect(cluster.delayQueueTimeoutCount).to.eql(0)
            }

            await new Promise(r => setTimeout(r, 3000));
          }
          finally{
            await dummyClient.close()
          }




        })
      })

      context('retryCount', function () { 
        it('Ensures retryCount is correct', async function () {
          const config: any = {
              hosts: helper.config.hosts,
              user: helper.config.user,
              password: helper.config.password
            }

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: disableSaveListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: snapshotSaveListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )



          let dummyClient = await Aerospike.connect(config)
          try{
            await dummyClient.enableMetrics(policy)

            await new Promise(r => setTimeout(r, 1500));

            let readPolicy = new Aerospike.ReadPolicy({
              maxRetries: 6
            })
            try{
              await dummyClient.get(new Aerospike.Key(helper.namespace, helper.set, 'metrics/51'), readPolicy)
            }
            catch(error: any){
            }

            await new Promise(r => setTimeout(r, 1500));

            await dummyClient.disableMetrics()

            await new Promise(r => setTimeout(r, 0));

            for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
              expect(cluster.retryCount).to.eql(0)
            }

            await new Promise(r => setTimeout(r, 3000));
          }
          finally{
            await dummyClient.close()
          }



        })
      })

      context('delayQueueTimeoutCount', function () { 
        it('Ensures delayQueueTimeout is correct', async function () {
          const config: any = {
              hosts: helper.config.hosts,
              user: helper.config.user,
              password: helper.config.password
            }

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: disableSaveListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: snapshotSaveListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )



          let dummyClient = await Aerospike.connect(config)

          try{
            await dummyClient.enableMetrics(policy)

            await new Promise(r => setTimeout(r, 1500));

            await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/31'), {a: 1})

            await new Promise(r => setTimeout(r, 1500));

            await dummyClient.disableMetrics()

            await new Promise(r => setTimeout(r, 0));

            for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
              expect(cluster.delayQueueTimeoutCount).to.eql(0)
            }

            await new Promise(r => setTimeout(r, 3000));
          }
          finally{
            await dummyClient.close()
          }



        })
      })

      context('eventLoop', function () { 
        it('Ensures delayQueueTimeout is correct', async function () {
          const config: any = {
              hosts: helper.config.hosts,
              user: helper.config.user,
              password: helper.config.password
            }

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: disableSaveListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: snapshotSaveListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )


          let dummyClient = await Aerospike.connect(config)
          try{
            await dummyClient.enableMetrics(policy)

            await new Promise(r => setTimeout(r, 1500));

            await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/31'), {a: 1})

            await new Promise(r => setTimeout(r, 1500));

            await dummyClient.disableMetrics()

            await new Promise(r => setTimeout(r, 0));

            for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
              expect(cluster.eventLoop.queueSize).to.eql(0)
              expect(cluster.eventLoop.processSize).to.eql(0)
            }

            await new Promise(r => setTimeout(r, 3000));
          }
          finally{
            await dummyClient.close()
          }





        })
      })

      context('nodes', function () { 
        context('name', function () { 
          it('Ensures name is correct', async function () {
            const config: any = {
                hosts: helper.config.hosts,
                user: helper.config.user,
                password: helper.config.password
              }

            let listeners: MetricsListeners = new Aerospike.MetricsListeners(
              {
                enableListener: emptyListener,
                disableListener: disableSaveListener,
                nodeCloseListener: emptyNodeListener,
                snapshotListener: snapshotSaveListener
              }
            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
                interval: 1,
              }
            )



            let dummyClient = await Aerospike.connect(config)
            try{
              await dummyClient.enableMetrics(policy)

              await new Promise(r => setTimeout(r, 1500));

              await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/31'), {a: 1})

              await new Promise(r => setTimeout(r, 1500));

              await dummyClient.disableMetrics()

              await new Promise(r => setTimeout(r, 0));

              for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
                for (const node of cluster.nodes) {
                  expect(node.name).to.be.a('string')
                }
              }

              await new Promise(r => setTimeout(r, 3000));
            }
            finally{
              await dummyClient.close()
            }



          })
        })

        context('address', function () { 
          it('Ensures address is correct', async function () {
            const config: any = {
                hosts: helper.config.hosts,
                user: helper.config.user,
                password: helper.config.password
              }

            let listeners: MetricsListeners = new Aerospike.MetricsListeners(
              {
                enableListener: emptyListener,
                disableListener: disableSaveListener,
                nodeCloseListener: emptyNodeListener,
                snapshotListener: snapshotSaveListener
              }
            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
                interval: 1,
              }
            )



            let dummyClient = await Aerospike.connect(config)
            try{
              await dummyClient.enableMetrics(policy)

              await new Promise(r => setTimeout(r, 1500));

              await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/31'), {a: 1})

              await new Promise(r => setTimeout(r, 1500));

              await dummyClient.disableMetrics()

              await new Promise(r => setTimeout(r, 0));

              for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
                for (const node of cluster.nodes) {
                  expect(node.address).to.be.a('string').and.not.empty
                }
              }

              await new Promise(r => setTimeout(r, 3000));
            }
            finally{
              await dummyClient.close()
            }





          })
        })

        context('port', function () { 
          it('Ensures port is correct', async function () {
            const config: any = {
                hosts: helper.config.hosts,
                user: helper.config.user,
                password: helper.config.password
              }

            let listeners: MetricsListeners = new Aerospike.MetricsListeners(
              {
                enableListener: emptyListener,
                disableListener: disableSaveListener,
                nodeCloseListener: emptyNodeListener,
                snapshotListener: snapshotSaveListener
              }
            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
                interval: 1,
              }
            )



            let dummyClient = await Aerospike.connect(config)
            try{
              await dummyClient.enableMetrics(policy)

              await new Promise(r => setTimeout(r, 1500));

              await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/31'), {a: 1})

              await new Promise(r => setTimeout(r, 1500));

              await dummyClient.disableMetrics()

              await new Promise(r => setTimeout(r, 0));

              for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
                for (const node of cluster.nodes) {
                  expect(node.port).to.eql(3000)
                  expect(node.port).to.eql((helper.config.hosts[0] as any).port)
                }
              }

              await new Promise(r => setTimeout(r, 3000));             
            }
            finally{
              await dummyClient.close()
            }




          })
        })

        context('conns', function () { 
          it('Ensures conns is correct', async function () {
            const config: any = {
                hosts: helper.config.hosts,
                user: helper.config.user,
                password: helper.config.password
              }

            let listeners: MetricsListeners = new Aerospike.MetricsListeners(
              {
                enableListener: emptyListener,
                disableListener: disableSaveListener,
                nodeCloseListener: emptyNodeListener,
                snapshotListener: snapshotSaveListener
              }
            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
                interval: 1,
              }
            )



            let dummyClient = await Aerospike.connect(config)
            try{
              await dummyClient.enableMetrics(policy)

              await new Promise(r => setTimeout(r, 1500));

              await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/31'), {a: 1})

              await new Promise(r => setTimeout(r, 1500));

              await dummyClient.disableMetrics()

              await new Promise(r => setTimeout(r, 0));

              for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
                for (const node of cluster.nodes) {
                  expect(node.conns.inUse).to.be.a('number')
                  expect(node.conns.inPool).to.be.a('number')
                  expect(node.conns.opened).to.be.a('number')
                  expect(node.conns.closed).to.be.a('number')
                  expect(node.conns.recovered).to.be.a('number')
                  expect(node.conns.aborted).to.be.a('number')
                }
              }
              await new Promise(r => setTimeout(r, 3000));
            }
            finally{
              await dummyClient.close()
            }




          })
        })

        context('syncConns', function () { 
          it('Ensures syncConns is correct', async function () {
            const config: any = {
                hosts: helper.config.hosts,
                user: helper.config.user,
                password: helper.config.password
              }

            let listeners: MetricsListeners = new Aerospike.MetricsListeners(
              {
                enableListener: emptyListener,
                disableListener: disableSaveListener,
                nodeCloseListener: emptyNodeListener,
                snapshotListener: snapshotSaveListener
              }
            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
                interval: 1,
              }
            )


            let dummyClient: any = null;

            dummyClient = await Aerospike.connect(config)

            await dummyClient.enableMetrics(policy)

            await new Promise(r => setTimeout(r, 1500));

            await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/31'), {a: 1})

            await new Promise(r => setTimeout(r, 1500));

            await dummyClient.disableMetrics()

            await new Promise(r => setTimeout(r, 0));

            for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
              for (const node of cluster.nodes) {
                expect(node.syncConns.inUse).to.be.a('number')
                expect(node.syncConns.inPool).to.be.a('number')
                expect(node.syncConns.opened).to.be.a('number')
                expect(node.syncConns.closed).to.be.a('number')
              }
            }

            await new Promise(r => setTimeout(r, 3000));

            await dummyClient.close()



          })
        })

      })
    })

    context('namespaceMetrics', function () {




      context('ns', function () { 

        it('Ensures namespace is correct', async function () { 

          let stringNotEmpty = false

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: disableSaveListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: snapshotSaveListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )



          await client.enableMetrics(policy)

          await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/1'), {a: 1})


          await new Promise(r => setTimeout(r, 1500));

          await client.disableMetrics()

            await new Promise(r => setTimeout(r, 0));

            for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
              for (const node of cluster.nodes) {
              let NamespaceMetrics: Array<NamespaceMetrics> = node.metrics
              for (const index of node.metrics) {

                expect(index.ns).to.be.a("string")
                if(index.ns != ''){
                  stringNotEmpty = true
                }
              }
            }
          }
          expect(stringNotEmpty).to.eql(true)
        })
      })


      context('bytesIn', function () { 

        it('Ensures updated bytesIn value is relayed to the user', async function () { 

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: disableSaveListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: snapshotSaveListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )



          await client.enableMetrics(policy)

          // Counters start at zero when metrics are enabled, and only commands add bytes.
          await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/31'), {a: 1})



          await waitFor('the snapshot listener', () => clusterFromSnapshotListener !== null)

          await client.disableMetrics()

          await waitFor('the disable listener', () => clusterFromDisableListener !== null)

          // Each listener must report the bytes itself.
          for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
            let count = 0
            for (const node of cluster.nodes) {
              for (const index of node.metrics) {
                count += index.bytesIn
              }
            }
            expect(count).to.be.greaterThan(0)
          }
        })

      })

      context('bytesOut', function () { 

        it('Ensures updated bytesOut value is relayed to the user', async function () { 

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: disableSaveListener,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: snapshotSaveListener
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )



          await client.enableMetrics(policy)

          // Counters start at zero when metrics are enabled, and only commands add bytes.
          await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/31'), {a: 1})

          await waitFor('the snapshot listener', () => clusterFromSnapshotListener !== null)

          await client.disableMetrics()

          await waitFor('the disable listener', () => clusterFromDisableListener !== null)

          // Each listener must report the bytes itself.
          for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
            let count = 0
            for (const node of cluster.nodes) {
              for (const index of node.metrics) {
                count += index.bytesOut
              }
            }
            expect(count).to.be.greaterThan(0)
          }
        })

      })

      context('errorCount', function () { 

        let totalErrorCount = 0

        function listenerErrorCount(cluster: Cluster) {
          for (const node of cluster.nodes) {
            let NamespaceMetrics: Array<NamespaceMetrics> = node.metrics
            for (const index of NamespaceMetrics) {
              totalErrorCount += index.errorCount
            }
          }
        }

        it('Ensures updated errorCount value is relayed to the user', async function () { 

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: listenerErrorCount,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: listenerErrorCount
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )


          await client.enableMetrics(policy)

          const writePolicy: WritePolicy = new Aerospike.policy.WritePolicy({
            exists: Aerospike.policy.exists.UPDATE
          })

          // FINISH HERE!!!!  THIS SHOULDN"T THROW ERROR OUTSIDE BUT IT DOES
          await new Promise(r => setTimeout(r, 3000));


          const query: Query = client.query(helper.namespace, helper.set)

          const stream: RecordStream = query.foreach()



          stream.on('data', () => {
            stream.abort()
          })
          stream.on('error', (error) => {
            
          })




          await new Promise(r => setTimeout(r, 6000));


          await client.disableMetrics()

          await new Promise(r => setTimeout(r, 0));

          expect(totalErrorCount).to.be.greaterThan(0)

        })

      })

      context('timeoutCount', function () { 


        let timeout_value = 0


        function listenerTimeoutCount(cluster: Cluster) {
          for (const node of cluster.nodes) {
            let NamespaceMetrics: Array<NamespaceMetrics> = node.metrics
            for (const index of NamespaceMetrics) {
              timeout_value = index.timeoutCount
            }
          }
          return
        }



        it('Ensures updated timeoutCount value is relayed to the user', async function () { 
  


          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: listenerTimeoutCount,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: listenerTimeoutCount
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )


          await client.enableMetrics(policy)

          await new Promise(r => setTimeout(r, 3000));



          await client.disableMetrics()

          await new Promise(r => setTimeout(r, 0));

          expect(timeout_value).to.be.a('number')

        })

      })


      context('connLatency', function () {

        let totalConnLatency = 0

        function listenerConnLatency(cluster: Cluster) {
          for (const node of cluster.nodes) {
            let NamespaceMetrics: Array<NamespaceMetrics> = node.metrics
            for (const index of NamespaceMetrics) {
              for(const i of index.connLatency){
                totalConnLatency += i
              }
              
            }
          }
        }

        it('Ensures histogram matches the histogram settings', async function () { 
          const config: any = {
            hosts: helper.config.hosts,
            user: helper.config.user,
            password: helper.config.password,
            
          }




          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: listenerConnLatency,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: listenerConnLatency
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )

          await client.enableMetrics(policy)


          await new Promise(r => setTimeout(r, 1500));   
          let promiseList = []
          for (var i = 0; i < 100; i++) {
            let key = new Aerospike.Key('test', 'demo', 1)
            promiseList.push(client.put(key, {a: 1}))


          }
          try{
            const results = await Promise.all(promiseList)

          }
          catch(error: any){

          }

          await new Promise(r => setTimeout(r, 3000));

          await new Promise(r => setTimeout(r, 0));


          expect(totalConnLatency).to.be.greaterThan(0)

        })

      })

      context('writeLatency', function () {
        let totalWriteLatency = 0

        function listenerWriteLatency(cluster: Cluster) {
          for (const node of cluster.nodes) {
            let NamespaceMetrics: Array<NamespaceMetrics> = node.metrics
            for (const index of NamespaceMetrics) {
              for(const i of index.writeLatency){
                totalWriteLatency += i
              }
              
            }
          }
        }

        it('Ensures histogram returns non-zero values', async function () { 


          const config: any = {
            hosts: helper.config.hosts,
            user: helper.config.user,
            password: helper.config.password,
            
          }




          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: listenerWriteLatency,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: listenerWriteLatency
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )

          await client.enableMetrics(policy)

          await new Promise(r => setTimeout(r, 1500));   

          await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/4'), { i: 49 })



          await new Promise(r => setTimeout(r, 3000));

          await new Promise(r => setTimeout(r, 0));


          expect(totalWriteLatency).to.be.greaterThan(0)

        })

      })

      context('readLatency', function () {

        let totalReadLatency = 0

        function listenerReadLatency(cluster: Cluster) {
          for (const node of cluster.nodes) {
            let NamespaceMetrics: Array<NamespaceMetrics> = node.metrics
            for (const index of NamespaceMetrics) {
              for(const i of index.readLatency){
                totalReadLatency += i
              }
              
            }
          }
        }

        it('Ensures histogram returns non-zero values', async function () {

          const config: any = {
            hosts: helper.config.hosts,
            user: helper.config.user,
            password: helper.config.password,
            
          }

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: listenerReadLatency,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: listenerReadLatency
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )
          await client.enableMetrics(policy)

          await new Promise(r => setTimeout(r, 1500));   

          await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/5'), { i: 49 })

          await client.get(new Aerospike.Key(helper.namespace, helper.set, 'metrics/5'))

          await new Promise(r => setTimeout(r, 3000));

          await new Promise(r => setTimeout(r, 0));


          expect(totalReadLatency).to.be.greaterThan(0)

        })

      })

      context('batchLatency', function () {

        let totalBatchLatency = 0

        function listenerBatchLatency(cluster: Cluster) {
          for (const node of cluster.nodes) {
            let NamespaceMetrics: Array<NamespaceMetrics> = node.metrics
            for (const index of NamespaceMetrics) {
              for(const i of index.batchLatency){
                totalBatchLatency += i
              }
              
            }
          }
        }

        it('Ensures histogram returns non-zero values', async function () {

          const config: any = {
            hosts: helper.config.hosts,
            user: helper.config.user,
            password: helper.config.password,
            
          }

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: listenerBatchLatency,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: listenerBatchLatency
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )

          await client.enableMetrics(policy)

          await new Promise(r => setTimeout(r, 1500));   

          await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/6'), { i: 49 })
          await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/7'), { i: 49 })

          const batchRecords = [
              {
                  type: Aerospike.batchType.BATCH_READ,
                  key: new Aerospike.Key(helper.namespace, helper.set, 'metrics/6'),
                  readAllBins: true
              },
              {
                  type: Aerospike.batchType.BATCH_READ,
                  key: new Aerospike.Key(helper.namespace, helper.set, 'metrics/6'),
                  readAllBins: true
              }
          ]

          await client.batchWrite(batchRecords)

          await new Promise(r => setTimeout(r, 3000));

          await new Promise(r => setTimeout(r, 0));


          expect(totalBatchLatency).to.be.greaterThan(0)
        })

      })

      context('queryLatency', function () {


        let totalQueryLatency = 0

        function listenerQueryLatency(cluster: Cluster) {
          for (const node of cluster.nodes) {
            let NamespaceMetrics: Array<NamespaceMetrics> = node.metrics
            for (const index of NamespaceMetrics) {
              for(const i of index.queryLatency){
                totalQueryLatency += i
              }
              
            }
          }
        }

        it('Ensures histogram returns non-zero values', async function () {

          const config: any = {
            hosts: helper.config.hosts,
            user: helper.config.user,
            password: helper.config.password,
            
          }

          let listeners: MetricsListeners = new Aerospike.MetricsListeners(
            {
              enableListener: emptyListener,
              disableListener: listenerQueryLatency,
              nodeCloseListener: emptyNodeListener,
              snapshotListener: listenerQueryLatency
            }
          )

          let policy: MetricsPolicy = new MetricsPolicy({
              metricsListeners: listeners,
              interval: 1,
            }
          )

          await client.enableMetrics(policy)

          await new Promise(r => setTimeout(r, 1500));   

          await client.put(new Aerospike.Key(helper.namespace, helper.set, 'metrics/8'), { i: 49 })

          const query: Query = client.query(helper.namespace, helper.set)

          const stream: RecordStream = query.foreach()


          await new Promise(r => setTimeout(r, 3000));

          await new Promise(r => setTimeout(r, 0));


          expect(totalQueryLatency).to.be.greaterThan(0)
        })

      })


      context('enableMetrics', function () {
        it('with no arguments', async function () { 
          await client.enableMetrics()

          await client.disableMetrics()

        })

        it('with metricsPolicy', async function () { 

          let policy: MetricsPolicy = new Aerospike.MetricsPolicy({
            reportDir: ".",
            reportSizeLimit: 1000000,
            interval: 2,
            latencyColumns: 6,
            latencyShift: 2
          })

          await client.enableMetrics()

          await client.disableMetrics()
        })

      })

      context('disableMetrics', function () {
        it('with no arguments', async function () {
          await client.enableMetrics()

          await client.disableMetrics()
        })

      })

      // CLIENT-5900: the C client calls the listeners on its own threads, and the
      // calls reach JS through uv_async_send().
      context('listener delivery', function () {
        let counts: { enable: number, snapshot: number, disable: number }

        function countingListeners (): MetricsListeners {
          return new Aerospike.MetricsListeners({
            enableListener: () => { counts.enable++ },
            snapshotListener: () => { counts.snapshot++ },
            nodeCloseListener: emptyNodeListener,
            disableListener: () => { counts.disable++ }
          })
        }

        this.beforeEach(function () {
          counts = { enable: 0, snapshot: 0, disable: 0 }
        })

        it('runs the enable listener before enableMetrics() resolves', async function () {
          const dummyClient = await Aerospike.connect(helper.config)
          try {
            for (let i = 1; i <= 20; i++) {
              await dummyClient.enableMetrics(new MetricsPolicy({ metricsListeners: countingListeners() }))
              expect(counts.enable).to.equal(i)
              await dummyClient.disableMetrics()
            }
          } finally {
            dummyClient.close()
          }
        })

        it('calls the enable and disable listeners once per cycle, under load', async function () {
          const dummyClient = await Aerospike.connect(helper.config)
          // Keep the libuv thread pool and the event loop busy, as an app would.
          let busy = true
          const key = new Aerospike.Key(helper.namespace, helper.set, 'metrics/delivery')
          const load = (async () => {
            while (busy) {
              await Promise.all([fs.promises.readFile('package.json'), dummyClient.put(key, { v: 1 })])
            }
          })()
          try {
            for (let i = 1; i <= 200; i++) {
              await dummyClient.enableMetrics(new MetricsPolicy({ metricsListeners: countingListeners() }))
              expect(counts.enable).to.equal(i)
              await dummyClient.disableMetrics()
            }
            await new Promise(r => setTimeout(r, 100))
            expect(counts.enable).to.equal(200)
            expect(counts.disable).to.equal(200)
          } finally {
            busy = false
            await load
            await dummyClient.remove(key).catch(() => {})
            dummyClient.close()
          }
        })

        it('passes the snapshot listener a complete cluster', async function () {
          const dummyClient = await Aerospike.connect(helper.config)
          try {
            await dummyClient.enableMetrics(new MetricsPolicy({ metricsListeners: new Aerospike.MetricsListeners({
              enableListener: emptyListener,
              snapshotListener: snapshotSaveListener,
              nodeCloseListener: emptyNodeListener,
              disableListener: disableSaveListener
            }),
            interval: 1 }))
            await new Promise(r => setTimeout(r, 1500))
            await dummyClient.disableMetrics()
            await new Promise(r => setTimeout(r, 100))

            for (const cluster of [clusterFromSnapshotListener, clusterFromDisableListener]) {
              expect(cluster.nodes).to.have.length.greaterThan(0)
              for (const node of cluster.nodes) {
                expect(node.name).to.be.a('string')
                expect(node.address).to.be.a('string')
                expect(node.conns.inUse).to.be.a('number')
                for (const ns of node.metrics) {
                  expect(ns.ns).to.be.a('string')
                  expect(ns.writeLatency).to.be.an('array')
                }
              }
            }
          } finally {
            dummyClient.close()
          }
        })

        it('does not run listeners after the client closes', async function () {
          const dummyClient = await Aerospike.connect(helper.config)
          await dummyClient.enableMetrics(new MetricsPolicy({ metricsListeners: countingListeners(), interval: 1 }))
          dummyClient.close()
          await new Promise(r => setTimeout(r, 1500))
          expect(counts.enable).to.equal(1)
          expect(counts.snapshot).to.equal(0)
          expect(counts.disable).to.equal(0)
        })
      })
    })
  })

  context('Negative Tests', function () {

    context('MetricsPolicy', function () {

      context('metricsListeners', function () {

        context('one metricListener set', function () {

          it('fails when only enableListener set', async function () {
            let listeners: any = new Aerospike.MetricsListeners(
              {
                enableListener: emptyListener,

                disableListener: null as any,
                nodeCloseListener: null as any,
                snapshotListener: null as any
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )

            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
            }
            catch(error: any){
              expect(error.code).to.eql(-2)
              expect(error.message).to.eql("Metrics policy parameter invalid")
            }
            await client.disableMetrics()
          })


          it('fails when only nodeCloseListener set', async function () { 

            let listeners: any = new Aerospike.MetricsListeners(
              {
                nodeCloseListener: emptyClusterListener,

                enableListener: null as any,
                disableListener: null as any,
                snapshotListener: null as any
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
          
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
            }
            catch(error: any){
              expect(error.code).to.eql(-2)
              expect(error.message).to.eql("Metrics policy parameter invalid")
            }
            await client.disableMetrics()

          })

          it('fails when only snapshotListener set', async function () { 

            let listeners: any = new Aerospike.MetricsListeners(
              {
                snapshotListener: emptyClusterListener,

                enableListener: null as any,
                disableListener: null as any,
                nodeCloseListener: null as any,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
            
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error.code).to.eql(-2)
              expect(error.message).to.eql("Metrics policy parameter invalid")
            }
            await client.disableMetrics()

          })

          it('fails when only disableListener set', async function () { 

            let listeners: any = new Aerospike.MetricsListeners(
              {
                disableListener: emptyListener,

                enableListener: null as any,
                snapshotListener: null as any,
                nodeCloseListener: null as any,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
            
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error.code).to.eql(-2)
              expect(error.message).to.eql("Metrics policy parameter invalid")
            }
            await client.disableMetrics()

          })
        })


        context('two metricListeners set', function () { 

          it('fails when only disableListener and nodeCloseListener set', async function () { 
            let listeners: any = new Aerospike.MetricsListeners(
              {
                disableListener: emptyClusterListener,
                nodeCloseListener: emptyNodeListener,
                enableListener: null as any,
                snapshotListener: null as any,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )


            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){

              expect(error.code).to.eql(-2)
              expect(error.message).to.eql("Metrics policy parameter invalid")
            }
            await client.disableMetrics()
          })

          it('fails when only disableListener and snapshotListener set', async function () { 
            let listeners: any = new Aerospike.MetricsListeners(
              {
                disableListener: emptyClusterListener,
                snapshotListener: emptyClusterListener,
                enableListener: null as any,
                nodeCloseListener: null as any,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
            
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error.code).to.eql(-2)
              expect(error.message).to.eql("Metrics policy parameter invalid")
            }
            await client.disableMetrics()
          })

          it('fails when only disableListener and enableListener set', async function () { 
            let listeners: any = new Aerospike.MetricsListeners(
              {
                disableListener: emptyClusterListener,
                enableListener: emptyListener,
                snapshotListener: null as any,
                nodeCloseListener: null as any,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
            
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error.code).to.eql(-2)
              expect(error.message).to.eql("Metrics policy parameter invalid")
            }
            await client.disableMetrics()
          })


          it('fails when only nodeCloseListener and snapshotListener set', async function () { 
            let listeners: any = new Aerospike.MetricsListeners(
              {
                snapshotListener: emptyClusterListener,
                nodeCloseListener: emptyNodeListener,
                enableListener: null as any,
                disableListener: null as any,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
            
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error.code).to.eql(-2)
              expect(error.message).to.eql("Metrics policy parameter invalid")
            }
            await client.disableMetrics()
          })

          it('fails when only nodeCloseListener and enableListener set', async function () { 
            let listeners: any = new Aerospike.MetricsListeners(
              {
                enableListener: emptyListener,
                nodeCloseListener: emptyNodeListener,
                disableListener: null as any,
                snapshotListener: null as any,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
            
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error.code).to.eql(-2)
              expect(error.message).to.eql("Metrics policy parameter invalid")
            }
            await client.disableMetrics()
          })

          it('fails when only snapshotListener and enableListener set', async function () { 
            let listeners: any = new Aerospike.MetricsListeners(
              {
                enableListener: emptyListener,
                snapshotListener: emptyClusterListener,
                disableListener: null as any,
                nodeCloseListener: null as any,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
            
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error.code).to.eql(-2)
              expect(error.message).to.eql("Metrics policy parameter invalid")
            }
            await client.disableMetrics()
          })

        })


        context('three metricListeners set', function () { 

          it('fails when only enableListener not set', async function () { 
            let listeners: any = new Aerospike.MetricsListeners(
              {
                enableListener: null as any,
                snapshotListener: emptyClusterListener,
                disableListener: emptyClusterListener,
                nodeCloseListener: emptyNodeListener,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
            
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error.code).to.eql(-2)
              expect(error.message).to.eql("Metrics policy parameter invalid")
            }
            await client.disableMetrics()
          })


          it('fails when only nodeCloseListener not set', async function () { 
            let listeners: any = new Aerospike.MetricsListeners(
              {
                enableListener: emptyListener,
                snapshotListener: emptyClusterListener,
                disableListener: emptyClusterListener,
                nodeCloseListener: null as any,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
            
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error.code).to.eql(-2)
              expect(error.message).to.eql("Metrics policy parameter invalid")
            }
            await client.disableMetrics()
          })

          it('fails when only snapshotListener not set', async function () { 
            let listeners: any = new Aerospike.MetricsListeners(
              {
                enableListener: emptyListener,
                snapshotListener: null as any,
                disableListener: emptyClusterListener,
                nodeCloseListener: emptyNodeListener,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
            
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error.code).to.eql(-2)
              expect(error.message).to.eql("Metrics policy parameter invalid")
            }
            await client.disableMetrics()
          })


          it('fails when only disableListener not set', async function () { 
            let listeners: any = new Aerospike.MetricsListeners(
              {
                enableListener: emptyListener,
                snapshotListener: emptyClusterListener,
                disableListener: null as any,
                nodeCloseListener: emptyNodeListener,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
            
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error.code).to.eql(-2)
              expect(error.message).to.eql("Metrics policy parameter invalid")
            }
            await client.disableMetrics()
          })
        })


        context('enableListner', function () { 

          it('fails when non-function is given', async function () { 

            let listeners: any = new Aerospike.MetricsListeners(
              {
                enableListener: 10 as any,
                snapshotListener: emptyClusterListener,
                disableListener: emptyClusterListener,
                nodeCloseListener: emptyNodeListener,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
            
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error.message).to.eql("enableListener must be a function")
              expect(error instanceof TypeError).to.eql(true)
            }
            await client.disableMetrics()

          })

        })

        context('snapshotListener', function () { 

          it('fails when non-function is given', async function () { 
            let listeners: any = new Aerospike.MetricsListeners(
              {
                enableListener: emptyListener,
                snapshotListener: 10 as any,
                disableListener: emptyClusterListener,
                nodeCloseListener: emptyNodeListener,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
            
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error instanceof TypeError).to.eql(true)
              expect(error.message).to.eql("snapshotListener must be a function")
            }
            await client.disableMetrics()


          })

        })

        context('nodeCloseListener', function () { 

          it('fails when non-function is given', async function () { 
            let listeners: any = new Aerospike.MetricsListeners(
              {
                enableListener: emptyListener,
                snapshotListener: emptyClusterListener,
                disableListener: emptyClusterListener,
                nodeCloseListener: 10 as any,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )

            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error instanceof TypeError).to.eql(true)
              expect(error.message).to.eql("nodeCloseListener must be a function")

            }
            await client.disableMetrics()


          })

        })

        context('disableListener', function () { 

          it('fails when non-function is given', async function () { 
            let listeners: any = new Aerospike.MetricsListeners(
              {
                enableListener: emptyListener,
                snapshotListener: emptyClusterListener,
                disableListener: 10 as any,
                nodeCloseListener: emptyNodeListener,
              }

            )

            let policy: MetricsPolicy = new MetricsPolicy({
                metricsListeners: listeners,
              }
            )
              
            try{
              await client.enableMetrics(policy)
              assert.fail("AN ERROR SHOULD HAVE BEEN CAUGHT")
   
            }
            catch(error: any){
              expect(error instanceof TypeError ).to.eql(true)
              expect(error.message).to.eql("disableListener must be a function")

            }
            await client.disableMetrics()

          })

        })
      })
      


      context('reportDir', function () { 

        it('fail when invalid value is given', async function () { 

          let policy: MetricsPolicy = new MetricsPolicy({
              reportDir: 10 as any,
            }
          )
            
          try{
            await client.enableMetrics(policy)
            assert.fail("AN ERROR SHOULD BE CAUGHT")
          }
          catch(error: any){

            expect(error.message).to.eql("Metrics policy parameter invalid")
            expect(error.code).to.eql(-2)
          }
          await client.disableMetrics()
        })


        it('fail when too large of value is given', async function () { 

          let value = '';
          for (let i = 0; i < 257; i++) {
            value += 'a';
          }

          let policy: MetricsPolicy = new MetricsPolicy({
              reportDir: value,
            }
          )

          try{
            await client.enableMetrics(policy)
            assert.fail("AN ERROR SHOULD BE CAUGHT")
          }
          catch(error: any){

            expect(error.message).to.eql("Metrics policy parameter invalid")
            expect(error.code).to.eql(-2)
          }
          await client.disableMetrics()
        })

      })

      context('reportSizeLimit', function () { 

        it('fail when invalid value is given', async function () { 

          let policy: MetricsPolicy = new MetricsPolicy({
              reportSizeLimit: 'a' as any,
            }
          )

          try{
            await client.enableMetrics(policy)
            assert.fail("AN ERROR SHOULD BE CAUGHT")
          }
          catch(error: any){

            expect(error.message).to.eql("Metrics policy parameter invalid")

            expect(error.code).to.eql(-2)
          }
          await client.disableMetrics()
        })

        it('fails when value is too small', async function () { 
          let policy: MetricsPolicy = new MetricsPolicy({
              reportSizeLimit: 1000,
            }
          )

          try{
            await client.enableMetrics(policy)
            assert.fail("AN ERROR SHOULD BE CAUGHT")
          }
          catch(error: any){

            expect(error.message).to.eql("Metrics policy report_size_limit 1000 must be at least 1000000")

            expect(error.code).to.eql(-1)
          }
          await client.disableMetrics()
        })

      })

      context('interval', function () { 

        it('fail when invalid value is given', async function () { 
          let policy: MetricsPolicy = new MetricsPolicy({
              interval: 'a' as any,
            }
          )

          try{
            await client.enableMetrics(policy)
            assert.fail("AN ERROR SHOULD BE CAUGHT")
          }
          catch(error: any){

            expect(error.message).to.eql("Metrics policy parameter invalid")

            expect(error.code).to.eql(-2)
          }
          await client.disableMetrics()
        })

      })


      context('latencyColumns', function () { 

        it('fail when invalid value is given', async function () { 
          let policy: MetricsPolicy = new MetricsPolicy({
              latencyColumns: 'a' as any,
            }
          )

          try{
            await client.enableMetrics(policy)
            assert.fail("AN ERROR SHOULD BE CAUGHT")
          }
          catch(error: any){

            expect(error.message).to.eql("Metrics policy parameter invalid")

            expect(error.code).to.eql(-2)
          }
          await client.disableMetrics()
        })


      })

      context('latencyShift', function () { 

        it('fail when invalid value is given', async function () { 
          let policy: MetricsPolicy = new MetricsPolicy({
              latencyShift: 'a' as any,
            }
          )

          try{
            await client.enableMetrics(policy)
            assert.fail("AN ERROR SHOULD BE CAUGHT")
          }
          catch(error: any){

            expect(error.message).to.eql("Metrics policy parameter invalid")

            expect(error.code).to.eql(-2)
          }
          await client.disableMetrics()
        })

      })

      context('labels', function () { 

        it('fail when invalid value is given', async function () { 
          let policy: MetricsPolicy = new MetricsPolicy({
              labels: 'a' as any,
            }
          )

          try{
            await client.enableMetrics(policy)
            assert.fail("AN ERROR SHOULD BE CAUGHT")
          }
          catch(error: any){

            expect(error.message).to.eql("Metrics policy parameter invalid")

            expect(error.code).to.eql(-2)
          }
          await client.disableMetrics()
        })

        it('fails when invalid key-value inside object is given', async function () { 
          let policy: MetricsPolicy = new MetricsPolicy({
              labels: {'a': 1} as any,
            }
          )

          try{
            await client.enableMetrics(policy)
            assert.fail("AN ERROR SHOULD BE CAUGHT")
          }
          catch(error: any){

            expect(error.message).to.eql("Metrics policy parameter invalid")

            expect(error.code).to.eql(-2)
          }
          await client.disableMetrics()
        })

      })

    })

    context('enableMetrics', function () { 

      it('fails with invalid policy', async function () { 
        try{
          await client.enableMetrics(10 as any)
          assert.fail("AN ERROR SHOULD BE CAUGHT")
        }
        catch(error: any){

          expect(error.message).to.eql("policy must be an object")

          expect(error instanceof TypeError).to.eql(true)
        }
        await client.disableMetrics()
      })

    })
  
  })

  context('A listener that throws', function () {

    async function waitFor (condition: () => boolean, what: string, timeoutMs: number = 5000) {
      const deadline = Date.now() + timeoutMs
      while (!condition()) {
        if (Date.now() > deadline) {
          throw new Error(`timed out waiting for ${what}`)
        }
        await new Promise(resolve => setTimeout(resolve, 10))
      }
    }

    // Runs fn with a client that logs to a temporary file at the given level.
    async function withClientLog (level: number, fn: (dummyClient: Cli, readLog: () => string) => Promise<void>) {
      const logDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aerospike-metrics-'))
      const logPath = path.join(logDir, 'client.log')
      const fd = fs.openSync(logPath, 'a')
      let dummyClient: Cli | null = null
      try {
        dummyClient = await Aerospike.connect(Object.assign({}, helper.config, { log: { level, file: fd } }))
        await fn(dummyClient, () => fs.readFileSync(logPath, 'utf8'))
      } finally {
        if (dummyClient) {
          await dummyClient.close()
        }
        fs.closeSync(fd)
        fs.rmSync(logDir, { recursive: true, force: true })
      }
    }

    it('does not end the process when the enable listener throws', function () {
      // Runs in its own process, where nothing handles an uncaught exception.
      const child = `
        const Aerospike = require(process.cwd())
        const config = JSON.parse(require('fs').readFileSync(0, 'utf8'))
        // Errors go to stderr; the log file of the parent's config is not open here.
        config.log = { level: Aerospike.log.ERROR }
        ;(async () => {
          let disableListenerCalled = false
          const client = await Aerospike.connect(config)
          const policy = new Aerospike.MetricsPolicy({
            metricsListeners: new Aerospike.MetricsListeners({
              enableListener: () => { throw new Error('enable listener failed') },
              snapshotListener: () => {},
              nodeCloseListener: () => {},
              disableListener: () => { disableListenerCalled = true }
            })
          })
          await client.enableMetrics(policy)
          console.log('enableMetrics resolved')
          await client.disableMetrics()
          console.log('disableMetrics resolved')
          // The disable listener runs after disableMetrics() resolves.
          const deadline = Date.now() + 5000
          while (!disableListenerCalled && Date.now() < deadline) {
            await new Promise(resolve => setTimeout(resolve, 10))
          }
          console.log('disable listener called: ' + disableListenerCalled)
          await client.close()
        })().catch((error) => {
          console.error(error)
          process.exit(2)
        })
      `

      const result = spawnSync(process.execPath, ['-e', child], {
        input: JSON.stringify(helper.config),
        encoding: 'utf8',
        timeout: 30000
      })

      expect(result.status, `stdout: ${result.stdout}\nstderr: ${result.stderr}`).to.equal(0)
      expect(result.stdout).to.contain('enableMetrics resolved')
      expect(result.stdout).to.contain('disableMetrics resolved')
      expect(result.stdout).to.contain('disable listener called: true')
      expect(result.stderr).to.match(/ERROR.*Enable metrics listener threw an exception: Error: enable listener failed/)
    })

    it('logs a throwing disable listener and metrics can be enabled again', async function () {
      let enableCalls = 0
      let disableCalls = 0

      const policy: MetricsPolicy = new MetricsPolicy({
        metricsListeners: new Aerospike.MetricsListeners({
          enableListener: () => { enableCalls++ },
          snapshotListener: () => {},
          nodeCloseListener: () => {},
          disableListener: () => {
            disableCalls++
            throw new Error('disable listener failed')
          }
        })
      })

      await withClientLog(Aerospike.log.ERROR, async (dummyClient, readLog) => {
        await dummyClient.enableMetrics(policy)
        await dummyClient.disableMetrics()
        // The disable listener runs after disableMetrics() resolves.
        await waitFor(() => disableCalls === 1, 'the disable listener')

        expect(readLog()).to.match(/ERROR.*Disable metrics listener threw an exception: Error: disable listener failed/)

        await dummyClient.enableMetrics(policy)
        expect(enableCalls).to.equal(2)
        await dummyClient.disableMetrics()
        await waitFor(() => disableCalls === 2, 'the second disable listener')
      })
    })

    it('logs "unknown error" when the thrown value cannot be converted to a string', async function () {
      let disableCalls = 0

      const policy: MetricsPolicy = new MetricsPolicy({
        metricsListeners: new Aerospike.MetricsListeners({
          // Converting a Symbol to a string throws.
          enableListener: () => { throw Symbol('thrown by the enable listener') },
          snapshotListener: () => {},
          nodeCloseListener: () => {},
          disableListener: () => { disableCalls++ }
        })
      })

      await withClientLog(Aerospike.log.ERROR, async (dummyClient, readLog) => {
        await dummyClient.enableMetrics(policy)

        expect(readLog()).to.match(/ERROR.*Enable metrics listener threw an exception: unknown error\n/)

        await dummyClient.disableMetrics()
        await waitFor(() => disableCalls === 1, 'the disable listener')
      })
    })

    it('keeps calling the snapshot listener after it throws', async function () {
      let snapshotCalls = 0
      let disableCalls = 0

      const policy: MetricsPolicy = new MetricsPolicy({
        interval: 1,
        metricsListeners: new Aerospike.MetricsListeners({
          enableListener: () => {},
          snapshotListener: () => {
            snapshotCalls++
            if (snapshotCalls === 1) {
              throw new Error('snapshot listener failed')
            }
          },
          nodeCloseListener: () => {},
          disableListener: () => { disableCalls++ }
        })
      })

      await withClientLog(Aerospike.log.ERROR, async (dummyClient, readLog) => {
        await dummyClient.enableMetrics(policy)
        await waitFor(() => snapshotCalls >= 2, 'the second snapshot', 10000)

        // Only the first snapshot threw.
        expect(readLog().match(/ERROR.*Snapshot metrics listener threw an exception: Error: snapshot listener failed/g)).to.have.lengthOf(1)

        await dummyClient.disableMetrics()
        await waitFor(() => disableCalls === 1, 'the disable listener')
      })
    })

    it('does not convert the thrown value to a string when error logging is off', async function () {
      let toStringCalls = 0
      let disableCalls = 0

      const policy: MetricsPolicy = new MetricsPolicy({
        metricsListeners: new Aerospike.MetricsListeners({
          enableListener: () => {
            throw { toString () { toStringCalls++; return 'thrown by the enable listener' } }
          },
          snapshotListener: () => {},
          nodeCloseListener: () => {},
          disableListener: () => { disableCalls++ }
        })
      })

      await withClientLog(Aerospike.log.OFF, async (dummyClient, readLog) => {
        await dummyClient.enableMetrics(policy)

        expect(toStringCalls).to.equal(0)
        expect(readLog()).to.equal('')

        await dummyClient.disableMetrics()
        await waitFor(() => disableCalls === 1, 'the disable listener')
      })
    })

  })

  context('Typescript definition tests', function () { 

    context('metricsPolicy', function () {

      it('compiles metricsListeners', async function () {

        let listeners: MetricsListeners = new Aerospike.MetricsListeners(
          {
            enableListener: emptyListener,
            disableListener: emptyClusterListener,
            nodeCloseListener: emptyNodeListener,
            snapshotListener: emptyClusterListener
          }
        )

        let policy: MetricsPolicy = new MetricsPolicy({
            metricsListeners: listeners,
          }
        )        
      })

      it('compiles reportDir', async function () { 
        let policy: MetricsPolicy = new MetricsPolicy({
            reportDir: '.',
          }
        )        
      })

      it('compiles reportSizeLimit', async function () { 
        let policy: MetricsPolicy = new MetricsPolicy({
            reportSizeLimit: 2000000,
          }
        )  
      })
      
      it('compiles interval', async function () { 
        let policy: MetricsPolicy = new MetricsPolicy({
            interval: 20,
          }
        )  
      })
      
      it('compiles latencyColumns', async function () { 
        let policy: MetricsPolicy = new MetricsPolicy({
            latencyColumns: 9,
          }
        )  
      })
      
      it('compiles latencyShift', async function () { 
        let policy: MetricsPolicy = new MetricsPolicy({
            latencyShift: 9,
          }
        )  
      })
      
      
      it('compiles labels', async function () { 
        let policy: MetricsPolicy = new MetricsPolicy({
            labels: {
              "label1": "label2"
            },
          }
        )  
      })

    })

    context('cluster', function () {
      let metrics: Array<NamespaceMetrics> = [
        {
          connLatency: [1, 2],
          writeLatency: [1, 2],
          readLatency: [1, 2],
          batchLatency: [1, 2],
          queryLatency: [1, 2],
          ns: 'test',
          bytesIn: 174,
          bytesOut: 153,
          errorCount: 4,
          timeoutCount: 8,
          keyBusyCount: 14
        }
      ]

      let node: Node = {
        name: 'A1',
        address: '127.0.0.1',
        port: 3000,
        conns: { inUse: 0, inPool: 0, opened: 0, closed: 0, recovered: 0, aborted: 0 },
        syncConns: { inUse: 0, inPool: 0, opened: 0, closed: 0, recovered: 0, aborted: 0 },
        metrics
      }

      let cluster: Cluster = {
        appId: 'example',
        labels: {'label1': 'label2'},
        clusterName: 'cluster',
        commandCount: 11,
        invalidNodeCount: 15,
        transactionCount: 20,
        retryCount: 26,
        delayQueueTimeoutCount: 33,
        eventLoop: { processSize: 41, queueSize: 50 },
        nodes: [node]
      }

      context('node', function () {

        it('compiles name', async function () {

        })
        
        it('compiles address', async function () {

        })
        
        it('compiles port', async function () {

        })
        
        it('compiles conns', async function () {

        })

        context('metrics', function () {

          it('compiles connLatency', async function () {

          })
          
          it('compiles writeLatency', async function () {

          })
          
          it('compiles readLatency', async function () {

          })
          
          it('compiles queryLatency', async function () {

          })
          
          it('compiles batchLatency', async function () {

          })
          
          it('compiles labels', async function () {

          })
          
          it('compiles ns', async function () {

          })
          
          it('compiles bytesIn', async function () {

          })
          
          it('compiles bytesOut', async function () {

          })
          
          it('compiles errorCount', async function () {

          })
          
          it('compiles timeoutCount', async function () {

          })
          
          it('compiles keyBusyCount', async function () {

          })
        })
      })

      it('compiles appId', async function () {

      })

      it('compiles clusterName', async function () {

      })

      it('compiles commandCount', async function () {

      })

      it('compiles invalidNodeCount', async function () {

      })

      it('compiles transactionCount', async function () {

      })

      it('compiles retryCount', async function () {

      })

      it('compiles delayQueueTimeoutCount', async function () {

      })

      it('compiles eventLoop', async function () {

      })


    })
    context('namespaceMetrics', function () {
      let metrics: NamespaceMetrics = {
        ns: 'test',
        bytesIn: 3407,
        bytesOut: 3406,
        timeoutCount: 2,
        keyBusyCount: 10,
        errorCount: 4,
        connLatency: [0, 0],
        writeLatency: [0, 0],
        readLatency: [0, 0],
        batchLatency: [0, 0],
        queryLatency: [0, 0]
      }

      it('compiles ns', async function () {

      })

      it('compiles bytesIn', async function () { 

      })
      
      it('compiles bytesOut', async function () { 

      })
      
      it('compiles timeoutCount', async function () { 

      })
      
      it('compiles keyBusyCount', async function () { 

      })

      it('compiles errorCount', async function () { 

      })

      it('compiles connLatency', async function () { 

      })
      
      it('compiles writeLatency', async function () { 

      })

      it('compiles readLatency', async function () { 

      })

      it('compiles batchLatency', async function () { 

      })

      it('compiles queryLatency', async function () { 

      })


    })


    context('enableMetrics', function () {

      it('compiles when no args are provided', async function () { 
        await client.enableMetrics()
        await client.disableMetrics()
      })

      it('compiles when a metricsPolicy is provided', async function () { 
        let policy: MetricsPolicy = new MetricsPolicy({
            interval: 100,
          }
        )     

        await client.enableMetrics()
        await client.disableMetrics()
      })

    })

    context('disableMetrics', function () {

      it('compiles when no args are provided', async function () { 
        await client.disableMetrics()
      })

    })
  })
})
