// *****************************************************************************
// Copyright 2023-2026 Aerospike, Inc.
//
// Licensed under the Apache License, Version 2.0 (the 'License')
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an 'AS IS' BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
// *****************************************************************************

'use strict'

const as = require('./native')
const privilegeCode = as.privilegeCode

/**
 * @module aerospike/privilegeCode
 *
 * @description Permission codes define the type of permission granted for a user's role.
 */

// ========================================================================
// Constants
// ========================================================================
module.exports = {
  /**
     * User can edit/remove other users.
     * @const {number}
     */
  USER_ADMIN: privilegeCode.USER_ADMIN,

  /**
     * User can perform systems administration functions on a database that do not involve user administration.
     * @const {number}
     */
  SYS_ADMIN: privilegeCode.SYS_ADMIN,

  /**
     * User can perform UDF and SINDEX administration actions.
     * @const {number}
     */
  DATA_ADMIN: privilegeCode.DATA_ADMIN,

  /**
     * User can perform user defined function (UDF) administration actions.
     * @const {number}
     */
  UDF_ADMIN: privilegeCode.UDF_ADMIN,

  /**
     * User can perform secondary index administration actions.
     * @const {number}
     */
  SINDEX_ADMIN: privilegeCode.SINDEX_ADMIN,

  /**
     * User can perform backup administration actions. Examples include starting and aborting a backup.
     * Global scope only: a privilege with a namespace or set fails with
     * {@link module:aerospike/status.ERR_PARAM|ERR_PARAM}.
     *
     * Requires server version 8.2.1+. In server version 8.2.1, the server only accepts this privilege, and only
     * returns it from {@link Client#queryRole}, {@link Client#queryRoles}, {@link Client#queryUser} and
     * {@link Client#queryUsers}, when it is started with `--preview backup-restore`. Otherwise it fails
     * with {@link module:aerospike/status.INVALID_PRIVILEGE|INVALID_PRIVILEGE}. The server accepts it on every
     * cluster once backup and restore are generally available, which will be in a later release.
     * @const {number}
     */
  BACKUP_ADMIN: privilegeCode.BACKUP_ADMIN,

  /**
     * User can perform restore administration actions. Examples include starting and aborting a restore.
     * Global scope only. See {@link module:aerospike/privilegeCode.BACKUP_ADMIN|BACKUP_ADMIN}
     * for server version and preview requirements.
     * @const {number}
     */
  RESTORE_ADMIN: privilegeCode.RESTORE_ADMIN,

  /**
     * User can read data.
     * @const {number}
     */
  READ: privilegeCode.READ,

  /**
     * User can read and write data.
     * @const {number}
     */
  READ_WRITE: privilegeCode.READ_WRITE,

  /**
     * User can read and write data through user defined functions.
     * @const {number}
     */
  READ_WRITE_UDF: privilegeCode.READ_WRITE_UDF,

  /**
     * User can write data.
     * @const {number}
     */
  WRITE: privilegeCode.WRITE,

  /**
     * User can truncate data only.
     * @const {number}
     */
  TRUNCATE: privilegeCode.TRUNCATE
}
