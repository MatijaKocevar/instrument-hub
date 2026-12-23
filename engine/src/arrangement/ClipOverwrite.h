#pragma once

#include "ArrangementTypes.h"
#include "ClipSplitHelpers.h"

#include <juce_core/juce_core.h>

#include <algorithm>
#include <cmath>
#include <set>
#include <string>
#include <type_traits>
#include <utility>
#include <vector>

namespace ihub::arrangement {

namespace detail {

inline std::int64_t clipStartTick(const Clip& clip) {
    return std::visit([](const auto& value) { return value.startTick; }, clip);
}

inline std::int64_t clipLengthTicks(const Clip& clip) {
    return std::visit([](const auto& value) { return value.lengthTicks; }, clip);
}

inline std::int64_t audioSampleCut(const AudioClip& clip, std::int64_t offsetTicks) {
    const double samplesPerTick =
        clip.recordedSampleRate * 60.0 / (clip.recordedBpm * 960.0);
    const double rawCut = static_cast<double>(offsetTicks) * samplesPerTick;

    if (!(rawCut > 0.0)) return 0;
    if (rawCut >= static_cast<double>(clip.lengthSamples)) return clip.lengthSamples;

    return std::clamp<std::int64_t>(static_cast<std::int64_t>(std::llround(rawCut)), 0,
                                    clip.lengthSamples);
}

inline bool makeLeftPiece(const Clip& source, std::int64_t leftLength, Clip& out) {
    return std::visit(
        [&](const auto& clip) -> bool {
            using ClipType = std::decay_t<decltype(clip)>;

            if constexpr (std::is_same_v<ClipType, MidiClip>) {
                MidiClip left = clip;
                left.lengthTicks = leftLength;
                MidiClip discarded = clip;
                discarded.startTick = clip.startTick + leftLength;
                discarded.lengthTicks = clip.lengthTicks - leftLength;
                splitMidiContent(clip, leftLength, left, discarded);
                out = std::move(left);
                return true;
            } else {
                const auto cut = audioSampleCut(clip, leftLength);
                if (cut <= 0) return false;

                AudioClip left = clip;
                left.lengthTicks = leftLength;
                left.sourceOffsetSamples = clip.sourceOffsetSamples;
                left.lengthSamples = cut;
                left.fadeInTicks = std::min(clip.fadeInTicks, leftLength);
                left.fadeOutTicks = 0;
                out = std::move(left);
                return true;
            }
        },
        source);
}

inline bool makeRightPiece(const Clip& source, std::int64_t cutTicks,
                           std::int64_t rightStartTick, std::int64_t rightLength,
                           Clip& out) {
    return std::visit(
        [&](const auto& clip) -> bool {
            using ClipType = std::decay_t<decltype(clip)>;

            if constexpr (std::is_same_v<ClipType, MidiClip>) {
                MidiClip discarded = clip;
                discarded.lengthTicks = cutTicks;
                MidiClip right = clip;
                right.startTick = rightStartTick;
                right.lengthTicks = rightLength;
                splitMidiContent(clip, cutTicks, discarded, right);
                out = std::move(right);
                return true;
            } else {
                const auto cut = audioSampleCut(clip, cutTicks);
                if (cut >= clip.lengthSamples) return false;

                AudioClip right = clip;
                right.startTick = rightStartTick;
                right.lengthTicks = rightLength;
                right.sourceOffsetSamples = clip.sourceOffsetSamples + cut;
                right.lengthSamples = clip.lengthSamples - cut;
                right.fadeInTicks = 0;
                right.fadeOutTicks = std::min(clip.fadeOutTicks, rightLength);
                out = std::move(right);
                return true;
            }
        },
        source);
}

inline std::string makeUniqueClipId(std::set<std::string>& used) {
    std::string id;

    do {
        id = "clip-" + juce::Uuid().toString().toStdString();
    } while (!used.insert(id).second);

    return id;
}

}  // namespace detail

inline bool overwriteRecordedClip(ArrangementData& data, const Clip& recorded,
                                  std::string& error) {
    const auto& recordedTrack = clipTrackId(recorded);
    const auto recordedStart = detail::clipStartTick(recorded);
    const auto recordedEnd = recordedStart + detail::clipLengthTicks(recorded);

    std::set<std::string> usedIds;

    for (const auto& clip : data.clips) usedIds.insert(clipId(clip));

    usedIds.insert(clipId(recorded));

    std::vector<Clip> next;
    next.reserve(data.clips.size() + 1);

    for (const auto& clip : data.clips) {
        if (clipTrackId(clip) != recordedTrack) {
            next.push_back(clip);
            continue;
        }

        const auto clipStart = detail::clipStartTick(clip);
        const auto clipEnd = clipStart + detail::clipLengthTicks(clip);

        if (clipEnd <= recordedStart || clipStart >= recordedEnd) {
            next.push_back(clip);
            continue;
        }

        const bool keepLeft = clipStart < recordedStart;
        const bool keepRight = clipEnd > recordedEnd;
        bool leftKept = false;

        if (keepLeft) {
            const auto leftLength = recordedStart - clipStart;
            Clip leftPiece;

            if (detail::makeLeftPiece(clip, leftLength, leftPiece)) {
                next.push_back(std::move(leftPiece));
                leftKept = true;
            }
        }

        if (keepRight) {
            const auto rightLength = clipEnd - recordedEnd;
            Clip rightPiece;

            if (detail::makeRightPiece(clip, recordedEnd - clipStart, recordedEnd, rightLength,
                                       rightPiece)) {
                if (leftKept) {
                    std::visit(
                        [&usedIds](auto& value) {
                            value.id = detail::makeUniqueClipId(usedIds);
                        },
                        rightPiece);
                }

                next.push_back(std::move(rightPiece));
            }
        }
    }

    next.push_back(recorded);

    if (static_cast<int>(next.size()) > maxClips) {
        error = "arrangement can hold at most " + std::to_string(maxClips) + " clips";
        return false;
    }

    data.clips = std::move(next);
    error.clear();
    return true;
}

}  // namespace ihub::arrangement
