import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from "react";

import { useAppSelector } from "../../state/app-store";
import * as actions from "../../state/actions";
import { MidiBridgeStage } from "../midi-bridge";
import { useMidiBridgeController } from "../midi-bridge/hooks/use-midi-bridge-controller";
import { codeFromSearch, PairingGate } from "../pairing";
import { useConnectionToasts } from "../toasts";
import { RemoteStage } from "./components/remote-stage";

type RemoteView = "stage" | "midi";

function viewFromSearch(search: string): RemoteView {
  const query = search.startsWith("?") ? search.slice(1) : search;

  for (const part of query.split("&")) {
    const separator = part.indexOf("=");

    if (separator < 0) continue;

    if (decodeURIComponent(part.slice(0, separator)) !== "view") continue;

    return decodeURIComponent(part.slice(separator + 1)) === "midi"
      ? "midi"
      : "stage";
  }

  return "stage";
}

export function RemoteRoute(): ReactElement {
  const phase = useAppSelector((state) => state.phase);
  const error = useAppSelector((state) => state.error);
  const unauthorized = useAppSelector((state) => state.unauthorized);
  const pairing = useAppSelector((state) => state.pairing);
  const pairingBusy = useAppSelector((state) => state.pairingBusy);
  const midiBridge = useMidiBridgeController({
    baseUrl: actions.baseUrl(),
    token: actions.token(),
  });

  useConnectionToasts(phase, error);
  const initialCode = useMemo(
    () =>
      typeof window === "undefined"
        ? null
        : codeFromSearch(window.location.search),
    [],
  );
  const attempted = useRef<string | null>(null);
  const [view, setView] = useState<RemoteView>(() =>
    typeof window === "undefined"
      ? "stage"
      : viewFromSearch(window.location.search),
  );

  useEffect(() => {
    if (
      initialCode === null ||
      actions.token() !== null ||
      attempted.current === initialCode
    )
      return;

    attempted.current = initialCode;
    void actions.pair(initialCode);
  }, [initialCode]);

  useEffect(() => {
    if (unauthorized || typeof window === "undefined") return;

    const url = new URL(window.location.href);

    if (!url.searchParams.has("code")) return;

    url.searchParams.delete("code");
    window.history.replaceState({}, "", url);
  }, [unauthorized]);

  const show = useCallback((next: RemoteView): void => {
    setView(next);

    if (typeof window === "undefined") return;

    const url = new URL(window.location.href);

    if (next === "midi") url.searchParams.set("view", "midi");
    else url.searchParams.delete("view");

    window.history.replaceState({}, "", url);
  }, []);

  if (unauthorized) {
    return (
      <PairingGate
        pairing={pairing}
        busy={pairingBusy}
        initialCode={initialCode}
        onPair={(code) => {
          void actions.pair(code);
        }}
      />
    );
  }

  if (view === "midi")
    return (
      <MidiBridgeStage
        controller={midiBridge}
        onBack={() => {
          show("stage");
        }}
      />
    );

  return (
    <RemoteStage
      midiOn={midiBridge.bridgeOn}
      onOpenMidi={() => {
        show("midi");
      }}
    />
  );
}
