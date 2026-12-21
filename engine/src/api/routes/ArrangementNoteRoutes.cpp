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

void registerArrangementNoteRoutes(httplib::Server& server, const RouteContext& context) {
    server.Put(R"(/arrangement/clips/([^/]+)/notes)",
               [context](const httplib::Request& request, httplib::Response& response) {
                   juce::var body;

                   if (!readJsonBody(request, body, response)) return;

                   mutateArrangement(context, "replace-notes", request.matches[1].str(), "", body,
                                     response);
               });

    server.Post(R"(/arrangement/clips/([^/]+)/notes)",
                [context](const httplib::Request& request, httplib::Response& response) {
                    juce::var body;

                    if (!readJsonBody(request, body, response)) return;

                    mutateArrangement(context, "add-note", request.matches[1].str(), "", body,
                                      response);
                });

    server.Post(R"(/arrangement/clips/([^/]+)/notes/quantize)",
                [context](const httplib::Request& request, httplib::Response& response) {
                    juce::var body;

                    if (!readJsonBody(request, body, response)) return;

                    mutateArrangement(context, "quantize-notes", request.matches[1].str(), "", body,
                                      response);
                });

    server.Patch(R"(/arrangement/clips/([^/]+)/notes/([^/]+))",
                 [context](const httplib::Request& request, httplib::Response& response) {
                     juce::var body;

                     if (!readJsonBody(request, body, response)) return;

                     mutateArrangement(context, "update-note", request.matches[1].str(),
                                       request.matches[2].str(), body, response);
                 });

    server.Delete(R"(/arrangement/clips/([^/]+)/notes/([^/]+))",
                  [context](const httplib::Request& request, httplib::Response& response) {
                      juce::var body;
                      std::string error;

                      if (!parseArrangementRevisionRequest(request, body, error)) {
                          setError(response, 400, error);
                          return;
                      }

                      mutateArrangement(context, "delete-note", request.matches[1].str(),
                                        request.matches[2].str(), body, response);
                  });
}

}  // namespace Api::Routes
