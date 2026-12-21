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

void registerArrangementClipEditRoutes(httplib::Server& server, const RouteContext& context) {
    server.Post(R"(/arrangement/clips/([^/]+)/split)",
                [context](const httplib::Request& request, httplib::Response& response) {
                    juce::var body;

                    if (!readJsonBody(request, body, response)) return;

                    mutateArrangement(context, "split-clip", request.matches[1].str(), "", body,
                                      response);
                });

    server.Post(R"(/arrangement/clips/([^/]+)/duplicate)",
                [context](const httplib::Request& request, httplib::Response& response) {
                    juce::var body;

                    if (!readJsonBody(request, body, response)) return;

                    mutateArrangement(context, "duplicate-clip", request.matches[1].str(), "", body,
                                      response);
                });

    server.Post(R"(/arrangement/clips/([^/]+)/move)",
                [context](const httplib::Request& request, httplib::Response& response) {
                    juce::var body;

                    if (!readJsonBody(request, body, response)) return;

                    mutateArrangement(context, "move-clip", request.matches[1].str(), "", body,
                                      response);
                });
}

}  // namespace Api::Routes
