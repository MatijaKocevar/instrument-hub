#include "audio/FxRack.h"

#include "dsp/Limiter.h"

#include <cstddef>

namespace AudioEngine {

bool FxRack::getMeterReading(int index, FxMeterReading& reading) const {
    if (index < 0 || index >= size()) return false;

    const auto& insert = inserts[static_cast<std::size_t>(index)];

    if (insert.type != FxInsertType::limiter || insert.effect == nullptr) return false;

    const auto* limiter =
        static_cast<const ihub::dsp::Limiter*>(insert.effect->getWrappedProcessor());

    if (limiter == nullptr) return false;

    reading.gainReductionDb = limiter->getGainReductionDb();
    return true;
}

}  // namespace AudioEngine
