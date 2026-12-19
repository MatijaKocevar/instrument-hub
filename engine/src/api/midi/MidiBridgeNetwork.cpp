#include "api/MidiBridge.h"

#include <utility>

namespace Api {
namespace {
constexpr const char* networkPrefix = "net:";
constexpr std::size_t maxLatencySamples = 10000;
}  // namespace

bool MidiBridge::isNetworkId(const std::string& id) { return id.rfind(networkPrefix, 0) == 0; }

void MidiBridge::attachNetworkClient(const std::string& id, const std::string& name,
                                     std::uint64_t session) {
    std::array<bool, NetworkClient::noteCount> previousNotes{};
    std::uint16_t previousChannels = 0;

    {
        const std::lock_guard<std::mutex> lock(networkMutex);
        auto& client = networkClients[id];

        if (client.connected) {
            previousNotes = client.notes;
            previousChannels = client.channels;
        }

        client = NetworkClient{};
        client.session = session;
        client.name = name;
        client.connected = true;
        client.enabled = true;
    }

    releaseNetworkNotes(std::string(networkPrefix) + id, previousNotes, previousChannels);
}

void MidiBridge::detachNetworkClient(const std::string& id, std::uint64_t session) {
    std::array<bool, NetworkClient::noteCount> notes{};
    std::uint16_t channels = 0;

    {
        const std::lock_guard<std::mutex> lock(networkMutex);
        const auto client = networkClients.find(id);

        if (client == networkClients.end() || client->second.session != session) return;

        notes = client->second.notes;
        channels = client->second.channels;
        networkClients.erase(client);
    }

    releaseNetworkNotes(std::string(networkPrefix) + id, notes, channels);
}

bool MidiBridge::networkMidi(const std::string& id, std::uint64_t session, const std::uint8_t* data,
                             int size) {
    if (data == nullptr || size < 1 || size > 3) return false;

    const auto status = data[0];

    if (status >= 0xf0) return false;

    std::string name;

    {
        const std::lock_guard<std::mutex> lock(networkMutex);
        const auto client = networkClients.find(id);

        if (client == networkClients.end() || client->second.session != session ||
            !client->second.connected || !client->second.enabled) {
            return false;
        }

        const juce::MidiMessage message(data, size);
        client->second.events += 1;
        client->second.lastEvent = describeMessage(message);
        name = client->second.name;

        const auto type = status & 0xf0;
        const auto channel = status & 0x0f;

        if (size >= 3 && (type == 0x80 || type == 0x90)) {
            const auto note = data[1] & 0x7f;
            const auto index = channel * 128 + note;

            client->second.notes[static_cast<std::size_t>(index)] = type == 0x90 && data[2] > 0;
            client->second.channels |= static_cast<std::uint16_t>(1u << channel);
        }
    }

    return processMidiMessage(networkPrefix + id, juce::String(name),
                              juce::MidiMessage(data, size));
}

bool MidiBridge::setNetworkLatency(const std::string& id, std::uint64_t session,
                                   const NetworkLatencyReport& report) {
    const std::lock_guard<std::mutex> lock(networkMutex);
    const auto client = networkClients.find(id);

    if (client == networkClients.end() || client->second.session != session ||
        !client->second.connected) {
        return false;
    }

    const auto now = std::chrono::steady_clock::now();
    auto& rolling = client->second.latency;

    rolling.roundTripMs = report.roundTripMs;
    rolling.p95Ms = report.p95Ms;
    rolling.browserMs = report.browserMs;
    rolling.browserP95Ms = report.browserP95Ms;
    rolling.samples = report.samples;
    client->second.hasLatency = true;
    client->second.latencyAt = now;

    auto& measurement = client->second.measurement;

    if (measurement.state != LatencyMeasurement::State::running) return true;

    measurement.samples += static_cast<std::uint64_t>(report.rttSamples.size());

    for (const auto value : report.rttSamples) {
        if (measurement.rttSamples.size() >= maxLatencySamples) break;

        measurement.rttSamples.push_back(value);
    }

    for (const auto value : report.browserSamples) {
        if (measurement.browserSamples.size() >= maxLatencySamples) break;

        measurement.browserSamples.push_back(value);
    }

    if (now >= measurement.endsAt) finalizeLatencyMeasurement(measurement);

    return true;
}

bool MidiBridge::setNetworkEnabled(const std::string& id, bool enabled) {
    std::array<bool, NetworkClient::noteCount> notes{};
    std::uint16_t channels = 0;

    {
        const std::lock_guard<std::mutex> lock(networkMutex);
        const auto client = networkClients.find(id);

        if (client == networkClients.end()) return false;

        client->second.enabled = enabled;

        if (!enabled) {
            notes = client->second.notes;
            channels = client->second.channels;
            client->second.notes.fill(false);
            client->second.channels = 0;
        }
    }

    releaseNetworkNotes(std::string(networkPrefix) + id, notes, channels);

    return true;
}

std::optional<MidiInputDevice> MidiBridge::findNetworkDevice(const std::string& id) const {
    if (!isNetworkId(id)) return std::nullopt;

    const auto clientId = id.substr(std::string(networkPrefix).size());
    const std::lock_guard<std::mutex> lock(networkMutex);
    const auto client = networkClients.find(clientId);

    if (client == networkClients.end() || !client->second.connected) return std::nullopt;

    return MidiInputDevice{id, client->second.name, "WiFi"};
}

void MidiBridge::releaseNetworkNotes(std::string_view sourceId,
                                     std::array<bool, NetworkClient::noteCount> notes,
                                     std::uint16_t channels) {
    if (channels == 0) return;

    for (int channel = 0; channel < 16; ++channel) {
        if ((channels & (1u << channel)) == 0) continue;

        for (int note = 0; note < 128; ++note) {
            if (notes[static_cast<std::size_t>(channel * 128 + note)])
                (void)sendToSession(sourceId, juce::MidiMessage::noteOff(channel + 1, note));
        }

        (void)sendToSession(sourceId, juce::MidiMessage::controllerEvent(channel + 1, 64, 0));
        (void)sendToSession(sourceId, juce::MidiMessage::controllerEvent(channel + 1, 123, 0));
        (void)sendToSession(sourceId, juce::MidiMessage::controllerEvent(channel + 1, 120, 0));
    }
}

}  // namespace Api
