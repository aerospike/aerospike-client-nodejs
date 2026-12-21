# Backward Incompatible API Changes

All notable changes to this project will be documented in this file.

## [8.0.0]

### A query or scan can't set both bin names and operations
A query or scan that sets bin names (`select`, or `select()` after it is built) and operations (`ops`) now fails with `ERR_PARAM`: "Operations and bin names are mutually exclusive." Before, it only logged a warning. This applies to foreground and background queries and scans. To get bins as well as operation results, read the bins with `operations.read()` in `ops`.
* Before (now fails)
  ```
  await client.query('test', 'demo', { select: ['a'], ops: [Aerospike.operations.read('b')] }).results()
  ```
* After
  ```
  await client.query('test', 'demo', { ops: [Aerospike.operations.read('a'), Aerospike.operations.read('b')] }).results()
  ```

### `strings.snipRange()` requires an end
`strings.snipRange(bin, start)` without `end` now fails with `ERR_PARAM`. It used to remove through the end of the string. To do that, use `strings.snip(bin, start)`.

### String keys with a zero byte get a different digest
A string key that contains a zero byte is no longer cut at it, so it gets a different digest. A record written earlier under such a key can only be read with the cut key. Keys without a zero byte are not affected.

### Metrics file `mem` is resident memory in bytes on Linux
On Linux, the `mem` field in the metrics file now reports resident memory (RSS) in bytes instead of virtual memory size in KiB. On macOS and Windows it already reported resident memory in bytes; values over 4 GiB are now correct there too. This comes from the C client 8.0.0 update. The metrics listener snapshot has no `mem` field, so it is not affected.

### Client no longer supports macOS 14

## [6.5.0]

### Client no longer supports macOS 13

## [6.4.0]

### Client no longer supports for Red Hat Enterprise Linux 8
### Client no longer supports Debian 11

## [6.3.0]
### Client no longer supports Node.js version 23

## [6.0.0]
### Client no longer supports macOS 12

## [5.12.1]
### Client no longer supports Node.js version 21

## [5.9.0]

### Client no longer supports Red Hat Enterprise Linux 7
### Client no longer supports Amazon Linux 2
### Client no longer supports Oracle Linux 7
### Client no longer supports CentOS 7
### Client no longer supports Debian 10
### Client no longer supports macOS 11

## [5.8.0]

### Client no longer supports Node.js version 19
### Client no longer supports Node.js version 16

## [5.5.0]

### Client no longer supports Node.js version 14

## [5.4.0]

### Client no longer supports Ubuntu 18.04
### Client no longer supports Debian 10 on ARM64 architecture

## [5.2.0]

### Client does not support Node.js LTS version 14 on macOS using ARM architecture

## [5.0.0]

### Predicate Expression Filter Replaced by New Filter Expressions
* Usage
  * New Filter Expressions
    ```
    const query = client.query(helper.namespace, helper.set)
    const queryPolicy = { filterExpression:  exp.eq(exp.binInt('a'), exp.int(9))}
    const stream = query.foreach(queryPolicy)
    ```
  * Deprecated PredicateExpression Filter
    ```
    const query = client.query(helper.namespace, helper.set)
    const pexp = Aerospike.predexp
    query.where([pexp.IntVar('a'), pexp.IntValue(9),pexp.stringEqual()])
    const stream = query.foreach()
    ```

## [4.0.0]

### totalTimeout Replaced by timeout Info Policy Option
* Usage
  * New "timeout" InfoPolicy

        const subject = new Aerospike.InfoPolicy({
          timeout: 1000,
          sendAsIs: true,
          checkBounds: false
        })

  * Deprecated "totalTimeout" InfoPolicy

        const subject = new Aerospike.InfoPolicy({
          totalTimeout: 1000,
          sendAsIs: true,
          checkBounds: false
        })
