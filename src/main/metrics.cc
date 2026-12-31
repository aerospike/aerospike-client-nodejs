/*******************************************************************************
 * Copyright 2025 Aerospike, Inc.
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
#include "async.h"
#include "metrics.h"
#include "conversions.h"

extern "C" {
#include <aerospike/as_config_file.h>
}

using namespace v8;

// The enableMetrics(policy) call that this worker thread is running. The C
// client calls its enable listener on the same thread.
static thread_local MetricsCommand *enabling = NULL;

static void metrics_async_cb(uv_async_t *handle)
{
	reinterpret_cast<MetricsContext *>(handle->data)->Deliver();
}

static void metrics_async_close_cb(uv_handle_t *handle)
{
	delete reinterpret_cast<uv_async_t *>(handle);
}

static void free_event(MetricsEvent *event)
{
	delete event->cluster;
	delete event->node;
}

MetricsAppPolicy::~MetricsAppPolicy()
{
	if (policy != NULL) {
		if (report_dir) {
			cf_free(report_dir);
		}
		as_metrics_policy_destroy(policy);
		cf_free(policy);
	}

	enable_callback.Reset();
	snapshot_callback.Reset();
	node_close_callback.Reset();
	disable_callback.Reset();
}

MetricsCommand::MetricsCommand(AerospikeClient *client, v8::Local<v8::Function> callback_)
	: AerospikeCommand("Metrics", client, callback_) {}

MetricsCommand::~MetricsCommand()
{
	Nan::HandleScope scope;

	if (!app_policy_queued) {
		delete app_policy;
	}
}

void metrics_enable(MetricsCommand *cmd)
{
	enabling = cmd;
	aerospike_enable_metrics(cmd->as, &cmd->err, cmd->app_policy ? cmd->app_policy->policy : NULL);
	enabling = NULL;

	if (cmd->context) {
		cmd->context->PolicyChanged();
	}
}

MetricsContext::MetricsContext(AerospikeClient *client) : client(client)
{
	resource = new Nan::AsyncResource("aerospike:MetricsListeners");
	// The C client calls the listeners on its own threads, where only
	// uv_async_send() is safe.
	async = new uv_async_t;
	uv_async_init(uv_default_loop(), async, metrics_async_cb);
	async->data = this;
	// Metrics must not keep the process alive.
	uv_unref(reinterpret_cast<uv_handle_t *>(async));
}

// Copies what the JS listener needs while the cluster and node are still valid.
as_status MetricsContext::Queue(MetricsEventType type, bool is_config,
								struct as_cluster_s *cluster, struct as_node_s *node)
{
	std::lock_guard<std::mutex> guard(lock);

	if (closed) {
		return AEROSPIKE_OK;
	}

	MetricsEvent event = {type, is_config, NULL, NULL, NULL};

	if (type == METRICS_EVENT_ENABLE && !is_config && enabling) {
		event.app_policy = enabling->app_policy;
		enabling->app_policy_queued = true;
		current = event.app_policy;
	}

	if (type == METRICS_EVENT_ENABLE) {
		// The C client does not hand the labels in effect to a listener, so
		// they are taken here, when metrics start, by its rule: those of the
		// config file when it sets any, else those of the policy.
		aerospike *as = client->as;
		bool from_file = as->config_bitmap && as_field_is_set(as->config_bitmap, AS_METRICS_LABELS);
		as_vector *source = (is_config || from_file)
			? as->config.policies.metrics.labels
			: (current ? current->policy->labels : NULL);

		labels.clear();
		for (uint32_t i = 0; source && i < source->size; i++) {
			as_metrics_label *label = (as_metrics_label *)as_vector_get(source, i);
			labels.push_back(std::make_pair(std::string(label->name), std::string(label->value)));
		}
	}

	if (cluster) {
		event.cluster = new MetricsClusterSnapshot();
		metrics_cluster_snapshot(cluster, event.cluster);
		event.cluster->labels = labels;
	}

	if (node) {
		event.node = new MetricsNodeSnapshot();
		metrics_node_snapshot(node, event.node);
	}

	events.push_back(event);
	uv_async_send(async);
	return AEROSPIKE_OK;
}

void MetricsContext::PolicyChanged()
{
	std::lock_guard<std::mutex> guard(lock);

	if (closed || !client->as->cluster) {
		return;
	}
	// The C client's copy of the last policy: it calls those listeners again
	// when it restarts metrics. Only its enable and disable calls change the
	// copy, and both run under client->metrics_lock. enable_listener is the
	// listener of every enableMetrics(policy) call, and of nothing else.
	as_metrics_policy *kept = client->as->cluster->metrics_app_policy;

	if (kept && kept->metrics_listeners.enable_listener == enable_listener) {
		return;
	}
	current = NULL;
	events.push_back({METRICS_EVENT_SESSION_END, false, NULL, NULL, NULL});
	uv_async_send(async);
}

bool MetricsContext::Pop(MetricsEvent *event)
{
	std::lock_guard<std::mutex> guard(lock);

	if (closed || events.empty()) {
		return false;
	}
	*event = events.front();
	events.pop_front();
	return true;
}

void MetricsContext::Invoke(Local<Function> callback, const char *name, int argc, Local<Value> argv[])
{
	// A copy: the listener may close the client.
	LogInfo log = *client->log;
	as_v8_debug(&log, "Executing %s callback", name);

	Nan::TryCatch try_catch;

	resource->runInAsyncScope(Nan::GetCurrentContext()->Global(), callback, argc, argv);
	// A listener that throws must not take the process down. Converting the
	// thrown value runs its toString(), so that is skipped when error logging
	// is off.
	if (try_catch.HasCaught() && AS_LOG_LEVEL_ERROR <= log.level) {
		// The text is only valid when the conversion to a string worked.
		Nan::Utf8String message(try_catch.Exception());
		as_v8_error(&log, "%s metrics listener threw an exception: %s", name,
					message.length() > 0 ? *message : "unknown error");
	}
}

void MetricsContext::Run(MetricsEvent *event)
{
	Nan::HandleScope scope;

	// Events of a policy without a session have no listeners to go to.
	if (!event->is_config && !session) {
		return;
	}

	switch (event->type) {
	case METRICS_EVENT_ENABLE: {
		Local<Value> argv[] = {Nan::Null()};
		Invoke(Nan::New(event->is_config ? client->enable_callback : session->enable_callback),
			   "Enable", 1, argv);
		break;
	}
	case METRICS_EVENT_SNAPSHOT: {
		Local<Object> v8_cluster = Nan::New<Object>();
		cluster_snapshot_to_jsobject(event->cluster, v8_cluster, client->log);
		Local<Value> argv[] = {v8_cluster};
		Invoke(Nan::New(event->is_config ? client->snapshot_callback : session->snapshot_callback),
			   "Snapshot", 1, argv);
		break;
	}
	case METRICS_EVENT_NODE_CLOSE: {
		Local<Object> v8_node = Nan::New<Object>();
		node_snapshot_to_jsobject(event->node, v8_node, client->log);
		Local<Value> argv[] = {v8_node};
		Invoke(Nan::New(event->is_config ? client->node_close_callback : session->node_close_callback),
			   "Node Close", 1, argv);
		break;
	}
	case METRICS_EVENT_DISABLE: {
		Local<Object> v8_cluster = Nan::New<Object>();
		cluster_snapshot_to_jsobject(event->cluster, v8_cluster, client->log);
		Local<Value> argv[] = {v8_cluster};
		Invoke(Nan::New(event->is_config ? client->disable_callback : session->disable_callback),
			   "Disable", 1, argv);
		break;
	}
	case METRICS_EVENT_SESSION_END:
		break;
	}
}

void MetricsContext::Deliver()
{
	if (delivering || holding) {
		return;
	}
	delivering = true;

	MetricsEvent event;

	while (Pop(&event)) {
		if (event.app_policy) {
			// A new enableMetrics(policy) call; the one before is over.
			delete session;
			session = event.app_policy;
		}
		else if (event.type == METRICS_EVENT_SESSION_END) {
			delete session;
			session = NULL;
		}
		Run(&event);
		free_event(&event);
	}
	delivering = false;

	bool was_closed;
	{
		std::lock_guard<std::mutex> guard(lock);
		was_closed = closed;
	}
	if (was_closed) {
		// A listener closed the client.
		Release();
	}
}

void MetricsContext::Hold()
{
	holding = true;
}

void MetricsContext::Resume()
{
	holding = false;

	std::lock_guard<std::mutex> guard(lock);

	if (!closed) {
		uv_async_send(async);
	}
}

void MetricsContext::Discard()
{
	holding = false;

	std::lock_guard<std::mutex> guard(lock);

	for (MetricsEvent &event : events) {
		free_event(&event);
		if (event.app_policy == current) {
			current = NULL;
		}
		delete event.app_policy;
	}
	events.clear();
}

void MetricsContext::Close()
{
	{
		std::lock_guard<std::mutex> guard(lock);

		if (closed) {
			return;
		}
		closed = true;
	}
	// A running listener still uses what Release() frees; Deliver() calls
	// it once that listener has returned.
	if (!delivering) {
		Release();
	}
}

// Once closed, no thread queues an event or reads current. Runs once.
void MetricsContext::Release()
{
	if (!async) {
		return;
	}
	Nan::HandleScope scope;

	uv_close(reinterpret_cast<uv_handle_t *>(async), metrics_async_close_cb);
	async = NULL;

	for (MetricsEvent &event : events) {
		free_event(&event);
		delete event.app_policy;
	}
	std::deque<MetricsEvent>().swap(events);
	std::vector<std::pair<std::string, std::string>>().swap(labels);

	delete session;
	session = NULL;
	current = NULL;

	delete resource;
	resource = NULL;
}

static as_status queue_metrics_event(void *udata, MetricsEventType type, bool is_config,
									 struct as_cluster_s *cluster, struct as_node_s *node)
{
	MetricsContext *context = reinterpret_cast<MetricsContext *>(udata);
	if (!context) {
		return AEROSPIKE_OK;
	}
	return context->Queue(type, is_config, cluster, node);
}

// Listeners of an enableMetrics(policy) call.

as_status enable_listener(as_error *err, void *udata)
{
	return queue_metrics_event(udata, METRICS_EVENT_ENABLE, false, NULL, NULL);
}

as_status snapshot_listener(as_error *err, struct as_cluster_s *cluster, void *udata)
{
	return queue_metrics_event(udata, METRICS_EVENT_SNAPSHOT, false, cluster, NULL);
}

as_status node_close_listener(as_error *err, struct as_node_s *node, void *udata)
{
	return queue_metrics_event(udata, METRICS_EVENT_NODE_CLOSE, false, NULL, node);
}

as_status disable_listener(as_error *err, struct as_cluster_s *cluster, void *udata)
{
	return queue_metrics_event(udata, METRICS_EVENT_DISABLE, false, cluster, NULL);
}

// Listeners of the client config.

as_status enable_listener_config(as_error *err, void *udata)
{
	return queue_metrics_event(udata, METRICS_EVENT_ENABLE, true, NULL, NULL);
}

as_status snapshot_listener_config(as_error *err, struct as_cluster_s *cluster, void *udata)
{
	return queue_metrics_event(udata, METRICS_EVENT_SNAPSHOT, true, cluster, NULL);
}

as_status node_close_listener_config(as_error *err, struct as_node_s *node, void *udata)
{
	return queue_metrics_event(udata, METRICS_EVENT_NODE_CLOSE, true, NULL, node);
}

as_status disable_listener_config(as_error *err, struct as_cluster_s *cluster, void *udata)
{
	return queue_metrics_event(udata, METRICS_EVENT_DISABLE, true, cluster, NULL);
}
