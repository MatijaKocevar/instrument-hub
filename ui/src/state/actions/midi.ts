import type { ControlMidiInputUpdate } from "../../api/client";
import { ctx } from "../runtime/action-context";
import { failureToast, messageOf } from "../utils/errors";

export async function loadMidi(): Promise<boolean> {
  ctx().patch({ midiBusy: true, midiError: null });

  try {
    const midi = await ctx().api.getMidi();

    ctx().patch({ midi, midiBusy: false, midiError: null });
    return true;
  } catch (error) {
    ctx().patch({ midiBusy: false, midiError: messageOf(error) });
    return false;
  }
}

export async function refreshMidi(): Promise<boolean> {
  try {
    const midi = await ctx().api.getMidi();

    ctx().patch({ midi, midiError: null });
    return true;
  } catch (error) {
    ctx().patch({ midiError: messageOf(error) });
    return false;
  }
}

export async function updateMidiInput(
  patch: ControlMidiInputUpdate,
): Promise<boolean> {
  ctx().patch({ midiBusy: true, midiError: null });

  try {
    const midi = await ctx().api.updateMidiInput(patch);

    ctx().patch({ midi, midiBusy: false, midiError: null });
    return true;
  } catch (error) {
    ctx().patch({ midiBusy: false, midiError: messageOf(error) });
    ctx().notify(
      failureToast("Could not update MIDI input", error, "midi-input"),
    );
    return false;
  }
}

export async function toggleMidiInput(
  id: string,
  enabled: boolean,
): Promise<boolean> {
  return updateMidiInput({ id, enabled });
}

export async function measureMidiLatency(id: string): Promise<boolean> {
  ctx().patch({ midiBusy: true, midiError: null });

  try {
    const midi = await ctx().api.startMidiLatency(id);

    ctx().patch({ midi, midiBusy: false, midiError: null });
    return true;
  } catch (error) {
    ctx().patch({ midiBusy: false, midiError: messageOf(error) });
    ctx().notify(
      failureToast(
        "Could not start the latency measurement",
        error,
        "midi-latency",
      ),
    );
    return false;
  }
}
