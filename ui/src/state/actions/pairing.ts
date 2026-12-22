import { ApiError } from "../../api/client";
import {
  clearPairingToken,
  isPairingCode,
  savePairingToken,
} from "../../features/pairing";
import { ctx } from "../runtime/action-context";
import { failureToast, messageOf } from "../utils/errors";

export async function toggleLan(enabled: boolean): Promise<boolean> {
  ctx().patch({ pairingBusy: true });

  try {
    let pairing = await ctx().api.setLanMode(enabled);
    let autoPairError: string | null = null;

    if (!enabled) {
      dropToken();
    } else if (ctx().api.token === null && isPairingCode(pairing.code)) {
      for (
        let attempt = 0;
        attempt < 8 && ctx().api.token === null;
        attempt += 1
      ) {
        try {
          const result = await ctx().api.pair(pairing.code);
          adoptToken(result.token);

          try {
            pairing = await ctx().api.getPairing();
          } catch {}

          autoPairError = null;
          break;
        } catch (error) {
          autoPairError = messageOf(error);

          const transient =
            !(error instanceof ApiError) ||
            error.status === 503 ||
            error.status === 0;

          if (!transient) break;

          await new Promise((resolve) => setTimeout(resolve, 120));
        }
      }
    }

    ctx().patch({
      pairing,
      pairingBusy: false,
      unauthorized: false,
    });

    if (enabled) await ctx().refresh();

    if (autoPairError !== null) {
      ctx().notify({
        severity: "warning",
        title: "Could not pair this browser automatically",
        detail: autoPairError,
        key: "pairing",
      });
    }

    return true;
  } catch (error) {
    ctx().patch({ pairingBusy: false });
    ctx().notify(failureToast("Could not change LAN mode", error, "pairing"));
    return false;
  }
}

export async function pair(code: string): Promise<boolean> {
  ctx().patch({ pairingBusy: true });

  try {
    const result = await ctx().api.pair(code);
    adoptToken(result.token);

    let pairing = ctx().getSnapshot().pairing;

    try {
      pairing = await ctx().api.getPairing();
    } catch {}

    ctx().patch({
      pairing,
      pairingBusy: false,
      unauthorized: false,
      error: null,
    });

    ctx().notify({
      severity: "success",
      title: "Tablet paired",
      key: "pairing",
    });

    await ctx().refresh();
    return true;
  } catch (error) {
    ctx().patch({ pairingBusy: false });
    ctx().notify(failureToast("Pairing failed", error, "pairing"));
    return false;
  }
}

export async function forgetPairing(): Promise<boolean> {
  ctx().patch({ pairingBusy: true });

  try {
    let pairing = await ctx().api.revokePairing();

    if (pairing.lanEnabled && isPairingCode(pairing.code)) {
      const result = await ctx().api.pair(pairing.code);
      adoptToken(result.token);
      pairing = await ctx().api.getPairing();
    } else {
      dropToken();
    }

    ctx().patch({ pairing, pairingBusy: false });
    ctx().notify({
      severity: "success",
      title: "Pairing forgotten",
      key: "pairing",
    });
    return true;
  } catch (error) {
    ctx().patch({ pairingBusy: false });
    ctx().notify(failureToast("Could not forget pairing", error, "pairing"));
    return false;
  }
}

function adoptToken(token: string): void {
  ctx().api.setToken(token);
  savePairingToken(token, ctx().storage);
}

function dropToken(): void {
  ctx().api.setToken(null);
  clearPairingToken(ctx().storage);
}
