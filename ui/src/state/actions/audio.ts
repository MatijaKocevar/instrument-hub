import type { ControlAudioPatch } from "../../api/client";
import { ctx } from "../runtime/action-context";
import { failureToast } from "../utils/errors";

export async function updateAudio(patch: ControlAudioPatch): Promise<boolean> {
  ctx().patch({ audioBusy: true });

  try {
    const audio = await ctx().api.updateAudio(patch);

    ctx().patch({
      audio,
      audioBusy: false,
      measurement: null,
    });

    return true;
  } catch (error) {
    ctx().patch({ audioBusy: false });
    ctx().notify(
      failureToast("Could not change audio settings", error, "audio-update"),
    );
    return false;
  }
}

export async function recommendAudioSetup(): Promise<boolean> {
  ctx().patch({ audioWizardBusy: true });

  try {
    const audioWizard = await ctx().api.recommendAudioSetup();

    if (audioWizard.valid) {
      ctx().patch({ audioWizard, audioWizardBusy: false });
      return true;
    }

    ctx().patch({ audioWizard: null, audioWizardBusy: false });
    ctx().notify({
      severity: "warning",
      title: "No stable audio setting found",
      detail:
        audioWizard.error.length > 0
          ? audioWizard.error
          : "Every tested rate and buffer produced xruns.",
      key: "audio-recommend",
    });

    return false;
  } catch (error) {
    ctx().patch({ audioWizard: null, audioWizardBusy: false });
    ctx().notify(
      failureToast("Could not test the audio setup", error, "audio-recommend"),
    );
    return false;
  }
}

export async function applyAudioSetup(): Promise<boolean> {
  ctx().patch({ audioWizardBusy: true });

  try {
    const audio = await ctx().api.applyAudioSetup();

    ctx().patch({
      audio,
      audioWizard: null,
      audioWizardBusy: false,
      measurement: null,
    });

    ctx().notify({
      severity: "success",
      title: "Audio setup applied",
      detail: `${audio.deviceName} · ${String(audio.sampleRate)} Hz / ${String(audio.bufferSize)} frames`,
      key: "audio-apply",
    });

    return true;
  } catch (error) {
    ctx().patch({ audioWizardBusy: false });
    ctx().notify(
      failureToast("Could not apply the audio setup", error, "audio-apply"),
    );
    return false;
  }
}

export function dismissAudioWizard(): void {
  ctx().patch({ audioWizard: null });
}

export async function measureLatency(
  source: "loopback" | "device",
): Promise<boolean> {
  try {
    const measurement = await ctx().api.measureLatency({ source });

    ctx().patch({ measurement });

    if (measurement.valid) {
      ctx().notify({
        severity: "success",
        title: "Latency measured",
        detail: `${measurement.roundTripMs.toFixed(2)} ms round trip`,
        key: "audio-measure",
      });
      return true;
    }

    ctx().notify({
      severity: "warning",
      title: "Latency measurement failed",
      detail:
        measurement.error.length > 0
          ? measurement.error
          : "No loopback signal was detected.",
      key: "audio-measure",
    });

    return false;
  } catch (error) {
    ctx().patch({ measurement: null });
    ctx().notify(
      failureToast("Could not measure latency", error, "audio-measure"),
    );
    return false;
  }
}
