/// <reference types="node" />

import { EventEmitter } from "events";
import { Stream } from "stream"; 

/**
 * Codes representing each of the various scalar operation types.
 */
export enum ScalarOperations {
    /**
     * Write operation code.
     */
    WRITE,
    /**
     * Read operation code.
     */
    READ,
    /**
     * Increment operation code.
     */
    INCR,
    /**
     * Prepend operation code.
     */
    PREPEND,
    /**
     * Append operation code.
     */
    APPEND,
    /**
     * Touch operation code.
     */
    TOUCH,
    /**
     * Delete operation code.
     */
    DELETE
}

/* TYPES */

/**
 * Represents any type that can be a valid map key.
 */
export type AerospikeMapKey = number | string | Buffer;

/**
 * Represents a basic value in an Aerospike bin.
 */
export type PartialAerospikeBinValue = null | undefined | boolean | string | number | Double | bigint | Buffer | GeoJSON | Vector | Array<PartialAerospikeBinValue> | object;

/**
 * Bin name - maximum 15 characters.
 * @remarks Names exceeding 15 characters will result in ERR_PARAM at runtime.
 */
type BinName = string;

/**
 * Represents an object containing one or more `AerospikeBinValues` with associated string keys.
 */
export type AerospikeBins = {
    [key: BinName]: AerospikeBinValue
};

export const _transactionPool: any;

/**
 * Represents a complete Aerospike bin value.  Bin values can included nested lists and maps.
 */
export type AerospikeBinValue = PartialAerospikeBinValue | PartialAerospikeBinValue[] | Record<string, PartialAerospikeBinValue>;

/**
 * Represents an Aerospike Expression. Contains an op number which specifiies the operation type, and properties with values relevant to the operation.
 */
export type AerospikeExp = { op: number, [key: string]: any }[]


/**
 * Contains geolocation information releavant to the GEOJSON Aerospike type.
 */
export type GeoJSONType = {
    type: string,
    coordinates: NumberArray
}

/**
 * Represents an array which can contain number or nested number array.
 */
export type NumberArray = number | NumberArray[];


/**
 * Callback used to return results in synchronous Aerospike database commands
 */
export type TypedCallback<T> = (error?: AerospikeError, result?: T) => void;


/* CLASSES */

/**
 * A record with the Aerospike database consists of one or more record "bins"
 * (name-value pairs) and meta-data, including time-to-live and generation; a
 * record is uniquely identified by it's key within a given namespace.
 *
 * @example <caption>Writing a new record with 5 bins while setting a record TTL.</caption>
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
 *    }
 * }
 *
 * let bins = {
 *   int: 123,
 *   double: 3.1415,
 *   string: 'xyz',
 *   bytes: Buffer.from('hello world!'),
 *   list: [1, 2, 3],
 *   map: {num: 123, str: 'abc', list: ['a', 'b', 'c']}
 * }
 * let meta = {
 *   ttl: 386400 // 1 day
 * }
 * let key = new Aerospike.Key('test', 'demo', 'myKey')
 *
 * Aerospike.connect(config)
 *   .then(client => {
 *     return client.put(key, bins, meta)
 *     .then(() => {
 *       client.get(key)
 *       .then((record) => {
 *         console.log(record)
 *         client.close()
 *       })
 *       .catch(error => {
 *         console.log(record)
 *         client.close()
 *         return Promise.reject(error)
 *       })
 *     })
 *     .catch(error => {
 *       client.close()
 *       return Promise.reject(error)
 *     })
 *   })
 *   .catch(error => console.error('Error:', error))
 *
 * @example <caption>Fetching a single database record by it's key.</caption>
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
 *    }
 * }
 *
 * let key = new Aerospike.Key('test', 'demo', 'myKey')
 *
 * Aerospike.connect(config)
 *   .then(client => {
 *     client.put(key, {tags : ['blue', 'pink']})
 *     .then(() => {
 *       client.get(key)
 *       .then(record => {
 *         console.info('Key:', record.key)
 *         console.info('Bins:', record.bins)
 *         console.info('TTL:', record.ttl)
 *         console.info('Gen:', record.gen)
 *       })
 *       .then(() => client.close())
 *       .catch(error => {
 *         client.close()
 *         return Promise.reject(error)
 *       })
 *     })
 *     .catch(error => {
 *       client.close()
 *       return Promise.reject(error)
 *     })
 *   })
 *   .catch(error => console.error('Error:', error))
 *
 * @since v5.0.0
 *
 * @example <caption>Fetching a batch of records.</caption>
 *
 * const Aerospike = require('aerospike')
 * const op = Aerospike.operations
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
 *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0})
 *
 *    }
 * }
 *
 * var batchRecords = [
 *   { type: Aerospike.batchType.BATCH_READ,
 *     key: new Aerospike.Key('test', 'demo', 'key1'), bins: ['i', 's'] },
 *   { type: Aerospike.batchType.BATCH_READ,
 *     key: new Aerospike.Key('test', 'demo', 'key2'), readAllBins: true },
 *   { type: Aerospike.batchType.BATCH_READ,
 *     key: new Aerospike.Key('test', 'demo', 'key3'),
 *     ops:[
 *          op.read('blob-bin')
 *         ]}
 * ]
 * Aerospike.connect(config, function (error, client) {
 *   if (error) throw error
 *   client.batchRead(batchRecords, function (error, results) {
 *     if (error) throw error
 *     results.forEach(function (result) {
 *       console.log(result)
 *
 *     })
 *     client.close()
 *   })
 *
 * })
 *
 * @since v5.0.0
 *
 * @example <caption>Applying  functions on batch of records.</caption>
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
 *
 *    }
 * }
 *
 * const batchType = Aerospike.batchType
 * var batchRecords = [
 *   { type: batchType.BATCH_READ,
 *     key: new Aerospike.Key('test', 'demo', 'key1'),
 *     bins: ['i', 's'] },
 *   { type: batchType.BATCH_READ,
 *     key: new Aerospike.Key('test', 'demo', 'key2'),
 *     readAllBins: true },
 *   { type: batchType.BATCH_APPLY,
 *     key: new Aerospike.Key('test', 'demo', 'key4'),
 *     policy: new Aerospike.BatchApplyPolicy({
 *         filterExpression: exp.eq(exp.binInt('i'), exp.int(37)),
 *         key: Aerospike.policy.key.SEND,
 *         commitLevel: Aerospike.policy.commitLevel.ALL,
 *         durableDelete: true
 *       }),
 *     udf: {
 *          module: 'udf',
 *          funcname: 'function1',
 *          args: [[1, 2, 3]]
 *          }
 *   },
 *   { type: batchType.BATCH_APPLY,
 *     key: new Aerospike.Key('test', 'demo', 'key5'),
 *     policy: new Aerospike.BatchApplyPolicy({
 *         filterExpression: exp.eq(exp.binInt('i'), exp.int(37)),
 *         key: Aerospike.policy.key.SEND,
 *         commitLevel: Aerospike.policy.commitLevel.ALL,
 *         durableDelete: true
 *       }),
 *     udf: {
 *          module: 'udf',
 *          funcname: 'function2',
 *          args: [[1, 2, 3]]
 *          }
 *    }
 * ]
 * Aerospike.connect(config, function (error, client) {
 *   if (error) throw error
 *   client.batchApply(batchRecords, udf, function (error, results) {
 *     if (error) throw error
 *     results.forEach(function (result) {
 *       console.log(result)
 *     })
 *   })
 * })
 */
export class AerospikeRecord<B extends AerospikeBins = AerospikeBins> {

   /**
     * Unique record identifier.
     *
     * @type {Key}
     */
    public key: Key;
    /**
     * Map of bin name to bin value.
     *
     * @type {AerospikeBins}
     */
    public bins: B;

    /**
     * The record's remaining time-to-live in seconds before it expires.
     *
     * @type {number}
     */
    public ttl: number;
    /**
     * Record modification count.
     *
     * @type {number}
     */
    public gen: number;

    /**
     * Construct a new Aerospike Record instance.
     */
    constructor(key: KeyOptions, bins: B, metadata?: RecordMetadata);
}

/**
 * Transaction class. Each command in a transaction must use the same namespace.
 *
 * note: By default, open transactions are destroyed when the final client in a process is closed.
 * If you need your transaction to persist after the last client has been closed, provide `false` for the
 * destroy Transactions argument in {@link Client#close}.  For more information on memory management, see {@link Transaction.destroyAll}.
 *
 * @example <caption>Commit a simple transaction.</caption>
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
 *    }
 * }
 *
 * let bins = {
 *   int: 123,
 *   double: 3.1415,
 *   string: 'xyz',
 *   bytes: Buffer.from('hello world!'),
 *   list: [1, 2, 3],
 *   map: {num: 123, str: 'abc', list: ['a', 'b', 'c']}
 * }
 * let meta = {
 *   ttl: 386400 // 1 day
 * }
 * let key = new Aerospike.Key('test', 'demo', 'myKey')
 *
 * let policy = {
 *   txn: tran
 * };
 * ;(async () => {
 *    let client = await Aerospike.connect(config)

 *    let tran = new Aerospike.Transaction()
 *

 *
 *    await client.put(key, bins, meta, policy)
 *
 *    let get_result = await client.get(key1, policy)
 *
 *    let result = await client.commit(tran)
 *    await client.close()
 * })();
 *
 * @example <caption>Abort a transaction.</caption>
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
 *    }
 * }
 *
 * let key1 = new Aerospike.Key('test', 'demo', 'myKey')
 * let key2 = new Aerospike.Key('test', 'demo', 'myKey')
 *
 * let record1 = {abc: 123}
 * let record2 = {def: 456}
 *
 * ;(async () => {
 *   let client = await Aerospike.connect(config)
 *
 *   const policy = {
 *        txn: tran
 *    }
 *
 *    await client.put(key4, record2, meta, policy)
 *
 *    const policyRead = {
 *        txn: tran
 *    }
 *
 *    let get_result = await client.get(key1, policy) // Will reflect the new value recently put.
 *
 *    await client.put(key2, record2, meta, policy)
 *
 *    let result = await client.abort(tran)
 *
 *    get_result = await client.get(key4) // Will reset to the value present before transaction started.
 *
 *    get_result = await client.get(key5) // Will reset to the value present before transaction started.
 *
 *    await client.close()
 * })();
 *
 * @since v6.0.0
 */
export class Transaction {
    /**
     * Construct a new Aerospike Transaction instance.
     */
    public constructor(reads_capacity?: number, writes_capacity?: number);

    /**
     * Transaction state enumeration
     */
    static state: {
        /**
         * Transaction is still open.
         */
        OPEN: 0,
        /**
         * Transaction was verified.
         */

        VERIFIED: 1,
        /**
         * Transaction was commited.
         */
        COMMITTED: 2,

        /**
         * Transaction was aborted.
         */
        ABORTED: 3
    };


    /**
     * Default Transaction capacity values.
     */
    static capacity: {
        /**
         * Contains the default reeadDefault for aerospike.Transaction
         */
        READ_DEFAULT: 128,
        /**
         * Contains the default writeCapacity for aerospike.Transaction
         */

        WRITE_DEFAULT: 128,
    };

    /**
     * Transaction abort status code.
     */
    static abortStatus: {
        /**
         * Abort succeeded.
         */
        OK: 0,

        /**
         * Transaction has already been aborted.
         */
        ALREADY_ABORTED: 1,

        /**
         * Client roll back abandoned. Server will eventually abort the transaction.
         */
        ROLL_BACK_ABANDONED: 2,

        /**
         * Transaction has been rolled back, but client transaction close was abandoned.
         * Server will eventually close the transaction.
         */
        CLOSE_ABANDONED: 3
    };


    /**
     * Transaction commit status code.
     */
    static commitStatus: {
        /**
         * Commit succeeded.
         */
        OK: 0,

        /**
         * Transaction has already been committed.
         */
        ALREADY_COMMITTED: 1,

        /**
         * Transaction verify failed. Transaction will be aborted.
         */
        VERIFY_FAILED: 2,

        /**
         * Transaction mark roll forward abandoned. Transaction will be aborted when error is not in doubt.
         * If the error is in doubt (usually timeout), the commit is in doubt.
         */
        MARK_ROLL_FORWARD_ABANDONED: 3,

        /**
         * Client roll forward abandoned. Server will eventually commit the transaction.
         */
        ROLL_FORWARD_ABANDONED: 4,

        /**
         * Transaction has been rolled forward, but client transaction close was abandoned.
         * Server will eventually close the transaction.
         */
        CLOSE_ABANDONED: 5
    };

    private prepareToClose(): void;
    private close(): void;
    /**
     * Destroys all open transactions
     *
     * @remarks
     *
     * Use of this API is only necessary when the client is closed with
     * the destroyTransactions parameter set is set to false.
     * See example below for usage details.
     *
     * To avoid using this API, close the final connected client in the process
     * with destroyTransactions set to true (default is true), and the transaction will be destroyed automatically.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const Key = Aerospike.Key
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * ;(async () => {
     *     let tran1 = new Aerospike.Transaction()
     *     let client = await Aerospike.connect(config)
     *     client.close(false, true) // `destroyTransactions is true`, tran1 is no longer usable.
     *
     *     let tran2 = new Aerospike.Transaction()
     *     client = await Aerospike.connect(config)
     *     client.close(false, true) // `destroyTransactions is false`, tran2 can still be used.
     *
     *     // In order to properly manage the memory at this point, do one of two things before the process exits:
     *
     *     // 1: call destroyAll() to destroy all outstanding transactions from this process.
     *     tran1.destroyAll()
     *
     *     // 2: reopen and close the final connected client with destroyTransactions
     *     // client = await Aerospike.connect(config)
     *     // client.close() // Default will destory the transactions
     *
     * })();
     *
     * @since v6.0.0
     */
    public destroyAll(): void;
    /**
     * Get ID for this transaction
     *
     * @returns  Transaction ID
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const Key = Aerospike.Key
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * ;(async () => {
     *     // Establishes a connection to the server
     *     let tran = new Aerospike.Transaction()
     *     let id = tran.getId()
     * })();
     *
     * @since v6.0.0
     */
    public getId(): number;

    /**
     * Get inDoubt status for this transaction.
     *
     * @returns Transaction inDoubt status
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const Key = Aerospike.Key
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * ;(async () => {
     *     // Establishes a connection to the server
     *     let tran = new Aerospike.Transaction()
     *     let inDoubt = tran.getInDoubt()
     * })();
     *
     * @since v6.0.0
     */
    public getInDoubt(): boolean;
    /**
     *
     * Gets the expected number of record reads in the Transaction. Minimum value is 16.
     *
     * @returns number of records reads in the Transaction.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const Key = Aerospike.Key
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * ;(async () => {
     *     // Establishes a connection to the server
     *     let tran = new Aerospike.Transaction()
     *     let readsCapacity = tran.getReadsCapacity()
     *     console.log(readsCapacity) // 128
     * })();
     *
     * @since v6.0.0
     */
    public getReadsCapacity(): number;
    /**
     *
     * Gets the current state of the Transaction.
     *
     * @returns Transaction timeout in seconds
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const Key = Aerospike.Key
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * ;(async () => {
     *     // Establishes a connection to the server
     *     let tran = new Aerospike.Transaction()
     *     let state = tran.getState()
     *
     * })();
     *
     */
    public getState(): number;
    /**
     *
     * Gets the current Transaction timeout value.
     *
     * @returns Transaction timeout in seconds
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const Key = Aerospike.Key
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * ;(async () => {
     *     // Establishes a connection to the server
     *     let tran = new Aerospike.Transaction()
     *     let timeout = tran.getTimeout()
     * })();
     *
     * @since v6.0.0
     */
    public getTimeout(): number;
    /**
     *
     * Gets the expected number of record reads in the tran. Minimum value is 16.
     *
     * @returns number of records reads in the tran.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const Key = Aerospike.Key
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * ;(async () => {
     *     // Establishes a connection to the server
     *     let tran = new Aerospike.Transaction()
     *     let writesCapacity = tran.getWritesCapacity()
     *     console.log(writesCapacity) // 128
     * })();
     *
     * @since v6.0.0
     */
    public getWritesCapacity(): number;
    /**
     *
     * Set transaction timeout in seconds. The timer starts when the transaction monitor record is created. This occurs when the first command in the transaction is executed.
     *
     * If the timeout is reached before a commit or abort is called, the server will expire and rollback the transaction.
     *
     * If the transaction timeout is zero, the server configuration mrt-duration is used. The default mrt-duration is 10 seconds.
     *
     * Default Client transaction timeout is 0.
     *
     * @param timeout - Transaction timeout in seconds
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const Key = Aerospike.Key
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * ;(async () => {
     *     // Establishes a connection to the server
     *     let tran = new Aerospike.Transaction()
     *     tran.setTimeout(5) // Set timeout for 5 seconds!
     *
     *     console.log(tran.getTimeout()) // 5
     * })();
     *
     */
    public setTimeout(timeout: number): void;
}

/**
 * Represents a HyperLogLog value. This can be returned from the server or created in order to be sent to the server.
 *
 * @example <caption>Put a bin with a HyperLogLog type.</caption>
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
 *    }
 * }
 *
 * const key = new Aerospike.Key('test', 'demo', 'myKey')
 * const hllCats: Buffer = Buffer.from([0, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
 *   0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 16, 0, 0, 0, 0,
 *   0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
 *   0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
 *   0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
 *   0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
 *   0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 65, 0, 0,
 *   0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
 *   0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
 * 
 * // HLL object representing the set ('jaguar', 'leopard', 'lion', 'tiger')
 * // with an index bit size of 8, and minhash bit size of 0.
 * const hyperloglog = new Aerospike.HyperLogLog(hllCats)
 * 
 * const bins = {hll: hyperloglog}
 *
 * ;(async () => {
 *   let client = await Aerospike.connect(config)
 * 
 *   await Aerospike.wrapHLL(true)
 *   await client.put(key, bins)
 *
 *   const record = await client.get(key)
 *
 *   console.log(record.bins.hll) // HyperLogLog { ...
 * 
 *   await client.close()
 * })();
 *
 * @since v6.6.0
 */
export class HyperLogLog {
    /**
     * Construct a new HyperLogLog instance.
     */
    public constructor(buffer: Buffer);
    /**
     * Bytes value for HyperLogLog bin.
     */
    buffer: Buffer;
}

/**
 * A vector value: a fixed number of elements of one numeric type, stored in
 * its own data type (not as a blob) so that the server can compute
 * {@link exp.vectorDistance | vector distances} on it. Requires server 8.2.1 or later.
 *
 * Create one with {@link Vector.ofFloat32} or a sibling factory, and read its
 * values with {@link Vector.toArray}. Only a `Vector` is stored as a vector: a plain typed array is still stored as a
 * blob, and a plain array as a list. Reading a vector bin returns a `Vector`.
 *
 * A vector can't be stored inside a list or a map; the server rejects it.
 *
 * @example
 * const Aerospike = require('aerospike')
 *
 * const embedding = Aerospike.Vector.ofFloat32([0.12, -0.5, 0.33])
 * await client.put(key, { embedding })
 */
export class Vector {
    /**
     * Creates a vector from its serialized bytes, as returned by {@link Vector.toBytes}.
     *
     * @param bytes - The serialized vector, header included.
     * @throws {TypeError} If `bytes` is not a Buffer.
     * @throws {AerospikeError} With code <code>ERR_PARAM</code> if `bytes` is not a valid vector.
     */
    public constructor(bytes: Buffer);
    /**
     * Creates a vector of half-precision (16-bit) floats from numbers. Each number is
     * rounded to 32 bits (as by `Math.fround`), then to the nearest half-precision value,
     * ties to even. Half precision holds about three significant digits and magnitudes up
     * to 65,504; smaller magnitudes lose precision or become zero. Every typed array is read
     * as numbers, a `Uint16Array` included; for raw bit patterns, use {@link Vector.ofFloat16Bits}.
     *
     * @param values - From 1 to 131,072 numbers.
     * @throws {TypeError} If `values` is not an array or a typed array of numbers.
     * @throws {AerospikeError} With code <code>ERR_PARAM</code> if `values` is empty or too
     * long, or holds a value that isn't finite as half precision: NaN, an infinity, or a
     * magnitude of 65,520 or more.
     *
     * @example
     * const vector = Aerospike.Vector.ofFloat16([0.5, -1.25, 3.0])
     * vector.toArray() // [0.5, -1.25, 3]
     */
    public static ofFloat16(values: Float32Array | Float64Array | ArrayLike<number>): Vector;
    /**
     * Creates a vector of half-precision floats from their raw IEEE 754 bit patterns, for
     * exact interchange of existing half-precision data. NaN and infinite bit patterns
     * fail with a parameter error. To create one from numbers, use {@link Vector.ofFloat16}.
     *
     * @param bits - From 1 to 131,072 bit patterns, each an integer from 0 to 65,535.
     * @throws {TypeError} If `bits` is not an array or a typed array of numbers.
     * @throws {AerospikeError} With code <code>ERR_PARAM</code> if `bits` is empty, too long, or holds a value that isn't an integer from 0 to 65,535, or the bit pattern of NaN or an infinity.
     */
    public static ofFloat16Bits(bits: Uint16Array | ArrayLike<number>): Vector;
    /**
     * Creates a vector of 32-bit signed integers.
     *
     * @param elements - From 1 to 65,536 integers.
     * @throws {TypeError} If `elements` is not an array or a typed array of numbers.
     * @throws {AerospikeError} With code <code>ERR_PARAM</code> if `elements` is empty, too long, or holds a value that isn't a 32-bit integer.
     */
    public static ofInt32(elements: Int32Array | ArrayLike<number>): Vector;
    /**
     * Creates a vector of 32-bit floats. Values are rounded to 32-bit precision.
     * NaN and infinite elements fail with a parameter error, including values too
     * large for 32 bits (beyond about ±3.4e38), which round to infinity.
     *
     * @param elements - From 1 to 65,536 numbers.
     * @throws {TypeError} If `elements` is not an array or a typed array of numbers.
     * @throws {AerospikeError} With code <code>ERR_PARAM</code> if `elements` is empty, too long, or holds NaN or an infinity after rounding to 32 bits.
     */
    public static ofFloat32(elements: Float32Array | ArrayLike<number>): Vector;
    /**
     * Creates a vector of 64-bit floats. NaN and infinite elements fail with a
     * parameter error.
     *
     * @param elements - From 1 to 32,768 numbers.
     * @throws {TypeError} If `elements` is not an array or a typed array of numbers.
     * @throws {AerospikeError} With code <code>ERR_PARAM</code> if `elements` is empty, too long, or holds NaN or an infinity.
     */
    public static ofFloat64(elements: Float64Array | ArrayLike<number>): Vector;
    /**
     * The element type.
     */
    public get elementType(): vectorElementType;
    /**
     * The number of elements.
     */
    public get dimensions(): number;
    /**
     * Returns the elements as numbers, for every element type. `FLOAT16` elements are
     * converted from half precision; every half-precision value is exact as a number.
     */
    public toArray(): number[];
    /**
     * Returns a copy of the elements: a `Uint16Array` of raw bit patterns for
     * `FLOAT16`, otherwise an `Int32Array`, `Float32Array` or `Float64Array`.
     * Use {@link Vector.toArray} for the elements as numbers.
     */
    public elements(): Uint16Array | Int32Array | Float32Array | Float64Array;
    /**
     * Returns a copy of the serialized vector, header included.
     */
    public toBytes(): Buffer;
}

/**
 * In the Aerospike database, each record (similar to a row in a relational database) stores
 * data using one or more bins (like columns in a relational database). The major difference
 * between bins and RDBMS columns is that you don't need to define a schema. Each record can
 * have multiple bins. Bins accept the data types listed {@link  https://docs.aerospike.com/apidocs/nodejs/#toc4__anchor|here}.
 *
 * For information about these data types and how bins support them, see {@link https://docs.aerospike.com/server/guide/data-types/scalar-data-types|this}.
 *
 * Although the bin for a given record or object must be typed, bins in different rows do not
 * have to be the same type. There are some internal performance optimizations for single-bin namespaces.
 *
 */
export class Bin {
    /**
     * Construct a new Aerospike Bin instance.
     */
    public constructor(name: string, value: AerospikeBinValue, mapOrder?: maps.order);
    /**
     * Bin name.
     */
    name: string;
    /**
     * Bin name.
     */
    value: AerospikeBinValue;
}

export class BatchResult<B extends AerospikeBins = AerospikeBins> {
    /**
     * Construct a new BatchResult instance.
     */
    public constructor(status: typeof statusNamespace[keyof typeof statusNamespace], record: AerospikeRecord<B>, inDoubt: boolean);
    /**
     * Result code for this returned record. If not {@link statusNamespace.AEROSPIKE_OK|AEROSPIKE_OK}, the record will be null.
     */
    status: typeof statusNamespace[keyof typeof statusNamespace];
    /**
     * Record result for the requested key. This record will only be populated when the result is
     * {@link statusNamespace.AEROSPIKE_OK|AEROSPIKE_OK} or {@link statusNamespace.AEROSPIKE_ERR_UDF|AEROSPIKE_ERR_UDF}.
     */
    record: AerospikeRecord<B>;
    /**
     * It is possible that a write command completed even though the client
     * returned this error. This may be the case when a client error occurs
     * (like timeout) after the command was sent to the server.
     */
    inDoubt: boolean;

}

/**
 * Aerospike Query commands perform value-based searches using
 * secondary indexes (SI). A Query object, created by calling {@link Client#query},
 * is used to execute queries on the specified namespace and set (optional).
 * Queries can return a set of records as a {@link RecordStream} or be
 * processed using Aeorspike User-Defined Functions (UDFs) before returning to
 * the client.
 *
 * For more information, please refer to the section on
 * <a href="http://www.aerospike.com/docs/guide/query.html" title="Aerospike Queries">&uArr;Queries</a>
 * in the Aerospike technical documentation.
 *
 * To scan _all_ records in a database namespace or set, it is more efficient
 * to use {@link Scan.operate}, which provide more fine-grained control over
 * execution priority, concurrency, etc.
 *
 * #### SI Filters
 *
 * With a SI, the following queries can be made:
 *
 * - [Equal query]{@link filter.equal} against string or
 *   numeric indexes
 * - [Range query]{@link filter.range} against numeric
 *   indexes
 * - [Point-In-Region query]{@link filter.geoWithinGeoJSONRegion}
 *   or [Region-Contain-Point query]{@link filter.geoContainsGeoJSONPoint} against geo indexes
 *
 * See {@link filter} for a list of all supported secondary
 * index filter.
 *
 * Before a secondary index filter can be applied, a SI needs to be
 * created on the bins which the index filter matches on. Using the Node.js
 * client, a SI can be created using {@link Client#createIndex}.
 *
 * Currently, only a single SI index filter is supported for
 * each query. To do more advanced filtering, a expressions can be
 * applied to the query using policy (see below). Alternatively, User-Defined Functions
 * (UDFs) can be used to further process the query results on the server.
 *
 * Previously, predicate filtering was used to perform secondary index queries.
 * SI filter predicates have been deprecated since server 5.2, and obsolete since
 * server 6.0.
 *
 * For more information about Predicate Filtering, please refer to the <a
 * href="https://www.aerospike.com/docs/guide/predicate.html">&uArr;Predicate
 * Filtering</a> documentation in the Aerospike Feature Guide.
 *
 * #### Selecting Bins
 *
 * Using {@link Query#select} it is possible to select a subset of bins which
 * should be returned by the query. If no bins are selected, then the whole
 * record will be returned. If the {@link Query#nobins} property is set to
 * <code>true</code> the only the record meta data (ttl, generation, etc.) will
 * be returned.
 *
 * #### Executing a Query
 *
 * A query is executed using {@link Query#foreach}. The method returns a {@link
 * RecordStream} which emits a <code>data</code> event for each record returned
 * by the query. The query can be aborted at any time by calling
 * {@link RecordStream#abort}.
 *
 * #### Applying User-Defined Functions
 *
 * User-defined functions (UDFs) can be used to filter, transform, and
 * aggregate query results. Stream UDFs can process a stream of data by
 * defining a sequence of operations to perform. Stream UDFs perform read-only
 * operations on a collection of records. Use {@link Query#setUdf} to set the
 * UDF parameters (module name, function name and optional list of arguments)
 * before executing the query using {@link Query#foreach}.
 *
 * The feature guides on
 * <a href="http://www.aerospike.com/docs/guide/udf.html">&uArr;User-Defined Functions</a> and
 * <a href="http://www.aerospike.com/docs/guide/stream_udf.html">&uArr;Stream UDFs</a>
 * contain more detailed information and examples.
 *
 * #### Query Aggregation using Stream UDFs
 *
 * Use Aerospike Stream UDFs to aggregate query results using {@link
 * Query#apply}. Aggregation queries work similar to a MapReduce system and
 * return a single result value instead of stream of records. Aggregation
 * results can be basic data types (string, number, byte array) or collection
 * types (list, map).
 *
 * Please refer to the technical documentation on
 * <a href="http://www.aerospike.com/docs/guide/aggregation.html">&uArr;Aggregation</a>
 * for more information.
 *
 * #### Executing Record UDFs using Background Queries
 *
 * Record UDFs perform operations on a single record such as updating records
 * based on a set of parameters. Using {@link Query#background} you can run a
 * Record UDF on the result set of a query. Queries using Records UDFs are run
 * in the background on the server and do not return the records to the client.
 *
 * For additional information please refer to the section on
 * <a href="http://www.aerospike.com/docs/guide/record_udf.html">&uArr;Record UDFs</a>
 * in the Aerospike technical documentation.
 *
 * #### Query pagination
 *
 * Query pagination allows for queries return records in pages rather than all at once.
 * To enable query pagination, the query property {@link paginate} must be true
 * and the previously stated query property {@link Query.maxRecords} must be set to a
 * nonzero positive integer in order to specify a maximum page size.
 *
 * When a page is complete, {@link RecordStream} event {@link  RecordStream#on 'error'} will
 * emit a {@link Query#queryState} object containing a serialized version of the query.
 * This serialized query, if be assigned back to {@link Query#queryState}, allows the query
 * to retrieve the next page of records in the query upon calling {@link Query#foreach}.
 * If {@link Query#queryState}  is undefined, pagination is not enabled or the query has completed.
 * If {@link RecordStream#on 'error'} emits an <code>undefined</code> object, either {@link paginate}
 * is not <code>true</code>, or the query has successfully returned all the specified records.
 *
 * For additional information and examples, please refer to the {@link paginate} section
 * below.
 *
 * @see {@link Client#query} to create new instances of this class.
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 * const namespace = 'test'
 * const set = 'demo'
 *
 * Aerospike.connect((error, client) => {
 *   if (error) throw error
 *   var index = {
 *     ns: namespace,
 *     set: set,
 *     bin: 'tags',
 *     index: 'tags_idx',
 *     type: Aerospike.indexType.LIST,
 *     datatype: Aerospike.indexDataType.STRING
 *   }
 *   client.createIndex(index, (error, job) => {
 *     if (error) throw error
 *     job.waitUntilDone((error) => {
 *       if (error) throw error
 *
 *       var query = client.query('test', 'demo')
 *       const queryPolicy = { filterExpression: exp.keyExist('uniqueExpKey') }
 *       query.select('id', 'tags')
 *       query.where(Aerospike.filter.contains('tags', 'green', Aerospike.indexType.LIST))
 *       var stream = query.foreach(queryPolicy)
 *       stream.on('error', (error) => {
 *         console.error(error)
 *         throw error
 *       })
 *       stream.on('data', (record) => {
 *         console.info(record)
 *       })
 *       stream.on('end', () => {
 *         client.close()
 *       })
 *     })
 *   })
 * })
 */
export class Query {
    /**
     * Aerospike Client Instance
     */
    public client: Client;
    /**
     * Namespace to query.
     */
    public ns: string;
    /**
     * Name of the set to query.
     */
    public set: string;
    /**
     * Filters to apply to the query.
     *
     * *Note:* Currently, a single index filter is supported. To do more
     * advanced filtering, you need to use a user-defined function (UDF) to
     * process the result set on the server.
     */
    public filters: filter.SindexFilterPredicate[];
    /**
     * List of bin names to be selected by the query. If a query specifies bins to
     * be selected, then only those bins will be returned. If no bins are
     * selected, then all bins will be returned (unless {@link Query#nobins} is
     * set to `true`).
     */
    public selected: string[];
    /**
     * If set to `true`, the query will return only meta data, and exclude bins.
     */
    public nobins: boolean;
    /**
     * User-defined function parameters to be applied to the query executed using
     * {@link Query#foreach}.
     */
    public udf: UDF;
    /**
     * Approximate number of records to return to client.
     *
     * When {@link paginate} is <code>true</code>,
     * then maxRecords will be the page size if there are enough records remaining in the query to fill the page size.
     *
     * When {@link paginate} is <code>false</code>, this number is divided by the number of nodes involved in the scan,
     * and actual number of records returned may be less than maxRecords if node record counts are small and unbalanced across nodes.
     */
    public maxRecords?: number;
    /**
     * Specifies read operations to be executed in a foreground query.
     * 
     * If {@link Query#operate} is called, it will set this property to the operations argument it received.
     *
     * Mutually exclusive with {@link Query#selected}: a query that sets both
     * fails with an {@link AerospikeError} whose code is `ERR_PARAM`.
     */
    public ops?: operations.Operation[];
    /**
     * If set to <code>true</code>, paginated queries are enabled. In order to receive paginated
     * results, the {@link maxRecords} property must assign a nonzero integer value.
     *
     * @example <caption>Asynchronous pagination over a set of thirty records with {@link Query#foreach}.</caption>
     *
     * const Aerospike = require('./lib/aerospike');
     * // Define host configuration
     * let config = {
     *   hosts: '34.213.88.142:3000',
     *   policies: {
     *     batchWrite : new Aerospike.BatchWritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * };
     *
     * var batchRecords = []
     * for(let i = 0; i < 30; i++){
     *   batchRecords.push({
     *     type: Aerospike.batchType;.BATCH_WRITE,
     *     key: new Aerospike.Key('test', 'demo', 'key' + i),
     *     ops:[Aerospike.operations.write('exampleBin', i)]
     *   })
     * }
     *
     * ;(async function() {
     *   try {
     *     client = await Aerospike.connect(config)
     *     await client.truncate('test', 'demo', 0)
     *     await client.batchWrite(batchRecords, {socketTimeout : 0, totalTimeout : 0})
     *
     *     const query = client.query('test', 'demo', { paginate: true, maxRecords: 10})
     *     do {
     *       const stream = query.foreach()
     *       stream.on('error', (error) => { throw error })
     *       stream.on('data', (record) => {
     *         console.log(record.bins)
     *       })
     *       await new Promise(resolve => {
     *         stream.on('end', (queryState) => {
     *           query.queryState = queryState
     *           resolve()
     *         })
     *       })
     *     } while (query.queryState !== undefined)
     *
     *   } catch (error) {
     *     console.error('An error occurred at some point.', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     *
     * @example <caption>Asynchronous pagination over a set of thirty records with {@link Query#results}</caption>
     *
     *
     * const Aerospike = require('./lib/aerospike');
     * // Define host configuration
     * let config = {
     *   hosts: '34.213.88.142:3000',
     *   policies: {
     *     batchWrite : new Aerospike.BatchWritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * };
     *
     * var batchRecords = []
     * for(let i = 0; i < 30; i++){
     *   batchRecords.push({
     *     type: Aerospike.batchType.BATCH_WRITE,
     *     key: new Aerospike.Key('test', 'demo', 'key' + i),
     *     ops:[Aerospike.operations.write('exampleBin', i)]
     *   })
     * }
     *
     *
     * ;(async function() {
     *   try {
     *     client = await Aerospike.connect(config)
     *     await client.truncate('test', 'demo', 0)
     *     await client.batchWrite(batchRecords, {socketTimeout : 0, totalTimeout : 0})
     *
     *     const query = client.query('test', 'demo', { paginate: true, maxRecords: 11})
     *
     *     let allResults = []
     *     let results = await query.results()
     *     allResults = [...allResults, ...results]
     *
     *
     *     results = await query.results()
     *     allResults = [...allResults, ...results]
     *
     *     results = await query.results()
     *     allResults = [...allResults, ...results]
     *
     *     console.log("Records returned in total: " + allResults.length)  // Should be 30 records
     *   } catch (error) {
     *     console.error('An error occurred at some point.', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     *
     */
    public paginate?: boolean;
    /**
     * Used when querying partitions to manage the query. For internal use only.
     */
    public partFilter?: PartFilter;
    /**
     * If set to <code>true</code>, the query will return records belonging to the partitions specified
     * in {@link Query#partFilter}.
     */
    public pfEnabled?: boolean;
    /**
     * The time-to-live (expiration) of the record in seconds.
     *
     * There are also special values that can be set in the record TTL  For details
     *
     * Note that the TTL value will be employed ONLY on background query writes.
     */
    public ttl: number;
    /**
     * If set to a valid serialized query, calling {@link Query.foreach} will allow the next page of records to be queried while preserving the progress
     * of the previous query. If set to <code>null</code>, calling {@link Query.foreach} will begin a new query.
     */
    public queryState?: number[];
    /**
     * Order keys of a Top-K query, in order of precedence: the first entry is the main
     * order key, the second breaks ties on the first.
     *
     * At most two entries are allowed. Each entry's <code>bin</code> must be a bin name of
     * at most 15 characters and, if the query selects bins, one of them.
     *
     * Set the order keys with {@link Query#orderBy} and {@link Query#thenOrderBy}. The order
     * keys are checked when the query runs, before anything is sent: an invalid entry fails
     * with a parameter error, like any other invalid query setting.
     */
    public readonly orderByKeys: OrderByKey[];
    /**
     * Number of records a Top-K query returns.
     *
     * Use {@link Query#topK} to set the limit.
     */
    public readonly topKLimit?: number;
    /**
     * Construct a Query instance.
     *
     * @param client - A client instance.
     * @param ns - The namescape.
     * @param set - The name of a set.
     * @param options - Query options.
     *      *
     */
    constructor(client: Client, ns: string, set: string, options?: QueryOptions | null);
    /**
     *
     * Checks compiliation status of a paginated query.
     *
     * If <code>false</code> is returned, there are no more records left in the query, and the query is complete.
     * If <code>true</code> is returned, calling {@link Query#foreach} will continue from the state specified by {@link Query#queryState}.
     *
     * @returns `true` if another page remains.
     */
    public hasNextPage(): boolean;
    /**
     * Sets {@link Query#queryState} to the value specified by the <code>state</code> argument.
     *
     * setter function for the {@link Query#queryState} member variable.
     *
     * @param state - serialized query emitted from the {@link RecordStream#on 'error'} event.
     */
    public nextPage(state: number[]): void;
    /**
     * Specify the begin and count of the partitions
     * to be queried by the Query foreach op.
     *
     * If a Query specifies partitions begin and count,
     * then only those partitons will be queried and returned.
     * If no partitions are specified,
     * then all partitions will be queried and returned.
     *
     * @param begin - Start partition number to query.
     * @param count - Number of partitions from the start to query.
     * @param digest - Start from this digest if it is specified.
     */
    public partitions(begin: number, count: number, digest?: Buffer | null): void;
    /**
     * Sets the first order key of a Top-K query.
     *
     * A Top-K query returns only the {@link Query#topK|k} best records, ranked by up to two
     * order keys. Calling <code>orderBy</code> again replaces both order keys and keeps k.
     *
     * Requires server 8.2.1 or later on every node in the cluster. If any node is older, the
     * query fails with a parameter error before anything is sent.
     *
     * Top-K works when the query runs with {@link Query#foreach} or {@link Query#results}.
     * It fails with a parameter error when the query runs with {@link Query#apply},
     * {@link Query#background} or {@link Query#operate}; when {@link Query#paginate},
     * {@link Query#maxRecords} or {@link Query#nobins} is set; or when the query selects
     * bins and the order key isn't one of them.
     *
     * Records arrive only after the query has checked every matching record, not as they're
     * found. For queries over many records, raise the query policy's <code>socketTimeout</code>,
     * or set it to 0, and let <code>totalTimeout</code> bound the query. A Top-K query that
     * passes its <code>socketTimeout</code> or <code>totalTimeout</code> fails with
     * {@link statusNamespace.ERR_TIMEOUT|ERR_TIMEOUT} (9) and is not retried, whatever
     * <code>maxRetries</code> is, since a retry would only run the scan again. A query that
     * isn't a Top-K query still retries a socket timeout within <code>maxRetries</code>, until
     * <code>totalTimeout</code> passes.
     *
     * Records whose order key is missing, or holds a value of a different type than declared,
     * rank last and still count toward k. Records that tie on every order key rank by digest,
     * lowest first. For a DOUBLE key, NaN ranks above every other value, and -0.0 equals 0.0.
     *
     * If a projection operation fails on a record, such as a list operation on a bin that isn't
     * a list, the record is left out of the results, as in a query without Top-K, and doesn't
     * count toward k. A query with more than 32,768 operations is rejected with
     * {@link statusNamespace.ERR_REQUEST_INVALID|ERR_REQUEST_INVALID} (4).
     *
     * The server can also end a Top-K query, and the client doesn't retry either error; run the
     * query again yourself, for example later and with backoff:
     * - A query that runs longer than the server's <code>query-max-run-time-ms</code> setting
     *   fails with {@link statusNamespace.ERR_QUERY_TIMEOUT|ERR_QUERY_TIMEOUT} (212), and returns
     *   no partial result.
     * - A node already running its limit of Top-K queries refuses a new one with
     *   {@link statusNamespace.ERR_FAIL_FORBIDDEN|ERR_FAIL_FORBIDDEN} (22). Set the policy's
     *   {@link BasePolicy#errorDetailVerbosity|errorDetailVerbosity} to
     *   {@link errorDetailVerbosityNamespace.MESSAGE|MESSAGE} to get the server's reason in the
     *   error message.
     *
     * @param bin - Name of the bin to order by, as it appears in the returned record. At most
     * 15 characters.
     * @param type - Type of the bin's value.
     * @param direction - Sort direction.
     * @param flags - Comparison flags; a combination of {@link orderByFlags}. Defaults to
     * {@link orderByFlags.DEFAULT}. {@link orderByFlags.CASE_INSENSITIVE} is only valid when
     * <code>type</code> is {@link binDataType.STRING}; any other combination fails with a
     * parameter error when the query runs.
     *
     * Invalid settings, such as a bin name longer than 15 characters or containing NUL, or an
     * unknown type, direction or flags, fail with a parameter error when the query runs.
     *
     * @example <caption>Return the 10 records with the highest score</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * Aerospike.connect().then(async client => {
     *   const query = client.query('test', 'demo')
     *   query.orderBy('score', Aerospike.binDataType.INTEGER, Aerospike.order.DESC)
     *   query.topK(10)
     *   const records = await query.results()
     *   records.forEach(record => console.info(record.bins.score))
     *   client.close()
     * })
     */
    public orderBy(bin: string, type: binDataType, direction: order, flags?: orderByFlags): void;
    /**
     * Adds an order key to a Top-K query, after the first key already set.
     *
     * The second order key ranks records that tie on the first. Call {@link Query#orderBy}
     * first: if <code>thenOrderBy</code> comes first, the query fails with a parameter error
     * when it runs, even if {@link Query#orderBy} is called later. {@link Query#orderBy}
     * again removes this key. A query can have at most two order keys;
     * a third fails with a parameter error when the query runs. As with
     * {@link Query#orderBy}, if the query selects bins, the order key must be one of them.
     *
     * @param bin - Name of the bin to order by, as it appears in the returned record. At
     * most 15 characters.
     * @param type - Type of the bin's value.
     * @param direction - Sort direction.
     * @param flags - Comparison flags; a combination of {@link orderByFlags}. Defaults to
     * {@link orderByFlags.DEFAULT}. {@link orderByFlags.CASE_INSENSITIVE} is only valid when
     * <code>type</code> is {@link binDataType.STRING}; any other combination fails with a
     * parameter error when the query runs.
     */
    public thenOrderBy(bin: string, type: binDataType, direction: order, flags?: orderByFlags): void;
    /**
     * Sets the number of records a Top-K query returns.
     *
     * k must be from 1 to 1,000, and requires an order key set with {@link Query#orderBy}.
     * An out-of-range k fails with a parameter error when the query runs. Calling
     * <code>topK</code> again replaces k.
     *
     * While it merges the nodes' results, the client keeps about k records in memory, each
     * with the bins the query returns. For records with large bins, such as vectors, rank with
     * only the order bins selected, then read the winners with {@link Client#batchRead}.
     * <code>batchRead</code> doesn't sort: it returns records in the order of the keys
     * passed, so pass the keys in the order the Top-K query returned them.
     *
     * Each node replies only after scanning all its matching records, and the results arrive
     * only after every node has replied. Give the query a generous <code>socketTimeout</code>:
     * a node that times out is retried and scans again from the start. Bound the whole query
     * with <code>totalTimeout</code>; {@link RecordStream#abort} ends the stream for the
     * application but doesn't stop the nodes' work.
     *
     * @param k - Number of records to return, from 1 to 1,000.
     *
     * @example <caption>Rank on the order bin only, then read the winners' records</caption>
     *
     * const query = client.query('test', 'products')
     * query.select('score')
     * query.orderBy('score', Aerospike.binDataType.INTEGER, Aerospike.order.DESC)
     * query.topK(100)
     * const top = await query.results({ socketTimeout: 0, totalTimeout: 30000 })
     * const records = await client.batchRead(top.map(r => ({ key: r.key, readAllBins: true })))
     */
    public topK(k: number): void;
    /**
     * Specify the names of bins to be selected by the query.
     *
     * If a query specifies bins to be selected, then only those bins
     * will be returned. If no bins are selected, then all bins will be returned.
     * (Unless {@link Query.nobins} is set to <code>true</code>.)
     *
     * @param bins - List of bin names or multiple bin names to return.
     * @return {void}
     */
    public select(bins: string[]): void;
    /**
     *
     * @param bins - A spread of bin names to return.
     * @return {void}
     */
    public select(...bins: string[]): void;
    /**
     * Applies an index to the query.
     *
     * Use a SI to limit the results returned by the query.
     * This method takes SI created using the {@link
     * filter | filter module} as argument.
     *
     * @param predicate - The index filter to
     * apply to the function.
     *
     * @example <caption>Applying a SI filter to find all records
     * where the 'tags' list bin contains the value 'blue':</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * Aerospike.connect().then(client => {
     *   let query = client.query('test', 'demo')
     *
     *   let tagsFilter = Aerospike.filter.contains('tags', 'blue', Aerospike.indexType.LIST)
     *   query.where(tagsFilter)
     *
     *   let stream = query.foreach()
     *   stream.on('data', record => { console.info(record.bins.tags) })
     *   stream.on('error', error => { throw error })
     *   stream.on('end', () => client.close())
     * })
     *
     * @see {@link filter} to create SI filters.
     */
    public where(predicate: filter.SindexFilterPredicate): void;
    /**
     * Applies an expression index to the query.
     *
     * Use a SI to limit the results returned by the query.
     * This method takes SI created using the {@link
     * filter | filter module} as argument.
     *
     * @param predicate - The index filter to
     * apply to the function.
     * @param expression - aerospike expression
     * 
     * @example <caption>Applying a SI filter to find all records
     * where the 'tags' list bin contains the value 'blue':</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * Aerospike.connect().then(client => {
     *   let query = client.query('test', 'demo')
     *
     *   let tagsFilter = Aerospike.filter.contains('tags', 'blue', Aerospike.indexType.LIST)
     *   query.whereWithExp(tagsFilter, Aerospike.exp.binList('tags'))
     *
     *   let stream = query.foreach()
     *   stream.on('data', record => { console.info(record.bins.tags) })
     *   stream.on('error', error => { throw error })
     *   stream.on('end', () => client.close())
     * })
     *
     * @see {@link filter} to create SI filters.
     */
    public whereWithExp(predicate: filter.SindexFilterPredicate, expression: AerospikeExp | string): void;
    /**
     * Applies a SI to the query using the index name.
     *
     * Use a SI to limit the results returned by the query.
     * This method takes SI created using the {@link
     * filter | filter module} as argument.
     *
     * @param predicate - The index filter to
     * apply to the function.
     * @param indexName - Name of the Secondary Index
     * 
     * @example <caption>Applying a SI filter to find all records
     * where the 'tags' list bin contains the value 'blue':</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * Aerospike.connect().then(client => {
     *   let query = client.query('test', 'demo')
     *
     *   let tagsFilter = Aerospike.filter.contains('tags', 'blue', Aerospike.indexType.LIST)
     *   query.whereWithIndexName(tagsFilter, 'SI_for_tags')
     *
     *   let stream = query.foreach()
     *   stream.on('data', record => { console.info(record.bins.tags) })
     *   stream.on('error', error => { throw error })
     *   stream.on('end', () => client.close())
     * })
     *
     * @see {@link filter} to create SI filters.
     */
    public whereWithIndexName(predicate: filter.SindexFilterPredicate, indexName: string): void;
    private setSindexFilter(sindexFilter: filter.SindexFilterPredicate): void;
    /**
     *
     * Set user-defined function parameters to be applied to the query.
     *
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param udfArgs - Arguments for the function.
     */
    public setUdf(udfModule: string, udfFunction: string, udfArgs?: AerospikeBinValue[] | null): void;
    /**
     * Asynchronously executes the query and returns each result item
     * through the stream.
     *
     * *Applying a Stream UDF to the query results*
     *
     * A stream UDF can be applied to the query to filter, transform and aggregate
     * the query results. The UDF parameters need to be set on the query object
     * using {@link Query#setUdf} before the query is executed.
     *
     * If a UDF is applied to the query, the resulting stream will return
     * the results of the UDF stream function. Record meta data and the record keys
     * will not be returned.
     *
     * For aggregation queries that return a single result value instead of a
     * stream of values, you should use the {@link Query#apply} method instead.
     *
     * @param policy - The Query Policy to use for this command.
     * @param dataCb - The function to call when the
     * command completes with the results of the command; if no callback
     * function is provided, the method returns a <code>Promise<code> instead.
     * @param errorCb - Callback function called when there is an error.
     * @param endCb -  Callback function called when an operation has completed.
     *
     * @returns {@link RecordStream}
     */
    public foreach<B extends AerospikeBins = AerospikeBins>(policy?: policy.QueryPolicy | null, dataCb?: (data: AerospikeRecord<B>) => void, errorCb?: (error: Error) => void, endCb?: () => void): RecordStream;
    /**
     * Executes the query and collects the results into an array. On paginated queries,
     * preparing the next page is also handled automatically.
     *
     *
     * This method returns a Promise that contains the query results
     * as an array of records, when fulfilled. It should only be used if the query
     * is expected to return only few records; otherwise it is recommended to use
     * {@link Query.foreach}, which returns the results as a {@link RecordStream}
     * instead.
     *
     * If pagination is enabled, the data emitted from the {@link RecordStream#on 'error'}
     * event will automatically be assigned to {@link Query.queryState}, allowing the next page
     * of records to be queried if {@link Query.foreach} or {@link Query.results} is called.
     *
     *
     * @param policy - The Query Policy to use for this command.
     *
     * @returns A promise that resolves with an Aerospike Record.
     */
    public results<B extends AerospikeBins = AerospikeBins>(policy?: policy.QueryPolicy | null): Promise<AerospikeRecord<B>[]>;
    /**
     * Applies a user-defined function (UDF) to aggregate the query results.
     *
     * The aggregation function is called on both server and client (final reduce). Therefore, the Lua script files must also reside on both server and client.
     *
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param udfArgs - Arguments for the function.
     * @param policy - The Query Policy to use for this command.
     *
     * @returns A promise that resolves with an Aerospike bin value.
     *
     */
    public apply(udfModule: string, udfFunction: string, udfArgs?: AerospikeBinValue[] | null, policy?: policy.QueryPolicy | null): Promise<AerospikeBinValue>;
    /**
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param callback - The function to call when the command completes.
     *
     */
    public apply(udfModule: string, udfFunction: string, callback: TypedCallback<AerospikeBinValue>): void;
    /**
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param udfArgs - Arguments for the function.
     * @param callback - The function to call when the command completes.
     *
     */
    public apply(udfModule: string, udfFunction: string, udfArgs?: AerospikeBinValue[] | null, callback?: TypedCallback<AerospikeBinValue>): void;
    /**
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param udfArgs - Arguments for the function.
     * @param policy - The Query Policy to use for this command.
     * @param callback - The function to call when the command completes.
     *
     */
    public apply(udfModule: string, udfFunction: string, udfArgs?: AerospikeBinValue[], policy?: policy.QueryPolicy | null, callback?: TypedCallback<AerospikeBinValue>): void;
    /**
     * Applies a user-defined function (UDF) on records that match the query filter.
     * Records are not returned to the client.
     *
     * When a background query is initiated, the client will not wait
     * for results from the database. Instead a {@link Job} instance will be
     * returned, which can be used to query the query status on the database.
     *
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param udfArgs - Arguments for the function.
     * @param policy - The Write Policy to use for this command.
     * @param queryID - Job ID to use for the query; will be assigned
     * randomly if zero or undefined.
     *
     * @returns Promise that resolves to a {@link Job} instance.
     */
    public background(udfModule: string, udfFunction: string, udfArgs?: AerospikeBinValue[] | null, policy?: policy.WritePolicy | null, queryID?: number | null): Promise<Job>;
    /**
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param callback - The function to call when the command completes.
     *
     */
    public background(udfModule: string, udfFunction: string, callback: TypedCallback<Job>): void;
    /**
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param udfArgs - Arguments for the function.
     * @param callback - The function to call when the command completes.
     *
     */
    public background(udfModule: string, udfFunction: string, udfArgs?: AerospikeBinValue[] | null, callback?: TypedCallback<Job>): void;
    /**
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param udfArgs - Arguments for the function.
     * @param policy - The Write Policy to use for this command.
     * @param callback - The function to call when the command completes.
     *
     */
    public background(udfModule: string, udfFunction: string, udfArgs?: AerospikeBinValue[] | null, policy?: policy.WritePolicy | null, callback?: TypedCallback<Job>): void;
    /**
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param udfArgs - Arguments for the function.
     * @param policy - The Write Policy to use for this command.
     * @param queryID - Job ID to use for the query; will be assigned
     * randomly if zero or undefined.
     * @param callback - The function to call when the command completes.
     *
     */
    public background(udfModule: string, udfFunction: string, udfArgs?: AerospikeBinValue[] | null, policy?: policy.WritePolicy | null, queryID?: number | null, callback?: TypedCallback<Job> | null): void;
    /**
     * Applies write operations to all matching records.
     *
     * Performs a background query and applies one or more write
     * operations to all records that match the query filter(s). Neither the
     * records nor the results of the operations are returned to the client.
     * Instead a {@link Job} instance will be returned, which can be used to query
     * the query status.
     *
     * If a read operation is passed, an error will be raised.
     *
     * This method requires server >= 3.7.0.
     *
     * @param operations - List of write
     * operations to perform on the matching records.
     * @param policy - The Write Policy to use for this command.
     * @param queryID - Job ID to use for the query; will be assigned
     * randomly if zero or undefined.
     *
     * @returns Promise that resolves to a Job instance.
     *
     * @since v3.14.0
     *
     * @example <caption>Increment count bin on all matching records using a background query</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * Aerospike.connect().then(async (client) => {
     *   const query = client.query('namespace', 'set')
     *   query.where(Aerospike.filter.range('age', 18, 42))
     *   const ops = [Aerospike.operations.incr('count', 1)]
     *   const job = await query.operate(ops)
     *   await job.waitUntilDone()
     *   client.close()
     * })
     */
    public operate(operations: operations.Operation[], policy?: policy.WritePolicy | null, queryID?: number| null): Promise<Job>;
    /**
     * @param operations - List of write
     * operations to perform on the matching records.
     * @param callback - The function to call when the command completes.
     *
     * @returns Promise that resolves to a Job instance.
     */
    public operate(operations: operations.Operation[], callback?: TypedCallback<Job>): void;
    /**
     * @param operations - List of write
     * operations to perform on the matching records.
     * @param policy - The Write Policy to use for this command.
     * @param callback - The function to call when the command completes.
     *
     * @returns Promise that resolves to a Job instance.
     */
    public operate(operations: operations.Operation[], policy: policy.WritePolicy | null, callback?: TypedCallback<Job>): void;
    /**
     * @param operations - List of write
     * operations to perform on the matching records.
     * @param policy - The Write Policy to use for this command.
     * @param queryID - Job ID to use for the query; will be assigned
     * randomly if zero or undefined.
     * @param callback - The function to call when the command completes.
     *
     * @returns Promise that resolves to a Job instance.
     */
    public operate(operations: operations.Operation[], policy: policy.WritePolicy | null, queryID: number| null, callback?: TypedCallback<Job>): void;
}

export namespace cdt {

    /**
     * Codes used to distinguish CDT item types.
     */
//    export enum CdtItemTypes {
//        LIST_INDEX = 0x10,
//        LIST_RANK,
//        LIST_VALUE = 0x13,
//        MAP_INDEX = 0x20,
//        MAP_RANK,
//        MAP_KEY,
//        MAP_VALUE
//    }
    /**
     * List of {link cdt.Context} instances.
     */
    export type CdtItems = CdtContext[];

//    export class CdtItems extends Array {
//        public push(v: [number, CdtContext]);
//    }

    /**
     * Nested CDT context type.
     *
     * Nested list/map values are limited to 64 levels of nesting. The C client
     * (7.6.1, AER-6957 / CVE-2026-63662) rejects deeper msgpack on deserialize;
     * this matches the server stored-value bound.
     *
     * @see {@link lists~ListOperation#withContext|ListOperation#withContext} Adding context to list operations
     * @see {@link maps~MapOperation#withContext|Map#Operation#withContext} Adding context to map operations
     *
     * @since v3.12.0
     */
    class CdtContext {
        constructor();
        /**
         * List of {link cdt.Context} instances.
         */
        public items: CdtItems;
        private add(type: /* CdtItemTypes */ number, value: CdtContext): CdtContext;
        /**
        * Lookup list by index offset.
        *
        * @remarks If the index is negative, the resolved index starts backwards
        * from end of list. If an index is out of bounds, a parameter error will be
        * returned. Examples:
        *
        * - 0: First item.
        * - 4: Fifth item.
        * - -1: Last item.
        * - -3: Third to last item.
        *
        * @param {number} index - List index
        * @return {CdtContext} Updated CDT context, so calls can be chained.
        */
        public addListIndex(index: number): CdtContext;
        /**
         * Lookup list by base list's index offset.
         *
         * @remarks If the list at index offset is not found,
         * create it with the given sort order at that index offset.
         * If pad is true and the index offset is greater than the
         * bounds of the base list, nil entries will be inserted before the newly
         * created list.
         *
         * @param {number} index - List index
         * @param {number} order - Sort order used if a list is created
         * @param {boolean} pad - Pads list entries between index and the
         * final list entry with zeros.
         * @return {CdtContext} Updated CDT context, so calls can be chained.
         */
        public addListIndexCreate(index: number, order?: lists.order, pad?: boolean): CdtContext;
        /**
         * Lookup list by rank.
         *
         * @remarks Examples:
         *
         * - 0 = smallest value
         * - N = Nth smallest value
         * - -1 = largest value
         *
         * @param {number} rank - List rank
         * @return {CdtContext} Updated CDT context, so calls can be chained.
         */
        public addListRank(rank: number): CdtContext;
        /**
         * Lookup list by value.
         *
         * @param {any} value - List value
         * @return {CdtContext} Updated CDT context, so calls can be chained.
         */
        public addListValue(value: AerospikeBinValue): CdtContext;
        /**
         * Lookup map by index offset.
         *
         * @remarks If the index is negative, the resolved index starts backwards
         * from end of list. If an index is out of bounds, a parameter error will be
         * returned. Examples:
         *
         * - 0: First item.
         * - 4: Fifth item.
         * - -1: Last item.
         * - -3: Third to last item.
         *
         * @param {number} index - Map index
         * @return {CdtContext} Updated CDT context, so calls can be chained.
         */
        public addMapIndex(index: number): CdtContext;
        /**
         * Lookup map by rank.
         *
         * @remarks Examples:
         *
         * - 0 = smallest value
         * - N = Nth smallest value
         * - -1 = largest value
         *
         * @param {number} rank - Map rank
         * @return {CdtContext} Updated CDT context, so calls can be chained.
         */
        public addMapRank(rank: number): CdtContext;
        /**
         * Lookup map by key.
         *
         * @param {any} key - Map key
         * @return {CdtContext} Updated CDT context, so calls can be chained.
         */
        public addMapKey(key: string): CdtContext;
         /**
         * Lookup map by base map's key. If the map at key is not found,
         * create it with the given sort order at that key.
         *
         * @param {any} key - Map key
         * @param {number} order - Sort order used if a map is created
         * @return {CdtContext} Updated CDT context, so calls can be chained.
         */
        public addMapKeyCreate(key: string, order?: maps.order): CdtContext;
        /**
        * At the current context, causes a query to return a list of all the children
        * of the current item. For a map, this will recurse into the map elements.
        * For a list, this will include all the children in the list.
        *
        * @return {CdtContext} Updated CDT context, so calls can be chained.
        */
        public addAllChildren(): CdtContext;
        /**
         * All children of the current level will be selected, and then the filter expression
         * is applied to each item in turn.  Items that cause the expression to evaluate to true will be added to the
         * list of items returned in a query for this level.  Items that cause the expression to evaluate to false
         * will be filtered out
         *
         * @param {AerospikExp} filterExpression - Aerospike expression. Must resolve to a boolean expression.
         * @return {CdtContext} Updated CDT context, so calls can be chained.
         */
        public addAllChildrenWithFilter(filterExpression: AerospikeExp | string): CdtContext;
        /**
         * Lookup map by value.
         *
         * @param {any} value - Map value
         * @return {CdtContext} Updated CDT context, so calls can be chained.
         */
        public addMapValue(value: AerospikeBinValue): CdtContext;
        /**
         * Look up one or more keys in a map expression.
         *
         * @param {AerospikeMapKey} keys List of keys to query in the map context.
         * @return {CdtContext} Updated CDT context, so calls can be chained.
         */
        public addMapKeysIn(keys: AerospikeMapKey[]): CdtContext;
        /**
         * Add a boolean expression filter AND-combined with the current context.
         *
         * @remarks
         * Restrictions:
         * - Only one and-filter is allowed per context level. Multiple and-filters
         *   cannot be chained. To combine multiple conditions, use
         *   {@link exp.and} with a single call to `addAndFilter()`.
         * - The preceding context entry must not be an expression type;
         *   i.e., `addAndFilter()` cannot follow {@link addAllChildren} or
         *   {@link addAllChildrenWithFilter}.
         * - The and-filter cannot be the first entry in the context chain.
         *
         * Evaluation runs after prior context steps (e.g. {@link addMapKeysIn}).
         *
         * @param {AerospikeExp} filterExpression {@link AerospikeExp} that must resolve to a boolean.
         * @return {CdtContext} Updated CDT context, so calls can be chained.
         */
        public addAndFilter(filterExpression: AerospikeExp): CdtContext;
        /**
         * Retrieve expression type list/map from ctx or from type.
         *
         * @param ctx - ctx value object.
         * @param type -{@link exp.type} default expression type.
         * @return {@link exp.type} expression type.
         */
        static getContextType(ctx: CdtContext, type: /* CdtItemTypes */ number): exp.type | /* CdtItemTypes */ number;
    }
    export {CdtContext as Context}

}

export class AdminPolicy extends policy.AdminPolicy {}
export class ApplyPolicy extends policy.ApplyPolicy {}
export class BasePolicy extends policy.BasePolicy {}
export class BatchPolicy extends policy.BatchPolicy {}
export class BatchApplyPolicy extends policy.BatchApplyPolicy {}
export class BatchReadPolicy extends policy.BatchReadPolicy {}
export class BatchRemovePolicy extends policy.BatchRemovePolicy {}
export class BatchWritePolicy extends policy.BatchWritePolicy {}
export class CommandQueuePolicy extends policy.CommandQueuePolicy {}
export class HLLPolicy extends policy.HLLPolicy {}
export class InfoPolicy extends policy.InfoPolicy {}
export class ListPolicy extends policy.ListPolicy {}
export class MapPolicy extends policy.MapPolicy {}
export class MetricsPolicy extends policy.MetricsPolicy {}
export class OperatePolicy extends policy.OperatePolicy {}
export class QueryPolicy extends policy.QueryPolicy {}
export class ReadPolicy extends policy.ReadPolicy {}
export class RemovePolicy extends policy.RemovePolicy {}
export class ScanPolicy extends policy.ScanPolicy {}
export class WritePolicy extends policy.WritePolicy {}


/**
 * The policy module defines policies and policy values that
 * define the behavior of database commands. Most {@link Client} methods,
 * including scans and queries, accept a policy object, that affects how the
 * database command is executed, by specifying timeouts, transactional
 * behavior, etc. Global defaults for specific types of database commands can
 * also be set through the client config, when a new {@link Client} instance is
 * created.
 *
 * Different policies apply to different types of database commands:
 *
 * * {@link ApplyPolicy} - Applies to {@link Client.apply}.
 * * {@link OperatePolicy} - Applies to {@link Client.operate} as well as {@link Client.append}, {@link Client.prepend} and {@link Client.add}.
 * * {@link QueryPolicy} - Applies to {@link Query.apply}, {@link Query.background} and {@link Query.foreach}.
 * * {@link ReadPolicy} - Applies to {@link Client.exists}, {@link Client.get} and {@link Client.select}.
 * * {@link RemovePolicy} - Applies to {@link Client.remove}.
 * * {@link ScanPolicy} - Applies to {@link Scan.background} and {@link Scan.foreach}.
 * * {@link WritePolicy} - Applies to {@link Client.put}.
 * * {@link BatchPolicy} - Applies to {@link Client.batchRead} as well as the
 *   deprecated {@link Client.batchExists}, {@link Client.batchGet}, and {@link
 *   Client.batchSelect} commands. Also used when providing batchParentWrite policy to a client configuration.
 * * {@link BatchApplyPolicy} - Applies to {@link Client.batchApply}.
 * * {@link BatchReadPolicy} - Applies to {@link Client.batchRead}.
 * * {@link BatchRemovePolicy} - Applies to {@link Client.batchRemove}.
 * * {@link BatchWritePolicy} - Applies to {@link Client.batchWrite}.
 * * {@link CommandQueuePolicy} - Applies to global command queue {@link setupGlobalCommandQueue
 * Aerospike.setupGlobalCommandQueue}
 * * {@link HLLPolicy} - Applies to {@link hll|HLL} operations
 * * {@link InfoPolicy} - Applies to {@link Client.info}, {@link
 *   Client.infoAny}, {@link Client.infoAll} as well as {@link
 *   Client.createIndex}, {@link Client.indexRemove}, {@link Client.truncate},
 *   {@link Client.udfRegister} and {@link Client.udfRemove}.
 * * {@link ListPolicy} - Applies to List operations defined in {@link lists}.
 * * {@link MapPolicy} - Applies to Map operations defined in {@link maps}.
 * * {@link AdminPolicy} - Applies to {@link Client.changePassword}, {@link Client.changePassword},
 *   {@link Client.createUser}, {@link Client.createRole}, {@link Client.dropRole}, {@link Client.dropUser},
 *   {@link Client.grantPrivileges}, {@link Client.grantRoles}, {@link Client.queryRole},
 *   {@link Client.queryRoles}, {@link Client.queryUser}, {@link Client.queryUsers},
 *   {@link Client.revokePrivileges}, {@link Client.revokeRoles}, {@link Client.setQuotas},
 *   and {@link Client.setWhitelist}, .
 *
 * Base policy {@link BasePolicy} class which defines common policy
 * values that apply to all database commands
 * (except `InfoPolicy`, `AdminPolicy`, `MapPolicy` and `ListPolicy`).
 *
 * This module also defines global values for the following policy settings:
 *
 * * {@link policy.commitLevel|commitLevel} - Specifies the
 * number of replicas required to be successfully committed before returning
 * success in a write operation to provide the desired consistency guarantee.
 * * {@link policy.exists|exists} - Specifies the behavior for
 * writing the record depending whether or not it exists.
 * * {@link policy.gen|gen} - Specifies the behavior of record
 * modifications with regard to the generation value.
 * * {@link policy.key|key} - Specifies the behavior for
 * whether keys or digests should be sent to the cluster.
 * * {@link policy.readModeAP|readModeAP} - How duplicates
 * should be consulted in a read operation.
 * * {@link policy.readModeSC|readModeSC} - Determines SC read
 * consistency options.
 * * {@link policy.replica|replica} - Specifies which
 * partition replica to read from.
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 *
 * const config = {
 *   hosts: '192.168.33.10:3000'
 * }
 *
 * const key = new Aerospike.Key('test', 'demo', 'k1')
 *
 * Aerospike.connect(config)
 *   .then(client => {
 *     let record = {i: 1234}
 *
 *     // Override policy for put command
 *     let policy = new Aerospike.policy.WritePolicy({
 *       exists: Aerospike.policy.exists.CREATE,
 *       key: Aerospike.policy.key.SEND,
 *       socketTimeout: 0,
 *       totalTimeout: 0
 *     })
 *
 *     return client.put(key, record, {}, policy)
 *       .then(() => client.close())
 *       .catch(error => {
 *         client.close()
 *         if (error.code === Aerospike.status.ERR_RECORD_EXISTS) {
 *           console.info('record already exists')
 *         } else {
 *           return Promise.reject(error)
 *         }
 *       })
 *   })
 *   .catch(error => console.error('Error:', error))
 */
export namespace policy {

    /**
     * A policy affecting the behavior of adminstration commands.
     *
     * Please note that `AdminPolicy` does not derive from {@link BasePolicy}.
     *
     * @since v3.0.0
     */
    export class AdminPolicy extends BasePolicy {
        /**
         * Maximum time in milliseconds to wait for the command to complete.
         *
         * @type number
         */
        public timeout?: number;
        /**
         * Initializes a new AdminPolicy from the provided policy values.
         *
         * @param props - AdminPolicy values
         */
        constructor(props?: AdminPolicyOptions);
    }

    /**
     * Initializes a new ApplyPolicy from the provided policy values.
     *
     */
    export class ApplyPolicy extends BasePolicy {
        /**
         * Specifies the number of replicas required to be committed successfully
         * when writing before returning command succeeded.
         *
         * @see {@link policy.commitLevel} for supported policy values.
         */
        public commitLevel?: policy.commitLevel;
        /**
         * Specifies whether a {@link
         * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
         * should be written in place of a record that gets deleted as a result of
         * this command.
         *
         * @default <code>false</code> (do not tombstone deleted records)
         */
        public durableDelete?: boolean;
        /**
         * Specifies the behavior for the key.
         *
         * @see {@link policy.key} for supported policy values.
         */
        public key?: policy.key;
        /**
         * The time-to-live (expiration) of the record in seconds.
         *
         */
        public ttl?: number;
        /**
         * Execute the write command only if the record is not already locked by this transaction.
         * If this field is true and the record is already locked by this transaction, the command will return {@link statusNamespace.MRT_ALREADY_LOCKED|MRT_ALREADY_LOCKED}.
         *
         * This field is useful for safely retrying non-idempotent writes as an alternative to simply aborting the transaction.
         * 
         * Default: false.
         */
        public onLockingOnly?: boolean;
        /**
         * Algorithm used to determine target node.
         * 
         * @default {@link policy.replica.MASTER}
         * @see {@link policy.replica} for supported policy values.
         */
        public replica?: policy.replica;
        /**
         * Initializes a new ApplyPolicy from the provided policy values.
         *
         * @param props - ApplyPolicy values
         */
        constructor(props?: ApplyPolicyOptions);
    }

    /**
     * Base class for all client policies. The base policy defines general policy
     * values that are supported by all client policies, including timeout and
     * retry handling.
     * Applies to {@link ApplyPolicy}, {@link BatchPolicy}, {@link OperatePolicy},
     * {@link QueryPolicy}, {@link ReadPolicy}, {@link RemovePolicy}, {@link ScanPolicy} and {@link WritePolicy}.
     *
     * @since v3.0.0
     */
    export class BasePolicy {
        /**
         * Use zlib compression on write or batch read commands when the command
         * buffer size is greater than 128 bytes. In addition, tell the server to
         * compress it's response on read commands. The server response compression
         * threshold is also 128 bytes.
         *
         * This option will increase cpu and memory usage (for extra compressed
         * buffers), but decrease the size of data sent over the network.
         *
         * Requires Enterprise Server version >= 4.8.
         *
         * @default: false
         * @since v3.14.0
         */
        public compress?: boolean;
        /**
         * Request server error detail fields in responses.
         *
         * * 0 - disabled (no error details returned). Default.
         * * 1 - return subcode only.
         * * 2 - return subcode and human-readable message.
         *
         * Requires Aerospike Server version >= 8.2.0.
         *
         * @default 0
         * @see {@link errorDetailVerbosityNamespace}
         */
        public errorDetailVerbosity?: number;
        /**
         * Socket connect timeout in milliseconds. If connect_timeout greater than zero, it will
         * be applied to creating a connection plus optional user authentication. Otherwise,
         * socket_timeout or total_timeout will be used depending on their values.
         *
         * If connect, socket and total timeouts are zero, the actual socket connect timeout
         * is hard-coded to 2000ms.
         *
         * connect_timeout is useful when new connection creation is expensive (ie TLS connections)
         * and it's acceptable to allow extra time to create a new connection compared to using an
         * existing connection from the pool.
         *
         * @default: 0
         * @since v6.4.0
         */
        public connectTimeout?: number;
        /**
         * Optional expression filter. If filter exp exists and evaluates to false, the
         * command is ignored. This can be used to eliminate a client/server roundtrip
         * in some cases.
         *
         * expression filters can only be applied to the following commands:
         * * {@link Client.apply}
         * * {@link Client.batchExists}
         * * {@link Client.batchGet}
         * * {@link Client.batchRead}
         * * {@link Client.batchSelect}
         * * {@link Client.exists}
         * * {@link Client.get}
         * * {@link Client.operate}
         * * {@link Client.put}
         * * {@link Client.remove}
         * * {@link Client.select}
         */
        public filterExpression?: AerospikeExp | string;
        /**
         * Maximum number of retries before aborting the current command.
         * The initial attempt is not counted as a retry.
         *
         * If <code>maxRetries</code> is exceeded, the command will return
         * error {@link statusNamespace.ERR_TIMEOUT|ERR_TIMEOUT}.
         *
         * WARNING: Database writes that are not idempotent (such as "add")
         * should not be retried because the write command may be performed
         * multiple times if the client timed out previous command attempts.
         * It is important to use a distinct write policy for non-idempotent
         * writes which sets <code>maxRetries</code> to zero.
         *
         * @default: 2 (initial attempt + 2 retries = 3 attempts)
         */
        public maxRetries?: number;
        /**
         * Socket idle timeout in milliseconds when processing a database command.
         *
         * If <code>socketTimeout</code> is not zero and the socket has been idle
         * for at least <code>socketTimeout</code>, both <code>maxRetries</code>
         * and <code>totalTimeout</code> are checked. If <code>maxRetries</code>
         * and <code>totalTimeout</code> are not exceeded, the command is
         * retried.
         *
         * If both <code>socketTimeout</code> and <code>totalTimeout</code> are
         * non-zero and <code>socketTimeout</code> > <code>totalTimeout</code>,
         * then <code>socketTimeout</code> will be set to
         * <code>totalTimeout</code>. If <code>socketTimeout</code> is zero, there
         * will be no socket idle limit.
         *
         * @default 0 (no socket idle time limit).
         */
        public socketTimeout?: number;
        /**
         * Number of milliseconds to wait after a socket read times out before closing the socket for
         * good.  If set to zero, this feature will be disabled.
         * 
         * If, upon performing a database operation, the host finds the socket it was using timing out
         * while reading, the client will receive a timeout error.  However, we don't always want to
         * close that socket right away; doing so introduces unwanted latencies.  It might be possible
         * to recover the socket, thus saving the socket for future re-use.
         * 
         * The socket will be closed only if it could not be successfully recovered within `timeout_delay`
         * milliseconds of the original timeout.  If this is set to zero, the socket may be closed right
         * away, effectively disabling this feature.
         * 
         * Please note that this feature only applies to sockets being read; write timeouts are not
         * affected by this setting. Also, this feature does not apply to pipeline connections.
         *
         * @default 3000
         */
        public timeoutDelay?: number;
        /**
         * Total command timeout in milliseconds.
         *
         * The <code>totalTimeout</code> is tracked on the client and sent to the
         * server along with the command in the wire protocol. The client will
         * most likely timeout first, but the server also has the capability to
         * timeout the command
         *
         * If <code>totalTimeout</code> is not zero and <code>totalTimeout</code>
         * is reached before the command completes, the command will return
         * error {@link statusNamespace.ERR_TIMEOUT|ERR_TIMEOUT}.
         * If <code>totalTimeout</code> is zero, there will be no total time limit.
         *
         * @default 1000
         */
        public totalTimeout?: number;
        /**
         * Transaction identifier. See {@link Transaction} for more information.
         *
         * @default null (no transaction)
         */
        public txn?: Transaction;

        /**
         * Initializes a new BasePolicy from the provided policy values.
         *
         * @param props - BasePolicy values
         */
        constructor(props?: BasePolicyOptions);
    }


    /**
     * A policy affecting the behavior of batch apply commands.
     *
     * @since v5.0.0
     */
    export class BatchApplyPolicy {
        /**
          * Specifies the number of replicas required to be committed successfully
          * when writing before returning command succeeded.
          *
          * @see {@link policy.commitLevel} for supported policy values.
          */
        public commitLevel?: policy.commitLevel;
        /**
         * Specifies whether a {@link
         * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
         * should be written in place of a record that gets deleted as a result of
         * this command.
         *
         * @default <code>false</code> (do not tombstone deleted records)
         */
        public durableDelete?: boolean;
        /**
         * Optional expression filter. If filter exp exists and evaluates to false, the
         * command is ignored. This can be used to eliminate a client/server roundtrip
         * in some cases.
         */
        public filterExpression?: AerospikeExp | string;
        /**
         * Specifies the behavior for the key.
         *
         * @see {@link policy.key} for supported policy values.
         */
        public key?: policy.key;

        /**
         * The time-to-live (expiration) of the record in seconds.
         */
        public ttl?: number;
        /**
         * Execute the write command only if the record is not already locked by this transaction.
         * If this field is true and the record is already locked by this transaction, the command will return {@link statusNamespace.MRT_ALREADY_LOCKED|MRT_ALREADY_LOCKED}.
         *
         * This field is useful for safely retrying non-idempotent writes as an alternative to simply aborting the transaction.
         * 
         * Default: false.
         */
        public onLockingOnly?: boolean;
        /**
         * Initializes a new BatchApplyPolicy from the provided policy values.
         *
         * @param props - BatchApplyPolicy values
         */
        constructor(props?: BatchApplyPolicyOptions);
    }

    /**
     * Initializes a new BatchPolicy from the provided policy values.
     *
     * @param {Object} [props] - Policy values
     */
    export class BatchPolicy extends BasePolicy {
        /**
         * Read policy for AP (availability) namespaces.
         *
         * @default Aerospike.policy.readModeAP.ONE
         * @see {@link policy.readModeAP} for supported policy values.
         */
        public allowInline?: boolean;
        /**
         * Allow batch to be processed immediately in the server's receiving thread for SSD
         * namespaces. If false, the batch will always be processed in separate service threads.
         * Server versions &lt; 6.0 ignore this field.
         *
         * Inline processing can introduce the possibility of unfairness because the server
         * can process the entire batch before moving onto the next command.
         *
         * @default <code>false</code>
         */
        public allowInlineSSD?: boolean;
        /**
         * Determine if batch commands to each server are run in parallel threads.
         *
         * Values:
         * false: Issue batch commands sequentially.  This mode has a performance advantage for small
         * to medium sized batch sizes because commands can be issued in the main command thread.
         * This is the default.
         * true: Issue batch commands in parallel threads.  This mode has a performance
         * advantage for large batch sizes because each node can process the command immediately.
         * The downside is extra threads will need to be created (or taken from
         * a thread pool).
         *
         * @default <code>false</code>
         */
        public concurrent?: boolean;
        /**
         * Should CDT data types (Lists / Maps) be deserialized to JS data types
         * (Arrays / Objects) or returned as raw bytes (Buffer).
         *
         * @default <code>true</code>
         * @since v3.7.0
         */
        public deserialize?: boolean;
        /**
         * Read policy for AP (availability) namespaces.
         *
         * @default {@link policy.readModeAP.ONE}
         * @see {@link policy.readModeAP} for supported policy values.
         */
        public readModeAP?: policy.readModeAP;
        /**
         * Read policy for SC (strong consistency) namespaces.
         *
         * @default {@link policy.readModeSC.SESSION}
         * @see {@link policy.readModeSC} for supported policy values.
         */
        public readModeSC?: policy.readModeSC;
        /**
         * Determine how record TTL (time to live) is affected on reads. When enabled, the server can
         * efficiently operate as a read-based LRU cache where the least recently used records are expired.
         * The value is expressed as a percentage of the TTL sent on the most recent write such that a read
         * within this interval of the record’s end of life will generate a touch.
         *
         * For example, if the most recent write had a TTL of 10 hours and read_touch_ttl_percent is set to
         * 80, the next read within 8 hours of the record's end of life (equivalent to 2 hours after the most
         * recent write) will result in a touch, resetting the TTL to another 10 hours.
         *
         * @default 0
         */
        public readTouchTtlPercent?: number;
        /**
         * Algorithm used to determine target node.
         *
         * @default {@link policy.replica.MASTER}
         * @see {@link policy.replica} for supported policy values.
         */
        public replica?: policy.replica;
        /**
         * Should all batch keys be attempted regardless of errors. This field is used on both
         * the client and server. The client handles node specific errors and the server handles
         * key specific errors.
         *
         * If true, every batch key is attempted regardless of previous key specific errors.
         * Node specific errors such as timeouts stop keys to that node, but keys directed at
         * other nodes will continue to be processed.
         *
         * If false, the server will stop the batch to its node on most key specific errors.
         * The exceptions are AEROSPIKE_ERR_RECORD_NOT_FOUND and AEROSPIKE_FILTERED_OUT
         * which never stop the batch. The client will stop the entire batch on node specific
         * errors for sync commands that are run in sequence (concurrent == false). The client
         * will not stop the entire batch for async commands or sync commands run in parallel.
         *
         * Server versions &lt; 6.0 do not support this field and treat this value as false
         * for key specific errors.
         *
         * @default <code>true</code>
         */
        public respondAllKeys?: boolean;
        /**
         * Send set name field to server for every key in the batch. This is only
         * necessary when authentication is enabled and security roles are defined
         * on a per-set basis.
         *
         * @default <code>false</code>
         */
        public sendSetName?: boolean;
        /**
         * Initializes a new BatchPolicy from the provided policy values.
         *
         * @param props - BatchPolicy values
         */
        constructor(props?: BatchPolicyOptions)
    }

    export class BatchReadPolicy {
        /**
         * Optional expression filter. If filter exp exists and evaluates to false, the
         * command is ignored. This can be used to eliminate a client/server roundtrip
         * in some cases.
         */
        public filterExpression?: AerospikeExp | string;
        /**
         * Read policy for AP (availability) namespaces.
         *
         * @default {@link policy.readModeAP.ONE}
         * @see {@link policy.readModeAP} for supported policy values.
         */
        public readModeAP?: policy.readModeAP;
        /**
          * Read policy for SC (strong consistency) namespaces.
          *
          * @default {@link policy.readModeSC.SESSION}
          * @see {@link policy.readModeSC} for supported policy values.
          */
        public readModeSC?: policy.readModeSC;
        /**
         * Determine how record TTL (time to live) is affected on reads. When enabled, the server can
         * efficiently operate as a read-based LRU cache where the least recently used records are expired.
         * The value is expressed as a percentage of the TTL sent on the most recent write such that a read
         * within this interval of the record’s end of life will generate a touch.
         *
         * For example, if the most recent write had a TTL of 10 hours and read_touch_ttl_percent is set to
         * 80, the next read within 8 hours of the record's end of life (equivalent to 2 hours after the most
         * recent write) will result in a touch, resetting the TTL to another 10 hours.
         *
         * @default 0
         */
        public readTouchTtlPercent?: number;
        /**
         * Initializes a new BatchReadPolicy from the provided policy values.
         *
         * @param props - BatchReadPolicy values
         */
        constructor(props?: BatchReadPolicyOptions);
    }

    export class BatchRemovePolicy {
        /**
          * Specifies the number of replicas required to be committed successfully
          * when writing before returning command succeeded.
          *
          * @see {@link policy.commitLevel} for supported policy values.
          */
        public commitLevel?: policy.commitLevel;
        /**
         * Specifies whether a {@link
         * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
         * should be written in place of a record that gets deleted as a result of
         * this command.
         *
         * @default <code>false</code> (do not tombstone deleted records)
         */
        public durableDelete?: boolean;
        /**
         * Optional expression filter. If filter exp exists and evaluates to false, the
         * command is ignored. This can be used to eliminate a client/server roundtrip
         * in some cases.
         *
         */
        public filterExpression?: AerospikeExp | string;
        /**
         * Specifies the behavior for the generation value.
         *
         * @see {@link policy.gen} for supported policy values.
         */
        public gen?: policy.gen;
        /**
         * The generation of the record.
         */
        public generation?: number;
        /**
         * Specifies the behavior for the key.
         *
         * @see {@link policy.key} for supported policy values.
         */
        public key?: policy.key;

        /**
         * Initializes a new BatchRemovePolicy from the provided policy values.
         *
         * @param props - BatchRemovePolicy values
         */
        constructor(props?: BatchRemovePolicyOptions);
    }

    /**
     * A policy affecting the behavior of batch write commands.
     *
     * @since v5.0.0
     */
    export class BatchWritePolicy extends BasePolicy {
        /**
         * Specifies the number of replicas required to be committed successfully
         * when writing before returning command succeeded.
         *
         * @see {@link policy.commitLevel} for supported policy values.
         */
        public commitLevel?: policy.commitLevel;
        /**
         * Specifies whether a {@link
         * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
         * should be written in place of a record that gets deleted as a result of
         * this command.
         *
         * @default <code>false</code> (do not tombstone deleted records)
         */
        public durableDelete?: boolean;
        /**
         * Specifies the behavior for the existence of the record.
         *
         * @see {@link policy.exists} for supported policy values.
         */
        public exists?: policy.exists;
        /**
         * Optional expression filter. If filter exp exists and evaluates to false, the
         * command is ignored. This can be used to eliminate a client/server roundtrip
         * in some cases.
         */
        public filterExpression?: AerospikeExp | string;
        /**
         * Specifies the behavior for the generation value.
         *
         * @see {@link policy.gen} for supported policy values.
         */
        public gen?: policy.gen;
        /**
         * Specifies the behavior for the key.
         *
         * @see {@link policy.key} for supported policy values.
         */
        public key?: policy.key;
        /**
         * The time-to-live (expiration) of the record in seconds.
         */
        public ttl?: number;
        /**
         * Execute the write command only if the record is not already locked by this transaction.
         * If this field is true and the record is already locked by this transaction, the command will return {@link statusNamespace.MRT_ALREADY_LOCKED|MRT_ALREADY_LOCKED}.
         *
         * This field is useful for safely retrying non-idempotent writes as an alternative to simply aborting the transaction.
         * 
         * Default: false.
         */
        public onLockingOnly?: boolean;
        /**
         * Initializes a new BatchWritePolicy from the provided policy values.
         *
         * @param props - BatchWritePolicy values
         */
        constructor(props?: BatchWritePolicyOptions);
    }

    /**
     * A policy affecting the behavior of {@link bitwise|bitwise} commands.
     *
     * @since v3.13.0
     */
    export class BitwisePolicy extends BasePolicy {
        /**
         * Specifies the behavior when writing byte values.
         *
         * @default bitwise.writeFlags.DEFAULT
         * @see {@link bitwise.writeFlags} for supported policy values.
         */
        public writeFlags: bitwise.writeFlags;
        /**
         * Initializes a new BitwisePolicy from the provided policy values.
         *
         * @param props - BitwisePolicy values
         */
        constructor(props?: BitwisePolicyOptions);
    }

    /**
     * Policy governing the use of the global command queue.
     *
     * **Which commands are affected by the command queue?**
     *
     * Not all client commands use the command queue. Only single-key commands
     * (e.g. Put, Get, etc.), the BatchRead, BatchWrite commands, and {@link Query#foreach},
     * {@link Scan#foreach} commands use the command queue (if enabled).
     *
     * Commands that are based on the Aerospike info protocol (Index
     * Create/Remove, UDF Register/Remove, Truncate, Info), the legacy Batch
     * Get/Select/Exists commands as well as all other Query and Scan commands do
     * not use the command queue and will always be executed immediately.
     *
     * @see {@link setupGlobalCommandQueue
     * Aerospike.setupGlobalCommandQueue} - function used to initialize the global
     * command queue.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * const policy = {
     *   maxCommandsInProcess: 50,
     *   maxCommandsInQueue: 150
     * }
     * Aerospike.setupGlobalCommandQueue(policy)
     *
     * Aerospike.connect()
     *   .then(client => {
     *     let commands = []
     *     for (var i = 0; i < 100; i++) {
     *       let cmd = client.put(new Aerospike.Key('test', 'test', i), {i: i})
     *       commands.push(cmd)
     *     }
     *
     *     // First 50 commands will be executed immediately,
     *     // remaining commands will be queued and executed once the client frees up.
     *     Promise.all(commands)
     *       .then(() => console.info('All commands executed successfully'))
     *       .catch(error => console.error('Error:', error))
     *       .then(() => client.close())
     *   })
     */
    export class CommandQueuePolicy extends BasePolicy {
        /**
         * Maximum number of commands that can be processed at any point in time.
         * Each executing command requires a socket connection. Consuming too many
         * sockets can negatively affect application reliability and performance.
         * If you do not limit command count in your application, this setting
         * should be used to enforce a limit internally in the client.
         *
         * If this limit is reached, the next command will be placed on the
         * client's command queue for later execution. If this limit is zero, all
         * commands will be executed immediately and the command queue will not be
         * used. (Note: {@link Config#maxConnsPerNode} may still limit number of
         * connections per cluster node.)
         *
         * If defined, a reasonable value is 40. The optimal value will depend on
         * the CPU speed and network bandwidth.
         *
         * @default 0 (execute all commands immediately)
         */
        public maxCommandsInProcess?: number;
        /**
         * Maximum number of commands that can be stored in the global command
         * queue for later execution. Queued commands consume memory, but they do
         * not consume sockets. This limit should be defined when it's possible
         * that the application executes so many commands that memory could be
         * exhausted.
         *
         * If this limit is reached, the next command will be rejected with error
         * code <code>ERR_ASYNC_QUEUE_FULL</code>. If this limit is zero, all
         * commands will be accepted into the delay queue.
         *
         * The optimal value will depend on the application's magnitude of command
         * bursts and the amount of memory available to store commands.
         *
         * @default 0 (no command queue limit)
         */
        public maxCommandsInQueue?: number;
        /**
         * Initial capacity of the command queue. The command queue can resize
         * beyond this initial capacity.
         *
         * @default 256 (if command queue is used)
         */
        public queueInitialCapacity?: number;
      /**
       * Initializes a new CommandQueuePolicy from the provided policy values.
       *
       * @param props - CommandQueuePolicy values
       */
        constructor(props?: CommandQueuePolicyOptions);
    }

    /**
     * A policy affecting the behavior of {@link hll|HLL} commands.
     *
     * @since v3.16.0
     */
    export class HLLPolicy extends BasePolicy {
        /**
         * Specifies the behavior when writing byte values.
         *
         * @default hll.writeFlags.DEFAULT
         * @see {@link hll.writeFlags} for supported policy values.
         */
        public writeFlags: hll.writeFlags;
        /**
         * Initializes a new HLLPolicy from the provided policy values.
         *
         * @param props - HLLPolicy values
         */
        constructor(props?: HLLPolicyOptions);
    }

    /**
     * A policy affecting the behavior of info commands.
     *
     * Please note that `InfoPolicy` does not derive from {@link BasePolicy} and that
     * info commands do not support automatic retry.
     *
     * @since v3.0.0
     */
    export class InfoPolicy extends BasePolicy {
        /**
         * Ensure the request is within allowable size limits.
         */
        public checkBounds?: boolean;
        /**
         * Send request without any further processing.
         */
        public sendAsIs?: boolean;
        /**
         * Maximum time in milliseconds to wait for the command to complete.
         */
        public timeout?: number
        /**
         * Number of milliseconds to wait after a socket read times out before closing the socket for
         * good.  If set to zero, this feature will be disabled.
         * 
         * If, upon performing a database operation, the host finds the socket it was using timing out
         * while reading, the client will receive a timeout error.  However, we don't always want to
         * close that socket right away; doing so introduces unwanted latencies.  It might be possible
         * to recover the socket, thus saving the socket for future re-use.
         * 
         * The socket will be closed only if it could not be successfully recovered within `timeout_delay`
         * milliseconds of the original timeout.  If this is set to zero, the socket may be closed right
         * away, effectively disabling this feature.
         * 
         * Please note that this feature only applies to sockets being read; write timeouts are not
         * affected by this setting. Also, this feature does not apply to pipeline connections.
         *
         * @default 3000
         */
        public timeoutDelay?: number;
        /**
         * Initializes a new InfoPolicy from the provided policy values.
         *
         * @param props - InfoPolicy values
         */
        constructor(props?: InfoPolicyOptions);
    }

    /**
     * A policy affecting the behavior of list operations.
     *
     * @since v3.3.0
     */
    export class ListPolicy extends BasePolicy {
        /**
         * Sort order for the list.
         *
         * @type number
         * @default {@link lists.order.UNORDERED}
         * @see {@link lists.order} for supported policy values.
         */
        public order?: lists.order;
        /**
         * Specifies the behavior when replacing or inserting list items.
         *
         * @type number
         * @default {@link lists.writeFlags.DEFAULT}
         * @see {@link lists.writeFlags} for supported policy values.
         */
        public writeFlags?: lists.writeFlags;
        /**
         * Initializes a new ListPolicy from the provided policy values.
         *
         * @param props - ListPolicy values
         */
        constructor(props?: ListPolicyOptions);
    }

    /**
     * A policy affecting the behavior of map operations.
     *
     * @since v3.0.0
     */
    export class MapPolicy extends BasePolicy {
        /**
         * Specifies the behavior when replacing or inserting map items.
         *
         * Map write flags require server version v4.3 or later. For earier server
         * versions, set the {@link MapPolicy.writeMode|writeMode} instead.
         *
         * @default {@link maps.writeFlags.DEFAULT}
         * @see {@link maps.writeFlags} for supported policy values.
         * @since v3.5
         */
        public order?: maps.order;
        /**
         * Specifies the behavior when replacing or inserting map items.
         *
         * Map write flags require server version v4.3 or later. For earier server
         * versions, set the {@link MapPolicy.writeMode|writeMode} instead.
         *
         * @default {@link maps.writeFlags.DEFAULT}
         * @see {@link maps.writeFlags} for supported policy values.
         * @since v3.5
         */
        public writeFlags?: maps.writeFlags;
        /**
         * Specifies the behavior when replacing or inserting map items.
         *
         * Map write mode should only be used for server versions prior to v4.3.
         * For server versions v4.3 or later, the use of {@link
         * MapPolicy.writeFlags | writeFlags} is recommended.
         *
         * @default {@link maps.writeMode.UPDATE}
         * @see {@link maps.writeMode} for supported policy values.
         * @deprecated since v3.5
         */
        public writeMode?: maps.writeMode;

        /**
         * Initializes a new MapPolicy from the provided policy values.
         *
         * @param props - MapPolicy values
         */
        constructor(props?: MapPolicyOptions);
    }

    /**
     * A policy affecting the behavior of map operations.
     *
     * @since v3.0.0
     */
    export class MetricsPolicy {
        /**
         * Listeners that handles metrics notification events. If set to None, the default listener implementation
         * will be used, which writes the metrics snapshot to a file which can later be read and forwarded to 
         * OpenTelemetry by a separate offline application. Otherwise, use all listeners set in the class instance.
         * The listener could be overridden to send the metrics snapshot directly to OpenTelemetry.
         * The default listener writes no file when `reportDir` is an empty string.
         */
        public metricsListeners?: MetricsListeners;
        /**
         * Not read by the client; kept so that existing code compiles. Use
         * `metricsListeners`.
         */
        public MetricsListeners?: MetricsListeners;
        /**
         * Directory path to write metrics log files for listeners that write logs.
         * Maximum path size is 256 characters.
         * An empty string disables metrics file output. The default report directory
         * is the current working directory. A dynamic configuration file can
         * override this value.
         */
        public reportDir?: string;
        /**
         * Metrics file size soft limit in bytes for listeners that write logs. When reportSizeLimit is reached or exceeded,
         * the current metrics file is closed and a new metrics file is created with a new timestamp. If reportSizeLimit is
         * zero, the metrics file size is unbounded and the file will only be closed when disableMetrics() or close() is called.
         */
        public reportSizeLimit?: number;
        /**
         * Number of cluster tend iterations between metrics notification events. One tend iteration
         * is defined as {@link Config.tenderInterval} (default 1 second) plus the time to tend all nodes.
         */
        public interval?: number;
        /**
         * Number of elapsed time range buckets in latency histograms.
         */
        public latencyColumns?: number;
        /**
         * Power of 2 multiple between each range bucket in latency histograms starting at column 3. The bucket units are in milliseconds. The first 2 buckets are “<=1ms” and “>1ms”.
         */
        public latencyShift?: number;
        /**
         * Object containing name/value labels applied when exporting metrics.
         */ 
        public labels?: { [key: string]: string };

        /**
         * Initializes a new MapPolicy from the provided policy values.
         *
         * @param props - MapPolicy values
         */
        constructor(props?: MetricsPolicyOptions);
    }

    /**
     * A policy affecting the behavior of operations.
     *
     * @since v3.0.0
     */
    export class OperatePolicy extends BasePolicy {
        /**
         * Specifies the number of replicas required to be committed successfully
         * when writing before returning command succeeded.
         *
         * @see {@link policy.commitLevel} for supported policy values.
         */
        public commitLevel?: policy.commitLevel;
        /**
         * Should CDT data types (Lists / Maps) be deserialized to JS data types
         * (Arrays / Objects) or returned as raw bytes (Buffer).
         *
         * @default <code>true</code>
         * @since v3.7.0
         */
        public deserialize?: boolean;
        /**
         * Specifies whether a {@link
         * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
         * should be written in place of a record that gets deleted as a result of
         * this command.
         *
         * @default <code>false</code> (do not tombstone deleted records)
         */
        public durableDelete?: boolean;
        /**
         * Specifies the behavior for the existence of the record.
         *
         * @see {@link policy.exists} for supported policy values.
         */
        public exists?: policy.exists;
        /**
         * Specifies the behavior for the generation value.
         *
         * @see {@link policy.gen} for supported policy values.
         */
        public gen?: policy.gen;
        /**
         * Specifies the behavior for the key.
         *
         * @see {@link policy.key} for supported policy values.
         */
        public key?: policy.key;
        /**
         * Read policy for AP (availability) namespaces.
         *
         * @default Aerospike.policy.readModeAP.ONE
         * @see {@link policy.readModeAP} for supported policy values.
         */
        public readModeAP?: policy.readModeAP;
        /**
         * Read policy for SC (strong consistency) namespaces.
         *
         * @default Aerospike.policy.readModeSC.SESSION
         * @see {@link policy.readModeSC} for supported policy values.
         */
        public readModeSC?: policy.readModeSC;
        /**
         * Determine how record TTL (time to live) is affected on reads. When enabled, the server can
         * efficiently operate as a read-based LRU cache where the least recently used records are expired.
         * The value is expressed as a percentage of the TTL sent on the most recent write such that a read
         * within this interval of the record’s end of life will generate a touch.
         *
         * For example, if the most recent write had a TTL of 10 hours and read_touch_ttl_percent is set to
         * 80, the next read within 8 hours of the record's end of life (equivalent to 2 hours after the most
         * recent write) will result in a touch, resetting the TTL to another 10 hours.
         *
         * @default 0
         */
        public readTouchTtlPercent?: number;
        /**
         * Specifies the replica to be consulted for the read operation.
         *
         * @see {@link policy.replica} for supported policy values.
         */
        public replica?: policy.replica;
        /**
         * Initializes a new OperatePolicy from the provided policy values.
         *
         * @param props - OperatePolicy values
         */
        constructor(props?: OperatePolicyOptions);
    }


    /**
     * A policy affecting the behavior of query commands.
     *
     * @since v3.0.0
     */
    export class QueryPolicy extends BasePolicy {
        /**
         * Should CDT data types (Lists / Maps) be deserialized to JS data types
         * (Arrays / Objects) or returned as raw bytes (Buffer).
         *
         * @default <code>true</code>
         * @since v3.7.0
         */
        public deserialize?: boolean;
        /**
         * Expected query duration. The server treats the query in different ways depending on the expected duration.
         * This field is ignored for aggregation queries, background queries and server versions &lt; 6.0.
         *
         * @see {@link policy.queryDuration} for supported policy values.
         * @default {@link policy.queryDuration.LONG}
         */
        public expectedDuration?: policy.queryDuration;
        /**
         * Terminate the query if the cluster is in migration state. If the query's
         * "where" clause is not defined (scan), this field is ignored.
         *
         * Requires Aerospike Server version 4.2.0.2 or later.
         *
         * @default <code>false</code>
         * @since v3.4.0
         */
        public failOnClusterChange?: boolean;
        /**
         * Timeout in milliseconds used when the client sends info commands to
         * check for cluster changes before and after the query. This timeout is
         * only used when {@link
         * QueryPolicy.failOnClusterChange | failOnClusterChange} is true and the
         * query's "where" clause is defined.
         *
         * @default 10000 ms
         * @since v3.16.5
         */
        public infoTimeout?: number;
        /**
         * Specifies the replica to be consulted for the query command.
         *
         * @see {@link policy.replica} for supported policy values.
         */
        public replica?: policy.replica;
        /**
         * Total command timeout in milliseconds.
         *
         * The <code>totalTimeout</code> is tracked on the client and sent to the
         * server along with the command in the wire protocol. The client will
         * most likely timeout first, but the server also has the capability to
         * timeout the command
         *
         * If <code>totalTimeout</code> is not zero and <code>totalTimeout</code>
         * is reached before the command completes, the command will return
         * error {@link status.ERR_TIMEOUT | ERR_TIMEOUT}.
         * If <code>totalTimeout</code> is zero, there will be no total time limit.
         *
         * @default 0
         * @override
         */
        public totalTimeout?: number;
        /**
         * Initializes a new OperatePolicy from the provided policy values.
         *
         * @param props - OperatePolicy values
         */
        constructor(props?: QueryPolicyOptions);
    }

    /**
     * A policy affecting the behavior of read commands.
     *
     * @since v3.0.0
     */
    export class ReadPolicy extends BasePolicy {
        /**
         * Should CDT data types (Lists / Maps) be deserialized to JS data types
         * (Arrays / Objects) or returned as raw bytes (Buffer).
         *
         * @type boolean
         * @default <code>true</code>
         * @since v3.7.0
         */
        public deserialize?: boolean;
        /**
         * Specifies the behavior for the key.
         *
         * @type number
         * @see {@link policy.key} for supported policy values.
         */
        public key?: policy.key;
        /**
         * Read policy for AP (availability) namespaces.
         *
         * @type number
         * @default Aerospike.policy.readModeAP.ONE
         * @see {@link policy.readModeAP} for supported policy values.
         */
        public readModeAP?: policy.readModeAP;

        /**
         * Read policy for SC (strong consistency) namespaces.
         *
         * @type number
         * @default Aerospike.policy.readModeSC.SESSION
         * @see {@link policy.readModeSC} for supported policy values.
         */
        public readModeSC?: policy.readModeSC;
        /**
         * Determine how record TTL (time to live) is affected on reads. When enabled, the server can
         * efficiently operate as a read-based LRU cache where the least recently used records are expired.
         * The value is expressed as a percentage of the TTL sent on the most recent write such that a read
         * within this interval of the record’s end of life will generate a touch.
         *
         * For example, if the most recent write had a TTL of 10 hours and read_touch_ttl_percent is set to
         * 80, the next read within 8 hours of the record's end of life (equivalent to 2 hours after the most
         * recent write) will result in a touch, resetting the TTL to another 10 hours.
         *      *
         * @type number
         * @default 0
         */
        public readTouchTtlPercent?: number;
        /**
         * Specifies the replica to be consulted for the read command.
         *
         * @type number
         * @see {@link policy.replica} for supported policy values.
         */
        public replica?: policy.replica;

        /**
         * Initializes a new ReadPolicy from the provided policy values.
         *
         * @param props - ReadPolicy values
         */
        constructor(props?: ReadPolicyOptions);
    }

    /**
     * A policy affecting the behavior of remove commands.
     *
     * @since v3.0.0
     */
    export class RemovePolicy extends BasePolicy {
        /**
         * Specifies the number of replicas required to be committed successfully
         * when writing before returning command succeeded.
         *
         * @see {@link policy.commitLevel} for supported policy values.
         */
        public commitLevel?: policy.commitLevel;
        /**
         * Specifies whether a {@link
         * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
         * should be written in place of a record that gets deleted as a result of
         * this command.
         *
         * @default <code>false</code> (do not tombstone deleted records)
         */
        public durableDelete?: boolean;
        /**
         * Specifies the behavior for the generation value.
         *
         * @see {@link policy.gen} for supported policy values.
         */
        public gen?: policy.gen;
        /**
         * The generation of the record.
         */
        public generation?: number;
        /**
         * Specifies the behavior for the key.
         *
         * @see {@link policy.key} for supported policy values.
         */
        public key?: policy.key;
        /**
         * Execute the write command only if the record is not already locked by this transaction.
         * If this field is true and the record is already locked by this transaction, the command will return {@link statusNamespace.MRT_ALREADY_LOCKED|MRT_ALREADY_LOCKED}.
         *
         * This field is useful for safely retrying non-idempotent writes as an alternative to simply aborting the transaction.
         * 
         * Default: false.
         */
        public onLockingOnly?: boolean;
        /**
         * Algorithm used to determine target node.
         * 
         * @default {@link policy.replica.MASTER}
         * @see {@link policy.replica} for supported policy values.
         */
        public replica?: policy.replica;
        /**
         * Initializes a new RemovePolicy from the provided policy values.
         *
         * @param props - RemovePolicy values
         */
        constructor(props?: RemovePolicyOptions);
    }

    /**
     * A policy affecting the behavior of scan commands.
     *
     * @since v3.0.0
     */
    export class ScanPolicy extends BasePolicy {
        /**
         * Specifies whether a {@link
         * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
         * should be written in place of a record that gets deleted as a result of
         * this command.
         *
         * @default <code>false</code> (do not tombstone deleted records)
         */
        public durableDelete?: boolean;
        /**
         * Approximate number of records to return to client. This number is
         * divided by the number of nodes involved in the scan. The actual number
         * of records returned may be less than maxRecords if node record counts
         * are small and unbalanced across nodes.
         *
         * Requires server >= 4.9.
         *
         * @default 0 (do not limit record count)
         *
         * @since v3.16.0
         */
        public maxRecords?: number;
        /**
         * Limit returned records per second (RPS) rate for each server. Do not
         * apply RPS limit if <code>recordsPerSecond</code> is zero.
         *
         * Requires server >= 4.7.
         *
         * @default 0
         *
         * @since v3.14.0
         */
        public recordsPerSecond?: number;
        /**
         * Specifies the replica to be consulted for the scan command.
         *
         * @see {@link policy.replica} for supported policy values.
         */
        public replica?: policy.replica;
        /**
         * Total command timeout in milliseconds.
         *
         * The <code>totalTimeout</code> is tracked on the client and sent to the
         * server along with the command in the wire protocol. The client will
         * most likely timeout first, but the server also has the capability to
         * timeout the command
         *
         * If <code>totalTimeout</code> is not zero and <code>totalTimeout</code>
         * is reached before the command completes, the command will return
         * error {@link status.ERR_TIMEOUT | ERR_TIMEOUT}.
         * If <code>totalTimeout</code> is zero, there will be no total time limit.
         *
         * @default 0
         * @override
         */
        public totalTimeout?: number;
        /**
         * Initializes a new ScanPoliy from the provided policy values.
         *
         * @param props - ScanPolicy values
         */
        constructor(props?: ScanPolicyOptions);
    }


    /**
     * A policy affecting the behavior of write commands.
     *
     * @since v3.0.0
     */
    export class WritePolicy extends BasePolicy {
        /**
         * Specifies the number of replicas required to be committed successfully
         * when writing before returning command succeeded.
         *
         * @see {@link policy.commitLevel} for supported policy values.
         */
        public commitLevel?: policy.commitLevel;

        /**
         * Minimum record size beyond which it is compressed and sent to the
         * server.
         */
        public compressionThreshold?: number;
        /**
         * Specifies whether a {@link
         * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
         * should be written in place of a record that gets deleted as a result of
         * this command.
         *
         * @default <code>false</code> (do not tombstone deleted records)
         */
        public durableDelete?: boolean;
        /**
         * Specifies the behavior for the existence of the record.
         *
         * @see {@link policy.exists} for supported policy values.
         */
        public exists?: policy.exists;
        /**
         * Specifies the behavior for the generation value.
         *
         * @see {@link policy.gen} for supported policy values.
         */
        public gen?: policy.gen;
        /**
         * Specifies the behavior for the key.
         *
         * @see {@link policy.key} for supported policy values.
         */
        public key?: policy.key;
        /**
         * Execute the write command only if the record is not already locked by this transaction.
         * If this field is true and the record is already locked by this transaction, the command will return {@link statusNamespace.MRT_ALREADY_LOCKED|MRT_ALREADY_LOCKED}.
         *
         * This field is useful for safely retrying non-idempotent writes as an alternative to simply aborting the transaction.
         * 
         * Default: false.
         */
        public onLockingOnly?: boolean;
        /**
         * Algorithm used to determine target node.
         * 
         * @default {@link policy.replica.MASTER}
         * @see {@link policy.replica} for supported policy values.
         */
        public replica?: policy.replica;
        /**
         * Initializes a new WritePolicy from the provided policy values.
         *
         * @param props - WritePolicy values
         */
        constructor(props?: WritePolicyOptions);
    }

    /**
     * Represents any valid policy type in the Aerospike CLinet.
     */
    export type AnyPolicy = BasePolicy | ApplyPolicy | BatchPolicy | OperatePolicy | QueryPolicy | ReadPolicy | RemovePolicy | ScanPolicy | WritePolicy | BatchReadPolicy | BatchRemovePolicy | BatchWritePolicy | BatchApplyPolicy | CommandQueuePolicy | HLLPolicy | InfoPolicy | ListPolicy | MapPolicy;

    /**
     * Specifies the number of replicas required to be successfully committed
     * before returning success in a write command to provide the desired
     * consistency guarantee.
     */
    export enum commitLevel {
        /**
         * Return success only after successfully committing all replicas.
         */
        ALL,
        /**
         * Return success after successfully committing the master replica.
         */
        MASTER
    }
    /**
     * Specifies the behavior for writing the record depending whether or not it
     * exists.
     */
    export enum exists {
        /**
         * Write the record, regardless of existence.  (I.e. create or update.)
         */
        IGNORE,
        /**
         * Create a record, ONLY if it doesn't exist.
         */
        CREATE,
        /**
         * Update a record, ONLY if it exists.
         */
        UPDATE,
        /**
         * Completely replace a record, ONLY if it exists.
         */
        REPLACE,
        /**
         * Completely replace a record if it exists, otherwise create it.
         */
        CREATE_OR_REPLACE
    }
    /**
     * The generation policy specifies how to handle record writes based
     * on record generation.
     *
     * @remarks To use the <code>EQ</code> or <code>GT</code> generation policy
     * (see below), the generation value to use for the comparison needs to be
     * specified in the metadata parameter (<code>meta</code>) of the {@link
     * Client#put} command.
     *
     *
     * @example <caption>Update record, only if generation matches</caption>
     *
     * const Aerospike = require('aerospike')
     * const key = new Aerospike.Key('test', 'test', 'myKey')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * Aerospike.connect(config).then(async (client) => {
     *   await client.put(key, { foo: 'bar' })
     *
     *   const record = await client.get(key)
     *   const gen = record.gen // Current generation of the record. (1 for new record.)
     *   // Perform some command using record. Some other process might update the
     *   // record in the meantime, which would change the generation value.
     *   if (Math.random() < 0.1) await client.put(key, { foo: 'fox' })
     *
     *   try {
     *     // Update record only if generation is still the same.
     *     const meta = { gen }
     *     const policy = { gen: Aerospike.policy.gen.EQ }
     *     await client.put(key, { status: 'updated' }, meta, policy)
     *     console.log('Record updated successfully.')
     *   } catch (error) {
     *     if (error.code == Aerospike.status.ERR_RECORD_GENERATION) {
     *       console.error('Failed to update record, because generation did not match.')
     *     }
     *   }
     *
     *   client.close()
     * })
     */
    export enum gen {
        /**
         * Do not use record generation to restrict writes.
         */
        IGNORE,
        /**
         * Update/delete record if expected generation is equal to
         * server generation. Otherwise, fail.
         */

        EQ,
        /**
         * Update/delete record if expected generation greater than the
         * server generation. Otherwise, fail. This is useful for restore after backup.
         */
        GT
    }
    /**
     * Specifies the behavior for whether keys or digests should be sent to the
     * cluster.
     */
    export enum key {
        /**
         * Send the digest value of the key. This is the recommended
         * mode of operation. This calculates the digest and sends the digest to the
         * server. The digest is only calculated on the client, and not the server.
         */
        DIGEST,
        /**
         * Send the key, in addition to the digest value. If you want
         * keys to be returned when scanning or querying, the keys must be stored on
         * the server. This policy causes a write operation to store the key. Once the
         * key is stored, the server will keep it - there is no need to use this policy
         * on subsequent updates of the record. If this policy is used on read or
         * delete commands, or on subsequent updates of a record with a stored key,
         * the key sent will be compared with the key stored on the server. A mismatch
         * will cause <code>ERR_RECORD_KEY_MISMATCH</code> to be returned.
         */
        SEND
    }
    /**
     * The {@link policy.queryDuration|aerospike/policy.query_duration}
     * module contains a list of query duration enumerations.
     *
     * {@link policy.queryDuration|aerospike/policy.query_duration} module
     */
    export enum queryDuration {
        /**
         * The query is expected to return more than 100 records per node. The server optimizes for a
         * large record set in the following ways:
         * <ul>
         * <li>Allow query to be run in multiple threads using the server's query threading configuration.</li>
         * <li>Do not relax read consistency for AP namespaces.</li>
         * <li>Add the query to the server's query monitor.</li>
         * <li>Do not add the overall latency to the server's latency histogram.</li>
         * <li>Do not allow server timeouts.</li>
         * </ul>
         */
        LONG,
        /**
         * The query is expected to return less than 100 records per node. The server optimizes for a
         * small record set in the following ways:
         * <ul>
         * <li>Always run the query in one thread and ignore the server's query threading configuration.</li>
         * <li>Allow query to be inlined directly on the server's service thread.</li>
         * <li>Relax read consistency for AP namespaces.</li>
         * <li>Do not add the query to the server's query monitor.</li>
         * <li>Add the overall latency to the server's latency histogram.</li>
         * <li>Allow server timeouts. The default server timeout for a short query is 1 second.</li>
         * </ul>
         */
        SHORT,
        /**
         * Treat query as a LONG query, but relax read consistency for AP namespaces.
         * This value is treated exactly like LONG for server versions &lt; 7.1.
         */
        LONG_RELAX_AP
    }
    /**
     * Read policy for SC (strong consistency) namespaces.
     *
     * @remarks Determines SC read consistency options.
     *
     * @property SESSION - Ensures this client will only see an increasing sequence
     * of record versions. Server only reads from master. This is the default.
     * @property LINEARIZE - Ensures ALL clients will only see an increasing
     * sequence of record versions. Server only reads from master.
     * @property ALLOW_REPLICA - Server may read from master or any full
     * (non-migrating) replica. Increasing sequence of record versions is not
     * guaranteed.
     * @property ALLOW_UNAVAILABLE - Server may read from master or any full
     * (non-migrating) replica or from unavailable partitions. Increasing sequence
     * of record versions is not guaranteed.
     */
    export enum replica {
        /**
         * Use node containing key's master partition.
         *
         */
        MASTER,
        /**
         * Distribute reads across nodes containing key's master and replicated partition
         * in round-robin fashion.
         */
        ANY,
        /**
         * Try node containing master partition first.
         * If connection fails, all commands try nodes containing replicated partitions.
         * If socketTimeout is reached, reads also try nodes containing replicated partitions,
         * but writes remain on master node.
         */
        SEQUENCE,
        /**
         * For reads, try node on preferred racks first. If there are no nodes on preferred racks,
         * use SEQUENCE instead. Also use SEQUENCE for writes.
         *
         * {@link Config.rackAware}, {@link Config.rackId} or {@link Config.rackIds}, and server rack.
         * 
         */
        PREFER_RACK,
        /**
         * Distribute reads and writes across all nodes in cluster in round-robin fashion.
         *
         * This option is useful on reads when the replication factor equals the number
         * of nodes in the cluster and the overhead of requesting proles is not desired.
         *
         * This option could temporarily be useful on writes when the client can't connect
         * to a node, but that node is reachable via a proxy from a different node.
         *
         * This option can also be used to test server proxies.
         */
        RANDOM
    }


    /**
     * Read policy for AP (availability) namespaces.
     *
     * @remarks How duplicates should be consulted in a read operation.
     * Only makes a difference during migrations and only applicable in AP mode.
     *
     */
    export enum readModeAP {
        /**
         * Involve a single node in the read operation.
         */
        ONE,
        /**
         * Involve all duplicates in the read operation.
         */
        ALL
    }
    /**
     * Read policy for SC (strong consistency) namespaces.
     *
     * @remarks Determines SC read consistency options.
     */
    export enum readModeSC {
        /**
         * Ensures this client will only see an increasing sequence
         * of record versions. Server only reads from master. This is the default.
         */
        SESSION,
        /**
         * Ensures ALL clients will only see an increasing
         * sequence of record versions. Server only reads from master.
         */
        LINEARIZE,
        /**
         * Server may read from master or any full
         * (non-migrating) replica. Increasing sequence of record versions is not
         * guaranteed.
         */
        ALLOW_REPLICA,
        /**
         * Server may read from master or any full
         * (non-migrating) replica or from unavailable partitions. Increasing sequence
         * of record versions is not guaranteed.
         */
        ALLOW_UNAVAILABLE
    }

    export function createPolicy(type: string, values: AnyPolicy): AnyPolicy;
}

/**
 * The Aerospike Node.js client enables you to build an application in Node.js or Typescript with an Aerospike cluster as its database.
 * The client manages the connections to the cluster and handles the commands performed against it.
 */
export class Client extends EventEmitter {
    /**
     * A copy of the configuration with which the client was initialized.
     */
    public config: Config;
    /**
     * Add-on C++ client for internal use only.
     */
    private as_client: any;
    /**
     * Describes connection status.
     */
    private connected: boolean;
    /**
     *
     * Set to <code>true</code> to enable capturing of debug stacktraces for
     * every database command.
     *
     * @remarks The client will capture a stacktrace before each database
     * command is executed, instead of capturing the stacktrace only when an
     * error is raised. This generally results in much more useful stacktraces
     * that include stackframes from the calling application issuing the database
     * command.
     *
     * **Note:** Enabling this feature incurs a significant performance overhead for
     * every database command. It is recommended to leave this feature disabled
     * in production environments.
     *
     * By default, the client will set this flag to true, if the
     * <code>AEROSPIKE_DEBUG_STACKTRACES</code> environment variable is set (to
     * any value).
     *
     * @type {boolean}
     * @default <code>true</code>, if
     * <code>process.env.AEROSPIKE_DEBUG_STACKTRACES</code> is set;
     * <code>false</code> otherwise.
     */
    public captureStackTraces: boolean;
    /**
     * Construct a new Aerospike client instance.
     *
     * @param config - Configuration used to initialize the client.
     */
    constructor(config: ConfigOptions);
    /**
     * @hidden
     */
    private asExec(cmd: string, args?: any): any;
    /**
     * Returns a list of all cluster nodes known to the client.
     *
     * @return List of node objects
     *
     * @since v2.6.0
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *   console.log(client.getNodes()) // [ { name: 'SAMPLEADDRESS', address: 'SAMPLENAME' }, ...]
     *   client.close()
     * })
     *
     */
    public getNodes(): Node[];
    /**
     * Adds a seed host to the cluster.
     *
     * @param hostname - Hostname/IP address of the new seed host
     * @param port - Port number; defaults to {@link Config#port} or 3000.
     *
     * @since v2.6.0
     */
    public addSeedHost(hostname: string, port?: number): void;
    /**
     * Apply UDF (user defined function) on multiple keys.
     *
     * @remarks
     *
     * This method allows multiple sub-commands for each key in the batch.
     * This method requires server >= 6.0.0.
     *
     *
     *
     * @param keys - An array of keys, used to locate the records in the cluster.
     * @param udf - Server UDF module/function and argList to apply.
     * @param batchPolicy - The Batch Policy to use for this command.
     * @param batchApplyPolicy - UDF policy configuration parameters.
     *
     * @returns A Promise that resolves to the results of the batched command.
     *
     *
     *
     * @since v5.0.0
     *
     * @example <caption>Simple batchApply example</caption>
     *
     * const Aerospike = require('aerospike')
     * var path = require('path');
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * const config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * // This must be a path to a UDF file
     * const scriptLocation = path.join(__dirname, 'udf-list.lua')
     *
     * ;(async () => {
     *     // Establishes a connection to the server
     *     let client = await Aerospike.connect(config);
     *
     *     // Place some records for demonstration
     *     await client.put(new Aerospike.Key('test', 'demo', 'key1'), {example: 30})
     *     await client.put(new Aerospike.Key('test', 'demo', 'key2'), {example: 35})
     *     await client.udfRegister(scriptLocation)
     *
     *     // Execute the UDF
     *     let batchResult = await client.batchApply([new Aerospike.Key('test', 'demo', 'key1'), new Aerospike.Key('test', 'demo', 'key2')],
     *         {
     *             module: 'udf-list',
     *             funcname: 'updateRecord',
     *             args: ['example', 45]
     *         }
     *     );
     *
     *     // Access the records
     *     batchResult.forEach(result => {
     *         // Do something
     *         console.info("New value of example bin is %o \n", result.record.bins.SUCCESS);
     *     });
     *
     *     //Additional verfication
     *     let result = await client.get(new Aerospike.Key('test', 'demo', 'key1'))
     *     console.log(result.bins) // { example: 45 }
     *     result = await client.get(new Aerospike.Key('test', 'demo', 'key2'))
     *     console.log(result.bins) // { example: 45 }
     *
     *     // Close the connection to the server
     *     await client.close();
     * })(); *
     *
     * @example <caption>Simple lua script to be used in example above</caption>
     *
     * function updateRecord(rec, binName, binValue)
     *   rec[binName] = binValue
     *   aerospike:update(rec)
     *   return binValue
     * end
     */
    public batchApply<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], udf: UDF, batchPolicy?: policy.BatchPolicy | null, batchApplyPolicy?: policy.BatchApplyPolicy | null): Promise<BatchResult<B>[]>;

    /**
     * @param keys - An array of keys, used to locate the records in the cluster.
     * @param udf - Server UDF module/function and argList to apply.
     * @param callback - The function to call when
     * the command completes. Includes the results of the batched command.
     *
     */
    public batchApply<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], udf: UDF, callback?: TypedCallback<BatchResult<B>[]>): void;
    /**
     * @param keys - An array of keys, used to locate the records in the cluster.
     * @param udf - Server UDF module/function and argList to apply.
     * @param batchPolicy - The Batch Policy to use for this command.
     * @param callback - The function to call when
     * the command completes, with the results of the batched command.
     *
     */
    public batchApply<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], udf: UDF, batchPolicy?: policy.BatchPolicy, callback?: TypedCallback<BatchResult<B>[]>): void;
    /**
     * @param keys - An array of keys, used to locate the records in the cluster.
     * @param udf - Server UDF module/function and argList to apply.
     * @param batchPolicy - The Batch Policy to use for this command.
     * @param batchApplyPolicy - UDF policy configuration parameters.
     * @param callback - The function to call when
     * the command completes, with the results of the batched command.
     *
     */
    public batchApply<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], udf: UDF, batchPolicy?: policy.BatchPolicy, batchApplyPolicy?: policy.BatchApplyPolicy, callback?: TypedCallback<BatchResult<B>[]>): void;

    /**
     * Checks the existence of a batch of records from the database cluster.
     *
     * @param keys - An array of Keys used to locate the records in the cluster.
     * @param policy - The Batch Policy to use for this command.
     *
     * @returns A Promise that resolves to the results of the batched command.
     *
     * @deprecated since v2.0 - use {@link Client#batchRead} instead.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const Key = Aerospike.Key
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * var keys = [
     *   new Key('test', 'demo', 'key1'),
     *   new Key('test', 'demo', 'key2'),
     *   new Key('test', 'demo', 'key3')
     * ]
     *
     * ;(async () => {
     *     // Establishes a connection to the server
     *     let client = await Aerospike.connect(config);
     *
     *     // Place some records for demonstration
     *     await client.put(keys[0], {example: 30})
     *     await client.put(keys[1], {example: 35})
     *     await client.put(keys[2], {example: 40})
     *
     *     let results = await client.batchExists(keys)
     *     results.forEach((result) => {
     *         switch (result.status) {
     *             case Aerospike.status.OK:
     *                 console.log("Record found")
     *                 break
     *             case Aerospike.status.ERR_RECORD_NOT_FOUND:
     *                 console.log("Record not found")
     *                 break
     *             default:
     *                 // error while reading record
     *                 console.log("Other error")
     *                 break
     *         }
     *     })
     *
     *     // Close the connection to the server
     *     await client.close();
     * })();
     *
     *
     */
    public batchExists<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], policy?: policy.BatchPolicy | null): Promise<BatchResult<B>[]>;
    /**
     * @param keys - An array of Keys used to locate the records in the cluster.
     * @param callback - The function to call when
     * the command completes, with the results of the batched command.
     */
    public batchExists<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], callback: TypedCallback<BatchResult<B>[]>): void;
    /**
     * @param keys - An array of Keys used to locate the records in the cluster.
     * @param policy - The Batch Policy to use for this command.
     * @param callback - The function to call when
     * the command completes, with the results of the batched command.
     */
    public batchExists<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], policy: policy.BatchPolicy | null , callback: TypedCallback<BatchResult<B>[]>): void;

    /**
     *
     * Read multiple records for specified batch keys in one batch call.
     *
     * @remarks
     *
     * This method allows different namespaces/bins to be requested for each key in
     * the batch. This method requires server >= 3.6.0.
     *
     * @param records - List of {@link BatchReadRecord} instances which each contain keys and bins to retrieve.
     * @param policy - The Batch Policy to use for this command.
     *
     * @returns {?Promise} - A Promise that resolves to the results of the batched command.
     *
     * @since v2.0
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const batchType = Aerospike.batchType
     * const op = Aerospike.operations
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * var batchRecords = [
     *   { type: batchType.BATCH_READ,
     *     key: new Aerospike.Key('test', 'demo', 'key1'), bins: ['example'] },
     *   { type: batchType.BATCH_READ,
     *     key: new Aerospike.Key('test', 'demo', 'key2'), readAllBins: true },
     *   { type: batchType.BATCH_READ,
     *     key: new Aerospike.Key('test', 'demo', 'key3'),
     *     ops:[
     *          op.read('example')
     *         ]},
     *   { type: batchType.BATCH_READ,
     *     key: new Aerospike.Key('test', 'demo', 'key4')}
     * ]
     *
     *
     * ;(async () => {
     *     // Establishes a connection to the server
     *     let client = await Aerospike.connect(config);
     *
     *     // Place some records for demonstration
     *     await client.put(batchRecords[0].key, {example: 30})
     *     await client.put(batchRecords[1].key, {example: 35})
     *     await client.put(batchRecords[2].key, {example: 40})
     *     await client.put(batchRecords[3].key, {example: 45})
     *
     *     let results = await client.batchRead(batchRecords)
     *     results.forEach((result) => {
     *
     *         switch (result.status) {
     *             case Aerospike.status.OK:
     *                 console.log("Record found")
     *                 // Since the fourth record didn't specify bins to read,
     *                 // the fourth record will return no bins, eventhough the batchRead succeeded.
     *                 console.log(result.record.bins)
     *                 break
     *             case Aerospike.status.ERR_RECORD_NOT_FOUND:
     *                 console.log("Record not found")
     *                 break
     *             default:
     *                 // error while reading record
     *                 console.log("Other error")
     *                 break
     *         }
     *     })
     *     // Close the connection to the server
     *     await client.close();
     * })();
     */
    public batchRead<B extends AerospikeBins = AerospikeBins>(records: BatchReadRecord[], policy?: policy.BatchPolicy): Promise<BatchResult<B>[]>;
    /**
     * @param records - List of {@link BatchReadRecord} instances which each contain keys and bins to retrieve.
     * @param callback - The function to call when
     * the command completes, with the results of the batched command.
     */
    public batchRead<B extends AerospikeBins = AerospikeBins>(records: BatchReadRecord[], callback?: TypedCallback<BatchResult<B>[]>): void;
    /**
     * @param records - List of {@link BatchReadRecord} instances which each contain keys and bins to retrieve.
     * @param policy - The Batch Policy to use for this command.
     * @param callback - The function to call when
     * the command completes, with the results of the batched command.
     */
    public batchRead<B extends AerospikeBins = AerospikeBins>(records: BatchReadRecord[], policy?: policy.BatchPolicy | null, callback?: TypedCallback<BatchResult<B>[]>): void;
    /**
     *
     * Reads a batch of records from the database cluster.
     *
     * @param keys - An array of {@link Key | Keys}, used to locate the records in the cluster.
     * @param policy - The Batch Policy to use for this command.
     *
     * @returns {?Promise} - A Promise that resolves to the results of the batched command.
     *
     * @deprecated since v2.0 - use {@link Client#batchRead} instead.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const Key = Aerospike.Key
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * var keys = [
     *   new Key('test', 'demo', 'key1'),
     *   new Key('test', 'demo', 'key2'),
     *   new Key('test', 'demo', 'key3')
     * ]
     *
     * ;(async () => {
     *     // Establishes a connection to the server
     *     let client = await Aerospike.connect(config);
     *
     *     // Place some records for demonstration
     *     await client.put(keys[0], {example: 30})
     *     await client.put(keys[1], {example: 35})
     *     await client.put(keys[2], {example: 40})
     *
     *     let results = await client.batchGet(keys)
     *     results.forEach((result) => {
     *         switch (result.status) {
     *             case Aerospike.status.OK:
     *                 console.log("Record found")
     *                 break
     *             case Aerospike.status.ERR_RECORD_NOT_FOUND:
     *                 console.log("Record not found")
     *                 break
     *             default:
     *                 // error while reading record
     *                 console.log("Other error")
     *                 break
     *         }
     *     })
     *
     *     // Close the connection to the server
     *     await client.close();
     * })();
     *
     */
    public batchGet<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], policy?: policy.BatchPolicy | null): Promise<BatchResult<B>[]>;
    /**
     *
     * @param keys - An array of {@link Key | Keys}, used to locate the records in the cluster.
     * @param callback - The function to call when
     * the command completes, with the results of the batched command.
     */
    public batchGet<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], callback: TypedCallback<BatchResult<B>[]>): void;
    /**
     *
     * @param keys - An array of {@link Key | Keys}, used to locate the records in the cluster.
     * @param policy - The Batch Policy to use for this command.
     * @param callback - The function to call when
     * the command completes, with the results of the batched command.
     */
    public batchGet<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], policy: policy.BatchPolicy | null, callback: TypedCallback<BatchResult<B>[]>): void;
    /**
     * Remove multiple records.
     *
     * @remarks
     *
     * This method removes the specified records from the database.
     * This method requires server >= 6.0.0.
     *
     * @param keys - {@link Key} An array of keys, used to locate the records in the cluster.
     * @param batchPolicy - The Batch Policy to use for this command.
     * @param batchRemovePolicy Remove policy configuration parameters.
     *
     * @returns A Promise that resolves to the results of the batched command.
     *
     * @since v5.0.0
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const batchType = Aerospike.batchType
     * const exp = Aerospike.exp
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * var keys = [
     *     new Aerospike.Key('test', 'demo', 'key1'),
     *     new Aerospike.Key('test', 'demo', 'key2'),
     *     new Aerospike.Key('test', 'demo', 'key3')
     * ]
     *
     *
     * ;(async () => {
     *     // Establishes a connection to the server
     *     let client = await Aerospike.connect(config);
     *
     *     // Place some records for demonstration
     *     await client.put(keys[0], {example: 30})
     *     await client.put(keys[1], {example: 35})
     *
     *     let results = await client.batchRemove(keys)
     *     results.forEach((result) => {
     *         switch (result.status) {
     *             case Aerospike.status.OK:
     *                 console.log("Record deleted")
     *                 break
     *             case Aerospike.status.ERR_RECORD_NOT_FOUND:
     *                 console.log("Record not found")
     *                 break
     *             default:
     *                 // error while reading record
     *                 console.log("Other error")
     *                 break
     *         }
     *     })
     *     // Close the connection to the server
     *     await client.close();
     * })();
     */
    public batchRemove<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], batchPolicy?: policy.BatchPolicy | null, batchRemovePolicy?: policy.BatchRemovePolicy | null): Promise<BatchResult<B>[]>;
    /**
     * @param keys - {@link Key} An array of keys, used to locate the records in the cluster.
     * @param callback - The function to call when
     * the command completes, with the results of the batched command.
     */
    public batchRemove<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], callback?: TypedCallback<BatchResult<B>[]>): void;
    /**
     * @param keys - {@link Key} An array of keys, used to locate the records in the cluster.
     * @param batchPolicy - The Batch Policy to use for this command.
     * @param callback - The function to call when
     * the command completes, with the results of the batched command.
     */
    public batchRemove<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], batchPolicy?: policy.BatchPolicy | null, callback?: TypedCallback<BatchResult<B>[]>): void;
    /**
     * @param keys - {@link Key} An array of keys, used to locate the records in the cluster.
     * @param batchPolicy - The Batch Policy to use for this command.
     * @param batchRemovePolicy Remove policy configuration parameters.
     * @param callback - The function to call when
     * the command completes, with the results of the batched command.
     */
    public batchRemove<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], batchPolicy?: policy.BatchPolicy | null, batchRemovePolicy?: policy.BatchRemovePolicy | null, callback?: TypedCallback<BatchResult<B>[]>): void;

    /**
     *
     * Reads a subset of bins for a batch of records from the database cluster.
     *
     * @param keys - An array of keys, used to locate the records in the cluster.
     * @param bins - An array of bin names for the bins to be returned for the given keys.
     * @param policy - The Batch Policy to use for this command.
     *
     * @returns {?Promise} - If no callback function is passed, the function
     * returns a Promise that resolves to the results of the batched command.
     *
     * @deprecated since v2.0 - use {@link Client#batchRead} instead.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const batchType = Aerospike.batchType
     * const exp = Aerospike.exp
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     batch : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * var keys = [
     *     new Aerospike.Key('test', 'demo', 'key1'),
     *     new Aerospike.Key('test', 'demo', 'key2'),
     *     new Aerospike.Key('test', 'demo', 'key3')
     * ]
     *
     * var bins = ['example', 'user']
     *
     * ;(async () => {
     *     // Establishes a connection to the server
     *     let client = await Aerospike.connect(config);
     *
     *     // Place some records for demonstration
     *     await client.put(keys[0], {example: 30, user: 'Doug', extra: 'unused'})
     *     await client.put(keys[1], {example: 35})
     *
     *     let results = await client.batchSelect(keys, bins)
     *     results.forEach((result) => {
     *         switch (result.status) {
     *             case Aerospike.status.OK:
     *                 console.log("Record found")
     *                 // Since the fourth record didn't specify bins to read,
     *                 // the fourth record will return no bins, eventhough the batchRead succeeded.
     *                 console.log(result.record.bins)
     *                 break
     *             case Aerospike.status.ERR_RECORD_NOT_FOUND:
     *                 console.log("Record not found")
     *                 break
     *             default:
     *                 // error while reading record
     *                 console.log("Other error")
     *                 break
     *         }
     *     })
     *     // Close the connection to the server
     *     await client.close();
     * })();
     */
    public batchSelect<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], bins: string[], policy?: policy.BatchPolicy): Promise<BatchSelectRecord<B>[]>;
    /**
     * @param keys - An array of keys, used to locate the records in the cluster.
     * @param bins - An array of bin names for the bins to be returned for the given keys.
     * @param callback - The function to call when
     * the command completes, with the results of the batched command.
     */
    public batchSelect<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], bins: string[], callback: TypedCallback<BatchSelectRecord<B>[]>): void;
    /**
     * @param keys - An array of keys, used to locate the records in the cluster.
     * @param bins - An array of bin names for the bins to be returned for the given keys.
     * @param policy - The Batch Policy to use for this command.
     * @param callback - The function to call when
     * the command completes, with the results of the batched command.
     */
    public batchSelect<B extends AerospikeBins = AerospikeBins>(keys: KeyOptions[], bins: string[], policy: policy.BatchPolicy, callback: TypedCallback<BatchSelectRecord<B>[]>): void;
    /**
    * Read/Write multiple records for specified batch keys in one batch call.
    *
    * This method allows different sub-commands for each key in the batch.
    * This method requires server >= 6.0.0.
    *
    * @param records - List of {@link BatchWriteRecord} instances which each contain keys and bins to retrieve.
    * @param policy - The Batch Policy to use for this command.
    *
    * @since v6.0.0
    *
    * @example
    *
    * const Aerospike = require('aerospike')
    * const batchType = Aerospike.batchType
    * const Key = Aerospike.Key
    * const op = Aerospike.operations
    *
    * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
    * var config = {
    *   hosts: '192.168.33.10:3000',
    *   // Timeouts disabled, latency dependent on server location. Configure as needed.
    *   policies: {
    *     batchParentWrite : new Aerospike.BatchPolicy({socketTimeout : 0, totalTimeout : 0}),
    *   }
    * }
    *
    * const batchRecords = [
    *     {
    *         type: batchType.BATCH_REMOVE,
    *         key: new Key("test", "demo", 'key1')
    *     },
    *     {
    *         type: batchType.BATCH_WRITE,
    *         key: new Key("test", "demo", 'key2'),
    *         ops: [
    *             op.write('example', 30),
    *             op.write('blob', Buffer.from('foo'))
    *         ],
    *         policy: new Aerospike.BatchWritePolicy({
    *             exists: Aerospike.policy.exists.IGNORE
    *         })
    *     },
    *     {
    *         type: batchType.BATCH_WRITE,
    *         key: new Key("test", "demo", 'key3'),
    *         ops: [
    *             op.write('example', 35),
    *             op.write('blob', Buffer.from('bar'))
    *         ],
    *         policy: new Aerospike.BatchWritePolicy({
    *             exists: Aerospike.policy.exists.IGNORE
    *         })
    *     }
    * ]
    *
    * const batchReadRecords = [
    *     {
    *         type: batchType.BATCH_READ,
    *         key: new Key("test", "demo", 'key1'),
    *         readAllBins: true
    *     },
    *     {
    *         type: batchType.BATCH_READ,
    *         key: new Key("test", "demo", 'key2'),
    *         readAllBins: true
    *     },
    *     {
    *         type: batchType.BATCH_READ,
    *         key: new Key("test", "demo", 'key3'),
    *         readAllBins: true
    *     }
    * ]
    *
    * ;(async () => {
    *     // Establishes a connection to the server
    *     let client = await Aerospike.connect(config);
    *
    *     // Place a record for demonstration
    *     await client.put(new Key("test", "demo", 'key1'), {example: 30, user: 'Doug', extra: 'unused'})
    *
    *     let results = await client.batchWrite(batchRecords)
    *     results.forEach((result) => {
    *         switch (result.status) {
    *             case Aerospike.status.OK:
    *                 console.log("Record found")
    *                 break
    *             case Aerospike.status.ERR_RECORD_NOT_FOUND:
    *                 console.log("Record not found")
    *                 break
    *             default:
    *                 // error while reading record
    *                 console.log("Other error")
    *                 break
    *         }
    *     })
    *
    *     results = await client.batchWrite(batchRecords)
    *     results.forEach((result) => {
    *         switch (result.status) {
    *             case Aerospike.status.OK:
    *                 console.log("Record found")
    *                 break
    *             case Aerospike.status.ERR_RECORD_NOT_FOUND:
    *                 console.log("Record not found")
    *                 break
    *             default:
    *                 // error while reading record
    *                 console.log("Other error")
    *                 break
    *         }
    *     })
    *     // Close the connection to the server
    *     await client.close();
    * })();
    */
    public batchWrite<B extends AerospikeBins = AerospikeBins>(records: BatchWriteRecord[], policy?: policy.BatchPolicy | null): Promise<BatchResult<B>[]>;
    /**
    * @param records - List of {@link BatchWriteRecord} instances which each contain keys and bins to retrieve.
    * @param callback - The function to call when the command completes, Includes the results of the batched command.
    */
    public batchWrite<B extends AerospikeBins = AerospikeBins>(records: BatchWriteRecord[], callback?: TypedCallback<BatchResult<B>[]>): void;
    /**
    * @param records - List of {@link BatchWriteRecord} instances which each contain keys and bins to retrieve.
    * @param policy - The Batch Policy to use for this command.
    * @param callback - The function to call when the command completes, Includes the results of the batched command.
    */
    public batchWrite<B extends AerospikeBins = AerospikeBins>(records: BatchWriteRecord[], policy?: policy.BatchPolicy, callback?: TypedCallback<BatchResult<B>[]>): void;
    /**
     *
     * Closes the client connection to the cluster.
     *
     * @param releaseEventLoop - Whether to release the event loop handle after the client is closed.  Default is `false`
     *
     * @see {@link !releaseEventLoop}
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     * Aerospike.connect(config)
     *   .then(client => {
     *     // client is ready to accept commands
     *     console.log("Connected. Now Closing Connection.")
     *     client.close()
     *   })
     *   .catch(error => {
      *    client.close()
     *     console.error('Failed to connect to cluster: %s', error.message)
     *   })
     */
    public close(releaseEventLoop?: boolean): void;
    /**
     * Establishes the connection to the cluster.
     *
     * @remarks
     *
     * Once the client is connected to at least one server node, it will start
     * polling each cluster node regularly to discover the current cluster status.
     * As new nodes are added to the cluster, or existing nodes are removed, the
     * client will establish or close down connections to these nodes. If the
     * client gets disconnected from the cluster, it will keep polling the last
     * known server endpoints, and will reconnect automatically if the connection
     * is reestablished.
     *
     * @param callback - The function to call once the
     * client connection has been established successfully and the client is ready
     * to accept commands.
     *
     * @return {?Promise} If no callback function is passed, the function returns
     * a Promise resolving to the connected client.
     *
     * @throws {AerospikeError} if event loop resources have already been released.
     * @throws {AerospikeError} if the client is closed. A closed client can't connect
     * again; create a new client. After a failed connect, the same client can retry.
     *
     * @see {@link Config#connTimeoutMs} - Initial host connection timeout in milliseconds.
     * @see {@link connect} - Initial host connection timeout in milliseconds.
     * @see {@link releaseEventLoop}
     *
     * @example <caption>A connection established using callback function.</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     * Aerospike.connect(config, (error, client) => {
     *   if (error) {
     *     console.error('Failed to connect to cluster: %s', error.message)
     *     process.exit()
     *   } else {
     *     // client is ready to accept commands
     *     console.log("Connected. Now closing connection.")
     *     client.close()
     *   }
     * })
     */
    public connect(callback?: TypedCallback<Client>): Promise<Client>;
    /**
     * Returns a deserialized CDT Context
     *
     * @param serializedContext - base64 serialized {link cdt.Context}
     *
     * @return Deserialized CDT Context
     *
     * @see {@link contextFromBase64} for a usage example.
     *
     * @since v5.6.0
     *
     */
    public contextFromBase64(serializedContext: string): cdt.Context;
    /**
     * Returns a serialized CDT Context
     *
     * @param context - {@link cdt.Context}
     *
     * @return serialized context - base64 representation of the CDT Context
     *
     * @since v5.6.0
     *
     * @example <caption>How to use CDT context serialization</caption>
     *
     * const Aerospike = require('aerospike');
     * const Context = Aerospike.cdt.Context
     * // Define host configuration
     * let config = {
     *   hosts: '192.168.33.10:3000',
     *   policies: {
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     *
     *
     * Aerospike.connect(config, async (error, client) => {
     *   // Create a context
     *   let context = new Context().addMapKey('nested')
     *
     *   // Create keys for records to be written
     *   let recordKey = new Aerospike.Key('test', 'demo', 'record')
     *   let contextKey = new Aerospike.Key('test', 'demo', 'context')
     *
     *   // Put record with a CDT
     *   await client.put(recordKey, {exampleBin: {nested: {food: 'blueberry', drink: 'koolaid'}}})
     *
     *   // Test the context with client.operate()
     *   var ops = [
     *     Aerospike.maps.getByKey('exampleBin', 'food', Aerospike.maps.returnType.KEY_VALUE).withContext(context)
     *   ]
     *   let results = await client.operate(recordKey, ops)
     *   console.log(results.bins.exampleBin) // [ 'food', 'blueberry' ]
     *
     *   // Serialize CDT Context
     *   let serializedContext = client.contextToBase64(context)
     *
     *   // Put record with bin containing the serialized record
     *   await client.put(contextKey, {context: serializedContext})
     *
     *   // Get context when needed for command
     *   let contextRecord = await client.get(contextKey)
     *
     *   // Deserialize CDT Context
     *   context = client.contextFromBase64(contextRecord.bins.context)
     *
     *   // Test the context with client.operate()
     *   ops = [
     *     Aerospike.maps.getByKey('exampleBin', 'food', Aerospike.maps.returnType.KEY_VALUE).withContext(context)
     *   ]
     *   results = await client.operate(recordKey, ops)
     *   console.log(results.bins.exampleBin) // [ 'food', 'blueberry' ]
     *
     *   // Close the client
     *   client.close()
     * })
     */
    public contextToBase64(context: cdt.Context): string;
    /**
     * Creates an index on blob data.
     *
     * This is a short-hand for calling {@link Client#createIndex}
     * with the <code>datatype</code> option set to <code>Aerospike.indexDataType.BLOB</code>.
     *
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns {?Promise} - A Promise that will resolve to an {@link IndexJob} instance.
     *
     * @see {@link Client#createIndex}
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *
     *   var binName = 'location'
     *   var indexName = 'locationIndex'
     *   var options = { ns: 'test',
     *                   set: 'demo',
     *                   bin: binName,
     *                   index: indexName }
     *
     *   client.createBlobIndex(options, function (error) {
     *     if (error) throw error
     *     console.info('SI %s on %s was created successfully', indexName, binName)
     *     client.close()
     *   })
     * })
     */
    public createBlobIndex(options: IndexOptions, policy?: policy.InfoPolicy | null): Promise<IndexJob>;
    /**
     * @param options - Options for creating the index.
     * @param callback - The function to call when the command completes.
     */
    public createBlobIndex(options: IndexOptions, callback: TypedCallback<IndexJob>): void;
    /**
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when the command completes.
     */
    public createBlobIndex(options: IndexOptions, policy: policy.InfoPolicy | null, callback: TypedCallback<IndexJob>): void;
    /**
     * Creates an expression index on blob data.
     *
     * This is a short-hand for calling {@link Client#createIndex}
     * with the <code>datatype</code> option set to <code>Aerospike.indexDataType.BLOB</code>.
     *
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns {?Promise} - A Promise that will resolve to an {@link IndexJob} instance.
     *
     * @see {@link Client#createIndex}
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *
     *   var binName = 'location'
     *   var exp = Aerospike.exp.binBlob(binName)
     *   var indexName = 'locationIndex'
     *   var options = { ns: 'test',
     *                   set: 'demo',
     *                   exp: exp,
     *                   index: indexName }
     *
     *   client.createBlobIndex(options, function (error) {
     *     if (error) throw error
     *     console.info('SI %s on %s was created successfully', indexName, binName)
     *     client.close()
     *   })
     * })
     */
    public createExpBlobIndex(options: IndexOptions, policy?: policy.InfoPolicy | null): Promise<IndexJob>;
    /**
     * @param options - Options for creating the index.
     * @param callback - The function to call when the command completes.
     */
    public createExpBlobIndex(options: IndexOptions, callback: TypedCallback<IndexJob>): void;
    /**
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when the command completes.
     */
    public createExpBlobIndex(options: IndexOptions, policy: policy.InfoPolicy | null, callback: TypedCallback<IndexJob>): void;
    /**
     *
     * Creates an expression index.
     *
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns A Promise that will resolve to an {@link IndexJob} instance.
     *
     * @see {@link createIndex} for more info on secondary indexes.
     * 
     * @see {@link indexType} for enumeration of supported index types.
     * @see {@link indexDataType} for enumeration of supported data types.
     * @see {@link IndexJob}
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const Context = Aerospike.cdt.Context
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *
     *   // create index over user's recent locations
     *   let namespace = 'test'
     *   let set = 'demo'
     *   let binName = 'rloc' // recent locations
     *   let exp = Aerospike.exp.binList(binName)
     *   let indexName = 'recentLocationsIdx'
     *   let indexType = Aerospike.indexType.LIST
     *   let dataType = Aerospike.indexDataType.GEO2DSPHERE
     *   let options = { ns: namespace,
     *                   set: set,
     *                   exp: exp,
     *                   index: indexName,
     *                   type: indexType,
     *                   datatype: dataType,
     *                   context: context }
     *
     *   let policy = new Aerospike.InfoPolicy({ timeout: 100 })
     *
     *   client.createIndex(options, policy, (error, job) => {
     *     if (error) throw error
     *
     *     // wait for index creation to complete
     *     var pollInterval = 100
     *     job.waitUntilDone(pollInterval, (error) => {
     *       if (error) throw error
     *       console.info('SI %s on %s was created successfully', indexName, binName)
     *       client.close()
     *     })
     *   })
     * })
     */
    public createExpIndex(options: IndexOptions, policy?: policy.InfoPolicy | null): Promise<IndexJob>;
    /**
     * @param options - Options for creating the index.
     * @param callback - The function to call when the command completes.
     */
    public createExpIndex(options: IndexOptions, callback: TypedCallback<IndexJob>): void;
    /**
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when the command completes.
     */
    public createExpIndex(options: IndexOptions, policy: policy.InfoPolicy | null, callback: TypedCallback<IndexJob>): void;
    /**
     * Creates an expression index on integer data.
     *
     * @remarks This is a short-hand for calling {@link Client#createIndex}
     * with the <code>datatype</code> option set to <code>Aerospike.indexDataType.INTEGER</code>.
     *
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns {?Promise} - A Promise that will resolve to an {@link IndexJob} instance.
     *
     * @see {@link Client#createIndex}
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *
     *   var binName = 'age'
     *   var exp = Aerospike.exp.binInt(binName)
     *   var indexName = 'ageIndex'
     *   var options = { ns: 'test',
     *                   set: 'demo',
     *                   exp: exp,
     *                   index: indexName }
     *
     *   client.createIntegerIndex(options, function (error) {
     *     if (error) throw error
     *     console.info('SI %s on %s was created successfully', indexName, binName)
     *     client.close()
     *   })
     * })
     */
    public createExpIntegerIndex(options: IndexOptions, policy?: policy.InfoPolicy | null): Promise<IndexJob>;
    /**
     * @param options - Options for creating the index.
     * @param callback - The function to call when the command completes.
     *
     * @returns {?Promise} - A Promise that will resolve to an {@link IndexJob} instance.
     */
    public createExpIntegerIndex(options: IndexOptions, callback: TypedCallback<IndexJob>): void;
    /**
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when the command completes.
     *
     * @returns {?Promise} - A Promise that will resolve to an {@link IndexJob} instance.
     */
    public createExpIntegerIndex(options: IndexOptions, policy: policy.InfoPolicy | null, callback: TypedCallback<IndexJob>): void;
    /**
     * Creates an expression index on string data.
     *
     * @remarks This is a short-hand for calling {@link Client#createIndex}
     * with the <code>datatype</code> option set to <code>Aerospike.indexDataType.STRING</code>.
     *
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns {?Promise} - A Promise that will resolve to an {@link IndexJob} instance.
     *
     * @see {@link Client#createIndex}
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *
     *   var binName = 'name'
     *   var exp = Aerospike.exp.binStr(binName)
     *   var indexName = 'nameIndex'
     *   var options = { ns: 'test',
     *                   set: 'demo',
     *                   exp: exp,
     *                   index: indexName }
     *
     *   client.createStringIndex(options, function (error) {
     *     if (error) throw error
     *     console.info('SI %s on %s was created successfully', indexName, binName)
     *     client.close()
     *   })
     * })
     */
    public createExpStringIndex(options: IndexOptions, policy?: policy.InfoPolicy): Promise<IndexJob>;
    /**
     * @param options - Options for creating the index.
     * @param callback - The function to call when the command completes.
     */
    public createExpStringIndex(options: IndexOptions, callback: TypedCallback<IndexJob>): void;
    /**
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when the command completes.
     */
    public createExpStringIndex(options: IndexOptions, policy: policy.InfoPolicy, callback: TypedCallback<IndexJob>): void;
    /**
     * Creates an expression index on geospatial data.
     *
     * @remarks This is a short-hand for calling {@link Client#createIndex}
     * with the <code>datatype</code> option set to <code>Aerospike.indexDataType.GEO2DSPHERE</code>.
     *
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns {?Promise} - A Promise that will resolve to an {@link IndexJob} instance.
     *
     * @see {@link Client#createIndex}
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *
     *   var binName = 'location'
     *   var exp = Aerospike.exp.binGeo(binName)
     *   var indexName = 'locationIndex'
     *   var options = { ns: 'test',
     *                   set: 'demo',
     *                   bin: binName,
     *                   index: indexName }
     *
     *   client.createGeo2DSphereIndex(options, function (error) {
     *     if (error) throw error
     *     console.info('SI %s on %s was created successfully', indexName, binName)
     *     client.close()
     *   })
     * })
     */
    public createExpGeo2DSphereIndex(options: IndexOptions, policy?: policy.InfoPolicy): Promise<IndexJob>;
    /**
     * @param options - Options for creating the index.
     * @param callback - The function to call when the command completes.
     */
    public createExpGeo2DSphereIndex(options: IndexOptions, callback: TypedCallback<IndexJob>): void;
    /**
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when the command completes.
     */
    public createExpGeo2DSphereIndex(options: IndexOptions, policy: policy.InfoPolicy, callback: TypedCallback<IndexJob>): void;
    /**
     *
     * Creates a index (Secondary index).
     *
     * @remarks
     *
     * Calling the <code>createIndex</code> method issues an
     * index create command to the Aerospike cluster and returns immediately. To
     * verify that the index has been created and populated with all the data use
     * the {@link IndexJob} instance returned by the callback.
     *
     * See {@link indexDataType} for supported index data types.
     *
     * ##### String Indexes
     *
     * A string index allows for equality lookups. An equality lookup means that if
     * you query for an indexed bin with value "abc", then only records containing
     * bins with "abc" will be returned.
     *
     * ##### Integer Indexes
     *
     * An integer index allows for either equality or range lookups. An equality
     * lookup means that if you query for an indexed bin with value 123, then only
     * records containing bins with the value 123 will be returned. A range lookup
     * means that if you can query bins within a range. So, if your range is
     * (1...100), then all records containing a value in that range will be
     * returned.
     *
     * ##### Geo 2D Sphere Indexes
     *
     * A geo 2d sphere index allows either "contains" or "within" lookups. A
     * "contains" lookup means that if you query for an indexed bin with GeoJSON
     * point element, then only records containing bins with a GeoJSON element
     * containing that point will be returned. A "within" lookup means that if you
     * query for an indexed bin with a GeoJSON polygon element, then all records
     * containing bins with a GeoJSON element wholly contained within that polygon
     * will be returned.
     *
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns A Promise that will resolve to an {@link IndexJob} instance.
     *
     * @see {@link indexType} for enumeration of supported index types.
     * @see {@link indexDataType} for enumeration of supported data types.
     * @see {@link IndexJob}
     *
     * @since v2.0
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const Context = Aerospike.cdt.Context
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *
     *   // create index over user's recent locations
     *   let namespace = 'test'
     *   let set = 'demo'
     *   let binName = 'rloc' // recent locations
     *   let indexName = 'recentLocationsIdx'
     *   let indexType = Aerospike.indexType.LIST
     *   let dataType = Aerospike.indexDataType.GEO2DSPHERE
     *   let context = new Context().addListIndex(0)
     *   let options = { ns: namespace,
     *                   set: set,
     *                   bin: binName,
     *                   index: indexName,
     *                   type: indexType,
     *                   datatype: dataType,
     *                   context: context }
     *
     *   let policy = new Aerospike.InfoPolicy({ timeout: 100 })
     *
     *   client.createIndex(options, policy, (error, job) => {
     *     if (error) throw error
     *
     *     // wait for index creation to complete
     *     var pollInterval = 100
     *     job.waitUntilDone(pollInterval, (error) => {
     *       if (error) throw error
     *       console.info('SI %s on %s was created successfully', indexName, binName)
     *       client.close()
     *     })
     *   })
     * })
     */
    public createIndex(options: IndexOptions, policy?: policy.InfoPolicy | null): Promise<IndexJob>;
    /**
     * @param options - Options for creating the index.
     * @param callback - The function to call when the command completes.
     */
    public createIndex(options: IndexOptions, callback: TypedCallback<IndexJob>): void;
    /**
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when the command completes.
     */
    public createIndex(options: IndexOptions, policy: policy.InfoPolicy | null, callback: TypedCallback<IndexJob>): void;
    /**
     * Creates an index on integer data.
     *
     * @remarks This is a short-hand for calling {@link Client#createIndex}
     * with the <code>datatype</code> option set to <code>Aerospike.indexDataType.INTEGER</code>.
     *
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns {?Promise} - A Promise that will resolve to an {@link IndexJob} instance.
     *
     * @see {@link Client#createIndex}
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *
     *   var binName = 'age'
     *   var indexName = 'ageIndex'
     *   var options = { ns: 'test',
     *                   set: 'demo',
     *                   bin: binName,
     *                   index: indexName }
     *
     *   client.createIntegerIndex(options, function (error) {
     *     if (error) throw error
     *     console.info('SI %s on %s was created successfully', indexName, binName)
     *     client.close()
     *   })
     * })
     */
    public createIntegerIndex(options: IndexOptions, policy?: policy.InfoPolicy | null): Promise<IndexJob>;
    /**
     * @param options - Options for creating the index.
     * @param callback - The function to call when the command completes.
     *
     * @returns {?Promise} - A Promise that will resolve to an {@link IndexJob} instance.
     */
    public createIntegerIndex(options: IndexOptions, callback: TypedCallback<IndexJob>): void;
    /**
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when the command completes.
     *
     * @returns {?Promise} - A Promise that will resolve to an {@link IndexJob} instance.
     */
    public createIntegerIndex(options: IndexOptions, policy: policy.InfoPolicy | null, callback: TypedCallback<IndexJob>): void;
    /**
     * Creates an index on string data.
     *
     * @remarks This is a short-hand for calling {@link Client#createIndex}
     * with the <code>datatype</code> option set to <code>Aerospike.indexDataType.STRING</code>.
     *
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns {?Promise} - A Promise that will resolve to an {@link IndexJob} instance.
     *
     * @see {@link Client#createIndex}
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *
     *   var binName = 'name'
     *   var indexName = 'nameIndex'
     *   var options = { ns: 'test',
     *                   set: 'demo',
     *                   bin: binName,
     *                   index: indexName }
     *
     *   client.createStringIndex(options, function (error) {
     *     if (error) throw error
     *     console.info('SI %s on %s was created successfully', indexName, binName)
     *     client.close()
     *   })
     * })
     */
    public createStringIndex(options: IndexOptions, policy?: policy.InfoPolicy): Promise<IndexJob>;
    /**
     * @param options - Options for creating the index.
     * @param callback - The function to call when the command completes.
     */
    public createStringIndex(options: IndexOptions, callback: TypedCallback<IndexJob>): void;
    /**
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when the command completes.
     */
    public createStringIndex(options: IndexOptions, policy: policy.InfoPolicy, callback: TypedCallback<IndexJob>): void;
    /**
     * Creates an index on geospatial data.
     *
     * @remarks This is a short-hand for calling {@link Client#createIndex}
     * with the <code>datatype</code> option set to <code>Aerospike.indexDataType.GEO2DSPHERE</code>.
     *
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns {?Promise} - A Promise that will resolve to an {@link IndexJob} instance.
     *
     * @see {@link Client#createIndex}
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *
     *   var binName = 'location'
     *   var indexName = 'locationIndex'
     *   var options = { ns: 'test',
     *                   set: 'demo',
     *                   bin: binName,
     *                   index: indexName }
     *
     *   client.createGeo2DSphereIndex(options, function (error) {
     *     if (error) throw error
     *     console.info('SI %s on %s was created successfully', indexName, binName)
     *     client.close()
     *   })
     * })
     */
    public createGeo2DSphereIndex(options: IndexOptions, policy?: policy.InfoPolicy): Promise<IndexJob>;
    /**
     * @param options - Options for creating the index.
     * @param callback - The function to call when the command completes.
     */
    public createGeo2DSphereIndex(options: IndexOptions, callback: TypedCallback<IndexJob>): void;
    /**
     * @param options - Options for creating the index.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when the command completes.
     */
    public createGeo2DSphereIndex(options: IndexOptions, policy: policy.InfoPolicy, callback: TypedCallback<IndexJob>): void;
    /**
     *
     * Applies a User Defined Function (UDF) on a record in the database.
     * 
     * @remarks Use this function to apply a
     * <a href="http://www.aerospike.com/docs/guide/record_udf.html">&uArr;Record UDF</a>
     * on a single record and return the result of the UDF function call. Record
     * UDFs can be used to augment both read and write behavior.
     *
     * For additional information please refer to the section on
     * <a href="https://www.aerospike.com/docs/udf/developing_record_udfs.html">&uArr;Developing Record UDFs</a>
     * in the Aerospike technical documentation.
     *
     * @param key - The key, used to locate the record in the cluster.
     * @param udfArgs - Parameters used to specify which UDF function to execute.
     * @param policy - The Apply Policy to use for this command.
     *
     * @returns {?Promise} A Promise that resolves to the value returned by the UDF.
     *
     * @since v2.0
     *
     * @see {@link Client#udfRegister} to register a UDF module to use with <code>apply()</code>.
     * @see {@link Query#background} and {@link Scan#background} to apply a Record UDF function to multiple records instead.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * const config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     apply : new Aerospike.ApplyPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * var key = new Aerospike.Key('test', 'demo', 'value')
     *
     * var udfArgs = {
     *   module: 'my_udf_module',
     *   funcname: 'my_udf_function',
     *   args: ['abc', 123, 4.5]
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *   client.apply(key, udfArgs, (error, result) => {
     *     if (error) throw error
     *
     *     console.log('Result of calling my_udf_function:', result)
     *   })
     * })
     */
    public apply<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, udfArgs: UDF, policy?: policy.ApplyPolicy | null): Promise<AerospikeRecord<B>>;
    /**
     * @param key - The key, used to locate the record in the cluster.
     * @param udfArgs - Parameters used to specify which UDF function to execute.
     * @param callback - This function will be called with the
     * result returned by the Record UDF function call.
     */
    public apply<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, udfArgs: UDF, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * @param key - The key, used to locate the record in the cluster.
     * @param udfArgs - Parameters used to specify which UDF function to execute.
     * @param policy - The Apply Policy to use for this command.
     * @param callback - This function will be called with the
     * result returned by the Record UDF function call.
     */
    public apply<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, udfArgs: UDF, policy: policy.ApplyPolicy | null, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     *
     * @param transaction - {@link Transaction} instance.
     * @param callback - This function will be called with the
     * result returned by the abort function call.
     *
     *
     * @since v6.0.0
     *
     *
     * @example <caption>Abort a transaction.</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *    }
     * }
     *
     * let key1 = new Aerospike.Key('test', 'demo', 'myKey')
     * let key2 = new Aerospike.Key('test', 'demo', 'myKey')
     *
     * let record1 = {abc: 123}
     * let record2 = {def: 456}
     *
     * ;(async () => {
     *   let client = await Aerospike.connect(config)
     *
     *   const policy = {
     *        txn: tran
     *    }
     *
     *    await client.put(key4, record2, meta, policy)
     *
     *    const policyRead = {
     *        txn: tran
     *    }
     *
     *    let get_result = await client.get(key1, policy) // Will reflect the new value recently put.
     *
     *    await client.put(key2, record2, meta, policy)
     *
     *    let result = await client.abort(tran)
     *
     *    get_result = await client.get(key4) // Will reset to the value present before transaction started.
     *
     *    get_result = await client.get(key5) // Will reset to the value present before transaction started.
     *
     *    await client.close()
     * })();
     */
    public abort(transaction: Transaction, callback: Function): void;
    /**
     *
     * @param transaction - {@link Transaction} instance.
     *
     * @returns A Promise that resolves to the value returned by abort.
     *
     */
    public abort(transaction: Transaction): Promise< typeof Transaction.abortStatus[keyof typeof Transaction.abortStatus]>;
    /**
     *
     * @param transaction - {@link Transaction} instance.
     * @param callback - This function will be called with the
     * result returned by the commit function call.
     *
     *
     * @since v6.0.0
     *
     *
     * @example <caption>Commit a simple transaction.</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *    }
     * }
     *
     * let bins = {
     *   int: 123,
     *   double: 3.1415,
     *   string: 'xyz',
     *   bytes: Buffer.from('hello world!'),
     *   list: [1, 2, 3],
     *   map: {num: 123, str: 'abc', list: ['a', 'b', 'c']}
     * }
     * let meta = {
     *   ttl: 386400 // 1 day
     * }
     * let key1 = new Aerospike.Key('test', 'demo', 'myKey1')
     * let key2 = new Aerospike.Key('test', 'demo', 'myKey2')
     *
     * let policy = {
     *   txn: tran
     * };
     * ;(async () => {
     *    let client = await Aerospike.connect(config)

     *    let tran = new Aerospike.Transaction()
     *

     *
     *    await client.put(key1, bins, meta, policy)
     *    await client.put(key2, bins, meta, policy)
     *    let get_result = await client.get(key1, policy)
     *
     *    let result = await client.commit(tran)
     *    await client.close()
     * })();
     */
    public commit(transaction: Transaction, callback: Function): void;
    /**
     *
     * @param transaction - {@link Transaction} instance.
     *
     * @returns A Promise that resolves to the {@link Transaction.commitStatus} returned by commit.
     *
     * })();
     */
    public commit(transaction: Transaction): Promise< typeof Transaction.commitStatus[keyof typeof Transaction.commitStatus]>;
    /**
     * Disable extended periodic cluster and node latency metrics.
     * 
     * @returns A Promise that resolves to void.
     * 
     * @example <caption>disabling metrics</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     * 
     * 
     * ;(async () => {
     *    let client = await Aerospike.connect(config)
     *
     *    await client.enableMetrics()
     * 
     *    await client.disableMetrics()
     * 
     *    
     *    await client.close()
     * })();
     */
    public disableMetrics(): Promise<void>;
    /**
     * Disable extended periodic cluster and node latency metrics.
     * 
     * @param callback - This function will be called with the
     * result returned by the disableMetrics call.
     */
    public disableMetrics(callback: Function): void;
    /**
     * Reads the client's metrics once, on demand.
     *
     * It needs no metrics listener and works while metrics are disabled:
     * command counters and latencies then keep their last values, and
     * connection counts can still change. Each call returns a new object, and
     * reading does not reset counters or clear the departed nodes.
     *
     * @returns A Promise that resolves to the snapshot, or to `undefined`
     * once the client is closed. It is rejected before the client has
     * connected.
     *
     * @example
     *
     * const snapshot = await client.metricsSnapshot()
     * if (snapshot) {
     *   console.log(snapshot.timestamp, snapshot.nodes.length)
     * }
     */
    public metricsSnapshot(): Promise<MetricsSnapshot | undefined>;
    /**
     *
     * Enable extended periodic cluster and node latency metrics.
     * 
     * @returns A Promise that resolves to void.
     *
     * @example <caption>using the default metrics writer</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     * 
     * 
     * ;(async () => {
     *    let client = await Aerospike.connect(config)
     *
     *    client.enableMetrics()
     * 
     *    client.disableMetrics()
     * 
     *    
     *    await client.close()
     * })();
     *
     * @example <caption>using custom listener callbacks.</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     * 
     * 
     * function enableListener() {
     *   console.log("Metrics Enabled")
     *   return
     * }
     * 
     * function snapshotListener(cluster: Cluster) {
     *   console.log(Cluster.clusterName)
     *   return
     * }
     * 
     * function nodeCloseListener(node: Node) {
     *   console.log(node.conns)
     *   return
     * }
     * 
     * function disableListener(cluster: Cluster) {
     *   console.log("Metrics Disabled")
     *   return
     * }
     * 
     * ;(async () => {
     *    let client = await Aerospike.connect(config)
     *
     *    let listeners: MetricsListeners = new Aerospike.MetricsListeners({
     *        enableListener,
     *        disableListener,
     *        nodeCloseListener,
     *        snapshotListener
     *      }
     *    )
     *
     *
     *    let policy: MetricsPolicy = new MetricsPolicy({
     *        metricsListeners: listeners,
     *        reportDir: metricsLogFolder,
     *        reportSizeLimit: 1000,
     *        interval: 2,
     *        latencyColumns: 5,
     *        latencyShift: 2,
     *        appId: "ecentral"
     *        labels: {"size": "large", "fit": "regular"}
     *      }
     *    )
     * 
     *    await client.enableMetrics(policy)
     *
     * 
     *    await client.disableMetrics()
     * 
     *    // All listeners are fired asynchronously
     *    // If you need the enableListener or disableListener to fire immediately, yield control of the event loop.
     *    await new Promise(r => setTimeout(r, 0));
     *    
     *    await client.close()
     */
    public enableMetrics(): Promise<void>;
    /**
     *
     * Enable extended periodic cluster and node latency metrics.
     * 
     * @param callback - This function will be called with the
     * result returned by the enableMetrics call.
     * 
     */
    public enableMetrics(callback: Function): void;
    /**
     *
     * Enable extended periodic cluster and node latency metrics.
     * 
     * @param policy - {@link policy.MetricsPolicy} instance.
     * 
     * @returns A Promise that resolves to void.
     *
     */
    public enableMetrics(policy: MetricsPolicy): Promise<void>;
    /**
     *
     * Enable extended periodic cluster and node latency metrics.
     * 
     * @param policy - {@link policy.MetricsPolicy} instance.
     * @param callback - This function will be called with the
     * result returned by the abort function call.
     * 
     */
    public enableMetrics(policy: MetricsPolicy, callback: Function): void;
    /**
     * Checks the existance of a record in the database cluster.
     *
     * @param key - The key of the record to check for existance.
     * @param policy - The Read Policy to use for this command.
     *
     * @returns {?Promise} A Promise that resolves to <code>true</code> if the record exists or
     * <code>false</code> otherwise.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   policies: {
     *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * let key = new Aerospike.Key('test', 'demo', 'key1')
     * Aerospike.connect(config)
     *   .then(client => {
     *     return client.exists(key)
     *       .then(exists => console.info('Key "%s" exists: %s', key.key, exists))
     *       .then(() => client.close())
     *       .catch(error => {
     *         console.error('Error checking existance of key:', error)
     *         client.close()
     *       })
     *   })
     *   .catch(error => {
     *     console.error('Error connecting to cluster:', error)
     *   })
     */
    public exists(key: KeyOptions, policy?: policy.ReadPolicy | null): Promise<boolean>;
    /**
     * @param key - The key of the record to check for existance.
     * @param callback - The function to call when the
     * command completes; the passed value is <code>true</code> if the record
     * exists or <code>false</code> otherwise.
     */
    public exists(key: KeyOptions, callback: TypedCallback<boolean>): void;
    /**
     * @param key - The key of the record to check for existance.
     * @param policy - The Read Policy to use for this command.
     * @param callback - The function to call when the
     * command completes; the passed value is <code>true</code> if the record
     * exists or <code>false</code> otherwise.
     */
    public exists(key: KeyOptions, policy: policy.ReadPolicy | null, callback: TypedCallback<boolean>): void;
    /**
     * Checks the existance of a record in the database cluster.
     *
     * @param key - The key of the record to check for existance.
     * @param policy - The Read Policy to use for this command.
     *
     * @returns A Promise that resolves to an {@link AerospikeRecord} containing no bins and a {@link RecordMetadata} object.
     * If the metadata contains data, the record exists. If the metadata contains null values, then the record does not exist.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   policies: {
     *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * let key = new Aerospike.Key('test', 'demo', 'key1')
     * Aerospike.connect(config)
     *   .then(client => {
     *     return client.exists(key)
     *       .then(exists => console.info('Key "%s" exists: %s', key.key, exists))
     *       .then(() => client.close())
     *       .catch(error => {
     *         console.error('Error checking existance of key:', error)
     *         client.close()
     *       })
     *   })
     *   .catch(error => {
     *     console.error('Error connecting to cluster:', error)
     *   })
     */
    public existsWithMetadata(key: KeyOptions, policy?: policy.ReadPolicy): Promise<AerospikeRecord>;
    /**
     * @param key - The key of the record to check for existance.
     * @param callback - The function to call when the
     * command completes; An {@link AerospikeRecord} will be passed to the callback, containing no bins and a {@link RecordMetadata} object.
     * If the metadata contains data, the record exists. If the metadata contains null values, then the record does not exist.
     */
    public existsWithMetadata(key: KeyOptions, callback: TypedCallback<AerospikeRecord>): void;
    /**
     * @param key - The key of the record to check for existance.
     * @param policy - The Read Policy to use for this command.
     * @param callback - The function to call when the
     * command completes; An {@link AerospikeRecord} will be passed to the callback, containing no bins and a {@link RecordMetadata} object.
     * If the metadata contains data, the record exists. If the metadata contains null values, then the record does not exist.
     */
    public existsWithMetadata(key: KeyOptions, policy: policy.ReadPolicy, callback: TypedCallback<AerospikeRecord>): void;
    /**
     * Returns a serialized expression
     *
     * @param expression - {@link AerospikeExp}
     *
     * @return serialized expression - base64 representation of the expression
     *
     * @since v6.4.0
     *
     * @example
     * 
     * const expression = Aerospike.exp.eq(exp.binInt('i'), exp.int(37))
     * 
     * const base64_expression = client.expressionToBase64(expression)
     *
     */
    public expressionToBase64(expression: AerospikeExp): string;
    /**
     * Using the key provided, reads a record from the database cluster.
     *
     * @param key - The key used to locate the record in the cluster.
     * @param policy - The Read Policy to use for this command.
     *
     * @returns A <code>Promise</code> that resolves to a {@link Record}.
     *
     * @example
     * const Aerospike = require('aerospike')
     * var key = new Aerospike.Key('test', 'demo', 'key1')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   policies: {
     *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *   client.get(key, (error, record) => {
     *     if (error) throw error
     *     console.log(record)
     *     client.close()
     *   })
     * })
     *
     */
    public get<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, policy?: policy.ReadPolicy): Promise<AerospikeRecord<B>>;
    /**
     * @param key - The key used to locate the record in the cluster.
     * @param callback - The function to call when the
     * command completes with the results of the command; if no callback
     * function is provided, the method returns a <code>Promise<code> instead.
     */
    public get<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * @param key - The key used to locate the record in the cluster.
     * @param policy - The Read Policy to use for this command.
     * @param callback - The function to call when the
     * command completes with the results of the command; if no callback
     * function is provided, the method returns a <code>Promise<code> instead.
     */
    public get<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, policy: policy.ReadPolicy, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * Removes the specified index.
     *
     * @param namespace - The namespace on which the index was created.
     * @param index - The name of the index.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns {?Promise} A <code>Promise</code> that resolves once the command completes.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     * Aerospike.connect(config, (error, client) => {
     *   client.indexRemove('location', 'locationIndex', (error) => {
     *     if (error) throw error
     *     client.close()
     *   })
     * })
     */
    public indexRemove(namespace: string, index: string, policy?: policy.InfoPolicy | null): Promise<void>;
    /**
     * @param namespace - The namespace on which the index was created.
     * @param index - The name of the index.
     * @param callback - The function to call when the
     * command completes with the result of the command.
     */
    public indexRemove(namespace: string, index: string, callback: TypedCallback<void>): void;
    /**
     * @param namespace - The namespace on which the index was created.
     * @param index - The name of the index.
     * @param policy - The Info Policy to use for this k.
     * @param callback - The function to call when the
     * command completes with the result of the command.
     */
    public indexRemove(namespace: string, index: string, policy: policy.InfoPolicy | null, callback: TypedCallback<void>): void;
    /**
     * Sends an info query to a specific cluster node.
     *
     * @remarks The <code>request</code> parameter is a string representing an
     * info request. If it is not specified, a default set of info values will be
     * returned.
     *
     * Please refer to the
     * <a href="http://www.aerospike.com/docs/reference/info">Info Command Reference</a>
     * for a list of all available info commands.
     *
     * @param request - The info request to send.
     * @param host - See {@link Host}. The address of the cluster host to send the request to.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns A <code>Promise</code> that resolves to an info result string.

     * @see <a href="http://www.aerospike.com/docs/reference/info" title="Info Command Reference">&uArr;Info Command Reference</a>
     *
     * @deprecated since v3.11.0 - use {@link Client#infoNode} or {@link Client#infoAny} instead.
     *
     * @example <caption>Sending a 'statistics' info query to a single host</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *   client.info('statistics', {addr: '192.168.33.10', port: 3000}, (error, response) => {
     *     if (error) throw error
     *     console.log(response)
     *     client.close()
     *   })
     * })
     *
     */
    public info(request: string, host: Host | string, policy?: policy.InfoPolicy | null): Promise<string>;
    /**
     * @param request - The info request to send.
     * @param host - See {@link Host}. The address of the cluster host to send the request to.
     * @param callback - The function to call when an info response from a cluster host is received.
     */
    public info(request: string | undefined, host: Host | string, callback: TypedCallback<string>): void;
    /**
     * @param request - The info request to send.
     * @param host - See {@link Host}. The address of the cluster host to send the request to.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when an info response from a cluster host is received.
     */
    public info(request: string | undefined, host: Host | string, policy: policy.InfoPolicy | null, callback: TypedCallback<string>): void;
    /**
     * Sends an info query to a single, randomly selected cluster node.
     *
     * @remarks The <code>request</code> parameter is a string representing an
     * info request. If it is not specified, a default set of info values will be
     * returned.
     *
     * @param request - The info request to send.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns A <code>Promise</code> that resolves to an info result string.
     *
     * @see <a href="http://www.aerospike.com/docs/reference/info" title="Info Command Reference">&uArr;Info Command Reference</a>
     *
     * @since v2.4.0
     *
     * @example <caption>Sending 'statistics' info command to random cluster node</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *   client.infoAny('statistics', (error, response) => {
     *     if (error) throw error
     *     console.log(response)
     *     client.close()
     *   })
     * })
     *
     */
    public infoAny(request?: string | undefined, policy?: policy.InfoPolicy | null): Promise<string>;
    /**
     * @param callback - The function to call once the node
     * returns the response to the info command; if no callback function is
     * provided, the method returns a <code>Promise<code> instead.
     */
    public infoAny(callback: TypedCallback<string>): void;
    /**
     * @param request - The info request to send.
     * @param callback - The function to call once the node
     * returns the response to the info command; if no callback function is
     * provided, the method returns a <code>Promise<code> instead.
     */
    public infoAny(request?: string | undefined, callback?: TypedCallback<string>): void;
    /**
     * @param request - The info request to send.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call once the node
     * returns the response to the info command; if no callback function is
     * provided, the method returns a <code>Promise<code> instead.
     */
    public infoAny(request?: string | undefined, policy?: policy.InfoPolicy | null, callback?: TypedCallback<string>): void;
    /**
     *
     * Sends an info query to all nodes in the cluster and collects the
     * results.
     *
     * @remarks The <code>request</code> parameter is a string representing an
     * info request. If it is not specified, a default set of info values will be
     * returned.
     *
     * @param request - The info request to send.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns A <code>Promise</code> that resolves to an {@link InfoAllResponse}.
     *
     * @see <a href="http://www.aerospike.com/docs/reference/info" title="Info Command Reference">&uArr;Info Command Reference</a>
     *
     * @since v2.3.0
     *
     * @example <caption>Sending info command to whole cluster</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *   Client.infoAll('statistics', (error, response) => {
     *     if (error) throw error
     *     console.log(response)
     *     client.close()
     *   })
     * })
     *
     */
    public infoAll(request?: string | undefined, policy?: policy.InfoPolicy | null): Promise<InfoAllResponse[]>;
    /**
     * @param request - The info request to send.
     * @param callback - The function to call once all nodes have
     * returned a response to the info command; if no callback function is
     * provided, the method returns a <code>Promise<code> instead.
     */
    public infoAll(request?: string | undefined, callback?: TypedCallback<InfoAllResponse[]>): void;
    /**
     * @param request - The info request to send.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call once all nodes have
     * returned a response to the info command; if no callback function is
     * provided, the method returns a <code>Promise<code> instead.
     */
    public infoAll(request?: string | undefined, policy?: policy.InfoPolicy | null, callback?: TypedCallback<InfoAllResponse[]>): void;
    /**
     * Sends an info query to a single node in the cluster.
     *
     * @remarks The <code>request</code> parameter is a string representing an
     * info request. If it is not specified, a default set of info values will be
     * returned.
     *
     * @param request - The info request to send.
     * @param node - The node to send the request to. See {@link InfoNodeParam}.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns A <code>Promise</code> that resolves to an info result string.
     *
     * @see <a href="http://www.aerospike.com/docs/reference/info" title="Info Command Reference">&uArr;Info Command Reference</a>
     *
     * @since v3.11.0
     *
     * @example <caption>Sending 'statistics' info command to specific cluster node</caption>
     *
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *   const node = client.getNodes().pop()
     *   client.infoNode('statistics', node, (error, response) => {
     *     if (error) throw error
     *     console.log(response)
     *     client.close()
     *   })
     * })
     *
     */
    public infoNode(request: string | undefined, node: InfoNodeParam, policy?: policy.InfoPolicy | null): Promise<string>;
    /**
     * @param request - The info request to send.
     * @param node - The node to send the request to. See {@link InfoNodeParam}.
     * @param callback - The function to call once the node
     * returns the response to the info command; if no callback function is
     * provided, the method returns a <code>Promise<code> instead.
     */
    public infoNode(request: string | undefined, node: InfoNodeParam, callback: TypedCallback<string>): void;
    /**
     * @param request - The info request to send.
     * @param node - The node to send the request to. See {@link InfoNodeParam}.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call once the node
     * returns the response to the info command; if no callback function is
     * provided, the method returns a <code>Promise<code> instead.
     */
    public infoNode(request: string | undefined, node: InfoNodeParam, policy: policy.InfoPolicy | null, callback: TypedCallback<string>): void;
    /**
     * Is client connected to any server nodes.
     *
     * @param checkTenderErrors - Whether to consider a server
     * node connection that has had 5 consecutive info request failures during
     * cluster tender. Default is true.
     *
     * @returns {boolean} <code>true</code> if the client is currently connected to any server nodes.
     *
     * @since v2.0
     */
    public isConnected(checkTenderErrors?: boolean): boolean;
    /**
     * Performs multiple operations on a single record.
     *
     * @remarks Operations can be created using the methods in one of the
     * following modules:
     * * {@link !operations} - General operations on all types.
     * * {@link lists} - Operations on CDT List values.
     * * {@link maps} - Operations on CDT Map values.
     * * {@link bitwise} - Operations on Bytes values.
     *
     * @param key - The key of the record.
     * @param operations - List of {@link !operations } to perform on the record.
     * @param metadata - Meta data.
     * @param policy - The Operate Policy to use for this command.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const op = Aerospike.operations
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     * var ops = [
     *   op.append('a', 'xyz'),
     *   op.incr('b', 10),
     *   op.read('b')
     * ]
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *   client.put(key, { a: 'abc', b: 42 }, (error) => {
     *     if (error) throw error
     *     client.operate(key, ops, (error, record) => {
     *       if (error) throw error
     *       console.log(record.bins) // => { b: 52 }
     *       client.close()
     *     })
     *   })
     * })
     *
     */
    public operate<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, operations: operations.Operation[], metadata?: RecordMetadata | null, policy?: policy.OperatePolicy | null): Promise<AerospikeRecord<B>>;
    /**
     * @param key - The key of the record.
     * @param operations - List of {@link !operations } to perform on the record.
     * @param callback - The function to call when the
     * command completes with the results of the command; if no callback
     * function is provided, the method returns a <code>Promise<code> instead.
     */
    public operate<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, operations: operations.Operation[], callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * @param key - The key of the record.
     * @param operations - List of {@link !operations } to perform on the record.
     * @param metadata - Meta data.
     * @param callback - The function to call when the
     * command completes with the results of the command; if no callback
     * function is provided, the method returns a <code>Promise<code> instead.
     */
    public operate<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, operations: operations.Operation[], metadata: RecordMetadata, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * @param key - The key of the record.
     * @param operations - List of {@link !operations } to perform on the record.
     * @param metadata - Meta data.
     * @param policy - The Operate Policy to use for this command.
     * @param callback - The function to call when the
     * command completes with the results of the command; if no callback
     * function is provided, the method returns a <code>Promise<code> instead.
     */
    public operate<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, operations: operations.Operation[], metadata: RecordMetadata | null, policy: policy.OperatePolicy | null, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * Shortcut for applying the {@link
     * operations.append} operation to one or more record bins.
     *
     * @remarks This function works on bins of type string or bytes; to append
     * a new value (of any type) to a bin containing a list of existing values, use
     * the {@link lists.append} operation instead.
     *
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the
     * corresponding values to append to the bin value. The bins must contain
     * either string or byte array values and the values to append must be of the
     * same type.
     * @param metadata - Meta data.
     * @param policy - The Operate Policy to use for this command.
     *
     * @returns A Promise that resolves to the results of the opertion.
     *
     * @see {@link Client#operate}
     * @see {@link operations.append}
     */
    public append<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, metadata?: RecordMetadata | null, policy?: policy.OperatePolicy | null): Promise<AerospikeRecord<B>>;
    /**
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the
     * corresponding values to append to the bin value. The bins must contain
     * either string or byte array values and the values to append must be of the
     * same type.
     * @param callback - The function to call when the
     * command completes with the results of the command.
     */
    public append<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the
     * corresponding values to append to the bin value. The bins must contain
     * either string or byte array values and the values to append must be of the
     * same type.
     * @param metadata - Meta data.
     * @param callback - The function to call when the
     * command completes with the results of the command.
     */
    public append<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, metadata: RecordMetadata | null, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the
     * corresponding values to append to the bin value. The bins must contain
     * either string or byte array values and the values to append must be of the
     * same type.
     * @param metadata - Meta data.
     * @param policy - The Operate Policy to use for this command.
     * @param callback - The function to call when the
     * command completes with the results of the command.
     */
    public append<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, metadata: RecordMetadata | null, policy: policy.OperatePolicy | null, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     *
     * Shortcut for applying the {@link operations.prepend} operation to one or more record bins.
     *
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the corresponding values to prepend to the bin value.
     * @param metadata - Meta data.
     * @param policy - The Operate Policy to use for this command.
     *
     * @returns A Promise that resolves to the results of the opertion.
     *
     * @see {@link Client#operate}
     * @see {@link operations.prepend}
     */
    public prepend<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, metadata?: RecordMetadata | null, policy?: policy.OperatePolicy | null): Promise<AerospikeRecord<B>>;
    /**
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the corresponding values to prepend to the bin value.
     * @param callback - The function to call when the
     * command completes with the results of the command.
     */
    public prepend<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the corresponding values to prepend to the bin value.
     * @param metadata - Meta data.
     * @param callback - The function to call when the
     * command completes with the results of the command.
     */
    public prepend<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, metadata: RecordMetadata | null, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the corresponding values to prepend to the bin value.
     * @param metadata - Meta data.
     * @param policy - The Operate Policy to use for this command.
     * @param callback - The function to call when the
     * command completes with the results of the command.
     */
    public prepend<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, metadata: RecordMetadata | null, policy: policy.OperatePolicy | null, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * Shortcut for applying the {@link operations.add} operation to one or more record bins.
     *
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the corresponding values to use to increment the bin values with.
     * @param metadata - Meta data.
     * @param policy - The Operate Policy to use for this command.
     *
     * @returns A Promise that resolves to the results of the opertion.
     *
     * @since v2.0
     *
     * @see {@link Client#operate}
     * @see {@link operations.incr}
     */
    public add<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, metadata?: RecordMetadata | null, policy?: policy.OperatePolicy | null): Promise<AerospikeRecord<B>>;
    /**
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the corresponding values to use to increment the bin values with.
     * @param callback - The function to call when the
     * command completes with the results of the command.
     */
    public add<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the corresponding values to use to increment the bin values with.
     * @param callback - The function to call when the
     * command completes with the results of the command.
     */
    public add<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, metadata: RecordMetadata | null, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the corresponding values to use to increment the bin values with.
     * @param metadata - Meta data.
     * @param callback - The function to call when the
     * command completes with the results of the command.
     */
    public add<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, metadata: RecordMetadata | null, policy: policy.OperatePolicy | null, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     *
     * Alias for {@link Client#add}.
     *
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the corresponding values to use to increment the bin values with.
     * @param metadata - Meta data.
     * @param policy - The Operate Policy to use for this command.
     *
     * @returns A Promise that resolves to the results of the opertion.
     */
    public incr<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, metadata?: RecordMetadata, policy?: policy.OperatePolicy): Promise<AerospikeRecord<B>>;
    /**
     *
     * Alias for {@link Client#add}.
     *
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the corresponding values to use to increment the bin values with.
     * @param callback - The function to call when the
     * command completes with the results of the command.
     *
     */
    public incr<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     *
     * Alias for {@link Client#add}.
     *
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the corresponding values to use to increment the bin values with.
     * @param metadata - Meta data.
     * @param callback - The function to call when the
     * command completes with the results of the command.
     *
     */
    public incr<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, metadata: RecordMetadata | null, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     *
     * Alias for {@link Client#add}.
     *
     * @param key - The key of the record.
     * @param bins - The key-value mapping of bin names and the corresponding values to use to increment the bin values with.
     * @param metadata - Meta data.
     * @param policy - The Operate Policy to use for this command.
     * @param callback - The function to call when the
     * command completes with the results of the command.
     *
     */
    public incr<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B, metadata: RecordMetadata | null, policy: policy.OperatePolicy | null, callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * Writes a record to the database cluster.
     *
     * @remarks
     * If the record exists, it modifies the record with bins provided.
     * To remove a bin, set its value to <code>null</code>.
     *
     * __Note:__ The client does not perform any automatic data type conversions.
     * Attempting to write an unsupported data type (e.g. boolean) into a record
     * bin will cause an error to be returned. Setting an <code>undefined</code>
     * value will also cause an error.
     *
     * @param key - The key of the record.
     * @param bins - A record object used for specifying the fields to store.
     * @param meta - Meta data.
     * @param policy - The Write Policy to use for this command.
     *
     * @returns A <code>Promise</code> that resolves to a {@link Record}.

     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * const Key = Aerospike.Key
     *
     * var key = new Key('test', 'demo', 'key1')
     * var bins = {
     *   a: 'xyz',
     *   b: 123
     * }
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *   client.put(key, bins, (error) => {
     *     if (error) throw error
     *     client.get(key, (error, record) => {
     *       if (error) throw error
     *       console.log(record)
     *       client.close()
     *     })
     *   })
     * })
     */
    public put<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B | Map<string, AerospikeBinValue> | Bin | AerospikeRecord<B>, meta?: RecordMetadata | null, policy?: policy.WritePolicy | null): Promise<Key>;
    /**
     * @param key - The key of the record.
     * @param bins - A record object used for specifying the fields to store.
     * @param callback - The function to call when the command completes with the result of the command.
     */
    public put<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B | Map<string, AerospikeBinValue> | Bin | AerospikeRecord<B>, callback: TypedCallback<Key>): void;
    /**
     * @param key - The key of the record.
     * @param bins - A record object used for specifying the fields to store.
     * @param meta - Meta data.
     * @param callback - The function to call when the command completes with the result of the command.
     */
    public put<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B | Map<string, AerospikeBinValue> | Bin | AerospikeRecord<B>, meta: RecordMetadata | null, callback: TypedCallback<Key>): void;
    /**
     * @param key - The key of the record.
     * @param bins - A record object used for specifying the fields to store.
     * @param meta - Meta data.
     * @param policy - The Write Policy to use for this command.
     * @param callback - The function to call when the command completes with the result of the command.
     */
    public put<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: B | Map<string, AerospikeBinValue> | Bin | AerospikeRecord<B>, meta: RecordMetadata | null, policy: policy.WritePolicy | null, callback: TypedCallback<Key>): void;
    /**
     * Creates a new {@link Query} instance, which is used to define query
     * in the database.
     *
     * @param ns - The namespace to be queried.
     * @param options - Query parameters. See {@link Query} constructor for details.
     *
     * @returns A <code>Promise</code> that resolves to a {@link Query}.

     * @see {@link Query}
     *
     * @example
     *
     * const filter = Aerospike.filter
     *
     * var statement = {}
     * statement.filters: [filter.equal('color', 'blue')]
     *
     * var query = client.query(ns, set, statement)
     * var stream = query.execute()
     */
    public query(ns: string, options?: QueryOptions): Query;
    /**
     * @param ns - The namespace to be queried.
     * @param set - The set on which the query is to be executed.
     * @param options - Query parameters. See {@link Query} constructor for details.
     */
    public query(ns: string, set: string | null, options?: QueryOptions): Query;
    /**
     *
     * Removes a record with the specified key from the database cluster.
     *
     * @param key - The key of the record.
     * @param policy - The Remove Policy to use for this command.
     *
     * @returns A <code>Promise</code> that resolves to the {@link Key} of the removed record.

     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     remove : new Aerospike.RemovePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * const Key = Aerospike.Key
     *
     * var key = new Key('test', 'demo', 'key1')
     * var bins = {
     *   a: 'xyz',
     *   b: 123
     * }
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *   client.put(key, bins, (error) => {
     *     if (error) throw error
     *     client.remove(key, (error) => {
     *       if (error) throw error
     *       console.log("Record removed")
     *       client.close()
     *     })
     *   })
     * })
     */
    public remove(key: KeyOptions, policy?: policy.RemovePolicy | null): Promise<Key>;
    /**
     * @param key - The key of the record.
     * @param callback - The function to call when the command completes with the results of the command.
     */
    public remove(key: KeyOptions, callback: TypedCallback<Key>): void;
    /**
     * @param key - The key of the record.
     * @param policy - The Remove Policy to use for this command.
     * @param callback - The function to call when the command completes with the results of the command.
     */
    public remove(key: KeyOptions, policy: policy.RemovePolicy | null, callback: TypedCallback<Key>): void;
    /**
     *
     * Removes a seed host from the cluster.
     *
     * @param hostname - Hostname/IP address of the seed host
     * @param port - Port number; defaults to {@link Config#port} or 3000.
     *
     * @since v2.6.0
     */
    public removeSeedHost(hostname: string, port?: number): void;
    /**
     * Creates a new {@link Scan} instance in order to execute a database
     * scan using the Scan API.
     *
     * @see {@link Scan} constructor for options that can be used to initialize a
     * new instance.
     *
     * @param ns - The namescape.
     * @param options - Scan parameters. See {@link Scan} constructor for details.
     *
     * @returns A <code>Promise</code> that resolves to a {@link Query}.
     *
     * @since v2.0
     */
    public scan(ns: string, options?: ScanOptions): Scan;
    /**
     * @param ns - The namescape.
     * @param set - The name of a set.
     * @param options - Scan parameters. See {@link Scan} constructor for details.
     *
     * @returns A <code>Promise</code> that resolves to a {@link Query}.
     */
    public scan(ns: string, set?: string, options?: ScanOptions): Scan;
    /**
     *
     * Retrieves selected bins for a record of given key from the database cluster.
     *
     * @param key - The key of the record.
     * @param bins - A list of bin names for the bins to be returned.
     * @param policy - The Read Policy to use for this command.
     *
     * @returns A <code>Promise</code> that resolves to a {@link AerospikeRecord}.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     *
     * const Key = Aerospike.Key
     *
     * var key = new Key('test', 'demo', 'key1')
     *
     * var bins = {
     *   a: 'xyz',
     *   b: 123
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *   client.put(key, bins, (error) => {
     *     if (error) throw error
     *     client.select(key, ['a', 'b'], (error, record) => {
     *       if (error) throw error
     *       console.log(record)
     *       client.close()
     *     })
     *   })
     * })
     *
     */
    public select<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: string[], policy?: policy.ReadPolicy | null): Promise<AerospikeRecord<B>>;
    /**
     * @param key - The key of the record.
     * @param bins - A list of bin names for the bins to be returned.
     * @param callback - The function to call when the
     * command completes with the results of the command; if no callback
     * function is provided, the method returns a <code>Promise<code> instead.
     */
    public select<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: string[], callback: TypedCallback<AerospikeRecord<B>>): void;
    /**
     * @param key - The key of the record.
     * @param bins - A list of bin names for the bins to be returned.
     * @param policy - The Read Policy to use for this command.
     * @param callback - The function to call when the
     * command completes with the results of the command; if no callback
     * function is provided, the method returns a <code>Promise<code> instead.
     */
    public select<B extends AerospikeBins = AerospikeBins>(key: KeyOptions, bins: string[], policy: policy.ReadPolicy | null, callback: TypedCallback<AerospikeRecord<B>>): void;

    /**
     * Set XDR filter for given datacenter name and namespace. The expression filter indicates
     * which records XDR should ship to the datacenter.
     *
     * @param expression - aerospike expression
     * @param dataCenter - Datacenter name.
     * @param namespace - Namespace.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns A <code>Promise</code> that resolves to void.
     * 
     */
    public setXDRFilter(expression: AerospikeExp | string | null, dataCenter: string, namespace: string, policy?: InfoPolicy): Promise<string>;

    /**
     * Set XDR filter for given datacenter name and namespace. The expression filter indicates
     * which records XDR should ship to the datacenter.
     *
     * @param expression - aerospike expression
     * @param dataCenter - Datacenter name.
     * @param namespace - Namespace.
     * @param callback - The function to call when the
     * command completes with the results of the command; if no callback
     * function is provided, the method returns a <code>Promise<code> instead.
     * 
     */
    public setXDRFilter(expression: AerospikeExp | string | null, dataCenter: string, namespace: string, callback: TypedCallback<string>): void;

    /**
     * Set XDR filter for given datacenter name and namespace. The expression filter indicates
     * which records XDR should ship to the datacenter.
     *
     * @param expression - aerospike expression
     * @param dataCenter - Datacenter name.
     * @param namespace - Namespace.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when the
     * command completes with the results of the command; if no callback
     * function is provided, the method returns a <code>Promise<code> instead.
     *
     */
    public setXDRFilter(expression: AerospikeExp | string, dataCenter: string, namespace: string, policy: InfoPolicy, callback: TypedCallback<string>): void;

    /**
     * Removes records in specified namespace/set efficiently.
     *
     * @remarks This method is many orders of magnitude faster than deleting
     * records one at a time. It requires server 3.12 or later.
     *
     * @param ns - Required namespace.
     * @param set - Optional set name. Set to <code>null</code> to delete
     * all sets in namespace.
     * @param beforeNanos - Optionally delete records before given last
     * update time. Units are in nanoseconds since unix epoch (1970-01-01). If
     * specified, the value must be before the current time. Pass in 0 to delete
     * all records in namespace/set regardless of last udpate time.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns A <code>Promise</code> that resolves when the truncate is complete.
     *
     * @see https://www.aerospike.com/docs/reference/info#truncate
     */
    public truncate(ns: string, set: string | null, beforeNanos: number, policy?: policy.InfoPolicy | null): Promise<void>;

    /**
     * @param ns - Required namespace.
     */
    public truncate(ns: string, callback: TypedCallback<void>): void;
    /**
     * @param ns - Required namespace.
     * @param set - Optional set name. Set to <code>null</code> to delete
     * all sets in namespace.
     */
    public truncate(ns: string, set: string | null, callback: TypedCallback<void>): void;
    /**
     * @param ns - Required namespace.
     * @param set - Optional set name. Set to <code>null</code> to delete
     * all sets in namespace.
     * @param beforeNanos - Optionally delete records before given last
     * update time. Units are in nanoseconds since unix epoch (1970-01-01). If
     * specified, the value must be before the current time. Pass in 0 to delete
     * all records in namespace/set regardless of last udpate time.
     */
    public truncate(ns: string, set: string | null, beforeNanos: number, callback: TypedCallback<void>): void;
    /**
     * @param ns - Required namespace.
     * @param set - Optional set name. Set to <code>null</code> to delete
     * all sets in namespace.
     * @param beforeNanos - Optionally delete records before given last
     * update time. Units are in nanoseconds since unix epoch (1970-01-01). If
     * specified, the value must be before the current time. Pass in 0 to delete
     * all records in namespace/set regardless of last udpate time.
     * @param policy - The Info Policy to use for this command.
     */
    public truncate(ns: string, set: string | null, beforeNanos: number, policy: policy.InfoPolicy | null, callback: TypedCallback<void>): void;
    /**
     * Registers a UDF module with the database cluster.
     *
     * @remarks This method loads a Lua script from the local filesystem into
     * the Aerospike database cluster and registers it for use as a UDF module. The
     * client uploads the module to a single cluster node. It then gets distributed
     * within the whole cluster automatically. The callback function is called once
     * the initial upload into the cluster has completed (or if an error occurred
     * during the upload). One of the callback parameters is a {@link UdfJob}
     * instance that can be used to verify that the module has been registered
     * successfully on the entire cluster.
     *
     * @param udfPath - The file path to the Lua script to load into the server.
     * @param udfType - Language of the UDF script. Lua is the default
     * and only supported scripting language for UDF modules at the moment; ref.
     * {@link language}.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns A Promise that resolves to a {@link Job} instance.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * Aerospike.connect((error, client) => {
     *   if (error) throw error
     *
     *   var path = './udf/my_module.lua'
     *   client.udfRegister(path, (error, job) => {
     *     if (error) throw error
     *
     *     job.waitUntilDone(100, (error) => {
     *       if (error) throw error
     *
     *       // UDF module was successfully registered on all cluster nodes
     *
     *       client.close()
     *     })
     *   })
     * })
     */
    public udfRegister(udfPath: string, udfType?: language | null, policy?: policy.InfoPolicy | null): Promise<Job>;
    /**
     * @param udfPath - The file path to the Lua script to load into the server.
     * @param policy - The Info Policy to use for this command.
     *
     * @returns A Promise that resolves to a {@link Job} instance.
     */
    public udfRegister(udfPath: string, policy?: policy.InfoPolicy | null): Promise<Job>;
    /**
     * @param udfPath - The file path to the Lua script to load into the server.
     * @param callback - The function to call when the
     * command completes with the result of the command.
     */

    public udfRegister(udfPath: string, callback: TypedCallback<Job>): void;
    /**
     * @param udfPath - The file path to the Lua script to load into the server.
     * @param udfType - Language of the UDF script. Lua is the default
     * and only supported scripting language for UDF modules at the moment; ref.
     * {@link language}.
     * @param callback - The function to call when the
     * command completes with the result of the command.
     */
    public udfRegister(udfPath: string, udfType: language | null, callback: TypedCallback<Job>): void;
    /**
     * @param udfPath - The file path to the Lua script to load into the server.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when the
     * command completes with the result of the command.
     */
    public udfRegister(udfPath: string, policy: policy.InfoPolicy | null, callback: TypedCallback<Job>): void;
    /**
     * @param udfPath - The file path to the Lua script to load into the server.
     * @param udfType - Language of the UDF script. Lua is the default
     * and only supported scripting language for UDF modules at the moment; ref.
     * {@link language}.
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when the
     * command completes with the result of the command.
     */
    public udfRegister(udfPath: string, udfType: language | null, policy: policy.InfoPolicy | null, callback: TypedCallback<Job>): void;
    /**
     * Returns runtime stats about the client instance.
     *
     * @returns {@link Stats | Client Stats}
     *
     * @since v3.8.0
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     * }
     *
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *   const stats = client.stats()
     *   console.info(stats) // => { commands: { inFlight: 0, queued: 0 },
     *                       //      nodes:
     *                       //       [ { name: 'BB94DC08D270008',
     *                       //           syncConnections: { inPool: 1, inUse: 0 },
     *                       //           asyncConnections: { inPool: 0, inUse: 0 } },
     *                       //         { name: 'C1D4DC08D270008',
     *                       //           syncConnections: { inPool: 0, inUse: 0 },
     *                       //           asyncConnections: { inPool: 0, inUse: 0 } } ] }
     *   client.close()
     * })
     *
     */
    public stats(): Stats;
    /**
     * Removes a UDF module from the cluster.
     *
     * @remarks The info command to deregister the UDF module is sent to a
     * single cluster node by the client. It then gets distributed within the whole
     * cluster automatically. The callback function is called once the initial info
     * command has succeeded (or if an error occurred). One of the callback
     * parameters is a {@link UdfJob} instance that can be used to verify that the
     * module has been removed successfully from the entire cluster.
     *
     * For server versions 4.5.0 and before, trying to delete an UDF module that
     * does not exist on the server, will return an error. Starting with server
     * version 4.5.1, the server no longer returns an error and the command will
     * succeed.
     *
     * @param udfModule - The basename of the UDF module, without the
     * local pathname but including the file extension (".lua").
     * @param policy - The Info Policy to use for this command.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * Aerospike.connect((error, client) => {
     *   if (error) throw error
     *
     *   var module = 'my_module.lua'
     *   client.udfRemove(module, (error, job) => {
     *     if (error) throw error
     *
     *     job.waitUntilDone(100, (error) => {
     *       if (error) throw error
     *
     *       // UDF module was successfully removed from all cluster nodes
     *
     *       client.close()
     *     })
     *   })
     * })
     */
    public udfRemove(udfModule: string, policy?: policy.InfoPolicy | null): Promise<Job>;
    /**
     * @param udfModule - The basename of the UDF module, without the
     * local pathname but including the file extension (".lua").
     * @param callback - The function to call when the
     * command completes with the result of the command.
     *
     */
    public udfRemove(udfModule: string, callback: TypedCallback<Job>): void;
    /**
     * @param udfModule - The basename of the UDF module, without the
     * local pathname but including the file extension (".lua").
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call when the
     * command completes with the result of the command.
     *
     */
    public udfRemove(udfModule: string, policy: policy.InfoPolicy, callback: TypedCallback<Job>): void;
    /**
     * Updates log settings for the client.
     *
     * @param logConfig - A {@link Log} instance containing a log level and/or a file descriptor. For more info, see {@link Log}
     */
    public updateLogging(logConfig: Log): void;
    /**
     * Client#changePassword
     *
     * Change user's password by user.  Clear-text password will be hashed using bcrypt before
     * sending to server.
     *
     * @param user - User name for the password change.
     * @param password - User password in clear-text format.
     * @param policy - Optional {@link AdminPolicy}.
     *
     * @returns A promise that resolves to void upon success.
     * 
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'common_user',
     *         password: 'example_password'
     *     })
     *
     *     // User must be created before password is changed. See {@link Client#createUser} for an example.
     *     await client.changePassword("khob", "TryTiger7!", ["Engineer"])
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     */
    public changePassword(user: string, password: string, policy?: policy.AdminPolicy | null): Promise<void>;
    /**
     * @param user - User name for the password change.
     * @param password - User password in clear-text format.
     * @param callback - The function to call when the command has completed.
     */
    public changePassword(user: string, password: string, callback?: TypedCallback<void>): void;
    /**
     * @param user - User name for the password change.
     * @param password - User password in clear-text format.
     * @param policy - Optional {@link AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public changePassword(user: string, password: string, policy: policy.AdminPolicy | null, callback?: TypedCallback<void>): void;
    /**
     * Create user with roles. PKI users are authenticated via TLS and a certificate instead of a password.
     *
     * @param user - User name for the new user.
     * @param password - User password in clear-text format.
     * @param roles - Optional array of role names. For more information on roles, see {@link admin.Role}.
     * @param policy - Optional {@link policy.AdminPolicy}.
     *
     * @returns A promise that resolves to void upon success.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *
     *     await client.createUser("khob", "MightyMice55!", ["Engineer"])
     *     // Must wait a short length of time of the user to be fully created.
     *     await wait(5)
     *     const user = await client.queryUser("khob", null)
     *     console.log(user)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     */    
    public createUser(user: string, password: string, roles?: Array<string> | null, policy?: policy.AdminPolicy | null): Promise<void>;
    /**
     *
     * @param user - User name for the new user.
     * @param password - User password in clear-text format.
     * @param roles - Optional array of role names. For more information on roles, see {@link admin.Role}.
     * @param callback - The function to call when the command has completed.
     */
    public createUser(user: string, password: string, roles?: Array<string> | null, callback?: TypedCallback<void>): void;
    /**
     *
     * @param user - User name for the new user.
     * @param password - User password in clear-text format.
     * @param roles - Optional array of role names. For more information on roles, see {@link admin.Role}.
     * @param policy - Optional {@link policy.AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public createUser(user: string, password: string, roles?: Array<string> | null, policy?: policy.AdminPolicy | null, callback?: TypedCallback<void>): void;
    /**
     * Create user with password and roles. Clear-text password will be hashed using bcrypt before sending to server.
     *
     * @param user - User name for the new user.
     * @param roles - Optional array of role names. For more information on roles, see {@link admin.Role}.
     * @param policy - Optional {@link policy.AdminPolicy}.
     *
     * @returns A promise that resolves to void upon success.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *
     *     await client.createPKIUser("khob", ["Engineer"])
     *     // Must wait a short length of time of the user to be fully created.
     *     await wait(5)
     *     const user = await client.queryUser("khob", null)
     *     console.log(user)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     */    
    public createPKIUser(user: string, roles?: Array<string> | null, policy?: policy.AdminPolicy | null): Promise<void>;
    /**
     * @param user - User name for the new user.
     * @param roles - Optional array of role names. For more information on roles, see {@link admin.Role}.
     * @param callback - The function to call when the command has completed.
     */
    public createPKIUser(user: string, roles?: Array<string> | null, callback?: TypedCallback<void>): void;
    /**
     * @param user - User name for the new user.
     * @param roles - Optional array of role names. For more information on roles, see {@link admin.Role}.
     * @param policy - Optional {@link policy.AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public createPKIUser(user: string, roles?: Array<string> | null, policy?: policy.AdminPolicy | null, callback?: TypedCallback<void>): void;
    /**
     * Create user defined role with optional privileges, whitelist and read/write quotas.
     * Quotas require server security configuration "enable-quotas" to be set to true.
     *
     * @param roleName - role name
     * @param privileges - List of privileges assigned to a role.
     * @param policy - Optional {@link AdminPolicy}.
     * @param  whitelist - Optional list of allowable IP addresses assigned to role. IP addresses can contain wildcards (ie. 10.1.2.0/24).
     * @param readQuota - Optional maximum reads per second limit, pass in zero for no limit.
     * @param writeQuota - Optional maximum writes per second limit, pass in zero for no limit.
     *
     * @returns A promise that resolves to void upon success.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configs can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *
     *     await client.createRole("Engineer", [new Aerospike.admin.Privilege(Aerospike.privilegeCode.READ_WRITE), new Aerospike.admin.Privilege(Aerospike.privilegeCode.TRUNCATE)], null)
     *     // Must wait a short length of time of the role to be fully created.
     *     await wait(5)
     *     const role = await client.queryRole("Engineer", null)
     *     console.log(role)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     */
    public createRole(roleName: string, privileges: Array<admin.Privilege>, policy?: policy.AdminPolicy | null, whitelist?: Array<string> | null, readQuota?: number | null, writeQuota?: number | null): Promise<void>;
    /**
     * @param roleName - role name
     * @param privileges - List of privileges assigned to a role.
     * @param policy - Optional {@link AdminPolicy}.
     * @param  whitelist - Optional list of allowable IP addresses assigned to role. IP addresses can contain wildcards (ie. 10.1.2.0/24).
     * @param readQuota - Optional maximum reads per second limit, pass in zero for no limit.
     * @param writeQuota - Optional maximum writes per second limit, pass in zero for no limit.
     * @param callback - The function to call when the command has completed.
     */
    public createRole(roleName: string, privileges: Array<admin.Privilege>, policy?: policy.AdminPolicy | null, whitelist?: Array<string> | null, readQuota?: number | null, writeQuota?: number | null, callback?: TypedCallback<void>): void;
    /**
     * Drop user defined role.
     *
     * @param roleName - role name
     * @param policy - Optional {@link AdminPolicy}.
     *
     * @returns A promise that resolves to void upon success.
     * 
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *
     *     // A role must be created before a role can be dropped. See {@link Client#createRole} for an example.
     *     await client.dropRole("Engineer")
     *     // Must wait a short length of time of the role to be fully dropped.
     *     await wait(5)
     *     let roles = await client.queryRoles()
     *     // 'Engineer' should no longer appear in the logged list of roles
     *     console.log(roles)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     */
    public dropRole(roleName: string, policy?: policy.AdminPolicy | null): Promise<void>;
    /**
     *
     * @param roleName - role name
     * @param callback - The function to call when the command has completed.
     * 
     */
    public dropRole(roleName: string, callback?: TypedCallback<void>): void;
    /**
     *
     * @param roleName - role name
     * @param policy - Optional {@link AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public dropRole(roleName: string, policy?: policy.AdminPolicy | null, callback?: TypedCallback<void>): void;
    /**
     *
     * Remove a User from cluster
     *
     * @param user - User name to be dropped.
     * @param policy - Optional {@link AdminPolicy}.
     *
     * @returns A promise that resolves to void upon success.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *
     *     // A user must be created before a user can be dropped. See {@link Client#createUser} for an example.
     *     await client.dropUser("khob")
     *     // Must wait a short length of time of the role to be fully dropped.
     *     await wait(5)
     *     let users = await client.queryUsers()
     *     // 'khob' should no longer appear in the logged list of roles
     *     console.log(users)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     */
    public dropUser(user: string, policy?: policy.AdminPolicy | null): Promise<void>;
    /**
     *
     * @param user - User name to be dropped.
     * @param callback - The function to call when the command has completed.
     */
    public dropUser(user: string, callback?: TypedCallback<void> ): void;
    /**
     *
     * @param user - User name to be dropped.
     * @param policy - Optional {@link AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public dropUser(user: string, policy?: policy.AdminPolicy | null, callback?: TypedCallback<void> ): void;
    /**
     * Grant privileges to an user defined role.
     *
     * @param roleName - role name
     * @param privileges - list of privileges assigned to a role.
     * @param policy - Optional {@link AdminPolicy}.
     *
     * @returns A promise that resolves to void upon success.
     * 
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *
     *     // A role must be created before privileges can be granted. See {@link Client#createUser} for an example.
     *     await client.grantPrivileges("Engineer", [new Aerospike.admin.Privilege(Aerospike.privilegeCode.SINDEX_ADMIN)])
     *     // Must wait a short length of time for the privilege to be granted.
     *     await wait(5)
     *     let role = await client.queryRole("Engineer")
     *     console.log(role)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     */
    public grantPrivileges(roleName: string, privileges: Array<admin.Privilege>, policy?: policy.AdminPolicy | null): Promise<void>;
    /**
     *
     * @param roleName - role name
     * @param privileges - list of privileges assigned to a role.
     * @param callback - The function to call when the command has completed.
     */
    public grantPrivileges(roleName: string, privileges: Array<admin.Privilege>, callback?: TypedCallback<void> ): void;
    /**
     *
     * @param roleName - role name
     * @param privileges - list of privileges assigned to a role.
     * @param policy - Optional {@link AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public grantPrivileges(roleName: string, privileges: Array<admin.Privilege>, policy?: policy.AdminPolicy | null, callback?: TypedCallback<void> ): void;
    /**
     *
     * Grant user defined role.
     *
     * @param user - User name for granted roles
     * @param roles - Optional array of role names. For more information on roles, see {@link admin.Role}.
     * @param policy - Optional {@link AdminPolicy}.
     *
     * @returns A promise that resolves to void upon success.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *
     *     // A user must be created before roles can be granted. See {@link Client#createUser} for an example.
     *     await client.grantRoles("khob", ["Engineer"])
     *     // Must wait a short length of time for the role to be granted
     *     await wait(5)
     *     let user = await client.queryUser("khob")
     *     console.log(user)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     *
     */
    public grantRoles(user: string, roles: Array<string>, policy?: policy.AdminPolicy | null): Promise<void>;
    /**
     *
     * @param user - User name for granted roles
     * @param roles - Optional array of role names. For more information on roles, see {@link admin.Role}.
     * @param callback - The function to call when the command has completed.
     */
    public grantRoles(user: string, roles: Array<string>, callback?: TypedCallback<void> ): void;
    /**
     *
     * @param user - User name for granted roles
     * @param roles - Optional array of role names. For more information on roles, see {@link admin.Role}.
     * @param policy - Optional {@link AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public grantRoles(user: string, roles: Array<string>, policy?: policy.AdminPolicy | null, callback?: TypedCallback<void> ): void;
    /**
     *
     * Retrieves an {@link admin.Role} from the database.
     *
     * @param {String} roleName - role name filter.
     * @param {Object} policy - Optional {@link AdminPolicy}.
     *
     * @returns A promise which resolves to an instance of {@link admin.Role} upon success. For more information on roles, see {@link admin.Role}.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *
     *     // A role must be created before a role can be queried. See {@link Client#createRole} for an example.
     *     let role = await client.queryRole("Engineer")
     *     console.log(role)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     */
    public queryRole(roleName: string, policy?: policy.AdminPolicy | null): Promise<admin.Role>;
    /**
     *
     * Retrieves an {@link admin.Role} from the database.
     *
     * @param {String} roleName - role name filter.
     * @param callback - The function to call when the command has completed.
     */
    public queryRole(roleName: string, callback?: TypedCallback<admin.Role>): void;
    /**
     *
     * Retrieves an {@link admin.Role} from the database.
     *
     * @param {String} roleName - role name filter.
     * @param {Object} policy - Optional {@link AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public queryRole(roleName: string, policy?: policy.AdminPolicy | null, callback?: TypedCallback<admin.Role>): void;
    /**
     *
     * Retrieve all roles and role information from the database.
     *
     * @param policy - Optional {@link AdminPolicy}.
     *
     * @returns A promise which resolve to a list of {@link admin.Role} instances upon sucess. For more information on roles, see {@link admin.Role}.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *
     *     let roles = await client.queryRoles()
     *     console.log(roles)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     */        
    public queryRoles(policy?: policy.AdminPolicy | null): Promise<Array<admin.Role>>;
    /**     
     * @param callback - The function to call when the command has completed.
     */
    public queryRoles(callback?: TypedCallback<Array<admin.Role>>): void;
    /**
     * @param policy - Optional {@link AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public queryRoles(policy?: policy.AdminPolicy | null, callback?: TypedCallback<Array<admin.Role>>): void;
    /**
     * Retrieves an {@link admin.User} from the database.
     *
     * @param user - User name filter.
     * @param policy - Optional {@link AdminPolicy}.
     *
     * @returns A promise which resolves to an instance of {@link admin.User} upon sucess. For more information on roles, see {@link admin.User}.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *
     *     // A user must be created before a user can be queried. See {@link Client#createUser} for an example.
     *     let user = await client.queryUser("khob")
     *     console.log(user)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     */
    public queryUser(user: string, policy?: policy.AdminPolicy | null): Promise<admin.User>;
    /**     *
     * @param user - User name filter.
     * @param callback - The function to call when the command has completed.
     */
    public queryUser(user: string, callback?: TypedCallback<admin.User>): void;
    /**
     * @param user - User name filter.
     * @param policy - Optional {@link AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public queryUser(user: string, policy: policy.AdminPolicy | null, callback?: TypedCallback<admin.User>): void;
    /**
     *
     * Retrieves All user and user information from the database.
     *
     * @param policy - Optional {@link AdminPolicy}.
     *
     * @returns A promise which resolve to a list of {@link admin.User} instances upon success. For more information on roles, see {@link admin.User}.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *
     *     let users = await client.queryUsers()
     *     console.log(users)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     */
    public queryUsers(policy?: policy.AdminPolicy | null): Promise<Array<admin.User>>;
    /**
     *
     * @param callback - The function to call when the command has completed.
     */
    public queryUsers(callback?: TypedCallback<Array<admin.User>>): void;
    /**
     *
     * @param policy - Optional {@link AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public queryUsers(policy: policy.AdminPolicy | null, callback?: TypedCallback<Array<admin.User>>): void;
    /**
     *
     * Revoke privileges from an user defined role.
     *
     * @param roleName - role name
     * @param privileges - List of privileges assigned to a role.
     * @param policy - Optional {@link AdminPolicy}.
     *
     * @returns A promise that resolves to void upon success.
     * 
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *     // A role must be created before privileges can be revoked. See {@link Client#createRole} for an example.
     *     await client.revokePrivileges("Engineer", [new Aerospike.admin.Privilege(Aerospike.privilegeCode.SINDEX_ADMIN)])
     *     // Must wait a short length of time for the privilege to be granted.
     *     await wait(5)
     *     let users = await client.queryRole("Engineer")
     *     console.log(users)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     */    
    public revokePrivileges(roleName: string, privileges: Array<admin.Privilege>, policy?: policy.AdminPolicy | null): Promise<void>;
    /**
     * @param roleName - role name
     * @param privileges - List of privileges assigned to a role.
     * @param callback - The function to call when the command has completed.
     */
    public revokePrivileges(roleName: string, privileges: Array<admin.Privilege>, callback?: TypedCallback<void>): void;
    /**
     * @param roleName - role name
     * @param privileges - List of privileges assigned to a role.
     * @param policy - Optional {@link AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public revokePrivileges(roleName: string, privileges: Array<admin.Privilege>, policy?: policy.AdminPolicy | null, callback?: TypedCallback<void>): void;
    /**
     * Remove roles from user's list of roles.
     *
     * @param user - User name for revoked roles.
     * @param roles - Optional array of role names. For more information on roles, see {@link admin.Role}.
     * @param policy - Optional {@link AdminPolicy}.
     *
     * @returns A promise that resolves to void upon success.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *     // A user must be created before roles can be revoked. See {@link Client#createUser} for an example.
     *     await client.revokeRoles("khob", ["Engineer"])
     *     // Must wait a short length of time for the privilege to be granted.
     *     await wait(5)
     *     let user = await client.queryUser("khob")
     *     console.log(user)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     */    
    public revokeRoles(user: string, roles: Array<string>, policy?: policy.AdminPolicy | null): Promise<void>;
    /**
     *
     * @param user - User name for revoked roles.
     * @param roles - Optional array of role names. For more information on roles, see {@link admin.Role}.
     * @param callback - The function to call when the command has completed.
     */
    public revokeRoles(user: string, roles: Array<string>, callback?: TypedCallback<void>): void;
    /**
     *
     * @param user - User name for revoked roles.
     * @param roles - Optional array of role names. For more information on roles, see {@link admin.Role}.
     * @param policy - Optional {@link AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public revokeRoles(user: string, roles: Array<string>, policy?: policy.AdminPolicy | null, callback?: TypedCallback<void>): void;
    /**
     * Client#setPassword
     *
     * Set user's password by user administrator.  Clear-text password will be hashed using bcrypt
     * before sending to server.
     *
     * @param user - User name for the password change.
     * @param password - User password in clear-text format.
     * @param policy - Optional {@link AdminPolicy}.
     *
     * @returns A promise that resolves to void upon success.
     * 
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *
     *     // User must be created before password is changed. See {@link Client#createUser} for an example.
     *     await client.setPassword("khob", "TryTiger7!", ["Engineer"])
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     */
    public setPassword(user: string, password: string, policy?: policy.AdminPolicy | null): Promise<void>;
    /**
     * @param user - User name for the password change.
     * @param password - User password in clear-text format.
     * @param callback - The function to call when the command has completed.
     */
    public setPassword(user: string, password: string, callback?: TypedCallback<void>): void;
    /**
     * @param user - User name for the password change.
     * @param password - User password in clear-text format.
     * @param policy - Optional {@link AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public setPassword(user: string, password: string, policy: policy.AdminPolicy | null, callback?: TypedCallback<void>): void;
    /**
     * Set maximum reads/writes per second limits for a role. If a quota is zero, the limit is removed.
     * Quotas require server security configuration "enable-quotas" to be set to true.
     *
     * @param roleName - role name
     * @param readQuota - maximum reads per second limit, pass in zero for no limit.
     * @param writeQuota - maximum writes per second limit, pass in zero for no limit.
     * @param policy - Optional {@link AdminPolicy}.
     *
     * @returns A promise that resolves to void upon success.
     * 
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *     // Quotas must be enabled in the server configurations for quotas to be set.
     *     await client.setQuotas("Engineer", 200, 300)
     *     // Must wait a short length of time for the privilegee to be granted.
     *     await wait(5)
     *     let role = await client.queryRole("Engineer")
     *     console.log(role)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     *
     */    
    public setQuotas(roleName: string, readQuota: number, writeQuota: number, policy?: policy.AdminPolicy | null): Promise<void>;
    /**
     * Set maximum reads/writes per second limits for a role. If a quota is zero, the limit is removed.
     * Quotas require server security configuration "enable-quotas" to be set to true.
     *
     * @param roleName - role name
     * @param readQuota - maximum reads per second limit, pass in zero for no limit.
     * @param writeQuota - maximum writes per second limit, pass in zero for no limit.
     * @param callback - The function to call when the command has completed.
     */
    public setQuotas(roleName: string, readQuota: number, writeQuota: number, callback?: TypedCallback<void>): void;
    /**
     * Set maximum reads/writes per second limits for a role. If a quota is zero, the limit is removed.
     * Quotas require server security configuration "enable-quotas" to be set to true.
     *
     * @param roleName - role name
     * @param readQuota - maximum reads per second limit, pass in zero for no limit.
     * @param writeQuota - maximum writes per second limit, pass in zero for no limit.
     * @param policy - Optional {@link AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public setQuotas(roleName: string, readQuota: number, writeQuota: number, policy?: policy.AdminPolicy | null, callback?: TypedCallback<void>): void;
    /**
     * Set IP address whitelist for a role. If whitelist is null or empty, remove existing whitelist from role.
     *
     * @param  roleName - role name
     * @param whitelist - Optional list of allowable IP addresses assigned to role.
     * IP addresses can contain wildcards (ie. 10.1.2.0/24).
     * @param policy - Optional {@link AdminPolicy}.
     *
     * @returns A promise that resolves to void upon success.
     * 
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * function wait (ms) {
     *     return new Promise(resolve => setTimeout(resolve, ms))
     * }
     *
     * ;(async function () {
     *   let client
     *   try {
     *     client = await Aerospike.connect({
     *         hosts: '192.168.33.10:3000',
     *         policies: {
     *           write : new Aerospike.WritePolicy({socketTimeout : 1, totalTimeout : 1}),
     *         },
     *         // Must have security enabled in server configuration before user and password configurations can be used.
     *         user: 'admin',
     *         password: 'admin'
     *     })
     *     // Quotas must be enabled in the server configurations for quotas to be set.
     *     await client.setWhitelist("Engineer", ["172.17.0.2"])
     *     // Must wait a short length of time for the privilegee to be granted.
     *     await wait(5)
     *     let role = await client.queryRole("Engineer")
     *     console.log(role)
     *   } catch (error) {
     *     console.error('Error:', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     *
     */   
    public setWhitelist(roleName: string, whitelist: Array<string> | null, policy?: policy.AdminPolicy | null): Promise<void>;
    /**
     * Set IP address whitelist for a role. If whitelist is null or empty, remove existing whitelist from role.
     *
     * @param  roleName - role name
     * @param whitelist - Optional list of allowable IP addresses assigned to role.
     * IP addresses can contain wildcards (ie. 10.1.2.0/24).
     * @param callback - The function to call when the command has completed.
     */
    public setWhitelist(roleName: string, whitelist: Array<string> | null, callback?: TypedCallback<void>): void;
    /**
     * Set IP address whitelist for a role. If whitelist is null or empty, remove existing whitelist from role.
     *
     * @param  roleName - role name
     * @param whitelist - Optional list of allowable IP addresses assigned to role.
     * IP addresses can contain wildcards (ie. 10.1.2.0/24).
     * @param policy - Optional {@link AdminPolicy}.
     * @param callback - The function to call when the command has completed.
     */
    public setWhitelist(roleName: string, whitelist: Array<string> | null, policy?: policy.AdminPolicy | null, callback?: TypedCallback<void>): void;
}

/**
 * The Config class contains the settings for an Aerospike client
 * instance, including the list of seed hosts, default policies, and other
 * settings.
 *
 * @throws {TypeError} If invalid config values are passed.
 * @throws {AerospikeError} With code ERR_CLIENT if the ipMap, discovery or
 * translation settings are invalid.
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 *
 * let config = {
 *   hosts: '192.168.1.10,192.168.1.11',
 *   user: process.env.DATABASE_USER,
 *   password: process.env.DATABASE_PASSWORD,
 *   policies: {
 *     read: new Aerospike.ReadPolicy({
 *       totalTimeout: 0
 *     })
 *   },
 *   log: {
 *     level: Aerospike.log.INFO,
 *     file: 2 // log to stderr
 *   }
 * }
 *
 * Aerospike.connect(config)
 *   .then(client => {
 *     // client is ready to accept commands
 *     client.close()
 *   })
 *   .catch(error => {
 *     console.error('Failed to connect to cluster: %s', error.message)
 *   })
 *
 *
 * // Initializes a new client configuration from the given config values.
 *
 */
export class Config {
    /**
     * Application identifier.  May be null.
     */
    public appId?: string;
    /**
     * Authentication mode used when user/password is defined.
     *
     * One of the auth modes defined in {@link auth}.
     */
    public authMode?: auth;
    /**
    * Dynamic configuration provider. Determines how to retrieve cluster policies.
    *
    * An alternate way to enable dynamic config is to set environment variable AEROSPIKE_CLIENT_CONFIG_URL to the path of the config file before running the application.
    */
    public configProvider?: ConfigProvider;
    /**
     * Initial host connection timeout in milliseconds.
     *
     * The client observes this timeout when opening a connection to
     * the cluster for the first time.
     *
     * @default 1000
     */
    public connTimeoutMs?: number;
    /**
     * Expected Cluster Name.
     *
     * If not <code>null</code>, server nodes must return this
     * cluster name in order to join the client's view of the cluster. Should
     * only be set when connecting to servers that support the "cluster-name"
     * info command.
     *
     * @since v2.4
     */
    public clusterName?: string;
    /**
     *
     * The number of cluster tend iterations that defines the window for {@link maxErrorRate}.
     * One tend iteration is defined as {@link tenderInterval} plus the time to tend all nodes.
     * At the end of the window, the error count is reset to zero and backoff state is removed
     * on all nodes.
     *
     * @type {number}
     *
     * @default 1
     */
    public errorRateWindow?: number;
    /**
     * List of hosts with which the client should attempt to connect.
     *
     * If not specified, the client attempts to read the host list
     * from the <code>AEROSPIKE_HOSTS</code> environment variable or else falls
     * back to use a default value of "localhost".
     *
     * @example <caption>Setting <code>hosts</code> using a string:</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * const hosts = '192.168.0.1:3000,192.168.0.2:3000'
     * const client = await Aerospike.connect({ hosts })
     *
     * @example <caption>Setting <code>hosts</code> using an array of hostname/port tuples:</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * const hosts = [
     *   { addr: '192.168.0.1', port: 3000 },
     *   { addr: '192.168.0.2', port: 3000 }
     * ]
     * const client = await Aerospike.connect({ hosts })
     *
     * @example <caption>Setting <code>hosts</code> with TLS name using a string:</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * const hosts = '192.168.0.1:example.com:3000,192.168.0.2:example.com:3000'
     * const client = await Aerospike.connect({ hosts })
     *
     * @example <caption>Setting <code>hosts</code> using an array of hostname/port/tlsname tuples:</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * const hosts = [
     *   { addr: '192.168.0.1', port: 3000, tlsname: 'example.com' },
     *   { addr: '192.168.0.2', port: 3000, tlsname: 'example.com' }
     * ]
     * const client = await Aerospike.connect({ hosts })
     */
    public hosts: Host[] | string;
    /**
     * Map of host addresses the server reports to the addresses the client
     * should use instead. Applies to configured seed hosts (and those added
     * with {@link Client#addSeedHost}) and to peer node addresses; seeds found
     * by a {@link Config#discovery} provider are used as they are.
     *
     * Only the host is replaced; the port stays the same. Keys must match the
     * address exactly as the server reports it. An address with no entry is
     * used as it is, unless <code>translation.onMiss</code> is
     * <code>'strict'</code>, which skips that node. The same map can be set
     * as <code>translation.staticMap</code> with
     * <code>translation.provider: 'static-map'</code>; set one or the other.
     * It is ignored while <code>translation.provider</code> is
     * <code>'port-map'</code> or <code>'pass-through'</code>.
     *
     * Throws an {@link AerospikeError} with code {@link status.ERR_CLIENT}
     * when the client is created if it is not an object of non-empty strings.
     *
     * @example
     *
     * const config = {
     *   hosts: '10.0.0.5:3000',
     *   ipMap: { '10.0.0.5': 'gw.example.com' }
     * }
     */
    public ipMap?: Record<string, string>;
    /**
     * Where the client finds its seed hosts, in addition to or instead of
     * <code>hosts</code>. With <code>provider: 'dns'</code> the client
     * resolves DNS names to seed hosts, and with <code>provider: 'aws-tags'</code>
     * it lists EC2 instances by tag; it does so at connect and refreshes them.
     * With either provider and no <code>hosts</code>, there is no
     * <code>localhost</code> default. If discovery fails or returns no hosts
     * at connect and no seed host is left, connect fails with
     * {@link status.ERR_SEED_DISCOVERY_FAILED}. See {@link DiscoveryConfig}.
     *
     * @example
     *
     * const config = {
     *   discovery: {
     *     provider: 'dns',
     *     dns: { names: ['_aerospike._tcp.example.com'], recordType: 'SRV' }
     *   }
     * }
     */
    public discovery?: DiscoveryConfig;
    /**
     * How the client translates the addresses that nodes advertise into
     * addresses it can reach. <code>'port-map'</code> and
     * <code>'pass-through'</code> apply to peer addresses, never to
     * configured seed hosts, and while one of them is set <code>ipMap</code>
     * is ignored (the client logs a warning at connect).
     *
     * A node skipped by a <code>'strict'</code> miss is logged at warning
     * level and checked again on every tend. No address is used for more than
     * one node: a peer address that another node also has after translation
     * (hostnames compared case-insensitively, nothing resolved), or that
     * answers as a node the client already knows, is skipped and the peer
     * tries its next address. A peer left with no address of its own is not
     * added; it is logged as a warning and tried again on every tend, and a
     * node the client already uses is kept. A seed whose advertised addresses
     * all miss is not used either: it is logged as a warning on every seed
     * attempt and the next seed is tried. Connect fails with
     * {@link status.ERR_TRANSLATION_MISS} or
     * {@link status.ERR_TRANSLATION_COLLISION} only when that error is the
     * reason no usable node is left. See {@link TranslationConfig}.
     *
     * @example
     *
     * const config = {
     *   translation: {
     *     provider: 'port-map',
     *     portMap: { '10.0.0.1:3000': 'gw.example.com:31001' },
     *     onMiss: 'strict'
     *   }
     * }
     */
    public translation?: TranslationConfig;

    /**
     * Configuration for logging done by the client.
     *

     *
     * @example <caption>Enabling debug logging to a separate log file</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * const fs = require('fs')
     *
     * var debuglog = fs.openSync('./debug.log', 'w')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   log: {
     *     level: Aerospike.log.DEBUG,
     *     file: debuglog
     *   }
     * }
     * Aerospike.connect(config, (err, client) => {
     *   if (err) throw err
     *   console.log("Connected. Now closing connection.")
     *   client.close()
     * })
     */
    public log?: Log;
    /**
     * Node login timeout in milliseconds. A new peer's login also ends within {@link Config#tenderInterval}, so a
     * peer whose login takes longer, such as a slow LDAP login, can't join, and
     * connect fails when that leaves only the seed node. Raise
     * <code>tenderInterval</code> for such a cluster. Seeds keep the full
     * <code>loginTimeoutMs</code>.
     *
     * @type {number}
     * @default 5000
     */
    public loginTimeoutMs?: number;
    /**
     * Maximum number of asynchronous connections allowed per server node.
     *
     * New commands will be rejected with an {@link
     * status.ERR_NO_MORE_CONNECTIONS | ERR_NO_MORE_CONNECTIONS}
     * error if the limit would be exceeded.
     *     *
     * @default 100
     */
    public maxConnsPerNode?: number;
    /**
     * Maximum number of errors allowed per node per error_rate_window before backoff algorithm returns
     * {@link status.AEROSPIKE_MAX_ERROR_RATE | AEROSPIKE_MAX_ERROR_RATE} for database commands to that node.
     *
     * The counted error types are any error that causes the connection to close (socket errors and client timeouts),
     * server device overload and server timeouts.
     *
     * The application should backoff or reduce the command load until {@link status.AEROSPIKE_MAX_ERROR_RATE | AEROSPIKE_MAX_ERROR_RATE} stops being returned.
     *
     * @default 100
     */
    public maxErrorRate?: number;
    /**
     * Maximum socket idle time in seconds.
     *
     * Connection pools will discard sockets that have been idle
     * longer than the maximum. The value is limited to 24 hours (86400).
     *
     * It's important to set this value to a few seconds less than the server's
     * <code>proto-fd-idle-ms</code> (default 60000 milliseconds or 1 minute),
     * so the client does not attempt to use a socket that has already been
     * reaped by the server.
     *
     * Connection pools are now implemented by a LIFO stack. Connections at the
     * tail of the stack will always be the least used. These connections are
     * checked for <code>maxSocketIdle</code> once every 30 tend iterations
     * (usually 30 seconds).
     *
     *
     * @default 0 seconds
     */
    public maxSocketIdle?: number;
    /**
     * Minimum number of asynchronous connections allowed per server node.
     *
     * Preallocate min connections on client node creation. The
     * client will periodically allocate new connections if count falls below
     * min connections.
     *
     * Server <code>proto-fd-idle-ms</code> may also need to be increased
     * substantially if min connections are defined. The
     * <code>proto-fd-idle-ms</code> default directs the server to close
     * connections that are idle for 60 seconds which can defeat the purpose of
     * keeping connections in reserve for a future burst of activity.
     *
     * If server <code>proto-fd-idle-ms</code> is changed, client {@link
     * Config#maxSocketIdle} should also be changed to be a few seconds less
     * than <code>proto-fd-idle-ms</code>.
     *
     * @default 0
     */
    public minConnsPerNode?: number;
    /**
     * Configuration values for the mod-lua user path.
     *
     * If you are using user-defined functions (UDF) for processing
     * query results (i.e. aggregations), then you will find it useful to set
     * the <code>modlua</code> settings. Of particular importance is the
     * <code>modelua.userPath</code>, which allows you to define a path to where
     * the client library will look for Lua files for processing.
     *
     */
    public modlua: ModLua;

    /**
     * The password to use when authenticating to the cluster.
     */
    public password?: string;

    /**
     * Global client policies.
     *
     * The configuration defines default policies for the
     * application. Policies define the behavior of the client, which can be
     * global for all uses of a single type of command, or local to a single
     * use of an command.
     *
     * Each database command accepts a policy for that command as an
     * argument. This is considered a local policy, and is a single use policy.
     * This local policy supersedes any global policy defined.
     *
     * If a value of the policy is not defined, then the rule is to fallback to
     * the global policy for that command. If the global policy for that
     * command is undefined, then the global default value will be used.
     *
     * If you find that you have behavior that you want every use of an
     * command to utilize, then you can specify the default policy as
     * {@link Config#policies}.
     *
     * For example, the {@link Client#put} command takes a {@link
     * WritePolicy} parameter. If you find yourself setting the {@link
     * WritePolicy#key} policy value for every call to {@link Client.put}, then
     * you may find it beneficial to set the global {@link WritePolicy} in
     * {@link Config#policies}, which all write commands will use.
     *     *
     * @example <caption>Setting a default <code>key</code> policy for all write commands</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   policies: {
     *     write: new Aerospike.WritePolicy({
     *       key: Aerospike.policy.key.SEND,
     *       socketTimeout : 0,
     *       totalTimeout : 0
     *     })
     *   }
     * }
     *
     * let key = new Aerospike.Key('test', 'demo', 123)
     *
     * Aerospike.connect(config)
     *   .then(client => {
     *     return client.put(key, {int: 42})
     *       .then(() => client.close())
     *       .catch(error => {
     *         throw error
     *         client.close()
     *       })
     *   })
     *   .catch(console.error)
     */
    public policies: ConfigPolicies;
    /**
     * Default port to use for any host address, that does not
     * explicitly specify a port number. Default is 3000.
     *      *
     * @since v2.4
     */
    public port: number;
    /**
     * Track server rack data.
     *
     * This field is useful when directing read commands to the
     * server node that contains the key and exists on the same rack as the
     * client. This serves to lower cloud provider costs when nodes are
     * distributed across different racks/data centers.
     *
     * {@link rackId} config, {@link
     * policy.replica.PREFER_RACK} replica policy, and server
     * rack configuration must also be set to enable this functionality.
     *
     * @default false
     *
     * @since 3.8.0
     */
    public rackAware?: boolean;
    /**
     *  Rack where this client instance resides.
     *
     * {@link rackAware} config, {@link policy.replica.PREFER_RACK} replica policy, and server
     * rack configuration must also be set to enable this functionality.
     *
     * @default 0
     *
     * @since 3.8.0
     */
    public rackId?: number;
    /**
     * List of preferred racks in order of preference. If rack_ids is set, rack_id is ignored.
     *
     * @default null
     */
    public rackIds?: number[];
    /**
     * Shared memory configuration.
     *
     * This allows multiple client instances running in separate
     * processes on the same machine to share cluster status, including nodes and
     * data partition maps. Each shared memory segment contains state for one
     * Aerospike cluster. If there are multiple Aerospike clusters, a different
     * <code>key</code> must be defined for each cluster.
     *
     * @see {@link http://www.aerospike.com/docs/client/c/usage/shm.html#operational-notes|Operational Notes}
     *
     * @example <caption>Using shared memory in a clustered setup</caption>
     *
     * const Aerospike = require('aerospike')
     * const cluster = require('cluster')
     *
     * const config = {
     *   sharedMemory: {
     *     key: 0xa5000000
     *   }
     * }
     * const client = Aerospike.client(config)
     * const noWorkers = 4
     *
     * if (cluster.isMaster) {
     *   // spawn new worker processes
     *   for (var i = 0; i < noWorkers; i++) {
     *     cluster.fork()
     *   }
     * } else {
     *   // connect to Aerospike cluster in each worker process
     *   client.connect((err) => { if (err) throw err })
     *
     *   // handle incoming HTTP requests, etc.
     *   // http.createServer((request, response) => { ... })
     *
     *   // close DB connection on shutdown
     *   client.close()
     * }
     */
    public sharedMemory?: SharedMemory;

    /**
     * Polling interval in milliseconds for cluster tender. There is no
     * minimum; a shorter interval finds cluster changes sooner.
     *
     * @default 1000
     */
    public tenderInterval?: number;
    /**
     * Configure Transport Layer Security (TLS) parameters for secure
     * connections to the database cluster. TLS connections are not supported as
     * of Aerospike Server v3.9 and depend on a future server release.
     *
     * @since v2.4
     */
    public tls?: TLSInfo;
    /**
     * Whether the client should use the server's
     * <code>alternate-access-address</code> instead of the
     * <code>access-address</code>.
     *
     * @default false
     *
     * @since v3.7.1
     */
    public useAlternateAccessAddress: boolean;
    /**
     * The user name to use when authenticating to the cluster.
     *
     * Leave empty for clusters running without access management.
     * (Security features are available in the Aerospike Database Enterprise
     * Edition.)
     *
     */
    public user?: string;

    /**
     * Construct an instance of the Config class.
     */
    constructor(config?: ConfigOptions);

    /**
     * Set default policies from the given policy values.
     *
     * @param policies - one or more default policies
     * @throws {TypeError} if any of the properties of the policies object is not
     * a valid policy type
     */
    public setDefaultPolicies(policies?: ConfigPolicies): void;
}

/**
 * All the decimal values with valid fractions (e.g. 123.45) will be
 * stored as double data type in Aerospike. To store decimal values with 0
 * fraction as double, the value needs to be wrapped in a `Double` class
 * instance
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 * const Double = Aerospike.Double
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0})
 *   }
 * }
 * // (1.0) must be wrapped with "Double" in order to be added to another double.
 * // (6.283) does not need to be wrapped, but it may be wrapped if convenient.
 * ops = [Aerospike.operations.incr('d', 6.283),
 *        Aerospike.operations.incr('d', new Double(1.0))]
 * const key = new Aerospike.Key('test', 'demo', 'myDouble')
 * var record = { d: 3.1415 }
 * Aerospike.connect(config, (error, client) => {
 *   if (error) throw error
 *   client.put(key, record, (error) => {
 *     if (error) throw error
 *     client.operate(key, ops, (error) => {
 *       if (error) throw error
 *       client.get(key, (error, record) => {
 *         console.log(record.bins.d) // => 10.4245
 *         client.close()
 *       })
 *     })
 *   })
 * })
 */
export class Double {
    /**
     *  Creates a new Double instance.
     *
     * @param value - The value of the double.
     */
    constructor(value: number);
    /**
     * Value represented as a Double.
     */
    public Double: number;
    /**
     * Returns Double value to user.
     */
    public value(): number;
}

/**
 *
 * Error raised by the client when execution of a database command fails. This
 * may be either due to an error status code returned by the server, or caused
 * by an error condition that occured on the client side.
 *
 * @example <caption>Expected output: "Error: 127.0.0.1:3000 Record does not exist in database. May be returned by read, or write with policy Aerospike.policy.exists.UPDATE [2]"</caption>
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0})
 *   }
 * }
 *
 * let key = new Aerospike.Key('test', 'key', 'does_not_exist')
 * Aerospike.connect()
 *   .then(client => {
 *     client.get(key)
 *       .then(record => console.info(record))
 *       .catch(error => console.error(`Error: ${error.message} [${error.code}]`))
 *       .then(() => client.close())
 *   })
 */
export class AerospikeError extends Error {
    /**
     * Numeric status code returned by the server or the client.
     *     *
     * @see {@link statusNamespace} contains the full list of possible status codes.
     */
    readonly code: typeof statusNamespace[keyof typeof statusNamespace];
    /**
     * Command during which the error occurred.
     */
    readonly command: any | null;
    /**
     * C/C++ function name in which the error occurred.
     */
    readonly func?: string | null;
    /**
     * File name of the C/C++ source file in which the error occurred.
     */
    readonly file?: string | null;
    /**
     * Line number in the C/C++ source file in which the error occurred.
     *
     * @type {?number}
     */
    readonly line?: number | null;
    /**
     * It is possible that a write command completed even though the client
     * returned this error. This may be the case when a client error occurs
     * (like timeout) after the command was sent to the server.
     */
    readonly inDoubt?: boolean;
    /**
     * Server error detail subcode. When {@link BasePolicy#errorDetailVerbosity}
     * is >= 1 and the server returns structured error details, this field
     * contains the numeric subcode. Zero when no subcode was returned.
     *
     * Subcode values are only meaningful paired with {@link #code}.
     *
     * @see {@link subcodeNamespace}
     */
    readonly subcode: number;
    /**
     * Constructs a new instace of AerospikeError.
     */
    constructor(message?: string, command?: any);
    private static fromASError(asError: AerospikeError | Error | null, command?: AerospikeError): AerospikeError;
    private static copyASErrorProperties(target: AerospikeError, source: Error): void;
    private static formatMessage(message: string, code: typeof statusNamespace[keyof typeof statusNamespace]): string;
    private setStackTrace(stack: string): void;
    /**
     * Indicates whether the error originated on the database server.
     *
     * @returns <code>true</code> if the server raised the error, <code>false</code> otherwise.
     */
    public isServerError(): boolean;
    /**
     * The {@link Client} instance associated with this error, if any.
     *
     * @since v3.7.0
     *
     * @example <caption>Closing the client connection, when an error occurs:</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     *
     * Aerospike.connect(config).then(async client => {
     *   await client.put(new Aerospike.Key('demo', 'test', 'foo'), { 'foo': 'bar' })
     *   client.close()
     * }).catch(error => {
     *   console.error('Error: %s [%i]', error.message, error.code)
     *   if (error.client) error.client.close()
     * })
     */
    get client(): Client | void;
}

/**
 * Representation of a GeoJSON value. Since GeoJSON values are JSON
 * objects they need to be wrapped in the <code>GeoJSON</code> class so that
 * the client can distinguish them from other types of objects.
 *
 * For more information, please refer to the section on
 * <a href="https://docs.aerospike.com/server/guide/data-types/geospatial" title="Aerospike Geospatial Data Type">&uArr;Geospatial Data Type</a>
 * in the Aerospike technical documentation.
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 * const GeoJSON = Aerospike.GeoJSON
 * const Key = Aerospike.Key
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
 *
 *   }
 * }
 * Aerospike.connect(config, (error, client) => {
 *   if (error) throw error
 *   let key = new Key('test', 'demo', 'bob')
 *   let location = new GeoJSON({type: 'Point', coordinates: [103.913, 1.308]})
 *   client.put(key, {loc: location}, (error) => {
 *     if (error) throw error
 *     client.get(key, (error, record) => {
 *       if (error) throw error
 *       console.log(record.bins.loc) // => {"type":"Point","coordinates":[103.913,1.308]}
 *       client.close()
 *     })
 *   })
 * })
 *
 */
export class GeoJSON {
    /**
     * Creates a new GeoJSON instance.
     *
     * @param json - GeoJSON value; the constructor accepts
     * either a string representation of the JSON object, or a JS object.
     */
    constructor(json: string | object);
    /**
     *
     * Helper function to create a new GeoJSON geometry object
     * representing a circle with the given coordinates and radius.
     *
     * @param lng - Longitude of the center point.
     * @param lat - Latitude of the center point.
     * @param radius - Radius in meters.
     * @returns a GeoJSON representation of the circle.
     *
     * @see [Aerospike GeoJSON Extension]{@link https://www.aerospike.com/docs/guide/geospatial.html#aerospike-geojson-extension}
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const GeoJSON = Aerospike.GeoJSON
     *
     * let point = GeoJSON.Circle(103.913, 1.308, 5000)
     */
    static Circle: {
        new (lng: number, lat: number, radius: number);
    };
    /**
     *
     * Helper function to create a new GeoJSON object representing the
     * point with the given coordinates.
     *
     * @param lng - Longitude
     * @param lat - Latitude
     *
     * @returns a GeoJSON representation of the point
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const GeoJSON = Aerospike.GeoJSON
     *
     * let point = GeoJSON.Point(103.913, 1.308)
     */
    static Point: {
        new (lng: number, lat: number);
    };
    /**
     *
     * Helper function to create a new GeoJSON object representing the
     * polygon with the given coordinates.
     *
     * @param coordinates - one or more coordinate pairs (lng, lat)
     * describing the polygon.
     *
     * @returns a GeoJSON representation of the polygon.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const GeoJSON = Aerospike.GeoJSON
     *
     * let polygon = GeoJSON.Polygon([102.913, 0.308], [102.913, 2.308], [104.913, 2.308], [104.913, 0.308], [102.913, 0.308])
     */
    static Polygon: {
        new (...coordinates: number[][]);
    };
    public str?: string;
    /**
     * Returns the GeoJSON value as a JS object.
     *
     */
    public toJSON(): GeoJSONType;
    /**
     * Returns the GeoJSON value as a string
     *
     */
    public toString(): string;
    /**
     * Alias for {@link GeoJSON#toJSON}. Returns the GeoJSON value as a JS object.
     *
     * @return {Object}
     */
    public value(): GeoJSONType;

}
/**
 * Return type of {@link UdfJob.info} and {@link IndexJob.info}
 */
export interface SindexInfo {
    /**
     * Percentage indicating the progress of secondary index populate phase.
     */
    load_pct: number;
}

/**
 * Job class for waiting for UDF module registration/deregistration
 * to complete across an entire Aerospike cluster.
 *
 *
 * @see {@link Client#udfRegister}
 * @see {@link Client#udfRemove}
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 *
 * let path = './udf/my_module.lua'
 *
 * Aerospike.connect()
 *   .then(client => {
 *     client.udfRegister(path)
 *     .then(job => job.wait())
 *     .then(() => {
 *       console.info('UDF module %s was registered successfully', path)
 *       client.close()
 *     })
 *     .catch(error => {
 *       console.error('Error registering UDF module:', error)
 *       client.close()
 *     })
 *   })
 *   .catch(error => console.error('Error connecting to cluster:',  error))
 */
export class UdfJob extends Job<SindexInfo> {
    /**
     * Path to UDF.
     */
    udfModule: string;
    /**
     * UDF Command type. Acceptable values are {@link REGISTER} and {@link UNREGISTER}
     */
    command: string;
    /**
     * UDF Register command code.
     */
    static REGISTER: string;
    /**
     * UDF un-register command code.
     */
    static UNREGISTER: string;
    /**
     * Constructs a new UdfJob instance.
     */
    constructor(client: Client, namespace: string, indexName: string);
}

/**
 * Potentially long-running index creation job.
 *
 * @see {@link Client#createIndex}
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   policies: {
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0})
 *   }
 * }
 *
 * let binName = 'food'
 * let indexName = 'foodIndex'
 * let options = {
 *   ns: 'test',
 *   set: 'demo',
 *   bin: binName,
 *   index: indexName,
 *   datatype: Aerospike.indexDataType.STRING
 * }
 *
 * Aerospike.connect(config)
 *   .then(client => {
 *     client.put(new Aerospike.Key('test', 'demo', 'mykey1'), {location: "Kale"})
 *     .then((result) => {
 *       client.createIndex(options)
 *       .then(job => job.wait())
 *       .then(() => {
 *         console.info('secondary index (SI) %s on %s was created successfully', indexName, binName)
 *         client.indexRemove('test', indexName)
 *         .then(() => {
 *           client.close()
 *         })
 *         .catch(error => {
 *           console.error('Error removing index:', error)
 *           client.close()
 *         })
 *       })
 *       .catch(error => {
 *         console.error('Error creating index:', error)
 *         client.close()
 *       })
 *     })
 *     .catch(error => {
 *         console.error('Error writing record:', error)
 *         client.close()
 *       })
 *   })
 *   .catch(error => console.error('Error connecting to cluster:',  error))
 */
export class IndexJob extends Job<SindexInfo> {
    /**
     * Namespace for the Job.
     */
    public namespace: string;
    /**
     * Name of the Secondary Index.
     */
    public indexName: string;
    /**
     * Constructs
     */
    constructor(client: Client, namespace: string, indexName: string);
}

/**
 * Details the progress of a {@link Job}.
 */
export interface JobInfoResponse {
    /**
     * progress percentage of the job.
     */
    progressPct: number;
    /**
     * number of scanned records.
     */
    recordsRead: number;
    /**
     * current completion status. See {@link jobStatus} for possible values.
     */
    status: jobStatus;
}

/**
 * Potentially long-running background job.
 *
 * @see {@link Scan#background}
 * @see {@link Query#background}
 */
export class Job<T = JobInfoResponse> {
    /**
     * Client instance managing the {@link Job}
     */
    public client: Client;
    /**
     * Identification number asssociated with the Job.
     */
    public jobID: number;
    /**
     * Database command associated with the Job. `query` and `scan` are the possible values`
     */
    public module: string;
    /**
     * Constructs a new Job instance
     */
    constructor(client: Client, jobID: number, module: string);
    /**
     * For internal use only.
     */
    private static safeRandomJobID(): number;
    /**
     * Repeatedly execute the given status function until it either indicates that
     * the job has completed or returns an error.
     *
     */
    private static pollUntilDone(statusFunction: () => Promise<boolean>, pollInterval?: number): Promise<void>;
    /**
     * For internal use only.
     */
    private hasCompleted(info: JobInfoResponse): boolean;
    /**
     * Fetch job info once to check if the job has completed.
     */
    private checkStatus(): Promise<boolean>;
    /**
     *
     * Check the progress of a background job running on the database.
     *
     * @param policy - The Info Policy to use for this command.
     *
     * @return A Promise that resolves to the job info.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     scan : new Aerospike.ScanPolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * }
     * Aerospike.connect(config, (error, client) => {
     *   if (error) throw error
     *
     *   var scan = client.scan('test', 'demo')
     *   scan.background('myUdfModule', 'myUdfFunction', (error, job) => {
     *     if (error) throw error
     *     var timer = setInterval(() => {
     *       job.info((error, info) => {
     *         if (error) throw error
     *         console.info('scan status: %d (%d%% complete, %d records scanned)', info.status, info.progressPct, info.recordsRead)
     *         if (info.status === Aerospike.jobStatus.COMPLETED) {
     *           console.info('scan completed!')
     *           clearInterval(timer)
     *           client.close()
     *         }
     *       })
     *     }, 1000)
     *   })
     * })
     */
    public info(policy?: policy.InfoPolicy): Promise<JobInfoResponse>;
    /**
     * @param callback - The function to call with the job info response.
     */
    public info(callback: TypedCallback<T>): void;
    /**
     * @param policy - The Info Policy to use for this command.
     * @param callback - The function to call with the job info response.
     */
    public info(policy: policy.InfoPolicy, callback: TypedCallback<JobInfoResponse>): void;
    /**
     *
     * Wait until the task has been completed.
     *
     * @param pollInterval - Interval in milliseconds to use when polling the cluster nodes.  Default is 1000 (ms)
     *
     * @return A Promise that resolves once the job is completed.
     */
    public wait(pollInterval?: number): Promise<void>;
    /**
     * @param callback - The function to call when the task has completed.
     */
    public wait(callback: TypedCallback<void>): void;
    /**
     * @param pollInterval - Interval in milliseconds to use when polling the cluster nodes.  Default is 1000 (ms)
     * @param callback - The function to call when the task has completed.
     */
    public wait(pollInterval: number, callback: TypedCallback<void>): void;
    /**
     *
     * Alias for {@link wait}.  See {@link wait} for usage examples and more.
     *
     * @param pollInterval - Interval in milliseconds to use when polling the cluster nodes.  Default is 1000 (ms)
     *
     * @return A Promise that resolves to the job info.
     */
    public waitUntilDone(pollInterval?: number): Promise<void>;
    /**
     * @param callback - The function to call with the job info response.
     */
    public waitUntilDone(callback: TypedCallback<void>): void;
    /**
     * @param pollInterval - Interval in milliseconds to use when polling the cluster nodes.  Default is 1000 (ms)
     * @param callback - The function to call with the job info response.
     */
    public waitUntilDone(pollInterval: number, callback: TypedCallback<void>): void;
}

/**
 * @class Key
 *
 * A key uniquely identifies a record in the Aerospike database within a given namespace.
 *
 * @remarks
 *
 * ###### Key Digests
 * In your application, you must specify the namespace, set and the key itself
 * to read and write records. When a key is sent to the database, the key value
 * and its set are hashed into a 160-bit digest. When a database command
 * returns a key (e.g. Query or Scan commands) it might contain either the
 * set and key value, or just the digest.
 *
 * @param ns - The Namespace to which the key belongs.
 * @param set - The Set to which the key belongs.
 * @param key - The unique key value. Keys can be
 * strings, integers or an instance of the Buffer class.
 * @param  digest - The digest value of the key.
 *
 * @example <caption>Creating a new {@link Key} instance</caption>
 *
 * const Aerospike = require('aerospike')
 * const Key = Aerospike.Key
 *
 * var key1 = new Key('test', 'demo', 12345)
 * var key2 = new Key('test', 'demo', 'abcde')
 * var key3 = new Key('test', 'demo', Buffer.from([0x62,0x75,0x66,0x66,0x65,0x72]))
 */
export class Key implements KeyOptions {
    /**
     * The Namespace to which the key belongs.
     */
    public ns: string;
    /**
     * he Set to which the key belongs.
     */
    public set: string;
    /**
     * The unique key value. Keys can be
     * strings, integers or an instance of the Buffer class.
     */
    public key: string | number | Buffer;
    /**
     * The digest value of the key.
     */
    public digest: Buffer | undefined;
    /**
     * Constructs a new Key instance.
     *
     * @param ns - The Namespace to which the key belongs.
     * @param set - The Set to which the key belongs.
     * @param key - The unique key value. Keys can be
     * strings, integers or an instance of the Buffer class.
     * @param  digest - The digest value of the key.
     */
    constructor(ns?: string | null, set?: string | null, key?: string | number | Buffer | bigint | null, digest?: Buffer | null);
    private static fromASKey(keyObj: KeyOptions): Key;
    /**
     * Compare the equality of two keys.
     *
     * @param other - {#Key} or {@link KeyOptions} Object for comparison.
     */
    public equals(other: KeyOptions): boolean;
}


export interface RecordMetadata {
    /**
     * The record's remaining time-to-live in seconds, before the record will
     * expire and be removed by the server.
     */
    ttl?: number;
    /**
     * Record modification count.
     */
    gen?: number;
}

/**
 * Stream of database records (full or partial) returned by {@link Query} or {@link Scan} commands.
 *
 * @remarks *Note:* Record stream currently does not support Node.js'
 * <code>Stream#pause</code> and <code>Stream#resume</code> methods, i.e. it
 * always operates in flowing mode. That means data is read from the Aerospike
 * database and provided to your application as fast as possible. If no data
 * event handlers are attached, then data will be lost.
 *
 * #### Aborting a Query/Scan
 *
 * A query or scan command can be aborted by calling the {@link
 * RecordStream#abort} method at any time. It is no possible to continue a
 * record stream, once aborted.
 *
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     scan : new Aerospike.ScanPolicy({socketTimeout : 0, totalTimeout : 0}),
 *    }
 * }
 *
 * Aerospike.connect(config, (error, client) => {
 *   if (error) throw error
 *   var recordsSeen = 0
 *   var scan = client.scan('test', 'demo')
 *   var stream = scan.foreach()
 *
 *   stream.on('error', (error) => {
 *     console.error(error)
 *     throw error
 *   })
 *   stream.on('data', (record) => {
 *     recordsSeen++
 *     console.log(record)
 *     if (recordsSeen > 1000) {
 *       stream.abort() // We've seen enough!
 *     }
 *   })
 *   stream.on('end', () => {
 *     console.info(stream.aborted ? 'scan aborted' : 'scan completed')
 *     client.close()
 *   })
 * })
 */
export class RecordStream extends Stream {
  /**
   * <code>true</code> if the scan has been aborted by the user; <code>false</code> otherwise.
   * @see {@link RecordStream#abort}
   */
    public aborted: boolean;
    /**
     * A {@link Client} instance.
     */
    public client: Client;
    public writable: false;
    public readable: true;
    public _read(): void;
    /**
     * Aborts the query/scan command.
     *
     * Once aborted, it is not possible to resume the stream.
     *
     * @since v2.0
     */
    public abort(): void;
    /**
     * @event 'data'
     * @param listener - Function executed when data is received.
     * Aerospike record incl. bins, key and meta data.
     * Depending on the command, all, some or no bin values will be returned.
     */
    public on<B extends AerospikeBins = AerospikeBins>(event: 'data', listener: (record: AerospikeRecord<B>) => void): this;
    /**
     * @event 'error'
     * @param listener - Function executed upon receipt of an error.
     */
    public on(event: 'error', listener: (error: AerospikeError) => void): this;
    /**
     * @event 'end'
     * @param listener - Function executed upon query end.
     * If set to a valid serialized query, calling {@link Query.foreach} will allow the
     * next page of records to be queried while preserving the progress
     * of the previous query. If set to <code>null</code>, calling {@link Query.foreach} will begin a new query.
     */
    public on(event: 'end', listener: (state: number[]) => void): this;
}

// scan.js
export interface ScanOptions {
    /**
     * List of bin names to select. See
     * {@link Scan#select}.
     */
    select?: string[];
    /**
     * Whether only meta data should be
     * returned. See {@link Scan#nobins}.
     */
    nobins?: boolean;
    /**
     * Whether all cluster nodes
     * should be scanned concurrently. See {@link Scan#concurrent}.
     */
    concurrent?: boolean;
    /**
     * The time-to-live (expiration) of the record in seconds.
     * See {@link Scan#ttl}.
     */
    ttl?: number;
    /**
     * Enables pagination.
     */
    paginate?: boolean;
      /**
       * If set to a valid serialized scan, calling {@link Scan#foreach} will allow the next page of records to be queried while preserving the progress
       * of the previous scan. If set to <code>null</code>, calling {@link Scan#foreach} will begin a new scan.
       */
    scanState?: number[];

    /**
     * Read operations to be executed in a foreground scan.
     * See {@link Scan#ops}.
     */
    ops?: operations.Operation[];
}
/**
 *
 * @deprecated since server 6.0
 *
 * @remarks The scan object created by calling {@link Client#scan} is used
 * for executing record scans on the specified namespace and set (optional).
 * Scans can return a set of records as a {@link RecordStream} or apply an
 * Aerospike UDF (user-defined function) on each of the records on the server.
 *
 * #### Scan is obsolete in server 6.0
 * Use query methods implemented by {@link Client#query}.
 * For more information, please refer to the section on
 * <a href="https://docs.aerospike.com/server/guide/scan#historical-evolution-of-scan-features">&uArr;Historical evolution of scan features</a>
 * in the Aerospike technical documentation.
 *
 * #### Selecting Bins
 *
 * Using {@link Scan#select} it is possible to select a subset of bins which
 * should be returned by the query. If no bins are selected, then the whole
 * record will be returned. If the {@link Scan#nobins} property is set to
 * <code>true</code> the only the record meta data (ttl, generation, etc.) will
 * be returned.
 *
 * #### Executing a Scan
 *
 * A scan is executed using {@link Scan#foreach}. The method returns a {@link
 * RecordStream} which emits a <code>data</code> event for each record returned
 * by the scan. The scan can be aborted at any time by calling
 * {@link RecordStream#abort}.
 *
 * #### Executing Record UDFs using Background Scans
 *
 * Record UDFs perform commands on a single record such as updating records
 * based on a set of parameters. Using {@link Scan#background} you can run a
 * Record UDF on the result set of a scan. Scans using Records UDFs are run
 * in the background on the server and do not return the records to the client.
 *
 * For additional information please refer to the section on
 * <a href="http://www.aerospike.com/docs/guide/record_udf.html">&uArr;Record UDFs</a>
 * in the Aerospike technical documentation.
 *
 * #### Scan pagination
 *
 * Scan pagination allows for queries return records in pages rather than all at once.
 * To enable scan pagination, the scan property {@link Scan#paginate} must be true
 * and the previously stated scan policy {@link ScanPolicy#maxRecords} must be set to a
 * nonzero positive integer in order to specify a maximum page size.
 *
 * When a page is complete, {@link RecordStream} event {@link RecordStream#on 'error'} will
 * emit a {@link Scan#scanState} object containing a serialized version of the scan.
 * This serialized scan, if be assigned back to {@link Scan#scanState}, allows the scan
 * to retrieve the next page of records in the scan upon calling {@link Scan#foreach}.
 * If {@link RecordStream#on 'error'} emits an <code>undefined</code> object, either {@link Scan#paginate}
 * is not <code>true</code>, or the scan has successfully returned all the specified records.
 *
 * For additional information and examples, please refer to the {@link Scan#paginate} section
 * below.
 *
 * @param {Client} client - A client instance.
 * @param {string} ns - The namescape.
 * @param {string} set - The name of a set.
 * @param {object} [options] - Scan parameters.
 * @param {Array<string>} [options.select] - List of bin names to select. See
 * {@link Scan#select}.
 * @param {boolean} [options.nobins=false] - Whether only meta data should be
 * returned. See {@link Scan#nobins}.
 * @param {boolean} [options.concurrent=false] - Whether all cluster nodes
 * should be scanned concurrently. See {@link Scan#concurrent}.
 * @param {boolean} [options.ttl=0] - The time-to-live (expiration) of the record in seconds.
 * See {@link Scan#ttl}.
 *
 *
 * @see {@link Client#scan} to create new instances of this class.
 *
 * @since v2.0
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     scan : new Aerospike.ScanPolicy({socketTimeout : 0, totalTimeout : 0}),
 *    }
 * }
 *
 * Aerospike.connect(config, (error, client) => {
 *   if (error) throw error
 *
 *   const scan = client.scan('test', 'demo')
 *   let recordsSeen = 0
 *   const stream = scan.foreach()
 *   stream.on('error', (error) => { throw error })
 *   stream.on('end', () => client.close())
 *   stream.on('data', (record) => {
 *     console.log(record)
 *     recordsSeen++
 *     if (recordsSeen > 100) stream.abort() // We've seen enough!
 *   })
 * })
 */
export class Scan {
    /**
     * Client instance.
     */
    public client: Client;
    /**
     * Namespace to scan.
     */
    public ns: string;
    /**
     * Name of the set to scan.
     */
    public set: string;
    /**
     * List of bin names to be selected by the scan. If a scan specifies bins to
     * be selected, then only those bins will be returned. If no bins are
     * selected, then all bins will be returned (unless {@link Scan#nobins} is
     * set to <code>true</code>).
     *
     * @see Use {@link Scan#select} to specify the bins to select.
     */
    public selected?: string[];
    /**
     * If set to <code>true</code>, the scan will return only meta data, and exclude bins.
     *
     */
    public nobins?: boolean;
      /**
       * If set to <code>true</code>, all cluster nodes will be scanned in parallel.
       *
       */
    public concurrent?: boolean;
    /**
     *
     */
    public udf?: UDF;
    /**
     * Operations to be executed in the scan.
     * If {@link Scan#operate} is called, it will set this property to the operations argument it received.
     *
     * Mutually exclusive with {@link Scan#selected}: a scan that sets both
     * fails with an {@link AerospikeError} whose code is `ERR_PARAM`.
     */
    public ops?: operations.Operation[];
    /**
     *
     */
    public ttl?: number;
    /**
     * If set to <code>true</code>, paginated queries are enabled. In order to receive paginated
     * results, the {@link ScanPolicy#maxRecords} property must assign a nonzero integer value.
     *
     *
     * @example <caption>Asynchronous pagination over a set of thirty records with {@link Scan#foreach}.</caption>
     *
     * const Aerospike = require('./lib/aerospike');
     * // Define host configuration
     * let config = {
     *   hosts: '34.213.88.142:3000',
     *   policies: {
     *     batchWrite : new Aerospike.BatchWritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * };
     *
     * var batchRecords = []
     * for(let i = 0; i < 30; i++){
     *   batchRecords.push({
     *     type: Aerospike.batchType.BATCH_WRITE,
     *     key: new Aerospike.Key('test', 'demo', 'key' + i),
     *     ops:[Aerospike.operations.write('exampleBin', i)]
     *   })
     * }
     *
     * ;(async function() {
     *   try {
     *     client = await Aerospike.connect(config)
     *     await client.truncate('test', 'demo', 0)
     *     await client.batchWrite(batchRecords, {socketTimeout : 0, totalTimeout : 0})
     *
     *     const scan = client.scan('test', 'demo', {paginate: true})
     *     do {
     *       const stream = scan.foreach({maxRecords: 11})
     *       stream.on('error', (error) => { throw error })
     *       stream.on('data', (record) => {
     *         console.log(record.bins)
     *       })
     *       await new Promise(resolve => {
     *         stream.on('end', (scanState) => {
     *           scan.nextPage(scanState)
     *           console.log(scan.scanState)
     *           resolve()
     *         })
     *       })
     *     } while (scan.hasNextPage())
     *
     *   } catch (error) {
     *     console.error('An error occurred at some point.', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     *
     * @example <caption>Asynchronous pagination over a set of thirty records with {@link Scan#foreach}.</caption>
     *
     * const Aerospike = require('./lib/aerospike');
     * // Define host configuration
     * let config = {
     *   hosts: '34.213.88.142:3000',
     *   policies: {
     *     batchWrite : new Aerospike.BatchWritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * };
     *
     * var batchRecords = []
     * for(let i = 0; i < 30; i++){
     *   batchRecords.push({
     *     type: Aerospike.batchType.BATCH_WRITE,
     *     key: new Aerospike.Key('test', 'demo', 'key' + i),
     *     ops:[Aerospike.operations.write('exampleBin', i)]
     *   })
     * }
     *
     * ;(async function() {
     *   try {
     *     client = await Aerospike.connect(config)
     *     await client.truncate('test', 'demo', 0)
     *     await client.batchWrite(batchRecords, {socketTimeout : 0, totalTimeout : 0})
     *
     *     const scan = client.scan('test', 'demo', {paginate: true})
     *     let allResults = []
     *     let results = await scan.results({maxRecords: 11})
     *     allResults = [...allResults, ...results]
     *
     *
     *     results = await scan.results({maxRecords: 11})
     *     allResults = [...allResults, ...results]
     *
     *     results = await scan.results({maxRecords: 11})
     *     allResults = [...allResults, ...results]
     *
     *     console.log("Records returned in total: " + allResults.length)  // Should be 30 records
     *
     *   } catch (error) {
     *     console.error('An error occurred at some point.', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     *
     */
    public paginate?: boolean;
    /**
     * If set to <code>true</code>, the scan will return only those belongs to partitions.
     *
     */
    private pfEnabled?: boolean;
  /**
   * If set to a valid serialized scan, calling {@link Scan#foreach} will allow the next page of records to be queried while preserving the progress
   * of the previous scan. If set to <code>null</code>, calling {@link Scan#foreach} will begin a new scan.
   */
    public scanState?: number[];
    /**
     * Constructs a new Scan instance.
     */
    constructor(client: Client, ns: string, set: string, options?: ScanOptions);
    /**
     * Checks compiliation status of a paginated scan.
     *
     * @remarks If <code>false</code> is returned, there are no more records left in the scan, and the scan is complete.
     * If <code>true</code> is returned, calling {@link Scan#foreach} will continue from the state specified by {@link Scan#scanState}.
     *
     * @returns `True` if a next page exists, `false` otherwise
     */
    public hasNextPage(): boolean;
    /**
     * Sets {@link Scan#scanState} to the value specified by the <code>state</code> argument.
     *
     * @remarks setter function for the {@link Scan#scanState} member variable.
     *
     * @param state - serialized scan emitted from the {@link RecordStream#on 'error'} event.
     */
    public nextPage(state: number[]): void;
    /**
     *
     * Specify the begin and count of the partitions
     * to be scanned by the scan foreach op.
     *
     * @remarks If a scan specifies partitions begin and count,
     * then only those partitons will be scanned and returned.
     * If no partitions are specified,
     * then all partitions will be scanned and returned.
     *
     * @param begin - Start partition number to scan.
     * @param count - Number of partitions from the start to scan.
     * @param digest - Start from this digest if it is specified.
     */
    public partitions(begin: number, count: number, digest?: Buffer)
    /**
     *
     * Specify the names of bins to be selected by the scan.
     *
     * @remarks If a scan specifies bins to be selected, then only those bins
     * will be returned. If no bins are selected, then all bins will be returned.
     * (Unless {@link Scan#nobins} is set to <code>true</code>.)
     *
     * @param bins - List of bin names to return.
     */
    public select(bins: string[]): void;
    /**
     * Specify the names of bins to be selected by the scan.
     *
     * @remarks If a scan specifies bins to be selected, then only those bins
     * will be returned. If no bins are selected, then all bins will be returned.
     * (Unless {@link Scan#nobins} is set to <code>true</code>.)
     *
     * @param bins - Spread of bin names to return.
     */
    public select(...bins: string[]): void;
    /**
     * Perform a read-write background scan and apply a Lua user-defined
     * function (UDF) to each record.
     *
     * @remarks When a background scan is initiated, the client will not wait
     * for results from the database. Instead a {@link Job} instance will be
     * returned, which can be used to query the scan status on the database.
     *
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param udfArgs - Arguments for the function.
     * @param policy - The Scan Policy to use for this command.
     * @param scanID - Job ID to use for the scan; will be assigned
     * randomly if zero or undefined.
     *
     * @returns A Promise that resolves to a Job instance.
     */
    public background(udfModule: string, udfFunction: string, udfArgs?: AerospikeBinValue[], policy?: policy.ScanPolicy, scanID?: number): Promise<Job>;
    /**
     *
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param callback - The function to call when the command completes.
     */
    public background(udfModule: string, udfFunction: string, callback: TypedCallback<Job>): void;
    /**
     *
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param udfArgs - Arguments for the function.
     * @param callback - The function to call when the command completes.
     */
    public background(udfModule: string, udfFunction: string, udfArgs: AerospikeBinValue[], callback: TypedCallback<Job>): void;
    /**
     *
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param udfArgs - Arguments for the function.
     * @param policy - The Scan Policy to use for this command.
     * @param callback - The function to call when the command completes.
     */
    public background(udfModule: string, udfFunction: string, udfArgs: AerospikeBinValue[], policy: policy.ScanPolicy, callback: TypedCallback<Job>): void;
    /**
     *
     * @param udfModule - UDF module name.
     * @param udfFunction - UDF function name.
     * @param udfArgs - Arguments for the function.
     * @param policy - The Scan Policy to use for this command.
     * @param scanID - Job ID to use for the scan; will be assigned
     * randomly if zero or undefined.
     * @param callback - The function to call when the command completes.
     */
    public background(udfModule: string, udfFunction: string, udfArgs: AerospikeBinValue[], policy: policy.ScanPolicy, scanID: number, callback: TypedCallback<Job>): void;
    /**
     * Applies write operations to all matching records.
     *
     * @remarks Performs a background scan and applies one or more write
     * operations to all records. Neither the records nor the results of the
     * operations are returned to the client. Instead a {@link Job} instance will
     * be returned, which can be used to query the scan status.
     *
     * This method requires server >= 3.7.0.
     *
     * @param operations - List of write
     * operations to perform on the matching records.
     * @param policy - The Scan Policy to use for this command.
     * @param scanID - Job ID to use for the scan; will be assigned
     * randomly if zero or undefined.
     *
     * @returns A Promise that resolves to a Job instance.
     *
     * @since v3.14.0
     *
     * @example <caption>Increment count bin on all records in set using a background scan</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     scan : new Aerospike.ScanPolicy({socketTimeout : 0, totalTimeout : 0})
     *    }
     * }
     *
     * Aerospike.connect(config).then(async (client) => {
     *   const scan = client.scan('namespace', 'set')
     *   const ops = [Aerospike.operations.incr('count', 1)]
     *   const job = await scan.operate(ops)
     *   await job.waitUntilDone()
     *   client.close()
     * })
     */
    public operate(operations: operations.Operation[], policy?: policy.ScanPolicy, scanID?: number): Promise<Job>;
    /**
     * @param operations - List of write
     * operations to perform on the matching records.
     * @param policy - The Scan Policy to use for this command.
     * @param scanID - Job ID to use for the scan; will be assigned
     * randomly if zero or undefined.
     * @param callback - The function to call when the command completes.
     */
    public operate(operations: operations.Operation[], policy: policy.ScanPolicy, scanID: number, callback: TypedCallback<Job>): void;
    /**
     *
     * Executes the Scan and collects the results into an array. On paginated queries,
     * preparing the next page is also handled automatically.
     *
     * @remarks This method returns a Promise that contains the scan results
     * as an array of records, when fulfilled. It should only be used if the scan
     * is expected to return only few records; otherwise it is recommended to use
     * {@link Scan#foreach}, which returns the results as a {@link RecordStream}
     * instead.
     *
     * If pagination is enabled, the data emitted from the {@link  RecordStream#on 'error'} 
     * event will automatically be assigned to {@link Scan#scanState}, allowing the next page
     * of records to be queried if {@link Scan#foreach} or {@link Scan#results} is called.
     *
     * @param {ScanPolicy} [policy] - The Scan Policy to use for this operation.
     *
     * @returns {Promise<RecordObject[]>}
     */
    public results<B extends AerospikeBins = AerospikeBins>( policy?: policy.ScanPolicy): Promise<AerospikeRecord<B>[]>;
    /**
     *
     * Performs a read-only scan on each node in the cluster. As the scan
     * iterates through each partition, it returns the current version of each
     * record to the client.
     *
     * @param policy - The Scan Policy to use for this command.
     * @param dataCb - The function to call when the
     * command completes with the results of the command; if no callback
     * function is provided, the method returns a <code>Promise<code> instead.
     * @param errorCb - Callback function called when there is an error.
     * @param endCb -  Callback function called when an operation has completed.
     */
    public foreach<B extends AerospikeBins = AerospikeBins>(policy?: policy.ScanPolicy | null, dataCb?: (data: AerospikeRecord<B>) => void, errorCb?: (error: Error) => void, endCb?: () => void): RecordStream;
}

/**
 *
 * The info protocol provides access to configuration and
 * statistics for the Aerospike server. This module provides the {@link
 * info.parse | parse} utility function for parsing the info
 * data returned by the Aerospike server.
 *
 * @see {@link Client#info}
 * @see <a href="http://www.aerospike.com/docs/reference/info" title="Info Command Reference">&uArr;Info Command Reference</a>
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 * }
 * Aerospike.connect(config, (error, client) => {
 *   if (error) throw error
 *
 *   var cmd = 'build\nfeatures'
 *   client.infoAny(cmd, (err, infoStr) => {
 *     if (err) {
 *       console.error('error retrieving info for cmd "%s": %s [%d]',
   *       cmd, err.message, err.code)
 *     } else {
 *       var info = Aerospike.info.parse(infoStr)
 *       console.log(info) // => { build: '3.12.0',
 *                         //      features: [
 *                         //        'cdt-list',
 *                         //        'pipelining',
 *                         //        'geo',
 *                         //        ...,
 *                         //        'udf' ] }
 *     }
 *     client.close()
 *   })
 * })
 */
export namespace info {
    /**
     *
     * Parses the info string returned from a cluster node into key-value pairs.
     *
     * @param info - The info string returned by the cluster node.
     *
     * @returns key-value pairs in an {@link Record}
     *
     * @since v2.6
     */
    export function parse(info: string): Record<string, any>;
}

/**
 * The {@link features} module contains a list of the
 * feature strings used by the Aerospike server.
 *
 */
export namespace features {
    /**
     * CDT_MAP feature string.
     */
    export const CDT_MAP: 'cdt-map';
    /**
     * CDT_LIST feature string.
     */
    export const CDT_LIST: 'cdt-list';
    /**
     * BLOB_BITS feature string.
     */
    export const BLOB_BITS: 'blob-bits';
}

export const Record: typeof AerospikeRecord;
export function print(err: Error, result: any): void;
/**
 *
 * Release event loop resources held by the module, which could keep
 * the Node.js event loop from shutting down properly.
 *
 * @remarks This method releases some event loop resources held by the
 * Aerospike module and the Aerospike C client library, such as libuv handles
 * and timers. If not released, these handles will prevent the Node.js event
 * loop from shutting down, i.e. it will keep your application from
 * terminating.
 *
 * The Aerospike module keeps an internal counter of active {@link Client}
 * instances, i.e. instances which have not been <code>close()</code>'d yet. If
 * a client is closed and the counter reaches zero, this method will be called
 * automatically, unless {@link Client#close} is called with
 * <code>releaseEventLoop</code> set to <code>false</code>. (The default is
 * <code>true</code>.)
 *
 * If an application needs to create multiple client instance, i.e. to connect
 * to multiple, different clusters, the event loop resources will be managed
 * automatically, as long as at least once client instance is active at any
 * given time, until the application terminates.
 *
 * If, however, there could be one or more intermittent time periods, during
 * which no client is active (i.e. the internal client counter reaches zero),
 * then the clients need to be closed with <code>releaseEventLoop</code> set
 * to <code>false</code> and the event loop needs to be released explicitly by
 * calling <code>releaseEventLoop()</code>.
 */
export function releaseEventLoop(): void;
/**
 * Creates a new {@link Client} instance.
 *
 * @param {Config} [config] - The configuration for the client.
 */
export function client(config?: ConfigOptions): Client;
/**
 * Creates a new {@link Client} instance and connects to the Aerospike cluster.
 *
 * @param config - The configuration for the client.
 *
 * @return A Promise resolving to the connected client.
 *
 * @example <caption>Connection can be established using the aerospike namespace.</caption>
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 * }
 *
 * Aerospike.connect(config, (err, client) => {
 *   console.log("Connected. Closing now.")
 *   client.close()
 * })
 *
 * @example <caption>Connection can also be established using the {@link Client} module.</caption>
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 * }
 *
 * const client = Aerospike.client(config)
 * client.connect((err) => {
 *   console.log("Connected. Closing now.")
 *   client.close()
 * })
 *
 * @example <caption>A connection established using callback function.</caption>
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 * }
 * Aerospike.connect(config, (error, client) => {
 *   if (error) {
 *     console.error('Failed to connect to cluster: %s', error.message)
 *     process.exit()
 *   } else {
 *     // client is ready to accept commands
 *     console.log("Connected. Now closing connection.")
 *     client.close()
 *   }
 * })
 *
 * @example <caption>A connection established by returning a Promise.</caption>
 *
 * const Aerospike = require('aerospike')
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 * }
 * Aerospike.connect(config)
 *   .then(client => {
 *     // client is ready to accept commands
 *     console.log("Connected. Now Closing Connection.")
 *     client.close()
 *   })
 *   .catch(error => {
 *     console.error('Failed to connect to cluster: %s', error.message)
 *   })
 */
export function connect(config?: ConfigOptions): Promise<Client>;
/**
 * @param callback - The function to call, once the client is connected to the cluster successfully.
 */
export function connect(callback: TypedCallback<Client>): Client;
/**
 * @param config - The configuration for the client.
 * @param callback - The function to call, once the client is connected to the cluster successfully.
 */
export function connect(config: ConfigOptions, callback: TypedCallback<Client>): Client;
/**
 * Registers a JavaScript seed provider factory under a name, so the YAML
 * config file ({@link ConfigOptions.configProvider}) can select it with
 * <code>static.client.discovery.provider: &lt;name&gt;</code>, as the Java
 * client's <code>ClientPolicy.registerSeedCandidateProvider()</code>.
 *
 * When a client created afterwards on the main thread reads a config file that
 * names it, the client calls <code>factory(options)</code> once, while it is
 * created, with every other key of the file's
 * <code>static.client.discovery</code> block (the discovery settings
 * included), and uses the provider it returns as
 * {@link DiscoveryConfig.provider}: the same checks apply, every refresh runs
 * on the client's discovery thread, connect waits at most the refresh timeout
 * for the first one, and the provider's <code>close()</code> runs after
 * {@link Client#close}. It needs <code>execution_mode: thread</code>; in tend
 * mode connect fails with {@link status.ERR_PARAM}. The factory must return
 * the provider, not a Promise. A factory error is logged, as any error in the
 * config file, and the client keeps the provider set in code. A reloaded file
 * never builds a provider again.
 *
 * @param name - The name the config file uses: a non-empty string, not a
 * built-in name (<code>static</code>, <code>dns</code>, <code>aws-tags</code>)
 * and not already registered.
 * @param factory - Builds the provider from the options.
 * @throws {@link AerospikeError} For an invalid or taken name or a factory
 * that isn't a function.
 *
 * @example
 *
 * Aerospike.registerSeedProvider('inventory', options => new InventoryProvider(options.url))
 * // aerospike.yml:
 * //   static:
 * //     client:
 * //       discovery:
 * //         provider: inventory
 * //         url: https://inventory.example.com
 * const client = await Aerospike.connect({ configProvider: { path: 'aerospike.yml' } })
 */
export function registerSeedProvider(name: string, factory: (options: Record<string, any>) => SeedCandidateProvider): void;
/**
 * Sets the global, default log level and destination. The default log settings
 * are used for all new client instances, unless different log settings are
 * supplied in the client's configuration.
 *
 * The global log settings are also used to control the logging of the Aerospike
 * C client SDK which is included in the <code>aerospike</code> native add-on.
 * The C client SDK log settings are global and cannot be set separately per
 * {@link Client} instance.
 *
 * @param {Object} logInfo - {@link Log} object cotaining a {@link Log.level} and a {@link Log.file}.
 *
 * @since v3.1.0
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 * }
 *
 * Aerospike.setDefaultLogging({
 *   level: Aerospike.log.TRACE
 * })
 *
 * Aerospike.connect(config, (error, client) => {
 *   if (error) {
 *     console.error('Failed to connect to cluster: %s', error.message)
 *     process.exit()
 *   } else {
 *     // client is ready to accept commands
 *     console.log("Connected. Now closing connection.")
 *     client.close()
 *   }
 * })
 */
export function setDefaultLogging(logInfo: Log): void;
/**
 * Determines if HLL server values should be wrapped in the {@link HyperLogLog} class.
 *
 * @param {boolean} enable - If <code>true</code> , HLL values returned from the server will be wrapped in the {@link HyperLogLog} class.
 * If <code>false</code> , HLL values will be returned as bytes objects.
 * Default is <code>false</code> .
 *
 * @since v6.6.0
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 *
 * Aerospike.wrapHLL(true)
 *
 */
export function wrapHLL(enable: boolean): void;
/**
 * Configures the global command queue. (Disabled by default.)
 *
 * @remarks Note that there is only one instance of the command queue that
 * is shared by all client instances, even client instances connected to
 * different Aerospike clusters. The <code>setupGlobalCommandQueue</code>
 * method must be called before any client instances are connected.
 *
 * @param policy - Set of policy values governing the
 * behaviour of the global command queue.
 *
 * @see {@link CommandQueuePolicy} for more information about the use of the
 * command queue.
 */
export function setupGlobalCommandQueue(policy: policy.CommandQueuePolicy): void;

/* INTERFACES */

/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface AdminPolicyOptions extends BasePolicyOptions {
    /**
     * Maximum time in milliseconds to wait for the command to complete.
     *
     * @type number
     */
    timeout?: number;
}

/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface ApplyPolicyOptions extends BasePolicyOptions {
    /**
     * Specifies the number of replicas required to be committed successfully
     * when writing before returning command succeeded.
     *
     * @see {@link policy.commitLevel} for supported policy values.
     */
    commitLevel?: policy.commitLevel;
    /**
     * Specifies whether a {@link
     * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
     * should be written in place of a record that gets deleted as a result of
     * this command.
     *
     * @default <code>false</code> (do not tombstone deleted records)
     */
    durableDelete?: boolean;
    /**
     * Specifies the behavior for the key.
     *
     * @see {@link policy.key} for supported policy values.
     */
    key?: policy.key;
    /**
     * The time-to-live (expiration) of the record in seconds.
     *
     */
    ttl?: number;
    /**
     * Execute the write command only if the record is not already locked by this transaction.
     * If this field is true and the record is already locked by this transaction, the command will return {@link statusNamespace.MRT_ALREADY_LOCKED|MRT_ALREADY_LOCKED}.
     *
     * This field is useful for safely retrying non-idempotent writes as an alternative to simply aborting the transaction.
     * 
     * Default: false.
     */
    onLockingOnly?: boolean;
    /**
     * Algorithm used to determine target node.
     * 
     * @default {@link policy.replica.MASTER}
     * @see {@link policy.replica} for supported policy values.
     */
    replica?: policy.replica;
}
/**
 * Option specification for {@link BasePolicy} class values.
 */
export interface BasePolicyOptions {
    /**
     * Use zlib compression on write or batch read commands when the command
     * buffer size is greater than 128 bytes. In addition, tell the server to
     * compress it's response on read commands. The server response compression
     * threshold is also 128 bytes.
     *
     * This option will increase cpu and memory usage (for extra compressed
     * buffers), but decrease the size of data sent over the network.
     *
     * Requires Enterprise Server version >= 4.8.
     *
     * @default: false
     * @since v3.14.0
     */
    compress?: boolean;
    /**
     * Request server error detail fields in responses.
     *
     * * 0 - disabled (no error details returned). Default.
     * * 1 - return subcode only.
     * * 2 - return subcode and human-readable message.
     *
     * Requires Aerospike Server version >= 8.2.0.
     *
     * @default 0
     * @see {@link errorDetailVerbosityNamespace}
     */
    errorDetailVerbosity?: number;
    /**
     * Socket connect timeout in milliseconds. If connect_timeout greater than zero, it will
     * be applied to creating a connection plus optional user authentication. Otherwise,
     * socket_timeout or total_timeout will be used depending on their values.
     *
     * If connect, socket and total timeouts are zero, the actual socket connect timeout
     * is hard-coded to 2000ms.
     *
     * connect_timeout is useful when new connection creation is expensive (ie TLS connections)
     * and it's acceptable to allow extra time to create a new connection compared to using an
     * existing connection from the pool.
     *
     * @default: 0
     * @since v6.4.0
     */
    connectTimeout?: number;
    /**
     * Optional expression filter. If filter exp exists and evaluates to false, the
     * command is ignored. This can be used to eliminate a client/server roundtrip
     * in some cases.
     *
     * expression filters can only be applied to the following commands:
     * * {@link Client.apply}
     * * {@link Client.batchExists}
     * * {@link Client.batchGet}
     * * {@link Client.batchRead}
     * * {@link Client.batchSelect}
     * * {@link Client.exists}
     * * {@link Client.get}
     * * {@link Client.operate}
     * * {@link Client.put}
     * * {@link Client.remove}
     * * {@link Client.select}
     */
    filterExpression?: AerospikeExp | string;
    /**
     * Maximum number of retries before aborting the current command.
     * The initial attempt is not counted as a retry.
     *
     * If <code>maxRetries</code> is exceeded, the command will return
     * error {@link statusNamespace.ERR_TIMEOUT|ERR_TIMEOUT}.
     *
     * WARNING: Database writes that are not idempotent (such as "add")
     * should not be retried because the write command may be performed
     * multiple times if the client timed out previous command attempts.
     * It is important to use a distinct write policy for non-idempotent
     * writes which sets <code>maxRetries</code> to zero.
     *
     * @default: 2 (initial attempt + 2 retries = 3 attempts)
     */
    maxRetries?: number;
    /**
     * Socket idle timeout in milliseconds when processing a database command.
     *
     * If <code>socketTimeout</code> is not zero and the socket has been idle
     * for at least <code>socketTimeout</code>, both <code>maxRetries</code>
     * and <code>totalTimeout</code> are checked. If <code>maxRetries</code>
     * and <code>totalTimeout</code> are not exceeded, the command is
     * retried.
     *
     * If both <code>socketTimeout</code> and <code>totalTimeout</code> are
     * non-zero and <code>socketTimeout</code> > <code>totalTimeout</code>,
     * then <code>socketTimeout</code> will be set to
     * <code>totalTimeout</code>. If <code>socketTimeout</code> is zero, there
     * will be no socket idle limit.
     *
     * @default 0 (no socket idle time limit).
     */
    socketTimeout?: number;
    /**
     * Number of milliseconds to wait after a socket read times out before closing the socket for
     * good.  If set to zero, this feature will be disabled.
     * 
     * If, upon performing a database operation, the host finds the socket it was using timing out
     * while reading, the client will receive a timeout error.  However, we don't always want to
     * close that socket right away; doing so introduces unwanted latencies.  It might be possible
     * to recover the socket, thus saving the socket for future re-use.
     * 
     * The socket will be closed only if it could not be successfully recovered within `timeout_delay`
     * milliseconds of the original timeout.  If this is set to zero, the socket may be closed right
     * away, effectively disabling this feature.
     * 
     * Please note that this feature only applies to sockets being read; write timeouts are not
     * affected by this setting. Also, this feature does not apply to pipeline connections.
     *
     * @default 3000
     */
    timeoutDelay?: number;
    /**
     * Total command timeout in milliseconds.
     *
     * The <code>totalTimeout</code> is tracked on the client and sent to the
     * server along with the command in the wire protocol. The client will
     * most likely timeout first, but the server also has the capability to
     * timeout the command
     *
     * If <code>totalTimeout</code> is not zero and <code>totalTimeout</code>
     * is reached before the command completes, the command will return
     * error {@link statusNamespace.ERR_TIMEOUT|ERR_TIMEOUT}.
     * If <code>totalTimeout</code> is zero, there will be no total time limit.
     *
     * @default 1000
     */
    totalTimeout?: number;
    /**
     * Transaction identifier. See {@link Transaction} for more information.
     *
     * @default null (no transaction)
     */
    txn?: Transaction;

}

/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface BatchApplyPolicyOptions {
    /**
      * Specifies the number of replicas required to be committed successfully
      * when writing before returning command succeeded.
      *
      * @see {@link policy.commitLevel} for supported policy values.
      */
    commitLevel?: policy.commitLevel;
    /**
     * Specifies whether a {@link
     * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
     * should be written in place of a record that gets deleted as a result of
     * this command.
     *
     * @default <code>false</code> (do not tombstone deleted records)
     */
    durableDelete?: boolean;
    /**
     * Optional expression filter. If filter exp exists and evaluates to false, the
     * command is ignored. This can be used to eliminate a client/server roundtrip
     * in some cases.
     */
    filterExpression?: AerospikeExp | string;
    /**
     * Specifies the behavior for the key.
     *
     * @see {@link policy.key} for supported policy values.
     */
    key?: policy.key;

    /**
     * The time-to-live (expiration) of the record in seconds.
     */
    ttl?: number;
    /**
     * Execute the write command only if the record is not already locked by this transaction.
     * If this field is true and the record is already locked by this transaction, the command will return {@link statusNamespace.MRT_ALREADY_LOCKED|MRT_ALREADY_LOCKED}.
     *
     * This field is useful for safely retrying non-idempotent writes as an alternative to simply aborting the transaction.
     * 
     * Default: false.
     */
    onLockingOnly?: boolean;
}


/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface BatchPolicyOptions extends BasePolicyOptions {
    /**
     * Read policy for AP (availability) namespaces.
     *
     * @default Aerospike.policy.readModeAP.ONE
     * @see {@link policy.readModeAP} for supported policy values.
     */
    allowInline?: boolean;
    /**
     * Allow batch to be processed immediately in the server's receiving thread for SSD
     * namespaces. If false, the batch will always be processed in separate service threads.
     * Server versions &lt; 6.0 ignore this field.
     *
     * Inline processing can introduce the possibility of unfairness because the server
     * can process the entire batch before moving onto the next command.
     *
     * @default <code>false</code>
     */
    allowInlineSSD?: boolean;
    /**
     * Determine if batch commands to each server are run in parallel threads.
     *
     * Values:
     * false: Issue batch commands sequentially.  This mode has a performance advantage for small
     * to medium sized batch sizes because commands can be issued in the main command thread.
     * This is the default.
     * true: Issue batch commands in parallel threads.  This mode has a performance
     * advantage for large batch sizes because each node can process the command immediately.
     * The downside is extra threads will need to be created (or taken from
     * a thread pool).
     *
     * @default <code>false</code>
     */
    concurrent?: boolean;
    /**
     * Should CDT data types (Lists / Maps) be deserialized to JS data types
     * (Arrays / Objects) or returned as raw bytes (Buffer).
     *
     * @default <code>true</code>
     * @since v3.7.0
     */
    deserialize?: boolean;
    /**
     * Read policy for AP (availability) namespaces.
     *
     * @default {@link policy.readModeAP.ONE}
     * @see {@link policy.readModeAP} for supported policy values.
     */
    readModeAP?: policy.readModeAP;
    /**
     * Read policy for SC (strong consistency) namespaces.
     *
     * @default {@link policy.readModeSC.SESSION}
     * @see {@link policy.readModeSC} for supported policy values.
     */
    readModeSC?: policy.readModeSC;
    /**
     * Determine how record TTL (time to live) is affected on reads. When enabled, the server can
     * efficiently operate as a read-based LRU cache where the least recently used records are expired.
     * The value is expressed as a percentage of the TTL sent on the most recent write such that a read
     * within this interval of the record’s end of life will generate a touch.
     *
     * For example, if the most recent write had a TTL of 10 hours and read_touch_ttl_percent is set to
     * 80, the next read within 8 hours of the record's end of life (equivalent to 2 hours after the most
     * recent write) will result in a touch, resetting the TTL to another 10 hours.
     *
     * @default 0
     */
    readTouchTtlPercent?: number;
    /**
     * Algorithm used to determine target node.
     *
     * @default {@link policy.replica.MASTER}
     * @see {@link policy.replica} for supported policy values.
     */
    replica?: policy.replica;
    /**
     * Should all batch keys be attempted regardless of errors. This field is used on both
     * the client and server. The client handles node specific errors and the server handles
     * key specific errors.
     *
     * If true, every batch key is attempted regardless of previous key specific errors.
     * Node specific errors such as timeouts stop keys to that node, but keys directed at
     * other nodes will continue to be processed.
     *
     * If false, the server will stop the batch to its node on most key specific errors.
     * The exceptions are AEROSPIKE_ERR_RECORD_NOT_FOUND and AEROSPIKE_FILTERED_OUT
     * which never stop the batch. The client will stop the entire batch on node specific
     * errors for sync commands that are run in sequence (concurrent == false). The client
     * will not stop the entire batch for async commands or sync commands run in parallel.
     *
     * Server versions &lt; 6.0 do not support this field and treat this value as false
     * for key specific errors.
     *
     * @default <code>true</code>
     */
    respondAllKeys?: boolean;
    /**
     * Send set name field to server for every key in the batch. This is only
     * necessary when authentication is enabled and security roles are defined
     * on a per-set basis.
     *
     * @default <code>false</code>
     */
    sendSetName?: boolean;
}
/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface BatchReadPolicyOptions {
    /**
     * Optional expression filter. If filter exp exists and evaluates to false, the
     * command is ignored. This can be used to eliminate a client/server roundtrip
     * in some cases.
     */
    filterExpression?: AerospikeExp | string;
    /**
     * Read policy for AP (availability) namespaces.
     *
     * @default {@link policy.readModeAP.ONE}
     * @see {@link policy.readModeAP} for supported policy values.
     */
    readModeAP?: policy.readModeAP;
    /**
      * Read policy for SC (strong consistency) namespaces.
      *
      * @default {@link policy.readModeSC.SESSION}
      * @see {@link policy.readModeSC} for supported policy values.
      */
    readModeSC?: policy.readModeSC;
    /**
     * Determine how record TTL (time to live) is affected on reads. When enabled, the server can
     * efficiently operate as a read-based LRU cache where the least recently used records are expired.
     * The value is expressed as a percentage of the TTL sent on the most recent write such that a read
     * within this interval of the record’s end of life will generate a touch.
     *
     * For example, if the most recent write had a TTL of 10 hours and read_touch_ttl_percent is set to
     * 80, the next read within 8 hours of the record's end of life (equivalent to 2 hours after the most
     * recent write) will result in a touch, resetting the TTL to another 10 hours.
     *
     * @default 0
     */
    readTouchTtlPercent?: number;
}

/**
 * Interface used for creating BatchRead record objects.
 */
export interface BatchReadRecord {
    /**
     * List of bins to retrieve.
     */
    bins?: string[];
    /**
     * A {@link key} uniquely identifies a record in the Aerospike database within a given namespace.
     */
    key: Key;
    /**
     * List of {@link operations|operations}
     */
    ops?: operations.Operation[]
    /**
     * The Batch Policy to use for this command.
     */
    policy?: BatchPolicyOptions;
    /**
     * Whether to retrieve all bins or
     * just the meta data of the record. If true, ignore <code>bins</code> and read
     * all bins; if false and <code>bins</code> is specified, read specified bins;
     * if false and <code>bins</code> is not specified, read only record meta data
     * (generation, expiration, etc.)
     */
    readAllBins?: boolean;
}

/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface BatchRemovePolicyOptions {
    /**
      * Specifies the number of replicas required to be committed successfully
      * when writing before returning command succeeded.
      *
      * @see {@link policy.commitLevel} for supported policy values.
      */
    commitLevel?: policy.commitLevel;
    /**
     * Specifies whether a {@link
     * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
     * should be written in place of a record that gets deleted as a result of
     * this command.
     *
     * @default <code>false</code> (do not tombstone deleted records)
     */
    durableDelete?: boolean;
    /**
     * Optional expression filter. If filter exp exists and evaluates to false, the
     * command is ignored. This can be used to eliminate a client/server roundtrip
     * in some cases.
     *
     */
    filterExpression?: AerospikeExp | string;
    /**
     * Specifies the behavior for the generation value.
     *
     * @see {@link policy.gen} for supported policy values.
     */
    gen?: policy.gen;
    /**
     * The generation of the record.
     */
    generation?: number;
    /**
     * Specifies the behavior for the key.
     *
     * @see {@link policy.key} for supported policy values.
     */
    key?: policy.key;
}

/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface BatchWritePolicyOptions extends BasePolicyOptions {
    /**
     * Specifies the number of replicas required to be committed successfully
     * when writing before returning command succeeded.
     *
     * @see {@link policy.commitLevel} for supported policy values.
     */
    commitLevel?: policy.commitLevel;
    /**
     * Specifies whether a {@link
     * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
     * should be written in place of a record that gets deleted as a result of
     * this command.
     *
     * @default <code>false</code> (do not tombstone deleted records)
     */
    durableDelete?: boolean;
    /**
     * Specifies the behavior for the existence of the record.
     *
     * @see {@link policy.exists} for supported policy values.
     */
    exists?: policy.exists;
    /**
     * Optional expression filter. If filter exp exists and evaluates to false, the
     * command is ignored. This can be used to eliminate a client/server roundtrip
     * in some cases.
     */
    filterExpression?: AerospikeExp | string;
    /**
     * Specifies the behavior for the generation value.
     *
     * @see {@link policy.gen} for supported policy values.
     */
    gen?: policy.gen;
    /**
     * Specifies the behavior for the key.
     *
     * @see {@link policy.key} for supported policy values.
     */
    key?: policy.key;
    /**
     * The time-to-live (expiration) of the record in seconds.
     */
    ttl?: number;
    /**
     * Execute the write command only if the record is not already locked by this transaction.
     * If this field is true and the record is already locked by this transaction, the command will return {@link statusNamespace.MRT_ALREADY_LOCKED|MRT_ALREADY_LOCKED}.
     *
     * This field is useful for safely retrying non-idempotent writes as an alternative to simply aborting the transaction.
     * 
     * Default: false.
     */
    onLockingOnly?: boolean;
}

/**
 * Interface used for creating BatchWrite record objects.
 */
export interface BatchWriteRecord {
    /**
     * Type of batched command
     */
    type: batchType;
    /**
     * A {@link key} uniquely identifies a record in the Aerospike database within a given namespace.
     */
    key: Key;
    /**
     * List of bins to retrieve.
     */
    bins?: string[];
    /**
     * Whether to retrieve all bins or
     * just the meta data of the record. If true, ignore <code>bins</code> and read
     * all bins; if false and <code>bins</code> is specified, read specified bins;
     * if false and <code>bins</code> is not specified, read only record meta data
     * (generation, expiration, etc.)
     */
    readAllBins?: boolean;
    /**
     * List of {@link operations|operations}
     */
    ops?: operations.Operation[]
    /**
     * The Batch Policy to use for this command.
     */
    policy?: BatchWritePolicyOptions;
}


/**
 * Interface used for creating BatchSelect record objects.
 */
export interface BatchSelectRecord<B extends AerospikeBins = AerospikeBins> {
    status: typeof statusNamespace[keyof typeof statusNamespace];
    key: KeyOptions;
    meta?: RecordMetadata;
    bins?: B;
}


/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface BitwisePolicyOptions extends BatchPolicyOptions {
    /**
     * Specifies the behavior when writing byte values.
     *
     * @default bitwise.writeFlags.DEFAULT
     * @see {@link bitwise.writeFlags} for supported policy values.
     */
    writeFlags: bitwise.writeFlags;
}

/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface CommandQueuePolicyOptions extends BasePolicyOptions {
    /**
     * Maximum number of commands that can be processed at any point in time.
     * Each executing command requires a socket connection. Consuming too many
     * sockets can negatively affect application reliability and performance.
     * If you do not limit command count in your application, this setting
     * should be used to enforce a limit internally in the client.
     *
     * If this limit is reached, the next command will be placed on the
     * client's command queue for later execution. If this limit is zero, all
     * commands will be executed immediately and the command queue will not be
     * used. (Note: {@link Config#maxConnsPerNode} may still limit number of
     * connections per cluster node.)
     *
     * If defined, a reasonable value is 40. The optimal value will depend on
     * the CPU speed and network bandwidth.
     *
     * @default 0 (execute all commands immediately)
     */
    maxCommandsInProcess?: number;
    /**
     * Maximum number of commands that can be stored in the global command
     * queue for later execution. Queued commands consume memory, but they do
     * not consume sockets. This limit should be defined when it's possible
     * that the application executes so many commands that memory could be
     * exhausted.
     *
     * If this limit is reached, the next command will be rejected with error
     * code <code>ERR_ASYNC_QUEUE_FULL</code>. If this limit is zero, all
     * commands will be accepted into the delay queue.
     *
     * The optimal value will depend on the application's magnitude of command
     * bursts and the amount of memory available to store commands.
     *
     * @default 0 (no command queue limit)
     */
    maxCommandsInQueue?: number;
    /**
     * Initial capacity of the command queue. The command queue can resize
     * beyond this initial capacity.
     *
     * @default 256 (if command queue is used)
     */
    queueInitialCapacity?: number;
}

export interface ConfigOptions {
    /**
     * Application identifier.  May be null.
     */
    appId?: string;
    /**
     * Authentication mode used when user/password is defined.
     *
     * One of the auth modes defined in {@link auth}.
     */
    authMode?: auth;
    /**
    * Dynamic configuration provider. Determines how to retrieve cluster policies.
    *
    * An alternate way to enable dynamic config is to set environment variable AEROSPIKE_CLIENT_CONFIG_URL to the path of the config file before running the application.
    */
    configProvider?: ConfigProvider;
    /**
     * Initial host connection timeout in milliseconds.
     *
     * The client observes this timeout when opening a connection to
     * the cluster for the first time.
     *
     * @default 1000
     */
    connTimeoutMs?: number;
    /**
     * Expected Cluster Name.
     *
     * If not <code>null</code>, server nodes must return this
     * cluster name in order to join the client's view of the cluster. Should
     * only be set when connecting to servers that support the "cluster-name"
     * info command.
     *
     * @since v2.4
     */
    clusterName?: string;
    /**
     *
     * The number of cluster tend iterations that defines the window for {@link maxErrorRate} to be surpassed. One tend iteration is defined
     * as {@link tenderInterval} plus the time to tend all nodes. At the end of the window, the error count is reset to zero and backoff state is removed on all nodes.
     *
     * @type {number}
     *
     * @default 1
     */
    errorRateWindow?: number;
    /**
     * List of hosts with which the client should attempt to connect.
     *
     * If not specified, the client attempts to read the host list
     * from the <code>AEROSPIKE_HOSTS</code> environment variable or else falls
     * back to use a default value of "localhost".
     *
     * @example <caption>Setting <code>hosts</code> using a string:</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * const hosts = '192.168.0.1:3000,192.168.0.2:3000'
     * const client = await Aerospike.connect({ hosts })
     *
     * @example <caption>Setting <code>hosts</code> using an array of hostname/port tuples:</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * const hosts = [
     *   { addr: '192.168.0.1', port: 3000 },
     *   { addr: '192.168.0.2', port: 3000 }
     * ]
     * const client = await Aerospike.connect({ hosts })
     *
     * @example <caption>Setting <code>hosts</code> with TLS name using a string:</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * const hosts = '192.168.0.1:example.com:3000,192.168.0.2:example.com:3000'
     * const client = await Aerospike.connect({ hosts })
     *
     * @example <caption>Setting <code>hosts</code> using an array of hostname/port/tlsname tuples:</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * const hosts = [
     *   { addr: '192.168.0.1', port: 3000, tlsname: 'example.com' },
     *   { addr: '192.168.0.2', port: 3000, tlsname: 'example.com' }
     * ]
     * const client = await Aerospike.connect({ hosts })
     */
    hosts?: Host[] | string;
    /**
     * Map of host addresses the server reports to the addresses the client
     * should use instead. Applies to configured seed hosts (and those added
     * with {@link Client#addSeedHost}) and to peer node addresses; seeds found
     * by a {@link Config#discovery} provider are used as they are.
     *
     * Only the host is replaced; the port stays the same. Keys must match the
     * address exactly as the server reports it. An address with no entry is
     * used as it is, unless <code>translation.onMiss</code> is
     * <code>'strict'</code>, which skips that node. The same map can be set
     * as <code>translation.staticMap</code> with
     * <code>translation.provider: 'static-map'</code>; set one or the other.
     * It is ignored while <code>translation.provider</code> is
     * <code>'port-map'</code> or <code>'pass-through'</code>.
     *
     * Throws an {@link AerospikeError} with code {@link status.ERR_CLIENT}
     * when the client is created if it is not an object of non-empty strings.
     *
     * @example
     *
     * const config = {
     *   hosts: '10.0.0.5:3000',
     *   ipMap: { '10.0.0.5': 'gw.example.com' }
     * }
     */
    ipMap?: Record<string, string>;
    /**
     * Where the client finds its seed hosts, in addition to or instead of
     * <code>hosts</code>. With <code>provider: 'dns'</code> the client
     * resolves DNS names to seed hosts, and with <code>provider: 'aws-tags'</code>
     * it lists EC2 instances by tag; it does so at connect and refreshes them.
     * With either provider and no <code>hosts</code>, there is no
     * <code>localhost</code> default. If discovery fails or returns no hosts
     * at connect and no seed host is left, connect fails with
     * {@link status.ERR_SEED_DISCOVERY_FAILED}. See {@link DiscoveryConfig}.
     *
     * @example
     *
     * const config = {
     *   discovery: {
     *     provider: 'dns',
     *     dns: { names: ['_aerospike._tcp.example.com'], recordType: 'SRV' }
     *   }
     * }
     */
    discovery?: DiscoveryConfig;
    /**
     * How the client translates the addresses that nodes advertise into
     * addresses it can reach. <code>'port-map'</code> and
     * <code>'pass-through'</code> apply to peer addresses, never to
     * configured seed hosts, and while one of them is set <code>ipMap</code>
     * is ignored (the client logs a warning at connect).
     *
     * A node skipped by a <code>'strict'</code> miss is logged at warning
     * level and checked again on every tend. No address is used for more than
     * one node: a peer address that another node also has after translation
     * (hostnames compared case-insensitively, nothing resolved), or that
     * answers as a node the client already knows, is skipped and the peer
     * tries its next address. A peer left with no address of its own is not
     * added; it is logged as a warning and tried again on every tend, and a
     * node the client already uses is kept. A seed whose advertised addresses
     * all miss is not used either: it is logged as a warning on every seed
     * attempt and the next seed is tried. Connect fails with
     * {@link status.ERR_TRANSLATION_MISS} or
     * {@link status.ERR_TRANSLATION_COLLISION} only when that error is the
     * reason no usable node is left. See {@link TranslationConfig}.
     *
     * @example
     *
     * const config = {
     *   translation: {
     *     provider: 'port-map',
     *     portMap: { '10.0.0.1:3000': 'gw.example.com:31001' },
     *     onMiss: 'strict'
     *   }
     * }
     */
    translation?: TranslationConfig;

    /**
     * Configuration for logging done by the client.
     *

     *
     * @example <caption>Enabling debug logging to a separate log file</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * const fs = require('fs')
     *
     * var debuglog = fs.openSync('./debug.log', 'w')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   log: {
     *     level: Aerospike.log.DEBUG,
     *     file: debuglog
     *   }
     * }
     * Aerospike.connect(config, (err, client) => {
     *   if (err) throw err
     *   console.log("Connected. Now closing connection.")
     *   client.close()
     * })
     */
    log?: Log;
    /**
     * Node login timeout in milliseconds. A new peer's login also ends within {@link Config#tenderInterval}, so a
     * peer whose login takes longer, such as a slow LDAP login, can't join, and
     * connect fails when that leaves only the seed node. Raise
     * <code>tenderInterval</code> for such a cluster. Seeds keep the full
     * <code>loginTimeoutMs</code>.
     *
     * @type {number}
     * @default 5000
     */
    loginTimeoutMs?: number;
    /**
     * Maximum number of asynchronous connections allowed per server node.
     *
     * New commands will be rejected with an {@link
     * status.ERR_NO_MORE_CONNECTIONS | ERR_NO_MORE_CONNECTIONS}
     * error if the limit would be exceeded.
     *     *
     * @default 100
     */
    maxConnsPerNode?: number;
    /**
     * Maximum number of errors allowed per node per error_rate_window before backoff algorithm returns
     * {@link status.AEROSPIKE_MAX_ERROR_RATE | AEROSPIKE_MAX_ERROR_RATE} for database commands to that node.
     *
     * The counted error types are any error that causes the connection to close (socket errors and client timeouts),
     * server device overload and server timeouts.
     *
     * The application should backoff or reduce the command load until {@link status.AEROSPIKE_MAX_ERROR_RATE | AEROSPIKE_MAX_ERROR_RATE} stops being returned.
     *
     * @default 100
     */
    maxErrorRate?: number;
    /**
     * Maximum socket idle time in seconds.
     *
     * Connection pools will discard sockets that have been idle
     * longer than the maximum. The value is limited to 24 hours (86400).
     *
     * It's important to set this value to a few seconds less than the server's
     * <code>proto-fd-idle-ms</code> (default 60000 milliseconds or 1 minute),
     * so the client does not attempt to use a socket that has already been
     * reaped by the server.
     *
     * Connection pools are now implemented by a LIFO stack. Connections at the
     * tail of the stack will always be the least used. These connections are
     * checked for <code>maxSocketIdle</code> once every 30 tend iterations
     * (usually 30 seconds).
     *
     *
     * @default 0 seconds
     */
    maxSocketIdle?: number;
    /**
     * Minimum number of asynchronous connections allowed per server node.
     *
     * Preallocate min connections on client node creation. The
     * client will periodically allocate new connections if count falls below
     * min connections.
     *
     * Server <code>proto-fd-idle-ms</code> may also need to be increased
     * substantially if min connections are defined. The
     * <code>proto-fd-idle-ms</code> default directs the server to close
     * connections that are idle for 60 seconds which can defeat the purpose of
     * keeping connections in reserve for a future burst of activity.
     *
     * If server <code>proto-fd-idle-ms</code> is changed, client {@link
     * Config#maxSocketIdle} should also be changed to be a few seconds less
     * than <code>proto-fd-idle-ms</code>.
     *
     * @default 0
     */
    minConnsPerNode?: number;
    /**
     * Configuration values for the mod-lua user path.
     *
     * If you are using user-defined functions (UDF) for processing
     * query results (i.e. aggregations), then you will find it useful to set
     * the <code>modlua</code> settings. Of particular importance is the
     * <code>modelua.userPath</code>, which allows you to define a path to where
     * the client library will look for Lua files for processing.
     *
     */
    modlua?: ModLua;

    /**
     * The password to use when authenticating to the cluster.
     */
    password?: string;

    /**
     * Global client policies.
     *
     * The configuration defines default policies for the
     * application. Policies define the behavior of the client, which can be
     * global for all uses of a single type of command, or local to a single
     * use of an command.
     *
     * Each database command accepts a policy for that command as an
     * argument. This is considered a local policy, and is a single use policy.
     * This local policy supersedes any global policy defined.
     *
     * If a value of the policy is not defined, then the rule is to fallback to
     * the global policy for that command. If the global policy for that
     * command is undefined, then the global default value will be used.
     *
     * If you find that you have behavior that you want every use of an
     * command to utilize, then you can specify the default policy as
     * {@link Config#policies}.
     *
     * For example, the {@link Client#put} command takes a {@link
     * WritePolicy} parameter. If you find yourself setting the {@link
     * WritePolicy#key} policy value for every call to {@link Client.put}, then
     * you may find it beneficial to set the global {@link WritePolicy} in
     * {@link Config#policies}, which all commands will use.
     *
     * @example <caption>Setting a default <code>key</code> policy for all write commands</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   policies: {
     *     write: new Aerospike.WritePolicy({
     *       key: Aerospike.policy.key.SEND,
     *       socketTimeout : 0,
     *       totalTimeout : 0
     *     })
     *   }
     * }
     *
     * let key = new Aerospike.Key('test', 'demo', 123)
     *
     * Aerospike.connect(config)
     *   .then(client => {
     *     return client.put(key, {int: 42})
     *       .then(() => client.close())
     *       .catch(error => {
     *         throw error
     *         client.close()
     *       })
     *   })
     *   .catch(console.error)
     */
    policies?: ConfigPolicies;
    /**
     * Default port to use for any host address, that does not
     * explicitly specify a port number. Default is 3000.
     *      *
     * @since v2.4
     */
    port?: number;
    /**
     * Track server rack data.
     *
     * This field is useful when directing read commands to the
     * server node that contains the key and exists on the same rack as the
     * client. This serves to lower cloud provider costs when nodes are
     * distributed across different racks/data centers.
     *
     * {@link rackId} config, {@link
     * policy.replica.PREFER_RACK} replica policy, and server
     * rack configuration must also be set to enable this functionality.
     *
     * @default false
     *
     * @since 3.8.0
     */
    rackAware?: boolean;
    /**
     * Rack where this client instance resides. If rack_ids is set, rack_id is ignored..
     * 
     * {@link rackAware} config, {@link policy.replica.PREFER_RACK} replica policy, and server
     * rack configuration must also be set to enable this functionality.
     *
     * @default 0
     *
     * @since 3.8.0
     */
    rackId?: number;
    /**
     * List of preferred racks in order of preference. If rack_ids is set, rack_id is ignored.
     *
     * @default null
     */
    rackIds?: number[];
    /**
     * Shared memory configuration.
     *
     * This allows multiple client instances running in separate
     * processes on the same machine to share cluster status, including nodes and
     * data partition maps. Each shared memory segment contains state for one
     * Aerospike cluster. If there are multiple Aerospike clusters, a different
     * <code>key</code> must be defined for each cluster.
     *
     * @see {@link http://www.aerospike.com/docs/client/c/usage/shm.html#operational-notes|Operational Notes}
     *
     * @example <caption>Using shared memory in a clustered setup</caption>
     *
     * const Aerospike = require('aerospike')
     * const cluster = require('cluster')
     *
     * const config = {
     *   sharedMemory: {
     *     key: 0xa5000000
     *   }
     * }
     * const client = Aerospike.client(config)
     * const noWorkers = 4
     *
     * if (cluster.isMaster) {
     *   // spawn new worker processes
     *   for (var i = 0; i < noWorkers; i++) {
     *     cluster.fork()
     *   }
     * } else {
     *   // connect to Aerospike cluster in each worker process
     *   client.connect((err) => { if (err) throw err })
     *
     *   // handle incoming HTTP requests, etc.
     *   // http.createServer((request, response) => { ... })
     *
     *   // close DB connection on shutdown
     *   client.close()
     * }
     */
    sharedMemory?: SharedMemory;

    /**
     * Polling interval in milliseconds for cluster tender. There is no
     * minimum; a shorter interval finds cluster changes sooner.
     *
     * @default 1000
     */
    tenderInterval?: number;
    /**
     * Configure Transport Layer Security (TLS) parameters for secure
     * connections to the database cluster. TLS connections are not supported as
     * of Aerospike Server v3.9 and depend on a future server release.
     *
     * @since v2.4
     */
    tls?: TLSInfo;
    /**
     * Whether the client should use the server's
     * <code>alternate-access-address</code> instead of the
     * <code>access-address</code>.
     *
     * When on, every node must have an <code>alternate-access-address</code>.
     * A node without one is logged at warning level and skipped: a seed is
     * not used, and a peer is not added and is logged again on every tend.
     * Connect fails with {@link status.ERR_ALTERNATE_ADDRESS_MISSING} if no
     * seed is usable, or if the seed is the only node connected because a
     * peer that answered has none. A peer that the seed's alternate peers
     * list leaves out does not fail connect.
     *
     * @default false
     *
     * @since v3.7.1
     */
    useAlternateAccessAddress?: boolean;
    /**
     * The user name to use when authenticating to the cluster.
     *
     * Leave empty for clusters running without access management.
     * (Security features are available in the Aerospike Database Enterprise
     * Edition.)
     *
     */
    user?: string;

}

/**
 * Global client policies.
 *
 * @remarks The configuration defines default policies for the
 * application. Policies define the behavior of the client, which can be
 * global for all uses of a single type of command, or local to a single
 * use of an command.
 *
 * Each database command accepts a policy for that command as an
 * argument. This is considered a local policy, and is a single use policy.
 * This local policy supersedes any global policy defined.
 *
 * If a value of the policy is not defined, then the rule is to fallback to
 * the global policy for that command. If the global policy for that
 * command is undefined, then the global default value will be used.
 *
 * If you find that you have behavior that you want every use of an
 * command to utilize, then you can specify the default policy as
 * {@link Config#policies}.
 *
 * For example, the {@link Client#put} command takes a {@link
 * WritePolicy} parameter. If you find yourself setting the {@link
 * WritePolicy#key} policy value for every call to {@link Client.put}, then
 * you may find it beneficial to set the global {@link WritePolicy} in
 * {@link Config#policies}, which all commands will use.
 *
 *
 * @example <caption>Setting a default <code>key</code> policy for all write commands</caption>
 *
 * const Aerospike = require('aerospike')
 *
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   policies: {
 *     write: new Aerospike.WritePolicy({
 *       key: Aerospike.policy.key.SEND,
 *       socketTimeout : 0,
 *       totalTimeout : 0
 *     })
 *   }
 * }
 *
 * let key = new Aerospike.Key('test', 'demo', 123)
 *
 * Aerospike.connect(config)
 *   .then(client => {
 *     return client.put(key, {int: 42})
 *       .then(() => client.close())
 *       .catch(error => {
 *         throw error
 *         client.close()
 *       })
 *   })
 *   .catch(console.error)
 */
/**
 * Options for the DNS seed provider, {@link DiscoveryConfig#dns}.
 */
export interface DnsDiscoveryConfig {
    /**
     * DNS names to resolve, queried in order as absolute names. Required.
     * Names that differ only in case or in a trailing dot are duplicates.
     */
    names: string[];
    /**
     * <code>'A'</code> for A and AAAA records, or <code>'SRV'</code>, which
     * also gives each host its port. Either case is accepted.
     *
     * @default 'A'
     */
    recordType?: 'A' | 'SRV' | 'a' | 'srv' | null;
    /**
     * Port of the hosts resolved from A and AAAA records.
     *
     * @default 3000
     */
    port?: number | null;
    /**
     * TLS name set on every discovered host.
     */
    tlsName?: string | null;
    /**
     * Time in milliseconds for one whole refresh, across every name and
     * resolver. It must not exceed <code>refreshTimeoutMs</code> (thread mode)
     * or <code>tendRefreshDeadlineMs</code> (tend mode).
     *
     * @default 2000 in thread mode, 80 in tend mode
     */
    timeoutMs?: number | null;
    /**
     * Resolver IP addresses, each with an optional port, for example
     * <code>'10.0.0.2'</code> or <code>'[2001:db8::1]:53'</code>. By default
     * the system resolvers are used.
     */
    servers?: string[] | null;
}

/**
 * An EC2 <code>DescribeInstances</code> filter, {@link AwsDiscoveryConfig#filters}.
 */
export interface AwsDiscoveryFilter {
    /**
     * Filter name, for example <code>'tag:aerospike-cluster'</code>. It must
     * not be <code>'instance-state-name'</code>: only running instances are used.
     */
    name: string;
    /**
     * One or more values.
     */
    values: string[];
}

/**
 * Options for the aws-tags seed provider, {@link DiscoveryConfig#aws}. It
 * runs only in thread mode.
 *
 * Each refresh is one EC2 <code>DescribeInstances</code> call with the
 * filters, for running instances only, in the given region of the account the
 * credentials belong to. The only permission it needs is
 * <code>ec2:DescribeInstances</code> on resource <code>*</code>. It doesn't
 * reach instances in other accounts, such as an Aerospike Cloud cluster.
 *
 * Credentials come from the static keys when set, otherwise from the
 * standard AWS chain: environment variables, the shared credentials file,
 * EKS web identity (IRSA), ECS and EKS Pod Identity, and EC2 instance
 * metadata (IMDSv2). SSO, <code>credential_process</code> and assume-role
 * profiles are not supported.
 */
export interface AwsDiscoveryConfig {
    /**
     * AWS region, for example <code>'us-east-1'</code>. Required.
     */
    region: string;
    /**
     * Filters selecting the cluster's instances. At least one is required.
     */
    filters: AwsDiscoveryFilter[];
    /**
     * Which instance address becomes the seed host.
     *
     * @default 'privateIp'
     */
    addressField?: 'privateIp' | 'publicIp' | 'privateDns' | 'publicDns' | null;
    /**
     * Port of the seed hosts.
     *
     * @default 3000
     */
    port?: number | null;
    /**
     * TLS name set on every discovered host.
     */
    tlsName?: string | null;
    /**
     * Time in milliseconds for one whole refresh. It must not exceed
     * <code>refreshTimeoutMs</code>.
     *
     * @default 5000
     */
    timeoutMs?: number | null;
    /**
     * EC2 endpoint URL: http or https, with a host and an optional port and
     * path, and no query, fragment or user info. By default
     * <code>https://ec2.&lt;region&gt;.amazonaws.com</code>.
     */
    endpoint?: string | null;
    /**
     * File of PEM CA certificates for the AWS endpoints (EC2, and STS for web
     * identity credentials). By default the OpenSSL default paths are used,
     * which honour <code>SSL_CERT_FILE</code> and <code>SSL_CERT_DIR</code>,
     * plus the usual system bundle on Linux. On Windows those defaults are not
     * the system certificate store, so set <code>caFile</code> (or
     * <code>SSL_CERT_FILE</code>) there. It must be a readable file.
     */
    caFile?: string | null;
    /**
     * Directory of hashed CA certificates for the AWS endpoints, with or
     * instead of <code>caFile</code>.
     */
    caPath?: string | null;
    /**
     * Static access key ID, letters and digits. Set together with
     * <code>secretAccessKey</code>.
     */
    accessKeyId?: string | null;
    /**
     * Static secret access key, visible ASCII characters. Set together with
     * <code>accessKeyId</code>. The client never logs it and removes it from
     * any error message.
     */
    secretAccessKey?: string | null;
    /**
     * Session token for temporary static credentials, visible ASCII
     * characters.
     */
    sessionToken?: string | null;
    /**
     * Supplies the AWS credentials instead of the standard credential chain,
     * for sources the chain doesn't cover (SSO, <code>credential_process</code>,
     * role profiles, cross-account roles); it may call the AWS SDK. Can't be
     * combined with static keys.
     *
     * Called on the JavaScript thread when the client needs credentials, with
     * the time left of the refresh. Credentials with an expiration are cached
     * until five minutes before it; without one, for the life of the client.
     * A throw, a rejection, invalid credentials or no answer within
     * <code>timeoutMs</code> fails that refresh; messages never contain the
     * secret.
     */
    credentialsHook?: AwsCredentialsHook | null;
}

/**
 * AWS credentials returned by an {@link AwsCredentialsHook}.
 */
export interface AwsCredentials {
    /** Access key id, letters and digits. */
    accessKeyId: string;
    /** Secret access key, visible ASCII characters. */
    secretAccessKey: string;
    /** Session token of temporary credentials. */
    sessionToken?: string | null;
    /**
     * Expiration, as a Date (what the AWS SDK returns) or milliseconds since
     * the epoch; 0 or missing for none.
     */
    expiration?: Date | number | null;
}

/**
 * {@link AwsDiscoveryConfig#credentialsHook}: returns credentials, or a
 * Promise of them. <code>timeoutMs</code> is the time left of the refresh.
 */
export type AwsCredentialsHook = (args: { timeoutMs: number }) => AwsCredentials | Promise<AwsCredentials>;

/**
 * A seed host returned by {@link SeedCandidateProvider#refreshSeedCandidates}:
 * the same fields as {@link Host}, with the port required.
 */
export interface SeedHost {
    /** Host name or IP address, at most 255 bytes. */
    addr: string;
    /** Port, 1 to 65535. */
    port: number;
    /** TLS name; empty, null or missing means none. */
    tlsname?: string | null;
}

/**
 * What a {@link SeedCandidateProvider} gets on each call. A new, read-only
 * object for each call.
 */
export interface SeedCandidateContext {
    /** {@link Config#clusterName}, or null. */
    readonly clusterName: string | null;
    /** The configured {@link Config#hosts}, each with its port. */
    readonly configuredSeeds: readonly SeedHost[];
    /** 0 at connect, then the number of tends so far. */
    readonly tendIteration: number;
}

/**
 * A seed provider written in JavaScript, the counterpart of the Java client's
 * <code>SeedCandidateProvider</code>, set as {@link DiscoveryConfig#provider}.
 *
 * The client calls <code>refreshSeedCandidates()</code> once at connect and,
 * when <code>needsPeriodicRefresh()</code> returns true, every
 * <code>refreshIntervalMs</code>. Calls are never concurrent for one client;
 * a provider shared by several clients may be called by each of them. It runs
 * on the JavaScript thread, in the application's process with no isolation:
 * a long synchronous call blocks the event loop and every command, so do I/O
 * asynchronously, and don't start timers, threads or workers of its own.
 *
 * A throw, a rejection or an invalid result fails that refresh: at connect
 * the client falls back to {@link Config#hosts}, or fails with
 * {@link status.ERR_SEED_DISCOVERY_FAILED} when there are none; later it logs
 * a warning and keeps the previous seeds. An empty list is a valid result: at
 * connect it is handled like a failed refresh, and after connect it is used
 * like any other result.
 * Results that arrive after <code>refreshTimeoutMs</code> are still used. For
 * a periodic provider that is up to <code>refreshIntervalMs</code> (or
 * <code>refreshTimeoutMs</code> if longer): a call that takes longer fails,
 * and that late result is dropped. Calls never overlap: while one hasn't
 * settled the provider isn't called again, and a connect retried meanwhile
 * fails at once. A Promise that can never settle (nothing references it any
 * more) is released when it is garbage collected. A result may list at most
 * 10000 hosts. Supported only in a client created on the main thread.
 * Runs in thread mode only.
 */
export interface SeedCandidateProvider {
    /**
     * Returns the seed hosts in preference order, or a Promise of them. Each
     * host is <code>{ addr, port, tlsname }</code>, the same as
     * {@link Config#hosts}. Any invalid host (empty <code>addr</code>,
     * <code>port</code> outside 1-65535, <code>addr</code> over 255 bytes)
     * fails the refresh, naming its index; a configured seed returned
     * unchanged is not range checked. An empty <code>tlsname</code> means
     * none, and gets the same default as a configured seed.
     */
    refreshSeedCandidates(ctx: SeedCandidateContext): readonly SeedHost[] | Promise<readonly SeedHost[]>;
    /**
     * Whether the hosts can change and must be refreshed periodically. Called
     * once, when the client is created.
     */
    needsPeriodicRefresh(): boolean;
    /**
     * Accepted for compatibility with other clients; not called. A JavaScript provider
     * runs only in thread mode.
     */
    supportsDeadline?(): boolean;
    /**
     * Releases the provider's resources. Called once per client, on the
     * JavaScript thread, after <code>client.close()</code> and after the last
     * refresh has settled; <code>close()</code> doesn't wait for it. Not
     * called when the process exits first, or when a refresh never settles.
     * A throw or a rejected Promise is logged as a warning, not thrown. After
     * a failed connect the provider is kept, so the same client can connect
     * again.
     */
    close?(): void | Promise<void>;
}

/**
 * Seed discovery settings, {@link Config#discovery}.
 *
 * With the dns or aws-tags provider, <code>connect()</code> first waits for
 * the provider's first result: at most the provider's <code>timeoutMs</code>,
 * and never longer than <code>refreshTimeoutMs</code>. If the client loses every
 * node after connect, it re-seeds on the next tend from the seeds it has and,
 * in thread mode, also asks for a refresh at once (at most once per
 * <code>refreshIntervalMs</code>).
 *
 * A config file ({@link Config#configProvider} or
 * <code>AEROSPIKE_CLIENT_CONFIG_URL</code>) can set these settings in its
 * static section, under <code>static.client.discovery</code> (and
 * <code>static.client.translation</code> for {@link TranslationConfig}), with
 * the C client's names. They are read once, at connect, and replace the
 * settings given in code. The dynamic section can't change them while the
 * client runs.
 *
 * Invalid settings throw an {@link AerospikeError} with code
 * {@link status.ERR_CLIENT} when the client is created.
 *
 * The C client's log lines use its own setting names: <code>merge_policy</code>,
 * <code>execution_mode</code>, <code>refresh_interval_ms</code>,
 * <code>refresh_timeout_ms</code>, <code>tend_refresh_deadline_ms</code>,
 * <code>timeout_ms</code> and <code>translation.on_miss</code> are
 * <code>mergePolicy</code>, <code>executionMode</code>,
 * <code>refreshIntervalMs</code>, <code>refreshTimeoutMs</code>,
 * <code>tendRefreshDeadlineMs</code>, <code>timeoutMs</code> and
 * <code>translation.onMiss</code> here, and <code>pass_through</code> is
 * <code>'passThrough'</code>.
 */
export interface DiscoveryConfig {
    /**
     * The seed provider: <code>'static'</code> (the default) uses only
     * <code>hosts</code>; <code>'dns'</code> needs {@link DiscoveryConfig#dns};
     * <code>'aws-tags'</code> needs {@link DiscoveryConfig#aws} and runs only
     * in thread mode. A {@link SeedCandidateProvider} object is a provider
     * written in JavaScript; it runs only in thread mode, and with one,
     * <code>connect()</code> runs on a thread of its own (not libuv's thread
     * pool) so the JavaScript thread stays free to answer the first refresh.
     *
     * @default 'static'
     */
    provider?: 'static' | 'dns' | 'aws-tags' | SeedCandidateProvider | null;
    /**
     * DNS seed provider options.
     */
    dns?: DnsDiscoveryConfig | null;
    /**
     * aws-tags seed provider options.
     */
    aws?: AwsDiscoveryConfig | null;
    /**
     * How discovered seeds combine with <code>hosts</code>.
     * <ul>
     * <li><code>'merge'</code>: <code>hosts</code> first, then the discovered
     * seeds. Use it when <code>hosts</code> is still a reliable way in.</li>
     * <li><code>'replace'</code>: the same at connect; after that each
     * refresh's discovered seeds replace the list, and an empty result
     * empties it. Use it when <code>hosts</code> may go stale.</li>
     * <li><code>'discoveryOnly'</code>: only the discovered seeds, and
     * <code>hosts</code> when discovery returns none. Use it when
     * <code>hosts</code> is only an emergency fallback.</li>
     * </ul>
     * With any policy, a discovery failure or an empty result at connect
     * falls back to <code>hosts</code>; with none, connect fails with
     * {@link status.ERR_SEED_DISCOVERY_FAILED}. A failed refresh after
     * connect keeps the previous seeds. A successful refresh after connect is
     * used even when the combined list is empty; then, while the client has no
     * node, it reconnects only after a later refresh returns a seed.
     * <code>'aws-tags'</code> returns an empty result when no running instance
     * matches, while <code>'dns'</code> fails when no name resolves. To keep a
     * fallback while discovery returns nothing, use <code>'merge'</code> or
     * <code>'discoveryOnly'</code> with <code>hosts</code>. The combined list has each <code>host:port</code> once:
     * the first occurrence wins, with its TLS name.
     *
     * @default 'merge'
     */
    mergePolicy?: 'merge' | 'replace' | 'discoveryOnly' | null;
    /**
     * Where refreshes run: a client-owned thread, or the tend thread within
     * <code>tendRefreshDeadlineMs</code>.
     *
     * @default 'thread'
     */
    executionMode?: 'thread' | 'tend' | null;
    /**
     * Time between refreshes in milliseconds. It must be at least
     * {@link Config#tenderInterval}.
     *
     * @default 30000
     */
    refreshIntervalMs?: number | null;
    /**
     * Longest wait for a refresh in thread mode, including the first one at
     * connect, in milliseconds. A refresh that takes longer is logged, and its
     * result is still used when it arrives. The provider's own
     * <code>timeoutMs</code> must not exceed it, so in practice connect waits
     * at most that long for the first result. The JavaScript event loop is
     * blocked while connect waits.
     *
     * @default 10000
     */
    refreshTimeoutMs?: number | null;
    /**
     * Longest time a refresh may take in tend mode, in milliseconds. At most
     * half of {@link Config#tenderInterval}.
     *
     * The deadline is declared, not enforced: the refresh runs on the tend
     * thread, so while it runs no other tending happens, which can slow
     * commands. A refresh that runs past the deadline is logged as a warning
     * and counted. A successful one is still used; a failed one keeps the
     * previous seeds. After three late refreshes in a row the provider is no
     * longer called and the last seeds it supplied are kept, with an error in
     * the log, until a new client is created. An on-time refresh resets the
     * count; a late one does not. Only the dns provider runs in tend mode, and
     * its <code>timeoutMs</code> must fit within the deadline, which in
     * practice means a local resolver.
     *
     * @default 100
     */
    tendRefreshDeadlineMs?: number | null;
}

/**
 * Address translation settings, {@link Config#translation}.
 *
 * Translation changes only where the client connects. With TLS, each node is
 * still checked against its own TLS name, the one in the peer lists the
 * server reports, never the translated host name. The certificate must match
 * that name: an IP address matches only iPAddress SAN entries and a host name
 * only dNSName entries, ignoring case, with at most one wildcard as the
 * left-most label. A certificate that matches only through its common name
 * (CN) or an older wildcard form still works but logs a deprecation warning
 * once per name; that fallback will be removed in the next major release.
 *
 * With {@link Config#useAlternateAccessAddress}, a node that has no
 * alternate access address is skipped and logged at warning level, and if no
 * seed is usable, or the seed is the only node connected because a peer that
 * answered has none, connect fails with
 * {@link status.ERR_ALTERNATE_ADDRESS_MISSING}.
 *
 * Invalid settings throw an {@link AerospikeError} with code
 * {@link status.ERR_CLIENT} when the client is created.
 */
export interface TranslationConfig {
    /**
     * <code>'static-map'</code> (the default) replaces advertised hosts using
     * {@link TranslationConfig#staticMap} or {@link Config#ipMap};
     * <code>'port-map'</code> maps advertised addresses with
     * {@link TranslationConfig#portMap}; <code>'pass-through'</code> uses them
     * as they are.
     *
     * <code>'pass-through'</code> works only when every node advertises an
     * address the client can reach, for example when each node has its own
     * public or load balancer address set as its access address (with
     * {@link Config#useAlternateAccessAddress} for the alternate one). Until
     * server fix SERVER-1839 is released, check that the server can resolve
     * any host name set as an access address.
     *
     * <code>'port-map'</code> and <code>'pass-through'</code> apply to peer
     * addresses only; configured seed hosts are used as they are. The
     * <code>'static-map'</code> map (<code>ipMap</code>) also applies to seed
     * hosts, so switching from it changes how seeds are reached.
     *
     * @default 'static-map'
     */
    provider?: 'static-map' | 'port-map' | 'pass-through' | null;
    /**
     * Advertised <code>host:port</code>, or node name, to the
     * <code>host:port</code> to connect to. IPv6 hosts go in brackets. Write
     * the keys against the addresses the client reads: the alternate access
     * addresses when {@link Config#useAlternateAccessAddress} is on, the
     * standard ones otherwise.
     *
     * A port per node behind one load balancer endpoint has a node ceiling:
     * on AWS it is 50 nodes, whatever the setup, since a Network Load Balancer
     * has 50 listeners (not adjustable) and PrivateLink doesn't raise it; more
     * endpoints count against the 50 interface endpoints a VPC may have,
     * shared with every other endpoint in it. GCP allows 1,000 per network
     * endpoint group and Azure 1,000 rules. A Kubernetes NodePort range limits
     * it too; the lower limit wins.
     *
     * When the load balancer's ports are arbitrary, each new node needs a new
     * entry. When the port follows from the node's address, entries can be
     * written ahead of time. With <code>onMiss: 'strict'</code> a missing
     * entry is logged on every tend and the node is skipped; with
     * <code>'passThrough'</code> the client tries the advertised address and
     * logs nothing about the missing entry, so use <code>'strict'</code> to
     * see it.
     */
    portMap?: Record<string, string> | null;
    /**
     * Advertised host to the host to connect to; the port is kept. The same
     * as {@link Config#ipMap}; set one or the other.
     */
    staticMap?: Record<string, string> | null;
    /**
     * What happens to an advertised address that isn't mapped, with any
     * provider including {@link Config#ipMap}: <code>'passThrough'</code>
     * connects to it anyway; <code>'strict'</code> skips that node, logs a
     * warning and checks it again on every tend. A seed is skipped only when
     * every address it advertises misses, and with <code>'passThrough'</code>
     * no seed is skipped.
     *
     * @default 'passThrough'
     */
    onMiss?: 'passThrough' | 'strict' | null;
}

export interface ConfigPolicies {
    /**
     * Apply policy. For more information, see {@link policy.ApplyPolicy | ApplyPolicy}
     */
    apply?: policy.ApplyPolicy;
    /**
     * Batch policy used in batch read commands. For more information, see {@link policy.BasePolicy | BasePolicy}
     */
    batch?: policy.BasePolicy;
    /**
     * Batch apply policy. For more information, see {@link policy.BatchApplyPolicy | BasePolicy}
     */
    batchApply?: policy.BatchApplyPolicy;
    /**
     * Batch policy used in batch write commands. For more information, see {@link policy.BatchPolicy | BatchPolicy}
     */
    batchParentWrite?: policy.BatchPolicy;
    /**
     * Batch write policy. For more information, see {@link policy.BatchWritePolicy | BatchWritePolicy}
     */
    batchWrite?: policy.BatchWritePolicy;
    /**
     * Info policy. For more information, see {@link policy.InfoPolicy | InfoPolicy}
     */
    info?: policy.InfoPolicy;
    /**
     * Metrics policy, used when metrics are enabled without a policy. For more information, see {@link policy.MetricsPolicy | MetricsPolicy}
     */
    metrics?: policy.MetricsPolicy;
    /**
     * Operate policy. For more information, see {@link policy.OperatePolicy | OperatePolicy}
     */
    operate?: policy.OperatePolicy;
    /**
     * Read policy. For more information, see {@link policy.ReadPolicy | ReadPolicy}
     */
    read?: policy.ReadPolicy;
    /**
     * Remove policy. For more information, see {@link policy.RemovePolicy | RemovePolicy}
     */
    remove?: policy.RemovePolicy;
    /**
     * Scan policy. For more information, see {@link policy.ScanPolicy | ScanPolicy}
     */
    scan?: policy.ScanPolicy;
    /**
     * Query policy. For more information, see {@link policy.QueryPolicy | QueryPolicy}
     */
    query?: policy.QueryPolicy;
    /**
     * Transaction Roll policy. Uses {@link policy.BatchPolicy | BatchPolicy}.
     * For more information, see {@link policy.BatchPolicy | BatchPolicy}
     */
    txnRoll?: policy.BatchPolicy;
    /**
     * Transaction Verify policy. Uses {@link policy.BatchPolicy | BatchPolicy}.
     * For more information, see {@link policy.BatchPolicy | BatchPolicy}
     */
    txnVerify?: policy.BatchPolicy
    /**
     * Write policy. For more information, see {@link policy.WritePolicy | WritePolicy}
     */
    write?: policy.WritePolicy;

}

export interface ConfigProvider {
    /**
    * Dynamic configuration file path. If set, cluster policies will be read from the yaml file at cluster
    * initialization and whenever the file changes. Most policy fields in the file override command policies
    * and policies specified in the Node.js Client {@link Config}.
    *
    * {@link policy.key|send_key} is resolved as a union: dynamic config can enable send-key
    * (<code>send_key: true</code>) but cannot disable it (<code>send_key: false</code> is ignored).
    * If any layer sets send-key, writes use {@link policy.key.SEND}.
    *
    * The file's <code>static.client.discovery</code> and <code>static.client.translation</code> keys
    * (provider, merge policy, execution mode, timings, port map, on miss and so on) are read once,
    * when the client is created: each key in the file wins over the same setting in
    * {@link Config#discovery} or {@link Config#translation}, a key missing from the file keeps the
    * config's value, and a reload never changes them. A provider or translator the file sets
    * replaces the one in the config, and the client logs a warning. With
    * {@link registerSeedProvider} the file can select a JavaScript seed provider.
    *
    * If the <code>AEROSPIKE_CLIENT_CONFIG_URL</code> environment variable is set, it will take precedence over
    * any path provided with a config provider.
    * 
    */
    path?: string;
    /**
     * Interval in milliseconds between dynamic configuration check for file modifications.
     * The value must be greater than or equal to the {Config.tenderInterval}.
     * 
     */
    interval?: number;
}


export interface ConnectionStats {
    /**
     * Connections residing in
     * pool(s) for this node. There can be multiple pools per node.
     * This value is a summary of those pools for this node.
     */
    inPool: number;
    /**
     * Connections actively being
     * used in database commands for this node.
     */
    inUse: number;
    /**
     * Total number of node connections opened since node creation.
     */
    opened: number;
    /**
     * Total number of node connections closed since node creation.
     */
    closed: number;
    /**
     * Total number of recovered connections since node creation. A recovered connecton is a
     * connection that timed out on a socket read and then independently drained (read all incoming
     * data) so the connection can be put back into the connection pool. The recovery process is
     * attempted when the `timeout_delay` policy is greater than zero.
     */
    recovered: number;

    /**
     * Total number of aborted connections since node creation. An aborted connecton is a connection
     * that timed out on a socket read and the drain (read all incoming data) failed. The drain failure is
     * mostly likely due a downed node and results in the connection being closed. The recovery process
     * is attempted when the `timeout_delay` policy is greater than zero.
     */
    aborted: number;
}
/**
 * Event loop metrics.
 */
export interface EventLoop {
  /**
   * Number of tasks currently being processed by the event loop.
   */
  processSize: number;

  /**
   * Number of tasks waiting in the event loop queue.
   */
  queueSize: number;
}

export interface EventLoopStats {
    /**
     * Approximate number of commands
     * actively being proccessed.
     */
    inFlight: number;
    /**
     * Approximate number of commands queued
     * on the global command queue, that have not yet been started.
     */
    queued: number;
}

/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface HLLPolicyOptions extends BasePolicyOptions {
    /**
     * Specifies the behavior when writing byte values.
     *
     * @default hll.writeFlags.DEFAULT
     * @see {@link hll.writeFlags} for supported policy values.
     */
    writeFlags: hll.writeFlags;
}
/**
 * The address of the cluster host to send a request to.
 */
export interface Host {
    /**
     * The IP address or host name of the host.
     */
    addr: string;
    /**
     * The port of the host.
     */
    port?: number;
    /**
     * name to use when verifying the TLS certificate for TLS encrypted server connections.
     */
    tlsname?: string;
}

/**
 * A key uniquely identifies a record in the Aerospike database within a given namespace.
 *
 * ###### Key Digests
 * In your application, you must specify the namespace, set and the key itself
 * to read and write records. When a key is sent to the database, the key value
 * and its set are hashed into a 160-bit digest. When a database command
 * returns a key (e.g. Query or Scan commands) it might contain either the
 * set and key value, or just the digest.
 *
 * @example <caption>Creating a new {@link Key} instance</caption>
 *
 * const Aerospike = require('aerospike')
 * const Key = Aerospike.Key
 *
 * var key1 = new Key('test', 'demo', 12345)
 * var key2 = new Key('test', 'demo', 'abcde')
 * var key3 = new Key('test', 'demo', Buffer.from([0x62,0x75,0x66,0x66,0x65,0x72])) */
export interface KeyOptions {
    /**
     * The Namespace to which the key belongs.
     */
    ns: string;
    /**
     * The Set to which the key belongs.
     */
    set: string;
    /**
     * The unique key value. Keys can be
     * strings, integers or an instance of the Buffer class.
     */
    key?: string | number | Buffer;
    /**
     * The digest value of the key.
     */
    digest?: Buffer;
}

/**
 * Options for creating an index.
 */
export interface IndexOptions {
    /**
     * The name of the bin which values are to be indexed.
     */
    bin?: string;
    /**
     * The name of the index which values are to be indexed.
     */
    indexName?: string;
    /**
     * The expression on which values are to be indexed.
     */
    exp?: AerospikeExp | string;
    /**
     * The namespace on which the index is to be created.
     */
    ns: string;
    /**
     * The set on which the index is to be created.
     */
    set: string;
    /**
     * The name of the index to be created.
     */
    index: string;
    /**
     * Type of index to be
     * created based on the type of values stored in the bin. This option needs to
     * be specified if the bin to be indexed contains list or map values and the
     * individual entries of the list or keys/values of the map should be indexed.
     *
     * See {@link indexType} for accepted values.
     */
    type?: indexType;
    /**
     * The data type of the index to be created, e.g. Numeric, String or Geo. Not necessary to specify when using APIs
     * such as {@link Client#createIntegerIndex}, {@link Client#createStringIndex}, or {@link Client#createBlobIndex}.
     */
    datatype?: indexDataType;
    /**
     * The {@link cdt.Context} on which the index is to be created.
     */
    context?: cdt.Context;
}

/**
 * Response to {@link Client.infoAll} command
 */
export interface InfoAllResponse {
    /**
     * The node that send the info response
     */
    host: InfoNode;
    /**
     * The response string with the requested info.
     */
    info: string;
}

/**
 * Representation of Node from {@link Client.infoAll}
 */
export interface InfoNode {
    /**
     * The name of the node.
     */
    node_id: string;
}

/**
 * Defines node parameter type for use in {@link Client.infoNode}
 */
export interface InfoNodeParam {
    /**
     * The name of the node.
     */
    name: string;
}

/**
 * Option specification for {@link policy.AdminPolicy} class values.
 */
export interface InfoPolicyOptions extends BasePolicyOptions {
    /**
     * Ensure the request is within allowable size limits.
     */
    checkBounds?: boolean;
    /**
     * Send request without any further processing.
     */
    sendAsIs?: boolean;
    /**
     * Maximum time in milliseconds to wait for the command to complete.
     */
    timeout?: number
    /**
     * Number of milliseconds to wait after a socket read times out before closing the socket for
     * good.  If set to zero, this feature will be disabled.
     * 
     * If, upon performing a database operation, the host finds the socket it was using timing out
     * while reading, the client will receive a timeout error.  However, we don't always want to
     * close that socket right away; doing so introduces unwanted latencies.  It might be possible
     * to recover the socket, thus saving the socket for future re-use.
     * 
     * The socket will be closed only if it could not be successfully recovered within `timeout_delay`
     * milliseconds of the original timeout.  If this is set to zero, the socket may be closed right
     * away, effectively disabling this feature.
     * 
     * Please note that this feature only applies to sockets being read; write timeouts are not
     * affected by this setting. Also, this feature does not apply to pipeline connections.
     *
     * @default 3000
     */
    timeoutDelay?: number;
}

/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface ListPolicyOptions extends BasePolicyOptions {
    /**
     * Sort order for the list.
     *
     * @type number
     * @default {@link lists.order.UNORDERED}
     * @see {@link lists.order} for supported policy values.
     */
    order?: lists.order;
    /**
     * Specifies the behavior when replacing or inserting list items.
     *
     * @type number
     * @default {@link lists.writeFlags.DEFAULT}
     * @see {@link lists.writeFlags} for supported policy values.
     */
    writeFlags?: lists.writeFlags;
}
/**
 * Configuration for logging done by the client.
 */
export interface Log {
    /**
     * Log level; see {@link log} for details.
     */
    level?: log;
    /**
     * File descriptor returned by
     * <code>fs.open()</code> or one of <code>process.stdout.fd</code> or
     * <code>process.stderr.fd</code>.
     */
    file?: number;
}

/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface MapPolicyOptions extends BasePolicyOptions {
    /**
     * Specifies the behavior when replacing or inserting map items.
     *
     * Map write flags require server version v4.3 or later. For earier server
     * versions, set the {@link MapPolicy.writeMode|writeMode} instead.
     *
     * @default {@link maps.writeFlags.DEFAULT}
     * @see {@link maps.writeFlags} for supported policy values.
     * @since v3.5
     */
    order?: maps.order;
    /**
     * Specifies the behavior when replacing or inserting map items.
     *
     * Map write flags require server version v4.3 or later. For earier server
     * versions, set the {@link MapPolicy.writeMode|writeMode} instead.
     *
     * @default {@link maps.writeFlags.DEFAULT}
     * @see {@link maps.writeFlags} for supported policy values.
     * @since v3.5
     */
    writeFlags?: maps.writeFlags;
    /**
     * Specifies the behavior when replacing or inserting map items.
     *
     * Map write mode should only be used for server versions prior to v4.3.
     * For server versions v4.3 or later, the use of {@link
     * MapPolicy.writeFlags | writeFlags} is recommended.
     *
     * @default {@link maps.writeMode.UPDATE}
     * @see {@link maps.writeMode} for supported policy values.
     * @deprecated since v3.5
     */
    writeMode?: maps.writeMode;
}

/**
 * Option specification for {@link MetricsPolicy} class values.
 */
export interface MetricsPolicyOptions {
    /**
     * Listeners that handles metrics notification events. If set to None, the default listener implementation
     * will be used, which writes the metrics snapshot to a file which can later be read and forwarded to 
     * OpenTelemetry by a separate offline application. Otherwise, use all listeners set in the class instance.
     * The listener could be overridden to send the metrics snapshot directly to OpenTelemetry.
     * The default listener writes no file when `reportDir` is an empty string.
     */
    metricsListeners?: MetricsListeners;
    /**
     * Directory path to write metrics log files for listeners that write logs.
     * An empty string disables metrics file output. The default report directory
     * is the current working directory. A dynamic configuration file can
     * override this value.
     */
    reportDir?: string;
    /**
     * Metrics file size soft limit in bytes for listeners that write logs. When report_size_limit is reached or exceeded,
     * the current metrics file is closed and a new metrics file is created with a new timestamp. If report_size_limit is
     * zero, the metrics file size is unbounded and the file will only be closed when disable_metrics() or close() is called.
     */
    reportSizeLimit?: number;
    /**
     * Number of cluster tend iterations between metrics notification events. One tend iteration
     * is defined as {@link Config.tenderInterval} (default 1 second) plus the time to tend all nodes.
     */
    interval?: number;
    /**
     * Number of elapsed time range buckets in latency histograms.
     */
    latencyColumns?: number;
    /**
     * Power of 2 multiple between each range bucket in latency histograms starting at column 3. The bucket units are in milliseconds. The first 2 buckets are “<=1ms” and “>1ms”.
     */
    latencyShift?: number;
    /**
     * List of name/value labels that is applied when exporting metrics.
     *
     */
    labels?: { [key: string]: string };
}

/**
 * Configuration values for the mod-lua user path.
 *
 * If you are using user-defined functions (UDF) for processing
 * query results (i.e. aggregations), then you will find it useful to set
 * the <code>modlua</code> settings. Of particular importance is the
 * <code>modelua.userPath</code>, which allows you to define a path to where
 * the client library will look for Lua files for processing.

 *
 * @property {string} [modlua.userPath] - Path to user Lua scripts.
 */
export interface ModLua {
    /**
     * Path to user Lua scripts.
     */
    userPath?: string;
}

/**
 * Cluster of server nodes.
 */
export interface Cluster {
    /**
     * Application identifier that is applied when exporting metrics. If this field is NULL,
     * as_config.user will be used as the app_id when exporting metrics.
     *
     */
    appId?: string;
    /**
     * Expected cluster name for all nodes. May be null.
     */
    clusterName: string;
    /**
     * Command count. The value is cumulative and not reset per metrics interval.
     * Values above `Number.MAX_SAFE_INTEGER` are returned as `bigint`.
     */
    commandCount: number;
    /**
     * Delay queue timeout count. The value is cumulative and not reset per metrics interval.
     */
    delayQueueTimeoutCount: number;
    /**
     * Event loop information.
     */
    eventLoop: EventLoop;
    /**
     * Count of add node failures in the most recent cluster tend iteration.
     */
    invalidNodeCount: number;
    /**
     * Object containing name/value labels applied when exporting metrics.
     */ 
    labels?: { [key: string]: string };
    /**
     * Transaction count. The value is cumulative and not reset per metrics interval.
     * Values above `Number.MAX_SAFE_INTEGER` are returned as `bigint`.
     */
    transactionCount: number;
    /**
     * Command retry count. There can be multiple retries for a single command. The value is cumulative and not reset per metrics interval.
     * Values above `Number.MAX_SAFE_INTEGER` are returned as `bigint`.
     */
    retryCount: number;
    /**
     * Active nodes in cluster.
     */
    nodes: Node[];

}

/**
 * Server node representation
 */
export interface Node {
    /**
     * Name of the Aerospike Node.
     */
    name: string;
    /**
     * Address of the Aeropsike Node.
     */
    address: string;
    /**
     * Port number of the node’s address.
     */
    port: number;
    /**
     * Asynchronous connection stats on this node.
     */
    conns: ConnectionStats;
    /**
     * Synchronous connection stats on this node.
     */
    syncConns: ConnectionStats;
    /**
     * Namespace Metrics
     */
    metrics: Array<NamespaceMetrics>;
}

/**
 * Each type of latency has a list of latency buckets.
 * 
 * Latency buckets counts are cumulative and not reset on each metrics snapshot interval.
 */
export interface NamespaceMetrics {
    /**
     * Namespace
     */
    ns: string;
     /**
     * Bytes received from the server.
     * Values above `Number.MAX_SAFE_INTEGER` are returned as `bigint`.
     */
    bytesIn: number;
    /**
     * Bytes sent from the server.
     * Values above `Number.MAX_SAFE_INTEGER` are returned as `bigint`.
     */
    bytesOut: number;
    /**
     * Command error count since node was initialized. If the error is retryable,
     * multiple errors per command may occur.
     * Values above `Number.MAX_SAFE_INTEGER` are returned as `bigint`.
     */
    errorCount: number;
    /**
     * Command timeout count since node was initialized. If the timeout is retryable
     * (i.e socket_timeout), multiple timeouts per command may occur.
     * Values above `Number.MAX_SAFE_INTEGER` are returned as `bigint`.
     */
    timeoutCount: number;
    /**
     * Command key busy error count since node was initialized.
     * Values above `Number.MAX_SAFE_INTEGER` are returned as `bigint`.
     */
    keyBusyCount: number;
    /**
      * Connection latency histogram for a command group.
      * Latency histogram counts are cumulative and not reset on each metrics snapshot interval.
      * Bucket counts above `Number.MAX_SAFE_INTEGER` are returned as `bigint`.
      */
    connLatency: Array<number>;
    /**
      * Write latency histogram for a command group.
      * Latency histogram counts are cumulative and not reset on each metrics snapshot interval.
      * Bucket counts above `Number.MAX_SAFE_INTEGER` are returned as `bigint`.
      */
    writeLatency: Array<number>;
    /**
      * Read latency histogram for a command group.
      * Latency histogram counts are cumulative and not reset on each metrics snapshot interval.
      * Bucket counts above `Number.MAX_SAFE_INTEGER` are returned as `bigint`.
      */
    readLatency: Array<number>;
    /**
      * Batch latency histogram for a command group.
      * Latency histogram counts are cumulative and not reset on each metrics snapshot interval.
      * Bucket counts above `Number.MAX_SAFE_INTEGER` are returned as `bigint`.
      */
    batchLatency: Array<number>;
    /**
      * Query latency histogram for a command group.
      * Latency histogram counts are cumulative and not reset on each metrics snapshot interval.
      * Bucket counts above `Number.MAX_SAFE_INTEGER` are returned as `bigint`.
      */
    queryLatency: Array<number>;
}

/**
 * Connection counts of one connection pool in a {@link MetricsSnapshot}.
 */
export interface MetricsConnections {
    /**
     * Connections in use by a command when the snapshot was read.
     */
    inUse: number;
    /**
     * Connections idle in the pool when the snapshot was read.
     */
    inPool: number;
    /**
     * Connections opened.
     */
    opened: number;
    /**
     * Connections closed.
     */
    closed: number;
    /**
     * Connections recovered after a timeout.
     */
    recovered: number;
    /**
     * Connections that could not be recovered after a timeout and were closed.
     */
    aborted: number;
}

/**
 * One latency histogram in a {@link MetricsSnapshot}.
 *
 * `sum`, `min` and `max` are in the unit given by
 * {@link MetricsSnapshot.latencyUnit}; `buckets` and `count` are numbers of
 * samples. All count from the moment metrics were last turned on.
 */
export interface MetricsLatency {
    /**
     * Number of samples in each latency range, lowest range first. It has
     * {@link MetricsSnapshot.latencyColumns} entries, or none when the
     * histogram was not recorded.
     */
    buckets: Array<number | bigint>;
    /**
     * Sum of all recorded samples.
     */
    sum: number | bigint;
    /**
     * Number of recorded samples.
     */
    count: number | bigint;
    /**
     * Smallest recorded sample. 0 when nothing was recorded.
     */
    min: number | bigint;
    /**
     * Largest recorded sample. 0 when nothing was recorded.
     */
    max: number | bigint;
}

/**
 * Latency histograms by kind of command.
 */
export interface MetricsLatencies {
    /**
     * Single-record reads.
     */
    read: MetricsLatency;
    /**
     * Single-record writes.
     */
    write: MetricsLatency;
    /**
     * Batch commands.
     */
    batch: MetricsLatency;
    /**
     * Query commands.
     */
    query: MetricsLatency;
}

/**
 * Counters and latency of one namespace on one node, in a
 * {@link MetricsSnapshot}.
 *
 * Each failed attempt of a sampled command adds one to exactly one of
 * `errors`, `clientTimeouts`, `serverTimeouts`, `keyBusy`, `recordTooBig`
 * and `deviceOverload`, also when a later retry succeeds.
 */
export interface MetricsNamespace {
    /**
     * Namespace name.
     */
    name: string;
    /**
     * Failed attempts that are not counted in one of the fields below.
     */
    errors: number | bigint;
    /**
     * Attempts that timed out in the client (connect, socket or total timeout).
     */
    clientTimeouts: number | bigint;
    /**
     * Attempts the server reported as timed out.
     */
    serverTimeouts: number | bigint;
    /**
     * Attempts that failed with a key busy error.
     */
    keyBusy: number | bigint;
    /**
     * Attempts that failed with a record too big error.
     */
    recordTooBig: number | bigint;
    /**
     * Attempts that failed with a device overload error.
     */
    deviceOverload: number | bigint;
    /**
     * Bytes received from the server.
     */
    bytesIn: number | bigint;
    /**
     * Bytes sent to the server.
     */
    bytesOut: number | bigint;
    /**
     * Latency of successful requests to this node for this namespace.
     */
    latencies: MetricsLatencies;
}

/**
 * Metrics of one cluster node in a {@link MetricsSnapshot}.
 */
export interface MetricsNode {
    /**
     * Node name.
     */
    name: string;
    /**
     * Node IP address.
     */
    address: string;
    /**
     * Node service port.
     */
    port: number;
    /**
     * Connections used by commands that run on a worker thread.
     */
    syncConnections: MetricsConnections;
    /**
     * Connections used by all other commands.
     */
    asyncConnections: MetricsConnections;
    /**
     * Failed attempts to open a connection to this node, including timeouts
     * and TLS and authentication failures. 0 until operational metrics are
     * enabled; the value stays after metrics are disabled.
     */
    connOpenFailures: number;
    /**
     * Failed TLS handshakes. Also counted in `connOpenFailures`.
     */
    connTlsHandshakeFailures: number;
    /**
     * Failed authentications. Also counted in `connOpenFailures`.
     */
    connAuthFailures: number;
    /**
     * One entry for each namespace that has recorded something on this node
     * since metrics were turned on. Empty until operational metrics are
     * enabled; the entries stay after metrics are disabled.
     */
    namespaces: Array<MetricsNamespace>;
    /**
     * Time taken to open a connection to this node, for connections that
     * opened successfully.
     */
    connLatency: MetricsLatency;
}

/**
 * Gauges of one of the client's event loops in a {@link MetricsSnapshot}.
 */
export interface MetricsEventLoop {
    /**
     * Number of commands the event loop is processing.
     */
    processSize: number;
    /**
     * Number of commands waiting in the event loop's queue.
     */
    queueSize: number;
}

/**
 * The client's metrics at one moment, as returned by
 * {@link Client#metricsSnapshot}.
 *
 * Counters and latency histograms count from the moment metrics were last
 * turned on. Gauges, such as connections in use, `cpu` and `mem`, hold the
 * value at the moment the snapshot was read. Counters are a `number` up to
 * `Number.MAX_SAFE_INTEGER` and a `bigint` above it.
 */
export interface MetricsSnapshot {
    /**
     * When the snapshot was read: UTC time in ISO-8601 format, such as
     * `2026-01-31T09:30:00Z`.
     */
    timestamp: string;
    /**
     * `true` when metrics were enabled at the time the snapshot was read.
     */
    metricsEnabled: boolean;
    /**
     * `true` when operational metrics were collected: latency, the namespace
     * counters, the connection failure counters, `cpu` and `mem`.
     */
    operationalMetricsEnabled: boolean;
    /**
     * `true` when the usage counters `apiBlocking`, `apiDeferred` and
     * `apiBackground` were collected.
     */
    usageMetricsEnabled: boolean;
    /**
     * Cluster name: {@link Config#clusterName} when set, otherwise the name
     * the server reports. Empty when neither is known.
     */
    clusterName: string;
    /**
     * Client language name. Always `nodejs`.
     */
    clientType: string;
    /**
     * Version of the Aerospike Node.js client.
     */
    clientVersion: string;
    /**
     * Application identifier: {@link Config#appId} when set, otherwise the
     * authenticated user name, otherwise `not-set`.
     */
    appId: string;
    /**
     * Labels set in the metrics policy.
     */
    labels: { [key: string]: string };
    /**
     * Connections of worker-thread commands that are being recovered after a
     * timeout.
     */
    recoverQueueSize: number;
    /**
     * Failed attempts to validate a seed or peer node.
     */
    invalidNodeCount: number;
    /**
     * Failed attempts to connect to a host before it became a cluster node,
     * including TLS and authentication failures. 0 until operational metrics
     * are enabled; the value stays after metrics are disabled.
     */
    validationOpenFailures: number;
    /**
     * Failed TLS handshakes with a host before it became a cluster node. Also
     * counted in `validationOpenFailures`.
     */
    validationTlsHandshakeFailures: number;
    /**
     * Failed authentications with a host before it became a cluster node.
     * Also counted in `validationOpenFailures`.
     */
    validationAuthFailures: number;
    /**
     * Commands that timed out while waiting in the delay queue.
     */
    delayQueueTimeoutCount: number | bigint;
    /**
     * Commands picked by the sampler. Counted only while operational metrics
     * are enabled.
     */
    commandCount: number | bigint;
    /**
     * Retries of the commands picked by the sampler. One command can be
     * retried more than once.
     */
    retryCount: number | bigint;
    /**
     * Calls of a client method that blocks until the result is ready. The
     * Node.js client returns results through a promise, callback or stream,
     * so its commands count in `apiDeferred`. Counted only while metrics and
     * usage metrics are both enabled.
     */
    apiBlocking: number | bigint;
    /**
     * Calls of a client method that returns its result through a promise,
     * callback or stream. A call counts once, whether or not it succeeds; a
     * call rejected for invalid arguments is not counted. Counted only while
     * metrics and usage metrics are both enabled.
     */
    apiDeferred: number | bigint;
    /**
     * Calls that start a background query or scan. Counted only while metrics
     * and usage metrics are both enabled.
     */
    apiBackground: number | bigint;
    /**
     * CPU use of the process, in percent. 0 unless operational metrics are
     * enabled.
     */
    cpu: number;
    /**
     * Memory in use by the process (resident set size), in bytes. 0 unless
     * operational metrics are enabled.
     */
    mem: number | bigint;
    /**
     * One entry for each of the client's event loops.
     */
    eventLoops: Array<MetricsEventLoop>;
    /**
     * The nodes in the cluster.
     */
    nodes: Array<MetricsNode>;
    /**
     * The last metrics of the nodes that have left the cluster and that the
     * client still keeps. Reading a snapshot does not remove entries. A node
     * that rejoins is in `nodes` again and no longer here.
     */
    nodesDeparted: Array<MetricsNode>;
    /**
     * `true` when `nodesDeparted` has reached its limit of 256 entries, so
     * earlier departures may be missing.
     */
    nodesDepartedPossiblyTruncated: boolean;
    /**
     * Unit of every latency histogram in this snapshot.
     */
    latencyUnit: metricsLatencyUnit;
    /**
     * Number of buckets in each latency histogram. 0 until metrics have been
     * enabled.
     */
    latencyColumns: number;
    /**
     * Power of 2 multiple between the ranges of the latency buckets, starting
     * at the third bucket.
     */
    latencyShift: number;
    /**
     * Latency of whole commands, from the call to its result, retries
     * included. One sample for each successful command picked by the
     * sampler; a batch, query or scan is one sample for all of its nodes.
     *
     * For `batchGet()`, `batchSelect()`, `batchExists()`, `batchApply()`,
     * `batchRemove()` and stream UDF queries, the time a call waits for a
     * worker thread is not included, here or in the namespace latencies.
     */
    commandLatencies: MetricsLatencies;
}

/**
 * Aerospike Node Stats.
 */
export interface NodeStats {
    /**
     * name of the Aerospike Node.
     */
    name: string;
    /**
     * Connections stats for Synchronous Connections on this Node..
     *
     */
    syncConnections: ConnectionStats;
    /**
     * Connection stats for Asynchronous Connections on this Node.
     */
    asyncConnections: ConnectionStats;
    /**
     * Connection stats for Pipeline Connections on this Node.
     * 
     * @remarks The Aerospike Node.js client currently does not implement the pipelining feature.
     */
    pipelineConnections: ConnectionStats;
    /**
     * Command error count since node was initialized. If the error is retryable,
     * multiple errors per command may occur.
     */
    errorCount: number;
    /**
     * Command timeout count since node was initialized. If the timeout is retryable
     * (i.e socket_timeout), multiple timeouts per command may occur.
     */
    timeoutCount: number;
    /**
     * Command key busy error count since node was initialized.
     */
    keyBusyCount: number;
}

/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface OperatePolicyOptions extends BasePolicyOptions {
    /**
     * Specifies the number of replicas required to be committed successfully
     * when writing before returning command succeeded.
     *
     * @see {@link policy.commitLevel} for supported policy values.
     */
    commitLevel?: policy.commitLevel;
    /**
     * Should CDT data types (Lists / Maps) be deserialized to JS data types
     * (Arrays / Objects) or returned as raw bytes (Buffer).
     *
     * @default <code>true</code>
     * @since v3.7.0
     */
    deserialize?: boolean;
    /**
     * Specifies whether a {@link
     * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
     * should be written in place of a record that gets deleted as a result of
     * this command.
     *
     * @default <code>false</code> (do not tombstone deleted records)
     */
    durableDelete?: boolean;
    /**
     * Specifies the behavior for the existence of the record.
     *
     * @see {@link policy.exists} for supported policy values.
     */
    exists?: policy.exists;
    /**
     * Specifies the behavior for the generation value.
     *
     * @see {@link policy.gen} for supported policy values.
     */
    gen?: policy.gen;
    /**
     * Specifies the behavior for the key.
     *
     * @see {@link policy.key} for supported policy values.
     */
    key?: policy.key;
    /**
     * Read policy for AP (availability) namespaces.
     *
     * @default Aerospike.policy.readModeAP.ONE
     * @see {@link policy.readModeAP} for supported policy values.
     */
    readModeAP?: policy.readModeAP;
    /**
     * Read policy for SC (strong consistency) namespaces.
     *
     * @default Aerospike.policy.readModeSC.SESSION
     * @see {@link policy.readModeSC} for supported policy values.
     */
    readModeSC?: policy.readModeSC;
    /**
     * Determine how record TTL (time to live) is affected on reads. When enabled, the server can
     * efficiently operate as a read-based LRU cache where the least recently used records are expired.
     * The value is expressed as a percentage of the TTL sent on the most recent write such that a read
     * within this interval of the record’s end of life will generate a touch.
     *
     * For example, if the most recent write had a TTL of 10 hours and read_touch_ttl_percent is set to
     * 80, the next read within 8 hours of the record's end of life (equivalent to 2 hours after the most
     * recent write) will result in a touch, resetting the TTL to another 10 hours.
     *
     * @default 0
     */
    readTouchTtlPercent?: number;
    /**
     * Specifies the replica to be consulted for the read command.
     *
     * @see {@link policy.replica} for supported policy values.
     */
    replica?: policy.replica;
}

/**
 * Interface used to specify which partition a query starts on and how many partitions to query.
 */
export interface PartFilter {
    /**
     * Parition in which the query will begin.
     */
    begin?: number;
    /**
     * Number of partitions to filter.
     */
    count?: number;
    /**
     * Digest in which the query will begin from.
     */
    digest?: Buffer;
}

/**
 * Options when defining a privilege.
 */
export interface PrivilegeOptions {
    /**
     * Namespace scope.  Apply permission to this null terminated namespace only.
     * If string length is zero, the privilege applies to all namespaces.
     */
    namespace?: string;
    /**
     * Set name scope.  Apply permission to this null terminated set within namespace only.
     * If string length is zero, the privilege applies to all sets within namespace.
     */
    set?: string;
}

/**
 * Interface used for providing options to a new {@link Query} class instance.
 */
export interface QueryOptions {
    /**
     * User-defined function parameters to be applied to the query executed using
     * {@link Query#foreach}.
     */
    udf?: UDF;
    /**
     * Filters to apply to the query.
     *
     * *Note:* Currently, a single index filter is supported. To do more
     * advanced filtering, you need to use a user-defined function (UDF) to
     * process the result set on the server.
     */
    filters?: filter.SindexFilterPredicate[];
    /**
     * List of bin names to be selected by the query. If a query specifies bins to
     * be selected, then only those bins will be returned. If no bins are
     * selected, then all bins will be returned (unless {@link Query#nobins} is
     * set to `true`).
     */
    select?: string[];
    /**
     * If set to `true`, the query will return only meta data, and exclude bins.
     */
    nobins?: boolean;
    /**
     * Approximate number of records to return to client.
     *
     * When {@link paginate} is <code>true</code>,
     * then maxRecords will be the page size if there are enough records remaining in the query to fill the page size.
     *
     * When {@link paginate} is <code>false</code>, this number is divided by the number of nodes involved in the scan,
     * and actual number of records returned may be less than maxRecords if node record counts are small and unbalanced across nodes.
     */
    maxRecords?: number;
    /**
     * If set to <code>true</code>, paginated queries are enabled. In order to receive paginated
     * results, the {@link maxRecords} property must assign a nonzero integer value.
     *
     * @example <caption>Asynchronous pagination over a set of thirty records with {@link Query#foreach}.</caption>
     *
     * const Aerospike = require('./lib/aerospike');
     * // Define host configuration
     * let config = {
     *   hosts: '34.213.88.142:3000',
     *   policies: {
     *     batchWrite : new Aerospike.BatchWritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * };
     *
     * var batchRecords = []
     * for(let i = 0; i < 30; i++){
     *   batchRecords.push({
     *     type: Aerospike.batchType;.BATCH_WRITE,
     *     key: new Aerospike.Key('test', 'demo', 'key' + i),
     *     ops:[Aerospike.operations.write('exampleBin', i)]
     *   })
     * }
     *
     * ;(async function() {
     *   try {
     *     client = await Aerospike.connect(config)
     *     await client.truncate('test', 'demo', 0)
     *     await client.batchWrite(batchRecords, {socketTimeout : 0, totalTimeout : 0})
     *
     *     const query = client.query('test', 'demo', { paginate: true, maxRecords: 10})
     *     do {
     *       const stream = query.foreach()
     *       stream.on('error', (error) => { throw error })
     *       stream.on('data', (record) => {
     *         console.log(record.bins)
     *       })
     *       await new Promise(resolve => {
     *         stream.on('end', (queryState) => {
     *           query.queryState = queryState
     *           resolve()
     *         })
     *       })
     *     } while (query.queryState !== undefined)
     *
     *   } catch (error) {
     *     console.error('An error occurred at some point.', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     *
     * @example <caption>Asynchronous pagination over a set of thirty records with {@link Query#results}</caption>
     *
     *
     * const Aerospike = require('./lib/aerospike');
     * // Define host configuration
     * let config = {
     *   hosts: '34.213.88.142:3000',
     *   policies: {
     *     batchWrite : new Aerospike.BatchWritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *   }
     * };
     *
     * var batchRecords = []
     * for(let i = 0; i < 30; i++){
     *   batchRecords.push({
     *     type: Aerospike.batchType.BATCH_WRITE,
     *     key: new Aerospike.Key('test', 'demo', 'key' + i),
     *     ops:[Aerospike.operations.write('exampleBin', i)]
     *   })
     * }
     *
     *
     * ;(async function() {
     *   try {
     *     client = await Aerospike.connect(config)
     *     await client.truncate('test', 'demo', 0)
     *     await client.batchWrite(batchRecords, {socketTimeout : 0, totalTimeout : 0})
     *
     *     const query = client.query('test', 'demo', { paginate: true, maxRecords: 11})
     *
     *     let allResults = []
     *     let results = await query.results()
     *     allResults = [...allResults, ...results]
     *
     *
     *     results = await query.results()
     *     allResults = [...allResults, ...results]
     *
     *     results = await query.results()
     *     allResults = [...allResults, ...results]
     *
     *     console.log("Records returned in total: " + allResults.length)  // Should be 30 records
     *   } catch (error) {
     *     console.error('An error occurred at some point.', error)
     *     process.exit(1)
     *   } finally {
     *     if (client) client.close()
     *   }
     * })()
     *
     */
    paginate?: boolean;
    /**
     * The time-to-live (expiration) of the record in seconds.
     *
     * There are also special values that can be set in the record TTL  For details
     *
     * Note that the TTL value will be employed ONLY on background query writes.
     */
    ttl?: number;

    /**
     * Read operations to be executed in a foreground query.
     * See {@link Query#ops}.
     */
    ops?: operations.Operation[];
}

/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface QueryPolicyOptions extends BasePolicyOptions {
    /**
     * Should CDT data types (Lists / Maps) be deserialized to JS data types
     * (Arrays / Objects) or returned as raw bytes (Buffer).
     *
     * @default <code>true</code>
     * @since v3.7.0
     */
    deserialize?: boolean;
    /**
     * Expected query duration. The server treats the query in different ways depending on the expected duration.
     * This field is ignored for aggregation queries, background queries and server versions &lt; 6.0.
     *
     * @see {@link policy.queryDuration} for supported policy values.
     * @default {@link policy.queryDuration.LONG}
     */
    expectedDuration?: policy.queryDuration;
    /**
     * Terminate the query if the cluster is in migration state. If the query's
     * "where" clause is not defined (scan), this field is ignored.
     *
     * Requires Aerospike Server version 4.2.0.2 or later.
     *
     * @default <code>false</code>
     * @since v3.4.0
     */
    failOnClusterChange?: boolean;
    /**
     * Timeout in milliseconds used when the client sends info commands to
     * check for cluster changes before and after the query. This timeout is
     * only used when {@link
     * QueryPolicy.failOnClusterChange | failOnClusterChange} is true and the
     * query's "where" clause is defined.
     *
     * @default 10000 ms
     * @since v3.16.5
     */
    infoTimeout?: number;
    /**
     * Specifies the replica to be consulted for the query command.
     *
     * @see {@link policy.replica} for supported policy values.
     */
    replica?: policy.replica;
    /**
     * Total command timeout in milliseconds.
     *
     * The <code>totalTimeout</code> is tracked on the client and sent to the
     * server along with the command in the wire protocol. The client will
     * most likely timeout first, but the server also has the capability to
     * timeout the command
     *
     * If <code>totalTimeout</code> is not zero and <code>totalTimeout</code>
     * is reached before the command completes, the command will return
     * error {@link status.ERR_TIMEOUT | ERR_TIMEOUT}.
     * If <code>totalTimeout</code> is zero, there will be no total time limit.
     *
     * @default 0
     * @override
     */
    totalTimeout?: number;
}
/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface ReadPolicyOptions extends BasePolicyOptions {
    /**
     * Should CDT data types (Lists / Maps) be deserialized to JS data types
     * (Arrays / Objects) or returned as raw bytes (Buffer).
     *
     * @type boolean
     * @default <code>true</code>
     * @since v3.7.0
     */
    deserialize?: boolean;
    /**
     * Specifies the behavior for the key.
     *
     * @type number
     * @see {@link policy.key} for supported policy values.
     */
    key?: policy.key;
    /**
     * Read policy for AP (availability) namespaces.
     *
     * @type number
     * @default Aerospike.policy.readModeAP.ONE
     * @see {@link policy.readModeAP} for supported policy values.
     */
    readModeAP?: policy.readModeAP;

    /**
     * Read policy for SC (strong consistency) namespaces.
     *
     * @type number
     * @default Aerospike.policy.readModeSC.SESSION
     * @see {@link policy.readModeSC} for supported policy values.
     */
    readModeSC?: policy.readModeSC;
    /**
     * Determine how record TTL (time to live) is affected on reads. When enabled, the server can
     * efficiently operate as a read-based LRU cache where the least recently used records are expired.
     * The value is expressed as a percentage of the TTL sent on the most recent write such that a read
     * within this interval of the record’s end of life will generate a touch.
     *
     * For example, if the most recent write had a TTL of 10 hours and read_touch_ttl_percent is set to
     * 80, the next read within 8 hours of the record's end of life (equivalent to 2 hours after the most
     * recent write) will result in a touch, resetting the TTL to another 10 hours.
     *      *
     * @type number
     * @default 0
     */
    readTouchTtlPercent?: number;
    /**
     * Specifies the replica to be consulted for the read command.
     *
     * @type number
     * @see {@link policy.replica} for supported policy values.
     */
    replica?: policy.replica;
}
/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface RemovePolicyOptions extends BasePolicyOptions {
    /**
     * Specifies the number of replicas required to be committed successfully
     * when writing before returning command succeeded.
     *
     * @see {@link policy.commitLevel} for supported policy values.
     */
    commitLevel?: policy.commitLevel;
    /**
     * Specifies whether a {@link
     * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
     * should be written in place of a record that gets deleted as a result of
     * this command.
     *
     * @default <code>false</code> (do not tombstone deleted records)
     */
    durableDelete?: boolean;
    /**
     * Specifies the behavior for the generation value.
     *
     * @see {@link policy.gen} for supported policy values.
     */
    gen?: policy.gen;
    /**
     * The generation of the record.
     */
    generation?: number;
    /**
     * Specifies the behavior for the key.
     *
     * @see {@link policy.key} for supported policy values.
     */
    key?: policy.key;
    /**
     * Algorithm used to determine target node.
     * 
     * @default {@link policy.replica.MASTER}
     * @see {@link policy.replica} for supported policy values.
     */
    replica?: policy.replica;
}

/**
 * Role defintion.
 */
export interface RoleOptions {
    /**
     * Role name
     */
    name: string;
    /**
     * Maximum reads per second limit.
     */
    readQuota: number;
    /**
     * Maximum writes per second limit.
     */
    writeQuota: number;
    /**
     * Array of allowable IP address strings.
     */
    whitelist: number[];
    /**
     * Length of privileges array.
     */
    privileges: admin.Privilege[];
}

/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface ScanPolicyOptions extends BasePolicyOptions {
    /**
     * Specifies whether a {@link
     * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
     * should be written in place of a record that gets deleted as a result of
     * this command.
     *
     * @default <code>false</code> (do not tombstone deleted records)
     */
    durableDelete?: boolean;
    /**
     * Approximate number of records to return to client. This number is
     * divided by the number of nodes involved in the scan. The actual number
     * of records returned may be less than maxRecords if node record counts
     * are small and unbalanced across nodes.
     *
     * Requires server >= 4.9.
     *
     * @default 0 (do not limit record count)
     *
     * @since v3.16.0
     */
    maxRecords?: number;
    /**
     * Limit returned records per second (RPS) rate for each server. Do not
     * apply RPS limit if <code>recordsPerSecond</code> is zero.
     *
     * Requires server >= 4.7.
     *
     * @default 0
     *
     * @since v3.14.0
     */
    recordsPerSecond?: number;
    /**
     * Specifies the replica to be consulted for the scan command.
     *
     * @see {@link policy.replica} for supported policy values.
     */
    replica?: policy.replica;
    /**
     * Total command timeout in milliseconds.
     *
     * The <code>totalTimeout</code> is tracked on the client and sent to the
     * server along with the command in the wire protocol. The client will
     * most likely timeout first, but the server also has the capability to
     * timeout the command
     *
     * If <code>totalTimeout</code> is not zero and <code>totalTimeout</code>
     * is reached before the command completes, the command will return
     * error {@link status.ERR_TIMEOUT | ERR_TIMEOUT}.
     * If <code>totalTimeout</code> is zero, there will be no total time limit.
     *
     * @default 0
     * @override
     */
    totalTimeout?: number;

}
/**
 * Interface used to configure shared memory.
 */
export interface SharedMemory {
    /**
     * Whether to enable/disable usage of
     * shared memory.
     */
    enable?: boolean;
    /**
     * Identifier for the shared memory segment
     * associated with the target Aerospike cluster; the same key needs to be
     * used on all client instances connecting to the same cluster.
     */
    key: number;
    /**
     * Sets the max. number of server nodes in the cluster - this value is required to size the shared
     * memory segment. Ensure that you leave a cushion between actual server node
     * cound and <code>maxNodes</code> so that you can add new nodes without
     * rebooting the client.
     */
    maxNodes?: number;
    /**
     * Sets the max. number of namespaces used in the cluster - this value is required to size the shared
     * memory segment. Ensure that you leave a cushion between actual namespace
     * count and <code>maxNamespaces</code> so that you can add new namespaces
     * without rebooking the client.
     */
    maxNamespaces?: number;
    /**
     * Expiration time in seconds for the lock on the shared memory segment; if the cluster
     * status has not been updated after this many seconds another client instance
     * will take over the shared memory cluster tending.
     */
    takeoverThresholdSeconds?: number;
}

/**
 * Aerospike statistics, including Node and event loop statistics.
 */
export interface Stats {
    /**
     * Statistics relating to the event loop.
     */
    commands: EventLoopStats;
    /**
     * Statistics relating to individual Node usage.
     */
    nodes: NodeStats[];
}

/**
 * Configure Transport Layer Security (TLS) parameters for secure
 * connections to the database cluster.
 *
 * @since v2.4
 *
 */
export interface TLSInfo
 {
    /**
     * Enable TLS for socket connections to
     * cluster nodes. By default TLS is enabled only if the client configuration
     * includes a <code>tls</code> section.
     */
    enable?: boolean;
    /**
     * Path to a trusted CA certificate file. By
     * default TLS will use system standard trusted CA certificates.
     */
    cafile?: string;
    /**
     * Path to a directory of trusted certificates.
     * See the OpenSSL SSL_CTX_load_verify_locations manual page for more
     * information about the format of the directory.
     */
    capath?: string;
    /**
     * TLS versions the client offers. Each connection uses the highest version
     * that both the client and the server allow.
     *
     * The names are <code>TLSv1</code>, <code>TLSv1.1</code>,
     * <code>TLSv1.2</code>, <code>TLSv1.3</code>, and <code>all</code> for all of
     * them. Put <code>+</code> before a name to add a version and <code>-</code>
     * to remove one; every name after the first needs one of them. Separate
     * names with spaces or commas, for example <code>"TLSv1.2 +TLSv1.3"</code>
     * or <code>"TLSv1.2,+TLSv1.3"</code>. If you allow <code>TLSv1.3</code>
     * together with an older version, also allow every version between them.
     *
     * By default the client offers TLS 1.2 and TLS 1.3. <code>TLSv1</code> and
     * <code>TLSv1.1</code> are deprecated and will be removed in Database
     * 9.0.0. If you are not sure what to set, leave this unset.
     */
    protocols?: string;
    /**
     * Cipher suites the client offers, as one list separated by colons.
     *
     * TLS 1.2 and older use OpenSSL cipher names, in the format of OpenSSL's
     * cipher list: https://docs.openssl.org/master/man1/openssl-ciphers/. TLS 1.3
     * uses suite names that start with <code>TLS_</code>, such as
     * <code>TLS_AES_256_GCM_SHA384</code>, listed in order of preference and
     * without a <code>!</code>, <code>-</code> or <code>+</code> prefix.
     *
     * If the list has no TLS 1.3 suite, TLS 1.3 uses OpenSSL's default suites.
     * If it has only TLS 1.3 suites, set <code>protocols</code> to
     * <code>TLSv1.3</code>. By default the client uses OpenSSL's default ciphers
     * and suites. If you are not sure what to set, leave this unset.
     */
    cipherSuite?: string;
    /**
     * Path to a certificate blacklist file.
     * The file should contain one line for each blacklisted certificate. Each
     * line starts with the certificate serial number expressed in hex. Each
     * entry may optionally specify the issuer name of the certificate. (Serial
     * numbers are only required to be unique per issuer.) Example records:
     * <code><br>867EC87482B2 /C=US/ST=CA/O=Acme/OU=Engineering/CN=Test Chain CA<br>
     * E2D4B0E570F9EF8E885C065899886461</code>
     */
    certBlacklist?: string;
    /**
     * Path to the client's key for mutual
     * authentication. By default, mutual authentication is disabled.
     */
    keyfile?: string;
    /**
     * Decryption password for the
     * client's key for mutual authentication. By default, the key is assumed
     * not to be encrypted.
     */
    keyfilePassword?: string;
    /**
     * Path to the client's certificate chain
     * file for mutual authentication. By default, mutual authentication is
     * disabled.
     */
    certfile?: string;
    /**
     * Enable CRL checking for the
     * certificate chain leaf certificate. An error occurs if a suitable CRL
     * cannot be found. By default CRL checking is disabled.
     */
    crlCheck?: boolean;
    /**
     * Enable CRL checking for the
     * entire certificate chain. An error occurs if a suitable CRL cannot be
     * found. By default CRL checking is disabled.
     */
    crlCheckAll?: boolean;
    /**
     * Log session information for
     * each connection.
     */
    logSessionInfo?: boolean;
    /**
     * Use TLS connections only for login authentication. All other communication with the server will be done
     * with non-TLS connections. Default: false (Use TLS connections for all
     * communication with the server.)
     */
    forLoginOnly?: boolean;
}

/**
 *  Parameters used to specify which UDF function to execute.
 */
export interface UDF {
    /**
     * The name of the UDF module that was registered with the cluster.
     */
    module: string;
    /**
     * The name of the UDF function within the module.
     */
    funcname: string;
    /**
     * List of arguments to pass to the UDF function.
     */
    args?: AerospikeBinValue[];
}

/**
 * Contains user roles and other user related information
 */
export interface UserOptions {
    /**
     * Number of currently open connections.
     */
    connsInUse: number;
    /**
     * Name of the {@link admin.User}.
     */
    name: string;
    /**
     * Array of read statistics. Array may be null.
     * Current statistics by offset are:
     * <ul>
     * <li>0: read quota in records per second</li>
     * <li>1: single record read command rate (TPS)</li>
     * <li>2: read scan/query record per second rate (RPS)</li>
     * <li>3: number of limitless read scans/queries</li>
     * </ul>
     * Future server releases may add additional statistics.
     */
    readInfo: number[];
    /**
     * Array of write statistics. Array may be null.
     * Current statistics by offset are:
     * <ul>
     * <li>0: write quota in records per second</li>
     * <li>1: single record write command rate (TPS)</li>
     * <li>2: write scan/query record per second rate (RPS)</li>
     * <li>3: number of limitless write scans/queries</li>
     * </ul>
     * Future server releases may add additional statistics.
     */
    writeInfo: number[];
    /**
     * Array of assigned role names.
     */
    roles: string[];
}

/**
 * Option specification for {@link AdminPolicy} class values.
 */
export interface WritePolicyOptions extends BasePolicyOptions {
    /**
     * Specifies the number of replicas required to be committed successfully
     * when writing before returning command succeeded.
     *
     * @see {@link policy.commitLevel} for supported policy values.
     */
    commitLevel?: policy.commitLevel;

    /**
     * Minimum record size beyond which it is compressed and sent to the
     * server.
     */
    compressionThreshold?: number;
    /**
     * Specifies whether a {@link
     * http://www.aerospike.com/docs/guide/durable_deletes.html|tombstone}
     * should be written in place of a record that gets deleted as a result of
     * this command.
     *
     * @default <code>false</code> (do not tombstone deleted records)
     */
    durableDelete?: boolean;
    /**
     * Specifies the behavior for the existence of the record.
     *
     * @see {@link policy.exists} for supported policy values.
     */
    exists?: policy.exists;
    /**
     * Specifies the behavior for the generation value.
     *
     * @see {@link policy.gen} for supported policy values.
     */
    gen?: policy.gen;
    /**
     * Specifies the behavior for the key.
     *
     * @see {@link policy.key} for supported policy values.
     */
    key?: policy.key;
    /**
     * Execute the write command only if the record is not already locked by this transaction.
     * If this field is true and the record is already locked by this transaction, the command will return {@link statusNamespace.MRT_ALREADY_LOCKED|MRT_ALREADY_LOCKED}.
     *
     * This field is useful for safely retrying non-idempotent writes as an alternative to simply aborting the transaction.
     * 
     * Default: false.
     */
    onLockingOnly?: boolean;
    /**
     * Algorithm used to determine target node.
     * 
     * @default {@link policy.replica.MASTER}
     * @see {@link policy.replica} for supported policy values.
     */
    replica?: policy.replica;
}

/* ENUMS */


/**
 * Authentication mode when user/password is defined.
 *
 * Note: The Node.js client's TLS support is currently limited to Linux, and
 * therefore secure, external authentication (e.g. LDAP) is only supported on
 * Linux as well. External authentication can be used on macOS or Windows but
 * it will _not_ be secure!
 *
 * @example <caption>Using external authentication mode, e.g. to use LDAP authentication</caption>
 *
 * const Aerospike = require('aerospike')
 *
 * const config = {
 *   user: process.env.ADMIN_USER,
 *   password: process.env.ADMIN_PASSWORD,
 *   authMode: Aerospike.auth.EXTERNAL
 * }
 *
 *
 * @example <caption>Using PKI authentication mode</caption>
 *
 * const Aerospike = require('aerospike')
 *
 * const config = {
 *   hosts: [
 *       { addr: 'bob-cluster-a', port: process.env.PORT}
 *   ],
 *   tls: {
 *      cafile: process.env.CAFILE,
 *      keyfile: process.env.KEYFILE,
 *      certfile: process.env.CERT,
 *   }
 *   authMode: Aerospike.auth.AUTH_PKI,
 * }
 *
 *
 * Aerospike.connect(config).then(async (client) => {
 *   const info = await client.infoAny().then(Aerospike.info.parse)
 *   console.info(info)
 *   client.close()
 * })
 */
export enum auth {
    /**
     * Use internal authentication only. Hashed password is stored on the server. Do not send clear password. This is the
     * default.
     */
    INTERNAL,
    /**
     * Use external authentication (like LDAP).
     * Specific external authentication is configured on server. If TLS is enabled,
     * send clear password on node login via TLS. Throws exception, if TLS is not
     * enabled.
     */
    EXTERNAL,
    /**
     * Use external authentication (like
     * LDAP). Specific external authentication is configured on server. Send
     * clear password on node login whether or not TLS is enabled. This mode
     * should only be used for testing purposes because it is not secure
     * authentication.
     */
    EXTERNAL_INSECURE,
    /**
     * Use PKI authentication.
     * Authentication and authorization is based on a certificate.  No user name or
     * password needs to be configured.  Requires mTLS and a client certificate.
     */
    AUTH_PKI
}

/**
 * Identifies batch record type with designated enumerated type
 */
export enum batchType {
    /**
     * Indicates that a {@link Record} instance is used in a batch for read commands.
     */
    BATCH_READ,
    /**
     * Indicates that a {@link Record} instance is used in a batch for write commands.
     */
    BATCH_WRITE,
    /**
     * Indicates that a {@link Record} instance is used in a batch for applying record.
     */
    BATCH_APPLY,
    /**
     * Indicates that a {@link Record} instance is used in a batch for removal commands.
     */
    BATCH_REMOVE,
    /**
     * Indicates that a {@link Record} instance is used in a batch for transaction verfication commands.
     */
    BATCH_TXN_VERIFY,
    /**
     * Indicates that a {@link Record} instance is used in a batch for transaction rolling commands.
     */
    BATCH_TXN_ROLL
}

/**
 * Specifies secondary index data types.
 */
export enum indexDataType {
    /*
     * Values contained in the SI are strings.
     */
    STRING = 0,
    /*
     * For use with server versions 8.2.0+. The Aerospike C client maps this to NUMERIC on
     * older servers.
     */
    INTEGER = 1,
    /**
     * Values contained in the SI are GeoJSON values (points or polygons).
     */
    GEO2DSPHERE = 2,
    /*
     * Values contained in the SI are blobs (Buffer in Node.js).
     */
    BLOB = 3,
    /**
     * @deprecated For use with server versions prior to 8.2.0. Use {@link indexDataType.INTEGER}
     * for server 8.2.0+. The C client maps this to INTEGER on server 8.2.0+.
     */
    NUMERIC = 4,
    /*
    * When creating set indices, the specific data type doesn't matter.
    * This definition provides a convenient way of expressing that you
    * don't care about the data type.
     */
    DEFAULT = 0
}

/**
 * Specifies the collection datatype the secondary index should be built on. DEFAULT implies the value is not a collection datatype.z
 */
export enum indexType {
    /**
     * Default Secondary Index type for bins
     * containing scalar values (i.e. integer, string).
     */
    DEFAULT,
    /**
     * Secondary index for bins containing
     * <a href="https://aerospike.com/docs/server/guide/data-types/cdt-list" title="Aerospike List Data Type">&uArr;Lists</a>;
     * The index will be built over the individual entries of the list.
     */
    LIST,
    /**
     * SI for bins containing
     * <a href="https://aerospike.com/docs/server/guide/data-types/cdt-map" title="Aerospike Maps Data Type">&uArr;Maps</a>;
     * The index will be built over the individual keys of the map entries.
     */
    MAPKEYS,
    /**
     * SI for bins containing
     * <a href="https://aerospike.com/docs/server/guide/data-types/cdt-map" title="Aerospike Maps Data Type">&uArr;Maps</a>;
     * The index will be built over the individual values of the map entries.
     */
    MAPVALUES,
    /**
     * Set index inside a namespace.
     */
    SET
}

/**
 * An order key of a Top-K query. See {@link Query#orderBy}.
 */
export interface OrderByKey {
    /**
     * Name of the bin to order by, as it appears in the returned record. At most 15
     * characters; if the query selects bins, it must be one of them.
     */
    bin: string;
    /**
     * Type of the bin's value.
     */
    type: binDataType;
    /**
     * Sort direction.
     */
    direction: order;
    /**
     * Comparison flags; a combination of {@link orderByFlags}. Use
     * {@link orderByFlags.DEFAULT} for none. {@link orderByFlags.CASE_INSENSITIVE}
     * is only valid when <code>type</code> is {@link binDataType.STRING}; any other
     * combination fails with a parameter error when the query runs.
     */
    flags: orderByFlags;
}

/**
 * Order key types for Top-K queries. Aerospike has no schema, so each order key declares
 * the type of its value. A record whose order key holds a value of a different type ranks
 * last.
 */
export enum binDataType {
    /**
     * The order key is an integer.
     */
    INTEGER = 1,
    /**
     * The order key is a double.
     */
    DOUBLE = 2,
    /**
     * The order key is a string. Not supported by this client version: a query with a
     * STRING order key fails with a parameter error when it runs.
     */
    STRING = 3,
    /**
     * The order key is a byte array (Buffer in Node.js).
     */
    BYTES = 4
}

/**
 * Sort directions for Top-K queries.
 */
export enum order {
    /**
     * Ascending: the smallest values rank first.
     */
    ASC = 0,
    /**
     * Descending: the largest values rank first.
     */
    DESC = 1
}

/**
 * Order key flags for Top-K queries.
 */
export enum orderByFlags {
    /**
     * No flags.
     */
    DEFAULT = 0,
    /**
     * Compare strings without regard to case. Only valid with {@link binDataType.STRING}.
     */
    CASE_INSENSITIVE = 1
}

/**
 * Vector element types.
 *
 * @see {@link Vector}
 */
export enum vectorElementType {
    /**
     * Half-precision floats, built from numbers with {@link Vector.ofFloat16} or from raw
     * IEEE 754 bit patterns with {@link Vector.ofFloat16Bits}.
     */
    FLOAT16 = 1,
    /**
     * 32-bit signed integers.
     */
    INT32 = 2,
    /**
     * 32-bit floats.
     */
    FLOAT32 = 3,
    /**
     * 64-bit floats.
     */
    FLOAT64 = 4
}

/**
 * Vector distance metrics.
 *
 * @see {@link exp.vectorDistance}
 */
export enum vectorDistanceMetric {
    /**
     * Squared Euclidean distance; smaller is closer.
     */
    EUCLIDEAN_SQUARED = 0,
    /**
     * Dot product; larger is closer.
     */
    DOT_PRODUCT = 1,
    /**
     * Cosine similarity; larger is closer.
     */
    COSINE_SIMILARITY = 2
}

/**
 * Unit of the latency histograms in a {@link MetricsSnapshot}.
 *
 * @see {@link MetricsSnapshot.latencyUnit}
 */
export enum metricsLatencyUnit {
    /**
     * Milliseconds. This is the default.
     */
    MILLISECONDS = 0,
    /**
     * Microseconds.
     */
    MICROSECONDS = 1
}

/**
 * Enumerations represented the completion status of a Job in Aerospike.
 */
export enum jobStatus {
    /**
     * The job status is undefined. This is likely due to the
     * status not being properly checked.
     */
    UNDEF,
    /**
     * The job is currently running.
     */
    INPROGRESS,
    /**
     * The job is completed successfully.
     */
    COMPLETED
}

/**
 * Specifies language used in UDFs (User defined Functions).
 */
export enum language {
    /**
     * Lua (only supported UDF type at the moment)
     */
    LUA
}

/**
 * Enumeration of log levels
 */
export enum log {
    /**
     * Turn off logging
     */
    OFF = -1,
    /**
     * Log messages at ERROR level
     */
    ERROR,
    /**
     * Log messages at WARN level or below
     */
    WARN,
    /**
     * Log messages at INFO level or below
     */
    INFO,
    /**
     * Log messages at DEBUG level or below
     */
    DEBUG,
    /**
     * Log messages at TRACE level or below
     */
    TRACE
}

/**
 * Permission codes define the type of permission granted for a user's role.
 */
export enum privilegeCode {
    /**
     * User can edit/remove other users.
     */
    USER_ADMIN,
    /**
     * User can perform systems administration functions on a database that do not involve user administration.
     */
    SYS_ADMIN,
    /**
     * User can perform UDF and SINDEX administration actions.
     */
    DATA_ADMIN,
    /**
     * User can perform user defined function (UDF) administration actions.
     */
    UDF_ADMIN,
    /**
     * User can perform secondary index administration actions.
     */
    SINDEX_ADMIN,
    /**
     * User can perform backup administration actions. Global scope only. Requires server version 8.2.1+.
     * See {@link module:aerospike/privilegeCode.BACKUP_ADMIN} for the `--preview backup-restore` requirement.
     */
    BACKUP_ADMIN,
    /**
     * User can perform restore administration actions. Global scope only.
     * See {@link module:aerospike/privilegeCode.BACKUP_ADMIN} for the server version and preview requirements.
     */
    RESTORE_ADMIN,
    /**
     * User can read data.
     */
    READ,
    /**
     * User can read and write data.
     */
    READ_WRITE,
    /**
     * User can read and write data through user defined functions.
     */
    READ_WRITE_UDF,
    /**
     * User can write data.
     */
    WRITE,
    /**
     * User can truncate data only.
     */
    TRUNCATE
}

/**
 * POSIX regex compilation flags.
 *
 */
export enum regex {
    /**
     * Use basic regular expression syntax.
     */
    BASIC,
    /**
     * Use extended regular expression syntax.
     */
    EXTENDED,
    /**
     * Ignore case when matching.
     *  */
    ICASE,
    /**
     * Anchors do not match at newline characters in the string.
     */
    NEWLINE
}

/**
 * Enumeration of special TTL (time-to-live) values.
 *
 * Instead of specifying a TTL in seconds, you can set the TTL
 * to one of these special values when creating or updating a record.
 */
export enum ttl {
    /**
     * Use the default TTL value specified in {@link policy} for a given command type.
     */
    CLIENT_DEFAULT = -3,
    /**
     * Use the default TTL value for the
     * namespace of the record.
     */
    DONT_UPDATE,
    /**
     * Never expire the record.
     */
    NEVER_EXPIRE,
    /**
     * Update the record without changing the
     * record's TTL value. Requires server 3.10.1 or later.
     */
    NAMESPACE_DEFAULT
}

/* NAMESPACES */

export namespace admin {

    /**
     *
     * Aerospike User Privileges. Inclues a permission code, namespace, and set.
     *
     */
    export class Privilege {
        /**
         * Constructs a new Privilege instance.
         */
        constructor(code: privilegeCode, options?: PrivilegeOptions);
        /**
         * Privilege code used to define the permission granted for a user's role.
         */
        code: privilegeCode;
        /**
         * Namespace scope.  Apply permission to this namespace only.
         * namespace is null, the privilege applies to all namespaces.
         */
        namespace: string;
        /**
         * Set scope.  Apply permission to this set only.
         * set is null, the privilege applies to all sets.
         */
        set: string;
    }

    /**
     *
     * Aerospike Database Role.  Includes quota, whitelisting, and privilege configurations.
     *
     */
    export class Role {
        /**
         * Constructs a new User instance.
         */
        constructor(options: RoleOptions);
        /**
         * Name of the Role.
         */
        name: string;
        /**
         * Maximum reads per second limit
         */
        readQuota: number;
        /**
         * Maximum writes per second limit
         */
        writeQuota: number;
        /**
         * Array of allowable IP address strings. IP addresses can contain wildcards (ie. 10.1.2.0/24).
         */
        whitelist: number[];
        /**
         * Array of assigned privileges. For more info on Privileges: see {@link Privilege | here.}
         */
        privileges: Privilege[];
    }

    /**
     * Contains user roles and other user related information
     *
     */
    export class User {
        /**
         * Constructs a new User instance.
         */
        constructor(options: UserOptions);
        /**
         * Number of currently open connections.
         */
        connsInUse: number;
        /**
         * Name of the User.
         */
        name: string;
        /**
         * List of read statistics. List may be null. Current statistics by offset are:
         *
         * 0: read quota in records per second
         * 1: single record read command rate (TPS)
         * 2: read scan/query record per second rate (RPS)
         * 3: number of limitless read scans/queries
         *
         * Future server releases may add additional statistics.
         */
        readInfo: number[];
        /**
         * List of write statistics. List may be null. Current statistics by offset are:
         *
         * 0: write quota in records per second
         * 1: single record write command rate (TPS)
         * 2: write scan/query record per second rate (RPS)
         * 3: number of limitless write scans/queries
         *
         * Future server releases may add additional statistics.
         */
        writeInfo: number[];
        /**
         * Array of assigned role names.
         */
        roles: string[];
    }
}

export type enableListener = () => void;

export type snapshotListener = (cluster: any) => void;

export type nodeCloseListener = (node: any) => void;

export type disableListener = (cluster: any) => void;

/**
 * Contains user roles and other user related information
 */
export interface MetricsListenersOptions {
    /**
     * Called when periodic extended metrics has been enabled for the given cluster.
     */
    enableListener: enableListener;
    /**
     * Called when a metrics snapshot has been requested for the given cluster.
     */
    snapshotListener: snapshotListener;
    /**
     * Called when a node is being dropped from the cluster.
     */
    nodeCloseListener: nodeCloseListener;
    /**
     * Called when periodic extended metrics has been disabled for the given cluster.
     */
    disableListener: disableListener;
}

/**
 * Metrics listener callbacks.
 * 
 * All callbacks must be set.
 */
export class MetricsListeners {
    /**
     * Construct a new Aerospike MetricsListeners instance.
     */
    constructor(options: MetricsListenersOptions);
    /**
     * Called when periodic extended metrics has been enabled for the given cluster.
     */
    enableListener: enableListener;
    /**
     * Called when a metrics snapshot has been requested for the given cluster.
     */
    snapshotListener: snapshotListener;
    /**
     * Called when a node is being dropped from the cluster.
     */
    nodeCloseListener: nodeCloseListener;
    /**
     * Called when periodic extended metrics has been disabled for the given cluster.
     */
    disableListener: disableListener;

}   
/**
 * Bitwise write flags.
 *
 * @see {@link policy.BitwisePolicy}
 */
export namespace bitwise {
    /**
     * Bitwise write flags.
     */
    export enum writeFlags {
        /**
         * Allow create or update. Default.
         */
        DEFAULT,
        /**
         * If the bin already exists, the operation
         * will be denied. If the bin does not exist, a new bin will be created.
         */
        CREATE_ONLY,
        /**
         * If the bin already exists, the bin will be
         * overwritten. If the bin does not exist, the operation will be denied.
         */
        UPDATE_ONLY,
        /**
         * Do not raise error if operation is denied.
         */
        NO_FAIL,
        /**
         *  Allow other valid operations to be committed if
         * this operations is denied due to flag constraints.
         */
        PARTIAL = 8
    }
    /**
     * Bitwise resize flags.
     */
    export enum resizeFlags {
        /**
         * Default.
         */
        DEFAULT,
        /**
         * Add/remove bytes from the beginning instead
         * of the end.
         */
        FROM_FRONT,
        /**
         * Only allow the bitmap size to increase.
         */
        GROW_ONLY,
        /**
         * Only allow the bitmap size to decrease.
         */
        SHRINK_ONLY = 4
    }
    /**
     * Bitwise overflow action.
     *
     * @remarks Action to take when a bitwise {@link
     * bitwise.add | add}/{@link
     * bitwise.subtract | subtract} operation results in
     * overflow/underflow.
     *
     */
    export enum overflow {
        /**
         * Fail operation with error. Default.
         */
        FAIL,
        /**
         * If add/subtract overflows/underflows, set to
         * max/min value. Example: MAXINT + 1 = MAXINT.
         */
        SATURATE = 2,
        /**
         * If add/subtract overflows/underflows, wrap the
         * value. Example: MAXINT + 1 = -1.
         */
        WRAP = 4
    }
    /**
     * bitwise~BitwiseOperation
     *
     * Use the methods in the {@link bitwise | bitwise}
     * module to create bitwise operations for use with the {@link Client#operate}
     * command.
     */
    export class BitwiseOperation extends operations.Operation {
        /**
         * Applies a {@link policy.BitwisePolicy} to the operation.
         *
         * @param policy - Policy to apply to the operation.
         */
        withPolicy(policy: policy.BitwisePolicy): BitwiseOperation;
    }

    /**
     *
     * Bitwise operation variant that can overflow/underflow.
     *
     * @see bitwise.add
     * @see bitwise.subtract
     */
    export class OverflowableBitwiseOp extends BitwiseOperation {
        /**
         * Specifies the action to take when the operation overflows/underflows.
         *
         * @param action - {@link bitwise.overflow | overflow
         * action} to apply to the operation.
         */
        public overflowAction: bitwise.overflow;
        /**
         * Sets the action to take when the operation overflows/underflows.
         *
         * @param action - {@link bitwise.overflow | overflow
         * action} to apply to the operation.
         */
        public onOverflow(action: bitwise.overflow): OverflowableBitwiseOp;
    }

    /**
     * Create byte "resize" operation.
     *
     * @remarks Server resizes bitmap to byte size according to flags.
     * Server does not return a value.
     *
     * @param bin - The name of the bin. The bin must contain a byte value.
     * @param size - Number of bytes to resize the byte value to.
     * @param flags - Optional {@link bitwise.resizeFlags|resize flags}. Default is {@link bitwise.resizeFlags.DEFAULT}.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function resize(bin: string, size: number, flags?: bitwise.resizeFlags): BitwiseOperation;
    /**
     * Create byte "insert" operation.
     *
     * @remarks Server inserts value bytes into bitmap. Server does not return
     * a value.
     *
     * @param bin - The name of the bin. The bin must contain a byte value.
     * @param byteOffset - Offset in bytes.
     * @param value - Bytes to insert.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function insert(bin: string, byteOffset: number, value: Buffer): BitwiseOperation;
    /**
     * Create byte "remove" operation.
     * @remarks Server removes bytes from bitmap. Server does not return a
     * value.
     *
     * @param bin - The name of the bin. The bin must contain a byte value.
     * @param byteOffset - Offset in bytes.
     * @param byteSize - Number of bytes to remove
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function remove(bin: string, byteOffset: number, byteSize: number): BitwiseOperation;
    /**
     * Create bit "set" operation.
     *
     * @remarks Server sets value on bitmap. Server does not return a value.
     *
     * @param bin - The name of the bin. The bin must contain a byte value.
     * @param bitOffset - Offset in bits.
     * @param bitSize - Number of bits to set.
     * @param value - Value to set.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @throws TypeError unless value is an integer or a Buffer.
     */
    export function set(bin: string, bitOffset: number, bitSize: number, value: number | Buffer): BitwiseOperation;
    /**
     * Create bit "or" operation.
     *
     * @remarks Server performs bitwise "or" on value and bitmap. Server does
     * not return a value.
     *
     * @param bin - The name of the bin. The bin must contain a byte value.
     * @param bitOffset - Offset in bits.
     * @param bitSize - Number of bits.
     * @param value - Value.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function or(bin: string, bitOffset: number, bitSize: number, value: Buffer): BitwiseOperation;
    /**
     * Create bit "exclusive or" operation.
     *
     * @remarks Server performs bitwise "xor" on value and bitmap. Server does
     * not return a value.
     *
     * @param bin - The name of the bin. The bin must contain a byte value.
     * @param bitOffset - Offset in bits.
     * @param bitSize - Number of bits.
     * @param value - Value.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function xor(bin: string, bitOffset: number, bitSize: number, value: Buffer): BitwiseOperation;
    /**
     * Create bit "and" operation.
     *
     * @remarks Server performs bitwise "and" on value and bitmap. Server does
     * not return a value.
     *
     * @param bin - The name of the bin. The bin must contain a byte value.
     * @param bitOffset - Offset in bits.
     * @param bitSize - Number of bits.
     * @param value - Value.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function and(bin: string, bitOffset: number, bitSize: number, value: Buffer): BitwiseOperation;
    /**
     * Create bit "not" operation.
     *
     * @remarks Server negates bitmap. Server does not return a value.
     *
     * @param bin - The name of the bin. The bin must contain a byte value.
     * @param bitOffset - Offset in bits.
     * @param bitSize - Number of bits.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function not(bin: string, bitOffset: number, bitSize: number): BitwiseOperation;
    /**
     * Create bit "left shift" operation.
     * @remarks Server shifts left bitmap. Server does not return a value.
     *
     * @param bin - The name of the bin. The bin must contain a byte value.
     * @param bitOffset - Offset in bits.
     * @param bitSize - Number of bits to shift.
     * @param shift - Distance to shift bits.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function lshift(bin: string, bitOffset: number, bitSize: number, shift: number): BitwiseOperation;
    /**
     * Create bit "right shift" operation.
     * @remarks Server shifts right bitmap. Server does not return a value.
     *
     * @param bin - The name of the bin. The bin must contain a byte value.
     * @param bitOffset - Offset in bits.
     * @param bitSize - Number of bits to shift.
     * @param shift - Distance to shift bits.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function rshift(bin: string, bitOffset: number, bitSize: number, shift: number): BitwiseOperation;
    /**
     * Create bit "add" operation.
     * @remarks Server adds value to bitmap. Server does not return a value.
     *
     * @param bin - The name of the bin. The bin must contain a byte value.
     * @param bitOffset - Offset in bits.
     * @param bitSize - Number of bits; must be <= 64.
     * @param value - Value to add.
     * @param sign - Sign indicates if bits should be treated as a signed
     * number.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see {@link bitwise~OverflowableBitwiseOp#onOverflow|OverflowableBitwiseOp#onOverflow}
     * can used to control how the operation executes, when the addition results
     * in an overflow/underflow.
     */
    export function add(bin: string, bitOffset: number, bitSize: number, value: number, sign: boolean): OverflowableBitwiseOp;
    /**
     * Create bit "subtract" operation.
     * @remarks Server subtracts value from bitmap. Server does not return a
     * value.
     *
     * @param bin - The name of the bin. The bin must contain a byte value.
     * @param bitOffset - Offset in bits.
     * @param bitSize - Number of bits; must be <= 64.
     * @param value - Value to subtract.
     * @param sign - Sign indicates if bits should be treated as a signed
     * number.
     * @returns {OverflowableBitwiseOp} Operation that can be passed to the {@link
     * Client#operate} command.
     *
     * @see {@link bitwise~OverflowableBitwiseOp#onOverflow|OverflowableBitwiseOp#onOverflow}
     * can used to control how the operation executes, when the addition results
     * in an overflow/underflow.
     */
    export function subtract(bin: string, bitOffset: number, bitSize: number, value: number, sign: boolean): OverflowableBitwiseOp;
    /**
     * Create bit "get" operation.
     * @remarks Server returns bits from bitmap.
     *
     * @param {string} bin - The name of the bin. The bin must contain a byte value.
     * @param {number} bitOffset - Offset in bits.
     * @param {number} bitSize - Number of bits to return.
     * @returns {BitwiseOperation} Operation that can be passed to the {@link
     * Client#operate} command.
     */
    export function get(bin: string, bitOffset: number, bitSize: number): BitwiseOperation;
    /**
     * Create bit "count" operation.
     * @remarks Server returns the number of set bits in the range.
     *
     * @param bin - The name of the bin. The bin must contain a bytes value.
     * @param bitOffset - Offset in bits.
     * @param bitSize - Number of bits to examine.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function count(bin: string, bitOffset: number, bitSize: number): BitwiseOperation;
    /**
     * Create bit "get integer" operation.
     * @remarks Server returns integer from bitmap.
     *
     * @param {string} bin - The name of the bin. The bin must contain a byte value.
     * @param {number} bitOffset - Offset in bits.
     * @param {number} bitSize - Number of bits to return.
     * @param {boolean} sign - Sign indicates if bits should be treated as a
     * signed.
     * @returns {BitwiseOperation} Operation that can be passed to the {@link
     * Client#operate} command.
     */
    export function getInt(bin: string, bitOffset: number, bitSize: number, sign: boolean): BitwiseOperation;
    /**
     * Create bit "b64 encode" operation for the whole blob.
     * @remarks Server returns the base64 text of the blob as a string. Requires server 8.2.0+.
     */
    export function b64Encode(bin: string): BitwiseOperation;
    /**
     * Create bit "b64 encode" from a byte offset through the end of the blob.
     * @remarks A negative byteOffset counts back from the end. Requires server 8.2.0+.
     */
    export function b64EncodeFrom(bin: string, byteOffset: number): BitwiseOperation;
    /**
     * Create bit "b64 encode" on a byte span.
     * @remarks When invertSize is true, byteSize counts back from the blob end,
     * so 0 means to the end. Requires server 8.2.0+.
     */
    export function b64EncodeRange(bin: string, byteOffset: number, byteSize: number, invertSize?: boolean): BitwiseOperation;
    /**
     * Create bit "left scan" operation.
     * @remarks Server returns integer bit offset of the first specified value
     * bit in bitmap.
     *
     * @param {string} bin - The name of the bin. The bin must contain a byte value.
     * @param {number} bitOffset - Offset in bits.
     * @param {number} bitSize - Number of bits.
     * @param {boolean} value - value to scan for, "0" (false) or "1" (true).
     * @returns {BitwiseOperation} Operation that can be passed to the {@link
     * Client#operate} command.
     */
    export function lscan(bin: string, bitOffset: number, bitSize: number, value: boolean): BitwiseOperation;
    /**
     * Create bit "right scan" operation.
     *
     * @remarks Server returns integer bit offset of the last specified value
     * bit in bitmap.
     *
     * @param bin - The name of the bin. The bin must contain a byte value.
     * @param bitOffset - Offset in bits.
     * @param bitSize - Number of bits.
     * @param value - value to scan for, "0" (false) or "1" (true).
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function rscan(bin: string, bitOffset: number, bitSize: number, value: boolean): BitwiseOperation;
}

/**
 * String bin operations for {@link Client#operate} (server 8.2.0+).
 *
 * @remarks Requires Aerospike Server 8.2.0 or later. See {@link exp.string} for
 * filter/write expressions.
 *
 * **Missing bin:** additive modifies ({@link strings.append}, {@link strings.prepend},
 * {@link strings.concat}, {@link strings.concatList}, {@link strings.insert},
 * {@link strings.overwrite}, {@link strings.padStart}, {@link strings.padEnd},
 * {@link strings.repeat}) create the bin; in-place modifies ({@link strings.snip},
 * {@link strings.replace}, {@link strings.replaceAll}, {@link strings.upper},
 * {@link strings.lower}, {@link strings.caseFold}, {@link strings.normalizeNfc},
 * {@link strings.trimStart}, {@link strings.trimEnd}, {@link strings.trim},
 * {@link strings.regexReplace}, {@link strings.toString}) no-op. Read ops require
 * an applicable bin/value.
 *
 * **Errors:** {@link strings.writeFlags.NO_FAIL} suppresses in-operation failure
 * with the bin unchanged; it does not suppress wrong-type errors. Use
 * {@link OperatePolicy#errorDetailVerbosity} and {@link AerospikeError#subcode}
 * for server 8.2.0+ detail. For raw blob append/prepend use
 * {@link operations.append} / {@link operations.prepend}; for Unicode string bins
 * use {@link strings.append} / {@link strings.prepend}.
 */
export namespace strings {
    /**
     * String operation policy passed to {@link StringOperation.withPolicy}.
     */
    export interface StringPolicy {
        /**
         * {@link writeFlags} bit flags for supported modify operations.
         * @default {@link writeFlags.DEFAULT}
         */
        writeFlags?: number;
    }

    /**
     * String operation policy write bit flags. Use bitwise OR to combine flags.
     */
    export enum writeFlags {
        /**
         * Default. Allow create or update.
         */
        DEFAULT = 0,
        /**
         * Create the bin only when it is missing. Valid on insert, overwrite,
         * concat, append, prepend, padStart, padEnd, and repeat. Returns
         * BIN_EXISTS if the bin already exists. Mutually exclusive with
         * {@link UPDATE_ONLY}. Invalid with a CDT context path.
         */
        CREATE_ONLY = 1,
        /**
         * Update existing values only. Mutually exclusive with {@link CREATE_ONLY}.
         */
        UPDATE_ONLY = 2,
        /**
         * Suppress an operation failure with the bin unchanged. Does not suppress
         * wrong-type or invalid-bin-type errors, and does not suppress parse errors.
         */
        NO_FAIL = 4
    }

    /**
     * Regex flags for {@link regexCompareFlags} and {@link regexReplace}.
     */
    export enum regexFlags {
        NONE = 0,
        CASE_INSENSITIVE = 1,
        MULTILINE = 2,
        DOTALL = 4,
        UNIX_LINES = 8,
        GLOBAL = 16
    }

    /**
     * Numeric type filter for {@link isNumericType}.
     */
    export enum numericType {
        ANY = 0,
        INT = 1,
        /**
         * Floating-point only. Requires a decimal point and a digit after it:
         * `"3.14"` matches; `"5"`, `"5."`, and `"1e5"` do not.
         */
        FLOAT = 2
    }

    /** @deprecated Use {@link numericType} (matches runtime `Aerospike.strings.numericType`). */
    export type StringNumericFilter = numericType;

    export class StringOperation extends operations.Operation {
        withContext(contextOrFunction: cdt.Context | ((ctx: cdt.Context) => void)): StringOperation;
        /**
         * Attach `{ writeFlags }` for supported modify ops, including
         * {@link regexReplace}. Regex flags remain a separate argument on that op.
         */
        withPolicy(policy: StringPolicy): StringOperation;
    }

    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function strlen(bin: string): StringOperation;
    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function substr(bin: string, start: number): StringOperation;
    /**
     * Half-open codepoint range `[start, end)` (exclusive `end`). Read-only.
     * @remarks Requires applicable string bin; errors if missing or wrong type.
     */
    export function substrRange(bin: string, start: number, end: number): StringOperation;
    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function charAt(bin: string, index: number): StringOperation;
    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function find(bin: string, needle: string): StringOperation;
    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function findOccurrence(bin: string, needle: string, occurrence: number): StringOperation;
    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function contains(bin: string, needle: string): StringOperation;
    /**
     * Matching is Unicode canonical (NFC vs NFD), not byte-exact.
     * @remarks Requires applicable string bin; errors if missing or wrong type.
     */
    export function startsWith(bin: string, prefix: string): StringOperation;
    /** Matching is Unicode canonical (NFC vs NFD), not byte-exact. */
    export function endsWith(bin: string, suffix: string): StringOperation;
    /**
     * Parse bin contents as integer.
     * Failed conversion returns {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}
     * (26) with {@link subcodeNamespace.OPNOT_STRING_CONVERSION_FAILED|OPNOT_STRING_CONVERSION_FAILED}
     * (10).
     * @remarks Requires applicable string bin; errors if missing or wrong type.
     */
    export function toInteger(bin: string): StringOperation;
    /**
     * Parse bin contents as double.
     * Failed conversion returns {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}
     * (26) with {@link subcodeNamespace.OPNOT_STRING_CONVERSION_FAILED|OPNOT_STRING_CONVERSION_FAILED}
     * (10).
     * @remarks Requires applicable string bin; errors if missing or wrong type.
     */
    export function toDouble(bin: string): StringOperation;
    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function byteLength(bin: string): StringOperation;
    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function isNumeric(bin: string): StringOperation;
    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function isNumericType(bin: string, numericType: numericType): StringOperation;
    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function isUpper(bin: string): StringOperation;
    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function isLower(bin: string): StringOperation;
    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function toBlob(bin: string): StringOperation;
    /**
     * Splits by Unicode codepoint (one list element per codepoint). Use {@link splitSeparator} for a delimiter.
     * @remarks Requires applicable string bin; errors if missing or wrong type.
     */
    export function split(bin: string): StringOperation;
    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function splitSeparator(bin: string, separator: string): StringOperation;
    /**
     * Base64-decode string bin to blob.
     * Invalid base64 returns {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}
     * (26) with {@link subcodeNamespace.OPNOT_STRING_B64_INVALID|OPNOT_STRING_B64_INVALID} (13).
     * @remarks Requires applicable string bin; errors if missing or wrong type.
     */
    export function b64Decode(bin: string): StringOperation;
    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function regexCompare(bin: string, pattern: string): StringOperation;
    /** @remarks Requires applicable string bin; errors if missing or wrong type. */
    export function regexCompareFlags(bin: string, pattern: string, flags: number): StringOperation;
    /** @remarks If the bin is missing, creates a new bin. */
    export function insert(bin: string, index: number, value: string): StringOperation;
    /** @remarks If the bin is missing, creates a new bin. */
    export function overwrite(bin: string, index: number, value: string): StringOperation;
    /** @remarks If the bin is missing, creates a new bin. */
    export function concat(bin: string, value: string): StringOperation;
    /** @remarks If the bin is missing, creates a new bin. */
    export function concatList(bin: string, values: any[]): StringOperation;
    /**
     * Unicode-aware append (`AS_STRING_OP_APPEND`).
     * @remarks If the bin is missing, creates a new bin.
     */
    export function append(bin: string, value: string): StringOperation;
    /**
     * Unicode-aware prepend (`AS_STRING_OP_PREPEND`).
     * @remarks If the bin is missing, creates a new bin.
     */
    export function prepend(bin: string, value: string): StringOperation;
    /**
     * Removes from `start` through `end`, or through the end of the string when
     * `end` is omitted (packs `[53, start]`).
     * @remarks If the bin is missing, no-op (record unchanged).
     */
    export function snip(bin: string, start: number, end?: number): StringOperation;
    /**
     * Removes from `start` through the end of the string. Packs `[53, start]` only.
     * @remarks If the bin is missing, no-op (record unchanged).
     */
    export function snipStart(bin: string, start: number): StringOperation;
    /** @deprecated Use {@link snip} (same wire). */
    export function snipRange(bin: string, start: number, end: number): StringOperation;
    /** Matching is Unicode canonical (NFC vs NFD), not byte-exact. If the bin is missing, no-op. */
    export function replace(bin: string, needle: string, replacement: string): StringOperation;
    /** Matching is Unicode canonical (NFC vs NFD), not byte-exact. If the bin is missing, no-op. */
    export function replaceAll(bin: string, needle: string, replacement: string): StringOperation;
    /** @remarks If the bin is missing, no-op (record unchanged). */
    export function upper(bin: string): StringOperation;
    /** @remarks If the bin is missing, no-op (record unchanged). */
    export function lower(bin: string): StringOperation;
    /** @remarks If the bin is missing, no-op (record unchanged). */
    export function caseFold(bin: string): StringOperation;
    /** @remarks If the bin is missing, no-op (record unchanged). */
    export function normalizeNfc(bin: string): StringOperation;
    /** @remarks If the bin is missing, no-op (record unchanged). */
    export function trimStart(bin: string): StringOperation;
    /** @remarks If the bin is missing, no-op (record unchanged). */
    export function trimEnd(bin: string): StringOperation;
    /** @remarks If the bin is missing, no-op (record unchanged). */
    export function trim(bin: string): StringOperation;
    /** @remarks If the bin is missing, creates a new bin. */
    export function padStart(bin: string, targetLength: number, padString: string): StringOperation;
    /** @remarks If the bin is missing, creates a new bin. */
    export function padEnd(bin: string, targetLength: number, padString: string): StringOperation;
    /** @remarks If the bin is missing, creates a new bin. */
    export function repeat(bin: string, count: number): StringOperation;
    /**
     * Regex replace; uses {@link regexFlags} and optional {@link writeFlags}.
     * @remarks If the bin is missing, no-op (record unchanged).
     */
    export function regexReplace(bin: string, pattern: string, replacement: string, flags: number): StringOperation;
    /**
     * Coerce bin value to string in place. Accepted source types are integer,
     * float, bool, string, and blob. List, map, GeoJSON, and HLL return
     * {@link statusNamespace.ERR_BIN_INCOMPATIBLE_TYPE|ERR_BIN_INCOMPATIBLE_TYPE}
     * (12). A blob whose bytes are not valid UTF-8 returns
     * {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE} (26)
     * with {@link subcodeNamespace.OPNOT_STRING_UTF8_INVALID|OPNOT_STRING_UTF8_INVALID}
     * (11). This top-level conversion does not apply context.
     * @remarks If the bin is missing, no-op (record unchanged).
     */
    export function toString(bin: string): StringOperation;
}
/**
 *
 * Use the methods in the {@link hll|hll}
 * module to create HLL operations for use with the {@link Client#operate}
 * command.
 */
export namespace hll {

/**
 * HLL write flags.
 *
 * @property {number} DEFAULT - Allow create or update. Default.
 * @property {number} CREATE_ONLY - If the bin already exists, the operation
 * will be denied. If the bin does not exist, a new bin will be created.
 * @property {number} UPDATE_ONLY - If the bin already exists, the bin will be
 * overwritten. If the bin does not exist, the operation will be denied.
 * @property {number} NO_FAIL - Do not raise error if operation is denied.
 * @property {number} ALLOW_FOLD - Allow the resulting set to be the minimum of
 * provided index bits. For {@link
 * hll.getIntersectCount | getIntersectCount} and {@link
 * hll.getSimilarity |getSimilarity }, allow the usage of less
 * precise HLL algorithms when min hash bits of all participating sets do not
 * match.
 *
 * @see {@link HLLPolicy}
 */
    export enum writeFlags {
        /**
         * DEFAULT - Allow create or update. Default.
         */
        DEFAULT,
        /**
         * If the bin already exists, the operation
         * will be denied. If the bin does not exist, a new bin will be created.
         */
        CREATE_ONLY,
        /**
         * If the bin already exists, the bin will be
         * overwritten. If the bin does not exist, the operation will be denied.
         */
        UPDATE_ONLY,
        /**
         * Do not raise error if operation is denied.
         */
        NO_FAIL = 4,
        /**
         * Allow the resulting set to be the minimum of
         * provided index bits. For {@link
         * hll.getIntersectCount | getIntersectCount} and {@link
         * hll.getSimilarity|getSimilarity}, allow the usage of less
         * precise HLL algorithms when min hash bits of all participating sets do not
         * match.
         */
        ALLOW_FOLD = 8
    }

    export class HLLOperation extends operations.Operation {
        public withPolicy(policy: policy.HLLPolicy): HLLOperation;
    }

    /**
     * Creates a new HLL or re-initializes an existing HLL. Re-initialization
     * clears existing contents.
     *
     * The <code>init</code> operation supports the following {@link hll.writeFlags | HLL Policy write flags}:
     * * <code>CREATE_ONLY</code>
     * * <code>UPDATE_ONLY</code>
     * * <code>NO_FAIL</code>
     *
     * @param bin - The name of the bin. The bin must contain an HLL value.
     * @param indexBits - Number of index bits. Must be between 4 and 16 inclusive.
     * @param  minhashBits - Number of minhash bits. If specified, must
     * be between 4 and 51 inclusive.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function init(bin: string, indexBits: number, minhashBits?: number): HLLOperation;
    /**
     * Adds elements to the HLL set. If the bin does not exist, create the HLL with
     * the <code>indexBits</code> and <code>minhashBits</code> parameters.
     *
     * Returns an integer indicating number of entries that caused HLL to update a
     * register.
     *
     * The <code>add</code> operation supports the following {@link hll.writeFlags | HLL Policy write flags}:
     * * <code>CREATE_ONLY</code>
     * * <code>NO_FAIL</code>
     *
     * Not specifying the bit count, implies <code>UPDATE_ONLY</code>.
     *
     * @param bin - The name of the bin. The bin must contain an HLL value.
     * @param list - Entries to be added to the HLL set.
     * @param indexBits - Number of index bits. If specified, must
     * be between 4 and 16 inclusive.
     * @param minhashBits - Number of minhash bits. If specified, must
     * be between 4 and 51 inclusive.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function add(bin: string, list: AerospikeBinValue[], indexBits?: number, minhashBits?: number): HLLOperation;
    /**
     * Sets a union of the specified HLLs with the HLL bin value (if it exists)
     * back into the HLL bin.
     *
     * The <code>setUnion</code> operation supports the following {@link hll.writeFlags | HLL Policy write flags}:
     * * <code>CREATE_ONLY</code>
     * * <code>UPDATE_ONLY</code>
     * * <code>ALLOW_FOLD</code>
     * * <code>NO_FAIL</code>
     *
     * If <code>ALLOW_FOLD</code> is not set, all provided HLLs and the target bin
     * (if it exists) must have matching index bits and minhash bits. If
     * <code>ALLOW_FOLD</code> is set, server will union down to the minimum index
     * bits of all provided HLLs and the target bin (if it exists). Additionally,
     * if minhash bits differs on any HLL, the resulting union will have 0 minhash
     * bits.
     *
     * @param bin - The name of the bin. The bin must contain an HLL value.
     * @param list - List of HLL objects (of type Buffer).
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function setUnion(bin: string, list: AerospikeBinValue[]): HLLOperation;
    /**
     * Updates the cached count (if stale), and returns the estimated number of
     * elements in the HLL bin.
     *
     * @param bin - The name of the bin. The bin must contain an HLL value.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function refreshCount(bin: string): HLLOperation;
    /**
     * Folds the index bit count to the specified value. This can only be applied
     * when the min hash count on the HLL bin is 0.
     *
     * @param bin - The name of the bin. The bin must contain an HLL value.
     * @param indexBits - Number of index bits. Must be between 4 and 16 inclusive.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function fold(bin: string, indexBits: number): HLLOperation;
    /**
     * Returns the estimated number of elements in the HLL bin.
     *
     * @param bin - The name of the bin. The bin must contain an HLL value.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function getCount(bin: string): HLLOperation;
    /**
     * Returns an HLL object, which is the union of all specified HLL objects in
     * the list with the HLL bin.
     *
     * @param bin - The name of the bin. The bin must contain an HLL value.
     * @param list - List of HLL objects (of type Buffer).
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function getUnion(bin: string, list: AerospikeBinValue[]): HLLOperation;
    /**
     * Returns the estimated number of elements that would be contained by the
     * union of these HLL objects.
     *
     * @param bin - The name of the bin. The bin must contain an HLL value.
     * @param list - List of HLL objects (of type Buffer).
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function getUnionCount(bin: string, list: AerospikeBinValue[]): HLLOperation;
    /**
     * Returns the estimated number of elements that would be contained by the
     * intersection of these HLL objects.
     *
     * @param bin - The name of the bin. The bin must contain an HLL value.
     * @param list - List of HLL objects (of type Buffer).
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function getIntersectCount(bin: string, list: AerospikeBinValue[]);
    /**
     * Returns the estimated similarity of these HLL objects. Return type is double.
     *
     * @param bin - The name of the bin. The bin must contain an HLL value.
     * @param list - List of HLL objects (of type Buffer).
     * @returns {Object} Operation that can be passed to the {@link Client#operate} command.
     */
    export function getSimilarity(bin: string, list: AerospikeBinValue[]): HLLOperation;
    /**
     * Returns the index and min hash bit counts used to create the HLL bin as a
     * list of integers.
     *
     * @param bin - The name of the bin. The bin must contain an HLL value.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function describe(bin: string): HLLOperation;
}

/**
 * This module defines operations on the List data type. Create
 * list operations used by the {@link Client#operate} command.
 *
 * For more information, please refer to the
 * <a href="http://www.aerospike.com/docs/guide/cdt-list.html">&uArr;Lists</a>
 * and <a href="http://www.aerospike.com/docs/guide/cdt-list.html">&uArr;List Operations</a>
 * documentation in the Aerospike Feature Guide.
 *
 * #### List Index
 *
 * List operations support negative indexing.  If the index is negative, the
 * resolved index starts backwards from end of list.
 *
 * Index/Range examples:
 *
 *  - Index 0: First item in list.
 *  - Index 4: Fifth item in list.
 *  - Index -1: Last item in list.
 *  - Index -3: Third to last item in list.
 *  - Index 1 Count 2: Second and third items in list.
 *  - Index -3 Count 3: Last three items in list.
 *  - Index -5 Count 4: Range between fifth to last item to second to last item inclusive.
 *
 * If an index is out of bounds, a parameter error will be returned. If a range
 * is partially out of bounds, the valid part of the range will be returned.
 *
 * #### CDT Context - Operating on Nested Lists
 *
 * To operate on nested lists, use the {@link
 * lists~ListOperation#withContext ListOperation#withContext}
 * function to set the context for a list operation.
 *
 * @see {@link Client#operate}
 */
export namespace lists {

    /**
     * List order.
     *
     * @remarks The order determines what kind of indices the Aerospike server
     * maintains for the list.
     *
     */
    export enum order {
        /**
         * List is not ordered.  This is the default.
         */
        UNORDERED,
        /**
         * List is ordered.
         */
        ORDERED
    }
    /**
     * List return type.
     * @remarks The return type determines what data of the selected items the
     * get and remove operations return in the result of the {@link Client#operate}
     * command. It is optional to specify the return type for remove operations;
     * default is <code>NONE</code>. For get operations the return type parameter
     * is required.
     */
    export enum returnType {
        /**
         * Do not return a result.
         */
        NONE,
        /**
         * Return key index order.
         */
        INDEX,
        /**
         * Return reverse key order.
         */
        REVERSE_INDEX,
        /**
         * Return value order.
         */
        RANK,
        /**
         * Return reverse value order.
         */
        REVERSE_RANK,
        /**
         * Return count of items selected.
         */
        COUNT,
        /**
         * Return value for single key read and value list for range read.
         */
        VALUE = 7,
        /**
         * Return true if count > 0.
         */
        EXISTS = 13,
        /**
         * Invert meaning of list command and return values. Let's take {@link removeByIndexRange} for example.
         *
         *
         * With INVERTED enabled, the keys outside of the specified index range will be
         * removed and returned.
         */
        INVERTED = 0x10000,
    }
    /**
     * List sort flags.
     */
    export enum sortFlags {
        /**
         * Default.  Preserve duplicate values when sorting list.
         */
        DEFAULT,
        /**
         * Sort list in descending order. Duplicate values are preserved.
         * The server does not support combining this flag with {@link DROP_DUPLICATES}.
         */
        DESCENDING = 1,
        /**
         * Drop duplicate values when sorting list.
         * The server does not support combining this flag with {@link DESCENDING}.
         */
        DROP_DUPLICATES = 2
    }

    /**
     * List write bit flags.
     */
    export enum writeFlags {
        /**
         * Default.  Allow duplicate values and insertions at any index.
         */
        DEFAULT,
        /**
         * Only add unique values.
         */
        ADD_UNIQUE,
        /**
         * Enforce list boundaries when inserting.  Do not allow values to be inserted
         * at index outside current list boundaries.
         */
        INSERT_BOUNDED,
        /**
         * Do not raise error if a list item fails due to write flag constraints.
         */
        NO_FAIL,
        /**
         * Allow other valid list items to be committed if a list item fails due to
         * write flag constraints.
         */
        PARTIAL
    }

    /**
     * Use the methods in the {@link lists}
     * namespace to create list operations for use with the {@link Client#operate}
     * command.
     */
    export class ListOperation extends operations.Operation {
        /**
         * Set the return type for certain list operations.
         *
         * The return type only affects <code>getBy\*</code> and
         * <code>removeBy\*</code> list operations.
         *
         * @param {number} returnType - The {@link lists.returnType|return type} indicating what data of the
         * selected items to return.
         *
         * @example <caption>Fetch the first three list elements and return the values</caption>
         *
         * const Aerospike = require('aerospike')
         * const lists = Aerospike.lists
         * const key = new Aerospike.Key('test', 'demo', 'listsTest')
         * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
         * var config = {
         *   hosts: '192.168.33.10:3000',
         *   // Timeouts disabled, latency dependent on server location. Configure as needed.
         *   policies: {
         *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
         *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
         *   }
         * }
         * Aerospike.connect(config).then(async client => {
         *   await client.put(key, { list: [32, 5, 85, 16, 22] })
         *   const ops = [
         *     lists.getByValueRange('list', 10, 30)
         *       .andReturn(lists.returnType.VALUE)
         *   ]
         *   const result = await client.operate(key, ops)
         *   console.log('Result:', result.bins.list) // => Result: [ 16, 22 ]
         *   client.close()
         * })
         */
        public andReturn(returnType: lists.returnType): ListOperation;
        /**
         * By setting the context, the list operation will be executed on a
         * nested list, instead of the bin value itself.
         *
         * @since v3.12.0
         *
         * @example <caption>Fetch the 1st element of the 2nd nested list</caption>
         *
         * const Aerospike = require('aerospike')
         * const lists = Aerospike.lists
         * const key = new Aerospike.Key('test', 'demo', 'listsTest')
         * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
         * var config = {
         *   hosts: '192.168.33.10:3000',
         *   // Timeouts disabled, latency dependent on server location. Configure as needed.
         *   policies: {
         *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
         *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
         *   }
         * }
         * Aerospike.connect(config).then(async (client) => {
         *   await client.put(key, { list: [[32, 5, 85], [16, 22]] })
         *   const ops = [
         *     lists.get('list', 0)
         *       .withContext((ctx) => ctx.addListIndex(1))
         *   ]
         *   const result = await client.operate(key, ops)
         *   console.log('Result:', result.bins.list) // => Result: 16
         *   client.close()
         * })
         *
         * @example <caption>Fetch the last element of the nested list stored under the 'nested' map key</caption>
         *
         * const Aerospike = require('aerospike')
         * const lists = Aerospike.lists
         * const Context = Aerospike.cdt.Context
         * const key = new Aerospike.Key('test', 'demo', 'listsTest')
         * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
         * var config = {
         *   hosts: '192.168.33.10:3000',
         *   // Timeouts disabled, latency dependent on server location. Configure as needed.
         *   policies: {
         *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
         *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
         *   }
         * }
         * Aerospike.connect(config).then(async (client) => {
         *   await client.put(key, { map: { nested: [32, 5, 85, 16, 22] } })
         *   const context = new Context().addMapKey('nested')
         *   const ops = [
         *     lists.get('map', -1)
         *       .withContext(context)
         *   ]
         *   const result = await client.operate(key, ops)
         *   console.log('Result:', result.bins.map) // => Result: 22
         *   client.close()
         * })
         */
        public withContext(contextOrFunction: cdt.Context | Function): ListOperation;
        /**
         * Inverts the selection of items for certain list operations.
         *
         * For <code>getBy\*</code> and <code>removeBy\*</code> list
         * operations, calling the <code>invertSelect</code> method on the
         * <code>ListOperation</code> has the effect of inverting the selection of
         * list elements that the operation affects.
         *
         * @throws {AerospikeError} if the operation is not invertible.
         *
         * @example <caption>Remove all tags except for yellow from the record</caption>
         *
         * const Aerospike = require('aerospike')
         * const lists = Aerospike.lists
         * const key = new Aerospike.Key('test', 'demo', 'listsTest')
         * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
         * var config = {
         *   hosts: '192.168.33.10:3000',
         *   // Timeouts disabled, latency dependent on server location. Configure as needed.
         *   policies: {
         *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
         *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
         *   }
         * }
         * Aerospike.connect(config).then(async client => {
         *   await client.put(key, { tags: ['blue', 'yellow', 'pink'] })
         *   const ops = [
         *     lists.removeByValue('tags', 'yellow')
         *       .invertSelection()
         *   ]
         *   await client.operate(key, ops)
         *   const record = await client.get(key)
         *   console.log('Result:', record.bins.tags) // => Result: [ 'yellow' ]
         *   client.close()
         * })
         */
        public invertSelection(): void;
    }

    /**
     * List operation variant that can be inverted
     */
    export class InvertibleListOp extends ListOperation {
        /**
         * Signifies if Operation will be inverted.
         */
        public inverted: boolean;
        /**
         * Sets {@link InvertibleListOp.inverted} to `true`.
         */
        public invertSelection(): InvertibleListOp;
    }

    /**
     * Creates list create operation.
     *
     * @param bin - bin name.
     * @param order - list order.
     * @param pad - If true, the context is allowed to be beyond list boundaries. In that case, nil
     * list entries will be inserted to satisfy the context position.
     * @param persistIndex - If true, persist list index. A list index improves lookup performance,
     * but requires more storage. A list index can be created for a top-level ordered list only. Nested and
     * unordered list indexes are not supported.
     * @param ctx - optional path to nested list. If not defined, the top-level list is used.
     *
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'listKey')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     *
     * Aerospike.connect(config).then(async client => {
     *   let ops = [
     *     lists.create('list', lists.order.ORDERED, false, true)
     *   ]
     *   let result = await client.operate(key, ops)
     *   console.log(result.bins)                    // => { list: null }
     *   let record = await client.get(key)
     *   console.log(record.bins)                    // => { list: [] }
     *
     *   await client.remove(key)
     *   client.close()
     * })
     */
    export function create(bin: string, order?: lists.order, pad?: boolean, persistIndex?: boolean, ctx?: cdt.Context): ListOperation;
    /**
     * Sets the list order to <code>ORDERED</code> or <code>UNORDERED</code>
     *
     * @remarks This operation does not return any result.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param order - The new {@link lists.order|list order}.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @since v3.4.0
     */
    export function setOrder(bin: string, order: lists.order): ListOperation;
    /**
     * Sort the list according to flags.
     * @remarks This operation does not return any result.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param flags - The {@link lists.sortFlags|sort flags} to use.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @since v3.4.0
     */
    export function sort(bin: string, flags: lists.sortFlags): ListOperation;
    /**
     * Appends an element to the end of a list.
     *
     * @remarks This operation returns the element count of the list after the
     * operation.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param value - The value to be appended.
     * @param policy - Optional list policy.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const op = Aerospike.operations
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * var ops = [
     *   lists.append('tags', 'orange'),
     *   op.read('tags')
     * ]
     *
     * Aerospike.client(config).connect((error, client) => {
     *   if (error) throw error
     *   client.put(key, { tags: ['blue', 'yellow', 'pink'] }, (error) => {
     *     if (error) throw error
     *     client.operate(key, ops, (error, result) => {
     *       if (error) throw error
     *       console.log(result.bins.tags) // => [ 'blue', 'yellow', 'pink', 'orange' ]
     *       client.close()
     *     })
     *   })
     * })
     */
    export function append(bin: string, value: AerospikeBinValue, policy?: policy.ListPolicy): ListOperation;
    /**
     * Appends a list of elements to the end of a list.
     * @remarks This operation returns the element count of the list after the
     * operation.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param list - Array of elements to be appended.
     * @param policy - Optional list policy.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const op = Aerospike.operations
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * var ops = [
     *   lists.appendItems('tags', ['orange', 'green']),
     *   op.read('tags')
     * ]
     *
     * Aerospike.client(config).connect((error, client) => {
     *   if (error) throw error
     *   client.put(key, { tags: ['blue', 'yellow', 'pink'] }, (error) => {
     *     if (error) throw error
     *     client.operate(key, ops, (error, result) => {
     *       if (error) throw error
     *       console.log(result.bins.tags) // => [ 'blue', 'yellow', 'pink', 'orange', 'green' ]
     *       client.close()
     *     })
     *   })
     * })
     */
    export function appendItems(bin: string, list: AerospikeBinValue[], policy?: policy.ListPolicy): ListOperation;
    /**
     * Inserts an element at the specified index.
     * @remarks This operation returns the element count of the list after the
     * operation.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param index - List index at which the new element should be inserted.
     * @param value - The value to be appended.
     * @param policy - Optional list policy.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const op = Aerospike.operations
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     *
     * var ops = [
     *   lists.insert('tags', 2, 'orange'),
     *   op.read('tags')
     * ]
     *
     * Aerospike.client(config).connect((error, client) => {
     *   if (error) throw error
     *   client.put(key, { tags: ['blue', 'yellow', 'pink'] }, (error) => {
     *     if (error) throw error
     *     client.operate(key, ops, (error, result) => {
     *       if (error) throw error
     *       console.log(result.bins.tags) // => [ 'blue', 'yellow', 'orange', 'pink' ]
     *       client.close()
     *     })
     *   })
     * })
     */
    export function insert(bin: string, index: number, value: AerospikeBinValue, policy?: policy.ListPolicy): ListOperation;
    /**
     * Inserts a list of elements at the specified index.
     *
     * @remarks This operation returns the element count of the list after the
     * operation.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param index - List index at which the new elements should be inserted.
     * @param list - Array of elements to be inserted.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const op = Aerospike.operations
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * var ops = [
     *   lists.insertItems('tags', 2, ['orange', 'green']),
     *   op.read('tags')
     * ]
     *
     * Aerospike.client(config).connect((error, client) => {
     *   if (error) throw error
     *   client.put(key, { tags: ['blue', 'yellow', 'pink'] }, (error) => {
     *     if (error) throw error
     *     client.operate(key, ops, (error, result) => {
     *       if (error) throw error
     *       console.log(result.bins.tags) // => [ 'blue', 'yellow', 'orange', 'green', 'pink' ]
     *       client.close()
     *     })
     *   })
     * })
     */
    export function insertItems(bin: string, index: number, list: AerospikeBinValue[], policy?: policy.ListPolicy): ListOperation;
    /**
     * Removes and returns the list element at the specified index.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param index - List index of the element to be removed.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const op = Aerospike.operations
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * var ops = [
     *   lists.pop('tags', 1)
     * ]
     *
     * Aerospike.client(config).connect((error, client) => {
     *   if (error) throw error
     *   client.put(key, { tags: ['blue', 'yellow', 'pink'] }, (error) => {
     *     if (error) throw error
     *     client.operate(key, ops, (error, result) => {
     *       if (error) throw error
     *       console.log(result.bins.tags) // => yellow
     *       client.get(key, (error, record) => {
     *         if (error) throw error
     *         console.log(record.bins.tags) // => { [ 'blue', 'pink' ] }
     *         client.close()
     *       })
     *     })
     *   })
     * })
     */
    export function pop(bin: string, index: number): ListOperation;
/**
 * Removes and returns the list elements in the specified range.
 *
 * @param bin - The name of the bin. The bin must contain a List value.
 * @param index - Index of the first element in the range.
 * @param count - Number of elements in the range; if not specified, the range extends to the end of the list.
 * @returns Operation that can be passed to the {@link Client#operate} command.
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 * const lists = Aerospike.lists
 * const key = new Aerospike.Key('test', 'demo', 'mykey1')
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
 *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
 *   }
 * }
 * var ops = [
 *   lists.popRange('tags', 0, 2)
 * ]
 *
 * Aerospike.client(config).connect((error, client) => {
 *   if (error) throw error
 *   client.put(key, { tags: ['blue', 'yellow', 'pink'] }, (error) => {
 *     if (error) throw error
 *     client.operate(key, ops, (error, result) => {
 *       if (error) throw error
 *       console.log(result.bins.tags) // => [ 'blue', 'yellow' ]
 *       client.get(key, (error, record) => {
 *         if (error) throw error
 *         console.log(record.bins.tags) // => { [ 'pink' ] }
 *         client.close()
 *       })
 *     })
 *   })
 * })
 */
    export function popRange(bin: string, index: number, count?: number): ListOperation;
/**
 * Removes the list element at the specified index.
 *
 * @remarks This operation returns the number of elements removed from the
 * list.
 *
 * @param bin - The name of the bin. The bin must contain a List value.
 * @param index - Index of the element to be removed
 * @returns Operation that can be passed to the {@link Client#operate} command.
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 * const lists = Aerospike.lists
 * const key = new Aerospike.Key('test', 'demo', 'mykey1')
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
 *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
 *   }
 * }
 * var ops = [
 *   lists.remove('tags', 1)
 * ]
 *
 * Aerospike.client(config).connect((error, client) => {
 *   if (error) throw error
 *   client.put(key, { tags: ['blue', 'yellow', 'pink'] }, (error) => {
 *     if (error) throw error
 *     client.operate(key, ops, (error) => {
 *       if (error) throw error
 *       client.get(key, (error, record) => {
 *         if (error) throw error
 *         console.log(record.bins.tags) // => { [ 'blue', 'pink' ] }
 *         client.close()
 *       })
 *     })
 *   })
 * })
 */
    export function remove(bin: string, index: number): ListOperation;
/**
 * Removes the list elements in the specified range.
 *
 * @remarks This operation returns the number of elements removed from the
 * list.
 *
 * @param bin - The name of the bin. The bin must contain a List value.
 * @param index - Index of the first element in the range.
 * @param count - Number of elements in the range; if not specified, the range extends to the end of the list.
 * @returns Operation that can be passed to the {@link Client#operate} command.
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 * const lists = Aerospike.lists
 * const key = new Aerospike.Key('test', 'demo', 'mykey1')
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
 *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
 *   }
 * }
 * var ops = [
 *   lists.removeRange('tags', 0, 2)
 * ]
 *
 * Aerospike.client(config).connect((error, client) => {
 *   if (error) throw error
 *   client.put(key, { tags: ['blue', 'yellow', 'pink'] }, (error) => {
 *     if (error) throw error
 *     client.operate(key, ops, (error) => {
 *       if (error) throw error
 *       client.get(key, (error, record) => {
 *         if (error) throw error
 *         console.log(record.bins.tags) // => { [ 'pink' ] }
 *         client.close()
 *       })
 *     })
 *   })
 * })
 */
    export function removeRange(bin: string, index: number, count?: number): ListOperation;
/**
 * Removes a single list element identified by its index from the list.
 * @remarks This operation returns the data specified by <code>returnType</code>.
 *
 * @param bin - The name of the bin. The bin must contain a List value.
 * @param index - Zero-based index of the item to remove.
 * @param returnType - The {@link lists.returnType|return type}
 * indicating what data of the removed item(s) to return (if any).
 * @returns {lists~ListOperation} List operation that can be
 * used with the {@link Client#operate} command.
 *
 * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
 * invert the selection of items affected by this operation.
 * @see Instead of passing <code>returnType</code>, you can also use
 * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
 * select what data to return.
 *
 * @since v3.4.0
 *
 * @example <caption>Remove the 2nd item in the list and return its value</caption>
 *
 * const Aerospike = require('aerospike')
 * const lists = Aerospike.lists
 * const key = new Aerospike.Key('test', 'demo', 'listsTest')
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
 *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
 *   }
 * }
 * Aerospike.connect(config).then(async client => {
 *   await client.put(key, { tags: ['blue', 'yellow', 'pink'] })
 *   const ops = [
 *     lists.removeByIndex('tags', 1)
 *       .andReturn(lists.returnType.VALUE)
 *   ]
 *   const result = await client.operate(key, ops)
 *   console.log('Result:', result.bins.tags) // => Result: yellow
 *   const record = await client.get(key)
 *   console.log('Record:', record.bins.tags) // => Record: [ 'blue', 'pink' ]
 *   client.close()
 * })
 */
    export function removeByIndex(bin: string, index: number, returnType?: lists.returnType): ListOperation;
    /**
     * Removes the list elements identified by the index range from the list.
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param index - Index of the first element in the range.
     * @param [count] - Number of elements in the range; if not specified,
     * the range extends to the end of the list.
     * @param returnType - The {@link lists.returnType|return type}
     * indicating what data of the removed item(s) to return (if any).
     * @returns List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.4.0
     */
    export function removeByIndexRange(bin: string, index: number, count?: number, returnType?: lists.returnType): InvertibleListOp;
    /**
     * Removes one or more items identified by a single value from the list.
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param value - The list value to remove.
     * @param returnType - The {@link lists.returnType|return type}
     * indicating what data of the removed item(s) to return (if any).
     * @returns List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.4.0
     */
    export function removeByValue(bin: string, value: AerospikeBinValue, returnType?: lists.returnType): InvertibleListOp;
    /**
     * Removes one or more items identified by a list of values from the list.
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param values - An array of list values to remove.
     * @param returnType - The {@link lists.returnType|return type}
     * indicating what data of the removed item(s) to return (if any).
     * @returns {lists~ListOperation} List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.4.0
     */
    export function removeByValueList(bin: string, values: AerospikeBinValue[], returnType?: lists.returnType): InvertibleListOp;
    /**
     * Removes one or more items identified by a range of values from the list.
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param begin - Start values in the range (inclusive). If set to
     * <code>null</code>, the range includes all values less than the
     * <code>end</code> value.
     * @param end - End value in the range (exclusive). If set to
     * <code>null</code>, the range includes all values greater than or equal to the
     * <code>begin</code> value.
     * @param returnType - The {@link lists.returnType|return type}
     * indicating what data of the removed item(s) to return (if any).
     * @returns {lists~ListOperation} List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.4.0
     */
    export function removeByValueRange(bin: string, begin: number | null, end: number | null, returnType?: lists.returnType): InvertibleListOp;
    /**
     * Removes list items nearest to value and greater, by relative rank.
     *
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * Examples for ordered list [0, 4, 5, 9, 11, 15]:
     *
     * * (value, rank, count) = [removed items]
     * * (5, 0, 2) = [5, 9]
     * * (5, 1, 1) = [9]
     * * (5, -1, 2) = [4, 5]
     * * (3, 0, 1) = [4]
     * * (3, 3, 7) = [11, 15]
     * * (3, -3, 2) = []
     *
     * Without count:
     *
     * * (value, rank) = [removed items]
     * * (5, 0) = [5, 9, 11, 15]
     * * (5, 1) = [9, 11, 15]
     * * (5, -1) = [4, 5, 9, 11, 15]
     * * (3, 0) = [4, 5, 9, 11, 15]
     * * (3, 3) = [11, 15]
     * * (3, -3) = [0, 4, 5, 9, 11, 15]
     *
     * Requires Aerospike Server v4.3.0 or later.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param value - Find list items nearest to this value and greater.
     * @param rank - Rank of the items to be removed relative to the given value.
     * @param count - Number of items to remove. If undefined, the range
     * includes all items nearest to value and greater, until the end.
     * @param returnType - The {@link lists.returnType|return type}
     * indicating what data of the removed item(s) to return (if any).
     * @returns List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.5.0
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'listKey')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * Aerospike.connect(config).then(async client => {
     *   await client.put(key, { list: [0, 4, 5, 9, 11, 15] })
     *   let result = await client.operate(key, [
     *     lists.removeByValueRelRankRange('list', 3, 3)
     *       .andReturn(lists.returnType.VALUE)])
     *   console.log(result.bins.list) // => [ 11, 15 ]
     *   let record = await client.get(key)
     *   console.log(record.bins.list) // => [ 0, 4, 5, 9 ]
     *   client.close()
     * })
     */
    export function removeByValueRelRankRange(bin: string, value: number, rank: number, count?: number, returnType?: lists.returnType): InvertibleListOp;
    /**
     * Removes a single item identified by its rank value from the list.
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param rank - Rank of the item to remove.
     * @param returnType - The {@link lists.returnType|return type}
     * indicating what data of the removed item(s) to return (if any).
     * @returns {lists~ListOperation} List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.4.0
     */
    export function removeByRank(bin: string, rank: number, returnType?: lists.returnType): ListOperation;
    /**
     * Removes one or more items in the specified rank range from the list.
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param rank - Starting rank.
     * @param count - Number of items to remove; if undefined, the range
     * includes all items starting from <code>rank</code>.
     * @param returnType - The {@link lists.returnType|return type}
     * indicating what data of the removed item(s) to return (if any).
     * @returns List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.4.0
     */
    export function removeByRankRange(bin: string, rank: number, count?: number, returnType?: lists.returnType): InvertibleListOp;
    /**
     * Removes all the elements from the list.
     * @remarks This operation returns no result.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * var ops = [
     *   lists.clear('tags')
     * ]
     *
     * Aerospike.client(config).connect((error, client) => {
     *   if (error) throw error
     *   client.put(key, { tags: ['blue', 'yellow', 'pink'] }, (error) => {
     *     if (error) throw error
     *     client.operate(key, ops, (error) => {
     *       if (error) throw error
     *       client.get(key, (error, record) => {
     *         if (error) throw error
     *         console.log(record.bins.tags) // => { [ ] }
     *         client.close()
     *       })
     *     })
     *   })
     * })
     */
    export function clear(bin: string): ListOperation;
    /**
     * Sets the list element at the specified index to a new value.
     * @remarks This operation returns no result.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param index - Index of the element to be replaced.
     * @param value - The new value to assigned to the list element.
     * @param policy - Optional list policy.
     * @return Operation that can be passed to the {@link Client#operate} command.
     *
     * @console.log
     *
     * const Aerospike = require('aerospike')
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency varies with hardware selection. Configure as needed.
     *   policies: {
     *     read : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout: 0}),
     *     write : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout: 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout: 0})
     *
     *    }
     * }
     * var ops = [
     *   lists.set('tags', 1, 'green')
     * ]
     *
     * Aerospike.client(config).connect((error, client) => {
     *   if (error) throw error
     *   client.put(key, { tags: ['blue', 'yellow', 'pink'] }, (error) => {
     *     if (error) throw error
     *     client.operate(key, ops, (error) => {
     *       if (error) throw error
     *       client.get(key, (error, record) => {
     *         if (error) throw error
     *         console.log(record.bins) // => { tags: [ 'blue', 'green', 'pink' ] }
     *         client.close()
     *       })
     *     })
     *   })
     * })
     */
    export function set(bin: string, index: number, value: AerospikeBinValue, policy?: policy.ListPolicy): ListOperation;
    /**
     * Removes all list elements that are not within the specified range.
     * @remarks This operation returns the number of list elements removed.
     *
     * @param {string} bin - The name of the bin. The bin must contain a List value.
     * @param {number} index - Index of the first element in the range.
     * @param {number} count - Number of elements in the range.
     * @returns {Object} Operation that can be passed to the {@link Client#operate} command.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * var ops = [
     *   lists.trim('tags', 1, 1)
     * ]
     *
     * Aerospike.client(config).connect((error, client) => {
     *   if (error) throw error
     *   client.put(key, { tags: ['blue', 'yellow', 'pink'] }, (error) => {
     *     if (error) throw error
     *     client.operate(key, ops, (error) => {
     *       if (error) throw error
     *       client.get(key, (error, record) => {
     *         if (error) throw error
     *         console.log(record.bins.tags) // => { ['yellow'] }
     *         client.close()
     *       })
     *     })
     *   })
     * })
     */
    export function trim(bin: string, index: number, count: number): ListOperation;
    /**
     * Returns the list element at the specified index.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param index - Index of the element to be returned.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * var ops = [
     *   lists.get('tags', 0)
     * ]
     *
     * Aerospike.client(config).connect((error, client) => {
     *   if (error) throw error
     *   client.put(key, { tags: ['blue', 'yellow', 'pink'] }, (error) => {
     *     if (error) throw error
     *     client.operate(key, ops, (error, result) => {
     *       if (error) throw error
     *       console.log(result.bins) // => { tags: 'blue' }
     *       client.close()
     *
     *     })
     *   })
     * })
     */
    export function get(bin: string, index: number): ListOperation;
    /**
     * Returns the list element in the specified range.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param index - Index of the first element in the range.
     * @param count - Number of elements in the range; if not specified, the range extends to the end of the list.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * var ops = [
     *   lists.getRange('tags', 1)
     * ]
     *
     * Aerospike.client(config).connect((error, client) => {
     *   if (error) throw error
     *   client.put(key, { tags: ['blue', 'yellow', 'pink'] }, (error) => {
     *     if (error) throw error
     *     client.operate(key, ops, (error, result) => {
     *       if (error) throw error
     *       console.log(result.bins.tags) // => { [ 'yellow', 'pink' ] }
     *       client.close()
     *
     *     })
     *   })
     * })
     */
    export function getRange(bin: string, index: number, count?: number): ListOperation;
    /**
     * Retrieves a single list element from the list using a specified index.
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param index - Zero-based index of the item to retrieve.
     * @param returnType - The {@link lists.returnType|return type}
     * indicating what data of the removed item(s) to return (if any).
     * @returns {lists~ListOperation} List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.4.0
     *
     * @example <caption>Retrieve the 2nd item in the list and return its value</caption>
     *
     * const Aerospike = require('aerospike')
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'listsTest')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * Aerospike.connect(config).then(async client => {
     *   await client.put(key, { tags: ['blue', 'yellow', 'pink'] })
     *   const ops = [
     *     lists.getByIndex('tags', 1)
     *       .andReturn(lists.returnType.VALUE)
     *   ]
     *   const result = await client.operate(key, ops)
     *   console.log('Result:', result.bins.tags) // => Result: yellow
     *   client.close()
     * })
     */
    export function getByIndex(bin: string, index: number, returnType?: lists.returnType): ListOperation;
    /**
     * Retrieves the list elements identified by the index range from the list.
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param index - Index of the first element in the range.
     * @param count - Number of elements in the range; if not specified,
     * the range extends to the end of the list.
     * @param returnType - The {@link lists.returnType|return type}
     * indicating what data of the removed item(s) to return (if any).
     * @returns List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.4.0
     */
    export function getByIndexRange(bin: string, index: number, count?: number, returnType?: lists.returnType): InvertibleListOp;
    /**
     * Retrieves one or more items identified by a single value from the list.
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param value - The list value to retrieve.
     * @param returnType - The {@link lists.returnType|return type}
     * indicating what data of the removed item(s) to return (if any).
     * @returns {lists~ListOperation} List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.4.0
     */
    export function getByValue(bin: string, value: AerospikeBinValue, returnType?: lists.returnType): InvertibleListOp;
    /**
     * Retrieves one or more items identified by a list of values from the list.
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param values - An array of list values to retrieve.
     * @param returnType - The {@link lists.returnType|return type}
     * indicating what data of the removed item(s) to return (if any).
     * @returns List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.4.0
     */
    export function getByValueList(bin: string, values: AerospikeBinValue[], returnType?: lists.returnType): InvertibleListOp;
    /**
     * Retrieves one or more items identified by a range of values from the list.
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param begin - Start values in the range (inclusive). If set to
     * <code>null</code>, the range includes all values less than the
     * <code>end</code> value.
     * @param end - End value in the range (exclusive). If set to
     * <code>null</code>, the range includes all values greater than or equal to the
     * <code>begin</code> value.
     * @param returnType - The {@link lists.returnType|return type}
     * indicating what data of the removed item(s) to return (if any).
     * @returns {lists~ListOperation} List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.4.0
     */
    export function getByValueRange(bin: string, begin: number | null, end: number | null, returnType?: lists.returnType): InvertibleListOp;
    /**
     * Retrieves list items nearest to value and greater, by relative rank.
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * Examples for ordered list [0, 4, 5, 9, 11, 15]:
     *
     * * (value, rank, count) = [selected items]
     * * (5, 0, 2) = [5, 9]
     * * (5, 1, 1) = [9]
     * * (5, -1, 2) = [4, 5]
     * * (3, 0, 1) = [4]
     * * (3, 3, 7) = [11, 15]
     * * (3, -3, 2) = []
     *
     * Without count:
     *
     * * (value, rank) = [selected items]
     * * (5, 0) = [5, 9, 11, 15]
     * * (5, 1) = [9, 11, 15]
     * * (5, -1) = [4, 5, 9, 11, 15]
     * * (3, 0) = [4, 5, 9, 11, 15]
     * * (3, 3) = [11, 15]
     * * (3, -3) = [0, 4, 5, 9, 11, 15]
     *
     * Requires Aerospike Server v4.3.0 or later.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param value - Find list items nearest to this value and greater.
     * @param rank - Rank of the items to be retrieved relative to the given value.
     * @param count - Number of items to retrieve. If undefined, the
     * range includes all items nearest to value and greater, until the end.
     * @param returnType - The {@link lists.returnType|return type}
     * indicating what data of the selected item(s) to return.
     * @returns {lists~ListOperation} List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.5.0
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'listKey')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * Aerospike.connect(config).then(async client => {
     *   await client.put(key, { list: [0, 4, 5, 9, 11, 15] })
     *   await client.operate(key, [ lists.setOrder('list', lists.order.ORDERED) ])
     *   let result = await client.operate(key, [
     *     lists.getByValueRelRankRange('list', 5, -1, 2)
     *       .andReturn(lists.returnType.VALUE)])
     *   console.log(result.bins.list) // => [ 4, 5 ]
     *   client.close()
     * })
     */
    export function getByValueRelRankRange(bin: string, value: number, rank: number, count?: number, returnType?: lists.returnType): InvertibleListOp;
    /**
     * Retrieves a single item identified by its rank value from the list.
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param rank - Rank of the item to retrieve.
     * @param returnType - The {@link lists.returnType|return type}
     * indicating what data of the removed item(s) to return (if any).
     * @returns {lists~ListOperation} List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.4.0
     */
    export function getByRank(bin: string, rank: number, returnType?: lists.returnType): ListOperation;
    /**
     * Retrieves one or more items in the specified rank range from the list.
     * @remarks This operation returns the data specified by <code>returnType</code>.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param rank - Starting rank.
     * @param count - Number of items to retrieve. If undefined, the
     * range includes all items starting from <code>rank</code>.
     * @param  returnType - The {@link lists.returnType|return type}
     * indicating what data of the removed item(s) to return (if any).
     * @returns {lists~ListOperation} List operation that can be
     * used with the {@link Client#operate} command.
     *
     * @see Use {@link lists~ListOperation#invertSelection|ListOperation#invertSelection} to
     * invert the selection of items affected by this operation.
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link lists~ListOperation#andReturn|ListOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.4.0
     */
    export function getByRankRange(bin: string, rank: number, count?: number, returnType?: lists.returnType): InvertibleListOp;
    /**
     * Increments the value at the given list index and returns the new value after
     * increment.
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @param index - Index of the list element to increment.
     * @param value - Value to increment the element by.  Default is 1.
     * @param policy - Optional list policy.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @since v2.4
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     *
     * var ops = [
     *   lists.increment('counters', 1, 3)
     * ]
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     *
     * Aerospike.client(config).connect((error, client) => {
     *   if (error) throw error
     *   client.put(key, { counters: [1, 2, 3] }, (error) => {
     *     if (error) throw error
     *     client.operate(key, ops, (error, result) => {
     *       if (error) throw error
     *       console.log(result['bins']['counters']) // => 5
     *       client.get(key, (error, record) => {
     *         if (error) throw error
     *         console.log(record['bins']['counters']) // => { [1, 5, 3] }
     *         client.close()
     *       })
     *     })
     *   })
     * })
     */
    export function increment(bin: string, index: number, value?: number, policy?: policy.ListPolicy): ListOperation;
    /**
     * Returns the element count of the list
     *
     * @param bin - The name of the bin. The bin must contain a List value.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const lists = Aerospike.lists
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * var ops = [
     *   lists.size('tags')
     * ]
     *
     * Aerospike.client(config).connect((error, client) => {
     *   if (error) throw error
     *   client.put(key, { tags: ['blue', 'yellow', 'pink'] }, (error) => {
     *     if (error) throw error
     *     client.operate(key, ops, (error, result) => {
     *       if (error) throw error
     *       console.log(result.bins.tags) // => { 3 }
     *       client.close()
     *     })
     *   })
     * })
     */
    export function size(bin: string): ListOperation;
    /**
     * Concatenate the string items of a list and return a single string.
     * @remarks Inverse of {@link strings.splitSeparator}. Requires server 8.2.0+.
     */
    export function join(bin: string): ListOperation;
    /**
     * Concatenate the string items of a list with a separator and return a single string.
     * @remarks Requires server 8.2.0+.
     */
    export function joinSeparator(bin: string, separator: string): ListOperation;
}

export namespace maps {

    /**
     * Map storage order.
     * 
     * 
     * @remarks
     * 
     * Default map storage order has changed over time. 
     * 
     * Storage order has little effect on the node.js client. However, when using other Aerospike Clients, storage order can change the expected returntype and cause type mismatches.
     * 
     * See the compatibility matrix below to determne the default map type based on the aerospike operations and the Node.js Client version.
     * 
     * ## Default map ordering
     * 
     * |                         | {@link Client#put}                      | {@link maps} operations (ex. {@link maps.put}, {@link maps.putItems}, {@link maps.increment}, etc.) |
     * |-------------------------|------------------------------------------------------------------|----------------------------------------------------------------------------|
     * | Version 5.4.0 and above | {@link order.KEY_ORDERED | KEY_ORDERED} | {@link order.UNORDERED | UNORDERED}                                                                 |
     * | Below version 5.4.0     | {@link order.UNORDERED | UNORDERED}     | {@link order.UNORDERED | UNORDERED}                                                                 |
     *
     */
    export enum order {
        /**
         * Map is not ordered.  This is the default.
         */
        UNORDERED,
        /**
         * Order map by key.
         */
        KEY_ORDERED,
        /**
         * Order map by key, then value.
         */
        KEY_VALUE_ORDERED = 3
    }
    /**
     * Map write mode.
     *
     * @remarks Write mode is used to determine the criteria for a successful operation.
     *
     * Map write mode should only be used for server versions prior to v4.3. For
     * server versions v4.3 or later, the use of {@link maps.writeFlags|writeFlags} is recommended.
     *
     *
     * @deprecated since v3.5.0
     */
    export enum writeMode {
        /**
         * If the key already exists, the item will be
         * overwritten. If the key does not exist, a new item will be created. This is
         * the default write mode.
         */
        UPDATE,
        /**
         * If the key already exists, the item will be
         * overwritten. If the key does not exist, the write will fail.
         */
        UPDATE_ONLY,
        /**
         * If the key already exists, the write will
         * fail. If the key does not exist, a new item will be created.
         */
        CREATE_ONLY
    }

    /**
     * Map write flags.
     *
     * @remarks Write flags are used to determine the criteria for a successful operation.
     *
     * Map write flags require server version v4.3 or later. For earier server
     * versions, set the {@link maps.writeMode|writeMode} instead.
     *
     *
     * @since v3.5.0
     */
    export enum writeFlags {
        /**
         * Allow create or update. Default.
         */
        DEFAULT,
        /**
         * If the key already exists, the item will be
         * denied.  If the key does not exist, a new item will be created.
         */
        CREATE_ONLY,
        /**
         * If the key already exists, the item will be
         * overwritten. If the key does not exist, the item will be denied.
         */
        UPDATE_ONLY,
        /**
         * Do not raise error, if map item is denied due
         * to write flag constraints.
         */
        NO_FAIL,
        /**
         * Allow other valid map items to be committed, if
         * a map item is denied due to write flag constraints.
         */
        PARTIAL
    }

    export enum returnType {
        /**
         * Do not return a result; this is the default.
         */
        NONE,
        /**
         * Return key index order. (0 = first key, 1 =
         * second key, ...)
         */
        INDEX,
        /**
         * Return reverse key order. (0 = last key,
         * -1 = second last key, ...)
         */
        REVERSE_INDEX,
        /**
         * Return value order. (0 = smallest value, 1 =
         * second smallest value, ...)
         */
        RANK,
        /**
         * Return reverse value order. (0 = largest
         * value, -1 = second largest value, ...)
         */
        REVERSE_RANK,
        /**
         * Return count of items selected.
         */
        COUNT,
        /**
         * Return key for single key read and key list for
         * range read.
         */
        KEY,
        /**
         * Return value for single key read and value list
         * for range read.
         */
        VALUE,
        /**
         * Return map items keys and values as an Array.
         * i.e. [key1, value1, key2, value2, ...].
         */
        KEY_VALUE,
        /**
         * Return true if count > 0.
         */
        EXISTS = 13,
        /**
         * Return an unordered map.
         */
        UNORDERED_MAP = 16,
        /**
         * Return an ordered map.
         */
        ORDERED_MAP,
        /**
         * Invert meaning of map command and return values. Let's take {@link removeByKeyRange} for example.
         *
         *
         * With INVERTED enabled, the keys outside of the specified key range will be
         * removed and returned.
         */
        INVERTED = 0x10000,
    }

    export class MapOperation extends operations.Operation {
        andReturn(returnType: maps.returnType): MapOperation;
        public withContext(contextOrFunction: cdt.Context | Function): MapOperation;
    }
    /**
     * Sets map policy attributes.
     *
     * This operation does not return any result.
     *
     * @param bin - The name of the bin. The bin must contain a Map value.
     * @param policy - The map policy.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function setPolicy(bin: string, policy: policy.MapPolicy): MapOperation;
    /**
     * Creates map create operation.
     *
     * @param bin - bin name.
     * @param order - map order.
     * @param persistIndex - if true, persist map index. A map index improves lookup performance, but requires more storage.
     * A map index can be created for a top-level ordered map only. Nested and unordered map indexes are not supported.
     * @param ctx - optional path to nested map. If not defined, the top-level map is used.
     *
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const maps = Aerospike.maps
     * const key = new Aerospike.Key('test', 'demo', 'mapKey')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     *
     * Aerospike.connect(config).then(async client => {
     *   let ops = [
     *     maps.create('map', maps.order.KEY_ORDERED, true)
     *   ]
     *   let result = await client.operate(key, ops)
     *   console.log(result.bins)                    // => { map: null }
     *   let record = await client.get(key)
     *   console.log(record.bins)                    // => { map: {} }
     *
     *   await client.remove(key)
     *   client.close()
     * })
     */
    export function create(bin: string, order?: maps.order, persistIndex?: boolean, ctx? : cdt.Context);
    /**
     * Writes a key/value item to the map.
     *
     * @remarks Depending on the map policy and whether an entry with the same
     * key already exists in the map, a new key will be added to the map or the
     * existing entry with the same key will be updated. If the bin does not yet
     * contain a map value, a new map may be created.
     *
     * This operation returns the new size of the map.
     *
     * @param bin - The name of the bin. If the bin exists, it must
     * contain a Map value; if it does not yet exist, a new Map may be created
     * depending on the map policy's write mode.
     * @param key - Map key to write.
     * @param value - Map value to write.
     * @param policy - The map policy.
     *
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function put(bin: string, key: string, value: AerospikeBinValue, policy?: policy.MapPolicy): MapOperation;
/**
 * Writes each entry of the given map to the map bin on the server.
 *
 * @remarks For each item, depending on the map policy and whether an entry with the same
 * key already exists in the map, a new entry will be added to the map or the
 * existing entry with the same key will be updated. If the bin does not yet
 * contain a map value, a new map may be created.
 *
 * This operation returns the new size of the map.
 *
 * @param bin - The name of the bin. If the bin exists, it must
 * contain a Map value; if it does not yet exist, a new Map may be created
 * depending on the map policy's write mode.
 * @param items - One or more key value pairs to write to the map.
 * @param policy - The map policy.
 * @returns Operation that can be passed to the {@link Client#operate} command.
 */
    export function putItems(bin: string, items: AerospikeBins | Map<string, AerospikeBinValue>, policy?: policy.MapPolicy): MapOperation;
/**
 * Increments the map entry identified by the given key by the value
 * <code>incr</code>. Valid only for numeric values.
 *
 * @remarks If a map entry with the given key does not exist, the map
 * policy's write mode determines whether a new entry will be created same as
 * for the {@link maps.put|put} command. This operation may
 * create a new map if the map bin is currently empty.
 *
 * This operation returns the new value of the map entry.
 *
 * @param bin - The name of the bin. If the bin exists, it must
 * contain a Map value; if it does not yet exist, a new Map may be created
 * depending on the map policy's write mode.
 * @param key - The map key.
 * @param incr - The value to increment the map entry by. Use negative
 * value to decrement map entry.
 * @param policy - The map policy.
 * @returns Operation that can be passed to the {@link Client#operate} command.
 */

    export function increment(bin: string, key: string, incr?: number, policy?: policy.MapPolicy): MapOperation;
/**
 * Decrements the map entry identified by the given key by the value
 * <code>decr</code>. Valid only for numeric values.
 *
 * @remarks If a map entry with the given key does not exist, the map
 * policy's write mode determines whether a new entry will be created same as
 * for the {@link maps.put|put} command. This operation may
 * create a new map if the map bin is currently empty.
 *
 * This operation returns the new value of the map entry.
 *
 * @param bin - The name of the bin. If the bin exists, it must
 * contain a Map value; if it does not yet exist, a new Map may be created
 * depending on the map policy's write mode.
 * @param key - The map key.
 * @param decr - The value to decrement the map entry by.
 * @param policy - The map policy.
 * @returns Operation that can be passed to the {@link Client#operate} command.
 *
 * @deprecated since v4.0.0 - use increment function with negative value instead.
 */
    export function decrement(bin: string, key: string, decr: number, policy?: policy.MapPolicy): MapOperation;
    /**
     * Removes all items in the map.
     *
     * @remarks This operation does not return any result.
     *
     * @param bin - The name of the bin. If the bin exists, it must
     * contain a Map value; if it does not yet exist, a new Map may be created
     * depending on the map policy's write mode.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function clear(bin: string): MapOperation;
    /**
     * Removes a single item identified by key from the map.
     *
     * @remarks This operation returns the removed data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param key - The map key.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the affected item(s) to return (if any).
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function removeByKey(bin: string, key: string, returnType?: maps.returnType): MapOperation;
    /**
     * Removes one or more items identified by key from the map.
     *
     * @remarks This operation returns the removed data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param keys - An array of map keys.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the affected item(s) to return (if any).
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function removeByKeyList(bin: string, keys: string[], returnType?: maps.returnType): MapOperation;
    /**
     * Removes one or more items identified by a range of keys from the
     * map.
     *
     * @remarks This operation returns the removed data specified by
     * <code>returnType</code>.
     *
     * @param {string} bin - The name of the bin, which must contain a Map value.
     * @param {?any} begin - Start key in the range (inclusive). If set to
     * <code>null</code>, the range includes all keys less than the
     * <code>end</code> key.
     * @param {?any} end - End key in the range (exclusive). If set to
     * <code>null</code>, the range includes all keys greater than or equal to the
     * <code>begin</code> key.
     * @param {number} [returnType] - The {@link maps.returnType|return type}
     * indicating what data of the affected item(s) to return (if any).
     * @returns {Object} Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function removeByKeyRange(bin: string, begin: string | null, end: string | null, returnType?: maps.returnType): MapOperation;
    /**
     * Removes map items nearest to key and greater, by index, from the
     * map.
     *
     * @remarks This operation returns the removed data specified by
     * <code>returnType</code>.
     *
     * Examples for map { a: 17, e: 2, f: 15, j: 10 }:
     *
     * * (value, index, count) = [removed items]
     * * ('f', 0, 1) = { f: 15 }
     * * ('f', 1, 2) = { j: 10 }
     * * ('f', -1, 1) = { e: 2 }
     * * ('b', 2, 1) = { j: 10 }
     * * ('b', -2, 2) = { a: 17 }
     *
     * Without count:
     *
     * * (value, index) = [removed items]
     * * ('f', 0) = { f: 15, j: 10 }
     * * ('f', 1) = { j: 10 }
     * * ('f', -1) = { e: 2, f: 15, j: 10 }
     * * ('b', 2) = { j: 10 }
     * * ('b', -2) = { a: 17, e: 2, f: 15, j: 10 }
     *
     * Requires Aerospike Server v4.3.0 or later.
     *
     * @param {string} bin - The name of the bin, which must contain a Map value.
     * @param {any} key - Find map items nearest to this key and greater.
     * @param {number} index - Index of items to be removed relative to the given key.
     * @param {number} [count] - Number of items to remove. If undefined, the range
     * includes all items nearest to key and greater, until the end.
     * @param {number} [returnType] - The {@link maps.returnType|return type}
     * indicating what data of the affected item(s) to return (if any).
     * @returns {Object} Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.5.0
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const maps = Aerospike.maps
     * const key = new Aerospike.Key('test', 'demo', 'mapKey')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     read : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     write : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * Aerospike.connect(config)
     *   .then(async client => {
     *     await client.put(key, { map: { a: 17, e: 2, f: 15, j: 10 } })
     *     let result = await client.operate(key, [
     *       maps.removeByKeyRelIndexRange('map', 'f', -1, 1)
     *         .andReturn(maps.returnType.KEY_VALUE)])
     *     console.info(result.bins.map) // => [ 'e', 2 ]
     *     let record = await client.get(key)
     *     console.info(record.bins.map) // => { a: 17, f: 15, j: 10 }
     *     client.close()
     *   })
     */
    export function removeByKeyRelIndexRange(bin: string, key: string, index: number, count?: number, returnType?: maps.returnType): MapOperation;
    /**
     * Removes one or more items identified by a single value from the
     * map.
     *
     * @remarks This operation returns the removed data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param value - The map value.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the affected item(s) to return (if any).
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function removeByValue(bin: string, value: AerospikeBinValue, returnType?: maps.returnType): MapOperation;
    /**
     * Removes one or more items identified by a list of values from the
     * map.
     *
     * @remarks This operation returns the removed data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param values - An array of map values.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the affected item(s) to return (if any).
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function removeByValueList(bin: string, values: AerospikeBinValue[], returnType?: maps.returnType): MapOperation;
    /**
     * Removes one or more items identified by a range of values from the
     * map.
     *
     * @remarks This operation returns the removed data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param begin - Start values in the range (inclusive). If set to
     * <code>null</code>, the range includes all values less than the
     * <code>end</code> value.
     * @param end - End value in the range (exclusive). If set to
     * <code>null</code>, the range includes all values greater than or equal to the
     * <code>begin</code> value.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the affected item(s) to return (if any).
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function removeByValueRange(bin: string, begin: number | null, end: number | null, returnType?: maps.returnType): MapOperation;
    /**
     * Removes map items nearest to value and greater, by relative rank.
     *
     * This operation returns the removed data specified by
     * <code>returnType</code>.
     *
     * Examples for map { e: 2, j: 10, f: 15, a: 17 }:
     *
     * * (value, rank, count) = [removed items]
     * * (11, 1, 1) = { a: 17 }
     * * (11, -1, 1) = { j: 10 }
     *
     * Without count:
     *
     * * (value, rank) = [removed items]
     * * (11, 1) = { a: 17 }
     * * (11, -1) = { j: 10, f: 15, a: 17 }
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param value - Find map items nearest to this value and greater.
     * @param rank - Rank of items to be removed relative to the given value.
     * @param count - Number of items to remove. If undefined, the range
     * includes all items nearest to value and greater, until the end.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the affected item(s) to return (if any).
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.5.0
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const maps = Aerospike.maps
     * const key = new Aerospike.Key('test', 'demo', 'mapKey')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     read : new Aerospike.ReadPolicy({socketTimeout : 0, totalTimeout : 0}),
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * Aerospike.connect(config)
     *   .then(async client => {
     *     await client.put(key, { map: { e: 2, j: 10, f: 15, a: 17 } })
     *     let result = await client.operate(key, [
     *       maps.removeByValueRelRankRange('map', 11, -1)
     *         .andReturn(maps.returnType.KEY_VALUE)])
     *     console.info(result.bins.map) // => [ 'j', 10, 'f', 15, 'a', 17 ]
     *     let record = await client.get(key)
     *     console.info(record.bins.map) // => { e: 2 }
     *     client.close()
     *   })
     */
    export function removeByValueRelRankRange(bin: string, value: number, rank: number, count?: number, returnType?: maps.returnType): MapOperation;
    /**
     * Removes a single item identified by its index value from the map.
     *
     * @remarks This operation returns the removed data specified by
     * <code>returnType</code>.
     *
     * @param {string} bin - The name of the bin, which must contain a Map value.
     * @param {number} index - Index of the entry to remove.
     * @param {number} [returnType] - The {@link maps.returnType|return type}
     * indicating what data of the affected item(s) to return (if any).
     * @returns {Object} Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function removeByIndex(bin: string, index: number, returnType?: maps.returnType): MapOperation;
    /**
     * Removes one or more items in the specified index range from the
     * map.
     *
     * @remarks This operation returns the removed data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param index - Starting index.
     * @param count - Number of items to delete. If undefined, the range
     * includes all items starting from <code>index</code>.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the affected item(s) to return (if any).
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function removeByIndexRange(bin: string, index: number, count?: number | null, returnType?: maps.returnType): MapOperation;
    /**
     * Removes a single item identified by its rank value from the map.
     *
     * @remarks This operation returns the removed data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param rank - Rank of the item to remove.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the affected item(s) to return (if any).
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function removeByRank(bin: string, rank: number, returnType?: maps.returnType): MapOperation;
    /**
     * Removes one or more items in the specified rank range from the map.
     *
     * @remarks This operation returns the removed data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param rank - Starting rank.
     * @param count - Number of items to delete. If undefined, the range
     * includes all items starting from <code>rank</code>.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the affected item(s) to return (if any).
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function removeByRankRange(bin: string, rank: number, count?: number | null, returnType?: maps.returnType): MapOperation;
    /**
     *  Returns the size of the map.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function size(bin: string): MapOperation;
    /**
     * Retrieves a single item identified by key from the map.
     *
     * @remarks This operation returns the data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param key - The map key.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the selected item(s) to return.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function getByKey(bin: string, key: string, returnType?: maps.returnType): MapOperation;
    /**
     * Retrieves map items identified by keys list.
     *
     * @remarks This operation returns the data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param keys - The map keys.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the selected item(s) to return.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function getByKeyList(bin: string, keys: string[], returnType?: maps.returnType)
    /**
     * Retrieves one or more items identified by a range of keys from the
     * map.
     *
     * @remarks This operation returns the data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param begin - Start key in the range (inclusive). If set to
     * <code>null</code>, the range includes all keys less than the
     * <code>end</code> key.
     * @param end - End key in the range (exclusive). If set to
     * <code>null</code>, the range includes all keys greater than or equal to the
     * <code>begin</code> key.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the selected item(s) to return.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function getByKeyRange(bin: string, begin: string | null, end: string | null, returnType?: maps.returnType): MapOperation;
    /**
     * Retrieves map items nearest to key and greater, by index, from the
     * map.
     *
     * @remarks This operation returns the selected data specified by
     * <code>returnType</code>.
     *
     * Examples for map { a: 17, e: 2, f: 15, j: 10 }:
     *
     * * (value, index, count) = [selected items]
     * * ('f', 0, 1) = { f: 15 }
     * * ('f', 1, 2) = { j: 10 }
     * * ('f', -1, 1) = { e: 2 }
     * * ('b', 2, 1) = { j: 10 }
     * * ('b', -2, 2) = { a: 17 }
     *
     * Without count:
     *
     * * (value, index) = [selected items]
     * * ('f', 0) = { f: 15, j: 10 }
     * * ('f', 1) = { j: 10 }
     * * ('f', -1) = { e: 2, f: 15, j: 10 }
     * * ('b', 2) = { j: 10 }
     * * ('b', -2) = { a: 17, e: 2, f: 15, j: 10 }
     *
     * Requires Aerospike Server v4.3.0 or later.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param key - Find map items nearest to this key and greater.
     * @param index - Index of items to be retrieved relative to the given key.
     * @param count - Number of items to retrieve. If undefined, the
     * range includes all items nearest to key and greater, until the end.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the selected item(s) to return.
     * @returns  Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.5.0
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const maps = Aerospike.maps
     * const key = new Aerospike.Key('test', 'demo', 'mapKey')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *   }
     * }
     * Aerospike.connect(config)
     *   .then(async client => {
     *     await client.put(key, { map: { a: 17, e: 2, f: 15, j: 10 } })
     *     let result = await client.operate(key, [
     *       maps.getByKeyRelIndexRange('map', 'b', 2, 1)
     *         .andReturn(maps.returnType.KEY_VALUE)])
     *     console.info(result.bins.map) // => [ 'j', 10 ]
     *     client.close()
     *   })
     */
    export function getByKeyRelIndexRange(bin: string, key: string, index: number, count?: number, returnType?: maps.returnType): MapOperation;
    /**
     * Retrieves one or more items identified by a single value from the
     * map.
     *
     * @remarks This operation returns the data specified by
     * <code>returnType</code>.
     *
     * @param {string} bin - The name of the bin, which must contain a Map value.
     * @param {any} value - The map value.
     * @param {number} [returnType] - The {@link maps.returnType|return type}
     * indicating what data of the selected item(s) to return.
     * @returns {Object} Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function getByValue(bin: string, value: AerospikeBinValue, returnType?: maps.returnType): MapOperation;
    /**
     * Retrieves map items identified by values from the
     * map.
     *
     * @remarks This operation returns the data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param values - The map values.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the selected item(s) to return.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function getByValueList(bin: string, values: AerospikeBinValue[], returnType?: maps.returnType)
    /**
     * Retrieves one or more items identified by a range of values from
     * the map.
     *
     * @remarks This operation returns the data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param begin - Start values in the range (inclusive). If set to
     * <code>null</code>, the range includes all values less than the
     * <code>end</code> value.
     * @param end - End value in the range (exclusive). If set to
     * <code>null</code>, the range includes all values greater than or equal to the
     * <code>begin</code> value.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the selected item(s) to return.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function getByValueRange(bin: string, begin: number | null, end: number | null, returnType?: maps.returnType): MapOperation;
    /**
     * Retrieves map items nearest to value and greater, by relative rank.
     *
     * @remarks This operation returns the selected data specified by
     * <code>returnType</code>.
     *
     * Examples for map { e: 2, j: 10, f: 15, a: 17 }:
     *
     * * (value, rank, count) = [selected items]
     * * (11, 1, 1) = { a: 17 }
     * * (11, -1, 1) = { j: 10 }
     *
     * Without count:
     *
     * * (value, rank) = [selected items]
     * * (11, 1) = { a: 17 }
     * * (11, -1) = { j: 10, f: 15, a: 17 }
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param value - Find map items nearest to this value and greater.
     * @param rank - Rank of items to be retrieved relative to the given value.
     * @param count - Number of items to retrieve. If undefined, the
     * range includes all items nearest to value and greater, until the end.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the selected item(s) to return.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     *
     * @since v3.5.0
     *
     * @example
     *
     * const Aerospike = require('aerospike')
     * const maps = Aerospike.maps
     * const key = new Aerospike.Key('test', 'demo', 'mapKey')
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0})
     *
     *   }
     * }
     * Aerospike.connect(config)
     *   .then(async client => {
     *     await client.put(key, { map: { e: 2, j: 10, f: 15, a: 17 } })
     *     let result = await client.operate(key, [
     *       maps.getByValueRelRankRange('map', 11, 1, 1)
     *         .andReturn(maps.returnType.KEY_VALUE)])
     *     console.info(result.bins.map) // => [ 'a', 17 ]
     *     client.close()
     *   })
     */
    export function getByValueRelRankRange(bin: string, value: number, rank: number, count?: number, returnType?: maps.returnType): MapOperation;
    /**
     * Retrieves a single item identified by it's index value from the
     * map.
     *
     * @remarks This operation returns the data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param index - Index of the entry to remove.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the selected item(s) to return.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function getByIndex(bin: string, index: number, returnType?: maps.returnType): MapOperation;
    /**
     * Retrieves one or more items in the specified index range from the
     * map.
     *
     * @remarks This operation returns the data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param index - Starting index.
     * @param count - Number of items to delete. If undefined, the range
     * includes all items starting from <code>index</code>.
     * @param {number} [returnType] - The {@link maps.returnType|return type}
     * indicating what data of the selected item(s) to return.
     * @returns {Object} Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function getByIndexRange(bin: string, index: number, count?: number | null, returnType?: maps.returnType): MapOperation;
    /**
     *  Retrieves a single item identified by it's rank value from the map.
     *
     * @remarks This operation returns the data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param rank - Rank of the entry to remove.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the selected item(s) to return.
     * @returns {Object} Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function getByRank(bin: string, rank: number, returnType?: maps.returnType): MapOperation;
    /**
     * Retrieves one or more items in the specified rank range from the
     * map.
     *
     * @remarks This operation returns the data specified by
     * <code>returnType</code>.
     *
     * @param bin - The name of the bin, which must contain a Map value.
     * @param rank - Starting rank.
     * @param count - Number of items to delete; if not specified, the
     * range includes all items starting from <code>rank</code>.
     * @param returnType - The {@link maps.returnType|return type}
     * indicating what data of the selected item(s) to return.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see Instead of passing <code>returnType</code>, you can also use
     * {@link maps~MapOperation#andReturn|MapOperation#andReturn} to
     * select what data to return.
     */
    export function getByRankRange(bin: string, rank: number, count?: number | null, returnType?: maps.returnType): MapOperation;

}

export namespace exp {
    /**
     *
     * The {@link exp/bit|aerospike/exp/bit} module defines functions
     * for expressions on the Blob datatype.
     */
    export namespace bit {
        /**
         * Create an expression that performs bit resize operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param flags - bit resize flags value.
         * @param byteSize - Number of bytes the resulting blob should occupy.
         * @param policy - bit policy value.
         *
         * @return blob - bin byteSize bytes.
         */
        export const reSize: (bin: AerospikeExp, flags: bitwise.resizeFlags, byteSize: AerospikeExp, policy?: policy.BitwisePolicy) => AerospikeExp;
        /**
         * Create an expression that performs bit insert operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param value - Blob expression containing the bytes to insert.
         * @param byteOffset - Byte index of where to insert the value.
         * @param policy - bit policy value.
         *
         * @return blob - bin resulting blob containing the inserted bytes.
         */
        export const insert: (bin: AerospikeExp, value: AerospikeExp, byteOffset: AerospikeExp, policy?: policy.BitwisePolicy) => AerospikeExp;
        /**
         * Create an expression that performs bit remove operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param byteSize - Number of bytes to remove.
         * @param byteOffset - Byte index of where to remove from.
         * @param policy - bit policy value.
         *
         * @return blob bin resulting blob with the bytes removed.
         */
        export const remove: (bin: AerospikeExp, byteSize: AerospikeExp, byteOffset: AerospikeExp, policy?: policy.BitwisePolicy) => AerospikeExp;
        /**
         * Create an expression that performs bit set operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param value - Blob expression containing bytes to write.
         * @param bitSize - Number of bytes to overwrite.
         * @param bitOffset - Bit index of where to start writing.
         * @param policy - bit policy value.
         *
         * @return blob bin resulting blob with the bytes overwritten.
         */
        export const set: (bin: AerospikeExp, value: AerospikeExp, bitSize: AerospikeExp, bitOffset: AerospikeExp, policy?: policy.BitwisePolicy) => AerospikeExp;
        /**
         * Create an expression that performs bit or operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param value - Blob expression containing bytes to write.
         * @param bitSize - Number of bytes to be operated on.
         * @param bitOffset - Bit index of where to start operation.
         * @param policy - bit policy value.
         *
         * @return blob bin resulting blob with the bytes operated on.
         */
        export const or: (bin: AerospikeExp, value: AerospikeExp, bitSize: AerospikeExp, bitOffset: AerospikeExp, policy?: policy.BitwisePolicy) => AerospikeExp;
        /**
         * Create an expression that performs bit xor operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param value - Blob expression containing bytes to write.
         * @param bitSize - Number of bits to be operated on.
         * @param bitOffset - Bit index of where to start operation.
         * @param policy - bit policy value.
         *
         * @return blob bin resulting blob with the bytes operated on.
         */
        export const xor: (bin: AerospikeExp, value: AerospikeExp, bitSize: AerospikeExp, bitOffset: AerospikeExp, policy?: policy.BitwisePolicy) => AerospikeExp;
        /**
         * Create an expression that performs bit and operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param value - Blob expression containing bytes to write.
         * @param bitSize - Number of bits to be operated on.
         * @param bitOffset - Bit index of where to start operation.
         * @param policy - bit policy value.
         *
         * @return blob bin resulting blob with the bytes operated on.
         */
        export const and: (bin: AerospikeExp, value: AerospikeExp, bitSize: AerospikeExp, bitOffset: AerospikeExp, policy?: policy.BitwisePolicy) => AerospikeExp;
        /**
         * Create an expression that performs bit not operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param bitSize - Number of bits to be operated on.
         * @param bitOffset - Bit index of where to start operation.
         * @param policy - bit policy value.
         *
         * @return blob bin resulting blob with the bytes operated on.
         */
        export const not: (bin: AerospikeExp, bitSize: AerospikeExp, bitOffset: AerospikeExp, policy?: policy.BitwisePolicy) => AerospikeExp;
        /**
         * Create an expression that performs an bit lshift operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param shift - Number of bits to shift by.
         * @param bitSize - Number of bits to be operated on.
         * @param bitOffset - Bit index of where to start operation.
         * @param policy - bit policy value.
         *
         * @return blob bin resulting blob with the bytes operated on.
         */
        export const lShift: (bin: AerospikeExp, shift: AerospikeExp, bitSize: AerospikeExp, bitOffset: AerospikeExp, policy?: policy.BitwisePolicy) => AerospikeExp;
        /**
         * Create an expression that performs bit rshift operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param shift - Number of bits to shift by.
         * @param bitSize - Number of bits to be operated on.
         * @param bitOffset - Bit index of where to start operation.
         * @param policy - bit policy value.
         *
         * @return blob bin resulting blob with the bytes operated on.
         */
        export const rShift: (bin: AerospikeExp, shift: AerospikeExp, bitSize: AerospikeExp, bitOffset: AerospikeExp, policy?: policy.BitwisePolicy) => AerospikeExp;
        /**
         * Create an expression that performs bit add operation.
         * Note: integers are stored big-endian.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param action - bit overflow action value.
         * @param value - Integer expression for value to add.
         * @param bitSize - Number of bits to be operated on.
         * @param bitOffset - Bit index of where to start operation.
         * @param policy - bit policy value.
         *
         * @return blob bin resulting blob with the bytes operated on.
         */
        export const add: (bin: AerospikeExp, action: bitwise.overflow, value: AerospikeExp, bitSize: AerospikeExp, bitOffset: AerospikeExp, policy?: policy.BitwisePolicy) => AerospikeExp;
        /**
         * Create an expression that performs bit add operation.
         * Note: integers are stored big-endian.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param action - bit overflow action value.
         * @param value - Integer expression for value to subtract.
         * @param bitSize - Number of bits to be operated on.
         * @param bitOffset - Bit index of where to start operation.
         * @param policy - bit policy value.
         *
         * @return blob bin resulting blob with the bytes operated on.
         */
        export const subtract: (bin: AerospikeExp, action: bitwise.overflow, value: AerospikeExp, bitSize: AerospikeExp, bitOffset: AerospikeExp, policy?: policy.BitwisePolicy) => AerospikeExp;
        /**
         * Create an expression that performs bit add operation.
         * Note: integers are stored big-endian.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param value - Integer expression for value to set.
         * @param bitSize - Number of bits to be operated on.
         * @param bitOffset - Bit index of where to start operation.
         * @param policy - bit policy value.
         *
         * @return blob bin resulting blob with the bytes operated on.
         */
        export const setInt: (bin: AerospikeExp, value: AerospikeExp, bitSize: AerospikeExp, bitOffset: AerospikeExp, policy?: policy.BitwisePolicy) => AerospikeExp;
        /**
         * Create an expression that performs bit get operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param bitSize - Number of bits to read from the blob bin.
         * @param bitOffset - The bit index of where to start reading from.
         *
         * @return blob bin bit_size bits rounded up to the nearest byte size.
         */
        export const get: (bin: AerospikeExp, bitSize: AerospikeExp, bitOffset: AerospikeExp) => AerospikeExp;
        /**
         * Create an expression that performs bit count operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param bitSize - Number of bits to read from the blob bin.
         * @param bitOffset - The bit index of where to start reading from.
         *
         * @return integer value number of bits set to 1 in the bit_size region.
         */
        export const count: (bin: AerospikeExp, bitSize: AerospikeExp, bitOffset: AerospikeExp) => AerospikeExp;
        /**
         * Create an expression that performs bit lscan operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param value - Boolean expression, true searches for 1, false for 0.
         * @param bitSize - Number of bits to read from the blob bin.
         * @param bitOffset - The bit index of where to start reading from.
         *
         * @return integer value Index of the left most bit starting from __offset set to value.
         */
        export const lScan: (bin: AerospikeExp, value: AerospikeExp, bitSize: AerospikeExp, bitOffset: AerospikeExp) => AerospikeExp;
        /**
         * Create an expression that performs bit rscan operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param value - Boolean expression, true searches for 1, false for 0.
         * @param bitSize - Number of bits to read from the blob bin.
         * @param bitOffset - The bit index of where to start reading from.
         * @return integer value Index of the right most bit starting from __offset set to value.
         */
        export const rScan: (bin: AerospikeExp, value: AerospikeExp, bitSize: AerospikeExp, bitOffset: AerospikeExp) => AerospikeExp;
        /**
         * Create an expression that performs bit get_int operation.
         *
         * @param bin - A blob bin expression to apply this function to.
         * @param sign - Boolean value, true for signed, false for unsigned.
         * @param bitSize - Number of bits to read from the blob bin.
         * @param bitOffset - The bit index of where to start reading from.
         * @return integer value Index of the left most bit starting from offset set to value.
         */
        export const getInt: (bin: AerospikeExp, sign: boolean, bitSize: AerospikeExp, bitOffset: AerospikeExp) => AerospikeExp;
        export const b64Encode: (bin: AerospikeExp) => AerospikeExp;
        export const b64EncodeFrom: (bin: AerospikeExp, byteOffset: AerospikeExp) => AerospikeExp;
        export const b64EncodeRange: (bin: AerospikeExp, byteOffset: AerospikeExp, byteSize: AerospikeExp, invertSize?: boolean) => AerospikeExp;
    }
    /**
     * aerospike/exp/hll
     *
     * The {@link exp/hll|aerospike/exp/hll} module defines functions
     * for expressions on the HyperLogLog datatype.
     */
    export namespace hll {
        /**
         * Create expression that creates a new HLL or resets an existing HLL with minhash bits.
         *
         * @param bin - A bin expression to apply this function to.
         * @param mhBitCount - Number of min hash bits. Must be between 4 and 51 inclusive.
         * @param indexBitCount - Number of index bits. Must be between 4 and 16 inclusive.
         * @param policy - hll policy value.
         *
         * @return Returns the resulting hll bin.
         */
        export const initMH: (bin: AerospikeExp, mhBitCount: number, indexBitCount: number, policy?: policy.HLLPolicy) => AerospikeExp;
        /**
         * Create expression that creates a new HLL or resets an existing HLL.
         *
         * @param bin - A bin expression to apply this function to.
         * @param indexBitCount - Number of index bits. Must be between 4 and 16 inclusive.
         * @param policy - hll policy value.
         * @return Returns the resulting hll bin.
         */
        export const init: (bin: AerospikeExp, indexBitCount: number, policy?: policy.HLLPolicy) => AerospikeExp;
        /**
         * Create an expression that performs operations hll addMh.
         *
         * @param bin - A bin expression to apply this function to.
         * @param mhBitCount - Number of min hash bits. Must be between 4 and 51 inclusive.
         * @param indexBitCount - Number of index bits. Must be between 4 and 16 inclusive.
         * @param list - A list expression of elements to add to the HLL.
         * @param policy - hll policy value.
         * @return Returns the resulting hll bin after adding elements from list.
         */
        export const addMH: (bin: AerospikeExp, mhBitCount: number, indexBitCount: number, list: AerospikeExp, policy?: policy.HLLPolicy) => AerospikeExp;
        /**
         * Create an expression that performs operations hll add.
         *
         * @param bin - A bin expression to apply this function to.
         * @param indexBitCount - Number of index bits. Must be between 4 and 16 inclusive.
         * @param list - A list expression of elements to add to the HLL.
         * @param policy - hll policy value.
         * @return Returns the resulting hll bin after adding elements from list.
         */
        export const add: (bin: AerospikeExp, indexBitCount: number, list: AerospikeExp, policy?: policy.HLLPolicy) => AerospikeExp;
        /**
         * Create an expression that performs operations hll update.
         *
         * @param bin - A bin expression to apply this function to.
         * @param list A list expression of elements to add to the HLL.
         * @param policy - hll policy value.
         * @return Returns the resulting hll bin after adding elements from list.
         */
        export const update: (bin: AerospikeExp, list: AerospikeExp, policy?: policy.HLLPolicy) => AerospikeExp;
        /**
         * Create an expression that performs operations hll get count.
         *
         * @param bin - A bin expression to apply this function to.
         * @return The estimated number of unique elements in an HLL.
         */
        export const getCount: (bin: AerospikeExp) => AerospikeExp;
        /**
         * Create an expression that performs operations hll get union.
         *
         * @param bin - A bin expression to apply this function to.
         * @param list - A list expression of HLLs to union with.
         * @return HLL bin representing the set union.
         */
        export const getUnion: (bin: AerospikeExp, list: AerospikeExp) => AerospikeExp;
        /**
         * Create an expression that performs operations hll get union count.
         *
         * @param bin - A bin expression to apply this function to.
         * @param list - A list expression of HLLs to union with.
         * @return Estimated number of elements in the set union.
         */
        export const getUnionCount: (bin: AerospikeExp, list: AerospikeExp) => AerospikeExp;
        /**
         * Create an expression that performs operations hll get inersect count.
         *
         * @param bin - A bin expression to apply this function to.
         * @param list - A list expression of HLLs to intersect with.
         * @return Estimated number of elements in the set intersection.
         */
        export const getIntersectCount: (bin: AerospikeExp, list: AerospikeExp) => AerospikeExp;
        /**
         * Create an expression that performs operations hll get similarity.
         *
         * @param bin - A bin expression to apply this function to.
         * @param list - A list expression of HLLs to calculate similarity with.
         * @return Estimated similarity between 0.0 and 1.0.
         */
        export const getSimilarity: (bin: AerospikeExp, list: AerospikeExp) => AerospikeExp;
        /**
         * Create an expression that performs operations hll describe.
         *
         * @param bin - A bin expression to apply this function to.
         * @return A list containing the index_bit_count and minhash bit count.
         */
        export const describe: (bin: AerospikeExp) => AerospikeExp;
        /**
         * Create an expression that checks if the HLL bin contains all keys in
         *  list..
         *
         * @param bin - A bin expression to apply this function to.
         * @param list - A list expression of keys to check if the HLL may contain them.
         * @return 1 bin contains all of list, 0 otherwise.
         */
        export const mayContain: (bin: AerospikeExp, list: AerospikeExp) => AerospikeExp;
    }

    /**
     * String read/modify expressions (server 8.2.0+). See {@link strings} for operate() string ops.
     */
    export namespace string {
        export const strlen: (bin: AerospikeExp) => AerospikeExp;
        /** From `start` to end of string, or half-open `[start, end)` when `bin` is the third argument. */
        export const substr: ((start: number | AerospikeExp, bin: AerospikeExp) => AerospikeExp) & ((start: number | AerospikeExp, end: number | AerospikeExp, bin: AerospikeExp) => AerospikeExp);
        /** @deprecated Use {@link substr} with `(start, end, bin)`. */
        export const substrRange: (start: number | AerospikeExp, end: number | AerospikeExp, bin: AerospikeExp) => AerospikeExp;
        export const charAt: (index: number | AerospikeExp, bin: AerospikeExp) => AerospikeExp;
        export const find: (needle: string, bin: AerospikeExp) => AerospikeExp;
        export const findOccurrence: (needle: string, occurrence: number | AerospikeExp, bin: AerospikeExp) => AerospikeExp;
        export const contains: (needle: string, bin: AerospikeExp) => AerospikeExp;
        export const startsWith: (prefix: string, bin: AerospikeExp) => AerospikeExp;
        export const endsWith: (suffix: string, bin: AerospikeExp) => AerospikeExp;
        /**
         * Parse a string expression as an integer. Failed conversion yields
         * {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE} (26)
         * with {@link subcodeNamespace.OPNOT_STRING_CONVERSION_FAILED|OPNOT_STRING_CONVERSION_FAILED}
         * (10).
         */
        export const toInteger: (bin: AerospikeExp) => AerospikeExp;
        /**
         * Parse a string expression as a double. Failed conversion yields
         * {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE} (26)
         * with {@link subcodeNamespace.OPNOT_STRING_CONVERSION_FAILED|OPNOT_STRING_CONVERSION_FAILED}
         * (10).
         */
        export const toDouble: (bin: AerospikeExp) => AerospikeExp;
        export const byteLength: (bin: AerospikeExp) => AerospikeExp;
        export const isNumeric: (bin: AerospikeExp) => AerospikeExp;
        export const isNumericType: (numericType: number, bin: AerospikeExp) => AerospikeExp;
        export const isUpper: (bin: AerospikeExp) => AerospikeExp;
        export const isLower: (bin: AerospikeExp) => AerospikeExp;
        export const toBlob: (bin: AerospikeExp) => AerospikeExp;
        export const split: (bin: AerospikeExp) => AerospikeExp;
        export const splitSeparator: (separator: string, bin: AerospikeExp) => AerospikeExp;
        /**
         * Base64-decode a string expression to a blob. Invalid base64 yields
         * {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE} (26)
         * with {@link subcodeNamespace.OPNOT_STRING_B64_INVALID|OPNOT_STRING_B64_INVALID}
         * (13).
         */
        export const b64Decode: (bin: AerospikeExp) => AerospikeExp;
        export const regexCompare: (pattern: string, bin: AerospikeExp) => AerospikeExp;
        export const regexCompareFlags: (pattern: string, flags: number, bin: AerospikeExp) => AerospikeExp;
        export const insert: (policy: { flags?: number } | null, index: number | AerospikeExp, value: string, bin: AerospikeExp) => AerospikeExp;
        export const overwrite: (policy: { flags?: number } | null, index: number | AerospikeExp, value: string, bin: AerospikeExp) => AerospikeExp;
        /** `as_exp_string_concat` (quoted single literal). */
        export const concat: (policy: { flags?: number } | null, value: string, bin: AerospikeExp) => AerospikeExp;
        /** `as_exp_string_concat_list` (expression yields list of strings). */
        export const concatList: (policy: { flags?: number } | null, values: AerospikeExp, bin: AerospikeExp) => AerospikeExp;
        export const append: (policy: { flags?: number } | null, value: string, bin: AerospikeExp) => AerospikeExp;
        export const prepend: (policy: { flags?: number } | null, value: string, bin: AerospikeExp) => AerospikeExp;
        export const snip: (policy: { flags?: number } | null, start: number | AerospikeExp, end: number | AerospikeExp, bin: AerospikeExp) => AerospikeExp;
        /** Packs `[53, start]` only. Policy is accepted for API parity and is not packed. */
        export const snipStart: (policy: { flags?: number } | null, start: number | AerospikeExp, bin: AerospikeExp) => AerospikeExp;
        /** @deprecated Use {@link snip}. */
        export const snipRange: (policy: { flags?: number } | null, start: number | AerospikeExp, end: number | AerospikeExp, bin: AerospikeExp) => AerospikeExp;
        export const replace: (policy: { flags?: number } | null, needle: string, replacement: string, bin: AerospikeExp) => AerospikeExp;
        export const replaceAll: (policy: { flags?: number } | null, needle: string, replacement: string, bin: AerospikeExp) => AerospikeExp;
        export const upper: (policy: { flags?: number } | null, bin: AerospikeExp) => AerospikeExp;
        export const lower: (policy: { flags?: number } | null, bin: AerospikeExp) => AerospikeExp;
        export const caseFold: (policy: { flags?: number } | null, bin: AerospikeExp) => AerospikeExp;
        export const normalizeNfc: (policy: { flags?: number } | null, bin: AerospikeExp) => AerospikeExp;
        export const trimStart: (policy: { flags?: number } | null, bin: AerospikeExp) => AerospikeExp;
        export const trimEnd: (policy: { flags?: number } | null, bin: AerospikeExp) => AerospikeExp;
        export const trim: (policy: { flags?: number } | null, bin: AerospikeExp) => AerospikeExp;
        export const padStart: (policy: { flags?: number } | null, targetLength: number | AerospikeExp, padString: string, bin: AerospikeExp) => AerospikeExp;
        export const padEnd: (policy: { flags?: number } | null, targetLength: number | AerospikeExp, padString: string, bin: AerospikeExp) => AerospikeExp;
        export const repeat: (policy: { flags?: number } | null, count: number | AerospikeExp, bin: AerospikeExp) => AerospikeExp;
        /**
         * Policy first (matches C `as_exp_string_regex_replace`). Packs regex
         * flags, then string policy flags (`NO_FAIL`, etc.) on the wire.
         */
        export const regexReplace: (policy: { flags?: number } | null, pattern: string, replacement: string, flags: number, bin: AerospikeExp) => AerospikeExp;
        /**
         * Convert an integer, float, bool, string, or blob expression to a string.
         * List, map, GeoJSON, and HLL yield
         * {@link statusNamespace.ERR_BIN_INCOMPATIBLE_TYPE|ERR_BIN_INCOMPATIBLE_TYPE}
         * (12). A blob whose bytes are not valid UTF-8 yields
         * {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE} (26)
         * with {@link subcodeNamespace.OPNOT_STRING_UTF8_INVALID|OPNOT_STRING_UTF8_INVALID}
         * (11).
         */
        export const toString: (bin: AerospikeExp) => AerospikeExp;
    }

    namespace listsExp {
        /**
         * Create expression that returns list size.
         *
         * @param bin - List bin or list value expression.
         * @param ctx - Optional context path for nested CDT.
         * @return (integer expression)
         */
        export const size: (bin: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
        /**
         * Concatenate the string items of a list and return a single string.
         */
        export const join: (bin: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
        /**
         * Concatenate the string items of a list with a separator and return a single string.
         */
        export const joinSeparator: (bin: AerospikeExp, separator: string, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects list items identified by value and returns selected
         * data specified by returnType.
         *
         * @param bin - List bin or list value expression.
         * @param value - Value expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (expression)
         */
        export const getByValue: (bin: AerospikeExp, value: AerospikeExp, returnType: lists.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects list items identified by value range and returns selected
         * data specified by returnType.
         *
         * @param bin - List bin or list value expression.
         * @param end - End value expression.
         * @param begin - Begin value expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (expression)
         */
        export const getByValueRange: (bin: AerospikeExp, begin: AerospikeExp, end: AerospikeExp, returnType: lists.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects list items identified by values and returns selected
         * data specified by returnType.
         *
         * @param bin - List bin or list value expression.
         * @param value - Values list expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp}
         */
        export const getByValueList: (bin: AerospikeExp, value: AerospikeExp, returnType: lists.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects list items nearest to value and greater by relative rank
         * and returns selected data specified by returnType.
         *
         * @param bin - List bin or list value expression.
         * @param rank - Rank integer expression.
         * @param value - Values list expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp}
         */
        export const getByRelRankRangeToEnd: (bin: AerospikeExp, value: AerospikeExp, rank: AerospikeExp, returnType: lists.returnType, ctx?: cdt.Context | null) => AerospikeExp;
           /**
         * Create expression that selects list items nearest to value and greater by relative rank with a
         * count limit and returns selected data specified by returnType.
         *
         * @param bin - List bin or list value expression.
         * @param value - Values list expression.
         * @param rank - Rank integer expression.
         * @param count Count integer expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp}
         */
        export const getByRelRankRange: (bin: AerospikeExp, value: AerospikeExp, rank: AerospikeExp, count: AerospikeExp, returnType: lists.returnType, ctx?: cdt.Context | null) => AerospikeExp;
           /**
         * Create expression that selects list item identified by index
         * and returns selected data specified by returnType.
         *
         *
         * @param bin - List bin or list value expression.
         * @param index - Index integer expression.
         * @param valueType expression value type.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (valueType expression)
         */
        export const getByIndex: (bin: AerospikeExp, index: AerospikeExp, valueType: type, returnType: lists.returnType, ctx?: cdt.Context | null) => AerospikeExp;
            /**
         * Create expression that selects list items starting at specified index to the end of list
         * and returns selected data specified by returnType.
         *
         * @param bin - List bin or list value expression.
         * @param index - Index integer expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp}
         */
        export const getByIndexRangeToEnd: (bin: AerospikeExp, index: AerospikeExp, returnType: lists.returnType, ctx?: cdt.Context | null) => AerospikeExp;
           /**
         * Create expression that selects "count" list items starting at specified index
         * and returns selected data specified by returnType.
         *
         * @param bin - List bin or list value expression.
         * @param count Count integer expression.
         * @param index - Index integer expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp}
         */
        export const getByIndexRange: (bin: AerospikeExp, index: AerospikeExp, count: AerospikeExp, returnType: lists.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects list item identified by rank
         * and returns selected data specified by returnType.
         *
         * @param bin - List bin or list value expression.
         * @param rank - Rank integer expression.
         * @param valueType expression value type.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (valueType expression)
         */
        export const getByRank: (bin: AerospikeExp, rank: AerospikeExp, valueType: type, returnType: lists.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects list items starting at specified rank to the last ranked item
         * and returns selected data specified by returnType.
         *
         * @param bin - List bin or list value expression.
         * @param rank - Rank integer expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp}
         */
        export const getByRankRangeToEnd: (bin: AerospikeExp, rank: AerospikeExp, returnType: lists.returnType, ctx?: cdt.Context | null) => AerospikeExp;
   /**
         * Create expression that selects "count" list items starting at specified rank
         * and returns selected data specified by returnType.
         *
         * @param bin - List bin or list value expression.
         * @param rank - Rank integer expression.
         * @param count Count integer expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp}
         */
        export const getByRankRange: (bin: AerospikeExp, rank: AerospikeExp, count: AerospikeExp, returnType: lists.returnType, ctx?: cdt.Context | null) => AerospikeExp;
           /**
         * Create expression that appends value to end of list.
         *
         * @param bin - List bin or list value expression.
         * @param value - Value expression.
         * @param {Object} policy Optional list write policy.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const append: (bin: AerospikeExp, value: AerospikeExp, policy?: policy.ListPolicy | null, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that appends list items to end of list.
         *
         * @param bin - List bin or list value expression.
         * @param value List items expression.
         * @param policy - Optional list write policy.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const appendItems: (bin: AerospikeExp, value: AerospikeExp, policy?: policy.ListPolicy | null, ctx?: cdt.Context | null) => AerospikeExp;
  /**
         * Create expression that inserts value to specified index of list.
         *
         * @param bin - List bin or list value expression.
         * @param value - Value expression.
         * @param idx - Index integer expression.
         * @param policy - Optional list write policy.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const insert: (bin: AerospikeExp, value: AerospikeExp, idx: AerospikeExp, policy?: policy.ListPolicy | null, ctx?: cdt.Context | null) => AerospikeExp;
   /**
         * Create expression that inserts each input list item starting at specified index of list.
         *
         * @param bin - List bin or list value expression.
         * @param value List items expression.
         * @param idx - Index integer expression.
         * @param policy - Optional list write policy.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const insertItems: (bin: AerospikeExp, value: AerospikeExp, idx: AerospikeExp, policy?: policy.ListPolicy | null, ctx?: cdt.Context | null) => AerospikeExp;
  /**
         * Create expression that increments list[index] by value.
         *
         * @param bin - List bin or list value expression.
         * @param value - Value expression.
         * @param idx - Index integer expression.
         * @param policy - Optional list write policy.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const increment: (bin: AerospikeExp, value: AerospikeExp, idx: AerospikeExp, policy?: policy.ListPolicy | null, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that sets item value at specified index in list.
         *
         *
         * @param bin - List bin or list value expression.
         * @param value - Value expression.
         * @param idx - Index integer expression.
         * @param policy - Optional list write policy.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const set: (bin: AerospikeExp, value: AerospikeExp, idx: AerospikeExp, policy?: policy.ListPolicy | null, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that removes all items in list.
         *
         * @param bin - List bin or list value expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const clear: (bin: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that sorts list.
         *
         * @param bin - List bin or list value expression.
         * @param order - Sort order flags. See {@link lists.sortFlags}.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const sort: (bin: AerospikeExp, order: lists.sortFlags, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that removes list items identified by value.
         *
         * @param bin - List bin or list value expression.
         * @param value - Value expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const removeByValue: (bin: AerospikeExp, value: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
        /**
         * Create expression that removes list items identified by values.
         *
         * @param bin - List bin or list value expression.
         * @param values - Values list expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const removeByValueList: (bin: AerospikeExp, values: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
                  /**
         * Create expression that removes list items identified by value range
         * (begin inclusive, end exclusive). If begin is nil, the range is less than end.
         * If end is infinity, the range is greater than equal to begin.
         *
         * @param bin - List bin or list value expression.
         * @param end End value expression.
         * @param begin Begin value expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const removeByValueRange: (bin: AerospikeExp, end: AerospikeExp, begin: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
                  /**
         * Create expression that removes list items nearest to value and greater by relative rank.
         *
         * @param bin - List bin or list value expression.
         * @param rank - Rank integer expression.
         * @param value - Value expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const removeByRelRankRangeToEnd: (bin: AerospikeExp, rank: AerospikeExp, value: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
           /**
         * Create expression that removes list items nearest to value and greater by relative rank with a
         * count limit.
         *
         * @param bin - List bin or list value expression.
         * @param count Count integer expression.
         * @param rank - Rank integer expression.
         * @param value - Value expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const removeByRelRankRange: (bin: AerospikeExp, count: AerospikeExp, rank: AerospikeExp, value: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;

          /**
         * Create expression that removes list item identified by index.
         *
         * @param bin - List bin or list value expression.
         * @param idx - Index integer expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const removeByIndex: (bin: AerospikeExp, idx: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that removes list items starting at specified index to the end of list.
         *
         * @param bin - List bin or list value expression.
         * @param idx - Index integer expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const removeByIndexRangeToEnd: (bin: AerospikeExp, idx: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
           /**
         * Create expression that removes "count" list items starting at specified index.
         *
         * @param bin - List bin or list value expression.
         * @param count Count integer expression.
         * @param idx - Index integer expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const removeByIndexRange: (bin: AerospikeExp, count: AerospikeExp, idx: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that removes list item identified by rank.
         *
         * @param bin - List bin or list value expression.
         * @param rank - Rank integer expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const removeByRank: (bin: AerospikeExp, rank: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that removes list items starting at specified rank to the last ranked item.
         *
         * @param bin - List bin or list value expression.
         * @param rank - Rank integer expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const removeByRankRangeToEnd: (bin: AerospikeExp, rank: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that removes "count" list items starting at specified rank.
         *
         * @param bin - List bin or list value expression.
         * @param count Count integer expression.
         * @param rank - Rank integer expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (list expression)
         */
        export const removeByRankRange: (bin: AerospikeExp, count: AerospikeExp, rank: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
    }

    /**
     *
     * @remarks The {@link exp/maps|aerospike/exp/maps} module defines functions
     * for expressions on the Map datatype.
     */
    namespace mapsExp {
        /**
         * Create expression that writes key/val item to map bin.
         *
         * @param bin - Map bin or map value expression.
         * @param value - Value expression.
         * @param key - Key expression.
         * @param policy - Optional map write policy.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (map expression)
         */
        export const put: (bin: AerospikeExp, value: AerospikeExp, key: AerospikeExp, policy?: policy.MapPolicy | null, ctx?: cdt.Context | null) => AerospikeExp;
        /**
         * Create expression that writes each map item to map bin.
         *
         * @param bin Target map bin or map value expression.
         * @param map Source map expression.
         * @param policy - Optional map write policy.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (map expression)
         */
        export const putItems: (bin: AerospikeExp, map: AerospikeExp, policy?: policy.MapPolicy | null, ctx?: cdt.Context | null) => AerospikeExp;
        /**
         * Create expression that increments values by incr for all items identified by key.
         * Valid only for numbers.
         *
         *
         * @param bin - Map bin or map value expression.
         * @param value Increment value number expression.
         * @param key - Key expression.
         * @param policy - Optional map write policy.
         * @param ctx - Optional context path for nested CDT.
         *
         *
         * @return {@link AerospikeExp} (map expression)
         */
        export const increment: (bin: AerospikeExp, value: AerospikeExp, key: AerospikeExp, policy?: policy.MapPolicy | null, ctx?: cdt.Context | null) => AerospikeExp;
        /**
         * Create expression that removes all items in map.
         *
         * @param bin - Map bin or map value expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (map expression)
         */
        export const clear: (bin: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
        /**
         * Create expression that removes map item identified by key.
         *
         * @param bin - Map bin or map value expression.
         * @param key - Key expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.

         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByKey: (bin: AerospikeExp, key: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that removes map items identified by keys.
         *
         * @param bin - Map bin or map value expression.
         * @param keys List expression of keys to remove.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         *
         */
        export const removeByKeyList: (bin: AerospikeExp, keys: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that removes map items identified by key range
         * (begin inclusive, end exclusive). If begin is nil, the range is less than end.
         * If end is infinity, the range is greater than equal to begin.
         *
         * @param bin - Map bin or map value expression.
         * @param end End value expression.
         * @param begin Begin value expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByKeyRange: (bin: AerospikeExp, end: AerospikeExp, begin: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that removes map items nearest to key and greater by index.
         *
         * @param bin - Map bin or map value expression.
         * @param idx - Index integer expression.
         * @param key - Key expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByKeyRelIndexRangeToEnd: (bin: AerospikeExp, idx: AerospikeExp, key: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that removes map items nearest to key and greater by index with a count limit.
         *
         * @param bin - Map bin or map value expression.
         * @param count Count integer expression.
         * @param idx - Index integer expression.
         * @param key - Key expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByKeyRelIndexRange: (bin: AerospikeExp, count: AerospikeExp, idx: AerospikeExp, key: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that removes map items identified by value.
         *
         * @param bin - Map bin or map value expression.
         * @param value - Value expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByValue: (bin: AerospikeExp, value: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that removes map items identified by values.
         *
         * @param bin - Map bin or map value expression.
         * @param values Values list expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByValueList: (bin: AerospikeExp, values: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;

        /**
         * Create expression that removes map items identified by value range
         * (begin inclusive, end exclusive). If begin is nil, the range is less than end.
         * If end is infinity, the range is greater than equal to begin.
         *
         * @param bin - Map bin or map value expression.
         * @param end End value expression.
         * @param begin Begin value expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByValueRange: (bin: AerospikeExp, end: AerospikeExp, begin: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that removes map items nearest to value and greater by relative rank.
         *
         * @param bin - Map bin or map value expression.
         * @param rank - Rank integer expression.
         * @param value - Value expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByValueRelRankRangeToEnd: (bin: AerospikeExp, rank: AerospikeExp, value: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that removes map items nearest to value and greater by relative rank with a
         * count limit.
         *
         * @param bin - Map bin or map value expression.
         * @param count Count integer expression.
         * @param rank - Rank integer expression.
         * @param value - Value expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByValueRelRankRange: (bin: AerospikeExp, count: AerospikeExp, rank: AerospikeExp, value: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that removes map item identified by index.
         *
         * @param bin - Map bin or map value expression.
         * @param idx - Index integer expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByIndex: (bin: AerospikeExp, idx: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that removes map items starting at specified index to the end of map.
         *
         * @param bin - Map bin or map value expression.
         * @param idx - Index integer expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByIndexRangeToEnd: (bin: AerospikeExp, idx: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that removes "count" map items starting at specified index.
         *
         * @param bin - Map bin or map value expression.
         * @param count Count integer expression.
         * @param idx - Index integer expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByIndexRange: (bin: AerospikeExp, count: AerospikeExp, idx: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that removes map item identified by rank.
         *
         * @param bin - Map bin or map value expression.
         * @param rank - Rank integer expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByRank: (bin: AerospikeExp, rank: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that removes map items starting at specified rank to the last ranked item.
         *
         * @param bin - Map bin or map value expression.
         * @param rank - Rank integer expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByRankRangeToEnd: (bin: AerospikeExp, rank: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that removes "count" map items starting at specified rank.
         *
         * @param bin - Map bin or map value expression.
         * @param count Count integer expression.
         * @param rank - Rank integer expression.
         * @param ctx - Optional context path for nested CDT.
         * @param returnType Optional Return type. Valid values are returnType.NONE or returnType.INVERTED.
         * @return {@link AerospikeExp} (map expression)
         */
        export const removeByRankRange: (bin: AerospikeExp, count: AerospikeExp, rank: AerospikeExp, ctx?: cdt.Context | null, returnType?: maps.returnType) => AerospikeExp;
        /**
         * Create expression that returns map size.
         *
         * @param bin - Map bin or map value expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (integer expression)
         */
        export const size: (bin: AerospikeExp, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects map item identified by key
         * and returns selected data specified by returnType.
         *
         * @param bin - Map bin or map value expression.
         * @param key - Key expression.
         * @param valueType expression value type.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp}
         */
        export const getByKey: (bin: AerospikeExp, key: AerospikeExp, valueType: type, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects map items identified by key range
         * (begin inclusive, end exclusive). If begin is nil, the range is less than end.
         * If end is infinity, the range is greater than equal to begin.
         * Expression returns selected data specified by returnType.
         *
         * @param bin - Map bin or map value expression.
         * @param end End key expression.
         * @param begin Begin key expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp}
         */
        export const getByKeyRange: (bin: AerospikeExp, end: AerospikeExp, begin: AerospikeExp, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects map items identified by keys
         * and returns selected data specified by returnType.
         *
         * @param bin - Map bin or map value expression.
         * @param keys Keys list expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp}
         */
        export const getByKeyList: (bin: AerospikeExp, keys: AerospikeExp, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects map items nearest to key and greater by index
         * and returns selected data specified by returnType.
         *
         * @param bin - Map bin or map value expression.
         * @param idx - Index integer expression.
         * @param key - Key expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (expression)
         */
        export const getByKeyRelIndexRangeToEnd: (bin: AerospikeExp, idx: AerospikeExp, key: AerospikeExp, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects map items nearest to key and greater by index with a count limit.
         * Expression returns selected data specified by returnType.
         *
         * @param bin - Map bin or map value expression.
         * @param count Count integer expression.
         * @param idx - Index integer expression.
         * @param key - Key expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (expression)
         */
        export const getByKeyRelIndexRange: (bin: AerospikeExp, count: AerospikeExp, idx: AerospikeExp, key: AerospikeExp, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects map items identified by value
         * and returns selected data specified by returnType.
         *
         * @param bin - Map bin or map value expression.
         * @param value - Value expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (expression)
         */
        export const getByValue: (bin: AerospikeExp, value: AerospikeExp, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects map items identified by value range
         * (begin inclusive, end exclusive). If begin is nil, the range is less than end.
         * If end is infinity, the range is greater than equal to begin.
         * Expression returns selected data specified by returnType.
         *
         *
         * @param bin - Map bin or map value expression.
         * @param end End value expression.
         * @param begin Begin value expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (expression)
         */
        export const getByValueRange: (bin: AerospikeExp, end: AerospikeExp, begin: AerospikeExp, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;

          /**
         * Create expression that selects map items identified by values
         * and returns selected data specified by returnType.
         *
         * @param bin - Map bin or map value expression.
         * @param returnType - Return type.
         * @param values Values list expression.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (expression)
         */
        export const getByValueList: (bin: AerospikeExp, values: AerospikeExp, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects map items nearest to value and greater by relative rank.
         * Expression returns selected data specified by returnType.
         *
         * @param bin - Map bin or map value expression.
         * @param rank Rank integer expression.
         * @param value - Value expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (expression)
         */
        export const getByValueRelRankRangeToEnd: (bin: AerospikeExp, rank: AerospikeExp, value: AerospikeExp, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects map items nearest to value and greater by relative rank with a
         * count limit. Expression returns selected data specified by returnType.
         *
         * @param bin - Map bin or map value expression.
         * @param count Count integer expression.
         * @param rank Rank integer expression.
         * @param value - Value expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (expression)
         */
        export const getByValueRelRankRange: (bin: AerospikeExp, count: AerospikeExp, rank: AerospikeExp, value: AerospikeExp, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects map item identified by index
         * and returns selected data specified by returnType.
         *
         * @param bin - Map bin or map value expression.
         * @param idx - Index integer expression.
         * @param valueType expression value type.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (expression)
         */
        export const getByIndex: (bin: AerospikeExp, idx: AerospikeExp, valueType: type, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects map items starting at specified index to the end of map
         * and returns selected data specified by returnType.
         *
         *
         * @param bin - Map bin or map value expression.
         * @param idx - Index integer expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (expression)
         */
        export const getByIndexRangeToEnd: (bin: AerospikeExp, idx: AerospikeExp, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects "count" map items starting at specified index
         * and returns selected data specified by returnType.
         *
         * @param bin - Map bin or map value expression.
         * @param count Count integer expression.
         * @param idx - Index integer expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (expression)
         */
        export const getByIndexRange: (bin: AerospikeExp, count: AerospikeExp, idx: AerospikeExp, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects map item identified by rank
         * and returns selected data specified by returnType.
         *
         * @param bin - Map bin or map value expression.
         * @param rank - Rank integer expression.
         * @param valueType expression value type.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp} (expression)
         */
        export const getByRank: (bin: AerospikeExp, rank: AerospikeExp, valueType: type, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects map items starting at specified rank to the last ranked item
         * and returns selected data specified by returnType.
         *
         * @param bin - Map bin or map value expression.
         * @param rank - Rank integer expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp}
         */
        export const getByRankRangeToEnd: (bin: AerospikeExp, rank: AerospikeExp, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
          /**
         * Create expression that selects "count" map items starting at specified rank
         * and returns selected data specified by returnType.
         *
         *
         * @param bin - Map bin or map value expression.
         * @param count - Count integer expression.
         * @param rank - Rank integer expression.
         * @param returnType - Return type.
         * @param ctx - Optional context path for nested CDT.
         * @return {@link AerospikeExp}
         */
        export const getByRankRange: (bin: AerospikeExp, count: AerospikeExp, rank: AerospikeExp, returnType: maps.returnType, ctx?: cdt.Context | null) => AerospikeExp;
    }

    namespace operationsExp {
        /**
         * For interal use only.
         */
        enum ExpOperations {
            WRITE = 1280,
            READ
        }
        /**
         * class for all expression operations executed with the {@link
         * Client#operate} command.
         *
         * Operations can be created using the methods with the following modules:
         * * {@link exp} - General expression on all types.
         */
        export class ExpOperation extends operations.Operation {
            /**
             * Aerospike Expression to be evaluated by this operation.
             */
            public exp: AerospikeExp | string;
            /**
             * @param Expression read flags or write flags. <code>flags</code> must be an integer. See {@link exp.expReadFlags} or {@link exp.expWriteFlags} for more information.
             */
            public flags: number;
            constructor(op: ExpOperations, bin: string, exp: AerospikeExp | string, flags: number, props?: Record<string, AerospikeBinValue>);
        }
        /**
         * Read the value of the bin.
         *
         * @param bin - The name of the bin.
         * @param exp - The expression to evaluate
         * @param flags - Expression read flags. <code>flags</code> must be an integer. See {@link exp.expReadFlags} for more information.
         * @returns {Operation} Operation that can be passed to the {@link Client#operate} command.
         */
        export const read: (bin: string, exp: AerospikeExp | string, flags?: number) => ExpOperation;
        /**
         * Update the value of the bin.
         *
         * @param bin - The name of the bin.
         * @param exp - The expression to evaluate
         * @param flags - Expression write flags. <code>flags</code> must be an integer. See {@link exp.expWriteFlags} for more information.
         * @returns {Operation} Operation that can be passed to the {@link Client#operate} command.
         */
        export const write: (bin: string, exp: AerospikeExp | string, flags?: number) => ExpOperation;
    }

    export {mapsExp as maps, listsExp as lists, operationsExp as operations}

    /**
     * @readonly
     * @remarks Expression read bit flags. Use BITWISE OR to combine flags.
     */
    export enum expReadFlags {
      /**
       * Default.
       */
        DEFAULT,
      /**
       * Ignore failures caused by the expression resolving to unknown or a non-bin type.
       */
        EVAL_NO_FAIL = 16
    }

    /**
     * @readonly
     * @remarks Expression write bit flags. Use BITWISE OR to combine flags.
     */
    export enum expWriteFlags {
        DEFAULT,
        /**
         * If bin does not exist, a new bin will be created.
         */
        CREATE_ONLY,
        /**
         * If bin exists, the bin will be overwritten.
         */
        UPDATE_ONLY,
        /**
         * If expression results in nil value, then delete the bin.
         */
        ALLOW_DELETE = 4,
        /**
         *  Do not raise error if operation is denied.
         */
        POLICY_NO_FAIL = 8,
        /**
         * Ignore failures caused by the expression resolving to unknown or a non-bin type.
         */
        EVAL_NO_FAIL = 16
    }

    /**
     * @readonly
     * @remarks Expression write bit flags. Use BITWISE OR to combine flags.
     */
    export enum pathSelectFlags {
        /**
         * Return a tree from the root (bin) level to the bottom of the tree,
         * with only non-filtered out nodes.
         */
        MATCHING_TREE,
        /**
         * Return the list of the values of the nodes finally selected by the context.
         * For maps, this returns the value of each (key, value) pair.
         */
        VALUE = 1,
        /**
         * Return the list of the values of the nodes finally selected by the context.
         * This is a synonym for {@link exp.pathSelectFlags.VALUE} to make it clear in your
         * source code that you're expecting a list.
         */
        LIST_VALUE = 1,
        /**
         * Return the list of map values of the nodes finally selected by the context.
         * This is a synonym for {@link exp.pathSelectFlags.VALUE}  to make it clear in your
         * source code that you're expecting a map.
         */
        MAP_VALUE = 1,
        /**
         * Return the list of map keys of the nodes finally selected by the context.
         */
        MAP_KEY,
        /**
         * Returns the list of map (key, value) pairs of the nodes finally selected
         * by the context.  This is a synonym for setting both
         * {@link exp.pathSelectFlags.MAP_KEY} and {@link exp.pathSelectFlags.MAP_VALUE}  bits together.
         * The list is formatted as [key0, value0, key1, value1...].
         */
        MAP_KEY_VALUE,
        /**
         * If the expression in the context hits an invalid type (e.g., selects
         * as an integer when the value is a string), do not fail the operation;
         * just ignore those elements. Interpret an expression that returns UNKNOWN
         * as false instead.
         */
        NO_FAIL = 16
    }

    /**
     * @readonly
     * @remarks Path expression modify operation flags.
     */
    export enum pathModifyFlags {
        /**
         * If the expression in the context hits an invalid type, the operation
         * will fail. This is the default behavior.
         */
        DEFAULT,
         /**
          * If the expression in the context hits an invalid type (e.g., selects
          * as an integer when the value is a string), do not fail the operation;
          * just ignore those elements.  Interpret UNKNOWN as false instead.
          */
        NO_FAIL = 16,
    }

    /**
     * @readonly
     * @remarks Path expression modify operation flags.
     */
    export enum loopVarPart {
        /**
         * Access the key part of the loop variable.
         * For maps, this refers to the map key.
         * For lists, this refers to the list index.
         */
        KEY,
        /**
         * Access the value part of the loop variable.
         * For maps, this refers to the map value.
         * For lists, this refers to the list item value.
         */
        VALUE,
         /**
          * Returns a list of indexes.
          */
        INDEX,
    }

    /**
     * The {@link exp|exp} module provides functions to
     * create expressions for use in key operations via the {@link
     * Client#operate} command.
     *
     * For more information on Aerospike datatypes, See {@link https://aerospike.com/docs/server/guide/data-types/overview | here.}
     *
     */
    export enum type {
        /**
         * Null value data type.
         */
        NIL,
        /**
         * Bool data type.
         */
        BOOL,
        /**
         * Integer data type.
         */
        INT,
        /**
         * String data type.
         */
        STR,
        /**
         * List Collection data type. For more info on Collection datatypes, see {@link https://aerospike.com/docs/server/guide/data-types/cdt | here.}
         */
        LIST,
        /**
         * Map Collection data type. For more info on Collection datatypes, see {@link https://aerospike.com/docs/server/guide/data-types/cdt | here.}
         */
        MAP,
        /**
         * Bytes data type. For more info on Bytes/Blob datatypes, see {@link https://aerospike.com/docs/server/guide/data-types/blob | here} for more info on Collection datatypes.
         */
        BLOB,
        /**
         * Float data type. Corresponds to Aerospike Double data type. For more info on Double/Float, see {@link https://aerospike.com/docs/server/guide/data-types/scalar-data-types}
         */
        FLOAT,
        /**
         * {@link GeoJSON} data type. For more info on the GeoJSON aerospike type, see {@link https://aerospike.com/docs/server/guide/data-types/geospatial | here.}
         */
        GEOJSON,
        /**
         * {@link hll} data type.  For more info on the HyperLogLog aerospike type, see {@link https://aerospike.com/docs/server/guide/data-types/hll | here.}
         */
        HLL,
        /**
         * {@link Vector} data type.
         */
        VECTOR,
        /**
         * Automatically matches to the data type of the targeted data.
         */
        AUTO,
        /**
         * Error data type.
         */
        ERROR
    }

    // Types for expresssions
    /** @internal */
    export type _valueExp<T> = (value: T) => AerospikeExp;
    /** @internal */
    export type _keyTypeExp = () => AerospikeExp;
    /** @internal */
    export type _binTypeExp = (binName: string) => AerospikeExp;
    /** @internal */
    export type _metaExp = () => AerospikeExp;
    /** @internal */
    export type _nilExp = () => AerospikeExp;
    /** @internal */
    export type _infExp = () => AerospikeExp;
    /** @internal */
    export type _wildcardExp = () => AerospikeExp;
    /** @internal */
    export type _unknownExp = () => AerospikeExp;
    /** @internal */
    export type _cmpExp = (left: AerospikeExp, right: AerospikeExp) => AerospikeExp;
    /** @internal */
    export type _VAExp = (...expr: AerospikeExp[]) => AerospikeExp;
    /** @internal */
    export type _shiftExp = (expr: AerospikeExp, shift: AerospikeExp) => AerospikeExp;
    /** @internal */
    export type _logExp = (num: AerospikeExp, base: AerospikeExp) => AerospikeExp;
    /** @internal */
    export type _powExp = (base: AerospikeExp, exponent: AerospikeExp) => AerospikeExp;


    // Scalar expressions
    /**
     * Create boolean value.
     *
     *
     * @param value - value boolean value.
     */
    export const bool: _valueExp<boolean>;
    /**
     * Create 64 bit signed integer value.
     *
     *
     * @param value - value integer value.
     * @return {@link AerospikeExp}
     */
    export const int: _valueExp<number>;
    /**
     * Create 64 bit unsigned integer value.
     *
     *
     * @param value - value unsigned integer value.
     * @return {@link AerospikeExp}
     */
    export const uint: _valueExp<number>;
    /**
     * Create 64 bit floating point value.
     *
     *
     * @param value - floating point value.
     * @return {@link AerospikeExp}
    */
    export const float: _valueExp<number>;
    /**
     * Create string value.
     *
     *
     * @param value - string value.
     * @return {@link AerospikeExp}
     */
    export const str: _valueExp<string>;
    /**
     * Create byte array value.
     * *
     *
     * @param value - byte array value.
     * @param size - number of bytes.
     * @return {@link AerospikeExp}
     */
    export const bytes: (value: string[] | Buffer, size?: number) => AerospikeExp;
    /**
     * Create geojson value.
     *
     *
     * @param value - geojson value.
     * @return {@link AerospikeExp}
     */
    export const geo: _valueExp<GeoJSON>;
    /**
     * Create list value.
     *
     *
     * @param value - list value
     * @return {@link AerospikeExp}
     */
    export const list: _valueExp<AerospikeBinValue[]>;
    /**
     * Create map value.
     *
     *
     * @param value - map value
     * @return {@link AerospikeExp}
     */
    export const map: _valueExp<Record<string, AerospikeBinValue>>;
    /**
     * Create 'nil' value.
     *
     *
     * @return {@link AerospikeExp}
     */
    export const nil: _nilExp;
    /**
     * Create 'inf' value.
     *
     * @return {@link AerospikeExp}
     */
    export const inf: _infExp;
    /**
     * Create 'wildcard' value.
     *
     * @return {@link AerospikeExp}
     */
    export const wildcard: _wildcardExp;
    /**
     * Create an 'unknown' value. Used to intentionally fail an expression.
     * The failure can be ignored with {@link expWriteFlags.EVAL_NO_FAIL} or
     * {@link expReadFlags.EVAL_NO_FAIL}.
     * 
     * Requires server version 5.6.0+.
     *   *
     * @return {@link AerospikeExp}
     */
    export const unknown: _unknownExp;
    /**
     * Create expression that returns the key as an integer. Returns 'unknown' if
     * the key is not an integer.
     *
     * @return {@link AerospikeExp}
     */
    export const keyInt: _keyTypeExp;
    /**
     * Create expression that returns the key as an string. Returns 'unknown' if
     * the key is not a string.
     *
     *
     * @return {@link AerospikeExp}
     */
    export const keyStr: _keyTypeExp;
    /**
     * Create expression that returns the key as an blob. Returns 'unknown' if
     * the key is not an blob.
     *
     *
     * @return {@link AerospikeExp}
     */
    export const keyBlob: _keyTypeExp;
    /**
     * Create expression that returns if the primary key is stored in the record meta
     * data as a boolean expression. This would occur when "policy write key" is
     * SEND on record write.
     *
     *
     * @return {@link AerospikeExp}
     */
    export const keyExist: _keyTypeExp;
    /**
     * Create expression that returns a bin as a boolean value. Returns 'unknown'
     * if the bin is not a boolean.
     *
     *
     * @param binName - Bin name.
     * @return boolean bin
     */
    export const binBool: _binTypeExp;
    /**
     * Create expression that returns a bin as a signed integer. Returns 'unknown'
     * if the bin is not an integer.
     *
     *
     * @param binName - Bin name.
     * @return integer bin
     */
    export const binInt: _binTypeExp;
    /**
     * Create expression that returns a bin as a float. Returns 'unknown' if the bin
     * is not an float.
     *
     *
     * @param binName - Bin name.
     * @return float bin
     */
    export const binFloat: _binTypeExp;
    /**
     * Create expression that returns a bin as a string. Returns 'unknown' if the
     * bin is not an string.
     *
     *
     * @param binName - Bin name.
     * @return string bin
     */
    export const binStr: _binTypeExp;
    /**
     * Create expression that returns a bin as a blob. Returns 'unknown' if the bin
     * is not an blob.
     *
     *
     * @param binName - Bin name.
     * @return blob bin
     */
    export const binBlob: _binTypeExp;
    /**
     * Create expression that returns a bin as a geojson. Returns 'unknown' if the
     * bin is not geojson.
     *
     *
     * @param {string} binName Bin name.
     * @return geojson bin
     */
    export const binGeo: _binTypeExp;
    /**
     * Create expression that returns a bin as a list. Returns 'unknown' if the bin
     * is not an list.
     *
     *
     * @param binName - Bin name.
     * @return list bin
     */
    export const binList: _binTypeExp;
    /**
     * Create expression that returns a bin as a map. Returns 'unknown' if the bin
     * is not an map.
     *
     *
     * @param binName - Bin name.
     * @return map bin
     */
    export const binMap: _binTypeExp;
    /**
     * Create expression that returns a bin as a HyperLogLog (hll). Returns
     * 'unknown' if the bin is not a HyperLogLog (hll).
     *
     *
     * @param binName - Bin name.
     * @return hll bin
     */
    export const binHll: _binTypeExp;
    /**
     * Create expression that returns a bin as a vector, for use with
     * {@link exp.vectorDistance}.
     *
     * @param binName - Bin name.
     * @return vector bin
     */
    export const binVector: _binTypeExp;
    /**
     * Create expression that returns the distance between a query vector and a
     * vector bin, as a float. Returns 'unknown' if the bin is missing or not a
     * vector, or if its element type or dimensions differ from the query's.
     *
     * For `EUCLIDEAN_SQUARED` a smaller value is closer; for `DOT_PRODUCT` and
     * `COSINE_SIMILARITY` a larger value is closer.
     *
     * Precision: by default the server sums `FLOAT16`, `INT32` and `FLOAT32` vectors in
     * 32-bit floats, so a distance has 32-bit float precision (for example, an `INT32`
     * dot product of 16,777,217 by 1 comes out as 16,777,216). The server's
     * `vector-distance-precision` setting set to `double` sums them in doubles.
     * `FLOAT64` vectors are always summed in doubles.
     *
     * An unknown distance makes a single-record read fail with `ERR_OP_NOT_APPLICABLE`
     * (26), and a query leaves the record out, without an error. To get `null` instead,
     * read the distance with `exp.expReadFlags.EVAL_NO_FAIL`; in a Top-K query those
     * records then rank last.
     *
     * Overflow: a `EUCLIDEAN_SQUARED` distance too large for the sum is `Infinity`, which
     * ranks farthest. A `DOT_PRODUCT` whose sum overflows is unknown, since its true value
     * may still be finite.
     *
     * @param metric - The distance metric.
     * @param query - The vector to compare with.
     * @param bin - The vector bin, usually {@link exp.binVector}.
     * @return float value
     * @throws {TypeError} If `metric` is unknown, `query` is not a {@link Vector},
     * or `bin` is not an expression.
     *
     * @example <caption>The distance as a computed bin, ready to rank with Top-K</caption>
     * const query = Aerospike.Vector.ofFloat32([0.1, 0.2, 0.3])
     * const distance = exp.vectorDistance(Aerospike.vectorDistanceMetric.COSINE_SIMILARITY,
     *   query, exp.binVector('embedding'))
     * const ops = [exp.operations.read('score', distance, exp.expReadFlags.DEFAULT)]
     */
    export function vectorDistance(metric: vectorDistanceMetric, query: Vector, bin: AerospikeExp): AerospikeExp;
    /**
     * Create expression that returns the type of a bin as a integer.
     * @param binName - Bin name.
     * @returns returns the bin_type as an as_bytes_type.

     */
    export const binType: _binTypeExp;
    /**
     * Create expression that returns if bin of specified name exists.
     *
     * @param binName - Bin name.
     * @returns `True` if the bin exists, false otherwise.
     */
    export const binExists: _binTypeExp;
    /**
     * Create expression that returns record set name string. This expression usually
     * evaluates quickly because record meta data is cached in memory.
     *
     *
     * @returns Name of the set this record belongs to.
     */
    export const setName: _metaExp;
    /**
     * Create expression that returns record size on disk. If server storage-engine is
     * memory, then zero is returned. This expression usually evaluates quickly
     * because record meta data is cached in memory.
     * Requires server version between 5.3.0 inclusive and 7.0 exclusive.
     * Use {@link recordSize} for server version 7.0+.
     *
     *
     * @return {@link AerospikeExp} integer value Uncompressed storage size of the record.
     */
    export const deviceSize: _metaExp;
    /**
     * Create expression that returns record last update time expressed as 64 bit
     * integer nanoseconds since 1970-01-01 epoch.
     *
     *
     * @return {@link AerospikeExp} integer value When the record was last updated.
     */
    export const lastUpdate: _metaExp;
    /**
     * Create expression that returns milliseconds since the record was last updated.
     * This expression usually evaluates quickly because record meta data is cached
     * in memory.
     *
     *
     * @return {@link AerospikeExp} integer value Number of milliseconds since last updated.
     */
    export const sinceUpdate: _metaExp;
    /**
     * Create expression that returns record expiration time expressed as 64 bit
     * integer nanoseconds since 1970-01-01 epoch.
     *
     *
     * @return integer value Expiration time in nanoseconds since 1970-01-01.
     */
    export const voidTime: _metaExp;
    /**
     * Create expression that returns record expiration time (time to live) in integer
     * seconds.
     *
     *
     * @return {@link AerospikeExp} integer value Number of seconds till the record will expire,
     *                         returns -1 if the record never expires.
     */
    export const ttl: _metaExp;
    /**
     * Create expression that returns if record has been deleted and is still in
     * tombstone state. This expression usually evaluates quickly because record
     * meta data is cached in memory.
     *
     * @remarks The addon maps {@link exp.ops.IS_TOMBSTONE} to Aerospike `_AS_EXP_CODE_IS_TOMBSTONE` only.
     * Registering the same JS key to logical `NOT` would be incorrect; use {@link exp.not} for negation.
     *
     *
     * @return {@link AerospikeExp} - value True if the record is a tombstone, false otherwise.
     */
    export const isTombstone: _metaExp;
    /**
     * Create expression that returns record size in memory when either the
     * storage-engine is memory or data-in-memory is true, otherwise returns 0.
     * This expression usually evaluates quickly because record meta data is cached
     * in memory.
     * Requires server version between 5.3.0 inclusive and 7.0 exclusive.
     * Use {@link recordSize} for server version 7.0+.
     *
     *
     * @return {@link AerospikeExp} integer value memory size of the record.
     */
    export const memorySize: _metaExp;
    /**
     * Create expression that returns the record size. This expression usually evaluates
     * quickly because record meta data is cached in memory.
     * Requires server version 7.0+. This expression replaces {@link deviceSize} and
     * {@link memorySize} since those older expressions are equivalent on server version 7.0+.
     *
     *
     * @return {@link AerospikeExp} integer value size of the record in Megabytes.
     */
    export const recordSize: _metaExp;
    /**
     * Create expression that returns record digest modulo as integer.
     *
     *
     * @param mod - Divisor used to divide the digest to get a remainder.
     * @return integer value Value in range 0 and mod (exclusive).
     */
    export const digestModulo: (mod: number) => AerospikeExp;

    /**
     * Create equal (==) expression.
     *
     *
     * @param left - left expression in comparison.
     * @param right - right expression in comparison.
     * @return boolean value
     */
    export const eq: _cmpExp;
    /**
     * Create not equal (!=) expression.
     *
     *
     * @param left - left expression in comparison.
     * @param right - right expression in comparison.
     * @return boolean value
     */
    export const ne: _cmpExp;
    /**
     * Create a greater than (>) expression.
     *
     *
     * @param left - left expression in comparison.
     * @param right - right expression in comparison.
     * @return boolean value
     */
    export const gt: _cmpExp;
    /**
     * Create a greater than or equals (>=) expression.
     *
     *
     * @param {number} left left expression in comparison.
     * @param {number} right right expression in comparison.
     * @return {@link AerospikeExp} - boolean value
     */
    export const ge: _cmpExp;
    /**
     * Create a less than (<) expression.
     *
     *
     * @param {number} left left expression in comparison.
     * @param {number} right right expression in comparison.
     * @return {@link AerospikeExp} - boolean value
     */
    export const lt: _cmpExp;
    /**
     * Create a less than or equals (<=) expression.
     *
     *
     * @param {number} left left expression in comparison.
     * @param {number} right right expression in comparison.
     * @return {@link AerospikeExp} - boolean value
     */

    export const le: _cmpExp;
    /**
     * True if the value of the left expression is contained in the list given by the right
     * expression (by value). The right argument must evaluate to a list (for example
     * {@link exp.list}).
     *
     * @remarks Requires Aerospike Server 8.1.2 or later.
     * @param left - Value expression to test for membership.
     * @param right - Expression that evaluates to a list of values to search.
     * @return {@link AerospikeExp} - boolean value
     */
    export const inList: _cmpExp;
    /**
     * Return a list of keys from a map-valued subexpression.
     *
     * @remarks Requires Aerospike Server 8.1.2 or later.
     * @param map - Map-valued expression (e.g. {@link exp.binMap}, {@link exp.map}).
     * @return {@link AerospikeExp} - list value when used in an expression read context.
     */
    export const mapKeys: (map: AerospikeExp) => AerospikeExp;
    /**
     * Return a list of values from a map-valued subexpression.
     *
     * @remarks Requires Aerospike Server 8.1.2 or later.
     * @param map - Map-valued expression (e.g. {@link exp.binMap}, {@link exp.map}).
     * @return {@link AerospikeExp} - list value when used in an expression read context.
     */
    export const mapValues: (map: AerospikeExp) => AerospikeExp;
    /**
     * Create expression that performs a regex match on a string bin or value
     * expression.
     *
     *
     * @param {number} options POSIX regex flags defined in regex.h.
     * @param {string} regex POSIX regex string.
     * @param cmpStr String expression to compare against.
     * @return {@link AerospikeExp} - boolean value
     */
    export const cmpRegex: (options: regex, regex: string, cmpStr: AerospikeExp) => AerospikeExp;
    /**
     * Create a point within region or region contains point expression.
     *
     *
     * @param left - left expression in comparison.
     * @param right - right expression in comparison.
     * @return boolean value
     */
    export const cmpGeo: _cmpExp;
    /**
     * Create "not" (!) operator expression.
     *
     *
     * @param expr - Boolean expression to negate.
     * @return boolean value
     */
    export const not: (expr: AerospikeExp) => AerospikeExp;

    /**
     * Create "and" (&&) operator that applies to a variable number of expressions.
     *
     *
     * @param expr - Variable number of boolean expressions. Supports the spread operator.
     * @return boolean value
     */
    export const and: _VAExp;
    /**
     * Create "or" (||) operator that applies to a variable number of expressions.
     *
     *
     * @param expr - Variable number of boolean expressions. Supports the spread operator.
     * @return boolean value
     */
    export const or: _VAExp;
    /**
     * Create expression that returns true if only one of the expressions are true.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Variable number of boolean expressions. Supports the spread operator.
     * @return {@link AerospikeExp} - boolean value
     */
    export const exclusive: _VAExp;
    /**
     * Create "add" (+) operator that applies to a variable number of expressions.
     * Return the sum of all arguments.
     * All arguments must be the same type (integer or float).
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Variable number of integer or float expressions.  Supports the spread operator.
     * @return {@link AerospikeExp} integer or float value
     */
    export const add: _VAExp;
    /**
     * Create "subtract" (-) operator that applies to a variable number of expressions.
     * If only one argument is provided, return the negation of that argument.
     * Otherwise, return the sum of the 2nd to Nth argument subtracted from the 1st
     * argument. All arguments must resolve to the same type (integer or float).
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Variable number of integer or float expressions.  Supports the spread operator.
     * @return {@link AerospikeExp} integer or float value
     */
    export const sub: _VAExp;
    /**
     * Create "multiply" (*) operator that applies to a variable number of expressions.
     * Return the product of all arguments. If only one argument is supplied, return
     * that argument. All arguments must resolve to the same type (integer or float).
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Variable number of integer or float expressions.  Supports the spread operator.
     * @return {@link AerospikeExp} integer or float value
     */
    export const mul: _VAExp;
    /**
     * Create "divide" (/) operator that applies to a variable number of expressions.
     * If there is only one argument, returns the reciprocal for that argument.
     * Otherwise, return the first argument divided by the product of the rest.
     * All arguments must resolve to the same type (integer or float).
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Variable number of integer or float expressions.  Supports the spread operator.
     * @return {@link AerospikeExp} integer or float value
     */
    export const div: _VAExp;
    /**
     * Create "pow" operator that raises a "base" to the "exponent" power.
     * All arguments must resolve to floats.
     * Requires server version 5.6.0+.
     *
     *
     * @param base - Base value.
     * @param exponent - Exponent value.
     * @return {@link AerospikeExp} float value
     */
    export const pow: _powExp;
    /**
     * Create "log" operator for logarithm of "num" with base "base".
     * All arguments must resolve to floats.
     * Requires server version 5.6.0+.
     *
     *
     * @param num - Number.
     * @param base - Base value.
     * @return float value
     */
    export const log: _logExp;
    /**
     * Create "modulo" (%) operator that determines the remainder of "numerator"
     * divided by "denominator". All arguments must resolve to integers.
     * Requires server version 5.6.0+.
     *
     * @param expr - Number to apply modulo to.
     * @return integer value
     */
    export const mod: _VAExp;
    /**
     * Create operator that returns absolute value of a number.
     * All arguments must resolve to integer or float.
     * Requires server version 5.6.0+.
     *
     * @param expr - Number to calcuate absolute value from.
     * @return number value
     */
    export const abs: _VAExp;
    /**
     * Create expression that rounds a floating point number down to the closest integer value.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Floating point value to round down.
     * @return float-value
     */
    export const floor: _VAExp;
    /**
     * Create expression that rounds a floating point number up to the closest integer value.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Floating point value to round up.
     * @return integer-value
     */
    export const ceil: _VAExp;
    /**
     * Create expression that converts a float to an integer.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Integer to convert to a float
     * @return  float value
     */
    export const toInt: _VAExp;
    /**
     * Create expression that converts an integer to a float.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Integer to convert to a float
     * @return float value
     */
    export const toFloat: _VAExp;
    /**
     * Create integer "and" (&) operator that is applied to two or more integers.
     * All arguments must resolve to integers.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Variable number of integer expressions. Compatible with spread operator.
     * @return integer value
     */
    export const intAnd: _VAExp;
    /**
     * Create integer "or" (|) operator that is applied to two or more integers.
     * All arguments must resolve to integers.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Variable number of integer expressions. Compatible with spread operator.
     * @return integer value
     */
    export const intOr: _VAExp;
    /**
     * Create integer "xor" (^) operator that is applied to two or more integers.
     * All arguments must resolve to integers.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Variable number of integer expressions. Compatible with spread operator.
     * @return integer value
     */
    export const intXor: _VAExp;
    /**
     * Create integer "not" (~) operator.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Integer expression.
     * @return integer value
     */
    export const intNot: _VAExp;
    /**
     * Create integer "left shift" (<<) operator.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Integer expression.
     * @param shift - Number of bits to shift by.
     * @return integer value
     */
    export const intLshift: _shiftExp;
    /**
     * Create integer "logical right shift" (>>>) operator.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Integer expression.
     * @param shift - Number of bits to shift by.
     * @return integer value
     */
    export const intRshift: _shiftExp;
    /**
     * Create integer "arithmetic right shift" (>>) operator.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Integer expression.
     * @param  shift -  Number of bits to shift by.
     * @return integer value
     */
    export const intArshift: _shiftExp;
    /**
     * Create expression that returns count of integer bits that are set to 1.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - {@link AerospikeExp} integer
     * @return integer value
     */
    export const intCount: _VAExp;
    /**
     * Create expression that scans integer bits from left (most significant bit) to
     * right (least significant bit), looking for a search bit value. When the
     * search value is found, the index of that bit (where the most significant bit is
     * index 0) is returned. If "search" is true, the scan will search for the bit
     * value 1. If "search" is false it will search for bit value 0.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - {@link AerospikeExp} integer
     * @return integer value
     */
    export const intLscan: _VAExp;
    /**
     * Create expression that scans integer bits from right (least significant bit) to
     * left (most significant bit), looking for a search bit value. When the
     * search value is found, the index of that bit (where the most significant bit is
     * index 0) is returned. If "search" is true, the scan will search for the bit
     * value 1. If "search" is false it will search for bit value 0.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - {@link AerospikeExp} integer
     * @return integer value
     */
    export const intRscan: _VAExp;
    /**
     * Create expression that returns the minimum value in a variable number of expressions.
     * All arguments must be the same type (integer or float).
     * Requires server version 5.6.0+.
     *
     *
     * @param  expr - Variable number of integer or float expressions. Compatible with spread operator.
     * @return integer or float value
     */
    export const min: _VAExp;
    /**
     * Create expression that returns the maximum value in a variable number of expressions.
     * All arguments must be the same type (integer or float).
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Variable number of integer or float expressions.
     * @return integer or float value
     */
    export const max: _VAExp;
    /**
     * Conditionally select an expression from a variable number of expression pairs
     * followed by default expression action. Requires server version 5.6.0+.
     *
     *
     * @param expr - spread of expressions.
     * @return  first action expression where bool expression is true or action-default.
     */
    export const cond: _VAExp;
    /**
     * Define variables and expressions in scope.
     * Requires server version 5.6.0+.
     *
     *
     * @param expr - Variable number of expression def followed by a scoped
     *  expression. Supports the spread operator
     * @return result of scoped expression.
     */
    const letValue: _VAExp; // Your implementation
    export { letValue as let }; // Export as `let`
    /**
     * Assign variable to an expression that can be accessed later.
     * Requires server version 5.6.0+.
     *
     *
     * @param varName - Variable name.
     * @param  expr - The variable is set to the result of expr.
     * @return A variable name expression pair.
     */
    export const def: (varName: string, expr: AerospikeExp) => AerospikeExp;
    /**
     * Retrieve expression value from a variable.
     * Requires server version 5.6.0+.
     *
     *
     * @param varName - Variable name.
     * @return value stored in variable.
     */
    export const _var: (varName: string) => AerospikeExp;
    /**
     * Float expression loop variable.
     * Used in path expressions.
     *
     * @param varId - loop variable part.
     * @return loop variable expression.
     */
    export const loopVarFloat: (varId: exp.loopVarPart) => AerospikeExp;
    /**
     * Int expression loop variable.
     * Used in path expressions.
     *
     * @param varId - loop variable part.
     * @return loop variable expression.
     */
    export const loopVarInt: (varId: exp.loopVarPart) => AerospikeExp;
    /**
     * List expression loop variable.
     * Used in path expressions.
     *
     * @param varId - loop variable part.
     * @return loop variable expression.
     */
    export const loopVarList: (varId: exp.loopVarPart) => AerospikeExp;
    /**
     * Map expression loop variable.
     * Used in path expressions.
     *
     * @param varId - loop variable part.
     * @return loop variable expression.
     */
    export const loopVarMap: (varId: exp.loopVarPart) => AerospikeExp;
    /**
     * Str expression loop variable.
     * Used in path expressions.
     *
     * @param varId - loop variable part.
     * @return loop variable expression.
     */
    export const loopVarStr: (varId: exp.loopVarPart) => AerospikeExp;
    /**
     * Blob expression loop variable.
     * Used in path expressions.
     *
     * @param varId - loop variable part.
     * @return loop variable expression.
     */
    export const loopVarBlob: (varId: exp.loopVarPart) => AerospikeExp;
    /**
     * Bool expression loop variable.
     * Used in path expressions.
     *
     * @param varId - loop variable part.
     * @return loop variable expression.
     */
    export const loopVarBool: (varId: exp.loopVarPart) => AerospikeExp;
    /**
     * Nil expression loop variable.
     * Used in path expressions.
     *
     * @param varId - loop variable part.
     * @return loop variable expression.
     */
    export const loopVarNil: (varId: exp.loopVarPart) => AerospikeExp;
    /**
     * GeoJSON expression loop variable.
     * Used in path expressions.
     *
     * @param varId - loop variable part.
     * @return loop variable expression.
     */
    export const loopVarGeoJSON: (varId: exp.loopVarPart) => AerospikeExp;
    /**
     * HLL expression loop variable.
     * Used in path expressions.
     *
     * @param varId - loop variable part.
     * @return loop variable expression.
     */
    export const loopVarHLL: (varId: exp.loopVarPart) => AerospikeExp;

    /**
     * Path select expression.
     * Used in path expressions.
     *
     * 
     * @example <caption>Simple path select expression.</caption>
     *
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *    }
     * }
     * 
     * const Context = Aerospike.cdt.Context
     * const exp = Aerospike.exp
     * 
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * 
     * const bins = {
     *    floatList: [2.4, 4.8, 7.2]
     * }
     * 
     * ;(async () => {
     *    const client = await Aerospike.connect(config)
     *      
     *    await client.put(key, bins)
     * 
     *    const addAllChildren = new Context().addAllChildren()
     * 
     *    const selectByPath = exp.selectByPath(exp.binList('floatList'), exp.type.LIST, exp.pathSelectFlags.VALUE, addAllChildren)
     * 
     *    const ops = [
     *      exp.operations.read('floatList', selectByPath, exp.expReadFlags.DEFAULT)
     *    ]
     *
     *    const result = await client.operate(key, ops)
     *
     *    console.log(result.bins) // { floatList: [ 2.4, 4.8, 7.2 ] }
     * 
     *    await client.close()
     * 
     * })();
     * 
     * @param bin - bin name.
     * @param valueType - expression value type.
     * @param flags - path select flags.
     * @param ctx - CDT Context.
     * @return path select expression.
     */
    export const selectByPath: (bin: AerospikeExp, valueType: exp.type, flags: exp.pathSelectFlags, ctx: cdt.Context) => AerospikeExp;
    /**
     * Path modify expression.
     * Used in path expressions.
     *
     * @example <caption>Simple path modify expression.</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *    }
     * }
     * 
     * const Context = Aerospike.cdt.Context
     * const exp = Aerospike.exp
     * 
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * 
     * const bins = {
     *    floatList: [2.4, 4.8, 7.2]
     * }
     * 
     * ;(async () => {
     *    const client = await Aerospike.connect(config)
     *      
     *    await client.put(key, bins)
     * 
     *    const addAllChildren = new Context().addAllChildren()
     *    
     *    const modExpression = exp.mul(exp.loopVarFloat(exp.loopVarPart.VALUE), exp.float(3.7))
     * 
     *    const modifyByPath = exp.modifyByPath(exp.binList('floatList'), exp.type.LIST, modExpression, exp.pathModifyFlags.DEFAULT, addAllChildren)     
     * 
     * 
     *    const ops = [
     *      exp.operations.write('floatList', modifyByPath, exp.expWriteFlags.DEFAULT)
     *    ]
     *
     *    await client.operate(key, ops)
     * 
     *    const result = await client.get(key)
     *
     *    console.log(result.bins) // { floatList: [ 8.88, 17.76, 26.64 ] }
     * 
     *    await client.close()
     * 
     * })();
     * 
     * @param bin - bin name.
     * @param valueType - expression value type.
     * @param modExp - expression for modification.
     * @param flags - path modify flags.
     * @param ctx - CDT Context.
     * @return path modify expression.
     */
    export const modifyByPath: (bin: AerospikeExp, valueType: exp.type, modExp: AerospikeExp, flags: exp.pathModifyFlags, ctx: cdt.Context) => AerospikeExp;
    /**
     * Remove result expression.
     * Used primarily to remove the result of a path expression.
     *
     * 
     * @example <caption>Simple remove result expression.</caption>
     *
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *    }
     * }
     * 
     * const Context = Aerospike.cdt.Context
     * const exp = Aerospike.exp
     * 
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * 
     * const bins = {
     *    floatList: [2.4, 4.8, 7.2]
     * }
     * 
     * ;(async () => {
     *    const client = await Aerospike.connect(config)
     *      
     *    await client.put(key, bins)
     * 
     *    const addAllChildren = new Context().addAllChildren()
     * 
     *    const modExpression = exp.resultRemove() // deprecated!!
     *    const modExpression = exp.removeResult()
     *
     *    const modifyByPath = exp.modifyByPath(exp.binMap('floatList'), exp.type.LIST, modExpression, exp.pathModifyFlags.DEFAULT, addAllChildren)
     *     * 
     *    const ops = [
     *      exp.operations.write('floatList', modifyByPath, exp.expWriteFlags.DEFAULT)
     *    ]
     *
     *    await client.operate(key, ops)
     * 
     *    const result = await client.get(key)
     *
     *    console.log(result.bins) // { floatList: [ 2.4, 4.8, 7.2 ] }
     * 
     *    await client.close()
     * 
     * })();
     * 
     * @return result remove expression.
     */
    export const removeResult: () => AerospikeExp;
    export const resultRemove: () => AerospikeExp;
}
/**
 * @remarks This module provides functions to easily define operations to
 * be performed on a record via the {@link Client#operate} command.
 *
 * @see {@link Client#operate}
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 * const op = Aerospike.operations
 * const key = new Aerospike.Key('test', 'demo', 'mykey1')
 * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
 * var config = {
 *   hosts: '192.168.33.10:3000',
 *   // Timeouts disabled, latency dependent on server location. Configure as needed.
 *   policies: {
 *     operate : new Aerospike.OperatePolicy({socketTimeout : 0, totalTimeout : 0}),
 *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
 *   }
 * }
 * var ops = [
 *   op.append('a', 'xyz'),
 *   op.incr('b', 10),
 *   op.read('b')
 * ]
 *
 * Aerospike.connect(config, (error, client) => {
 *   if (error) throw error
 *   client.put(key, { a: 'abc', b: 42 }, (error) => {
 *     if (error) throw error
 *     client.operate(key, ops, (error, record) => {
 *       if (error) throw error
 *       console.log(record.bins) // => { b: 52 }
 *       client.close()
 *     })
 *   })
 * })
 */
export namespace operations {
    /**
     * operations~Operation
     * @protected
     * Base class for all operations executed with the {@link
     * Client#operate} command.
     *
     * Operations can be created using the methods in one of the following modules:
     * * {@link operations} - General operations on all types.
     * * {@link lists} - Operations on CDT List values.
     * * {@link maps} - Operations on CDT Map values.
     * * {@link bitwise} - Operations on Bytes values.
     *
     */
    export class Operation {
        /**
         * Code which determines the operations to be performed on the bins of a record.
         */
        public op: ScalarOperations;
        /**
         * The bin the operation will be performed on.
         */
        public bin: string;
        /**
         * Value used in the operation.
         */
        public value?: AerospikeBinValue;
        /**
         * The time-to-live (expiration) of the record in seconds.
         *
         * There are also special values that can be set in the record ttl:
         * <ul>
         * <li> {@link ttl.NAMESPACE_DEFAULT}: Use the server default ttl from the namespace.</li>
         * <li>{@link ttl.NEVER_EXPIRE}: Do not expire the record.</li>
         * <li> {@link ttl.DONT_UPDATE}: Keep the existing record ttl when the record is updated.</li>
         * <li> {@link ttl.CLIENT_DEFAULT}: Use the default client ttl in as_policy_operate.</li>
         * </ul>
         */
        public ttl?: number;
     }
    /**
     * Read the value of the bin.
     *
     * @param bin - The name of the bin.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function read(bin: string): Operation;
    /**
     * Update the value of the bin.
     *
     * @param bin - The name of the bin.
     * @param value - The value to set the bin to.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function write(bin: string, value: AerospikeBinValue): Operation;
    /**
     * Increment the value of the bin by the given value.
     *
     * @remarks The bin must contain either an Integer or a Double, and the
     * value must be of the same type.
     *
     * @param bin - The name of the bin.
     * @param value - The <code>number</code>|{@link Double} value to increment the bin by.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function add(bin: string, value: number | Double): Operation;
    /**
     * Alias for the {@link operations.add} operation.
     */
    export function incr(bin: string, value: number | Double): Operation;
    /**
     * Append the value to the bin.
     *
     * @remarks The bin must contain either String or a Byte Array, and the
     * value must be of the same type.
     *
     * @param bin - The name of the bin.
     * @param value - The value to append to the bin.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function append(bin: string, value: string | Buffer): Operation;
    /**
     * Prepend the value to the bin.
     *
     * @remarks The bin must contain either String or a Byte Array, and the
     * value must be of the same type.
     *
     * @param bin - The name of the bin.
     * @param value - The value to prepend to the bin.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function prepend(bin: string, value: string | Buffer): Operation;
    /**
     * Update the TTL (time-to-live) for a record.
     *
     * @remarks If the optional `ttl` parameter is not specified, the server
     * will reset the record's TTL value to the default TTL value for the
     * namespace.
     *
     * @param ttl - The new relative TTL to set for the record, when it is touched. Default is {@link ttl.NAMESPACE_DEFAULT}
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @see {@link !ttl} for "special" TTL values.
     */
    export function touch(ttl: number): Operation;
    /**
     * Path select operation.
     * Used in path expressions.
     *
     * @example <caption>Simple path select operation.</caption>
     *
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *    }
     * }
     * 
     * const Context = Aerospike.cdt.Context
     * const exp = Aerospike.exp
     * const op = Aerospike.operations
     * 
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * 
     * const bins = {
     *    floatList: [2.4, 4.8, 7.2]
     * }
     * 
     * ;(async () => {
     *    const client = await Aerospike.connect(config)
     *      
     *    await client.put(key, bins)
     * 
     *    const addAllChildren = new Context().addAllChildren()
     * 
     * 
     *    const ops = [
     *      op.selectByPath('floatList', exp.pathSelectFlags.VALUE, addAllChildren)
     *    ]
     *
     *    const result = await client.operate(key, ops)
     *
     *
     *    console.log(result.bins) // { floatList: [ 2.4, 4.8, 7.2 ] }
     * 
     *    await client.close()
     * 
     * })();
     * 
     * 
     * @param bin - bin name.
     * @param context - CDT Context.
     * @param flags - path select flags.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function selectByPath(bin: string, flags: exp.pathSelectFlags, context: cdt.Context): Operation;
    /**
     * Path modify operation.
     * Used in path expressions.
     *
     * @example <caption>Simple path modify expression.</caption>
     *
     * const Aerospike = require('aerospike')
     *
     * // INSERT HOSTNAME AND PORT NUMBER OF AEROSPIKE SERVER NODE HERE!
     * var config = {
     *   hosts: '192.168.33.10:3000',
     *   // Timeouts disabled, latency dependent on server location. Configure as needed.
     *   policies: {
     *     write : new Aerospike.WritePolicy({socketTimeout : 0, totalTimeout : 0}),
     *    }
     * }
     * 
     * const Context = Aerospike.cdt.Context
     * const exp = Aerospike.exp
     * const op = Aerospike.operations
     * 
     * const key = new Aerospike.Key('test', 'demo', 'mykey1')
     * 
     * const bins = {
     *    floatList: [2.4, 4.8, 7.2]
     * }
     * 
     * ;(async () => {
     *    const client = await Aerospike.connect(config)
     *      
     *    await client.put(key, bins)
     * 
     *    const addAllChildren = new Context().addAllChildren()
     *    
     *    const modExpression = exp.mul(exp.loopVarFloat(exp.loopVarPart.VALUE), exp.float(3.7)) 
     * 
     *    const ops = [
     *      op.modifyByPath('floatList', modExpression, exp.pathModifyFlags.DEFAULT, addAllChildren)
     *    ]
     *
     *    await client.operate(key, ops)
     *
     *    const result = await client.get(key)
     *
     *    console.log(result.bins) // { floatList: [ 8.88, 17.76, 26.64 ] }
     * 
     *    await client.close()
     * 
     * })();
     * 
     * 
     * @param bin - bin name.
     * @param context - CDT Context.
     * @param modExp - expression for modification.
     * @param flags - path modify flags.
     * @returns Operation that can be passed to the {@link Client#operate} command.
     */
    export function modifyByPath(bin: string, modExp: AerospikeExp, flags: exp.pathModifyFlags, context: cdt.Context): Operation;
    /**
     * Deletes the record.
     *
     * @remarks Returns true on success. Otherwise an error occurred.
     *
     * @returns Operation that can be passed to the {@link Client#operate} command.
     *
     * @since v3.14.0
     */
    function deleteOp(): Operation;
    export {deleteOp as delete}

}


/**
 * This namespace provides functions to create secondary index (SI) filter
 * predicates for use in query commands via the {@link Client#query} command.
 * For more info see: 
 * <a href="https://aerospike.com/docs/develop/learn/queries/secondary-index/#index-filters" title="Index Filter Documentation.">Index Filter Documentation/a>
 *
 * @see {@link Query}
 *
 * @example
 *
 * const Aerospike = require('aerospike')
 * const Context = Aerospike.cdt.Context
 *
 * Aerospike.connect().then(async (client) => {
 *   // find any records that have a recent location within 1000m radius of the specified coordinates
 *   let geoFilter = Aerospike.filter.geoWithinRadius('recent', 103.8, 1.305, 1000, Aerospike.indexType.LIST, new Context().addListIndex(0))
 *   let query = client.query('test', 'demo')
 *   query.where(geoFilter)
 *
 *   let results = await query.results()
 *   for (let record in results) {
 *     console.log(record.bins.recent)
 *   }
 *   client.close()
 * })
 */
export namespace filter {
    /**
     * For internal use only.
     */
    enum Predicates {
        EQUAL,
        RANGE
    }

    /**
     * Secondary Index filter predicate to limit the scope of a {@link Query}.
     *
     * Filter predicates must be instantiated using the methods in the {@link filter} namespace.
     */
    export class SindexFilterPredicate {
        protected constructor (
            predicate: Predicates,
            bin: string,
            dataType: indexDataType,
            indexType: indexType,
            props?: Record<string, AerospikeBinValue>
        );
        public predicate: Predicates;
        public bin?: string;
        public datatype: indexDataType;
        public type: indexType;
        public indexName?: string;
        public exp?: AerospikeExp | string;
    }

    /**
     * Filter predicated returned by {@link contains} and {@link equal} for use in Secondary Index queries.
     */
    class EqualPredicate extends SindexFilterPredicate {
        constructor(bin: string | null, value: string | number, dataType: indexDataType, indexType: indexType);
        public val: string | number;
    }

    /**
     * Filter predicate returned by {@link contains} and {@link equal} for use in Secondary Index queries.
     */
    class RangePredicate extends SindexFilterPredicate {
        constructor(bin: string | null, min: number, max: number, dataType: indexDataType, indexType: indexType);
        public min: number;
        public max: number;
    }
    /**
     * Filter predicate returned by {@link range} for use in Secondary Index queries.
     */
    class GeoPredicate extends SindexFilterPredicate {
        constructor (bin: string | null, value: GeoJSON, indexType: indexType);
        public val: GeoJSON;
    }

    /**
     * Filter for list/map membership.
     *
     * The filter matches records with a bin that has a list or map
     * value that contain the given string or integer.
     *
     * @param bin - The name of the bin.
     * @param value - The value that should be a member of the
     * list or map in the bin.
     * @param indexType - One of {@link !indexType},
     * i.e. LIST, MAPVALUES or MAPKEYS.
     * @param ctx - The {@link cdt.Context} of the index.
     *
     * @returns Secondary Index filter predicate, that can be applied to queries using {@link Query#where}.
     *
     * @since v2.0
     */
    export function contains(bin: string | null, value: AerospikeBinValue, indexType?: indexType, ctx?: cdt.Context): filter.EqualPredicate;
    /**
     * String/integer/blob equality filter.
     *
     * The filter matches records with a bin that matches a specified
     * string or integer value.
     *
     * @param {string} bin - The name of the bin.
     * @param {string} value - The filter value.
     * @param ctx - The {@link cdt.Context} of the index.
     * @returns Secondary Index filter predicate, that can be applied to queries using {@link Query#where}.
     */
    export function equal(bin: string | null, value: AerospikeBinValue, ctx?: cdt.Context): filter.EqualPredicate;
    /**
     * Geospatial filter that matches points within a given GeoJSON
     * region.
     *
     * Depending on the index type, the filter will match GeoJSON
     * values contained in list or map values as well (requires Aerospike server
     * version >= 3.8).
     *
     * @param bin - The name of the bin.
     * @param value - GeoJSON region value.
     * @param indexType - One of {@link !indexType},
     * i.e. LIST, MAPVALUES or MAPKEYS.
     * @param ctx - The {@link cdt.Context} of the index.
     *
     * @returns Secondary Index filter predicate, that can be applied to queries using {@link Query#where}.
     *
     * @since v2.0
     */
    export function geoWithinGeoJSONRegion(bin: string | null, value: GeoJSON | GeoJSONType, indexType?: indexType, ctx?: cdt.Context): filter.GeoPredicate;
    /**
     * Geospatial filter that matches regions that contain a given GeoJSON point.
     *
     * Depending on the index type, the filter will match GeoJSON
     * regions within list or map values as well (requires server
     * >= 3.8).
     *
     * @param bin - The name of the bin.
     * @param value - GeoJSON point value.
     * @param indexType - One of {@link !indexType},
     * i.e. LIST, MAPVALUES or MAPKEYS.
     * @param {Object} ctx - The {@link cdt.Context} of the index.
     *
     * @returns Secondary Index filter predicate, that can be applied to queries using {@link Query#where}.
     *
     * @since v2.0
     */
    export function geoContainsGeoJSONPoint(bin: string | null, value: GeoJSON | GeoJSONType, indexType?: indexType, ctx?: cdt.Context): filter.GeoPredicate;
    /**
     * Geospatial filter that matches points within a radius from a given point.
     *
     * Depending on the index type, the filter will match GeoJSON
     * values contained in list or map values as well (requires Aerospike server
     * version >= 3.8).
     *
     * @param bin - The name of the bin.
     * @param lng - Longitude of the center point.
     * @param lat - Latitude of the center point.
     * @param radius - Radius in meters.
     * @param indexType - One of {@link !indexType},
     * i.e. LIST, MAPVALUES or MAPKEYS.
     * @param ctx - The {@link cdt.Context} of the index.
     *
     * @returns Secondary Index filter predicate, that can be applied to queries using {@link Query#where}.
     *
     * @since v2.0
     */
    export function geoWithinRadius(bin: string | null, lng: number, lat: number, radius: number, indexType?: indexType, ctx?: cdt.Context): filter.GeoPredicate;
    /**
     * Geospatial filter that matches regions that contain a given lng/lat coordinate.
     *
     * Depending on the index type, the filter will match GeoJSON
     * regions within list or map values as well (requires server
     * >= 3.8).
     *
     * @param bin - The name of the bin.
     * @param lng - Longitude of the point.
     * @param lat - Latitude of the point.
     * @param indexType - One of {@link !indexType},
     * i.e. LIST, MAPVALUES or MAPKEYS.
     * @param ctx - The {@link cdt.Context} of the index.
     *
     * @returns Secondary Index filter predicate, that can be applied to queries using {@link Query#where}.
     *
     * @since v2.0
     */
    export function geoContainsPoint(bin: string | null, lng: number, lat: number, indexType?: indexType, ctx?: cdt.Context): filter.GeoPredicate;
    /**
     * Integer range filter.
     *
     * The filter matches records with a bin value in the given
     * integer range. The filter can also be used to match for integer values
     * within the given range that are contained with a list or map by specifying
     * the appropriate index type.
     *
     * @param bin - The name of the bin.
     * @param min - Lower end of the range (inclusive).
     * @param max - Upper end of the range (inclusive).
     * @param indexType - One of {@link !indexType},
     * i.e. LIST, MAPVALUES or MAPKEYS.
     * @param ctx - The {@link cdt.Context} of the index.
     *
     * @returns Secondary Index filter predicate, that can be applied to queries using {@link Query#where}.
     */
    export function range(bin: string | null, min: number, max: number, indexType?: indexType, ctx?: cdt.Context): filter.RangePredicate;
}

/**
 * Database operation error codes.
 * 
 * @see {@link Query}
 * 
 * Status codes used as return values as AerospikeErro.code values.
 * 
 * See the table below to match each status code with its corresponding status.
 * 
 * | Status                                            | Status (without prefix)                 | Status Code |
 * |---------------------------------------------------|-----------------------------------------|-------------|
 * | {@link AEROSPIKE_ERR_ALTERNATE_ADDRESS_MISSING}   | {@link ERR_ALTERNATE_ADDRESS_MISSING}   |    -28      |
 * | {@link AEROSPIKE_ERR_SEED_DISCOVERY_FAILED}       | {@link ERR_SEED_DISCOVERY_FAILED}       |    -27      |
 * | {@link AEROSPIKE_ERR_TRANSLATION_COLLISION}       | {@link ERR_TRANSLATION_COLLISION}       |    -26      |
 * | {@link AEROSPIKE_ERR_TRANSLATION_MISS}            | {@link ERR_TRANSLATION_MISS}            |    -25      |
 * | {@link AEROSPIKE_METRICS_CONFLICT}                | {@link METRICS_CONFLICT}                |    -20      |
 * | {@link AEROSPIKE_TXN_ALREADY_ABORTED}             | {@link TXN_ALREADY_ABORTED}             |    -19      |
 * | {@link AEROSPIKE_TXN_ALREADY_COMMITTED}           | {@link TXN_ALREADY_COMMITTED}           |    -18      |
 * | {@link AEROSPIKE_TXN_FAILED}                      | {@link TXN_FAILED}                      |    -17      |
 * | {@link AEROSPIKE_BATCH_FAILED}                    | {@link BATCH_FAILED}                    |    -16      |
 * | {@link AEROSPIKE_NO_RESPONSE}                     | {@link NO_RESPONSE}                     |    -15      |
 * | {@link AEROSPIKE_MAX_ERROR_RATE}                  | {@link MAX_ERROR_RATE}                  |    -14      |
 * | {@link AEROSPIKE_USE_NORMAL_RETRY}                | {@link USE_NORMAL_RETRY}                |    -13      |
 * | {@link AEROSPIKE_ERR_MAX_RETRIES_EXCEEDED}        | {@link ERR_MAX_RETRIES_EXCEEDED}        |    -12      |
 * | {@link AEROSPIKE_ERR_ASYNC_QUEUE_FULL}            | {@link ERR_ASYNC_QUEUE_FULL}            |    -11      |
 * | {@link AEROSPIKE_ERR_CONNECTION}                  | {@link ERR_CONNECTION}                  |    -10      |
 * | {@link AEROSPIKE_ERR_TLS_ERROR}                   | {@link ERR_TLS_ERROR}                   |     -9      |
 * | {@link AEROSPIKE_ERR_INVALID_NODE}                | {@link ERR_INVALID_NODE}                |     -8      |
 * | {@link AEROSPIKE_ERR_NO_MORE_CONNECTIONS}         | {@link ERR_NO_MORE_CONNECTIONS}         |     -7      |
 * | {@link AEROSPIKE_ERR_ASYNC_CONNECTION}            | {@link ERR_ASYNC_CONNECTION}            |     -6      |
 * | {@link AEROSPIKE_ERR_CLIENT_ABORT}                | {@link ERR_CLIENT_ABORT}                |     -5      |
 * | {@link AEROSPIKE_ERR_INVALID_HOST}                | {@link ERR_INVALID_HOST}                |     -4      |
 * | {@link AEROSPIKE_NO_MORE_RECORDS}                 | {@link NO_MORE_RECORDS}                 |     -3      |
 * | {@link AEROSPIKE_ERR_PARAM}                       | {@link ERR_PARAM}                       |     -2      |
 * | {@link AEROSPIKE_ERR_CLIENT}                      | {@link ERR_CLIENT}                      |     -1      |
 * | {@link AEROSPIKE_OK}                              | {@link OK}                              |      0      |
 * | {@link AEROSPIKE_ERR_SERVER}                      | {@link ERR_SERVER}                      |      1      |
 * | {@link AEROSPIKE_ERR_RECORD_NOT_FOUND}            | {@link ERR_RECORD_NOT_FOUND}            |      2      |
 * | {@link AEROSPIKE_ERR_RECORD_GENERATION}           | {@link ERR_RECORD_GENERATION}           |      3      |
 * | {@link AEROSPIKE_ERR_REQUEST_INVALID}             | {@link ERR_REQUEST_INVALID}             |      4      |
 * | {@link AEROSPIKE_ERR_RECORD_EXISTS}               | {@link ERR_RECORD_EXISTS}               |      5      |
 * | {@link AEROSPIKE_ERR_BIN_EXISTS}                  | {@link ERR_BIN_EXISTS}                  |      6      |
 * | {@link AEROSPIKE_ERR_CLUSTER_CHANGE}              | {@link ERR_CLUSTER_CHANGE}              |      7      |
 * | {@link AEROSPIKE_ERR_SERVER_FULL}                 | {@link ERR_SERVER_FULL}                 |      8      |
 * | {@link AEROSPIKE_ERR_TIMEOUT}                     | {@link ERR_TIMEOUT}                     |      9      |
 * | {@link AEROSPIKE_ERR_ALWAYS_FORBIDDEN}            | {@link ERR_ALWAYS_FORBIDDEN}            |     10      |
 * | {@link AEROSPIKE_ERR_CLUSTER}                     | {@link ERR_CLUSTER}                     |     11      |
 * | {@link AEROSPIKE_ERR_BIN_INCOMPATIBLE_TYPE}       | {@link ERR_BIN_INCOMPATIBLE_TYPE}       |     12      |
 * | {@link AEROSPIKE_ERR_RECORD_TOO_BIG}              | {@link ERR_RECORD_TOO_BIG}              |     13      |
 * | {@link AEROSPIKE_ERR_RECORD_BUSY}                 | {@link ERR_RECORD_BUSY}                 |     14      |
 * | {@link AEROSPIKE_ERR_SCAN_ABORTED}                | {@link ERR_SCAN_ABORTED}                |     15      |
 * | {@link AEROSPIKE_ERR_UNSUPPORTED_FEATURE}         | {@link ERR_UNSUPPORTED_FEATURE}         |     16      |
 * | {@link AEROSPIKE_ERR_BIN_NOT_FOUND}               | {@link ERR_BIN_NOT_FOUND}               |     17      |
 * | {@link AEROSPIKE_ERR_DEVICE_OVERLOAD}             | {@link ERR_DEVICE_OVERLOAD}             |     18      |
 * | {@link AEROSPIKE_ERR_RECORD_KEY_MISMATCH}         | {@link ERR_RECORD_KEY_MISMATCH}         |     19      |
 * | {@link AEROSPIKE_ERR_NAMESPACE_NOT_FOUND}         | {@link ERR_NAMESPACE_NOT_FOUND}         |     20      |
 * | {@link AEROSPIKE_ERR_BIN_NAME}                    | {@link ERR_BIN_NAME}                    |     21      |
 * | {@link AEROSPIKE_ERR_FAIL_FORBIDDEN}              | {@link ERR_FAIL_FORBIDDEN}              |     22      |
 * | {@link AEROSPIKE_ERR_FAIL_ELEMENT_NOT_FOUND}      | {@link ERR_FAIL_ELEMENT_NOT_FOUND}      |     23      |
 * | {@link AEROSPIKE_ERR_FAIL_ELEMENT_EXISTS}         | {@link ERR_FAIL_ELEMENT_EXISTS}         |     24      |
 * | {@link AEROSPIKE_ERR_ENTERPRISE_ONLY}             | {@link ERR_ENTERPRISE_ONLY}             |     25      |
 * | {@link AEROSPIKE_ERR_OP_NOT_APPLICABLE}           | {@link ERR_OP_NOT_APPLICABLE}           |     26      |
 * | {@link AEROSPIKE_FILTERED_OUT}                    | {@link FILTERED_OUT}                    |     27      |
 * | {@link AEROSPIKE_LOST_CONFLICT}                   | {@link LOST_CONFLICT}                   |     28      |
 * | {@link AEROSPIKE_XDR_KEY_BUSY}                    | {@link XDR_KEY_BUSY}                    |     32      |
 * | {@link AEROSPIKE_QUERY_END}                       | {@link QUERY_END}                       |     50      |
 * | {@link AEROSPIKE_SECURITY_NOT_SUPPORTED}          | {@link SECURITY_NOT_SUPPORTED}          |     51      |
 * | {@link AEROSPIKE_SECURITY_NOT_ENABLED}            | {@link SECURITY_NOT_ENABLED}            |     52      |
 * | {@link AEROSPIKE_SECURITY_SCHEME_NOT_SUPPORTED}   | {@link SECURITY_SCHEME_NOT_SUPPORTED}   |     53      |
 * | {@link AEROSPIKE_INVALID_COMMAND}                 | {@link INVALID_COMMAND}                 |     54      |
 * | {@link AEROSPIKE_INVALID_FIELD}                   | {@link INVALID_FIELD}                   |     55      |
 * | {@link AEROSPIKE_ILLEGAL_STATE}                   | {@link ILLEGAL_STATE}                   |     56      |
 * | {@link AEROSPIKE_INVALID_USER}                    | {@link INVALID_USER}                    |     60      |
 * | {@link AEROSPIKE_USER_ALREADY_EXISTS}             | {@link USER_ALREADY_EXISTS}             |     61      |
 * | {@link AEROSPIKE_INVALID_PASSWORD}                | {@link INVALID_PASSWORD}                |     62      |
 * | {@link AEROSPIKE_EXPIRED_PASSWORD}                | {@link EXPIRED_PASSWORD}                |     63      |
 * | {@link AEROSPIKE_FORBIDDEN_PASSWORD}              | {@link FORBIDDEN_PASSWORD}              |     64      |
 * | {@link AEROSPIKE_INVALID_CREDENTIAL}              | {@link INVALID_CREDENTIAL}              |     65      |
 * | {@link AEROSPIKE_EXPIRED_SESSION}                 | {@link EXPIRED_SESSION}                 |     66      |
 * | {@link AEROSPIKE_INVALID_ROLE}                    | {@link INVALID_ROLE}                    |     70      |
 * | {@link AEROSPIKE_ROLE_ALREADY_EXISTS}             | {@link ROLE_ALREADY_EXISTS}             |     71      |
 * | {@link AEROSPIKE_INVALID_PRIVILEGE}               | {@link INVALID_PRIVILEGE}               |     72      |
 * | {@link AEROSPIKE_INVALID_WHITELIST}               | {@link INVALID_WHITELIST}               |     73      |
 * | {@link AEROSPIKE_QUOTAS_NOT_ENABLED}              | {@link QUOTAS_NOT_ENABLED}              |     74      |
 * | {@link AEROSPIKE_INVALID_QUOTA}                   | {@link INVALID_QUOTA}                   |     75      |
 * | {@link AEROSPIKE_NOT_AUTHENTICATED}               | {@link NOT_AUTHENTICATED}               |     80      |
 * | {@link AEROSPIKE_ROLE_VIOLATION}                  | {@link ROLE_VIOLATION}                  |     81      |
 * | {@link AEROSPIKE_NOT_WHITELISTED}                 | {@link NOT_WHITELISTED}                 |     82      |
 * | {@link AEROSPIKE_QUOTA_EXCEEDED}                  | {@link QUOTA_EXCEEDED}                  |     83      |
 * | {@link AEROSPIKE_ERR_UDF}                         | {@link ERR_UDF}                         |    100      |
 * | {@link AEROSPIKE_MRT_BLOCKED}                     | {@link MRT_BLOCKED}                     |    120      |
 * | {@link AEROSPIKE_MRT_VERSION_MISMATCH}            | {@link MRT_VERSION_MISMATCH}            |    121      |
 * | {@link AEROSPIKE_MRT_EXPIRED}                     | {@link MRT_EXPIRED}                     |    122      |
 * | {@link AEROSPIKE_MRT_TOO_MANY_WRITES}             | {@link MRT_TOO_MANY_WRITES}             |    123      |
 * | {@link AEROSPIKE_MRT_COMMITTED}                   | {@link MRT_COMMITTED}                   |    124      |
 * | {@link AEROSPIKE_MRT_ABORTED}                     | {@link MRT_ABORTED}                     |    125      |
 * | {@link AEROSPIKE_MRT_ALREADY_LOCKED}              | {@link MRT_ALREADY_LOCKED}              |    126      |
 * | {@link AEROSPIKE_MRT_MONITOR_EXISTS}              | {@link MRT_MONITOR_EXISTS}              |    127      |
 * | {@link AEROSPIKE_ERR_BATCH_DISABLED}              | {@link ERR_BATCH_DISABLED}              |    150      |
 * | {@link AEROSPIKE_ERR_BATCH_MAX_REQUESTS_EXCEEDED} | {@link ERR_BATCH_MAX_REQUESTS_EXCEEDED} |    151      |
 * | {@link AEROSPIKE_ERR_BATCH_QUEUES_FULL}           | {@link ERR_BATCH_QUEUES_FULL}           |    152      |
 * | {@link AEROSPIKE_ERR_GEO_INVALID_GEOJSON}         | {@link ERR_GEO_INVALID_GEOJSON}         |    160      |
 * | {@link AEROSPIKE_ERR_INDEX_FOUND}                 | {@link ERR_INDEX_FOUND}                 |    200      |
 * | {@link AEROSPIKE_ERR_INDEX_NOT_FOUND}             | {@link ERR_INDEX_NOT_FOUND}             |    201      |
 * | {@link AEROSPIKE_ERR_INDEX_OOM}                   | {@link ERR_INDEX_OOM}                   |    202      |
 * | {@link AEROSPIKE_ERR_INDEX_NOT_READABLE}          | {@link ERR_INDEX_NOT_READABLE}          |    203      |
 * | {@link AEROSPIKE_ERR_INDEX}                       | {@link ERR_INDEX}                       |    204      |
 * | {@link AEROSPIKE_ERR_INDEX_NAME_MAXLEN}           | {@link ERR_INDEX_NAME_MAXLEN}           |    205      |
 * | {@link AEROSPIKE_ERR_INDEX_MAXCOUNT}              | {@link ERR_INDEX_MAXCOUNT}              |    206      |
 * | {@link AEROSPIKE_ERR_QUERY_ABORTED}               | {@link ERR_QUERY_ABORTED}               |    210      |
 * | {@link AEROSPIKE_ERR_QUERY_QUEUE_FULL}            | {@link ERR_QUERY_QUEUE_FULL}            |    211      |
 * | {@link AEROSPIKE_ERR_QUERY_TIMEOUT}               | {@link ERR_QUERY_TIMEOUT}               |    212      |
 * | {@link AEROSPIKE_ERR_QUERY}                       | {@link ERR_QUERY}                       |    213      |
 * | {@link AEROSPIKE_ERR_UDF_NOT_FOUND}               | {@link ERR_UDF_NOT_FOUND}               |   1301      |
 * | {@link AEROSPIKE_ERR_LUA_FILE_NOT_FOUND}          | {@link ERR_LUA_FILE_NOT_FOUND}          |   1302      |
 */
declare namespace statusNamespace {
    /**
     * {@link Config.useAlternateAccessAddress} is on and a node has no
     * alternate access address.
     */
    export const AEROSPIKE_ERR_ALTERNATE_ADDRESS_MISSING = -28;
    /**
     * {@link Config.useAlternateAccessAddress} is on and a node has no
     * alternate access address.
     */
    export const ERR_ALTERNATE_ADDRESS_MISSING = -28;
    /**
     * The seed provider failed or returned no hosts at connect, and no
     * configured seed host is left.
     */
    export const AEROSPIKE_ERR_SEED_DISCOVERY_FAILED = -27;
    /**
     * The seed provider failed or returned no hosts at connect, and no
     * configured seed host is left.
     */
    export const ERR_SEED_DISCOVERY_FAILED = -27;
    /**
     * A node has no address of its own: each of its addresses is used by
     * another node, or two nodes answer at one host and port.
     */
    export const AEROSPIKE_ERR_TRANSLATION_COLLISION = -26;
    /**
     * A node has no address of its own: each of its addresses is used by
     * another node, or two nodes answer at one host and port.
     */
    export const ERR_TRANSLATION_COLLISION = -26;
    /**
     * Address translation did not map an advertised address.
     */
    export const AEROSPIKE_ERR_TRANSLATION_MISS = -25;
    /**
     * Address translation did not map an advertised address.
     */
    export const ERR_TRANSLATION_MISS = -25;
    /**
     * There is a conflict between metrics enable/disable and dynamic configuration metrics.
     */
    export const AEROSPIKE_METRICS_CONFLICT = -20;
    /**
     * There is a conflict between metrics enable/disable and dynamic configuration metrics.
     */
    export const METRICS_CONFLICT = -20;
    /**
     * Transaction commit called, but the transaction was already aborted.
     */
    export const AEROSPIKE_TXN_ALREADY_ABORTED = -19;
    /**
     * Transaction commit called, but the transaction was already aborted.
     */
    export const TXN_ALREADY_ABORTED = -19;
    /**
     * Transaction abort called, but the transaction was already committed.
     */
    export const AEROSPIKE_TXN_ALREADY_COMMITTED = -18;
    /**
     * Transaction abort called, but the transaction was already committed.
     */
    export const TXN_ALREADY_COMMITTED = -18;
    /**
     * Transaction failed.
     */
    export const AEROSPIKE_TXN_FAILED = -17;
    /**
     * Transaction failed.
     */
    export const TXN_FAILED = -17;
    /**
     * One or more keys failed in a batch.
     */
    export const AEROSPIKE_BATCH_FAILED = -16;
    /**
     * One or more keys failed in a batch.
     */
    export const BATCH_FAILED = -16;
    /**
     * No response received from server.
     */
    export const AEROSPIKE_NO_RESPONSE = -15;
    /**
     * No response received from server.
     */
    export const NO_RESPONSE = -15;
    /**
     * Max errors limit reached.
     */
    export const AEROSPIKE_MAX_ERROR_RATE = -14;
    /**
     * Max errors limit reached.
     */
    export const MAX_ERROR_RATE = -14;
    /**
     * Abort split batch retry and use normal node retry instead.
     * Used internally and should not be returned to user.
     */
    export const AEROSPIKE_USE_NORMAL_RETRY = -13;
    /**
     * Abort split batch retry and use normal node retry instead.
     * Used internally and should not be returned to user.
     */
    export const USE_NORMAL_RETRY = -13;
    /**
     * Max retries limit reached.
     */
    export const AEROSPIKE_ERR_MAX_RETRIES_EXCEEDED = -12;
    /**
     * Max retries limit reached.
     */
    export const ERR_MAX_RETRIES_EXCEEDED = -12;
    /**
     * Async command delay queue is full.
     */
    export const AEROSPIKE_ERR_ASYNC_QUEUE_FULL = -11;
    /**
     * Async command delay queue is full.
     */
    export const ERR_ASYNC_QUEUE_FULL = -11;
    /**
     * Synchronous connection error.
     */
    export const AEROSPIKE_ERR_CONNECTION = -10;
    /**
     * Synchronous connection error.
     */
    export const ERR_CONNECTION = -10;
    /**
     * TLS related error
     */
    export const AEROSPIKE_ERR_TLS_ERROR = -9;
    /**
     * TLS related error
     */
    export const ERR_TLS_ERROR = -9;
    /**
     * Node invalid or could not be found.
     */
    export const AEROSPIKE_ERR_INVALID_NODE = -8;
    /**
     * Node invalid or could not be found.
     */
    export const ERR_INVALID_NODE = -8;
    /**
     * Asynchronous connection error.
     */
    export const AEROSPIKE_ERR_NO_MORE_CONNECTIONS = -7;
    /**
     * Asynchronous connection error.
     */
    export const ERR_NO_MORE_CONNECTIONS = -7;
    /**
     * Asynchronous connection error.
     */
    export const AEROSPIKE_ERR_ASYNC_CONNECTION = -6;
    /**
     * Asynchronous connection error.
     */
    export const ERR_ASYNC_CONNECTION = -6;
    /**
     * Query or scan was aborted in user's callback.
     */
    export const AEROSPIKE_ERR_CLIENT_ABORT = -5;
    /**
     * Query or scan was aborted in user's callback.
     */
    export const ERR_CLIENT_ABORT = -5;
    /**
     * Host name could not be found in DNS lookup.
     */
    export const AEROSPIKE_ERR_INVALID_HOST = -4;
    /**
     * Host name could not be found in DNS lookup.
     */
    export const ERR_INVALID_HOST = -4;
    /**
     * No more records available when parsing batch, scan or query records.
     */
    export const AEROSPIKE_NO_MORE_RECORDS = -3;
    /**
     * No more records available when parsing batch, scan or query records.
     */
    export const NO_MORE_RECORDS = -3;
    /**
     * Invalid client API parameter.
     */
    export const AEROSPIKE_ERR_PARAM = -2;
    /**
     * Invalid client API parameter.
     */
    export const ERR_PARAM = -2;
    /**
     * Generic client API usage error.
     */
    export const AEROSPIKE_ERR_CLIENT = -1;
    /**
     * Generic client API usage error.
     */
    export const ERR_CLIENT = -1;
    /**
     * Generic success.
     */
    export const AEROSPIKE_OK = 0;
    /**
     * Generic success.
     */
    export const OK = 0;
    /**
     * Generic error returned by server.
     */
    export const AEROSPIKE_ERR_SERVER = 1;
    /**
     * Generic error returned by server.
     */
    export const ERR_SERVER = 1;
    /**
     * Record does not exist in database. May be returned by read, or write
     * with policy AS_POLICY_EXISTS_UPDATE.
     */
    export const AEROSPIKE_ERR_RECORD_NOT_FOUND = 2;
    /**
     * Record does not exist in database. May be returned by read, or write
     * with policy AS_POLICY_EXISTS_UPDATE.
     */
    export const ERR_RECORD_NOT_FOUND = 2;
    /**
     * Generation of record in database does not satisfy write policy.
     */
    export const AEROSPIKE_ERR_RECORD_GENERATION = 3;
    /**
     * Generation of record in database does not satisfy write policy.
     */
    export const ERR_RECORD_GENERATION = 3;
    /**
     * Request protocol invalid, or invalid protocol field.
     */
    export const AEROSPIKE_ERR_REQUEST_INVALID = 4;
    /**
     * Request protocol invalid, or invalid protocol field.
     */
    export const ERR_REQUEST_INVALID = 4;
    /**
     * Record already exists. May be returned by write with policy
     * AS_POLICY_EXISTS_CREATE.
     */
    export const AEROSPIKE_ERR_RECORD_EXISTS = 5;
    /**
     * Record already exists. May be returned by write with policy
     * AS_POLICY_EXISTS_CREATE.
     */
    export const ERR_RECORD_EXISTS = 5;
    /**
     * Bin already exists on a create-only operation.
     */
    export const AEROSPIKE_ERR_BIN_EXISTS = 6;
    /**
     * Bin already exists on a create-only operation.
     */
    export const ERR_BIN_EXISTS = 6;
    /**
     * A cluster state change occurred during the request. This may also be
     * returned by scan operations with the fail_on_cluster_change flag set.
     */
    export const AEROSPIKE_ERR_CLUSTER_CHANGE = 7;
    /**
     * A cluster state change occurred during the request. This may also be
     * returned by scan operations with the fail_on_cluster_change flag set.
     */
    export const ERR_CLUSTER_CHANGE = 7;
    /**
     * The server node is running out of memory and/or storage device space
     * reserved for the specified namespace.
     */
    export const AEROSPIKE_ERR_SERVER_FULL = 8;
    /**
     * The server node is running out of memory and/or storage device space
     * reserved for the specified namespace.
     */
    export const ERR_SERVER_FULL = 8;
    /**
     * Request timed out.  Can be triggered by client or server.
     */
    export const AEROSPIKE_ERR_TIMEOUT = 9;
    /**
     * Request timed out.  Can be triggered by client or server.
     */
    export const ERR_TIMEOUT = 9;
    /**
     * Operation not allowed in current configuration.
     */
    export const AEROSPIKE_ERR_ALWAYS_FORBIDDEN = 10;
    /**
     * Operation not allowed in current configuration.
     */
    export const ERR_ALWAYS_FORBIDDEN = 10;
    /**
     * Partition is unavailable.
     */
    export const AEROSPIKE_ERR_CLUSTER = 11;
    /**
     * Partition is unavailable.
     */
    export const ERR_CLUSTER = 11;
    /**
     * Bin modification operation can't be done on an existing bin due to its
     * value type.
     */
    export const AEROSPIKE_ERR_BIN_INCOMPATIBLE_TYPE = 12;
    /**
     * Bin modification operation can't be done on an existing bin due to its
     * value type.
     */
    export const ERR_BIN_INCOMPATIBLE_TYPE = 12;
    /**
     * Record being (re-)written can't fit in a storage write block.
     */
    export const AEROSPIKE_ERR_RECORD_TOO_BIG = 13;
    /**
     * Record being (re-)written can't fit in a storage write block.
     */
    export const ERR_RECORD_TOO_BIG = 13;
    /**
     * Too many concurrent requests for one record - a "hot-key" situation.
     */
    export const AEROSPIKE_ERR_RECORD_BUSY = 14;
    /**
     * Too many concurrent requests for one record - a "hot-key" situation.
     */
    export const ERR_RECORD_BUSY = 14;
    /**
     * Scan aborted by user.
     */
    export const AEROSPIKE_ERR_SCAN_ABORTED = 15;
    /**
     * Scan aborted by user.
     */
    export const ERR_SCAN_ABORTED = 15;
    /**
     * Sometimes our doc, or our customers' wishes, get ahead of us. We may have
     * processed something that the server is not ready for (unsupported feature).
     */
    export const AEROSPIKE_ERR_UNSUPPORTED_FEATURE = 16;
    /**
     * Sometimes our doc, or our customers' wishes, get ahead of us. We may have
     * processed something that the server is not ready for (unsupported feature).
     */
    export const ERR_UNSUPPORTED_FEATURE = 16;
    /**
     * Bin not found on update-only operation.
     */
    export const AEROSPIKE_ERR_BIN_NOT_FOUND = 17;
    /**
     * Bin not found on update-only operation.
     */
    export const ERR_BIN_NOT_FOUND = 17;
    /**
     * The server node's storage device(s) can't keep up with the write load.
     */
    export const AEROSPIKE_ERR_DEVICE_OVERLOAD = 18;
    /**
     * The server node's storage device(s) can't keep up with the write load.
     */
    export const ERR_DEVICE_OVERLOAD = 18;
    /**
     * Record key sent with command did not match key stored on server.
     */
    export const AEROSPIKE_ERR_RECORD_KEY_MISMATCH = 19;
    /**
     * Record key sent with command did not match key stored on server.
     */
    export const ERR_RECORD_KEY_MISMATCH = 19;
    /**
     * Namespace in request not found on server.
     */
    export const AEROSPIKE_ERR_NAMESPACE_NOT_FOUND = 20;
    /**
     * Namespace in request not found on server.
     */
    export const ERR_NAMESPACE_NOT_FOUND = 20;
    /**
     * Sent too-long bin name (should be impossible in this client) or exceeded
     * namespace's bin name quota.
     */
    export const AEROSPIKE_ERR_BIN_NAME = 21;
    /**
     * Sent too-long bin name (should be impossible in this client) or exceeded
     * namespace's bin name quota.
     */
    export const ERR_BIN_NAME = 21;
    /**
     * Operation not allowed at this time.
     */
    export const AEROSPIKE_ERR_FAIL_FORBIDDEN = 22;
    /**
     * Operation not allowed at this time.
     */
    export const ERR_FAIL_FORBIDDEN = 22;
    /**
     * Map element not found in UPDATE_ONLY write mode.
     */
    export const AEROSPIKE_ERR_FAIL_ELEMENT_NOT_FOUND = 23;
    /**
     * Map element not found in UPDATE_ONLY write mode.
     */
    export const ERR_FAIL_ELEMENT_NOT_FOUND = 23;
    /**
     * Map element exists in CREATE_ONLY write mode.
     */
    export const AEROSPIKE_ERR_FAIL_ELEMENT_EXISTS = 24;
    /**
     * Map element exists in CREATE_ONLY write mode.
     */
    export const ERR_FAIL_ELEMENT_EXISTS = 24;
    /**
     * Attempt to use an Enterprise feature on a Community server or a server
     * without the applicable feature key.
     */
    export const AEROSPIKE_ERR_ENTERPRISE_ONLY = 25;
    /**
     * Attempt to use an Enterprise feature on a Community server or a server
     * without the applicable feature key.
     */
    export const ERR_ENTERPRISE_ONLY = 25;
    /**
     * The operation cannot be applied to the current bin value on the server.
     */
    export const AEROSPIKE_ERR_OP_NOT_APPLICABLE = 26;
    /**
     * The operation cannot be applied to the current bin value on the server.
     */
    export const ERR_OP_NOT_APPLICABLE = 26;
    /**
     * The command was not performed because the filter expression was
     * false.
     */
    export const AEROSPIKE_FILTERED_OUT = 27;
    /**
     * The command was not performed because the filter expression was
     * false.
     */
    export const FILTERED_OUT = 27;
    /**
     * Write command loses conflict to XDR.
     */
    export const AEROSPIKE_LOST_CONFLICT = 28;
    /**
     * Write command loses conflict to XDR.
     */
    export const LOST_CONFLICT = 28;
    /**
     * Write can't complete until XDR finishes shipping.
     */
    export const AEROSPIKE_XDR_KEY_BUSY = 32;
    /**
     * Write can't complete until XDR finishes shipping.
    */
    export const XDR_KEY_BUSY = 32;
    /**
     * There are no more records left for query.
     */
    export const AEROSPIKE_QUERY_END = 50;
    /**
     * There are no more records left for query.
     */
    export const QUERY_END = 50;
    /**
     * Security functionality not supported by connected server.
     */
    export const AEROSPIKE_SECURITY_NOT_SUPPORTED = 51;
    /**
     * Security functionality not supported by connected server.
     */
    export const SECURITY_NOT_SUPPORTED = 51;
    /**
     * Security functionality not enabled by connected server.
     */
    export const AEROSPIKE_SECURITY_NOT_ENABLED = 52;
    /**
     * Security functionality not enabled by connected server.
     */
    export const SECURITY_NOT_ENABLED = 52;
    /**
     * Security type not supported by connected server.
     */
    export const AEROSPIKE_SECURITY_SCHEME_NOT_SUPPORTED = 53;
    /**
     * Security type not supported by connected server.
     */
    export const SECURITY_SCHEME_NOT_SUPPORTED = 53;
    /**
     * Administration command is invalid.
     */
    export const AEROSPIKE_INVALID_COMMAND = 54;
    /**
     * Administration command is invalid.
     */
    export const INVALID_COMMAND = 54;
    /**
     * Administration field is invalid.
     */
    export const AEROSPIKE_INVALID_FIELD = 55;
    /**
     * Administration field is invalid.
     */
    export const INVALID_FIELD = 55;
    /**
     * Security protocol not followed.
     */
    export const AEROSPIKE_ILLEGAL_STATE = 56;
    /**
     * Security protocol not followed.
     */
    export const ILLEGAL_STATE = 56;
    /**
     * User name is invalid.
     */
    export const AEROSPIKE_INVALID_USER = 60;
    /**
     * User name is invalid.
     */
    export const INVALID_USER = 60;
    /**
     * User was previously created.
     */
    export const AEROSPIKE_USER_ALREADY_EXISTS = 61;
    /**
     * User was previously created.
x     */
    export const USER_ALREADY_EXISTS = 61;
    /**
     * Password is invalid.
     */
    export const AEROSPIKE_INVALID_PASSWORD = 62;
    /**
     * Password is invalid.
     */
    export const INVALID_PASSWORD = 62;
    /**
     * Password has expired.
     */
    export const AEROSPIKE_EXPIRED_PASSWORD = 63;
    /**
     * Password has expired.
     */
    export const EXPIRED_PASSWORD = 63;
    /**
     * Forbidden password (e.g. recently used)
     */
    export const AEROSPIKE_FORBIDDEN_PASSWORD = 64;
    /**
     * Forbidden password (e.g. recently used)
     */
    export const FORBIDDEN_PASSWORD = 64;
    /**
     * Security credential is invalid.
     */
    export const AEROSPIKE_INVALID_CREDENTIAL = 65;
    /**
     * Security credential is invalid.
     */
    export const INVALID_CREDENTIAL = 65;
    /**
     * Login session expired.
     */
    export const AEROSPIKE_EXPIRED_SESSION = 66;
    /**
     * Login session expired.
     */
    export const EXPIRED_SESSION = 66;
    /**
     * Role name is invalid.
     */
    export const AEROSPIKE_INVALID_ROLE = 70;
    /**
     * Role name is invalid.
     */
    export const INVALID_ROLE = 70;
    /**
     * Role already exists.
     */
    export const AEROSPIKE_ROLE_ALREADY_EXISTS = 71;
    /**
     * Role already exists.
     */
    export const ROLE_ALREADY_EXISTS = 71;
    /**
     * Privilege is invalid.
     */
    export const AEROSPIKE_INVALID_PRIVILEGE = 72;
    /**
     * Privilege is invalid.
     */
    export const INVALID_PRIVILEGE = 72;
    /**
     * Invalid IP whitelist.
     */
    export const AEROSPIKE_INVALID_WHITELIST = 73;
    /**
     * Invalid IP whitelist.
     */
    export const INVALID_WHITELIST = 73;
    /**
     * Quotas not enabled on server.
     */
    export const AEROSPIKE_QUOTAS_NOT_ENABLED = 74;
    /**
     * Quotas not enabled on server.
     */
    export const QUOTAS_NOT_ENABLED = 74;
    /**
     * Invalid quota.
     */
    export const AEROSPIKE_INVALID_QUOTA = 75;
    /**
     * Invalid quota.
     */
    export const INVALID_QUOTA = 75;
    /**
     * User must be authentication before performing database operations.
     */
    export const AEROSPIKE_NOT_AUTHENTICATED = 80;
    /**
     * User must be authentication before performing database operations.
     */
    export const NOT_AUTHENTICATED = 80;
    /**
     * User does not possess the required role to perform the database operation.
     */
    export const AEROSPIKE_ROLE_VIOLATION = 81;
    /**
     * User does not possess the required role to perform the database operation.
     */
    export const ROLE_VIOLATION = 81;
    /**
     * Command not allowed because sender IP not whitelisted.
     */
    export const AEROSPIKE_NOT_WHITELISTED = 82;
    /**
     * Command not allowed because sender IP not whitelisted.
     */
    export const NOT_WHITELISTED = 82;
    /**
     * Quota exceeded.
     */
    export const AEROSPIKE_QUOTA_EXCEEDED = 83;
    /**
     * Quota exceeded.
     */
    export const QUOTA_EXCEEDED = 83;
    /**
     * Generic UDF error.
     */
    export const AEROSPIKE_ERR_UDF = 100;
    /**
     * Generic UDF error.
     */
    export const ERR_UDF = 100;
    /**
     * Transaction record blocked by a different transaction.
     */
    export const AEROSPIKE_MRT_BLOCKED = 120;
    /**
     * Transaction record blocked by a different transaction.
     */
    export const MRT_BLOCKED = 120;
    /**
     * Transaction read version mismatch identified during commit.
     * Some other command changed the record outside of the transaction.
     */
    export const AEROSPIKE_MRT_VERSION_MISMATCH = 121;
    /**
     * Transaction read version mismatch identified during commit.
     * Some other command changed the record outside of the transaction.
     */
    export const MRT_VERSION_MISMATCH = 121;
    /**
     * Transaction deadline reached without a successful commit or abort.
     */
    export const AEROSPIKE_MRT_EXPIRED = 122;
    /**
     * Transaction deadline reached without a successful commit or abort.
     */
    export const MRT_EXPIRED = 122;
    /**
     * Transaction write command limit (4096) exceeded.
     */
    export const AEROSPIKE_MRT_TOO_MANY_WRITES = 123;
    /**
     * Transaction write command limit (4096) exceeded.
     */
    export const MRT_TOO_MANY_WRITES = 123;
    /**
     * Transaction was already committed.
     */
    export const AEROSPIKE_MRT_COMMITTED = 124;
    /**
     * Transaction was already committed.
     */
    export const MRT_COMMITTED = 124;
    /**
     * Transaction was already aborted.
     */
    export const AEROSPIKE_MRT_ABORTED = 125;
    /**
     * Transaction was already aborted.
     */
    export const MRT_ABORTED = 125;
    /**
     * This record has been locked by a previous update in this transaction.
     */
    export const AEROSPIKE_MRT_ALREADY_LOCKED = 126;
    /**
     * This record has been locked by a previous update in this transaction.
     */
    export const MRT_ALREADY_LOCKED = 126;
    /**
     * This transaction has already started. Writing to the same transaction with independent threads is unsafe.
     */
    export const AEROSPIKE_MRT_MONITOR_EXISTS = 127;
    /**
     * This transaction has already started. Writing to the same transaction with independent threads is unsafe.
     */
    export const MRT_MONITOR_EXISTS = 127;
    /**
     * Batch functionality has been disabled.
     */
    export const AEROSPIKE_ERR_BATCH_DISABLED = 150;
    /**
     * Batch functionality has been disabled.
     */
    export const ERR_BATCH_DISABLED = 150;
    /**
     * Batch max requests have been exceeded.
     */
    export const AEROSPIKE_ERR_BATCH_MAX_REQUESTS_EXCEEDED = 151;
    /**
     * Batch max requests have been exceeded.
     */
    export const ERR_BATCH_MAX_REQUESTS_EXCEEDED = 151;
    /**
     * All batch queues are full.
     */
    export const AEROSPIKE_ERR_BATCH_QUEUES_FULL = 152;
    /**
     * All batch queues are full.
     */
    export const ERR_BATCH_QUEUES_FULL = 152;
    /**
     * Invalid/Unsupported GeoJSON
     */
    export const AEROSPIKE_ERR_GEO_INVALID_GEOJSON = 160;
    /**
     * Invalid/Unsupported GeoJSON
     */
    export const ERR_GEO_INVALID_GEOJSON = 160;
    /**
     * Index found.
     */
    export const AEROSPIKE_ERR_INDEX_FOUND = 200;
    /**
     * Index found.
     */
    export const ERR_INDEX_FOUND = 200;
    /**
     * Index not found
     */
    export const AEROSPIKE_ERR_INDEX_NOT_FOUND = 201;
    /**
     * Index not found
     */
    export const ERR_INDEX_NOT_FOUND = 201;
    /**
     * Index is out of memory
     */
    export const AEROSPIKE_ERR_INDEX_OOM = 202;
    /**
     * Index is out of memory
     */
    export const ERR_INDEX_OOM = 202;
    /**
     * Unable to read the index.
     */
    export const AEROSPIKE_ERR_INDEX_NOT_READABLE = 203;
    /**
     * Unable to read the index.
     */
    export const ERR_INDEX_NOT_READABLE = 203;
    /**
     * Generic secondary index error.
     */
    export const AEROSPIKE_ERR_INDEX = 204;
    /**
     * Generic secondary index error.
     */
    export const ERR_INDEX = 204;
    /**
     * Index name is too long.
     */
    export const AEROSPIKE_ERR_INDEX_NAME_MAXLEN = 205;
    /**
     * Index name is too long.
     */
    export const ERR_INDEX_NAME_MAXLEN = 205;
    /**
     * System already has maximum allowed indices.
     */
    export const AEROSPIKE_ERR_INDEX_MAXCOUNT = 206;
    /**
     * System already has maximum allowed indices.
     */
    export const ERR_INDEX_MAXCOUNT = 206;
    /**
     * Query was aborted.
     */
    export const AEROSPIKE_ERR_QUERY_ABORTED = 210;
    /**
     * Query was aborted.
     */
    export const ERR_QUERY_ABORTED = 210;
    /**
     * Query processing queue is full.
     */
    export const AEROSPIKE_ERR_QUERY_QUEUE_FULL = 211;
    /**
     * Query processing queue is full.
     */
    export const ERR_QUERY_QUEUE_FULL = 211;
    /**
     * Secondary index query timed out on server.
     */
    export const AEROSPIKE_ERR_QUERY_TIMEOUT = 212;
    /**
     * Secondary index query timed out on server.
     */
    export const ERR_QUERY_TIMEOUT = 212;
    /**
     * Generic query error.
     */
    export const AEROSPIKE_ERR_QUERY = 213;
    /**
     * Generic query error.
     */
    export const ERR_QUERY = 213;
    /**
     * UDF does not exist.
     */
    export const AEROSPIKE_ERR_UDF_NOT_FOUND = 1301;
    /**
     * UDF does not exist.
     */
    export const ERR_UDF_NOT_FOUND = 1301;
    /**
     * LUA file does not exist.
     */
    export const AEROSPIKE_ERR_LUA_FILE_NOT_FOUND = 1302;
    /**
     * LUA file does not exist.
     */
    export const ERR_LUA_FILE_NOT_FOUND = 1302;
    /**
     * Produces a human-readable error message for the given status code.
     */
    export function getMessage(code: typeof statusNamespace[keyof typeof statusNamespace]): string;
}

export {statusNamespace as status}

/**
 * Error detail verbosity levels for {@link BasePolicy#errorDetailVerbosity}.
 *
 * Requires Aerospike Server version >= 8.2.0.
 */
declare namespace errorDetailVerbosityNamespace {
    /**
     * No error details requested (default).
     */
    export const NONE: 0;
    /**
     * Request subcode only from the server on error responses.
     */
    export const SUBCODE: 1;
    /**
     * Request subcode and human-readable message from the server on error responses.
     */
    export const MESSAGE: 2;
    /**
     * Request subcode, message, and expression-trace diagnostics when present.
     */
    export const EXP_TRACE: 3;
}

export {errorDetailVerbosityNamespace as errorDetailVerbosity}

/**
 * Server error subcode constants.
 *
 * Subcodes are organized by parent status code. A subcode integer is only
 * meaningful paired with its parent {@link statusNamespace|status code}.
 * Always dispatch on the `(code, subcode)` pair.
 *
 * For verbosity levels see {@link errorDetailVerbosityNamespace}.
 */
declare namespace subcodeNamespace {
    /**
     * No dispatchable subcode. Reserved as 0 across all status families.
     */
    export const NONE: 0;
    /**
     * Per-record TTL exceeds the namespace's max-ttl.
     * Paired with {@link statusNamespace.ERR_PARAM|ERR_PARAM}.
     */
    export const PARAM_TTL_INVALID: 1;
    /**
     * Bit op offset lands past the blob (or above the proto cap).
     * Paired with {@link statusNamespace.ERR_PARAM|ERR_PARAM}.
     */
    export const PARAM_BITS_OFFSET_OUT_OF_RANGE: 2;
    /**
     * Bit op size is out of range (e.g. zero, or too large).
     * Paired with {@link statusNamespace.ERR_PARAM|ERR_PARAM}.
     */
    export const PARAM_BITS_SIZE_OUT_OF_RANGE: 3;
    /**
     * Blob resize would exceed RECORD_MAX_BLOB_SIZE.
     * Paired with {@link statusNamespace.ERR_PARAM|ERR_PARAM}.
     */
    export const PARAM_BITS_RESIZE_EXCEEDED: 4;
    /**
     * Write would exceed the per-record bin-count limit.
     * Paired with {@link statusNamespace.ERR_PARAM|ERR_PARAM}.
     */
    export const PARAM_BIN_COUNT_TOO_LARGE: 5;
    /**
     * String op CTX envelope is malformed.
     * Paired with {@link statusNamespace.ERR_PARAM|ERR_PARAM}.
     */
    export const PARAM_STRING_CTX_MALFORMED: 8;
    /**
     * Cluster is still resolving initial partition balance at startup.
     * Paired with {@link statusNamespace.ERR_CLUSTER|ERR_CLUSTER}.
     */
    export const UNAVAIL_INITIAL_BALANCE_UNRESOLVED: 1;
    /**
     * A needed replica is unavailable (likely a partition split).
     * Paired with {@link statusNamespace.ERR_CLUSTER|ERR_CLUSTER}.
     */
    export const UNAVAIL_REPLICA_UNAVAILABLE: 2;
    /**
     * MRT attempted against a non-SC (AP) namespace.
     * Paired with {@link statusNamespace.ERR_UNSUPPORTED_FEATURE|ERR_UNSUPPORTED_FEATURE}.
     */
    export const UNSUPP_FEAT_MRT_REQUIRES_STRONG_CONSISTENCY: 1;
    /**
     * Requested feature is unsupported in this context (generic).
     * Paired with {@link statusNamespace.ERR_UNSUPPORTED_FEATURE|ERR_UNSUPPORTED_FEATURE}.
     */
    export const UNSUPP_FEAT_GENERIC: 2;
    /**
     * HLL op needs an existing bin and can't auto-create one.
     * Paired with {@link statusNamespace.ERR_BIN_NOT_FOUND|ERR_BIN_NOT_FOUND}.
     */
    export const BIN_NOT_FOUND_HLL_CANNOT_CREATE_WITH_OP: 1;
    /**
     * Write would exceed the per-record bin-count limit (UDF path).
     * Paired with {@link statusNamespace.ERR_BIN_NAME|ERR_BIN_NAME}.
     */
    export const BIN_NAME_COUNT_TOO_LARGE: 1;
    /**
     * Write bounced by an XDR ship filter at the destination.
     * Paired with {@link statusNamespace.ERR_FAIL_FORBIDDEN|ERR_FAIL_FORBIDDEN}.
     */
    export const FORBID_XDR_FILTER_BLOCKED: 1;
    /**
     * Set-level record-count stop-writes limit reached.
     * Paired with {@link statusNamespace.ERR_FAIL_FORBIDDEN|ERR_FAIL_FORBIDDEN}.
     */
    export const FORBID_SET_COUNT_STOP_WRITES: 2;
    /**
     * Set-level size stop-writes limit reached.
     * Paired with {@link statusNamespace.ERR_FAIL_FORBIDDEN|ERR_FAIL_FORBIDDEN}.
     */
    export const FORBID_SET_SIZE_STOP_WRITES: 3;
    /**
     * Writes stopped due to cluster clock skew.
     * Paired with {@link statusNamespace.ERR_FAIL_FORBIDDEN|ERR_FAIL_FORBIDDEN}.
     */
    export const FORBID_CLOCK_SKEW_STOP_WRITES: 4;
    /**
     * REPLACE / CREATE_OR_REPLACE forbidden while resolving conflicts.
     * Paired with {@link statusNamespace.ERR_FAIL_FORBIDDEN|ERR_FAIL_FORBIDDEN}.
     */
    export const FORBID_REPLACE_CONFLICT_RESOLVING: 5;
    /**
     * Write forbidden because the set/namespace is mid-truncate.
     * Paired with {@link statusNamespace.ERR_FAIL_FORBIDDEN|ERR_FAIL_FORBIDDEN}.
     */
    export const FORBID_TRUNCATED: 6;
    /**
     * Access blocked by a data-masking policy.
     * Paired with {@link statusNamespace.ERR_FAIL_FORBIDDEN|ERR_FAIL_FORBIDDEN}.
     */
    export const FORBID_MASKING_POLICY_BLOCKED: 7;
    /**
     * Non-durable delete forbidden (would violate durability).
     * Paired with {@link statusNamespace.ERR_FAIL_FORBIDDEN|ERR_FAIL_FORBIDDEN}.
     */
    export const FORBID_DURABILITY_VIOLATION: 8;
    /**
     * Caller's role lacks unmasked access.
     * Paired with {@link statusNamespace.ERR_FAIL_FORBIDDEN|ERR_FAIL_FORBIDDEN}.
     */
    export const FORBID_MASKING_ROLE_VIOLATION: 9;
    /**
     * List index is outside the current element range.
     * Paired with {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}.
     */
    export const OPNOT_CDT_INDEX_OUT_OF_BOUNDS: 1;
    /**
     * Requested rank is past the current population.
     * Paired with {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}.
     */
    export const OPNOT_CDT_RANK_OUT_OF_BOUNDS: 2;
    /**
     * Insert would exceed an ordered+bounded list's cap.
     * Paired with {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}.
     */
    export const OPNOT_CDT_BOUNDED_LIST_OVERFLOW: 3;
    /**
     * HLL op needs index_bits but the sketch has none set.
     * Paired with {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}.
     */
    export const OPNOT_HLL_INDEX_BITS_UNSET: 4;
    /**
     * Union needs to reduce index_bits but folding isn't allowed.
     * Paired with {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}.
     */
    export const OPNOT_HLL_CANNOT_REDUCE_INDEX_BITS: 5;
    /**
     * Union needs to reduce minhash bits but folding isn't allowed.
     * Paired with {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}.
     */
    export const OPNOT_HLL_CANNOT_REDUCE_MINHASH_BITS: 6;
    /**
     * Fold blocked because the sketch carries minhash bits.
     * Paired with {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}.
     */
    export const OPNOT_HLL_CANNOT_FOLD_MINHASH: 7;
    /**
     * Fold target index_bits >= current (fold can only reduce).
     * Paired with {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}.
     */
    export const OPNOT_HLL_FOLD_INDEX_BITS_TOO_LARGE: 8;
    /**
     * Intersect inputs have mismatched minhash parameters.
     * Paired with {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}.
     */
    export const OPNOT_HLL_INTERSECT_MINHASH_MISMATCH: 9;
    /**
     * String conversion failed.
     * Paired with {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}.
     */
    export const OPNOT_STRING_CONVERSION_FAILED: 10;
    /**
     * Source blob/string is not valid UTF-8.
     * Paired with {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}.
     */
    export const OPNOT_STRING_UTF8_INVALID: 11;
    /**
     * Regex pattern exceeded a server limit.
     * Paired with {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}.
     */
    export const OPNOT_STRING_REGEX_LIMIT_EXCEEDED: 12;
    /**
     * Base64 input is malformed.
     * Paired with {@link statusNamespace.ERR_OP_NOT_APPLICABLE|ERR_OP_NOT_APPLICABLE}.
     */
    export const OPNOT_STRING_B64_INVALID: 13;
    /**
     * Record filtered out by a metadata-only filter expression.
     * Paired with {@link statusNamespace.ERR_FILTERED_OUT|ERR_FILTERED_OUT}.
     */
    export const FILTERED_META: 1;
    /**
     * Record filtered out by a bin-reading filter expression.
     * Paired with {@link statusNamespace.ERR_FILTERED_OUT|ERR_FILTERED_OUT}.
     */
    export const FILTERED_BINS: 2;
    /**
     * A metadata filter expression failed to evaluate.
     * Paired with {@link statusNamespace.ERR_FILTERED_OUT|ERR_FILTERED_OUT}.
     */
    export const FILTERED_META_EVAL_FAILED: 3;
    /**
     * A bin filter expression failed to evaluate.
     * Paired with {@link statusNamespace.ERR_FILTERED_OUT|ERR_FILTERED_OUT}.
     */
    export const FILTERED_BINS_EVAL_FAILED: 4;
    /**
     * Record is provisionally locked by another MRT.
     * Paired with {@link statusNamespace.ERR_MRT_BLOCKED|ERR_MRT_BLOCKED}.
     */
    export const MRT_BLOCKED_RECORD_LOCKED: 1;
    /**
     * Op belongs to a different MRT than the one holding the lock.
     * Paired with {@link statusNamespace.ERR_MRT_BLOCKED|ERR_MRT_BLOCKED}.
     */
    export const MRT_BLOCKED_ID_MISMATCH: 2;
}

export {subcodeNamespace as subcode}
