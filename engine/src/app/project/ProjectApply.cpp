#include "ProjectApply.h"

#include "Session.h"
#include "SessionConfig.h"
#include "arrangement/ArrangementModel.h"

#include <algorithm>
#include <utility>

namespace ihub::app {

namespace {
bool containsSlotWithId(const SessionConfig& config, int slot) {
    return slot >= 0 && slot < static_cast<int>(config.slots.size());
}
}  // namespace

std::vector<std::string> projectTrackIds(const SessionConfig& config) {
    std::vector<std::string> ids;

    if (!config.tracks.empty()) {
        for (const auto& track : config.tracks) {
            if (!containsSlotWithId(config, track.slot)) continue;

            ids.push_back(track.id);
        }

        return ids;
    }

    const int count = std::min(Session::defaultTrackSlots, static_cast<int>(config.slots.size()));

    for (int slot = 0; slot < count; ++slot) ids.push_back("track-" + std::to_string(slot + 1));

    return ids;
}

bool validateProjectArrangement(const project::SetFile& set, const SessionConfig& config,
                                std::string& error) {
    arrangement::ArrangementModel model;
    model.reset(projectTrackIds(config));
    return model.replaceData(set.arrangement, projectTrackIds(config), error);
}

bool applyProjectState(ihub::Session& session, const project::SetFile& set, std::string& error) {
    std::string assetsError;

    if (!session.loadAudioAssets(set.audioAssets, assetsError)) {
        error = assetsError;
        return false;
    }

    std::string arrangementError;

    if (!session.loadArrangementData(set.arrangement, arrangementError)) {
        error = arrangementError;
        return false;
    }

    auto& transport = session.getTransport();
    transport.setBpm(set.transport.bpm);
    transport.setPpq(set.transport.positionPpq);
    transport.setPlaying(false);

    AudioEngine::Transport::LoopState loop;
    loop.enabled = set.transport.loop.enabled;
    loop.startTick = set.transport.loop.startTick;
    loop.endTick = set.transport.loop.endTick;
    transport.setLoop(loop);
    transport.setTimeSignature(set.transport.timeSignature.numerator,
                               set.transport.timeSignature.denominator);
    transport.setMetronome(set.transport.metronome);
    transport.setCountInBars(set.transport.countInBars);
    error.clear();
    return true;
}

}  // namespace ihub::app
