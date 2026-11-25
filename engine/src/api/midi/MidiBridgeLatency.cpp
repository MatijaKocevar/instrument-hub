#include "api/MidiBridge.h"

#include <algorithm>
#include <cmath>
#include <string>

namespace Api {
namespace {

constexpr const char* networkPrefix = "net:";

double percentile(const std::vector<double>& values, double quantile) {
    if (values.empty()) return 0.0;

    std::vector<double> sorted = values;
    std::sort(sorted.begin(), sorted.end());

    const auto index =
        static_cast<std::size_t>(std::llround(quantile * static_cast<double>(sorted.size() - 1)));

    return sorted[std::min(index, sorted.size() - 1)];
}

double maximum(const std::vector<double>& values) {
    return values.empty() ? 0.0 : *std::max_element(values.begin(), values.end());
}

}  // namespace

bool MidiBridge::startLatencyMeasurement(const std::string& inputId, int seconds,
                                         std::string& error) {
    const std::string prefix = networkPrefix;

    if (inputId.rfind(prefix, 0) != 0) {
        error = "latency measurement needs a connected phone";
        return false;
    }

    const auto clientId = inputId.substr(prefix.size());
    const std::lock_guard<std::mutex> lock(networkMutex);
    const auto client = networkClients.find(clientId);

    if (client == networkClients.end() || !client->second.connected) {
        error = "the phone is not connected";
        return false;
    }

    auto& measurement = client->second.measurement;
    measurement = LatencyMeasurement{};
    measurement.state = LatencyMeasurement::State::running;
    measurement.endsAt =
        std::chrono::steady_clock::now() + std::chrono::seconds(std::clamp(seconds, 5, 120));

    return true;
}

void MidiBridge::finalizeLatencyMeasurements() {
    const std::lock_guard<std::mutex> lock(networkMutex);
    const auto now = std::chrono::steady_clock::now();

    for (auto& entry : networkClients) {
        auto& measurement = entry.second.measurement;

        if (measurement.state == LatencyMeasurement::State::running && now >= measurement.endsAt)
            finalizeLatencyMeasurement(measurement);
    }
}

void MidiBridge::finalizeLatencyMeasurement(LatencyMeasurement& measurement) {
    measurement.state = LatencyMeasurement::State::done;
    measurement.roundTripMs = percentile(measurement.rttSamples, 0.5);
    measurement.p95Ms = percentile(measurement.rttSamples, 0.95);
    measurement.maxMs = maximum(measurement.rttSamples);
    measurement.browserMs = percentile(measurement.browserSamples, 0.5);
    measurement.browserP95Ms = percentile(measurement.browserSamples, 0.95);
    measurement.browserMaxMs = maximum(measurement.browserSamples);
    measurement.rttSamples.clear();
    measurement.rttSamples.shrink_to_fit();
    measurement.browserSamples.clear();
    measurement.browserSamples.shrink_to_fit();
}

}  // namespace Api
