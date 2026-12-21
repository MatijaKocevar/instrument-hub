#include "PlaybackBuilder.h"

#include <algorithm>

namespace ihub::arrangement {

namespace detail {

namespace {
constexpr std::uint64_t fnvOffset = 14695981039346656037ull;
constexpr std::uint64_t fnvPrime = 1099511628211ull;

void hashByte(std::uint64_t& hash, std::uint8_t value) noexcept {
    hash ^= value;
    hash *= fnvPrime;
}

void hashInt(std::uint64_t& hash, std::int64_t value) noexcept {
    const auto bits = static_cast<std::uint64_t>(value);

    for (int shift = 0; shift < 64; shift += 8)
        hashByte(hash, static_cast<std::uint8_t>((bits >> shift) & 0xffu));
}

void hashString(std::uint64_t& hash, const std::string& text) noexcept {
    hashInt(hash, static_cast<std::int64_t>(text.size()));

    for (const char character : text) hashByte(hash, static_cast<std::uint8_t>(character));
}
}  // namespace

void hashMidiClip(std::uint64_t& hash, const MidiClip& clip) noexcept {
    hashString(hash, clip.id);
    hashString(hash, clip.trackId);
    hashInt(hash, clip.startTick);
    hashInt(hash, clip.lengthTicks);
    hashInt(hash, clip.loopLengthTicks.has_value() ? *clip.loopLengthTicks : -1);
    hashByte(hash, clip.muted ? 1u : 0u);
    hashInt(hash, static_cast<std::int64_t>(clip.notes.size()));

    for (const auto& note : clip.notes) {
        hashInt(hash, note.startTick);
        hashInt(hash, note.durationTicks);
        hashByte(hash, static_cast<std::uint8_t>(note.pitch));
        hashByte(hash, static_cast<std::uint8_t>(note.velocity));
        hashByte(hash, static_cast<std::uint8_t>(note.channel));
    }

    hashInt(hash, static_cast<std::int64_t>(clip.sustain.size()));

    for (const auto& event : clip.sustain) {
        hashInt(hash, event.tick);
        hashByte(hash, static_cast<std::uint8_t>(event.value));
    }
}

}  // namespace detail

std::unique_ptr<PlaybackSnapshot> buildPlaybackSnapshot(
    const ArrangementData& data, const std::vector<PlaybackTrackBinding>& bindings, int slotCount,
    const std::vector<PlaybackAudioAsset>& audioAssets) {
    auto snapshot = std::make_unique<PlaybackSnapshot>();
    snapshot->tracks.resize(static_cast<std::size_t>(std::max(0, slotCount)));

    std::vector<const PlaybackAudioAsset*> assetLookup;
    assetLookup.reserve(audioAssets.size());

    for (const auto& asset : audioAssets)
        if (asset.pcm != nullptr) assetLookup.push_back(&asset);

    struct SlotHash {
        int slot = -1;
        std::uint64_t hash = detail::fnvOffset;
    };

    std::vector<SlotHash> hashes;
    hashes.reserve(bindings.size());

    for (const auto& binding : bindings) {
        if (binding.slot < 0 || binding.slot >= slotCount) continue;

        const bool duplicate =
            std::any_of(hashes.begin(), hashes.end(),
                        [&binding](const SlotHash& entry) { return entry.slot == binding.slot; });

        if (!duplicate) hashes.push_back({binding.slot, detail::fnvOffset});
    }

    std::uint32_t nextTag = 1;

    for (const auto& clip : data.clips) {
        if (const auto* midi = std::get_if<MidiClip>(&clip)) {
            const auto binding = std::find_if(
                bindings.begin(), bindings.end(),
                [midi](const PlaybackTrackBinding& item) { return item.id == midi->trackId; });

            if (binding == bindings.end() || binding->slot < 0 || binding->slot >= slotCount)
                continue;

            auto hashEntry = std::find_if(
                hashes.begin(), hashes.end(),
                [&binding](const SlotHash& entry) { return entry.slot == binding->slot; });

            if (hashEntry == hashes.end()) continue;

            detail::hashMidiClip(hashEntry->hash, *midi);

            if (midi->muted) continue;

            detail::appendPlaybackClip(snapshot->tracks[static_cast<std::size_t>(binding->slot)],
                                       *midi, nextTag);
            continue;
        }

        const auto* audio = std::get_if<AudioClip>(&clip);
        if (audio == nullptr || audio->muted) continue;

        const auto binding = std::find_if(
            bindings.begin(), bindings.end(),
            [audio](const PlaybackTrackBinding& item) { return item.id == audio->trackId; });

        if (binding == bindings.end() || binding->slot < 0 || binding->slot >= slotCount) continue;

        const auto asset = std::find_if(
            assetLookup.begin(), assetLookup.end(),
            [audio](const PlaybackAudioAsset* item) { return item->id == audio->assetId; });

        detail::appendPlaybackAudioClip(snapshot->tracks[static_cast<std::size_t>(binding->slot)],
                                        *audio, asset != assetLookup.end() ? *asset : nullptr);
    }

    for (const auto& entry : hashes) {
        if (entry.slot < 0 || entry.slot >= slotCount) continue;
        snapshot->tracks[static_cast<std::size_t>(entry.slot)].contentHash = entry.hash;
    }

    return snapshot;
}

}  // namespace ihub::arrangement
