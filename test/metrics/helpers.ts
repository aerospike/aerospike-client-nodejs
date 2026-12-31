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

import * as Aerospike from '../../lib/aerospike.js';
import type { Client as Cli, ConfigOptions, MetricsSnapshot } from '../../lib/aerospike.js';
import * as helper from '../test_helper.ts';

// Config files of the metrics tests. Paths are relative to the repository
// root, which is where the tests run from.
export const USAGE_CONFIG = './test/metrics/dyn_config_usage.yml'
export const MICROSECONDS_CONFIG = './test/metrics/dyn_config_microseconds.yml'

/**
 * A client config for the test cluster, optionally with a dynamic config file
 * that is read every `interval` milliseconds.
 */
export function clientConfig (configFile?: string, interval = 10000): ConfigOptions {
  const config: ConfigOptions = {
    hosts: helper.config.hosts,
    user: helper.config.user,
    password: helper.config.password,
    // Stream UDFs run their Lua code in the client.
    modlua: helper.config.modlua
  }
  if (configFile) {
    config.configProvider = { path: configFile, interval }
  }
  return config
}

/**
 * A snapshot that must exist: the client is connected and open.
 */
export async function snapshotOf (client: Cli): Promise<MetricsSnapshot> {
  const snapshot = await client.metricsSnapshot()
  if (snapshot === undefined) {
    throw new Error('metricsSnapshot() resolved to undefined on an open client')
  }
  return snapshot
}

export { Aerospike }
