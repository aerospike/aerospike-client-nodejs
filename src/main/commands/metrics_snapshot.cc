/*******************************************************************************
 * Copyright 2013-2026 Aerospike, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/

#include <cstdint>
#include <mutex>

#include "async.h"
#include "client.h"
#include "conversions.h"
#include "command.h"
#include "log.h"

#include <node.h>
#include <nan.h>
#include <uv.h>

extern "C" {
#include <aerospike/aerospike.h>
#include <aerospike/as_error.h>
#include <aerospike/as_latency.h>
#include <aerospike/as_metrics.h>
#include <aerospike/as_status.h>
}

using namespace v8;

// client.metricsSnapshot(). The C client builds the snapshot on a worker
// thread; it becomes a JavaScript object on the JavaScript thread.
class MetricsSnapshotCommand : public AerospikeCommand {
  public:
	MetricsSnapshotCommand(AerospikeClient *client, Local<Function> callback_)
		: AerospikeCommand("MetricsSnapshot", client, callback_)
	{
	}

	~MetricsSnapshotCommand()
	{
		if (snapshot) {
			as_metrics_snapshot_destroy(snapshot);
		}
	}

	as_metrics_snapshot *snapshot = NULL;
	// The client was closed before the worker thread got to this command.
	bool client_closed = false;
};

static inline void set(Local<Object> obj, const char *name, Local<Value> value)
{
	Nan::Set(obj, Nan::New(name).ToLocalChecked(), value);
}

static inline Local<Value> js_string(const char *str)
{
	return Nan::New(str ? str : "").ToLocalChecked();
}

// A number up to Number.MAX_SAFE_INTEGER, a bigint above it.
static Local<Value> js_count(uint64_t count)
{
	return metrics_count_to_jsvalue(count, NULL);
}

static Local<Object> latency_to_jsobject(const as_metrics_latency_snapshot *latency)
{
	Nan::EscapableHandleScope scope;
	Local<Object> obj = Nan::New<Object>();
	// A histogram that was never set up has no buckets.
	uint32_t size = latency->buckets ? latency->bucket_count : 0;
	Local<Array> buckets = Nan::New<Array>(size);

	for (uint32_t i = 0; i < size; i++) {
		Nan::Set(buckets, i, js_count(latency->buckets[i]));
	}
	set(obj, "buckets", buckets);
	set(obj, "sum", js_count(latency->sum));
	set(obj, "count", js_count(latency->count));
	set(obj, "min", js_count(latency->min));
	set(obj, "max", js_count(latency->max));
	return scope.Escape(obj);
}

// The array is indexed by AS_LATENCY_TYPE_*. Its connection slot is not
// recorded; connection latency is on each node.
static Local<Object> latencies_to_jsobject(const as_metrics_latency_snapshot *latencies)
{
	Nan::EscapableHandleScope scope;
	Local<Object> obj = Nan::New<Object>();
	set(obj, "read", latency_to_jsobject(&latencies[AS_LATENCY_TYPE_READ]));
	set(obj, "write", latency_to_jsobject(&latencies[AS_LATENCY_TYPE_WRITE]));
	set(obj, "batch", latency_to_jsobject(&latencies[AS_LATENCY_TYPE_BATCH]));
	set(obj, "query", latency_to_jsobject(&latencies[AS_LATENCY_TYPE_QUERY]));
	return scope.Escape(obj);
}

static Local<Object> connections_to_jsobject(const as_metrics_conn_snapshot *conns)
{
	Nan::EscapableHandleScope scope;
	Local<Object> obj = Nan::New<Object>();
	set(obj, "inUse", Nan::New(conns->in_use));
	set(obj, "inPool", Nan::New(conns->in_pool));
	set(obj, "opened", Nan::New(conns->opened));
	set(obj, "closed", Nan::New(conns->closed));
	set(obj, "recovered", Nan::New(conns->recovered));
	set(obj, "aborted", Nan::New(conns->aborted));
	return scope.Escape(obj);
}

static Local<Object> namespace_to_jsobject(const as_metrics_namespace_snapshot *ns)
{
	Nan::EscapableHandleScope scope;
	Local<Object> obj = Nan::New<Object>();
	set(obj, "name", js_string(ns->name));
	set(obj, "errors", js_count(ns->errors));
	set(obj, "clientTimeouts", js_count(ns->client_timeouts));
	set(obj, "serverTimeouts", js_count(ns->server_timeouts));
	set(obj, "keyBusy", js_count(ns->key_busy));
	set(obj, "recordTooBig", js_count(ns->record_too_big));
	set(obj, "deviceOverload", js_count(ns->device_overload));
	set(obj, "bytesIn", js_count(ns->bytes_in));
	set(obj, "bytesOut", js_count(ns->bytes_out));
	set(obj, "latencies", latencies_to_jsobject(ns->latencies));
	return scope.Escape(obj);
}

static Local<Object> node_to_jsobject(const as_metrics_node_snapshot *node)
{
	Nan::EscapableHandleScope scope;
	Local<Object> obj = Nan::New<Object>();
	set(obj, "name", js_string(node->name));
	set(obj, "address", js_string(node->address));
	set(obj, "port", Nan::New((uint32_t)node->port));
	set(obj, "syncConnections", connections_to_jsobject(&node->sync));
	set(obj, "asyncConnections", connections_to_jsobject(&node->async));
	set(obj, "connOpenFailures", Nan::New(node->conn_open_failures));
	set(obj, "connTlsHandshakeFailures", Nan::New(node->conn_tls_handshake_failures));
	set(obj, "connAuthFailures", Nan::New(node->conn_auth_failures));

	Local<Array> namespaces = Nan::New<Array>(node->namespace_count);

	for (uint32_t i = 0; i < node->namespace_count; i++) {
		Nan::Set(namespaces, i, namespace_to_jsobject(&node->namespaces[i]));
	}
	set(obj, "namespaces", namespaces);
	set(obj, "connLatency", latency_to_jsobject(&node->conn_latency));
	return scope.Escape(obj);
}

static Local<Array> nodes_to_jsarray(as_metrics_node_snapshot **nodes, uint32_t count)
{
	Nan::EscapableHandleScope scope;
	Local<Array> array = Nan::New<Array>(count);

	for (uint32_t i = 0; i < count; i++) {
		Nan::Set(array, i, node_to_jsobject(nodes[i]));
	}
	return scope.Escape(array);
}

static Local<Object> snapshot_to_jsobject(const as_metrics_snapshot *snap)
{
	Nan::EscapableHandleScope scope;
	Local<Object> obj = Nan::New<Object>();

	set(obj, "timestamp", js_string(snap->timestamp));
	set(obj, "metricsEnabled", Nan::New(snap->metrics_enabled));
	set(obj, "operationalMetricsEnabled", Nan::New(snap->operational_metrics_enabled));
	set(obj, "usageMetricsEnabled", Nan::New(snap->usage_metrics_enabled));

	set(obj, "clusterName", js_string(snap->cluster_name));
	set(obj, "clientType", js_string(snap->client_type));
	set(obj, "clientVersion", js_string(snap->client_version));
	set(obj, "appId", js_string(snap->app_id));

	Local<Object> labels = Nan::New<Object>();

	for (uint32_t i = 0; i < snap->label_count; i++) {
		// An own property, whatever the name: a plain set drops "__proto__".
		Nan::DefineOwnProperty(labels, Nan::New(snap->labels[i].name).ToLocalChecked(),
							   js_string(snap->labels[i].value));
	}
	set(obj, "labels", labels);

	set(obj, "recoverQueueSize", Nan::New(snap->recover_queue_size));
	set(obj, "invalidNodeCount", Nan::New(snap->invalid_node_count));
	set(obj, "validationOpenFailures", Nan::New(snap->validation_open_failures));
	set(obj, "validationTlsHandshakeFailures", Nan::New(snap->validation_tls_handshake_failures));
	set(obj, "validationAuthFailures", Nan::New(snap->validation_auth_failures));
	set(obj, "delayQueueTimeoutCount", js_count(snap->delay_queue_timeout_count));
	set(obj, "commandCount", js_count(snap->command_count));
	set(obj, "retryCount", js_count(snap->retry_count));

	set(obj, "apiBlocking", js_count(snap->api_blocking));
	set(obj, "apiDeferred", js_count(snap->api_deferred));
	set(obj, "apiBackground", js_count(snap->api_background));

	set(obj, "cpu", Nan::New(snap->cpu));
	set(obj, "mem", js_count(snap->mem));

	Local<Array> event_loops = Nan::New<Array>(snap->event_loop_count);

	for (uint32_t i = 0; i < snap->event_loop_count; i++) {
		Local<Object> loop = Nan::New<Object>();
		set(loop, "processSize", Nan::New(snap->event_loops[i].process_size));
		set(loop, "queueSize", Nan::New(snap->event_loops[i].queue_size));
		Nan::Set(event_loops, i, loop);
	}
	set(obj, "eventLoops", event_loops);

	set(obj, "nodes", nodes_to_jsarray(snap->nodes, snap->nodes_count));
	set(obj, "nodesDeparted", nodes_to_jsarray(snap->nodes_departed, snap->nodes_departed_count));
	set(obj, "nodesDepartedPossiblyTruncated", Nan::New(snap->nodes_departed_possibly_truncated));

	set(obj, "latencyUnit", Nan::New((uint32_t)snap->latency_unit));
	set(obj, "latencyColumns", Nan::New((uint32_t)snap->latency_columns));
	set(obj, "latencyShift", Nan::New((uint32_t)snap->latency_shift));
	set(obj, "commandLatencies", latencies_to_jsobject(snap->command_latencies));

	return scope.Escape(obj);
}

static void *prepare(const Nan::FunctionCallbackInfo<Value> &info)
{
	Nan::HandleScope scope;
	AerospikeClient *client =
		Nan::ObjectWrap::Unwrap<AerospikeClient>(info.This());
	return new MetricsSnapshotCommand(client, info[0].As<Function>());
}

static void execute(uv_work_t *req)
{
	MetricsSnapshotCommand *cmd =
		reinterpret_cast<MetricsSnapshotCommand *>(req->data);
	LogInfo *log = cmd->log;

	// close() takes this lock before it frees the C client. See client.h.
	std::lock_guard<std::mutex> guard(cmd->client->metrics_lock);

	if (cmd->client->metrics_closed) {
		as_v8_debug(log, "Skipping the metrics snapshot: the client is closed");
		cmd->client_closed = true;
		return;
	}

	as_v8_debug(log, "Reading a metrics snapshot");
	aerospike_get_metrics_snapshot(cmd->as, &cmd->err, &cmd->snapshot);
}

static void respond(uv_work_t *req, int status)
{
	Nan::HandleScope scope;
	MetricsSnapshotCommand *cmd =
		reinterpret_cast<MetricsSnapshotCommand *>(req->data);

	if (cmd->IsError()) {
		cmd->ErrorCallback();
	}
	else if (cmd->client_closed || !cmd->snapshot) {
		Local<Value> argv[] = {Nan::Null(), Nan::Undefined()};
		cmd->Callback(2, argv);
	}
	else {
		Local<Value> argv[] = {Nan::Null(), snapshot_to_jsobject(cmd->snapshot)};
		cmd->Callback(2, argv);
	}

	delete cmd;
	delete req;
}

NAN_METHOD(AerospikeClient::MetricsSnapshot)
{
	TYPE_CHECK_REQ(info[0], IsFunction, "Callback must be a function");

	async_invoke(info, prepare, execute, respond);
}
