#include "ProjectLifecycle.h"

#include "ProjectAutosave.h"
#include "ProjectCapture.h"

#include "Session.h"
#include "project/Serializer.h"

#include <utility>

namespace ihub::app {

bool ProjectLifecycle::saveAs(const juce::File& file, std::string& error) {
    const auto current = currentAutosave();

    if (current == nullptr) {
        error = "no project is open";
        return false;
    }

    if (session.isRecordingActive()) {
        error = "cannot save the project while recording is in progress; stop recording first";
        return false;
    }

    auto replacement = std::make_shared<ProjectAutosave>(file);
    auto captureBase = base;

    replacement->setCaptureHandler(
        [this, captureBase](project::SetFile& set, const std::vector<int>& touchedSlots,
                            const juce::File& targetFile, juce::String& captureError) {
            if (session.isRecordingActive()) {
                captureError =
                    "cannot save the project while recording is in progress; stop "
                    "recording first";
                return false;
            }

            return captureProject(session, state, *captureBase, touchedSlots, targetFile, set,
                                  captureError);
        });

    replacement->setStateChangedHandler([this] { notifyChanged(); });

    juce::String saveError;

    if (!replacement->saveNow(&saveError, true)) {
        error = saveError.isNotEmpty() ? saveError.toStdString()
                                       : std::string("could not save the project");
        return false;
    }

    {
        const std::lock_guard<std::mutex> stateLock(stateMutex);
        autosave = replacement;
        closed = false;
        errorState = {};
    }

    current->shutdown();

    if (auto loaded = std::make_shared<project::SetFile>();
        project::Serializer::load(file, *loaded, saveError))
        base = std::move(loaded);

    session.setProjectPath(file.getFullPathName().toStdString());
    session.cleanupUnusedAudioAssets(file.getFullPathName().toStdString());
    state.notifyChanged("recording", -1);
    recordProject(file, true);
    notifyChanged();
    error.clear();
    return true;
}

bool ProjectLifecycle::saveCurrent(std::string& error) {
    const auto current = currentAutosave();

    if (current == nullptr) {
        error = "no project is open";
        return false;
    }

    if (session.isRecordingActive()) {
        error = "cannot save the project while recording is in progress; stop recording first";
        return false;
    }

    juce::String saveError;

    if (!current->saveNow(&saveError, true)) {
        error = saveError.isNotEmpty() ? saveError.toStdString()
                                       : std::string("could not save the project");
        return false;
    }

    session.cleanupUnusedAudioAssets(current->getState().path);
    state.notifyChanged("recording", -1);
    error.clear();
    return true;
}

bool ProjectLifecycle::closeProject(std::string& error) {
    const auto current = currentAutosave();

    if (current == nullptr) {
        error = "no project is open";
        return false;
    }

    if (session.isRecordingActive()) {
        error = "cannot close the project while recording is in progress; stop recording first";
        return false;
    }

    juce::String saveError;

    if (current->hasPendingEdits() && !current->saveNow(&saveError)) {
        error = saveError.isNotEmpty() ? saveError.toStdString()
                                       : std::string("could not save the project");
        return false;
    }

    current->shutdown();
    session.setProjectPath({});

    {
        const std::lock_guard<std::mutex> stateLock(stateMutex);
        autosave.reset();
        base.reset();
        closed = true;
        errorState = {};
    }

    session.resetProjectForClose();
    state.notifyChanged("transport", -1);
    state.notifyChanged("arrangement", -1);
    state.notifyChanged("recording", -1);
    notifyChanged();
    error.clear();
    return true;
}

}  // namespace ihub::app
