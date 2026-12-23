#pragma once

#include "NetworkMidi.h"

#include <atomic>
#include <cstdint>

namespace httplib {
class Server;
}

namespace Api {

class AuthGuard;
class LiveRecordingFeed;
class MeterSampler;
class StateBroadcast;

class WebSocketRoutes {
public:
    WebSocketRoutes(MeterSampler& meters, StateBroadcast& broadcast,
                    LiveRecordingFeed& recordingLive, const AuthGuard& auth,
                    const std::atomic<bool>& running);

    WebSocketRoutes(const WebSocketRoutes&) = delete;
    WebSocketRoutes& operator=(const WebSocketRoutes&) = delete;

    void setNetworkMidiHandlers(NetworkMidiHandlers handlers);

    void registerRoutes(httplib::Server& server);

    std::uint64_t getMeterFrameCount() const noexcept;

    int getActiveConnections() const noexcept;

private:
    MeterSampler& meters;
    StateBroadcast& broadcast;
    LiveRecordingFeed& recordingLive;
    const AuthGuard& auth;
    const std::atomic<bool>& running;

    NetworkMidiHandlers networkMidi;

    std::atomic<int> activeConnections{0};
    std::atomic<std::uint64_t> meterFramesSent{0};
    std::atomic<std::uint64_t> nextSession{1};
};

}  // namespace Api
