import type { ControlSettings, ControlState } from "../api/client";
import { clampTrackVolumeGain } from "../features/grid";
import { clampPan } from "../features/instrument";
import type { ActionContext } from "./actionContext";
import { failureToast } from "./errors";

type MasterSettingKey = "masterGain" | "masterBalance";

function withMasterSetting(
  state: ControlState,
  key: MasterSettingKey,
  value: number,
): ControlState {
  return {
    ...state,
    settings: { ...state.settings, [key]: value },
  };
}

export class MasterVolumeActions {
  private sequence = 0;
  private inFlight = 0;

  constructor(private readonly context: ActionContext) {}

  setMasterGain = (gain: number): Promise<boolean> => {
    if (!Number.isFinite(gain)) return Promise.resolve(false);

    const clamped = clampTrackVolumeGain(gain);

    return this.applySetting(
      "Could not set master volume",
      "masterGain",
      clamped,
      () => this.context.api.setMasterGain(clamped),
    );
  };

  setMasterBalance = (balance: number): Promise<boolean> => {
    if (!Number.isFinite(balance)) return Promise.resolve(false);

    const clamped = clampPan(balance);

    return this.applySetting(
      "Could not set master balance",
      "masterBalance",
      clamped,
      () => this.context.api.setMasterBalance(clamped),
    );
  };

  preservePending = (state: ControlState): ControlState => {
    const current = this.snapshot.state;

    if (this.inFlight === 0 || current === null) return state;

    return {
      ...state,
      settings: {
        ...state.settings,
        masterGain: current.settings.masterGain,
        masterBalance: current.settings.masterBalance,
      },
    };
  };

  private async applySetting(
    title: string,
    key: MasterSettingKey,
    value: number,
    request: () => Promise<ControlSettings>,
  ): Promise<boolean> {
    const previous = this.snapshot.state;

    if (previous === null) return false;

    const sequence = this.sequence + 1;
    this.sequence = sequence;
    this.inFlight += 1;

    this.patch({ state: withMasterSetting(previous, key, value) });

    try {
      const settings = await request();

      if (sequence === this.sequence) {
        const current = this.snapshot.state;

        if (current !== null)
          this.patch({
            state: { ...current, settings },
            updatedAt: this.context.now(),
          });
      }

      return true;
    } catch (error) {
      if (sequence === this.sequence) this.patch({ state: previous });

      this.notify(failureToast(title, error, `master:${key}`));
      return false;
    } finally {
      this.inFlight -= 1;
    }
  }

  private notify(input: Parameters<ActionContext["notify"]>[0]): void {
    this.context.notify(input);
  }

  private get snapshot() {
    return this.context.getSnapshot();
  }

  private patch(change: Parameters<ActionContext["patch"]>[0]): void {
    this.context.patch(change);
  }
}
