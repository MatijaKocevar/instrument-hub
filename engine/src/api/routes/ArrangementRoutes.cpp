#include "api/routes/RouteHelpers.h"

namespace Api::Routes {

void registerArrangementRoutes(httplib::Server& server, const RouteContext& context) {
    server.Get("/arrangement", [context](const httplib::Request&, httplib::Response& response) {
        decorate(context, response);
        setJson(response, 200, arrangementToVar(context.state.getArrangement()));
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
}

}  // namespace Api::Routes
