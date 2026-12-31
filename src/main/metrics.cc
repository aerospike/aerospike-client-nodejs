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
#include <mutex>
#include <unordered_map>
#include "async.h"
#include "metrics.h"
#include "conversions.h"

extern "C" {
#include <aerospike/as_config_file.h>
}

using namespace v8;

// What a listener's udata stands for. See MetricsContext.
static std::mutex registry_lock;
static std::unordered_map<uintptr_t, MetricsContext *> registry;
static uintptr_t registry_next = 1;

static uintptr_t registry_add(MetricsContext *context)
{
	std::lock_guard<std::mutex> guard(registry_lock);
	uintptr_t id = registry_next++;
	registry[id] = context;
	return id;
}

// Waits for a listener call that is using the entry.
static void registry_remove(uintptr_t id)
{
	std::lock_guard<std::mutex> guard(registry_lock);
	registry.erase(id);
}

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

	if (!session) {
		delete app_policy;
	}
}

void metrics_enable(MetricsCommand *cmd)
{
	cmd->ran = true;
	aerospike_enable_metrics(cmd->as, &cmd->err, cmd->app_policy ? cmd->app_policy->policy : NULL);

	// Read here, not when the call was made: another call may have made it.
	MetricsContext *context = cmd->client->metrics_context;
	if (context) {
		context->PolicyChanged(cmd->session);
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

	config_id = registry_add(this);
}

MetricsContext *MetricsContext::For(AerospikeClient *client)
{
	MetricsContext *context = client->metrics_context;

	if (context || client->closed) {
		return context;
	}
	// Making one runs the async_hooks init hooks, and so JavaScript, which
	// may close the client or enable metrics on it.
	MetricsContext *made = new MetricsContext(client);
	context = client->metrics_context;

	if (context || client->closed) {
		made->Close();
		return context;
	}
	client->metrics_context = made;
	return made;
}

MetricsContext::~MetricsContext()
{
	Nan::HandleScope scope;

	// After this no C client thread reaches the context.
	registry_remove(config_id);
	for (const auto &entry : sessions) {
		registry_remove(entry.first);
	}

	uv_close(reinterpret_cast<uv_handle_t *>(async), metrics_async_close_cb);

	for (MetricsEvent &event : events) {
		free_event(&event);
	}
	for (const auto &entry : sessions) {
		delete entry.second;
	}
	delete resource;
}

uintptr_t MetricsContext::AddSession(MetricsAppPolicy *app)
{
	uintptr_t session = registry_add(this);

	std::lock_guard<std::mutex> guard(lock);
	sessions[session] = app;
	return session;
}

void MetricsContext::RemoveSession(uintptr_t session)
{
	registry_remove(session);

	MetricsAppPolicy *app = NULL;
	{
		std::lock_guard<std::mutex> guard(lock);
		auto found = sessions.find(session);

		if (found != sessions.end()) {
			app = found->second;
			sessions.erase(found);
		}
	}
	delete app;
}

// Copies what the JS listener needs while the cluster and node are still valid.
as_status MetricsContext::Queue(MetricsEventType type, uintptr_t session,
								struct as_cluster_s *cluster, struct as_node_s *node)
{
	std::lock_guard<std::mutex> guard(lock);

	if (closed) {
		return AEROSPIKE_OK;
	}

	MetricsEvent event = {type, session, NULL, NULL};

	if (type == METRICS_EVENT_ENABLE) {
		// The C client does not hand the labels in effect to a listener, so
		// they are taken here, when metrics start, by its rule: those of the
		// config file when it sets any, else those of the policy.
		aerospike *as = client->as;
		bool from_file = as->config_bitmap && as_field_is_set(as->config_bitmap, AS_METRICS_LABELS);
		as_vector *source = NULL;

		if (!session || from_file) {
			source = as->config.policies.metrics.labels;
		}
		else {
			auto found = sessions.find(session);
			source = found != sessions.end() ? found->second->policy->labels : NULL;
		}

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

void MetricsContext::PolicyChanged(uintptr_t session)
{
	std::lock_guard<std::mutex> guard(lock);

	if (closed || !client->as->cluster) {
		return;
	}
	// The C client's copy of the last policy: it calls those listeners again
	// when it restarts metrics. While the client is open, only its enable
	// and disable calls change the copy, and both run under
	// client->metrics_lock. enable_listener is the
	// listener of every enableMetrics(policy) call, and of nothing else, and
	// the udata says which call.
	as_metrics_policy *kept = client->as->cluster->metrics_app_policy;
	uintptr_t keep = 0;

	if (kept && kept->metrics_listeners.enable_listener == enable_listener) {
		keep = reinterpret_cast<uintptr_t>(kept->metrics_listeners.udata);
	}

	// The session kept until now, and the one of this call if the C client
	// did not take its policy.
	if (retained && retained != keep) {
		events.push_back({METRICS_EVENT_SESSION_END, retained, NULL, NULL});
	}
	if (session && session != keep && session != retained) {
		events.push_back({METRICS_EVENT_SESSION_END, session, NULL, NULL});
	}
	retained = keep;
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

	// The listeners of the session; it stays until this thread removes it.
	MetricsAppPolicy *app = NULL;

	if (event->session) {
		std::lock_guard<std::mutex> guard(lock);
		auto found = sessions.find(event->session);

		if (found == sessions.end()) {
			return;
		}
		app = found->second;
	}

	switch (event->type) {
	case METRICS_EVENT_ENABLE: {
		Local<Value> argv[] = {Nan::Null()};
		Invoke(Nan::New(app ? app->enable_callback : client->enable_callback),
			   "Enable", 1, argv);
		break;
	}
	case METRICS_EVENT_SNAPSHOT: {
		Local<Object> v8_cluster = Nan::New<Object>();
		cluster_snapshot_to_jsobject(event->cluster, v8_cluster, client->log);
		Local<Value> argv[] = {v8_cluster};
		Invoke(Nan::New(app ? app->snapshot_callback : client->snapshot_callback),
			   "Snapshot", 1, argv);
		break;
	}
	case METRICS_EVENT_NODE_CLOSE: {
		Local<Object> v8_node = Nan::New<Object>();
		node_snapshot_to_jsobject(event->node, v8_node, client->log);
		Local<Value> argv[] = {v8_node};
		Invoke(Nan::New(app ? app->node_close_callback : client->node_close_callback),
			   "Node Close", 1, argv);
		break;
	}
	case METRICS_EVENT_DISABLE: {
		Local<Object> v8_cluster = Nan::New<Object>();
		cluster_snapshot_to_jsobject(event->cluster, v8_cluster, client->log);
		Local<Value> argv[] = {v8_cluster};
		Invoke(Nan::New(app ? app->disable_callback : client->disable_callback),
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
		if (event.type == METRICS_EVENT_SESSION_END) {
			RemoveSession(event.session);
		}
		else {
			Run(&event);
		}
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
		delete this;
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

	std::deque<MetricsEvent> dropped;
	{
		std::lock_guard<std::mutex> guard(lock);
		dropped.swap(events);
	}
	for (MetricsEvent &event : dropped) {
		if (event.type == METRICS_EVENT_SESSION_END) {
			RemoveSession(event.session);
		}
		free_event(&event);
	}
}

void MetricsContext::Close()
{
	{
		std::lock_guard<std::mutex> guard(lock);
		closed = true;
	}
	// A running listener still uses the context; Deliver() frees it once
	// that listener has returned.
	if (!delivering) {
		delete this;
	}
}

static as_status queue_metrics_event(void *udata, MetricsEventType type, bool is_config,
									 struct as_cluster_s *cluster, struct as_node_s *node)
{
	uintptr_t id = reinterpret_cast<uintptr_t>(udata);

	// Held for the call, so the context is not freed under it.
	std::lock_guard<std::mutex> guard(registry_lock);
	auto found = registry.find(id);

	if (found == registry.end()) {
		return AEROSPIKE_OK;
	}
	return found->second->Queue(type, is_config ? 0 : id, cluster, node);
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
