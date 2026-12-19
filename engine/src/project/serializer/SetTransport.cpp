#include "project/serializer/SetTransport.h"

#include "project/serializer/JsonFields.h"

namespace ihub::project::serializer {

using juce::var;

juce::var transportToVar(const TransportConfig& transport) {
    auto value = makeObject();
    auto* object = value.getDynamicObject();

    object->setProperty("bpm", transport.bpm);
    object->setProperty("positionPpq", transport.positionPpq);
    object->setProperty("playing", transport.playing);

    auto loop = makeObject();
    loop.getDynamicObject()->setProperty("enabled", transport.loop.enabled);
    loop.getDynamicObject()->setProperty("startTick",
                                         static_cast<juce::int64>(transport.loop.startTick));
    loop.getDynamicObject()->setProperty("endTick",
                                         static_cast<juce::int64>(transport.loop.endTick));
    object->setProperty("loop", loop);

    auto signature = makeObject();
    signature.getDynamicObject()->setProperty("numerator", transport.timeSignature.numerator);
    signature.getDynamicObject()->setProperty("denominator", transport.timeSignature.denominator);
    object->setProperty("timeSignature", signature);
    object->setProperty("metronome", transport.metronome);
    object->setProperty("countInBars", transport.countInBars);
    return value;
}

bool parseTransport(const var& value, const juce::String& context, TransportConfig& transport,
                    juce::String& error) {
    if (!value.isObject()) {
        error = context + ": expected an object";
        return false;
    }

    if (!readNumber(value, "bpm", context, transport.bpm, error, false) ||
        !readNumber(value, "positionPpq", context, transport.positionPpq, error, false) ||
        !readBool(value, "playing", context, transport.playing, error, false))
        return false;

    var loop;

    if (!readObject(value, "loop", context, loop, error, false)) return false;

    if (loop.isObject()) {
        juce::int64 startTick = static_cast<juce::int64>(transport.loop.startTick);
        juce::int64 endTick = static_cast<juce::int64>(transport.loop.endTick);

        if (!readBool(loop, "enabled", context + ".loop", transport.loop.enabled, error, false) ||
            !readInteger64(loop, "startTick", context + ".loop", startTick, error, false) ||
            !readInteger64(loop, "endTick", context + ".loop", endTick, error, false))
            return false;

        transport.loop.startTick = static_cast<std::int64_t>(startTick);
        transport.loop.endTick = static_cast<std::int64_t>(endTick);
    }

    var signature;

    if (!readObject(value, "timeSignature", context, signature, error, false)) return false;

    if (signature.isObject()) {
        if (!readInteger(signature, "numerator", context + ".timeSignature",
                         transport.timeSignature.numerator, 1, 32, error, false) ||
            !readInteger(signature, "denominator", context + ".timeSignature",
                         transport.timeSignature.denominator, 1, 32, error, false))
            return false;
    }

    if (!readBool(value, "metronome", context, transport.metronome, error, false) ||
        !readInteger(value, "countInBars", context, transport.countInBars, 0, 32, error, false))
        return false;

    return true;
}

}  // namespace ihub::project::serializer
