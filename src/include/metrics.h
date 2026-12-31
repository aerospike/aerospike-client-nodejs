#pragma once

#include <cstdint>
#include <deque>
#include <mutex>
#include <string>
#include <utility>
#include <vector>
#include "command.h"
#include "conversions.h"

enum MetricsEventType {
	METRICS_EVENT_ENABLE,
	METRICS_EVENT_SNAPSHOT,
	METRICS_EVENT_NODE_CLOSE,
	METRICS_EVENT_DISABLE,
	// No listener call: the listeners of an enableMetrics(policy) call are
	// no longer needed.
	METRICS_EVENT_SESSION_END
};

// The policy and listeners of one enableMetrics(policy) call. Made and freed
// on the event-loop thread.
struct MetricsAppPolicy {
	~MetricsAppPolicy();

	as_metrics_policy* policy = NULL;
	char* report_dir = NULL;

	Nan::Persistent<v8::Function> enable_callback;
	Nan::Persistent<v8::Function> snapshot_callback;
	Nan::Persistent<v8::Function> node_close_callback;
	Nan::Persistent<v8::Function> disable_callback;
};

// One metrics listener call. The C client calls the listeners on its own
// threads, so the data is copied there and the JS listener runs later on the
// event-loop thread.
struct MetricsEvent {
	MetricsEventType type;
	bool is_config;
	MetricsClusterSnapshot* cluster;
	MetricsNodeSnapshot* node;
	// Set on the enable event of an enableMetrics(policy) call: the listeners
	// that this and the following events are for. Owned by the event until
	// it is delivered.
	MetricsAppPolicy* app_policy;
};

// One enableMetrics() call.
class MetricsCommand : public AerospikeCommand {
public:
	MetricsCommand(AerospikeClient *client, v8::Local<v8::Function> callback_);
	~MetricsCommand();

	MetricsAppPolicy* app_policy = NULL;
	// The enable event took app_policy over.
	bool app_policy_queued = false;
	// The client's context when the call was made, if it had one.
	class MetricsContext* context = NULL;
};

// Calls aerospike_enable_metrics() for the command, on a worker thread.
void metrics_enable(MetricsCommand* cmd);

// What the C client hands to the metrics listeners: one per client that has
// metrics listeners. Close() frees what it holds, but the object itself is
// never freed: the C client can call a listener until its close thread ends,
// and does not say when that is.
class MetricsContext {
public:
	explicit MetricsContext(AerospikeClient* client);

	// C client threads: queue a listener call for the event-loop thread.
	as_status Queue(MetricsEventType type, bool is_config,
					struct as_cluster_s* cluster, struct as_node_s* node);

	// Releases policy listeners the C client no longer keeps, once the queued
	// events have run. Needs client->metrics_lock.
	void PolicyChanged();

	// Event-loop thread only.
	void Deliver();
	void Close();
	// A connect holds the listener calls it causes: they run once it has
	// succeeded, and are dropped when it fails.
	void Hold();
	void Resume();
	void Discard();

private:
	bool Pop(MetricsEvent* event);
	void Run(MetricsEvent* event);
	void Invoke(v8::Local<v8::Function> callback, const char* name, int argc, v8::Local<v8::Value> argv[]);
	void Release();

	AerospikeClient* client;

	// Guards closed, events, current and labels.
	std::mutex lock;
	bool closed = false;
	std::deque<MetricsEvent> events;
	// The app policy of the last queued enable event, and the labels in
	// effect since that event.
	MetricsAppPolicy* current = NULL;
	std::vector<std::pair<std::string, std::string>> labels;

	// Made and closed on the event-loop thread; Queue() signals it.
	uv_async_t* async;

	// Event-loop thread only.
	Nan::AsyncResource* resource;
	// The app policy whose listeners the delivered events are for.
	MetricsAppPolicy* session = NULL;
	// A listener is running, and it may close the client.
	bool delivering = false;
	// A connect is running.
	bool holding = false;
};

// C listeners
as_status enable_listener(as_error* err, void* udata);
as_status snapshot_listener(as_error* err, struct as_cluster_s* cluster, void* udata);
as_status node_close_listener(as_error* err, struct as_node_s* node, void* udata);
as_status disable_listener(as_error* err, struct as_cluster_s* cluster, void* udata);

as_status enable_listener_config(as_error* err, void* udata);
as_status snapshot_listener_config(as_error* err, struct as_cluster_s* cluster, void* udata);
as_status node_close_listener_config(as_error* err, struct as_node_s* node, void* udata);
as_status disable_listener_config(as_error* err, struct as_cluster_s* cluster, void* udata);
