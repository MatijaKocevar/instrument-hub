#include "api/routes/RouteHelpers.h"

namespace Api::Routes {

namespace {

bool readEmptyActionBody(const httplib::Request& request, std::string& error) {
    if (request.body.empty()) return true;

    juce::var body;

    if (!parseJsonObject(request, body, error)) return false;

    if (body.getDynamicObject()->getProperties().size() > 0) {
        error = "recording action body must be an empty object";
        return false;
    }

    return true;
}

void respondRecordingAction(const RouteContext& context, httplib::Response& response) {
    decorate(context, response);
    setJson(response, 200,
            recordingActionToVar(context.state.getRecording(), context.state.getTransport(),
                                 context.state.getArrangementSnapshot()));
}

}  // namespace

void registerRecordingRoutes(httplib::Server& server, const RouteContext& context) {
    server.Get("/recording", [context](const httplib::Request&, httplib::Response& response) {
        decorate(context, response);
        setJson(response, 200, recordingToVar(context.state.getRecording()));
    });

    server.Post("/recording/start",
                [context](const httplib::Request& request, httplib::Response& response) {
                    std::string error;

                    if (!readEmptyActionBody(request, error)) {
                        setError(response, 400, error);
                        return;
                    }

                    int status = 400;

                    if (!context.state.startRecording(error, status)) {
                        setError(response, status, error);
                        return;
                    }

                    respondRecordingAction(context, response);
                });

    server.Post("/recording/stop",
                [context](const httplib::Request& request, httplib::Response& response) {
                    std::string error;

                    if (!readEmptyActionBody(request, error)) {
                        setError(response, 400, error);
                        return;
                    }

                    int status = 400;

                    if (!context.state.stopRecording(error, status)) {
                        setError(response, status, error);
                        return;
                    }

                    respondRecordingAction(context, response);
                });

    server.Get("/recording/assets",
               [context](const httplib::Request&, httplib::Response& response) {
                   auto root = makeObject();
                   juce::Array<juce::var> assets;

                   for (const auto& asset : context.state.getRecordingAssetSummaries())
                       assets.add(audioAssetSummaryToVar(asset));

                   root.getDynamicObject()->setProperty("assets", juce::var(assets));
                   decorate(context, response);
                   setJson(response, 200, root);
               });

    server.Get(R"(/recording/assets/([^/]+))",
               [context](const httplib::Request& request, httplib::Response& response) {
                   ihub::recording::AudioAsset asset;
                   std::string error;

                   if (!context.state.getRecordingAsset(request.matches[1].str(), asset, error)) {
                       setError(response, 404, error);
                       return;
                   }

                   decorate(context, response);
                   setJson(response, 200, audioAssetToVar(asset));
               });

    server.Get("/recording/spool", [context](const httplib::Request&, httplib::Response& response) {
        decorate(context, response);
        setJson(response, 200, spoolStateToVar(context.state.getRecordingSpool()));
    });

    server.Post("/recording/spool/reload",
                [context](const httplib::Request& request, httplib::Response& response) {
                    std::string error;

                    if (!readEmptyActionBody(request, error)) {
                        setError(response, 400, error);
                        return;
                    }

                    ihub::recording::SpoolState spool;

                    if (!context.state.reloadRecordingSpool(spool, error)) {
                        setError(response, 400, error);
                        return;
                    }

                    decorate(context, response);
                    setJson(response, 200, spoolStateToVar(spool));
                });

    server.Post(
        R"(/recording/spool/takes/([^/]+)/recover)",
        [context](const httplib::Request& request, httplib::Response& response) {
            std::string error;

            if (!readEmptyActionBody(request, error)) {
                setError(response, 400, error);
                return;
            }

            int status = 400;

            if (!context.state.recoverRecordingSpoolTake(request.matches[1].str(), error, status)) {
                setError(response, status, error);
                return;
            }

            decorate(context, response);
            setJson(response, 200, spoolStateToVar(context.state.getRecordingSpool()));
        });

    server.Post(
        R"(/recording/spool/takes/([^/]+)/discard)",
        [context](const httplib::Request& request, httplib::Response& response) {
            std::string error;

            if (!readEmptyActionBody(request, error)) {
                setError(response, 400, error);
                return;
            }

            int status = 400;

            if (!context.state.discardRecordingSpoolTake(request.matches[1].str(), error, status)) {
                setError(response, status, error);
                return;
            }

            decorate(context, response);
            setJson(response, 200, spoolStateToVar(context.state.getRecordingSpool()));
        });
}

}  // namespace Api::Routes
