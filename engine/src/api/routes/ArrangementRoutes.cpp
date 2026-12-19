#include "api/routes/RouteHelpers.h"

#include <cstdlib>
#include <string>

namespace Api::Routes {

namespace {

bool parseRevisionQuery(const httplib::Request& request, juce::var& body, std::string& error) {
    if (!request.body.empty()) return parseJsonObject(request, body, error);

    if (!request.has_param("revision")) {
        error = "request body must be a JSON object with \"revision\"";
        return false;
    }

    const auto text = request.get_param_value("revision");
    char* end = nullptr;
    const long long parsed = std::strtoll(text.c_str(), &end, 10);

    if (end == nullptr || *end != '\0') {
        error = "revision must be an integer";
        return false;
    }

    auto root = makeObject();
    root.getDynamicObject()->setProperty("revision", static_cast<juce::int64>(parsed));
    body = root;
    return true;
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

    const auto mutate = [context](const std::string& operation, const std::string& targetId,
                                  const juce::var& body, httplib::Response& response) {
        ihub::arrangement::ArrangementSnapshot snapshot;
        std::string error;
        int status = 400;

        if (!context.state.applyArrangementMutation(operation, targetId, body, snapshot, error,
                                                    status)) {
            setError(response, status, error);
            return;
        }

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
            bool active = false;

            if (!object->hasProperty("active")) {
                setError(response, 400, "body must contain \"active\" (a boolean)");
                return;
            }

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
                 [context, mutate](const httplib::Request& request, httplib::Response& response) {
                     juce::var body;
                     std::string error;

                     if (!parseJsonObject(request, body, error)) {
                         setError(response, 400, error);
                         return;
                     }

                     mutate("patch-settings", "", body, response);
                 });

    server.Post("/arrangement/undo",
                [mutate](const httplib::Request& request, httplib::Response& response) {
                    juce::var body;
                    std::string error;

                    if (!parseJsonObject(request, body, error)) {
                        setError(response, 400, error);
                        return;
                    }

                    mutate("undo", "", body, response);
                });

    server.Post("/arrangement/redo",
                [mutate](const httplib::Request& request, httplib::Response& response) {
                    juce::var body;
                    std::string error;

                    if (!parseJsonObject(request, body, error)) {
                        setError(response, 400, error);
                        return;
                    }

                    mutate("redo", "", body, response);
                });

    server.Patch(R"(/arrangement/tracks/([^/]+))",
                 [mutate](const httplib::Request& request, httplib::Response& response) {
                     juce::var body;
                     std::string error;

                     if (!parseJsonObject(request, body, error)) {
                         setError(response, 400, error);
                         return;
                     }

                     mutate("patch-track", request.matches[1].str(), body, response);
                 });

    server.Post("/arrangement/clips",
                [mutate](const httplib::Request& request, httplib::Response& response) {
                    juce::var body;
                    std::string error;

                    if (!parseJsonObject(request, body, error)) {
                        setError(response, 400, error);
                        return;
                    }

                    mutate("create-clip", "", body, response);
                });

    server.Patch(R"(/arrangement/clips/([^/]+))",
                 [mutate](const httplib::Request& request, httplib::Response& response) {
                     juce::var body;
                     std::string error;

                     if (!parseJsonObject(request, body, error)) {
                         setError(response, 400, error);
                         return;
                     }

                     mutate("update-clip", request.matches[1].str(), body, response);
                 });

    server.Delete(R"(/arrangement/clips/([^/]+))",
                  [mutate](const httplib::Request& request, httplib::Response& response) {
                      juce::var body;
                      std::string error;

                      if (!parseRevisionQuery(request, body, error)) {
                          setError(response, 400, error);
                          return;
                      }

                      mutate("delete-clip", request.matches[1].str(), body, response);
                  });
}

}  // namespace Api::Routes
