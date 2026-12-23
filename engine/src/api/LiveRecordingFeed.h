#pragma once

#include "recording/RecordingTypes.h"

#include <atomic>
#include <cstdint>
#include <deque>
#include <map>
#include <mutex>
#include <string>

namespace httplib::ws {
class WebSocket;
}

namespace Api {

class LiveRecordingFeed final {
public:
    LiveRecordingFeed() = default;

    LiveRecordingFeed(const LiveRecordingFeed&) = delete;
    LiveRecordingFeed& operator=(const LiveRecordingFeed&) = delete;

    void publish(const ihub::recording::LivePreview& preview);

    void handleClient(httplib::ws::WebSocket& websocket, const std::atomic<bool>& running);

private:
    struct CachedNote {
        std::int64_t startTick = 0;
        std::int64_t durationTicks = 1;
        int pitch = 60;
        int velocity = 100;
        int channel = 1;
    };

    struct CachedTrack {
        std::int64_t clipStartTick = 0;
        std::int64_t clipLengthTicks = 1;
        std::int64_t liveLengthTicks = 0;
        std::int64_t loopLengthTicks = 0;
        std::map<std::string, CachedNote> notes;
    };

    struct StoredFrame {
        std::uint64_t sequence = 0;
        std::string json;
    };

    struct FeedState {
        std::string state = "idle";
        bool active = false;
        bool recording = false;
        bool countingIn = false;
        bool finalizing = false;
        bool loopEnabled = false;
        std::int64_t startTick = 0;
        std::int64_t currentTick = 0;
        std::int64_t lengthTicks = 0;
        std::int64_t loopStartTick = 0;
        std::int64_t loopEndTick = 0;
        std::map<std::string, CachedTrack> tracks;
    };

    void appendFrameLocked(std::uint64_t sequence, std::string json);

    std::string snapshotJsonLocked(std::uint64_t sequence) const;

    void storePreviewLocked(const ihub::recording::LivePreview& preview);

    mutable std::mutex mutex;
    std::deque<StoredFrame> frames;
    FeedState state;
    std::uint64_t latestSequence = 0;
    bool wasActive = false;

    static constexpr std::size_t maximumStoredFrames = 240;
};

}  // namespace Api
