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

    const auto directory = ihub::recording::mediaDirectoryForProject(projectFile);

    if (!directory.exists() && !directory.createDirectory()) {
        error = "cannot create the project media directory " + directory.getFullPathName();
        return false;
    }

    for (auto& record : set.audioAssets) {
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

        const auto destination = directory.getChildFile(juce::String(record.id) + ".wav");
        const auto temporary = directory.getChildFile(juce::String(record.id) + ".wav.tmp");
        temporary.deleteFile();

        {
            std::unique_ptr<juce::InputStream> stream(zip.createStreamForEntry(*entry));

            if (stream == nullptr) {
                error = "cannot open container media payload \"" + entryName + "\"";
                temporary.deleteFile();
                return false;
            }

            juce::FileOutputStream output(temporary);

            if (!output.openedOk()) {
                error = "cannot write project media file " + temporary.getFullPathName();
                temporary.deleteFile();
                return false;
            }

            std::vector<char> buffer(64 * 1024);
            juce::int64 total = 0;

            while (true) {
                const int bytesRead = stream->read(buffer.data(), static_cast<int>(buffer.size()));

                if (bytesRead <= 0) break;

                output.write(buffer.data(), static_cast<std::size_t>(bytesRead));
                total += bytesRead;

                if (total > entry->uncompressedSize) {
                    error = "container media payload \"" + entryName + "\" is corrupt";
                    temporary.deleteFile();
                    return false;
                }
            }

            output.flush();

            if (total != entry->uncompressedSize) {
                error = "container media payload \"" + entryName + "\" is truncated";
                temporary.deleteFile();
                return false;
            }

            if (!output.getStatus().wasOk()) {
                error = "could not flush project media file " + temporary.getFullPathName() + ": " +
                        output.getStatus().getErrorMessage();
                temporary.deleteFile();
                return false;
            }
        }

        if (!temporary.replaceFileIn(destination)) {
            error = "could not store project media file " + destination.getFullPathName();
            temporary.deleteFile();
            return false;
        }

        record.wavPath = destination.getFullPathName().toStdString();
        record.peaksPath = destination.getSiblingFile(juce::String(record.id) + ".peaks.json")
                               .getFullPathName()
                               .toStdString();
    }

    error.clear();
    return true;
}

}  // namespace ihub::project::serializer
