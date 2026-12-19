#include "api/routes/RouteHelpers.h"

#include <cstdlib>
#include <optional>
#include <string>

namespace Api::Routes {

namespace {
int readIndex(const httplib::Request& request, std::size_t match) {
    if (request.matches.size() <= match) return -1;

    const auto text = request.matches[match].str();
    char* end = nullptr;
    const long parsed = std::strtol(text.c_str(), &end, 10);

    if (end == nullptr || *end != '\0' || parsed < 0) return -1;

    return static_cast<int>(parsed);
}

int statusForTrackError(const std::string& error) {
    if (error.find("no audio session") != std::string::npos) return 503;

    if (error.find("out of range") != std::string::npos) return 404;

    return 400;
}

void respondState(const RouteContext& context, httplib::Response& response) {
    decorate(context, response);
    setJson(response, 200, stateToVar(context.state.snapshot()));
}

bool readMidiInputRoute(const juce::var& value, ihub::MidiInputRoute& route, std::string& error) {
    if (!value.isObject()) {
        error = "midiInput must be an object";
        return false;
    }

    auto* object = value.getDynamicObject();

    for (int index = 0; index < object->getProperties().size(); ++index) {
        const auto name = object->getProperties().getName(index).toString();

        if (name != "source" && name != "channel") {
            error = "unknown midiInput field: " + name.toStdString();
            return false;
        }
    }

    if (!object->hasProperty("source") || !object->hasProperty("channel")) {
        error = "midiInput must contain \"source\" and \"channel\"";
        return false;
    }

    if (!readString(object->getProperty("source"), "midiInput.source", route.source, error))
        return false;

    std::int64_t channel = 0;

    if (!detail::readInteger(object->getProperty("channel"), "midiInput.channel", 0,
                             ihub::maxMidiRouteChannel, channel, error))
        return false;

    route.channel = static_cast<int>(channel);
    return true;
}
}  // namespace

void registerTrackRoutes(httplib::Server& server, const RouteContext& context) {
    server.Patch(R"(/tracks/(\d+))", [context](const httplib::Request& request,
                                               httplib::Response& response) {
        const int index = readIndex(request, 1);

        juce::var body;
        std::string error;

        if (!parseJsonObject(request, body, error)) {
            setError(response, 400, error);
            return;
        }

        auto* object = body.getDynamicObject();
        const bool hasName = object->hasProperty("name");
        const bool hasMidiInput = object->hasProperty("midiInput");

        if (!hasName && !hasMidiInput) {
            setError(response, 400, "body must contain \"name\" or \"midiInput\"");
            return;
        }

        std::string name;
        std::optional<ihub::MidiInputRoute> midiInput;

        if (hasName && !readString(object->getProperty("name"), "name", name, error)) {
            setError(response, 400, error);
            return;
        }

        if (hasMidiInput) {
            ihub::MidiInputRoute parsed;

            if (!readMidiInputRoute(object->getProperty("midiInput"), parsed, error)) {
                setError(response, 400, error);
                return;
            }

            if (!context.state.validateTrackMidiInput(parsed, error)) {
                setError(response, statusForTrackError(error), error);
                return;
            }

            midiInput = parsed;
        }

        if (hasName && !context.state.renameTrack(index, name, error)) {
            setError(response, statusForTrackError(error), error);
            return;
        }

        if (midiInput.has_value() && !context.state.setTrackMidiInput(index, *midiInput, error)) {
            setError(response, statusForTrackError(error), error);
            return;
        }

        respondState(context, response);
    });

    server.Post(R"(/tracks/(\d+)/select)",
                [context](const httplib::Request& request, httplib::Response& response) {
                    const int index = readIndex(request, 1);
                    std::string error;

                    if (!context.state.selectTrack(index, error)) {
                        setError(response, statusForTrackError(error), error);
                        return;
                    }

                    respondState(context, response);
                });

    server.Post(R"(/tracks/(\d+)/fx/(\d+)/toggle)",
                [context](const httplib::Request& request, httplib::Response& response) {
                    const int index = readIndex(request, 1);
                    const int hot = readIndex(request, 2);
                    std::string error;

                    if (!context.state.toggleTrackFx(index, hot, error)) {
                        setError(response, statusForTrackError(error), error);
                        return;
                    }

                    respondState(context, response);
                });

    server.Post(R"(/tracks/(\d+)/fx/(\d+)/assign)",
                [context](const httplib::Request& request, httplib::Response& response) {
                    const int index = readIndex(request, 1);
                    const int hot = readIndex(request, 2);

                    juce::var body;
                    std::string error;

                    if (!parseJsonObject(request, body, error)) {
                        setError(response, 400, error);
                        return;
                    }

                    auto* object = body.getDynamicObject();

                    if (!object->hasProperty("insertId")) {
                        setError(response, 400, "body must contain \"insertId\"");
                        return;
                    }

                    std::string insertId;

                    if (!readString(object->getProperty("insertId"), "insertId", insertId, error)) {
                        setError(response, 400, error);
                        return;
                    }

                    if (!context.state.assignTrackFx(index, hot, insertId, error)) {
                        setError(response, statusForTrackError(error), error);
                        return;
                    }

                    respondState(context, response);
                });

    server.Post(R"(/tracks/(\d+)/volume)", [context](const httplib::Request& request,
                                                     httplib::Response& response) {
        const int index = readIndex(request, 1);

        juce::var body;
        std::string error;

        if (!parseJsonObject(request, body, error)) {
            setError(response, 400, error);
            return;
        }

        auto* object = body.getDynamicObject();

        if (object->hasProperty("gain")) {
            double gain = 0.0;

            if (!detail::readNumber(object->getProperty("gain"), "gain", 0.0,
                                    trackVolumeMaximumGain, gain, error)) {
                setError(response, 400, error);
                return;
            }

            if (!context.state.setTrackGain(index, gain, error)) {
                setError(response, statusForTrackError(error), error);
                return;
            }
        } else if (object->hasProperty("step")) {
            std::int64_t step = 0;

            if (!detail::readInteger(object->getProperty("step"), "step", 0, 4, step, error)) {
                setError(response, 400, error);
                return;
            }

            if (!context.state.setTrackVolumeStep(index, static_cast<int>(step), error)) {
                setError(response, statusForTrackError(error), error);
                return;
            }
        } else {
            setError(response, 400, "body must contain \"gain\" (0..1.4125) or \"step\" (0..4)");
            return;
        }

        respondState(context, response);
    });
}

}  // namespace Api::Routes
