#pragma once

#include <cstdint>
#include <deque>
#include <mutex>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>
#include "command.h"
#include "conversions.h"

enum MetricsEventType {
	METRICS_EVENT_ENABLE,
	METRICS_EVENT_SNAPSHOT,
	METRICS_EVENT_NODE_CLOSE,
	METRICS_EVENT_DISABLE,
	// No listener call: the C client no longer keeps the listeners of an
	// enableMetrics(policy) call.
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
	// The enableMetrics(policy) call whose listeners it is for, or 0 for the
	// listeners of the client config.
	uintptr_t session;
	MetricsClusterSnapshot* cluster;
	MetricsNodeSnapshot* node;
};

// One enableMetrics() call.
class MetricsCommand : public AerospikeCommand {
public:
	MetricsCommand(AerospikeClient *client, v8::Local<v8::Function> callback_);
	~MetricsCommand();

	// Owned by the command, or by the client's MetricsContext once session
	// is set.
	MetricsAppPolicy* app_policy = NULL;
	uintptr_t session = 0;
	// The C client was asked to enable metrics.
	bool ran = false;
};

// Calls aerospike_enable_metrics() for the command, on a worker thread.
void metrics_enable(MetricsCommand* cmd);

// The metrics listeners of one client: those of the client config, and those
// of each enableMetrics(policy) call the C client may still call (a session).
//
// The C client keeps a listener's udata and can call the listener until its
// close thread ends, which it does not announce. So udata is a number that is
// looked up, never a pointer: a call with a number that is gone is ignored,
// and the context can be freed when the client closes.
class MetricsContext {
public:
	// Event-loop thread. The client's context, made when it has none; NULL
	// for a closed client.
	static MetricsContext* For(AerospikeClient* client);

	// The udata of the listeners of the client config.
	void* ConfigUdata() const { return reinterpret_cast<void*>(config_id); }

	// Event-loop thread. Takes over the policy of an enableMetrics(policy)
	// call with listeners; the result is the udata of its listeners.
	uintptr_t AddSession(MetricsAppPolicy* app);
	void RemoveSession(uintptr_t session);

	// C client threads: queue a listener call for the event-loop thread.
	as_status Queue(MetricsEventType type, uintptr_t session,
					struct as_cluster_s* cluster, struct as_node_s* node);

	// Ends the sessions the C client no longer keeps, once their queued
	// events have run. `session` is that of the enable call just made, or 0.
	// Needs client->metrics_lock.
	void PolicyChanged(uintptr_t session);

	// Event-loop thread only.
	void Deliver();
	// Frees the context, now or when the running listener returns. The
	// caller drops its pointer.
	void Close();
	// A connect holds the listener calls it causes: they run once it has
	// succeeded, and are dropped when it fails.
	void Hold();
	void Resume();
	void Discard();

private:
	explicit MetricsContext(AerospikeClient* client);
	~MetricsContext();
	bool Pop(MetricsEvent* event);
	void Run(MetricsEvent* event);
	void Invoke(v8::Local<v8::Function> callback, const char* name, int argc, v8::Local<v8::Value> argv[]);

	AerospikeClient* client;
	uintptr_t config_id;

	// Guards closed, events, sessions, retained and labels.
	std::mutex lock;
	bool closed = false;
	std::deque<MetricsEvent> events;
	// Changed on the event-loop thread only.
	std::unordered_map<uintptr_t, MetricsAppPolicy*> sessions;
	// The session whose policy the C client keeps, or 0.
	uintptr_t retained = 0;
	// The labels in effect since the last enable event.
	std::vector<std::pair<std::string, std::string>> labels;

	// Made and closed on the event-loop thread; Queue() signals it.
	uv_async_t* async;

	// Event-loop thread only.
	Nan::AsyncResource* resource;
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
