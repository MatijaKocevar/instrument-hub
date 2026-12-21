#include "api/routes/RouteHelpers.h"

#include "api/routes/ArrangementRouteHelpers.h"

#include <string>

namespace Api::Routes {

namespace {

bool readJsonBody(const httplib::Request& request, juce::var& body, httplib::Response& response) {
    std::string error;

    if (parseJsonObject(request, body, error)) return true;

    setError(response, 400, error);
    return false;
}

}  // namespace

void registerArrangementRoutes(httplib::Server& server, const RouteContext& context) {
    const auto respondSnapshot = [context](httplib::Response& response,
                                           const ihub::arrangement::ArrangementSnapshot& snapshot) {
        decorate(context, response);
        setJson(response, 200,
                arrangementSnapshotToVar(context.state.getArrangement(), snapshot,
                                         context.state.getTransport()));
    };

    server.Get("/arrangement",
               [context, respondSnapshot](const httplib::Request&, httplib::Response& response) {
                   respondSnapshot(response, context.state.getArrangementSnapshot());
               });

    server.Post(
        "/arrangement", [context](const httplib::Request& request, httplib::Response& response) {
            juce::var body;
            std::string error;

            if (!parseJsonObject(request, body, error)) {
                setError(response, 400, error);
                return;
            }

            auto* object = body.getDynamicObject();

            if (!object->hasProperty("active")) {
                setError(response, 400, "body must contain \"active\" (a boolean)");
                return;
            }

            bool active = false;

            if (!detail::readBool(object->getProperty("active"), "active", active, error)) {
                setError(response, 400, error);
                return;
            }

            if (!context.state.setArrangementActive(active, error)) {
                const int status = error.find("no audio session") != std::string::npos ? 503 : 400;
                setError(response, status, error);
                return;
            }

            decorate(context, response);
            setJson(response, 200, stateToVar(context.state.snapshot()));
        });

    server.Patch("/arrangement",
                 [context](const httplib::Request& request, httplib::Response& response) {
                     juce::var body;

                     if (!readJsonBody(request, body, response)) return;

                     mutateArrangement(context, "patch-settings", "", "", body, response);
                 });

    server.Post("/arrangement/undo",
                [context](const httplib::Request& request, httplib::Response& response) {
                    juce::var body;

                    if (!readJsonBody(request, body, response)) return;

                    mutateArrangement(context, "undo", "", "", body, response);
                });

    server.Post("/arrangement/redo",
                [context](const httplib::Request& request, httplib::Response& response) {
                    juce::var body;

                    if (!readJsonBody(request, body, response)) return;

                    mutateArrangement(context, "redo", "", "", body, response);
                });

    server.Patch(R"(/arrangement/tracks/([^/]+))", [context](const httplib::Request& request,
                                                             httplib::Response& response) {
        juce::var body;

        if (!readJsonBody(request, body, response)) return;

        mutateArrangement(context, "patch-track", request.matches[1].str(), "", body, response);
    });

    server.Post("/arrangement/clips",
                [context](const httplib::Request& request, httplib::Response& response) {
                    juce::var body;

                    if (!readJsonBody(request, body, response)) return;

                    mutateArrangement(context, "create-clip", "", "", body, response);
                });

    server.Patch(R"(/arrangement/clips/([^/]+))", [context](const httplib::Request& request,
                                                            httplib::Response& response) {
        juce::var body;

        if (!readJsonBody(request, body, response)) return;

        mutateArrangement(context, "update-clip", request.matches[1].str(), "", body, response);
    });

    server.Delete(R"(/arrangement/clips/([^/]+))", [context](const httplib::Request& request,
                                                             httplib::Response& response) {
        juce::var body;
        std::string error;

        if (!parseArrangementRevisionRequest(request, body, error)) {
            setError(response, 400, error);
            return;
        }

        mutateArrangement(context, "delete-clip", request.matches[1].str(), "", body, response);
    });

    registerArrangementClipEditRoutes(server, context);
    registerArrangementNoteRoutes(server, context);
}

}  // namespace Api::Routes
