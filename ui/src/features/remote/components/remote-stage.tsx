import { useEffect, useMemo, useState, type ReactElement } from "react";

import { metersUrlFor } from "../../grid";
import { useAppSelector } from "../../../state/app-store";
import * as actions from "../../../state/actions";
import { useRemoteLinkToasts } from "../../toasts";
import { RemoteView } from "./remote-view";
import { remoteFromState } from "../utils/model";
import {
  loadRemoteContrast,
  nextContrast,
  saveRemoteContrast,
  type ContrastStorage,
  type RemoteContrast,
} from "../utils/theme";
import { useRemoteLink } from "../hooks/use-remote-link";
import { useWakeLock } from "../hooks/use-wake-lock";

function contrastStorage(): ContrastStorage | null {
  return typeof localStorage === "undefined" ? null : localStorage;
}

export function RemoteStage({
  onOpenMidi,
  midiOn = false,
}: {
  readonly onOpenMidi?: () => void;
  readonly midiOn?: boolean;
}): ReactElement {
  const state = useAppSelector((snapshot) => snapshot.state);
  const phase = useAppSelector((snapshot) => snapshot.phase);
  const model = useMemo(() => remoteFromState(state), [state]);

  const metersUrl = useMemo(
    () => metersUrlFor(actions.baseUrl(), actions.token()),
    [actions.baseUrl(), actions.token()],
  );
  const link = useRemoteLink(metersUrl);
  const wakeLock = useWakeLock();

  useRemoteLinkToasts(phase, link);

  const [contrast, setContrast] = useState<RemoteContrast>(() =>
    loadRemoteContrast(contrastStorage()),
  );

  useEffect(() => {
    const onVisibilityChange = (): void => {
      if (document.visibilityState === "visible") void actions.refresh();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  const toggleContrast = (): void => {
    setContrast((current) => {
      const next = nextContrast(current);
      saveRemoteContrast(contrastStorage(), next);

      return next;
    });
  };

  return (
    <RemoteView
      model={model}
      connection={phase}
      loading={state === null}
      link={link}
      contrast={contrast}
      wakeLock={wakeLock}
      onToggleContrast={toggleContrast}
      onSelect={(slot) => {
        void actions.armSlot(slot);
      }}
      onOpenMidi={onOpenMidi}
      midiOn={midiOn}
    />
  );
}
