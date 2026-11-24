#include "Pairing.h"

#include <juce_core/juce_core.h>

#include <string>

#if JUCE_LINUX
#include <arpa/inet.h>
#include <ifaddrs.h>
#include <net/if.h>

#include <cstdio>
#endif

namespace Api {

#if JUCE_LINUX
namespace {

constexpr unsigned long routeFlagUp = 0x0001;
constexpr unsigned long routeFlagGateway = 0x0002;

std::string defaultRouteInterface() {
    std::FILE* routes = std::fopen("/proc/net/route", "r");

    if (routes == nullptr) return {};

    char line[256];
    std::string bestInterface;
    unsigned long bestMetric = 0;

    (void)std::fgets(line, sizeof(line), routes);

    while (std::fgets(line, sizeof(line), routes) != nullptr) {
        char interfaceName[IF_NAMESIZE] = {};
        unsigned long destination = 1;
        unsigned long gateway = 0;
        unsigned long flags = 0;
        unsigned long metric = 0;

        const int matched = std::sscanf(line, "%15s %lx %lx %lx %*u %*u %lu", interfaceName,
                                        &destination, &gateway, &flags, &metric);

        if (matched != 5) continue;
        if (destination != 0) continue;
        if ((flags & (routeFlagUp | routeFlagGateway)) != (routeFlagUp | routeFlagGateway))
            continue;
        if (!bestInterface.empty() && metric >= bestMetric) continue;

        bestInterface = interfaceName;
        bestMetric = metric;
    }

    std::fclose(routes);
    return bestInterface;
}

std::string addressForInterface(const std::string& interfaceName) {
    if (interfaceName.empty()) return {};

    struct ifaddrs* interfaces = nullptr;

    if (getifaddrs(&interfaces) != 0) return {};

    std::string result;

    for (auto* entry = interfaces; entry != nullptr; entry = entry->ifa_next) {
        if (entry->ifa_name == nullptr || entry->ifa_addr == nullptr) continue;
        if (entry->ifa_addr->sa_family != AF_INET) continue;
        if (interfaceName != entry->ifa_name) continue;

        char text[INET_ADDRSTRLEN] = {};
        auto* address = reinterpret_cast<sockaddr_in*>(entry->ifa_addr);

        if (inet_ntop(AF_INET, &address->sin_addr, text, sizeof(text)) != nullptr) {
            result = text;
            break;
        }
    }

    freeifaddrs(interfaces);
    return result;
}

}  // namespace
#endif

std::string PairingManager::discoverLanAddress() {
#if JUCE_LINUX
    const auto routed = addressForInterface(defaultRouteInterface());

    if (!routed.empty() && routed != "127.0.0.1") return routed;
#endif

    auto local = juce::IPAddress::getLocalAddress(false);

    if (local.toString().isNotEmpty() && local.toString() != "127.0.0.1")
        return local.toString().toStdString();

    for (const auto& address : juce::IPAddress::getAllAddresses(false)) {
        const auto text = address.toString();

        if (text.isNotEmpty() && text != "127.0.0.1") return text.toStdString();
    }

    return "127.0.0.1";
}

}  // namespace Api
