#!/usr/bin/env bash
# *****************************************************************************
# Copyright 2026 Aerospike, Inc.
#
# Licensed under the Apache License, Version 2.0 (the "License")
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.
# *****************************************************************************

# Starts the Enterprise server for test/tls/rejection.ts and cluster.ts, and
# prints the environment the tests need. Needs the client's dev dependencies
# (npm install), to make the certificates.
#
#   start.sh <server image>
#
#   FEATURE_KEY  feature key file (required)
#   SECURITY     1 turns access control on (user admin, password admin), so
#                each new connection logs in (default 0)
#   NODES        number of nodes; above 1, the nodes form a cluster, each node
#                on host port PORT, PORT+1, ... and advertising that port to
#                clients, so the client finds its peers over TLS (default 1)
#   PORT         host port for the TLS service (default 4333, 4334 with
#                SECURITY=1, 4341 with NODES above 1)
#   CONTAINER    container name (default aerospike-tls-test, or
#                aerospike-tls-secure with SECURITY=1)
#   DOCKER       container command (default docker)
#   AEROSPIKE_TLS_CERTS  certificate directory from an earlier start.sh, so
#                several servers share one set (default: a new set)

set -euo pipefail
cd "$(dirname "$0")"

IMAGE=${1:?usage: start.sh <server image>}
: "${FEATURE_KEY:?set FEATURE_KEY to the feature key file}"
SECURITY=${SECURITY:-0}
NODES=${NODES:-1}
if [ "$NODES" -gt 1 ]; then
  PORT=${PORT:-4341}
  CONTAINER=${CONTAINER:-aerospike-tls-cluster}
  ENV_PREFIX=AEROSPIKE_TLS_CLUSTER
elif [ "$SECURITY" = 1 ]; then
  PORT=${PORT:-4334}
  CONTAINER=${CONTAINER:-aerospike-tls-secure}
  ENV_PREFIX=AEROSPIKE_TLS_SECURE
else
  PORT=${PORT:-4333}
  CONTAINER=${CONTAINER:-aerospike-tls-test}
  ENV_PREFIX=AEROSPIKE_TLS
fi
DOCKER=${DOCKER:-docker}

CERTS=${AEROSPIKE_TLS_CERTS:-$(mktemp -d)}
[ -f "$CERTS/ca.pem" ] || node --import tsx ../certs.ts "$CERTS" >/dev/null

# The CA file and blacklist the tests edit. The server won't start without
# them, nor with an empty blacklist.
LIVE=$(mktemp -d)
cp "$CERTS/ca.pem" "$LIVE/ca.pem"
echo 01 > "$LIVE/blacklist"
cp aerospike.conf "$LIVE/aerospike.conf"
if [ "$SECURITY" = 1 ]; then
  printf '\nsecurity {\n}\n' >> "$LIVE/aerospike.conf"
fi
chmod -R a+rwX "$LIVE"

FEATURES="$(cd "$(dirname "$FEATURE_KEY")" && pwd)/$(basename "$FEATURE_KEY")"

run () { # run <container> <host port> <config file> [network options...]
  local name=$1 port=$2 conf=$3
  shift 3
  "$DOCKER" rm -f "$name" >/dev/null 2>&1 || true
  "$DOCKER" run -d --name "$name" --hostname "$name" -p "$port:4333" "$@" \
    -v "$conf:/etc/aerospike/aerospike.conf:ro" \
    -v "$CERTS:/etc/aerospike/tls:ro" \
    -v "$LIVE:/etc/aerospike/live" \
    -v "$FEATURES:/etc/aerospike/features.conf:ro" \
    "$IMAGE" >/dev/null
}

if [ "$NODES" -gt 1 ]; then
  NETWORK="$CONTAINER-net"
  "$DOCKER" network rm -f "$NETWORK" >/dev/null 2>&1 || true
  "$DOCKER" network create "$NETWORK" >/dev/null
  for n in $(seq 1 "$NODES"); do
    port=$((PORT + n - 1))
    # Advertise the host port to clients, and find the other nodes by name.
    awk -v port="$port" -v nodes="$NODES" -v name="$CONTAINER" '
      /^\t\ttls-name aerospike-tls-test$/ {
        print; print "\t\ttls-access-address 127.0.0.1"; print "\t\ttls-access-port " port; next
      }
      /^\t\taddress local$/ {
        for (i = 1; i <= nodes; i++) print "\t\tmesh-seed-address-port " name "-" i " 3002"
        next
      }
      { print }' "$LIVE/aerospike.conf" > "$LIVE/node$n.conf"
    run "$CONTAINER-$n" "$port" "$LIVE/node$n.conf" --network "$NETWORK"
  done
else
  run "$CONTAINER" "$PORT" "$LIVE/aerospike.conf"
fi

echo "export AEROSPIKE_TLS_CERTS=$CERTS ${ENV_PREFIX}_HOST=127.0.0.1:$PORT ${ENV_PREFIX}_SERVER_DIR=$LIVE"
