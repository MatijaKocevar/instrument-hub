#include "api/routes/RouteHelpers.h"

#include <juce_core/juce_core.h>

namespace Api {

namespace {
juce::var instrumentToVar(const PatchInstrumentState& instrument) {
    auto result = Routes::makeObject();
    auto* object = result.getDynamicObject();

    object->setProperty("id", juce::String(instrument.id));
    object->setProperty("name", juce::String(instrument.name));
    object->setProperty("kind", juce::String(instrument.kind));
    object->setProperty("pluginFormat", juce::String(instrument.pluginFormat));
    object->setProperty("pluginId", juce::String(instrument.pluginId));
    object->setProperty("pluginName", juce::String(instrument.pluginName));
    object->setProperty("pluginManufacturer", juce::String(instrument.pluginManufacturer));
    object->setProperty("pluginVersion", juce::String(instrument.pluginVersion));
    object->setProperty("samplePath", juce::String(instrument.samplePath));

    return result;
}
}  // namespace

juce::var stateToVar(const StateSnapshot& state) {
    auto root = Routes::makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("schemaVersion", state.schemaVersion);
    object->setProperty("revision", static_cast<juce::int64>(state.revision));

    auto application = Routes::makeObject();
    application.getDynamicObject()->setProperty("name", juce::String(state.applicationName));
    application.getDynamicObject()->setProperty("version", juce::String(state.applicationVersion));
    object->setProperty("application", application);

    object->setProperty("layout", juce::String(state.layout));
    object->setProperty("armedSlot", state.armedSlot);
    object->setProperty("uptimeMs", state.uptimeMs);

    juce::Array<juce::var> slots;

    for (const auto& slot : state.slots) {
        auto slotVar = Routes::makeObject();
        slotVar.getDynamicObject()->setProperty("index", slot.index);
        slotVar.getDynamicObject()->setProperty("name", juce::String(slot.name));
        slotVar.getDynamicObject()->setProperty("armed", slot.armed);
        slotVar.getDynamicObject()->setProperty("state", juce::String(slot.state));
        slotVar.getDynamicObject()->setProperty("warmState", juce::String(slot.warmState));
        slotVar.getDynamicObject()->setProperty("warm", slot.warm);
        slotVar.getDynamicObject()->setProperty("family", juce::String(slot.family));
        slotVar.getDynamicObject()->setProperty("familyName", juce::String(slot.familyName));
        slotVar.getDynamicObject()->setProperty("patch", juce::String(slot.patch));
        slotVar.getDynamicObject()->setProperty("patchName", juce::String(slot.patchName));
        slotVar.getDynamicObject()->setProperty("gain", static_cast<double>(slot.gain));
        slotVar.getDynamicObject()->setProperty("latencySamples", slot.latencySamples);
        slotVar.getDynamicObject()->setProperty("latencyMs", slot.latencyMs);
        slotVar.getDynamicObject()->setProperty("editorOpen", slot.editorOpen);
        slotVar.getDynamicObject()->setProperty("error", juce::String(slot.error));
        slots.add(slotVar);
    }

    object->setProperty("slots", juce::var(slots));

    juce::Array<juce::var> tracks;

    for (const auto& track : state.tracks) {
        auto trackVar = Routes::makeObject();
        auto* trackObject = trackVar.getDynamicObject();

        trackObject->setProperty("index", track.index);
        trackObject->setProperty("id", juce::String(track.id));
        trackObject->setProperty("name", juce::String(track.name));
        trackObject->setProperty("slot", track.slot);
        trackObject->setProperty("selected", track.selected);
        trackObject->setProperty("instrument", instrumentToVar(track.instrument));
        trackObject->setProperty("volumeStep", track.volumeStep);
        trackObject->setProperty("volumeDb", track.volumeDb);
        trackObject->setProperty("gain", track.gain);

        auto midiInput = Routes::makeObject();
        midiInput.getDynamicObject()->setProperty("source", juce::String(track.midiInput.source));
        midiInput.getDynamicObject()->setProperty("channel", track.midiInput.channel);
        trackObject->setProperty("midiInput", midiInput);

        auto midiActivity = Routes::makeObject();
        midiActivity.getDynamicObject()->setProperty(
            "count", static_cast<juce::int64>(track.midiActivity.count));
        midiActivity.getDynamicObject()->setProperty(
            "lastActivityMs", static_cast<juce::int64>(track.midiActivity.lastActivityMs));
        trackObject->setProperty("midiActivity", midiActivity);

        juce::Array<juce::var> hotFx;

        for (const auto& hot : track.hotFx) {
            auto hotVar = Routes::makeObject();
            auto* hotObject = hotVar.getDynamicObject();

            hotObject->setProperty("index", hot.index);
            hotObject->setProperty("id", juce::String(hot.id));
            hotObject->setProperty("name", juce::String(hot.name));
            hotObject->setProperty("bypassed", hot.bypassed);
            hotFx.add(hotVar);
        }

        trackObject->setProperty("hotFx", juce::var(hotFx));
        tracks.add(trackVar);
    }

    object->setProperty("tracks", juce::var(tracks));

    juce::Array<juce::var> pages;

    for (const auto& page : state.pages) {
        auto pageVar = Routes::makeObject();
        auto* pageObject = pageVar.getDynamicObject();

        pageObject->setProperty("id", juce::String(page.id));
        pageObject->setProperty("status", juce::String(page.status));

        juce::Array<juce::var> slotsForPage;

        for (const int slot : page.slots) slotsForPage.add(slot);

        pageObject->setProperty("slots", juce::var(slotsForPage));
        pageObject->setProperty("activeSlot", page.activeSlot);
        pageObject->setProperty("error", juce::String(page.error));
        pages.add(pageVar);
    }

    object->setProperty("pages", juce::var(pages));

    juce::Array<juce::var> families;

    for (const auto& family : state.families) {
        auto familyVar = Routes::makeObject();
        familyVar.getDynamicObject()->setProperty("id", juce::String(family.id));
        familyVar.getDynamicObject()->setProperty("name", juce::String(family.name));

        juce::Array<juce::var> patches;

        for (const auto& patch : family.patches) {
            auto patchVar = Routes::makeObject();
            patchVar.getDynamicObject()->setProperty("slot", patch.slot);
            patchVar.getDynamicObject()->setProperty("id", juce::String(patch.id));
            patchVar.getDynamicObject()->setProperty("name", juce::String(patch.name));
            patchVar.getDynamicObject()->setProperty("family", juce::String(patch.family));
            patchVar.getDynamicObject()->setProperty("familyName", juce::String(patch.familyName));

            patchVar.getDynamicObject()->setProperty("instrument",
                                                     instrumentToVar(patch.instrument));

            patchVar.getDynamicObject()->setProperty("volumeDb", patch.volumeDb);
            patchVar.getDynamicObject()->setProperty("pan", patch.pan);
            patchVar.getDynamicObject()->setProperty("mute", patch.mute);
            patchVar.getDynamicObject()->setProperty("solo", patch.solo);
            patchVar.getDynamicObject()->setProperty("colorIndex", patch.colorIndex);
            patchVar.getDynamicObject()->setProperty("warmState", juce::String(patch.warmState));
            patchVar.getDynamicObject()->setProperty("warm", patch.warm);
            patchVar.getDynamicObject()->setProperty("editorOpen", patch.editorOpen);
            patchVar.getDynamicObject()->setProperty("error", juce::String(patch.error));
            patchVar.getDynamicObject()->setProperty("latencySamples", patch.latencySamples);
            patchVar.getDynamicObject()->setProperty("latencyMs", patch.latencyMs);
            patches.add(patchVar);
        }

        familyVar.getDynamicObject()->setProperty("patches", juce::var(patches));
        families.add(familyVar);
    }

    object->setProperty("families", juce::var(families));

    auto master = Routes::makeObject();
    juce::Array<juce::var> masterFx;

    for (const auto& fx : state.master.fx) {
        auto entry = Routes::makeObject();
        auto* entryObject = entry.getDynamicObject();
        entryObject->setProperty("index", fx.index);
        entryObject->setProperty("id", juce::String(fx.id));
        entryObject->setProperty("name", juce::String(fx.name));
        entryObject->setProperty("bypassed", fx.bypassed);
        masterFx.add(entry);
    }

    master.getDynamicObject()->setProperty("fx", juce::var(masterFx));
    object->setProperty("master", master);

    object->setProperty("settings", settingsToVar(state.settings));
    object->setProperty("transport", transportToVar(state.transport));
    object->setProperty("arrangement", arrangementToVar(state.arrangement));
    object->setProperty("recording", recordingToVar(state.recording));

    auto project = Routes::makeObject();
    auto* projectObject = project.getDynamicObject();
    projectObject->setProperty("path", juce::String(state.project.path));
    projectObject->setProperty("name", juce::String(state.project.name));
    projectObject->setProperty("dirty", state.project.dirty);
    projectObject->setProperty("saved", state.project.saved);
    projectObject->setProperty("error", juce::String(state.project.error));
    object->setProperty("project", project);

    return root;
}

juce::var settingsToVar(const SettingsState& settings) {
    auto root = Routes::makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("masterGain", settings.masterGain);
    object->setProperty("masterBalance", settings.masterBalance);
    object->setProperty("masterLimiterThresholdDb", settings.masterLimiterThresholdDb);
    object->setProperty("inputGain", settings.inputGain);
    object->setProperty("midiChannel", settings.midiChannel);
    object->setProperty("metronome", settings.metronome);

    return root;
}

juce::var transportToVar(const TransportState& transport) {
    auto root = Routes::makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("playing", transport.playing);
    object->setProperty("bpm", transport.bpm);
    object->setProperty("ppq", transport.ppq);
    object->setProperty("positionSamples", static_cast<juce::int64>(transport.positionSamples));
    object->setProperty("positionTicks", static_cast<juce::int64>(transport.positionTicks));

    auto loop = Routes::makeObject();
    loop.getDynamicObject()->setProperty("enabled", transport.loop.enabled);
    loop.getDynamicObject()->setProperty("startTick",
                                         static_cast<juce::int64>(transport.loop.startTick));
    loop.getDynamicObject()->setProperty("endTick",
                                         static_cast<juce::int64>(transport.loop.endTick));
    object->setProperty("loop", loop);

    auto timeSignature = Routes::makeObject();
    timeSignature.getDynamicObject()->setProperty("numerator", transport.timeSignature.numerator);
    timeSignature.getDynamicObject()->setProperty("denominator",
                                                  transport.timeSignature.denominator);
    object->setProperty("timeSignature", timeSignature);

    object->setProperty("metronome", transport.metronome);
    object->setProperty("countInBars", transport.countInBars);
    object->setProperty("countingIn", transport.countingIn);
    object->setProperty("countInBarsRemaining", transport.countInBarsRemaining);
    object->setProperty("countInBeatsRemaining", transport.countInBeatsRemaining);
    object->setProperty("bar", transport.bar);
    object->setProperty("beat", transport.beat);
    object->setProperty("sixteenth", transport.sixteenth);
    object->setProperty("tapTempoBpm", transport.tapTempoBpm);
    object->setProperty("recording", transport.recording);

    juce::Array<juce::var> recordingTracks;

    for (const auto& trackId : transport.recordingTracks)
        recordingTracks.add(juce::String(trackId));

    object->setProperty("recordingTracks", juce::var(recordingTracks));
    object->setProperty("tempoLocked", transport.tempoLocked);

    return root;
}

}  // namespace Api
