#include "ClipSplitHelpers.h"

#include <juce_core/juce_core.h>

#include <algorithm>
#include <set>
#include <utility>

namespace ihub::arrangement {

namespace {

struct ActiveSustain {
    bool found = false;
    std::int64_t tick = -1;
    int value = 0;
};

std::string newUniqueNoteId(std::set<std::string>& used) {
    std::string id;

    do {
        id = "note-" + juce::Uuid().toString().toStdString();
    } while (!used.insert(id).second);

    return id;
}

void collectNoteIds(const std::vector<MidiNote>& notes, std::set<std::string>& used) {
    for (const auto& note : notes) used.insert(note.id);
}

ActiveSustain activeSustainBefore(const std::vector<SustainEvent>& events,
                                  std::int64_t tickExclusive) {
    ActiveSustain result;

    for (const auto& event : events) {
        if (event.tick >= tickExclusive) continue;
        if (result.found && event.tick < result.tick) continue;

        result.found = true;
        result.tick = event.tick;
        result.value = event.value;
    }

    return result;
}

void appendSyntheticSustain(std::vector<SustainEvent>& events, const ActiveSustain& active) {
    if (!active.found || active.value < 64) return;

    const bool hasEventAtZero =
        std::any_of(events.begin(), events.end(),
                    [](const SustainEvent& event) { return event.tick == 0; });

    if (!hasEventAtZero) events.push_back({0, active.value});
}

std::vector<MidiNote> cropNotes(const std::vector<MidiNote>& notes, std::int64_t length) {
    std::vector<MidiNote> result;
    result.reserve(notes.size());

    for (const auto& note : notes) {
        if (note.startTick >= length) continue;

        MidiNote cropped = note;
        cropped.durationTicks = std::min(note.durationTicks, length - note.startTick);

        if (cropped.durationTicks > 0) result.push_back(std::move(cropped));
    }

    return result;
}

std::vector<SustainEvent> cropSustain(const std::vector<SustainEvent>& events,
                                      std::int64_t length) {
    std::vector<SustainEvent> result;
    result.reserve(events.size());

    for (const auto& event : events)
        if (event.tick < length) result.push_back(event);

    return result;
}

void splitLinear(const MidiClip& source, std::int64_t leftLength, MidiClip& left,
                 MidiClip& right) {
    left.loopLengthTicks.reset();
    right.loopLengthTicks.reset();

    std::set<std::string> used;
    collectNoteIds(source.notes, used);

    for (const auto& note : source.notes) {
        const auto start = note.startTick;
        const auto end = start + note.durationTicks;

        if (start >= leftLength) {
            MidiNote shifted = note;
            shifted.startTick = start - leftLength;
            right.notes.push_back(std::move(shifted));
        } else if (end <= leftLength) {
            left.notes.push_back(note);
        } else {
            MidiNote leftPart = note;
            leftPart.durationTicks = leftLength - start;
            left.notes.push_back(leftPart);

            MidiNote rightPart = note;
            rightPart.id = newUniqueNoteId(used);
            rightPart.startTick = 0;
            rightPart.durationTicks = end - leftLength;
            right.notes.push_back(std::move(rightPart));
        }
    }

    for (const auto& event : source.sustain) {
        if (event.tick >= leftLength) {
            right.sustain.push_back({event.tick - leftLength, event.value});
        } else {
            left.sustain.push_back(event);
        }
    }

    appendSyntheticSustain(right.sustain, activeSustainBefore(source.sustain, leftLength));
}

struct PatternContent {
    std::vector<MidiNote> notes;
    std::vector<SustainEvent> sustain;
};

PatternContent extractPattern(const MidiClip& source, std::int64_t patternLength) {
    PatternContent content;

    for (const auto& note : source.notes) {
        if (note.startTick >= patternLength) continue;

        MidiNote clipped = note;
        clipped.durationTicks = std::min(note.durationTicks, patternLength - note.startTick);

        if (clipped.durationTicks > 0) content.notes.push_back(std::move(clipped));
    }

    for (const auto& event : source.sustain)
        if (event.tick < patternLength) content.sustain.push_back(event);

    return content;
}

std::vector<MidiNote> rotatePatternNotes(const std::vector<MidiNote>& notes,
                                         std::int64_t patternLength, std::int64_t phase,
                                         std::set<std::string>& used) {
    std::vector<MidiNote> rotated;
    rotated.reserve(notes.size());

    for (const auto& note : notes) {
        const auto start = note.startTick;
        const auto end = start + note.durationTicks;

        if (phase == 0 || start >= phase) {
            MidiNote shifted = note;
            shifted.startTick = start - phase;
            rotated.push_back(std::move(shifted));
            continue;
        }

        const auto headStart = start + patternLength - phase;
        MidiNote head = note;
        head.startTick = headStart;
        head.durationTicks = std::min(note.durationTicks, patternLength - headStart);
        rotated.push_back(std::move(head));

        const auto tailDuration = end - phase;

        if (tailDuration > 0) {
            MidiNote tail = note;
            tail.id = newUniqueNoteId(used);
            tail.startTick = 0;
            tail.durationTicks = tailDuration;
            rotated.push_back(std::move(tail));
        }
    }

    return rotated;
}

std::vector<SustainEvent> rotatePatternSustain(const std::vector<SustainEvent>& events,
                                               std::int64_t patternLength, std::int64_t phase) {
    std::vector<SustainEvent> rotated;
    rotated.reserve(events.size() + 1);

    for (const auto& event : events) {
        auto tick = event.tick - phase;

        if (tick < 0) tick += patternLength;

        rotated.push_back({tick, event.value});
    }

    appendSyntheticSustain(rotated, activeSustainBefore(events, phase));
    return rotated;
}

void splitLooping(const MidiClip& source, std::int64_t leftLength, MidiClip& left,
                  MidiClip& right) {
    const auto patternLength = *source.loopLengthTicks;
    const auto pattern = extractPattern(source, patternLength);

    if (leftLength >= patternLength) {
        left.loopLengthTicks = patternLength;
        left.notes = pattern.notes;
        left.sustain = pattern.sustain;
    } else {
        left.loopLengthTicks.reset();
        left.notes = cropNotes(pattern.notes, leftLength);
        left.sustain = cropSustain(pattern.sustain, leftLength);
    }

    const auto phase = leftLength % patternLength;
    std::set<std::string> used;
    collectNoteIds(pattern.notes, used);

    const auto rotatedNotes = rotatePatternNotes(pattern.notes, patternLength, phase, used);
    const auto rotatedSustain =
        rotatePatternSustain(pattern.sustain, patternLength, phase);

    if (right.lengthTicks >= patternLength) {
        right.loopLengthTicks = patternLength;
        right.notes = rotatedNotes;
        right.sustain = rotatedSustain;
    } else {
        right.loopLengthTicks.reset();
        right.notes = cropNotes(rotatedNotes, right.lengthTicks);
        right.sustain = cropSustain(rotatedSustain, right.lengthTicks);
    }
}

}  // namespace

void splitMidiContent(const MidiClip& source, std::int64_t leftLength, MidiClip& left,
                      MidiClip& right) {
    left.notes.clear();
    left.sustain.clear();
    right.notes.clear();
    right.sustain.clear();

    if (source.loopLengthTicks.has_value())
        splitLooping(source, leftLength, left, right);
    else
        splitLinear(source, leftLength, left, right);
}

}  // namespace ihub::arrangement
