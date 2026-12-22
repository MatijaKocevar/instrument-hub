#include "SetFile.h"

#include "../audio/AudioEngine.h"
#include "arrangement/ArrangementValidation.h"

#include <cmath>
#include <set>

namespace ihub::project {

std::string pluginStateEntryPath(std::string_view uuid) {
    return std::string(pluginStateDirectory) + "/" + std::string(uuid) + ".bin";
}

bool isValidPluginStateId(std::string_view id) noexcept {
    if (id.empty() || id.size() > 128) return false;

    for (const auto character : id) {
        const auto isAlpha =
            (character >= 'a' && character <= 'z') || (character >= 'A' && character <= 'Z');
        const auto isDigit = character >= '0' && character <= '9';

        if (!isAlpha && !isDigit && character != '-' && character != '_') return false;
    }

    return true;
}

std::string makePluginStateId() { return juce::Uuid().toString().toStdString(); }

bool isValidSlotColour(std::string_view colour) noexcept {
    if (colour.size() != 7 || colour.front() != '#') return false;

    for (std::size_t i = 1; i < colour.size(); ++i) {
        const auto character = colour[i];
        const auto isDigit = character >= '0' && character <= '9';
        const auto isLower = character >= 'a' && character <= 'f';
        const auto isUpper = character >= 'A' && character <= 'F';

        if (!isDigit && !isLower && !isUpper) return false;
    }

    return true;
}

const char* toString(SourceKind kind) noexcept {
    switch (kind) {
        case SourceKind::empty:
            return "empty";
        case SourceKind::plugin:
            return "plugin";
        case SourceKind::audioInput:
            return "audio-input";
        case SourceKind::sampler:
            return "sampler";
        case SourceKind::initTone:
            return "init-tone";
    }

    return "empty";
}

bool sourceKindFromString(std::string_view text, SourceKind& kind) noexcept {
    if (text == "empty") {
        kind = SourceKind::empty;
        return true;
    }
    if (text == "plugin") {
        kind = SourceKind::plugin;
        return true;
    }
    if (text == "audio-input") {
        kind = SourceKind::audioInput;
        return true;
    }
    if (text == "sampler") {
        kind = SourceKind::sampler;
        return true;
    }
    if (text == "init-tone") {
        kind = SourceKind::initTone;
        return true;
    }

    return false;
}

const char* toString(FxKind kind) noexcept {
    switch (kind) {
        case FxKind::builtin:
            return "builtin";
        case FxKind::plugin:
            return "plugin";
    }

    return "builtin";
}

bool fxKindFromString(std::string_view text, FxKind& kind) noexcept {
    if (text == "builtin") {
        kind = FxKind::builtin;
        return true;
    }
    if (text == "plugin") {
        kind = FxKind::plugin;
        return true;
    }

    return false;
}

float SlotConfig::volumeDb() const noexcept {
    if (gain <= 0.0f) return -60.0f;

    return juce::jlimit(-60.0f, 12.0f, 20.0f * std::log10(gain));
}

void SlotConfig::setVolumeDb(float decibels) noexcept {
    const auto clamped = juce::jlimit(-60.0f, 12.0f, decibels);
    gain = clamped <= -60.0f ? 0.0f : std::pow(10.0f, clamped / 20.0f);
}

const PluginStateChunk* SetFile::findPluginState(std::string_view uuid) const noexcept {
    for (const auto& chunk : pluginStates)
        if (chunk.uuid == uuid) return &chunk;

    return nullptr;
}

PluginStateChunk* SetFile::findPluginState(std::string_view uuid) noexcept {
    for (auto& chunk : pluginStates)
        if (chunk.uuid == uuid) return &chunk;

    return nullptr;
}

bool SetFile::validate(juce::String& error) const {
    const auto fail = [&error](const juce::String& message) {
        error = message;
        return false;
    };

    if (schemaVersion != currentVersion)
        return fail("unsupported set schema version " + juce::String(schemaVersion) +
                    " (expected " + juce::String(currentVersion) + ")");

    if (name.empty()) return fail("set name must not be empty");

    if (notes.size() > maximumSetNotesBytes)
        return fail("set notes are longer than " +
                    juce::String(static_cast<juce::int64>(maximumSetNotesBytes)) + " bytes");

    if (slots.size() > 64) return fail("a set can have at most 64 slots");

    if (!std::isfinite(transport.bpm) || transport.bpm < 20.0 || transport.bpm > 300.0)
        return fail("transport.bpm must be between 20 and 300");

    if (!std::isfinite(transport.positionPpq) || transport.positionPpq < 0.0)
        return fail("transport.positionPpq must be finite and non-negative");

    if (transport.loop.startTick < 0 ||
        transport.loop.startTick > ihub::arrangement::maxTimelineTicks ||
        transport.loop.endTick <= transport.loop.startTick ||
        transport.loop.endTick > ihub::arrangement::maxTimelineTicks)
        return fail(
            "transport.loop.startTick and endTick must form a non-empty range within the "
            "timeline limit");

    if (transport.timeSignature.numerator < 1 || transport.timeSignature.numerator > 32)
        return fail("transport.timeSignature.numerator must be between 1 and 32");

    if (transport.timeSignature.denominator < 1 || transport.timeSignature.denominator > 32 ||
        (transport.timeSignature.denominator & (transport.timeSignature.denominator - 1)) != 0)
        return fail("transport.timeSignature.denominator must be a power of two between 1 and 32");

    if (transport.countInBars < 0 || transport.countInBars > 32)
        return fail("transport.countInBars must be between 0 and 32");

    {
        std::string arrangementError;

        if (!ihub::arrangement::validateArrangementData(arrangement, nullptr, arrangementError))
            return fail("arrangement: " + juce::String(arrangementError));
    }

    if (audioAssets.size() > 1024) return fail("a project can reference at most 1024 audio assets");

    std::set<std::string> usedAssetIds;
    std::map<std::string, std::int64_t> assetLengths;
    std::uint64_t totalDecodedMediaBytes = 0;
    constexpr std::uint64_t maximumProjectDecodedMediaBytes = 2ull * 1024ull * 1024ull * 1024ull;

    for (const auto& asset : audioAssets) {
        if (!ihub::arrangement::isValidAssetId(asset.id))
            return fail("audio asset id is invalid: \"" + juce::String(asset.id) + "\"");

        if (!usedAssetIds.insert(asset.id).second)
            return fail("duplicate audio asset id: " + juce::String(asset.id));

        if (asset.format != "wav-float32")
            return fail("audio asset " + juce::String(asset.id) +
                        " has an unsupported format: " + juce::String(asset.format));

        if (asset.channels < 1 || asset.channels > 2)
            return fail("audio asset " + juce::String(asset.id) +
                        " channels must be between 1 and 2");

        if (!std::isfinite(asset.recordedSampleRate) ||
            asset.recordedSampleRate < ihub::arrangement::minRecordedSampleRate ||
            asset.recordedSampleRate > ihub::arrangement::maxRecordedSampleRate)
            return fail("audio asset " + juce::String(asset.id) +
                        " recordedSampleRate is out of range");

        if (!std::isfinite(asset.recordedBpm) ||
            asset.recordedBpm < ihub::arrangement::minRecordedBpm ||
            asset.recordedBpm > ihub::arrangement::maxRecordedBpm)
            return fail("audio asset " + juce::String(asset.id) + " recordedBpm is out of range");

        if (asset.lengthSamples < 0)
            return fail("audio asset " + juce::String(asset.id) +
                        " lengthSamples must be non-negative");

        const auto maximumFrames =
            static_cast<std::int64_t>(ihub::media::maximumDecodedAssetBytes /
                                      (static_cast<std::uint64_t>(asset.channels) * sizeof(float)));

        if (asset.lengthSamples > maximumFrames)
            return fail("audio asset " + juce::String(asset.id) +
                        " lengthSamples exceeds the 256 MiB decoded media budget");

        const auto assetBytes = static_cast<std::uint64_t>(asset.lengthSamples) *
                                static_cast<std::uint64_t>(asset.channels) * sizeof(float);
        totalDecodedMediaBytes += assetBytes;

        if (totalDecodedMediaBytes > maximumProjectDecodedMediaBytes)
            return fail("project audio media exceeds the 2 GiB decoded media budget");

        if (asset.peakBucketFrames < 1 || asset.peakBucketFrames > 65536)
            return fail("audio asset " + juce::String(asset.id) +
                        " peakBucketFrames is out of range");

        if (asset.peaks.size() > 1'000'000)
            return fail("audio asset " + juce::String(asset.id) +
                        " has too many waveform peak buckets");

        for (const auto& peak : asset.peaks) {
            if (!std::isfinite(peak.minimum) || !std::isfinite(peak.maximum)) {
                return fail("audio asset " + juce::String(asset.id) +
                            " contains non-finite waveform peaks");
            }
        }

        assetLengths[asset.id] = asset.lengthSamples;
    }

    for (const auto& clip : arrangement.clips) {
        const auto* audio = std::get_if<ihub::arrangement::AudioClip>(&clip);
        if (audio == nullptr) continue;

        const auto foundAsset = assetLengths.find(audio->assetId);
        if (foundAsset == assetLengths.end()) continue;

        if (audio->sourceOffsetSamples > foundAsset->second ||
            audio->lengthSamples > foundAsset->second - audio->sourceOffsetSamples) {
            return fail("clip " + juce::String(audio->id) +
                        ": sourceOffsetSamples + lengthSamples (" +
                        juce::String(static_cast<juce::int64>(audio->sourceOffsetSamples +
                                                              audio->lengthSamples)) +
                        ") exceeds audio asset " + juce::String(audio->assetId) + " length " +
                        juce::String(static_cast<juce::int64>(foundAsset->second)));
        }
    }

    std::set<int> usedIndices;
    std::set<std::string> usedStateIds;

    for (const auto& chunk : pluginStates) {
        if (!isValidPluginStateId(chunk.uuid))
            return fail("plugin state id is not a safe entry name: \"" + juce::String(chunk.uuid) +
                        "\"");

        if (!usedStateIds.insert(chunk.uuid).second)
            return fail("duplicate plugin state id: " + juce::String(chunk.uuid));

        if (chunk.format.empty())
            return fail("plugin state " + juce::String(chunk.uuid) + " has no format");
    }

    const auto checkStateReference = [this, &fail](const std::string& uuid,
                                                   const juce::String& context) {
        if (uuid.empty()) return fail(context + " has no plugin state id");

        if (findPluginState(uuid) == nullptr)
            return fail(context + " references missing plugin state " + juce::String(uuid));

        return true;
    };

    for (const auto& slot : slots) {
        if (slot.index < 0 || slot.index >= 64)
            return fail("slot index out of range: " + juce::String(slot.index));

        if (!usedIndices.insert(slot.index).second)
            return fail("duplicate slot index: " + juce::String(slot.index));

        const auto slotName = slot.name.empty() ? juce::String("slot ") + juce::String(slot.index)
                                                : juce::String(slot.name);

        if (!std::isfinite(slot.gain) || slot.gain < 0.0f || slot.gain > 4.0f)
            return fail(slotName + ": gain must be between 0 and 4");

        if (!isValidSlotColour(slot.colour))
            return fail(slotName + ": colour must be a #rrggbb hex string");

        if (!isValidMidiInputRoute(slot.midiInput))
            return fail(slotName + ": midiInput source or channel is invalid");

        if (slot.colorIndex < 0 || slot.colorIndex > maximumSlotColourIndex)
            return fail(slotName + ": colorIndex must be within 0.." +
                        juce::String(maximumSlotColourIndex));

        if (!std::isfinite(slot.pan) || slot.pan < -1.0f || slot.pan > 1.0f)
            return fail(slotName + ": pan must be between -1 and +1");

        if (!std::isfinite(slot.instrument.gain) || slot.instrument.gain < 0.0f ||
            slot.instrument.gain > 4.0f)
            return fail(slotName + ": instrument gain must be between 0 and 4");

        if (slot.instrument.kind == SourceKind::plugin) {
            if (slot.hasPluginState()) {
                if (!checkStateReference(slot.instrument.pluginState, slotName + ": instrument"))
                    return false;
            } else if (slot.instrument.pluginId.empty() && slot.instrument.pluginName.empty() &&
                       slot.instrument.name.empty()) {
                return fail(slotName + ": cold plugin patch has no descriptor");
            }
        }

        if (slot.instrument.kind == SourceKind::audioInput && slot.instrument.inputChannel < 0)
            return fail(slotName + ": input channel must be non-negative");

        for (std::size_t i = 0; i < slot.fxChain.size(); ++i) {
            const auto& fx = slot.fxChain[i];
            const auto context = slotName + ": fx[" + juce::String(static_cast<int>(i)) + "]";

            if (fx.kind == FxKind::plugin && !fx.pluginState.empty() &&
                !checkStateReference(fx.pluginState, context))
                return false;

            if (fx.id.empty()) return fail(context + " has no id");

            for (const auto& [key, value] : fx.parameters) {
                if (key.empty()) return fail(context + " has an empty parameter name");

                if (!std::isfinite(value))
                    return fail(context + ": parameter \"" + juce::String(key) +
                                "\" is not finite");
            }
        }
    }

    for (std::size_t i = 0; i < masterFxChain.size(); ++i) {
        const auto& fx = masterFxChain[i];
        const auto context = "master fx[" + juce::String(static_cast<int>(i)) + "]";

        if (fx.kind == FxKind::plugin && !fx.pluginState.empty() &&
            !checkStateReference(fx.pluginState, context))
            return false;

        if (fx.id.empty()) return fail(context + " has no id");

        for (const auto& [key, value] : fx.parameters) {
            if (key.empty()) return fail(context + " has an empty parameter name");

            if (!std::isfinite(value))
                return fail(context + ": parameter \"" + juce::String(key) + "\" is not finite");
        }
    }

    error.clear();
    return true;
}

bool SetFile::applyTo(AudioEngine::AudioEngine& engine, juce::String& error) const {
    if (!validate(error)) return false;

    if (engine.getNumSlots() != static_cast<int>(slots.size())) {
        error = "the engine has " + juce::String(engine.getNumSlots()) + " slots but the set has " +
                juce::String(static_cast<int>(slots.size()));
        return false;
    }

    for (const auto& slot : slots) {
        if (slot.index < 0 || slot.index >= engine.getNumSlots()) {
            error = "slot index " + juce::String(slot.index) + " does not exist in the engine";
            return false;
        }

        auto& live = engine.getSlot(slot.index);
        live.setGain(slot.muted ? 0.0f : slot.gain);

        if (slot.active)
            live.activate();
        else
            live.deactivate();
    }

    error.clear();
    return true;
}

}  // namespace ihub::project
