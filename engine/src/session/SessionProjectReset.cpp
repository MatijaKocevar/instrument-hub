#include "Session.h"

namespace ihub {

void Session::resetProjectForClose() {
    getTransport().setPlaying(false);
    getTransport().rewind();
    updateFxTransport();

    resetRecordingState();
    arrangementPlayback.reset();
    arrangementScheduler.reset();

    for (auto& reader : audioClipReaders)
        if (reader != nullptr) reader->reset();

    arrangementModel.reset(arrangementTrackIds());
    audioAssets.clear();
    audioAssetsPolledRevision.store(0, std::memory_order_release);
    refreshArrangementPlayback();

    std::string error;
    (void)setArrangementActive(false, error);
}

}  // namespace ihub
