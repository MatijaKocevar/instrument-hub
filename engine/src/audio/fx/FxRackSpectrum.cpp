#include "audio/FxRack.h"

#include "dsp/Eq.h"
#include "dsp/SpectrumAnalyzer.h"

#include <cstddef>

namespace AudioEngine {

bool FxRack::getEqSpectrum(int index, FxSpectrumReading& reading) const {
    if (index < 0 || index >= size()) return false;

    const auto& insert = inserts[static_cast<std::size_t>(index)];

    if (insert.type != FxInsertType::equalizer || insert.effect == nullptr) return false;

    const auto* eq = static_cast<const ihub::dsp::Eq*>(insert.effect->getWrappedProcessor());

    if (eq == nullptr) return false;

    reading.minFrequencyHz = ihub::dsp::SpectrumAnalyzer::minFrequencyHz;
    reading.maxFrequencyHz = ihub::dsp::SpectrumAnalyzer::maxFrequencyHz;
    eq->readSpectrum(reading.bins);
    return true;
}

}  // namespace AudioEngine
