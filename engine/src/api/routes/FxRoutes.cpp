#include "api/routes/FxRouteHelpers.h"
#include "api/routes/RouteHelpers.h"

#include <juce_core/juce_core.h>

namespace Api::Routes {

namespace {
juce::var fxTunerToVar(const FxTunerState& tuner) {
    auto root = makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("slot", tuner.slot);
    object->setProperty("index", tuner.index);
    object->setProperty("valid", tuner.valid);
    object->setProperty("frequencyHz", tuner.frequencyHz);
    object->setProperty("midiNote", tuner.midiNote);
    object->setProperty("cents", tuner.cents);
    object->setProperty("confidence", tuner.confidence);
    object->setProperty("levelDb", tuner.levelDb);
    return root;
}

juce::var fxSpectrumToVar(const FxSpectrumState& spectrum) {
    auto root = makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("slot", spectrum.slot);
    object->setProperty("index", spectrum.index);
    object->setProperty("minFrequencyHz", spectrum.minFrequencyHz);
    object->setProperty("maxFrequencyHz", spectrum.maxFrequencyHz);

    juce::Array<juce::var> bins;
    bins.ensureStorageAllocated(static_cast<int>(spectrum.bins.size()));

    for (const double bin : spectrum.bins) bins.add(bin);

    object->setProperty("bins", juce::var(bins));
    return root;
}

juce::var fxMeterToVar(const FxMeterState& meter) {
    auto root = makeObject();
    auto* object = root.getDynamicObject();

    object->setProperty("slot", meter.slot);
    object->setProperty("index", meter.index);
    object->setProperty("gainReductionDb", meter.gainReductionDb);
    object->setProperty("open", meter.open);
    return root;
}

}  // namespace

void registerFxRoutes(httplib::Server& server, const RouteContext& context) {
    const auto respondFx = [context](httplib::Response& response, const FxChainState& chain) {
        decorate(context, response);
        setJson(response, 200, fxChainToVar(chain));
    };

    const auto respondFxError = [](httplib::Response& response, const std::string& error) {
        const int status = error.find("no audio session") != std::string::npos ? 503 : 400;
        setError(response, status, error);
    };

    server.Get(R"(/patches/(\d+)/fx)",
               [context, respondFx, respondFxError](const httplib::Request& request,
                                                    httplib::Response& response) {
                   const int slot = readPatchSlot(context, request);

                   if (slot < 0) {
                       setError(response, 404, "patch slot is out of range");
                       return;
                   }

                   FxChainState chain;
                   std::string error;

                   if (!context.state.getFxChain(slot, chain, error)) {
                       respondFxError(response, error);
                       return;
                   }

                   respondFx(response, chain);
               });

    server.Get(R"(/patches/(\d+)/fx/(\d+)/tuner)", [context](const httplib::Request& request,
                                                             httplib::Response& response) {
        const int slot = readPatchSlot(context, request);
        const int index = readFxIndex(request);

        if (slot < 0 || index < 0) {
            setError(response, 404, "patch or insert is out of range");
            return;
        }

        FxTunerState tuner;
        std::string error;

        if (!context.state.getFxTuner(slot, index, tuner, error)) {
            const int status = error.find("no audio session") != std::string::npos ? 503 : 404;
            setError(response, status, error);
            return;
        }

        decorate(context, response);
        setJson(response, 200, fxTunerToVar(tuner));
    });

    server.Get(R"(/patches/(\d+)/fx/(\d+)/spectrum)", [context](const httplib::Request& request,
                                                                httplib::Response& response) {
        const int slot = readPatchSlot(context, request);
        const int index = readFxIndex(request);

        if (slot < 0 || index < 0) {
            setError(response, 404, "patch or insert is out of range");
            return;
        }

        FxSpectrumState spectrum;
        std::string error;

        if (!context.state.getFxSpectrum(slot, index, spectrum, error)) {
            const int status = error.find("no audio session") != std::string::npos ? 503 : 404;
            setError(response, status, error);
            return;
        }

        decorate(context, response);
        setJson(response, 200, fxSpectrumToVar(spectrum));
    });

    server.Get(R"(/patches/(\d+)/fx/(\d+)/meter)", [context](const httplib::Request& request,
                                                             httplib::Response& response) {
        const int slot = readPatchSlot(context, request);
        const int index = readFxIndex(request);

        if (slot < 0 || index < 0) {
            setError(response, 404, "patch or insert is out of range");
            return;
        }

        FxMeterState meter;
        std::string error;

        if (!context.state.getFxMeter(slot, index, meter, error)) {
            const int status = error.find("no audio session") != std::string::npos ? 503 : 404;
            setError(response, status, error);
            return;
        }

        decorate(context, response);
        setJson(response, 200, fxMeterToVar(meter));
    });

    server.Post(R"(/patches/(\d+)/fx)",
                [context, respondFx, respondFxError](const httplib::Request& request,
                                                     httplib::Response& response) {
                    const int slot = readPatchSlot(context, request);

                    if (slot < 0) {
                        setError(response, 404, "patch slot is out of range");
                        return;
                    }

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

                    if (!context.state.applyFxCommand(slot, command, chain, error)) {
                        respondFxError(response, error);
                        return;
                    }

                    respondFx(response, chain);
                });

    server.Put(R"(/patches/(\d+)/fx)",
               [context, respondFx, respondFxError](const httplib::Request& request,
                                                    httplib::Response& response) {
                   const int slot = readPatchSlot(context, request);

                   if (slot < 0) {
                       setError(response, 404, "patch slot is out of range");
                       return;
                   }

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

                   if (!context.state.applyFxCommand(slot, command, chain, error)) {
                       respondFxError(response, error);
                       return;
                   }

                   respondFx(response, chain);
               });

    server.Patch(R"(/patches/(\d+)/fx/(\d+))",
                 [context, respondFx, respondFxError](const httplib::Request& request,
                                                      httplib::Response& response) {
                     const int slot = readPatchSlot(context, request);
                     const int index = readFxIndex(request);

                     if (slot < 0) {
                         setError(response, 404, "patch slot is out of range");
                         return;
                     }

                     FxChainState current;
                     std::string error;

                     if (!context.state.getFxChain(slot, current, error)) {
                         respondFxError(response, error);
                         return;
                     }

                     if (index < 0 || index >= static_cast<int>(current.inserts.size())) {
                         setError(response, 404, "fx index is out of range");
                         return;
                     }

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

                     if (!context.state.applyFxCommand(slot, command, chain, error)) {
                         respondFxError(response, error);
                         return;
                     }

                     respondFx(response, chain);
                 });

    server.Delete(R"(/patches/(\d+)/fx/(\d+))",
                  [context, respondFx, respondFxError](const httplib::Request& request,
                                                       httplib::Response& response) {
                      const int slot = readPatchSlot(context, request);
                      const int index = readFxIndex(request);

                      if (slot < 0) {
                          setError(response, 404, "patch slot is out of range");
                          return;
                      }

                      FxChainState current;
                      std::string error;

                      if (!context.state.getFxChain(slot, current, error)) {
                          respondFxError(response, error);
                          return;
                      }

                      if (index < 0 || index >= static_cast<int>(current.inserts.size())) {
                          setError(response, 404, "fx index is out of range");
                          return;
                      }

                      FxCommand command;
                      command.kind = FxCommandKind::remove;
                      command.index = index;

                      FxChainState chain;

                      if (!context.state.applyFxCommand(slot, command, chain, error)) {
                          respondFxError(response, error);
                          return;
                      }

                      respondFx(response, chain);
                  });

    server.Post(R"(/patches/(\d+)/fx/reorder)", [context, respondFx, respondFxError](
                                                    const httplib::Request& request,
                                                    httplib::Response& response) {
        const int slot = readPatchSlot(context, request);

        if (slot < 0) {
            setError(response, 404, "patch slot is out of range");
            return;
        }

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

        if (!context.state.applyFxCommand(slot, command, chain, error)) {
            respondFxError(response, error);
            return;
        }

        respondFx(response, chain);
    });
}

}  // namespace Api::Routes
