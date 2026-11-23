#include "api/routes/RouteHelpers.h"

#include "api/routes/FxRouteHelpers.h"

#include <juce_core/juce_core.h>

namespace Api::Routes {

void registerMasterFxRoutes(httplib::Server& server, const RouteContext& context) {
    const auto respondFx = [context](httplib::Response& response, const FxChainState& chain) {
        decorate(context, response);
        setJson(response, 200, fxChainToVar(chain));
    };

    const auto respondFxError = [](httplib::Response& response, const std::string& error) {
        const int status = error.find("no audio session") != std::string::npos ? 503 : 400;
        setError(response, status, error);
    };

    const auto readIndexOr404 = [](httplib::Response& response, const FxChainState& chain,
                                   int index) {
        if (index < 0 || index >= static_cast<int>(chain.inserts.size())) {
            setError(response, 404, "master fx index is out of range");
            return false;
        }

        return true;
    };

    server.Get("/master/fx", [context, respondFx, respondFxError](const httplib::Request&,
                                                                  httplib::Response& response) {
        FxChainState chain;
        std::string error;

        if (!context.state.getMasterFxChain(chain, error)) {
            respondFxError(response, error);
            return;
        }

        respondFx(response, chain);
    });

    server.Post("/master/fx", [context, respondFx, respondFxError](const httplib::Request& request,
                                                                   httplib::Response& response) {
        juce::var body;
        std::string error;

        if (!parseJsonObject(request, body, error)) {
            setError(response, 400, error);
            return;
        }

        FxInsertRequest insert;

        if (!parseFxInsert(body, insert, error)) {
            setError(response, 400, error);
            return;
        }

        FxCommand command;
        command.kind = FxCommandKind::add;
        command.inserts.push_back(std::move(insert));

        FxChainState chain;

        if (!context.state.applyMasterFxCommand(command, chain, error)) {
            respondFxError(response, error);
            return;
        }

        respondFx(response, chain);
    });

    server.Put("/master/fx", [context, respondFx, respondFxError](const httplib::Request& request,
                                                                  httplib::Response& response) {
        juce::var body;
        std::string error;

        if (!parseJsonObject(request, body, error)) {
            setError(response, 400, error);
            return;
        }

        auto* object = body.getDynamicObject();
        juce::var chainValue = object->getProperty("chain");

        if (chainValue.isVoid()) chainValue = object->getProperty("inserts");

        const auto* array = chainValue.getArray();

        if (array == nullptr) {
            setError(response, 400, "body must contain \"chain\" (an array)");
            return;
        }

        FxCommand command;
        command.kind = FxCommandKind::replace;

        for (const auto& item : *array) {
            FxInsertRequest insert;

            if (!parseFxInsert(item, insert, error)) {
                setError(response, 400, error);
                return;
            }

            command.inserts.push_back(std::move(insert));
        }

        FxChainState chain;

        if (!context.state.applyMasterFxCommand(command, chain, error)) {
            respondFxError(response, error);
            return;
        }

        respondFx(response, chain);
    });

    server.Delete("/master/fx", [context, respondFx, respondFxError](const httplib::Request&,
                                                                     httplib::Response& response) {
        FxCommand command;
        command.kind = FxCommandKind::clear;

        FxChainState chain;
        std::string error;

        if (!context.state.applyMasterFxCommand(command, chain, error)) {
            respondFxError(response, error);
            return;
        }

        respondFx(response, chain);
    });

    server.Post(
        R"(/master/fx/reorder)", [context, respondFx, respondFxError](
                                     const httplib::Request& request, httplib::Response& response) {
            juce::var body;
            std::string error;

            if (!parseJsonObject(request, body, error)) {
                setError(response, 400, error);
                return;
            }

            auto* object = body.getDynamicObject();

            if (!object->hasProperty("order")) {
                setError(response, 400, "body must contain \"order\" (an array of indices)");
                return;
            }

            FxCommand command;
            command.kind = FxCommandKind::reorder;

            if (!readIntegerList(object->getProperty("order"), "order", command.order, error)) {
                setError(response, 400, error);
                return;
            }

            FxChainState chain;

            if (!context.state.applyMasterFxCommand(command, chain, error)) {
                respondFxError(response, error);
                return;
            }

            respondFx(response, chain);
        });

    server.Patch(R"(/master/fx/(\d+))",
                 [context, respondFx, respondFxError, readIndexOr404](
                     const httplib::Request& request, httplib::Response& response) {
                     const int index = readMasterFxIndex(request);
                     FxChainState current;
                     std::string error;

                     if (!context.state.getMasterFxChain(current, error)) {
                         respondFxError(response, error);
                         return;
                     }

                     if (!readIndexOr404(response, current, index)) return;

                     juce::var body;

                     if (!parseJsonObject(request, body, error)) {
                         setError(response, 400, error);
                         return;
                     }

                     FxUpdateRequest update;

                     if (!parseFxUpdate(body, update, error)) {
                         setError(response, 400, error);
                         return;
                     }

                     FxCommand command;
                     command.kind = FxCommandKind::update;
                     command.index = index;
                     command.update = std::move(update);

                     FxChainState chain;

                     if (!context.state.applyMasterFxCommand(command, chain, error)) {
                         respondFxError(response, error);
                         return;
                     }

                     respondFx(response, chain);
                 });

    server.Delete(R"(/master/fx/(\d+))",
                  [context, respondFx, respondFxError, readIndexOr404](
                      const httplib::Request& request, httplib::Response& response) {
                      const int index = readMasterFxIndex(request);
                      FxChainState current;
                      std::string error;

                      if (!context.state.getMasterFxChain(current, error)) {
                          respondFxError(response, error);
                          return;
                      }

                      if (!readIndexOr404(response, current, index)) return;

                      FxCommand command;
                      command.kind = FxCommandKind::remove;
                      command.index = index;

                      FxChainState chain;

                      if (!context.state.applyMasterFxCommand(command, chain, error)) {
                          respondFxError(response, error);
                          return;
                      }

                      respondFx(response, chain);
                  });
}

}  // namespace Api::Routes
