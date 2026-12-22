import { useEffect, useRef, useState } from "react";

export function useSyncedDraft(
  external: string,
  syncKey: string,
): readonly [string, (value: string) => void] {
  const [draft, setDraft] = useState(external);
  const keyRef = useRef(syncKey);
  const externalRef = useRef(external);

  useEffect(() => {
    if (keyRef.current !== syncKey) {
      keyRef.current = syncKey;
      externalRef.current = external;
      setDraft(external);
      return;
    }

    if (externalRef.current !== external) {
      externalRef.current = external;
      setDraft(external);
    }
  }, [external, syncKey]);

  return [draft, setDraft];
}
