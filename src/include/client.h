/***************************************************************************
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

#pragma once

#include <node.h>
#include <nan.h>

extern "C" {
#include <aerospike/aerospike.h>
}

#include "log.h"
#include <atomic>
#include <mutex>
#include <vector>

class JsBridge;
class MetricsContext;
class JsNamedProvider;

#define TYPE_CHECK_REQ(val, type, msg)                                         \
	if (!val->type())                                                          \
	return Nan::ThrowTypeError(msg)
#define TYPE_CHECK_OPT(val, type, msg)                                         \
	if (!(val->IsNull() || val->IsUndefined() || val->type()))                 \
	return Nan::ThrowTypeError(msg)
#define TYPE_CHECK_OPT_ERR(err, val, type, msg)                                \
	if (!(val->IsNull() || val->IsUndefined() || val->type()))                 \
	return as_error_update(err, AEROSPIKE_ERR_PARAM, msg)

#define UDF_MAX_MODULE_NAME 255
#define UDF_MAX_FUNCTION_NAME 255

/*******************************************************************************
 *  CLASS
 ******************************************************************************/

class AerospikeClient : public Nan::ObjectWrap {

	/***************************************************************************
	 *  PUBLIC
	 **************************************************************************/

  public:
	static void Init();
	static v8::Local<v8::Value> NewInstance(v8::Local<v8::Object> config);

	aerospike *as;
	// Lives as long as the client, so the client can still log after it closes.
	LogInfo log_info;
	LogInfo *log = &log_info;
	uv_async_t asyncEventCb;
	bool closed = false;

	char *report_dir = NULL;

	// The ip_map array this client allocated from Config#ipMap. The client
	// frees it after aerospike_destroy(), and never frees as->config.ip_map:
	// a config file can point that at the C client's own copy, which the C
	// client frees itself.
	as_addr_map *ip_map = NULL;
	uint32_t ip_map_size = 0;

	// Bridges of a JavaScript seed provider and credentials hook. With any,
	// connect runs on a worker thread, so the JavaScript thread stays free to
	// answer the C client's first refresh.
	std::vector<JsBridge *> js_bridges;
	// What the C client hands to the metrics listeners; see MetricsContext.
	// Made and dropped on the JavaScript thread; a worker thread reads it
	// with metrics_lock held.
	std::atomic<MetricsContext *> metrics_context{NULL};
	// Seed provider factories registered by name, which the config file can
	// select; the client owns them and frees them on the JavaScript thread.
	std::vector<JsNamedProvider *> js_named;
	// A connect running on a worker thread, and a close() asked for meanwhile.
	bool connecting = false;
	bool close_pending = false;

	// Held by the metrics calls that use the C client off the JavaScript
	// thread: metricsSnapshot(), enableMetrics(), and the usage count of a
	// batch or UDF query call (the count only, not the command). close() sets
	// the flag under it before it frees the C client, so such a call has ended
	// or is skipped. disableMetrics() holds it so it never overlaps an enable.
	std::mutex metrics_lock;
	bool metrics_closed = false;
	Nan::Persistent<v8::Function> enable_callback;
	Nan::Persistent<v8::Function> snapshot_callback;
	Nan::Persistent<v8::Function> node_close_callback;
	Nan::Persistent<v8::Function> disable_callback;

	/***************************************************************************
	 *  PRIVATE
	 **************************************************************************/

  private:
	AerospikeClient();
	~AerospikeClient();

	static inline Nan::Persistent<v8::Function> &constructor()
	{
		static Nan::Persistent<v8::Function> my_constructor;
		return my_constructor;
	}

	static NAN_METHOD(New);

	/***********************************************************************
		 *  CLIENT OPERATIONS
		 **********************************************************************/

	static NAN_METHOD(AddSeedHost);
	static NAN_METHOD(ApplyAsync);
	static NAN_METHOD(BatchExists);
	static NAN_METHOD(BatchGet);
	static NAN_METHOD(BatchReadAsync);
	static NAN_METHOD(BatchWriteAsync);
	static NAN_METHOD(BatchApply);
	static NAN_METHOD(BatchRemove);
	static NAN_METHOD(BatchSelect);
	static NAN_METHOD(ContextFromBase64);
	static NAN_METHOD(ContextToBase64);
	static NAN_METHOD(ChangePassword);
	static NAN_METHOD(Close);
	static NAN_METHOD(Connect);
	static NAN_METHOD(DisableMetrics);
	static NAN_METHOD(EnableMetrics);
	static NAN_METHOD(ExpressionToBase64);
	static NAN_METHOD(ExistsAsync);
	static NAN_METHOD(GetAsync);
	static NAN_METHOD(GetNodes);
	static NAN_METHOD(Routing);
	static NAN_METHOD(GetStats);
	static NAN_METHOD(HasPendingAsyncCommands);
	static NAN_METHOD(HasJsBridges);
	static NAN_METHOD(InfoAny);
	static NAN_METHOD(InfoForeach);
	static NAN_METHOD(InfoHost);
	static NAN_METHOD(InfoNode);
	static NAN_METHOD(IsConnected);
	static NAN_METHOD(JobInfo);
	static NAN_METHOD(MetricsSnapshot);
	static NAN_METHOD(OperateAsync);
	static NAN_METHOD(PrivilegeGrant);
	static NAN_METHOD(PrivilegeRevoke);
	static NAN_METHOD(PutAsync);
	static NAN_METHOD(QueryApply);
	static NAN_METHOD(QueryAsync);
	static NAN_METHOD(QueryBackground);
	static NAN_METHOD(QueryForeach);
	static NAN_METHOD(QueryPages);
	static NAN_METHOD(QueryRole);
	static NAN_METHOD(QueryRoles);
	static NAN_METHOD(QueryUser);
	static NAN_METHOD(QueryUsers);
	static NAN_METHOD(Register);
	static NAN_METHOD(RemoveAsync);
	static NAN_METHOD(RemoveSeedHost);
	static NAN_METHOD(RoleCreate);
	static NAN_METHOD(RoleDrop);
	static NAN_METHOD(RoleGrant);
	static NAN_METHOD(RoleRevoke);
	static NAN_METHOD(RoleSetWhitelist);
	static NAN_METHOD(RoleSetQuotas);
	static NAN_METHOD(ScanBackground);
	static NAN_METHOD(ScanAsync);
	static NAN_METHOD(ScanPages);
	static NAN_METHOD(SelectAsync);
	static NAN_METHOD(SetLogLevel);
	static NAN_METHOD(SetPassword);
	static NAN_METHOD(SetupEventCb);
	static NAN_METHOD(SetXDRFilter);
	static NAN_METHOD(TransactionAbort);
	static NAN_METHOD(TransactionCommit);
	static NAN_METHOD(Truncate);
	static NAN_METHOD(UDFRemove);
	static NAN_METHOD(UDFScan);
	static NAN_METHOD(UserCreate);
	static NAN_METHOD(UserCreatePKI);
	static NAN_METHOD(UserDrop);
	static NAN_METHOD(IndexCreate);
	static NAN_METHOD(IndexRemove);
};
