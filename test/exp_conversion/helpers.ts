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

import { spawn } from 'child_process';
import * as path from 'path';

const SCRIPTS = { process: path.join(__dirname, 'child.ts'), worker: path.join(__dirname, 'in-worker.ts') }

export type Results = Record<string, { out: string, log: string[] }>

export type Mode = 'legacy' | 'fast'

// Runs child.ts in a new process (in its main thread or a worker) with the
// given conversion path and returns what it printed. 'fast' leaves
// AEROSPIKE_EXP_LEGACY unset, so it runs the path the client uses by default.
// The child runs without blocking this process: a blocked event loop makes
// commands that other tests left running time out, and the error then fails
// one of these tests.
export function compileIn (mode: Mode, set: string, thread: 'process' | 'worker' = 'process'): Promise<any> {
  const env = { ...process.env }
  if (mode === 'legacy') env.AEROSPIKE_EXP_LEGACY = '1'
  else delete env.AEROSPIKE_EXP_LEGACY
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--import', 'tsx', SCRIPTS[thread], set], { env })
    const stdout: Buffer[] = []
    const stderr: Buffer[] = []
    child.stdout.on('data', (chunk: Buffer) => stdout.push(chunk))
    child.stderr.on('data', (chunk: Buffer) => stderr.push(chunk))
    child.on('error', reject)
    child.on('close', (status, signal) => {
      if (status !== 0) {
        reject(new Error(`${mode} child for '${set}' failed (status ${status}, signal ${signal}):\n${Buffer.concat(stderr).toString('utf8')}`))
        return
      }
      try {
        resolve(JSON.parse(Buffer.concat(stdout).toString('utf8')))
      } catch (error) {
        reject(error)
      }
    })
  })
}

// The names of the cases whose bytes, error or log messages differ.
export function differences (legacy: Results, fast: Results): string[] {
  const names = new Set([...Object.keys(legacy), ...Object.keys(fast)])
  return [...names].filter(name => JSON.stringify(legacy[name]) !== JSON.stringify(fast[name]))
    .map(name => `${name}\n    legacy: ${JSON.stringify(legacy[name]).slice(0, 300)}\n    fast:   ${JSON.stringify(fast[name]).slice(0, 300)}`)
}
