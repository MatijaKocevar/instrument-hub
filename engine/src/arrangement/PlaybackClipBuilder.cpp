#include "PlaybackBuilder.h"

#include <algorithm>
#include <cmath>

namespace ihub::arrangement::detail {

namespace {
std::uint8_t midiByte(int value, int minimum, int maximum) noexcept {
    return static_cast<std::uint8_t>(std::clamp(value, minimum, maximum));
}
}  // namespace

void appendPlaybackClip(PlaybackTrack& track, const MidiClip& clip, std::uint32_t& nextTag) {
    const bool hasLoop = clip.loopLengthTicks.has_value();
    const std::int64_t pattern = hasLoop ? *clip.loopLengthTicks : clip.lengthTicks;

    if (pattern <= 0 || clip.lengthTicks <= 0) return;

    PlaybackClip prepared;
    prepared.startTick = clip.startTick;
    prepared.lengthTicks = clip.lengthTicks;
    prepared.patternLengthTicks = pattern;
    prepared.looping = hasLoop && pattern < clip.lengthTicks;

    std::uint16_t sustainChannels = 0;

    for (const auto& note : clip.notes) {
        if (note.startTick < 0 || note.startTick >= clip.lengthTicks) continue;
        if (hasLoop && note.startTick >= pattern) continue;

        const std::int64_t limit = hasLoop ? pattern : clip.lengthTicks;
        const std::int64_t endTick = std::min(note.startTick + note.durationTicks, limit);

        if (endTick <= note.startTick) continue;

        const auto channel = midiByte(note.channel, 1, 16);
        const auto pitch = midiByte(note.pitch, 0, 127);
        const auto velocity = midiByte(note.velocity, 1, 127);
        const auto tag = nextTag++;

        prepared.notes.push_back(PlaybackNoteSpan{
            note.startTick, endTick, tag, channel, pitch, velocity});

        PlaybackEvent on;
        on.tick = note.startTick;
        on.tag = tag;
        on.kind = PlaybackEventKind::noteOn;
        on.channel = channel;
        on.pitch = pitch;
        on.value = velocity;
        prepared.events.push_back(on);

        PlaybackEvent off;
        off.tick = endTick;
        off.tag = tag;
        off.kind = PlaybackEventKind::noteOff;
        off.channel = channel;
        off.pitch = pitch;
        prepared.events.push_back(off);

        sustainChannels |= static_cast<std::uint16_t>(1u << (channel - 1));
    }

    for (const auto& event : clip.sustain) {
        if (event.tick < 0 || event.tick >= clip.lengthTicks) continue;
        if (hasLoop && event.tick >= pattern) continue;

        PlaybackEvent sustain;
        sustain.tick = event.tick;
        sustain.kind = PlaybackEventKind::sustain;
        sustain.value = midiByte(event.value, 0, 127);
        prepared.events.push_back(sustain);
    }

    prepared.sustainChannels = sustainChannels;

    std::sort(prepared.events.begin(), prepared.events.end(),
              [](const PlaybackEvent& left, const PlaybackEvent& right) {
                  if (left.tick != right.tick) return left.tick < right.tick;
                  if (left.kind != right.kind)
                      return static_cast<int>(left.kind) < static_cast<int>(right.kind);
                  if (left.channel != right.channel) return left.channel < right.channel;
                  return left.tag < right.tag;
              });

    std::sort(prepared.notes.begin(), prepared.notes.end(),
              [](const PlaybackNoteSpan& left, const PlaybackNoteSpan& right) {
                  if (left.startTick != right.startTick) return left.startTick < right.startTick;
                  return left.tag < right.tag;
              });

    track.clips.push_back(std::move(prepared));
}

}  // namespace ihub::arrangement::detail
