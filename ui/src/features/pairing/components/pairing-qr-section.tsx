import type { ReactElement } from "react";

import type { ControlPairingState } from "../../../api/client";
import { pairingPayload } from "../utils/model";
import { QrCodeImage } from "./qr-code-image";

interface PairingQrSectionProps {
  readonly pairing: ControlPairingState;
}

export function PairingQrSection({
  pairing,
}: PairingQrSectionProps): ReactElement {
  return (
    <div className="flex flex-col items-center gap-[var(--ih-space-1)] max-[640px]:items-start pairing__qr-column">
      <QrCodeImage value={pairingPayload(pairing)} size={228} />
      <p
        className="m-[0] text-[var(--pairing-muted)] [font-family:var(--ih-mono)] text-[12px] pairing__endpoint"
        data-testid="pairing-endpoint"
      >
        {pairing.address}:{pairing.port}
      </p>
    </div>
  );
}
