#include "ArrangementModel.h"

#include <algorithm>
#include <set>
#include <utility>

namespace ihub::arrangement {

ArrangementSnapshot ArrangementModel::snapshotLocked() const {
    ArrangementSnapshot result;
    result.revision = revision;
    result.data = data;
    result.canUndo = !undoStack.empty();
    result.canRedo = !redoStack.empty();
    return result;
}

ArrangementSnapshot ArrangementModel::snapshot() const {
    const std::lock_guard<std::mutex> lock(mutex);
    return snapshotLocked();
}

void ArrangementModel::reset(const std::vector<std::string>& trackIds) {
    const std::lock_guard<std::mutex> lock(mutex);

    data = {};
    data.tracks.reserve(trackIds.size());

    for (const auto& id : trackIds) {
        TrackArrangement track;
        track.id = id;
        data.tracks.push_back(std::move(track));
    }

    revision = 1;
    undoStack.clear();
    redoStack.clear();
}

bool ArrangementModel::replaceData(const ArrangementData& input,
                                   const std::vector<std::string>& trackIds, std::string& error) {
    const std::lock_guard<std::mutex> lock(mutex);

    std::set<std::string> validIds(trackIds.begin(), trackIds.end());

    if (validIds.size() != trackIds.size()) {
        error = "the session contains duplicate track ids";
        return false;
    }

    std::set<std::string> seenSavedIds;

    for (const auto& track : input.tracks) {
        if (validIds.find(track.id) == validIds.end()) {
            error = "arrangement track does not match a session track: " + track.id;
            return false;
        }

        if (!seenSavedIds.insert(track.id).second) {
            error = "duplicate arrangement track id: " + track.id;
            return false;
        }
    }

    ArrangementData next;
    next.settings = input.settings;
    next.tracks.reserve(trackIds.size());

    for (const auto& id : trackIds) {
        const auto found =
            std::find_if(input.tracks.begin(), input.tracks.end(),
                         [&id](const TrackArrangement& track) { return track.id == id; });

        if (found != input.tracks.end()) {
            next.tracks.push_back(*found);
        } else {
            TrackArrangement track;
            track.id = id;
            next.tracks.push_back(std::move(track));
        }
    }

    next.clips = input.clips;

    if (!validateArrangementData(next, &trackIds, error)) return false;

    data = std::move(next);
    undoStack.clear();
    redoStack.clear();
    ++revision;
    error.clear();
    return true;
}

bool ArrangementModel::checkRevisionLocked(std::int64_t expectedRevision, std::string& error,
                                           int& status) const {
    if (expectedRevision < 0 || static_cast<std::uint64_t>(expectedRevision) != revision) {
        status = 409;
        error = "revision conflict: expected " + std::to_string(expectedRevision) +
                ", current is " + std::to_string(revision);
        return false;
    }

    return true;
}

void ArrangementModel::pushBounded(std::vector<ArrangementData>& stack, ArrangementData pushed) {
    if (static_cast<int>(stack.size()) >= maxUndoSteps) stack.erase(stack.begin());

    stack.push_back(std::move(pushed));
}

bool ArrangementModel::apply(std::int64_t expectedRevision, Mutation mutation,
                             ArrangementSnapshot& out, std::string& error, int& status,
                             const ArrangementDataValidator& validator) {
    const std::lock_guard<std::mutex> lock(mutex);

    status = 0;

    if (!checkRevisionLocked(expectedRevision, error, status)) return false;

    ArrangementData next = data;

    if (!mutation(next, error, status)) {
        if (status == 0) status = 400;

        if (error.empty()) error = "arrangement command was rejected";
        return false;
    }

    if (!validateArrangementData(next, nullptr, error)) {
        status = 400;
        return false;
    }

    if (validator) {
        if (!validator(next, error)) {
            status = 400;

            if (error.empty()) error = "arrangement command was rejected";
            return false;
        }
    }

    pushBounded(undoStack, data);
    redoStack.clear();
    data = std::move(next);
    ++revision;
    out = snapshotLocked();
    error.clear();
    status = 200;
    return true;
}

bool ArrangementModel::undo(std::int64_t expectedRevision, ArrangementSnapshot& out,
                            std::string& error, int& status) {
    const std::lock_guard<std::mutex> lock(mutex);

    status = 0;

    if (!checkRevisionLocked(expectedRevision, error, status)) return false;

    if (undoStack.empty()) {
        status = 400;
        error = "nothing to undo";
        return false;
    }

    pushBounded(redoStack, data);
    data = std::move(undoStack.back());
    undoStack.pop_back();
    ++revision;
    out = snapshotLocked();
    error.clear();
    status = 200;
    return true;
}

bool ArrangementModel::redo(std::int64_t expectedRevision, ArrangementSnapshot& out,
                            std::string& error, int& status) {
    const std::lock_guard<std::mutex> lock(mutex);

    status = 0;

    if (!checkRevisionLocked(expectedRevision, error, status)) return false;

    if (redoStack.empty()) {
        status = 400;
        error = "nothing to redo";
        return false;
    }

    pushBounded(undoStack, data);
    data = std::move(redoStack.back());
    redoStack.pop_back();
    ++revision;
    out = snapshotLocked();
    error.clear();
    status = 200;
    return true;
}

std::vector<std::string> ArrangementModel::referencedAudioAssetIds() const {
    const std::lock_guard<std::mutex> lock(mutex);
    std::set<std::string> ids;

    const auto collect = [&ids](const ArrangementData& candidate) {
        for (const auto& clip : candidate.clips) {
            if (const auto* audio = std::get_if<AudioClip>(&clip)) ids.insert(audio->assetId);
        }
    };

    collect(data);

    for (const auto& entry : undoStack) collect(entry);
    for (const auto& entry : redoStack) collect(entry);

    return {ids.begin(), ids.end()};
}

}  // namespace ihub::arrangement
