/*******************************************************************************
 * Copyright 2013-2023 Aerospike, Inc.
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
#include "client.h"
#include "command.h"
#include "metrics.h"

extern "C" {
#include <aerospike/as_metrics.h>
#include <aerospike/as_status.h>
}

using namespace v8;

NAN_METHOD(AerospikeClient::DisableMetrics)
{
	TYPE_CHECK_REQ(info[0], IsFunction, "Callback must be a function");

	AerospikeClient *client =
		Nan::ObjectWrap::Unwrap<AerospikeClient>(info.This());
	AsyncCommand *cmd =
		new AsyncCommand("DisableMetrics", client, info[0].As<Function>());

	LogInfo *log = cmd->log;

	{
		// Waits for an enableMetrics() call that is running on a worker thread.
		std::lock_guard<std::mutex> guard(client->metrics_lock);

		// close() frees the C client, and metrics are off then.
		if (!client->metrics_closed) {
			aerospike_disable_metrics(client->as, &cmd->err);

			MetricsContext *context = client->metrics_context;
			if (context) {
				context->PolicyChanged(0);
			}
		}
	}

	if (cmd->err.code == AEROSPIKE_METRICS_CONFLICT) {
		as_v8_warn(log, cmd->err.message);
		as_error_reset(&cmd->err);
	}

	if (cmd->err.code != AEROSPIKE_OK) {
		cmd->ErrorCallback(&cmd->err);
		goto Cleanup;
	}
	else{
		Local<Value> argv[] = {Nan::Null(), Nan::Null()};
		cmd->Callback(2, argv);
	}

Cleanup:
	delete cmd;
}