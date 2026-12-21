#include "api/StateStore.h"

#include "api/Routes.h"

#include <algorithm>
#include <cmath>
#include <limits>
#include <utility>

namespace Api {

namespace {
constexpr std::int64_t maxTimelineTicks = 1'000'000'000'000'000;
constexpr int maxCountInBars = 32;
constexpr int maxTimeSignatureValue = 32;

bool isPowerOfTwo(int value) noexcept { return value > 0 && (value & (value - 1)) == 0; }

bool readLoopPatch(const juce::var& value, TransportLoopState& loop, std::string& error) {
    if (!value.isObject()) {
        error = "loop must be an object";
        return false;
    }

    const auto& properties = value.getDynamicObject()->getProperties();

    for (int index = 0; index < properties.size(); ++index) {
        const auto& name = properties.getName(index);
        const auto& item = properties.getValueAt(index);

        if (name.toString() == "enabled") {
            if (!detail::readBool(item, "loop.enabled", loop.enabled, error)) return false;
        } else if (name.toString() == "startTick") {
            if (!detail::readInteger(item, "loop.startTick", 0, maxTimelineTicks, loop.startTick,
                                     error))
                return false;
        } else if (name.toString() == "endTick") {
            if (!detail::readInteger(item, "loop.endTick", 0, maxTimelineTicks, loop.endTick,
                                     error))
                return false;
        } else {
            error = "unknown loop field: " + name.toString().toStdString();
            return false;
        }
    }

    if (loop.endTick <= loop.startTick) {
        error = "loop.endTick must be greater than loop.startTick";
        return false;
    }

    return true;
}

bool readTimeSignaturePatch(const juce::var& value, TransportTimeSignatureState& signature,
                            std::string& error) {
    if (!value.isObject()) {
        error = "timeSignature must be an object";
        return false;
    }

    const auto& properties = value.getDynamicObject()->getProperties();

    for (int index = 0; index < properties.size(); ++index) {
        const auto& name = properties.getName(index);
        const auto& item = properties.getValueAt(index);

        if (name.toString() == "numerator") {
            std::int64_t parsed = 0;

            if (!detail::readInteger(item, "timeSignature.numerator", 1, maxTimeSignatureValue,
                                     parsed, error))
                return false;

            signature.numerator = static_cast<int>(parsed);
        } else if (name.toString() == "denominator") {
            std::int64_t parsed = 0;

            if (!detail::readInteger(item, "timeSignature.denominator", 1, maxTimeSignatureValue,
                                     parsed, error))
                return false;

            if (!isPowerOfTwo(static_cast<int>(parsed))) {
                error = "timeSignature.denominator must be a power of two between 1 and 32";
                return false;
            }

            signature.denominator = static_cast<int>(parsed);
        } else {
            error = "unknown timeSignature field: " + name.toString().toStdString();
            return false;
        }
    }

    if (!isPowerOfTwo(signature.denominator)) {
        error = "timeSignature.denominator must be a power of two between 1 and 32";
        return false;
    }

    return true;
}
}  // namespace

TransportState StateStore::getTransport() const {
    TransportProvider provider;
    TransportState current;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        current = transport;
        provider = transportProvider;
    }

    if (provider != nullptr) {
        try {
            return provider();
        } catch (...) {
        }
    }

    return current;
}

bool StateStore::updateTransport(const juce::var& patch, std::string& error, int& status) {
    status = 400;
    error.clear();

    if (!patch.isObject()) {
        error = "request body must be a JSON object";
        return false;
    }

    TransportHandler handler;
    const TransportState current = getTransport();
    TransportState next;

    {
        const std::lock_guard<std::mutex> lock(mutex);
        next = current;
        const auto& properties = patch.getDynamicObject()->getProperties();

        for (int index = 0; index < properties.size(); ++index) {
            const auto& name = properties.getName(index);
            const auto& value = properties.getValueAt(index);

            if (name.toString() == "playing") {
                if (!detail::readBool(value, "playing", next.playing, error)) return false;
            } else if (name.toString() == "bpm") {
                double parsed = 0.0;

                if (!detail::readNumber(value, "bpm", 20.0, 300.0, parsed, error)) return false;

                next.bpm = parsed;
            } else if (name.toString() == "ppq") {
                double parsed = 0.0;

                if (!detail::readNumber(value, "ppq", 0.0, 1.0e9, parsed, error)) return false;

                next.ppq = parsed;
            } else if (name.toString() == "positionSamples") {
                std::int64_t parsed = 0;

                if (!detail::readInteger(value, "positionSamples", 0,
                                         std::numeric_limits<std::int64_t>::max(), parsed, error)) {
                    return false;
                }

                next.positionSamples = parsed;
            } else if (name.toString() == "loop") {
                if (!readLoopPatch(value, next.loop, error)) return false;
            } else if (name.toString() == "timeSignature") {
                if (!readTimeSignaturePatch(value, next.timeSignature, error)) return false;
            } else if (name.toString() == "metronome") {
                if (!detail::readBool(value, "metronome", next.metronome, error)) return false;
            } else if (name.toString() == "countInBars") {
                std::int64_t parsed = 0;

                if (!detail::readInteger(value, "countInBars", 0, maxCountInBars, parsed, error))
                    return false;

                next.countInBars = static_cast<int>(parsed);
            } else if (name.toString() == "tapTempo") {
                bool parsed = false;

                if (!detail::readBool(value, "tapTempo", parsed, error)) return false;
            } else {
                error = "unknown transport field: " + name.toString().toStdString();
                return false;
            }
        }

        handler = transportHandler;
    }

    if (handler != nullptr) {
        std::string handlerError;
        int handlerStatus = 400;

        if (!handler(next, patch, handlerError, handlerStatus)) {
            error = handlerError.empty() ? "the transport change was rejected" : handlerError;
            status = handlerStatus >= 100 ? handlerStatus : 400;
            return false;
        }
    }

    {
        const std::lock_guard<std::mutex> lock(mutex);
        transport = next;
    }

    notifyEdited("transport", -1);
    notifyChanged("transport", -1);

    return true;
}

void StateStore::setTransportHandler(TransportHandler handler) {
    const std::lock_guard<std::mutex> lock(mutex);
    transportHandler = std::move(handler);
}

void StateStore::setTransportProvider(TransportProvider provider) {
    const std::lock_guard<std::mutex> lock(mutex);
    transportProvider = std::move(provider);
}

}  // namespace Api
