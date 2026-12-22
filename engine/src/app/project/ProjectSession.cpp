#include "ProjectSession.h"

#include "SessionConfig.h"
#include "SessionSlotMapping.h"

#include "controller/MappingModel.h"
#include "controller/MappingYaml.h"
#include "project/Serializer.h"

#include <string>
#include <utility>

namespace ihub::app {

namespace {

std::string trimLine(const std::string& line) {
    const auto begin = line.find_first_not_of(" \t\r");

    if (begin == std::string::npos) return {};

    const auto end = line.find_last_not_of(" \t\r");
    return line.substr(begin, end - begin + 1);
}

bool looksLikeLegacyMapping(const std::string& yaml) {
    std::size_t start = 0;

    while (start <= yaml.size()) {
        const auto end = yaml.find('\n', start);
        const auto line = trimLine(
            yaml.substr(start, end == std::string::npos ? std::string::npos : end - start));

        if (line.rfind("schemaVersion:", 0) == 0) {
            const auto value = trimLine(line.substr(std::string("schemaVersion:").size()));
            return value == "1" || value == "\"1\"" || value == "'1'";
        }

        if (end == std::string::npos) break;
        start = end + 1;
    }

    return false;
}

std::string yamlQuoted(const std::string& value) {
    std::string out = "\"";

    for (const char character : value) {
        switch (character) {
            case '\\':
                out += "\\\\";
                break;
            case '"':
                out += "\\\"";
                break;
            case '\n':
                out += "\\n";
                break;
            case '\r':
                out += "\\r";
                break;
            case '\t':
                out += "\\t";
                break;
            default:
                out.push_back(character);
                break;
        }
    }

    out.push_back('"');
    return out;
}

std::string synthesizeTracksMapping(const project::SetFile& set) {
    std::string yaml = "schemaVersion: 2\n";
    yaml += "layout: tracks\n";
    yaml += "name: " + yamlQuoted(set.name.empty() ? "Untitled Set" : set.name) + "\n";
    yaml += "tracks:\n";

    for (int slotIndex = 0; slotIndex < Controller::SetMapping::maximumTracks; ++slotIndex) {
        std::string name = "Track " + std::to_string(slotIndex + 1);

        for (const auto& slot : set.slots) {
            if (slot.index == slotIndex && !slot.name.empty()) {
                name = slot.name;
                break;
            }
        }

        yaml += "  - id: track-" + std::to_string(slotIndex + 1) + "\n";
        yaml += "    name: " + yamlQuoted(name) + "\n";
        yaml += "    slot: " + std::to_string(slotIndex) + "\n";
    }

    yaml += "pads: []\n";
    return yaml;
}

}  // namespace

bool resolveProjectMappingYaml(const project::SetFile& set, std::string& mappingYaml,
                               juce::String& error) {
    mappingYaml = set.mappingYaml;

    Controller::SetMapping parsed;
    Controller::MappingError mappingError;

    if (Controller::parseSetMappingYaml(mappingYaml, parsed, mappingError)) return true;

    if (!looksLikeLegacyMapping(mappingYaml)) {
        error = "project mapping: line " + juce::String(mappingError.line) + ": " +
                juce::String(mappingError.message);
        return false;
    }

    mappingYaml = synthesizeTracksMapping(set);

    if (!Controller::parseSetMappingYaml(mappingYaml, parsed, mappingError)) {
        error = "project mapping migration failed: line " + juce::String(mappingError.line) + ": " +
                juce::String(mappingError.message);
        return false;
    }

    error.clear();
    return true;
}

bool loadProjectSession(const juce::File& projectFile, SessionConfig& config, juce::String& error) {
    project::SetFile set;

    if (!project::Serializer::load(projectFile, set, error)) return false;

    return loadProjectSessionFromSet(set, config, error);
}

bool loadProjectSessionFromSet(const project::SetFile& set, SessionConfig& config,
                               juce::String& error) {
    Controller::SetMapping document;
    Controller::MappingError mappingError;
    std::string mappingYaml;

    if (!resolveProjectMappingYaml(set, mappingYaml, error)) return false;

    if (!Controller::parseSetMappingYaml(mappingYaml, document, mappingError)) {
        error = "project mapping: line " + juce::String(mappingError.line) + ": " +
                juce::String(mappingError.message);
        return false;
    }

    config.sharedPluginHost = true;
    config.warmSlots.clear();
    config.tracks.clear();
    config.masterFxChain.clear();

    {
        config.slots.assign(Controller::SetMapping::maximumTracks, SessionSlotConfig{});

        config.tracks.reserve(document.tracks.size());

        for (const auto& track : document.tracks) {
            SessionTrackConfig trackConfig;
            trackConfig.id = track.id;
            trackConfig.name = track.name;
            trackConfig.slot = track.slot;
            trackConfig.hotFx = track.hotFx;
            config.tracks.push_back(std::move(trackConfig));

            if (track.slot < 0 || track.slot >= Controller::SetMapping::maximumTracks) continue;

            auto& slot = config.slots[static_cast<std::size_t>(track.slot)];
            slot = SessionSlotConfig{};
            slot.name = track.name;
            slot.colorIndex = 14;

            config.warmSlots.push_back(track.slot);
        }
    }

    for (const auto& source : set.slots) {
        if (source.index < 0 || source.index >= Controller::SetMapping::maximumTracks) continue;

        auto& slot = config.slots[static_cast<std::size_t>(source.index)];
        applyProjectSlot(source, slot);

        if (slot.kind != SessionSlotKind::plugin || source.instrument.pluginState.empty()) continue;

        const auto* chunk = set.findPluginState(source.instrument.pluginState);

        if (chunk == nullptr) {
            error = "slot " + juce::String(source.index) + " references missing plugin state " +
                    juce::String(source.instrument.pluginState);
            return false;
        }

        slot.pluginState = chunk->data;

        if (slot.pluginFormat.empty()) slot.pluginFormat = chunk->format;

        if (slot.pluginName.empty()) slot.pluginName = chunk->name;
    }

    for (auto& track : config.tracks) {
        if (track.slot < 0 || track.slot >= static_cast<int>(config.slots.size())) continue;

        track.midiInput = config.slots[static_cast<std::size_t>(track.slot)].midiInput;
    }

    applyProjectMasterFx(set.masterFxChain, config.masterFxChain);

    error.clear();
    return true;
}

}  // namespace ihub::app
