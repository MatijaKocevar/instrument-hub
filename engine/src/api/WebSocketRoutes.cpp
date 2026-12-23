#include "WebSocketRoutes.h"

#include "AuthGuard.h"
#include "LiveRecordingFeed.h"
#include "MeterSampler.h"
#include "StateBroadcast.h"

#include <httplib.h>
#include <juce_core/juce_core.h>

#include <chrono>
#include <cmath>
#include <cstdint>
#include <optional>
#include <string>
#include <utility>

namespace Api {
namespace {

constexpr unsigned char midiFrameTag = 1;
constexpr unsigned char latencyProbeTag = 2;
constexpr std::size_t latencyProbeBytes = 9;

bool isClientId(const std::string& value) {
    if (value.empty() || value.size() > 64) return false;

    for (const auto character : value) {
        const bool valid =
            (character >= 'a' && character <= 'z') || (character >= 'A' && character <= 'Z') ||
            (character >= '0' && character <= '9') || character == '-' || character == '_';

        if (!valid) return false;
    }

    return true;
}

std::string cleanName(const juce::String& value) {
    auto name = value.trim();

    if (name.isEmpty()) name = "Phone MIDI";

    return name.substring(0, 48).toStdString();
}

bool parseHello(const std::string& message, std::string& clientId, std::string& name) {
    if (message.empty() || message.front() != '{') return false;

    const auto parsed = juce::JSON::parse(juce::String(message));
    auto* object = parsed.getDynamicObject();

    if (object == nullptr) return false;

    const auto id = object->getProperty("id").toString().toStdString();

    if (!isClientId(id)) return false;

    clientId = id;
    name = cleanName(object->getProperty("name").toString());

    return true;
}

bool isControlType(const std::string& message, const char* type) {
    if (message.empty() || message.front() != '{') return false;

    const auto parsed = juce::JSON::parse(juce::String(message));
    auto* object = parsed.getDynamicObject();

    if (object == nullptr) return false;

    return object->getProperty("type").toString() == juce::String(type);
}

std::optional<NetworkLatencyReport> parseLatency(const std::string& message) {
    if (message.empty() || message.front() != '{') return std::nullopt;

    const auto parsed = juce::JSON::parse(juce::String(message));
    auto* object = parsed.getDynamicObject();

    if (object == nullptr) return std::nullopt;
    if (object->getProperty("type").toString() != "latency") return std::nullopt;

    const auto readNumber = [object](const char* name) -> std::optional<double> {
        const auto value = object->getProperty(name);

        if (!value.isDouble() && !value.isInt() && !value.isInt64()) return std::nullopt;

        const auto number = static_cast<double>(value);

        if (!std::isfinite(number) || number < 0.0 || number > 60000.0) return std::nullopt;

        return number;
    };

    const auto roundTrip = readNumber("rttMs");
    const auto p95 = readNumber("p95Ms");
    const auto browser = readNumber("browserMs");
    const auto browserP95 = readNumber("browserP95Ms");

    if (!roundTrip.has_value() || !p95.has_value() || !browser.has_value() ||
        !browserP95.has_value()) {
        return std::nullopt;
    }

    const auto samplesValue = object->getProperty("samples");

    if (!samplesValue.isInt() && !samplesValue.isInt64()) return std::nullopt;

    const auto samples = static_cast<juce::int64>(samplesValue);

    if (samples <= 0) return std::nullopt;

    NetworkLatencyReport report;
    report.roundTripMs = *roundTrip;
    report.p95Ms = *p95;
    report.browserMs = *browser;
    report.browserP95Ms = *browserP95;
    report.samples = static_cast<std::uint64_t>(samples);

    const auto readSamples = [object](const char* name) {
        std::vector<double> values;
        const auto stored = object->getProperty(name);
        auto* array = stored.getArray();

        if (array == nullptr) return values;

        values.reserve(static_cast<std::size_t>(juce::jmin(array->size(), 512)));

        for (const auto& item : *array) {
            if (values.size() >= 512) break;

            if (!item.isDouble() && !item.isInt() && !item.isInt64()) continue;

            const auto value = static_cast<double>(item);

            if (!std::isfinite(value) || value < 0.0 || value > 60000.0) continue;

            values.push_back(value);
        }

        return values;
    };

    report.rttSamples = readSamples("rtt");
    report.browserSamples = readSamples("browser");

    return report;
}

}  // namespace

WebSocketRoutes::WebSocketRoutes(MeterSampler& metersToUse, StateBroadcast& broadcastToUse,
                                 LiveRecordingFeed& recordingLiveToUse, const AuthGuard& authToUse,
                                 const std::atomic<bool>& runningToUse)
    : meters(metersToUse),
      broadcast(broadcastToUse),
      recordingLive(recordingLiveToUse),
      auth(authToUse),
      running(runningToUse) {}

void WebSocketRoutes::setNetworkMidiHandlers(NetworkMidiHandlers handlers) {
    networkMidi = std::move(handlers);
}

void WebSocketRoutes::registerRoutes(httplib::Server& server) {
    server.WebSocket(
        "/meters", [this](const httplib::Request& request, httplib::ws::WebSocket& websocket) {
            if (!auth.authorized(request)) {
                websocket.close(httplib::ws::CloseStatus::PolicyViolation, "unauthorized");
                return;
            }

            activeConnections.fetch_add(1, std::memory_order_acq_rel);

            websocket.set_read_timeout(0, 2000);

            std::uint64_t sentVersion = 0;
            bool awaitingAck = false;
            std::string incoming;

            while (running.load(std::memory_order_acquire) && websocket.is_open()) {
                if (!awaitingAck) {
                    const auto frame = meters.getLatestFrame();

                    if (frame.version != 0 && frame.version != sentVersion) {
                        if (!websocket.send(frame.json)) break;

                        sentVersion = frame.version;
                        awaitingAck = true;
                        meterFramesSent.fetch_add(1, std::memory_order_relaxed);
                    }
                }

                const auto result = websocket.read(incoming);

                if (result == httplib::ws::ReadResult::Fail) break;
                if (result == httplib::ws::ReadResult::Text && incoming == "ack")
                    awaitingAck = false;
            }

            if (websocket.is_open())
                websocket.close(httplib::ws::CloseStatus::Normal, "server stopping");

            activeConnections.fetch_sub(1, std::memory_order_acq_rel);
        });

    server.WebSocket(
        "/events", [this](const httplib::Request& request, httplib::ws::WebSocket& websocket) {
            if (!auth.authorized(request)) {
                websocket.close(httplib::ws::CloseStatus::PolicyViolation, "unauthorized");
                return;
            }

            activeConnections.fetch_add(1, std::memory_order_acq_rel);
            broadcast.handleClient(websocket);
            activeConnections.fetch_sub(1, std::memory_order_acq_rel);
        });

    server.WebSocket("/recording-live", [this](const httplib::Request& request,
                                               httplib::ws::WebSocket& websocket) {
        if (!auth.authorized(request)) {
            websocket.close(httplib::ws::CloseStatus::PolicyViolation, "unauthorized");
            return;
        }

        activeConnections.fetch_add(1, std::memory_order_acq_rel);
        recordingLive.handleClient(websocket, running);
        activeConnections.fetch_sub(1, std::memory_order_acq_rel);
    });

    server.WebSocket("/midi-input", [this](const httplib::Request& request,
                                           httplib::ws::WebSocket& websocket) {
        if (!auth.authorized(request)) {
            websocket.close(httplib::ws::CloseStatus::PolicyViolation, "unauthorized");
            return;
        }

        if (!networkMidi.attach || !networkMidi.detach || !networkMidi.midi) {
            websocket.close(httplib::ws::CloseStatus::InternalError, "network MIDI is unavailable");
            return;
        }

        activeConnections.fetch_add(1, std::memory_order_acq_rel);
        websocket.set_read_timeout(0, 5000);

        const auto session = nextSession.fetch_add(1, std::memory_order_acq_rel);
        std::string clientId;
        std::string name;
        bool attached = false;
        auto lastSeen = std::chrono::steady_clock::now();
        std::string incoming;

        while (running.load(std::memory_order_acquire) && websocket.is_open()) {
            const auto result = websocket.read(incoming);

            if (result == httplib::ws::ReadResult::Fail) break;

            const auto now = std::chrono::steady_clock::now();

            if (result == httplib::ws::ReadResult::Timeout) {
                if (attached && now - lastSeen > std::chrono::seconds(20)) break;

                continue;
            }

            lastSeen = now;

            if (!attached) {
                if (!parseHello(incoming, clientId, name)) {
                    websocket.close(httplib::ws::CloseStatus::PolicyViolation, "hello required");
                    break;
                }

                networkMidi.attach(clientId, name, session);
                attached = true;

                if (!websocket.send(R"({"type":"ready"})")) break;

                continue;
            }

            if (incoming.size() == latencyProbeBytes &&
                static_cast<unsigned char>(incoming.front()) == latencyProbeTag) {
                if (!websocket.send(incoming.data(), incoming.size())) break;

                continue;
            }

            if (incoming.size() >= 2 &&
                static_cast<unsigned char>(incoming.front()) == midiFrameTag) {
                const auto* data = reinterpret_cast<const std::uint8_t*>(incoming.data()) + 1;
                const auto size = static_cast<int>(incoming.size()) - 1;

                if (size <= 3) (void)networkMidi.midi(clientId, session, data, size);

                continue;
            }

            if (const auto report = parseLatency(incoming); report.has_value()) {
                if (networkMidi.latency) networkMidi.latency(clientId, session, *report);

                continue;
            }

            if (isControlType(incoming, "ping")) {
                if (!websocket.send(R"({"type":"pong"})")) break;

                continue;
            }

            if (isControlType(incoming, "bye")) break;
        }

        if (attached) networkMidi.detach(clientId, session);

        if (websocket.is_open()) websocket.close(httplib::ws::CloseStatus::Normal, "closing");

        activeConnections.fetch_sub(1, std::memory_order_acq_rel);
    });
}

std::uint64_t WebSocketRoutes::getMeterFrameCount() const noexcept {
    return meterFramesSent.load(std::memory_order_acquire);
}

int WebSocketRoutes::getActiveConnections() const noexcept {
    return activeConnections.load(std::memory_order_acquire);
}

}  // namespace Api
