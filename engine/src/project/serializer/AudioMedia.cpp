#include "project/serializer/AudioMedia.h"

#include "recording/MediaPaths.h"

#include <memory>
#include <string>
#include <vector>

namespace ihub::project::serializer {

namespace {
constexpr juce::int64 maximumMediaAssetBytes =
    static_cast<juce::int64>(ihub::media::maximumDecodedAssetBytes) + 4096;
}

bool addAudioMediaEntries(juce::ZipFile::Builder& builder, const SetFile& set,
                          juce::String& error) {
    for (const auto& record : set.audioAssets) {
        const juce::File file(juce::String(record.wavPath));

        if (record.wavPath.empty() || !file.existsAsFile()) {
            error = "audio asset " + juce::String(record.id) +
                    " media file is missing: " + juce::String(record.wavPath);
            return false;
        }

        const auto size = file.getSize();

        if (size <= 0) {
            error = "audio asset " + juce::String(record.id) + " media file is empty";
            return false;
        }

        if (size > maximumMediaAssetBytes) {
            error = "audio asset " + juce::String(record.id) +
                    " media file exceeds the 256 MiB archive media budget";
            return false;
        }

        builder.addFile(file, 0, juce::String(ihub::recording::mediaEntryForAsset(record.id)));
    }

    error.clear();
    return true;
}

bool extractAudioMediaEntries(juce::ZipFile& zip, const juce::File& projectFile, SetFile& set,
                              juce::String& error) {
    if (set.audioAssets.empty()) return true;

    struct PendingMedia {
        juce::String entryName;
        const juce::ZipFile::ZipEntry* entry = nullptr;
        juce::File destination;
        juce::File temporary;
    };

    std::vector<PendingMedia> pending;
    pending.reserve(set.audioAssets.size());

    for (const auto& record : set.audioAssets) {
        const auto entryName = juce::String(ihub::recording::mediaEntryForAsset(record.id));
        const auto* entry = zip.getEntry(entryName);

        if (entry == nullptr) {
            error = "container is missing media payload \"" + entryName + "\" for audio asset " +
                    juce::String(record.id);
            return false;
        }

        if (entry->uncompressedSize <= 0 || entry->uncompressedSize > maximumMediaAssetBytes) {
            error = "container media payload \"" + entryName + "\" has an unsupported size (" +
                    juce::String(entry->uncompressedSize) + " bytes)";
            return false;
        }

        PendingMedia item;
        item.entryName = entryName;
        item.entry = entry;
        pending.push_back(std::move(item));
    }

    const auto directory = ihub::recording::mediaDirectoryForProject(projectFile);

    if (!directory.exists() && !directory.createDirectory()) {
        error = "cannot create the project media directory " + directory.getFullPathName();
        return false;
    }

    for (std::size_t index = 0; index < pending.size(); ++index) {
        const auto& record = set.audioAssets[index];
        auto& item = pending[index];
        item.destination = directory.getChildFile(juce::String(record.id) + ".wav");
        item.temporary = directory.getChildFile(juce::String(record.id) + ".wav.tmp");
        item.temporary.deleteFile();
    }

    const auto cleanupTemporaries = [&pending] {
        for (auto& item : pending)
            if (item.temporary != juce::File()) item.temporary.deleteFile();
    };

    for (auto& item : pending) {
        std::unique_ptr<juce::InputStream> stream(zip.createStreamForEntry(*item.entry));

        if (stream == nullptr) {
            error = "cannot open container media payload \"" + item.entryName + "\"";
            cleanupTemporaries();
            return false;
        }

        juce::FileOutputStream output(item.temporary);

        if (!output.openedOk()) {
            error = "cannot write project media file " + item.temporary.getFullPathName();
            cleanupTemporaries();
            return false;
        }

        std::vector<char> buffer(64 * 1024);
        juce::int64 total = 0;

        while (true) {
            const int bytesRead = stream->read(buffer.data(), static_cast<int>(buffer.size()));

            if (bytesRead <= 0) break;

            output.write(buffer.data(), static_cast<std::size_t>(bytesRead));
            total += bytesRead;

            if (total > item.entry->uncompressedSize) {
                error = "container media payload \"" + item.entryName + "\" is corrupt";
                cleanupTemporaries();
                return false;
            }
        }

        output.flush();

        if (total != item.entry->uncompressedSize) {
            error = "container media payload \"" + item.entryName + "\" is truncated";
            cleanupTemporaries();
            return false;
        }

        if (!output.getStatus().wasOk()) {
            error = "could not flush project media file " + item.temporary.getFullPathName() +
                    ": " + output.getStatus().getErrorMessage();
            cleanupTemporaries();
            return false;
        }
    }

    for (std::size_t index = 0; index < pending.size(); ++index) {
        auto& item = pending[index];

        if (!item.temporary.replaceFileIn(item.destination)) {
            error = "could not store project media file " + item.destination.getFullPathName();
            cleanupTemporaries();
            return false;
        }

        auto& record = set.audioAssets[index];
        record.wavPath = item.destination.getFullPathName().toStdString();
        record.peaksPath = item.destination.getSiblingFile(juce::String(record.id) + ".peaks.json")
                               .getFullPathName()
                               .toStdString();
    }

    error.clear();
    return true;
}

}  // namespace ihub::project::serializer
