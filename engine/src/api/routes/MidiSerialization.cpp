#include "api/routes/RouteHelpers.h"

#include <juce_core/juce_core.h>

namespace Api {

juce::var midiStateToVar(const MidiStateSnapshot& midi) {
    auto root = Routes::makeObject();
    auto* object = root.getDynamicObject();

    juce::Array<juce::var> inputs;

    for (const auto& input : midi.inputs) {
        auto item = Routes::makeObject();
        auto* itemObject = item.getDynamicObject();

        itemObject->setProperty("id", juce::String(input.id));
        itemObject->setProperty("name", juce::String(input.name));
        itemObject->setProperty("role", juce::String(input.role));
        itemObject->setProperty("port", juce::String(input.port));
        itemObject->setProperty("enabled", input.enabled);
        itemObject->setProperty("open", input.open);
        itemObject->setProperty("handshake", input.handshake);
        itemObject->setProperty("leds", input.leds);
        itemObject->setProperty("noteBase", input.noteBase);
        itemObject->setProperty("learnedNotes", input.learnedNotes);
        itemObject->setProperty("learnActive", input.learnActive);
        itemObject->setProperty("events", static_cast<juce::int64>(input.events));
        itemObject->setProperty("lastEvent", juce::String(input.lastEvent));
        itemObject->setProperty("error", juce::String(input.error));

        if (input.networkLatency.has_value()) {
            auto latency = Routes::makeObject();
            auto* latencyObject = latency.getDynamicObject();

            latencyObject->setProperty("roundTripMs", input.networkLatency->roundTripMs);
            latencyObject->setProperty("p95Ms", input.networkLatency->p95Ms);
            latencyObject->setProperty("oneWayMs", input.networkLatency->oneWayMs);
            latencyObject->setProperty("browserMs", input.networkLatency->browserMs);
            latencyObject->setProperty("browserP95Ms", input.networkLatency->browserP95Ms);
            latencyObject->setProperty("samples",
                                       static_cast<juce::int64>(input.networkLatency->samples));
            latencyObject->setProperty("ageMs",
                                       static_cast<juce::int64>(input.networkLatency->ageMs));

            itemObject->setProperty("networkLatency", latency);
        }

        if (input.latencyMeasurement.has_value()) {
            auto measurement = Routes::makeObject();
            auto* measurementObject = measurement.getDynamicObject();

            measurementObject->setProperty("state", juce::String(input.latencyMeasurement->state));
            measurementObject->setProperty(
                "remainingMs", static_cast<juce::int64>(input.latencyMeasurement->remainingMs));
            measurementObject->setProperty(
                "samples", static_cast<juce::int64>(input.latencyMeasurement->samples));
            measurementObject->setProperty("roundTripMs", input.latencyMeasurement->roundTripMs);
            measurementObject->setProperty("p95Ms", input.latencyMeasurement->p95Ms);
            measurementObject->setProperty("maxMs", input.latencyMeasurement->maxMs);
            measurementObject->setProperty("oneWayMs", input.latencyMeasurement->oneWayMs);
            measurementObject->setProperty("browserMs", input.latencyMeasurement->browserMs);
            measurementObject->setProperty("browserP95Ms", input.latencyMeasurement->browserP95Ms);
            measurementObject->setProperty("browserMaxMs", input.latencyMeasurement->browserMaxMs);

            itemObject->setProperty("latencyMeasurement", measurement);
        }

        inputs.add(item);
    }

    object->setProperty("inputs", juce::var(inputs));
    object->setProperty("inputCount", static_cast<int>(midi.inputs.size()));

    juce::Array<juce::var> routingSources;

    for (const auto& source : midi.routingSources) {
        auto item = Routes::makeObject();
        auto* itemObject = item.getDynamicObject();
        itemObject->setProperty("id", juce::String(source.id));
        itemObject->setProperty("name", juce::String(source.name));
        itemObject->setProperty("kind", juce::String(source.kind));
        itemObject->setProperty("available", source.available);
        routingSources.add(item);
    }

    object->setProperty("routingSources", juce::var(routingSources));

    object->setProperty("error", juce::String(midi.error));

    return root;
}

}  // namespace Api
