#include "Session.h"

#include <algorithm>
#include <cstring>
#include <string_view>

namespace ihub {

namespace {
bool isTrackVoiceMessage(const juce::MidiMessage& message) noexcept {
    return message.isNoteOn() || message.isNoteOff() || message.isAftertouch() ||
           message.isChannelPressure() || message.isPitchWheel() || message.isController();
}
}  // namespace

void Session::initializeMidiRoutes() noexcept {
    midiRoutes.resetActivity();

    const int slotCount =
        engine != nullptr ? engine->getNumSlots() : static_cast<int>(config.slots.size());

    for (int slot = 0; slot < slotCount; ++slot) {
        MidiInputRoute route;
        bool found = false;

        for (const auto& track : config.tracks) {
            if (track.slot != slot) continue;

            route = track.midiInput;
            found = true;
            break;
        }

        if (!found && slot >= 0 && slot < static_cast<int>(config.slots.size()))
            route = config.slots[static_cast<std::size_t>(slot)].midiInput;

        if (!isValidMidiInputRoute(route)) route = MidiInputRoute{};

        midiRoutes.configure(slot, route.source, route.channel);

        if (slot >= 0 && slot < static_cast<int>(config.slots.size()))
            config.slots[static_cast<std::size_t>(slot)].midiInput = route;

        for (auto& track : config.tracks)
            if (track.slot == slot) track.midiInput = route;
    }
}

bool Session::setSlotMidiInput(int slot, const MidiInputRoute& route) noexcept {
    if (!isValidMidiInputRoute(route)) return false;

    if (slot < 0 || slot >= static_cast<int>(config.slots.size())) return false;

    midiRoutes.configure(slot, route.source, route.channel);
    config.slots[static_cast<std::size_t>(slot)].midiInput = route;

    for (auto& track : config.tracks)
        if (track.slot == slot) track.midiInput = route;

    return true;
}

session::MidiActivity Session::getSlotMidiActivity(int slot) const noexcept {
    return midiRoutes.activity(slot);
}

void Session::routeLiveMidi() noexcept {
    for (auto& buffer : liveMidiBuffers) buffer.clear();

    recordingCapture.beginLiveBlock();

    const int selectedSlot = arrangementSelectedSlot.load(std::memory_order_acquire);
    const auto armedMask = arrangementArmedMask.load(std::memory_order_acquire);
    const bool arrangement = arrangementActiveFlag.load(std::memory_order_acquire);
    const auto activityMask =
        arrangement && armedMask != 0
            ? armedMask
            : (selectedSlot >= 0 && selectedSlot < 64
                   ? (std::uint64_t{1} << static_cast<unsigned>(selectedSlot))
                   : std::uint64_t{0});
    const int slotCount = juce::jmin(static_cast<int>(liveMidiBuffers.size()),
                                     engine != nullptr ? engine->getNumSlots() : 0);

    for (const auto& event : liveMidiEvents) {
        if (event.size <= 0 || slotCount <= 0) continue;

        const juce::MidiMessage message(event.data.data(), static_cast<int>(event.size));
        const bool voice = isTrackVoiceMessage(message);
        const auto sourceLength = strnlen(event.source.data(), event.source.size());
        const std::string_view source(event.source.data(), sourceLength);
        const int channel = voice ? message.getChannel() : 0;

        for (int slot = 0; slot < slotCount; ++slot) {
            if (voice && !midiRoutes.matches(slot, source, channel)) continue;

            liveMidiBuffers[static_cast<std::size_t>(slot)].addEvent(
                event.data.data(), static_cast<int>(event.size), 0);
            recordingCapture.observeLiveEvent(slot, event.data.data(),
                                              static_cast<int>(event.size));

            if (voice && slot < 64 &&
                (activityMask & (std::uint64_t{1} << static_cast<unsigned>(slot))) != 0)
                midiRoutes.noteActivity(slot);
        }
    }
}

}  // namespace ihub
