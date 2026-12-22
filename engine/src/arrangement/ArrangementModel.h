#pragma once

#include "ArrangementTypes.h"
#include "ArrangementValidation.h"

#include <functional>
#include <mutex>
#include <string>
#include <vector>

namespace ihub::arrangement {

using ArrangementDataValidator = std::function<bool(const ArrangementData&, std::string& error)>;

class ArrangementModel {
public:
    using Mutation = std::function<bool(ArrangementData& next, std::string& error, int& status)>;

    ArrangementModel() = default;

    ArrangementSnapshot snapshot() const;

    void reset(const std::vector<std::string>& trackIds);

    bool replaceData(const ArrangementData& data, const std::vector<std::string>& trackIds,
                     std::string& error);

    bool apply(std::int64_t expectedRevision, Mutation mutation, ArrangementSnapshot& out,
               std::string& error, int& status, const ArrangementDataValidator& validator = {});

    bool undo(std::int64_t expectedRevision, ArrangementSnapshot& out, std::string& error,
              int& status);

    bool redo(std::int64_t expectedRevision, ArrangementSnapshot& out, std::string& error,
              int& status);

    std::vector<std::string> referencedAudioAssetIds() const;

private:
    ArrangementSnapshot snapshotLocked() const;

    bool checkRevisionLocked(std::int64_t expectedRevision, std::string& error, int& status) const;

    static void pushBounded(std::vector<ArrangementData>& stack, ArrangementData data);

    mutable std::mutex mutex;
    ArrangementData data;
    std::uint64_t revision = 1;
    std::vector<ArrangementData> undoStack;
    std::vector<ArrangementData> redoStack;
};

}  // namespace ihub::arrangement
