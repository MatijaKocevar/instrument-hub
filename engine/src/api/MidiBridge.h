#pragma once

#include "MidiRouting.h"
#include "Server.h"
#include "api/midi/MidiGridMap.h"
#include "api/midi/MidiInputBackend.h"

#include <juce_audio_devices/juce_audio_devices.h>

#include <atomic>
#include <chrono>
#include <cstdint>
#include <functional>
#include <map>
#include <memory>
#include <mutex>
#include <optional>
#include <string>
#include <string_view>
#include <vector>

namespace Controller {
class LaunchpadDriver;
}

namespace ihub::settings {
class SettingsStore;
}

namespace Api {

class MidiBridge final : private juce::MidiInputCallback {
public:
    static constexpr int learnTimeoutMs = 10000;

    MidiBridge();
    explicit MidiBridge(std::unique_ptr<MidiInputBackend> backend);
    ~MidiBridge() override;

    void setLaunchpad(Controller::LaunchpadDriver* driver);

    void setSettingsStore(ihub::settings::SettingsStore* store);

    using MidiSink = std::function<bool(std::string_view sourceId, const juce::MidiMessage&)>;
    void setMidiSink(MidiSink sink);

    void setPadSink(std::function<bool(int pad, bool pressed)> sink);

    bool forwardMidiMessage(std::string_view deviceId, const juce::String& deviceName,
                            const juce::MidiMessage& message);

    bool sendToSession(const juce::MidiMessage& message);

    bool sendToSession(std::string_view sourceId, const juce::MidiMessage& message);

    bool processMidiMessage(const std::string& deviceId, const juce::String& deviceName,
                            const juce::MidiMessage& message);

    static bool isNetworkId(const std::string& id);

    void attachNetworkClient(const std::string& id, const std::string& name, std::uint64_t session);

    void detachNetworkClient(const std::string& id, std::uint64_t session);

    bool networkMidi(const std::string& id, std::uint64_t session, const std::uint8_t* data,
                     int size);

    bool setNetworkLatency(const std::string& id, std::uint64_t session,
                           const NetworkLatencyReport& report);

    bool startLatencyMeasurement(const std::string& inputId, int seconds, std::string& error);

    using RestoreHandler = std::function<void()>;
    void setRestoreHandler(RestoreHandler handler);

    MidiStateSnapshot snapshot();

    bool updateInput(const MidiInputPatch& patch, std::string& error);

    bool setInputEnabled(const std::string& id, bool enabled, std::string& error);

    static std::string roleForName(const juce::String& name);

    static std::string portForName(const juce::String& name);

    static std::vector<MidiInputState> enumerateInputs();

private:
    struct Monitor {
        std::unique_ptr<MidiInputHandle> input;
        std::uint64_t events = 0;
        std::string lastEvent;
    };

    struct GridEntry {
        MidiGridMap map;
        juce::String client;
        juce::String port;
        std::string error;
        bool dirty = false;
        std::chrono::steady_clock::time_point learnDeadline{};
    };

    struct LatencyMeasurement {
        enum class State { idle, running, done };

        State state = State::idle;
        std::chrono::steady_clock::time_point endsAt{};
        std::uint64_t samples = 0;
        std::vector<double> rttSamples;
        std::vector<double> browserSamples;
        double roundTripMs = 0.0;
        double p95Ms = 0.0;
        double maxMs = 0.0;
        double browserMs = 0.0;
        double browserP95Ms = 0.0;
        double browserMaxMs = 0.0;
    };

    struct NetworkClient {
        static constexpr int noteCount = 16 * 128;

        std::uint64_t session = 0;
        std::string name;
        bool enabled = true;
        bool connected = false;
        std::uint64_t events = 0;
        std::string lastEvent;
        NetworkLatencyReport latency;
        bool hasLatency = false;
        std::chrono::steady_clock::time_point latencyAt{};
        LatencyMeasurement measurement;
        std::array<bool, noteCount> notes{};
        std::uint16_t channels = 0;
    };

    void handleIncomingMidiMessage(juce::MidiInput* source,
                                   const juce::MidiMessage& message) override;

    std::vector<MidiInputDevice> listDevices() const;
    bool openInput(const MidiInputDevice& device, std::string& error);
    void restoreStoredInputs();
    void rememberInput(const MidiInputDevice& device);
    void forgetInput(const MidiInputDevice& device);

    MidiInputState makeState(const MidiInputDevice& device) const;
    MidiInputState makeNetworkState(const MidiInputDevice& device) const;
    void applyGridState(MidiInputState& state, const std::string& id) const;
    void appendNetworkInputs(MidiStateSnapshot& state) const;
    std::optional<MidiInputDevice> findNetworkDevice(const std::string& id) const;
    bool setNetworkEnabled(const std::string& id, bool enabled);
    void finalizeLatencyMeasurements();
    static void finalizeLatencyMeasurement(LatencyMeasurement& measurement);
    void releaseNetworkNotes(std::string_view sourceId,
                             std::array<bool, NetworkClient::noteCount> notes,
                             std::uint16_t channels);
    bool routeGridMessage(const std::string& id, const juce::MidiMessage& message);
    void restoreGridConfigs();
    void persistGridSettings();
    void removeGridSetting(const juce::String& client, const juce::String& port);
    void expireLearnTimeouts();

    void closeInputs();

    static std::string describeMessage(const juce::MidiMessage& message);

    std::unique_ptr<MidiInputBackend> inputBackend;
    ihub::settings::SettingsStore* settingsStore = nullptr;

    std::atomic<Controller::LaunchpadDriver*> launchpad{nullptr};

    mutable std::mutex sinkMutex;
    std::atomic<MidiSink*> midiSink{nullptr};
    std::vector<std::unique_ptr<MidiSink>> midiSinkStorage;

    mutable std::mutex padSinkMutex;
    std::function<bool(int pad, bool pressed)> padSink;

    mutable std::mutex monitorMutex;
    std::map<std::string, Monitor> monitors;

    mutable std::mutex gridMutex;
    std::map<std::string, GridEntry> grids;

    mutable std::mutex networkMutex;
    std::map<std::string, NetworkClient> networkClients;

    mutable std::mutex settingsMutex;

    mutable std::mutex restoreMutex;
    RestoreHandler restoreHandler;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(MidiBridge)
};

}  // namespace Api
