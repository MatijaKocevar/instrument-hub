#include "audio/device/JackLibrary.h"

#include <juce_core/juce_core.h>

#if JUCE_LINUX
#include <dlfcn.h>
#include <glob.h>
#include <unistd.h>
#include <cstdio>
#endif

namespace AudioEngine::detail {
void preferPipeWireJack() {
#if JUCE_LINUX
    static const bool loaded = [] {
        char socketPath[128] = {};
        std::snprintf(socketPath, sizeof(socketPath), "/run/user/%u/pipewire-0",
                      static_cast<unsigned>(getuid()));

        if (access(socketPath, F_OK) != 0) return false;

        const char* const patterns[] = {
            "/usr/lib/*/pipewire-0.3/jack/libjack.so.0",
            "/usr/lib64/pipewire-0.3/jack/libjack.so.0",
            "/usr/lib/pipewire-0.3/jack/libjack.so.0",
            "/usr/lib/*/pipewire-0.3/jack/libjack.so",
            "/usr/lib64/pipewire-0.3/jack/libjack.so",
        };

        for (const auto* pattern : patterns) {
            glob_t matches{};

            if (glob(pattern, GLOB_NOSORT, nullptr, &matches) != 0) {
                globfree(&matches);
                continue;
            }

            bool opened = false;

            for (size_t index = 0; index < matches.gl_pathc; ++index)
                opened =
                    dlopen(matches.gl_pathv[index], RTLD_NOW | RTLD_GLOBAL) != nullptr || opened;

            globfree(&matches);

            if (opened) return true;
        }

        return false;
    }();

    juce::ignoreUnused(loaded);
#endif
}
}  // namespace AudioEngine::detail
