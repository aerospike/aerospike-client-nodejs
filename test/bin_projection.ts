'use strict'

/* eslint-env mocha */
/* global expect */
/* eslint-disable no-unused-expressions */

import {Query} from '../lib/aerospike.js'; 
import type { Scan, Client, Key, ScanOptions, QueryOptions, AerospikeRecord, AerospikeBins} from '../lib/aerospike.js';
import {AerospikeError} from '../lib/aerospike.js';

import {expect} from 'chai'; 
import * as chai from 'chai'; 

import * as helper from './test_helper.ts';
import * as Aerospike from '../lib/aerospike.js'; 

import * as keygen from './generators/key.ts'
import * as recgen from './generators/record.ts'

import chaiAsPromised from 'chai-as-promised';

chai.use(chaiAsPromised);


// Bin projection is in its own test file because in test/query.ts, some records will return null
// if bin projection tries to read a nested element in a bin that doesn't exist
// in those records.
// Also because we need to test both query and scan, and query.ts is only focused towards
// queries.
describe('bin projection', function () {
  helper.skipUnlessVersion('>= 8.1.2', this)

  const client: Client = helper.client
  // A set of its own: the queries read every record in the set, and records
  // from other test files would come back without these bins.
  const set = 'binProjection'
  const gen_key = keygen.string(helper.namespace, set)
  const key: Key = gen_key()
  const bins: AerospikeBins = {'a': 1, 'nested': {'value': 10}};

  before(async function () {
    await client.put(key, bins)
  })

  after(async function () {
    await client.remove(key)
  })

  // Waits for the stream to end, so a failed check fails this test and not a
  // later one.
  function recordsFrom (stream: any): Promise<AerospikeRecord[]> {
    return new Promise((resolve, reject) => {
      const records: AerospikeRecord[] = []
      stream.on('data', (record: AerospikeRecord) => records.push(record))
      stream.on('error', reject)
      stream.on('end', () => resolve(records))
    })
  }

  describe('bin projection can read root-level elements', function () {
    const args: QueryOptions = {
      ops: [Aerospike.operations.read('a')]
    }

    it('works with query.foreach()', async function (){
      const query: Query = client.query(helper.namespace, set, args)
      const records = await recordsFrom(query.foreach())
      expect(records).to.have.length(1)
      expect(records[0].bins).to.have.property('a', 1)
    })

    it('works with query.results()', async function (){
      const query: Query = client.query(helper.namespace, set, args)
      const results = await query.results()
      expect(results).to.have.length(1)
      expect(results[0].bins).to.have.property('a', 1)
    })

    const scan_args: ScanOptions = {
      ops: [Aerospike.operations.read('a')]
    }

    it('works with scan.foreach()', function (){
      // TODO this fails possibly because of a client bug. CLIENT-4648
      this.skip()
      const scan: Scan = client.scan(helper.namespace, set, scan_args)
      const stream = scan.foreach()
      stream.on('data', (record: AerospikeRecord) => {
        expect(record.bins).to.have.property('a', 1)
      })
    })

    it('works with scan.results()', async function (){
      // TODO this fails possibly because of a client bug. CLIENT-4648
      this.skip()
      // const scan: Scan = client.scan(helper.namespace, set, scan_args)
      // let results = await scan.results()
      // for (const record of results) {
      //   expect(record.bins).to.have.property('a', 1)
      // }
    })
  })

  describe('bin projection can read nested-level elements', function () {
    const args: QueryOptions = {
        ops: [Aerospike.maps.getByKey('nested', 'value', Aerospike.maps.returnType.VALUE)]
    }

    it('works with query.foreach()', async function (){
      const query: Query = client.query(helper.namespace, set, args)
      const records = await recordsFrom(query.foreach())
      expect(records).to.have.length(1)
      expect(records[0].bins).to.have.property('nested', 10)
    })

    it('works with query.results()', async function (){
      const query: Query = client.query(helper.namespace, set, args)
      const results = await query.results()
      expect(results).to.have.length(1)
      expect(results[0].bins).to.have.property('nested', 10)
    })

    const scan_args: ScanOptions = {
        ops: [Aerospike.maps.getByKey('nested', 'value', Aerospike.maps.returnType.VALUE)]
    }

    it('works with scan.foreach()', function (){
      // TODO this fails possibly because of a client bug. CLIENT-4648
      this.skip()
      const scan: Scan = client.scan(helper.namespace, set, scan_args)
      const stream = scan.foreach()
      stream.on('data', (record: AerospikeRecord) => {
          expect(record.bins).to.have.property('nested', 10)
      })
    })

    it('works.with scan.results()', async function (){
      // TODO this fails possibly because of a client bug. CLIENT-4648
      this.skip()
      // const scan: Scan = client.scan(helper.namespace, set, scan_args)
      // let results = await scan.results()
      // for (const record of results) {
      //     expect(record.bins).to.have.property('nested', 10)
      // }
    })
  })

  // Negative tests

  describe('selected bins and ops are mutually exclusive', function() {
    const message = 'Operations and bin names are mutually exclusive.'

    function expectParamError (promise: Promise<unknown>) {
      return expect(promise).to.be.rejectedWith(AerospikeError, message)
        .and.eventually.have.property('code', Aerospike.status.ERR_PARAM)
    }

    it('rejects a foreground query', function () {
      const args: QueryOptions = {
        ops: [Aerospike.operations.read('a')],
        select: ['a']
      }
      const query: Query = client.query(helper.namespace, set, args)
      return expectParamError(query.results())
    })

    it('rejects a foreground query when bins are selected after construction', function () {
      const args: QueryOptions = {
        ops: [Aerospike.operations.read('a')]
      }
      const query: Query = client.query(helper.namespace, set, args)
      query.select('a')
      return expectParamError(query.results())
    })

    it('rejects a background query', function () {
      const query: Query = client.query(helper.namespace, set, { select: ['a'] })
      return expectParamError(query.operate([Aerospike.operations.write('b', 1)]))
    })

    it('rejects a foreground scan', function () {
      const args: ScanOptions = {
        ops: [Aerospike.operations.read('a')],
        select: ['a']
      }
      const scan: Scan = client.scan(helper.namespace, set, args)
      return expectParamError(scan.results())
    })

    it('rejects a background scan', function () {
      const scan: Scan = client.scan(helper.namespace, set, { select: ['a'] })
      return expectParamError(scan.operate([Aerospike.operations.write('b', 1)]))
    })
  })

  it('foreground query should reject write operations', async function (){
    const args: QueryOptions = {
      ops: [Aerospike.operations.write('name', 'filter1')]
    }
    const query: Query = client.query(helper.namespace, set, args)
    let promise = query.results()
    return expect(promise).to.be.rejectedWith(AerospikeError)
  })

  it('foreground scan should reject write operations.', async function (){
    // TODO this fails possibly because of a client bug. CLIENT-4648
    this.skip()
    // const args: ScanOptions = {
    //   ops: [Aerospike.operations.write('name', 'filter1')]
    // }
    // const scan: Scan = client.scan(helper.namespace, set, args)
    // let promise = scan.results()
    // return promise.should.be.rejectedWith(AerospikeError)
  })
})
