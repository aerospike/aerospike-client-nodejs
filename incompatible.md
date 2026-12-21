# Backward Incompatible API Changes

All notable changes to this project will be documented in this file.

## [8.0.0]

### A query or scan can't set both bin names and operations
A query or scan that sets bin names (`select`, or `select()` after it's built) and operations (`ops`) now fails with `ERR_PARAM`: "Operations and bin names are mutually exclusive." Before, it only logged a warning. This covers foreground and background queries and scans. To get bins and operation results together, read the bins with `operations.read()` in `ops`.
* Before (now fails)
  ```
  await client.query('test', 'demo', { select: ['a'], ops: [Aerospike.operations.read('b')] }).results()
  ```
* After
  ```
  await client.query('test', 'demo', { ops: [Aerospike.operations.read('a'), Aerospike.operations.read('b')] }).results()
  ```

### `strings.snipRange()` needs an end
`strings.snipRange(bin, start)` without `end` now fails with `ERR_PARAM`. Before, it removed everything to the end of the string. Use `strings.snip(bin, start)` for that.

### String keys with a zero byte get a different digest
String keys are no longer cut at a zero byte, so a key that contains one now gets a different digest. A record written earlier under such a key can only be read with the part before the zero byte. Keys without a zero byte aren't affected.

### Metrics file `mem` is resident memory in bytes on Linux
On Linux, `mem` in the metrics file is now resident memory (RSS) in bytes. Before, it was virtual memory in KiB. On macOS and Windows it was already resident memory in bytes, but values over 4 GiB were wrong; they're right now. This comes from the C client 8.0.0 update. Metrics listeners don't get a `mem` field, so they aren't affected.

### macOS 14 is no longer supported
Supported versions are macOS 15 and 26.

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
