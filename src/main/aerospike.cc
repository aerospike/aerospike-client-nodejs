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

#include "client.h"
#include "js_bridge.h"
#include "enums.h"
#include "policy.h"
#include "operations.h"
#include "expressions.h"
#include "log.h"
#include "conversions.h"
#include "conformance.h"

extern "C" {
#include <aerospike/as_event.h>
#include <aerospike/as_log.h>
#include <aerospike/as_async_proto.h>
}

#include "transaction.h"
#include "hyperloglog.h"
#include "vector.h"

#define export(__name, __value)                                                \
	Nan::Set(target, Nan::New(__name).ToLocalChecked(), __value)

using namespace v8;

/*******************************************************************************
 *  FUNCTIONS
 ******************************************************************************/

NAN_METHOD(register_as_event_loop)
{
	Nan::HandleScope();

	if (!as_event_set_external_loop_capacity(1)) {
		return Nan::ThrowError("Unable to register default event loop");
	}

	as_policy_event policy;
	as_policy_event_init(&policy);
	eventpolicy_from_jsobject(&policy, info[0].As<Object>(), &g_log_info);

	as_event_loop *loop;
	as_error err;
	as_status status =
		as_set_external_event_loop(&err, &policy, uv_default_loop(), &loop);
	if (status != AEROSPIKE_OK) {
		char errmsg[128 + AS_ERROR_MESSAGE_MAX_SIZE];
		snprintf(errmsg, sizeof(errmsg),
				 "Unable to register default event loop: %s [%i]", err.message,
				 err.code);
		return Nan::ThrowError(errmsg);
	}
	uv_update_time(uv_default_loop());
}

NAN_METHOD(release_as_event_loop)
{
	Nan::HandleScope();
	as_event_close_loops();
}

NAN_METHOD(ref_as_event_loop)
{
	Nan::HandleScope();
	as_event_loop *loop = as_event_loop_find(uv_default_loop());
	uv_ref((uv_handle_t *)loop->wakeup);
}

NAN_METHOD(unref_as_event_loop)
{
	Nan::HandleScope();
	as_event_loop *loop = as_event_loop_find(uv_default_loop());
	uv_unref((uv_handle_t *)loop->wakeup);
}

NAN_METHOD(get_cluster_count)
{
	Nan::HandleScope();
	uint32_t count = as_async_get_cluster_count();
	info.GetReturnValue().Set(Nan::New(count));
}

NAN_METHOD(setDefaultLogging)
{
	Nan::HandleScope();
	if (info[0]->IsObject()) {
		if (log_from_jsobject(&g_log_info, info[0].As<Object>()) ==
			AS_NODE_PARAM_OK) {
			if (g_log_info.level < 0) {
				// common logging does not support log level "OFF"
				as_log_set_level(AS_LOG_LEVEL_ERROR);
				as_log_set_callback(NULL);
			}
			else {
				as_log_set_level(g_log_info.level);
				as_log_set_callback(as_log_callback_fnct);
			}
		}
	}
}

NAN_METHOD(wrapHLL) {
    Nan::HandleScope scope;

    if (info.Length() > 0 && info[0]->IsBoolean()) {
		g_wrap_hll = Nan::To<bool>(info[0]).FromJust();
    }
    else{
    	return Nan::ThrowError("wrapHLL requires exactly one boolean argument");
    }
}

NAN_METHOD(client)
{
	Nan::HandleScope();
	Local<Object> config = info[0].As<Object>();
	info.GetReturnValue().Set(AerospikeClient::NewInstance(config));
}

NAN_METHOD(transaction)
{
	Nan::HandleScope();

	Local<Object> capacity_obj = info[0].As<Object>();
	info.GetReturnValue().Set(Transaction::NewInstance(capacity_obj));
}

/**
 *  aerospike object.
 */
// Stops the JavaScript seed provider and hook bridges at process exit, so a
// connect still waiting on one returns before the worker threads are joined.
NAN_METHOD(stopJsBridges)
{
	JsBridge::StopAll();
}

NAN_MODULE_INIT(Aerospike)
{
	Nan::HandleScope scope;

	AerospikeClient::Init();
	Transaction::Init();
	HyperLogLog::Init();
	Nan::Set(
	    target,
	    Nan::New("HyperLogLog").ToLocalChecked(),
	    Nan::New(HyperLogLog::constructor())
	);
	NAN_EXPORT(target, client);
	NAN_EXPORT(target, transaction);
	NAN_EXPORT(target, get_cluster_count);
	NAN_EXPORT(target, register_as_event_loop);
	NAN_EXPORT(target, release_as_event_loop);
	NAN_EXPORT(target, ref_as_event_loop);
	NAN_EXPORT(target, wrapHLL);
	NAN_EXPORT(target, setVectorClass);
	NAN_EXPORT(target, vectorEncode);
	NAN_EXPORT(target, vectorDecode);
	NAN_EXPORT(target, vectorEncodeFloat16);
	NAN_EXPORT(target, vectorFloat16Values);
	NAN_EXPORT(target, unref_as_event_loop);
	NAN_EXPORT(target, setDefaultLogging);
	NAN_EXPORT(target, stopJsBridges);
	// Internal, for the L1 conformance runner only (test/discovery/l1).
	Nan::Set(target, Nan::New("_conformance").ToLocalChecked(),
			 Nan::GetFunction(Nan::New<v8::FunctionTemplate>(conformance)).ToLocalChecked());

	// enumerations
	export("bitwise", bitwise_enum_values());
	export("cdtOpContext", cdtOpContext());
	export("ctxType", ctxType());
	export("hll", hll_enum_values());
	export("indexDataType", indexDataType());
	export("indexType", indexType());
	export("jobStatus", jobStatus());
	export("language", languages());
	export("lists", list_enum_values());
	export("maps", map_enum_values());
	export("predicates", predicates());
	export("exp", exp_opcode_values());
	export("log", log_enum_values());
	export("scalarOperations", scalar_opcode_values());
	export("listOperations", list_opcode_values());
	export("mapOperations", map_opcode_values());
	export("bitOperations", bit_opcode_values());
	export("hllOperations", hll_opcode_values());
	export("expOperations", expop_opcode_values());
	export("string", string_enum_values());
	export("stringOperations", string_opcode_values());
	export("cdtOperations", cdt_opcode_values());
	export("policy", policy());
	export("status", status());
	export("subcode", subcode());
	export("ttl", ttl_enum_values());
	export("auth", auth_mode_enum_values());
	export("discoveryDefaults", discovery_defaults());
	export("batchTypes", batchTypes());
	export("queryDuration", queryDuration());
	export("binDataType", binDataType());
	export("order", order());
	export("orderByFlags", orderByFlags());
	export("vectorElementType", vectorElementType());
	export("vectorDistanceMetric", vectorDistanceMetric());
	export("metricsLatencyUnit", metricsLatencyUnit());
	export("privilegeCode", privilegeCode());
	export("pathModifyFlags", pathModifyFlags());
	export("pathSelectFlags", pathSelectFlags());
	export("expReadFlags", expReadFlags());
	export("expWriteFlags", expWriteFlags());
	export("abortStatus", abortStatus());
	export("commitStatus", commitStatus());
	export("txnState", txnState());
	export("txnCapacity", txnCapacity());
}

NODE_MODULE(aerospike, Aerospike);
