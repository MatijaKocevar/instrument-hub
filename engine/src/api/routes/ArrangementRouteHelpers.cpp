#include "api/routes/ArrangementRouteHelpers.h"

#include "api/routes/RouteHelpers.h"

#include <cstdlib>

namespace Api::Routes {

bool parseArrangementRevisionRequest(const httplib::Request& request, juce::var& body,
                                     std::string& error) {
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

void mutateArrangement(const RouteContext& context, const std::string& operation,
                       const std::string& targetId, const std::string& secondaryId,
                       const juce::var& body, httplib::Response& response) {
    ihub::arrangement::ArrangementSnapshot snapshot;
    std::string error;
    int status = 400;

    if (!context.state.applyArrangementMutation(operation, targetId, secondaryId, body, snapshot,
                                                error, status)) {
        setError(response, status, error);
        return;
    }

    decorate(context, response);
    setJson(response, 200,
            arrangementSnapshotToVar(context.state.getArrangement(), snapshot,
                                     context.state.getTransport()));
}

}  // namespace Api::Routes
