#pragma once

#include <cstdint>
#include <functional>
#include <string>
#include <vector>

namespace Api {

struct NetworkLatencyReport {
    double roundTripMs = 0.0;
    double p95Ms = 0.0;
    double browserMs = 0.0;
    double browserP95Ms = 0.0;
    std::uint64_t samples = 0;
    std::vector<double> rttSamples;
    std::vector<double> browserSamples;
};

struct NetworkMidiHandlers {
    std::function<void(const std::string& clientId, const std::string& name, std::uint64_t session)>
        attach;

    std::function<void(const std::string& clientId, std::uint64_t session)> detach;

    std::function<bool(const std::string& clientId, std::uint64_t session, const std::uint8_t* data,
                       int size)>
        midi;

    std::function<void(const std::string& clientId, std::uint64_t session,
                       const NetworkLatencyReport& report)>
        latency;
};

}  // namespace Api
