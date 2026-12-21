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
}

}  // namespace Api::Routes
