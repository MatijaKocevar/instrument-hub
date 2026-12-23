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
    <div className="flex flex-col items-center gap-[4px] max-[640px]:items-start pairing__qr-column">
      <QrCodeImage
        value={pairingPayload(pairing)}
        size={180}
        className="!w-[min(180px,_52vw)]"
      />
      <p
        className="m-0 font-mono text-[10px] text-[var(--ab-muted)] pairing__endpoint"
        data-testid="pairing-endpoint"
      >
        {pairing.address}:{pairing.port}
      </p>
    </div>
  );
}
