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

/* global expect, describe, it */

import * as Aerospike from '../lib/aerospike.js'

import { expect } from 'chai'

describe('Aerospike.privilegeCode #noserver', function () {
  // The server identifies each privilege by its code, so a wrong value here would grant a different privilege
  it('BACKUP_ADMIN is code 5', function () {
    expect(Aerospike.privilegeCode.BACKUP_ADMIN).to.equal(5)
  })

  it('RESTORE_ADMIN is code 6', function () {
    expect(Aerospike.privilegeCode.RESTORE_ADMIN).to.equal(6)
  })
})
