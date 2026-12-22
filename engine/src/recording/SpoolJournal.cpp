#include "SpoolJournal.h"

#include "SpoolPaths.h"

#include <algorithm>
#include <cstdio>
#include <utility>

namespace ihub::recording {

namespace {

const juce::var* findProperty(const juce::var& object, const char* key) {
    auto* dynamic = object.getDynamicObject();
    return dynamic == nullptr ? nullptr : dynamic->getProperties().getVarPointer(key);
}

std::string readString(const juce::var& object, const char* key) {
    const auto* value = findProperty(object, key);
    return value != nullptr && value->isString() ? value->toString().toStdString() : std::string{};
}

std::int64_t readInt64(const juce::var& object, const char* key, std::int64_t fallback = 0) {
    const auto* value = findProperty(object, key);
    if (value == nullptr) return fallback;
    if (value->isInt() || value->isInt64() || value->isDouble())
        return static_cast<std::int64_t>(value->toString().getLargeIntValue());
    return fallback;
}

double readDouble(const juce::var& object, const char* key, double fallback = 0.0) {
    const auto* value = findProperty(object, key);
    if (value == nullptr) return fallback;
    if (value->isInt() || value->isInt64() || value->isDouble()) return static_cast<double>(*value);
    return fallback;
}

bool readBool(const juce::var& object, const char* key, bool fallback = false) {
    const auto* value = findProperty(object, key);
    if (value == nullptr || !value->isBool()) return fallback;
    return static_cast<bool>(*value);
}

juce::var takeToVar(const SpoolTake& take) {
    auto value = juce::var(new juce::DynamicObject());
    auto* object = value.getDynamicObject();

    object->setProperty("takeId", juce::String(take.takeId));
    object->setProperty("status", juce::String(take.status));
    object->setProperty("projectPath", juce::String(take.projectPath));
    object->setProperty("trackId", juce::String(take.trackId));
    object->setProperty("slot", take.slot);
    object->setProperty("clipId", juce::String(take.clipId));
    object->setProperty("assetId", juce::String(take.assetId));
    object->setProperty("wavPath", juce::String(take.wavPath));
    object->setProperty("peaksPath", juce::String(take.peaksPath));
    object->setProperty("startTick", static_cast<juce::int64>(take.startTick));
    object->setProperty("lengthTicks", static_cast<juce::int64>(take.lengthTicks));
    object->setProperty("lengthSamples", static_cast<juce::int64>(take.lengthSamples));
    object->setProperty("framesCaptured", static_cast<juce::int64>(take.framesCaptured));
    object->setProperty("recordedSampleRate", take.recordedSampleRate);
    object->setProperty("recordedBpm", take.recordedBpm);
    object->setProperty("channels", take.channels);
    object->setProperty("peakBucketFrames", take.peakBucketFrames);
    object->setProperty("droppedFrames", static_cast<juce::int64>(take.droppedFrames));
    object->setProperty("glitch", take.glitch);
    object->setProperty("trimSamples", static_cast<juce::int64>(take.trimSamples));
    object->setProperty("name", juce::String(take.name));
    object->setProperty("colour", juce::String(take.colour));
    object->setProperty("gainDb", take.gainDb);
    object->setProperty("fadeInTicks", static_cast<juce::int64>(take.fadeInTicks));
    object->setProperty("fadeOutTicks", static_cast<juce::int64>(take.fadeOutTicks));
    object->setProperty("muted", take.muted);
    object->setProperty("error", juce::String(take.error));
    object->setProperty("startedAtMs", static_cast<juce::int64>(take.startedAtMs));
    object->setProperty("updatedAtMs", static_cast<juce::int64>(take.updatedAtMs));
    object->setProperty("recoverable", take.recoverable);
    return value;
}

SpoolTake parseTake(const juce::var& value) {
    SpoolTake take;

    if (!value.isObject()) return take;

    take.takeId = readString(value, "takeId");
    take.status = readString(value, "status");
    if (take.status.empty()) take.status = "interrupted";
    take.projectPath = readString(value, "projectPath");
    take.trackId = readString(value, "trackId");
    take.slot = static_cast<int>(readInt64(value, "slot", -1));
    take.clipId = readString(value, "clipId");
    take.assetId = readString(value, "assetId");
    take.wavPath = readString(value, "wavPath");
    take.peaksPath = readString(value, "peaksPath");
    take.startTick = readInt64(value, "startTick");
    take.lengthTicks = readInt64(value, "lengthTicks");
    take.lengthSamples = readInt64(value, "lengthSamples");
    take.framesCaptured = readInt64(value, "framesCaptured");
    take.recordedSampleRate = readDouble(value, "recordedSampleRate", 48000.0);
    take.recordedBpm = readDouble(value, "recordedBpm", 120.0);
    take.channels = static_cast<int>(readInt64(value, "channels", 2));
    take.peakBucketFrames = static_cast<int>(readInt64(value, "peakBucketFrames", 256));
    take.droppedFrames =
        static_cast<std::uint64_t>(std::max<std::int64_t>(0, readInt64(value, "droppedFrames")));
    take.glitch = readBool(value, "glitch");
    take.trimSamples = readInt64(value, "trimSamples");
    take.name = readString(value, "name");
    take.colour = readString(value, "colour");
    if (take.colour.empty()) take.colour = "#5a6478";
    take.gainDb = readDouble(value, "gainDb");
    take.fadeInTicks = readInt64(value, "fadeInTicks");
    take.fadeOutTicks = readInt64(value, "fadeOutTicks");
    take.muted = readBool(value, "muted");
    take.error = readString(value, "error");
    take.startedAtMs = readInt64(value, "startedAtMs");
    take.updatedAtMs = readInt64(value, "updatedAtMs");
    take.recoverable = readBool(value, "recoverable");
    return take;
}

}  // namespace

juce::File spoolJournalFile(const juce::File& directory) {
    return directory.getChildFile("journal.json");
}

bool loadSpoolJournal(const juce::File& directory, SpoolJournal& journal, bool& exists,
                      std::string& error) {
    journal = {};
    exists = false;
    const auto file = spoolJournalFile(directory);

    if (!file.existsAsFile()) {
        error.clear();
        return true;
    }

    exists = true;
    const auto text = file.loadFileAsString();
    const auto parsed = juce::JSON::parse(text);

    if (!parsed.isObject()) {
        error = "spool journal is invalid: " + file.getFullPathName().toStdString();
        return false;
    }

    journal.version = static_cast<int>(readInt64(parsed, "version", spoolJournalVersion));

    if (journal.version != spoolJournalVersion) {
        error = "unsupported recording spool journal version " + std::to_string(journal.version) +
                " (expected " + std::to_string(spoolJournalVersion) + ")";
        return false;
    }

    journal.projectPath = readString(parsed, "projectPath");

    if (const auto* array = findProperty(parsed, "takes"); array != nullptr) {
        if (const auto* takes = array->getArray(); takes != nullptr) {
            journal.takes.reserve(static_cast<std::size_t>(takes->size()));

            for (const auto& item : *takes) journal.takes.push_back(parseTake(item));
        }
    }

    error.clear();
    return true;
}

bool saveSpoolJournal(const juce::File& directory, const SpoolJournal& journal,
                      std::string& error) {
    if (!directory.exists() && !directory.createDirectory()) {
        error = "could not create recording spool directory: " +
                directory.getFullPathName().toStdString();
        return false;
    }

    auto root = juce::var(new juce::DynamicObject());
    auto* object = root.getDynamicObject();
    object->setProperty("version", journal.version);
    object->setProperty("projectPath", juce::String(journal.projectPath));

    juce::Array<juce::var> takes;

    for (const auto& take : journal.takes) takes.add(takeToVar(take));

    object->setProperty("takes", juce::var(takes));

    const auto file = spoolJournalFile(directory);
    const auto temporary = file.getSiblingFile(file.getFileName() + ".tmp");

    if (!temporary.replaceWithText(juce::JSON::toString(root, true))) {
        error = "could not write recording spool journal: " + file.getFullPathName().toStdString();
        return false;
    }

    if (std::rename(temporary.getFullPathName().toRawUTF8(), file.getFullPathName().toRawUTF8()) !=
        0) {
        error = "could not move recording spool journal into place: " +
                file.getFullPathName().toStdString();
        temporary.deleteFile();
        return false;
    }

    error.clear();
    return true;
}

SpoolTake* findSpoolTake(SpoolJournal& journal, const std::string& takeId) {
    const auto found =
        std::find_if(journal.takes.begin(), journal.takes.end(),
                     [&takeId](const SpoolTake& take) { return take.takeId == takeId; });
    return found == journal.takes.end() ? nullptr : &*found;
}

const SpoolTake* findSpoolTake(const SpoolJournal& journal, const std::string& takeId) {
    const auto found =
        std::find_if(journal.takes.begin(), journal.takes.end(),
                     [&takeId](const SpoolTake& take) { return take.takeId == takeId; });
    return found == journal.takes.end() ? nullptr : &*found;
}

void upsertSpoolTake(SpoolJournal& journal, const SpoolTake& take) {
    if (auto* existing = findSpoolTake(journal, take.takeId); existing != nullptr) {
        *existing = take;
        return;
    }

    journal.takes.push_back(take);
}

SpoolState buildSpoolState(const juce::File& directory, const std::string& projectPath,
                           const SpoolJournal& journal, bool exists,
                           const std::vector<std::string>& activeTakeIds) {
    SpoolState state;
    state.projectPath = projectPath;
    state.directory = directory.getFullPathName().toStdString();
    state.journalPath = spoolJournalFile(directory).getFullPathName().toStdString();
    state.journalExists = exists;
    state.takes = journal.takes;

    for (auto& take : state.takes) {
        if (take.status == "recording") {
            const bool active = std::find(activeTakeIds.begin(), activeTakeIds.end(),
                                          take.takeId) != activeTakeIds.end();

            if (!active) take.status = "interrupted";
        }

        take.recoverable = take.status == "interrupted" && take.lengthSamples >= 1 &&
                           spoolTakeMatchesProject(take.projectPath, projectPath) &&
                           !take.wavPath.empty() &&
                           juce::File(juce::String(take.wavPath)).existsAsFile();

        if (take.recoverable) ++state.recoverableTakes;
    }

    return state;
}

}  // namespace ihub::recording
