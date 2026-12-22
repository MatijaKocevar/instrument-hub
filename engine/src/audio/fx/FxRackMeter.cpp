#include "audio/FxRack.h"

#include "dsp/DeEsser.h"
#include "dsp/Gate.h"
#include "dsp/Limiter.h"

#include <cstddef>

namespace AudioEngine {

bool FxRack::getMeterReading(int index, FxMeterReading& reading) const {
    if (index < 0 || index >= size()) return false;

    const auto& insert = inserts[static_cast<std::size_t>(index)];

    if (insert.type != FxInsertType::limiter && insert.type != FxInsertType::gate &&
        insert.type != FxInsertType::deesser)
        return false;

    if (insert.effect == nullptr) return false;

    if (insert.type == FxInsertType::deesser) {
        const auto* deEsser =
            static_cast<const ihub::dsp::DeEsser*>(insert.effect->getWrappedProcessor());

        if (deEsser == nullptr) return false;

        reading.gainReductionDb = deEsser->getGainReductionDb();
        reading.open = true;
        return true;
    }

    if (insert.type == FxInsertType::limiter) {
        const auto* limiter =
            static_cast<const ihub::dsp::Limiter*>(insert.effect->getWrappedProcessor());

        if (limiter == nullptr) return false;

        reading.gainReductionDb = limiter->getGainReductionDb();
        reading.open = true;
        return true;
    }

    const auto* gate = static_cast<const ihub::dsp::Gate*>(insert.effect->getWrappedProcessor());

    if (gate == nullptr) return false;

    reading.gainReductionDb = gate->getAttenuationDb();
    reading.open = gate->isOpen();
    return true;
}

}  // namespace AudioEngine
