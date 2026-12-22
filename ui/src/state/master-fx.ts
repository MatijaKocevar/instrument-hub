import type {
  ControlFxChain,
  ControlFxInsertRequest,
  ControlFxInsertUpdate,
  ControlState,
} from "../api/client";
import {
  chainWithInsertUpdate,
  chainWithMove,
  chainWithoutInsert,
  moveOrder,
} from "../features/instrument";
import type { ActionContext } from "./action-context";
import { failureToast, messageOf } from "./errors";

function summaryFromChain(chain: ControlFxChain): ControlState["master"]["fx"] {
  return chain.inserts.slice(0, 2).map((insert, index) => ({
    index,
    id: insert.id,
    name: insert.name.length > 0 ? insert.name : insert.id,
    bypassed: insert.bypassed,
  }));
}

function withChain(state: ControlState, chain: ControlFxChain): ControlState {
  return {
    ...state,
    master: { ...state.master, fx: summaryFromChain(chain) },
  };
}

export class MasterFxActions {
  private sequence = 0;
  private loadSequence = 0;
  private editGeneration = 0;

  constructor(private readonly context: ActionContext) {}

  loadMasterFxChain = async (
    options: { force?: boolean } = {},
  ): Promise<boolean> => {
    if (options.force !== true && this.snapshot.masterFxChain !== null)
      return true;

    const load = this.loadSequence + 1;
    const generation = this.editGeneration;
    this.loadSequence = load;

    this.patch({ masterFxBusy: true, masterFxError: null });

    try {
      const chain = await this.context.api.getMasterFxChain();

      if (load !== this.loadSequence || generation !== this.editGeneration)
        return false;

      const state = this.snapshot.state;

      this.patch({
        masterFxChain: chain,
        masterFxBusy: false,
        masterFxError: null,
        ...(state !== null ? { state: withChain(state, chain) } : {}),
      });
      return true;
    } catch (error) {
      if (load !== this.loadSequence || generation !== this.editGeneration)
        return false;

      this.patch({
        masterFxBusy: false,
        masterFxError: messageOf(error),
      });
      this.notify(
        failureToast("Could not load master inserts", error, "master:fx-chain"),
      );
      return false;
    }
  };

  addMasterFxInsert = async (
    insert: ControlFxInsertRequest,
  ): Promise<boolean> =>
    this.runFx(
      "Could not add master insert",
      () => this.context.api.addMasterFxInsert(insert),
      null,
    );

  updateMasterFxInsert = async (
    index: number,
    update: ControlFxInsertUpdate,
  ): Promise<boolean> =>
    this.runFx(
      "Could not update master insert",
      () => this.context.api.updateMasterFxInsert(index, update),
      this.optimisticChain((chain) =>
        chainWithInsertUpdate(chain, index, update),
      ),
    );

  removeMasterFxInsert = async (index: number): Promise<boolean> =>
    this.runFx(
      "Could not remove master insert",
      () => this.context.api.removeMasterFxInsert(index),
      this.optimisticChain((chain) => chainWithoutInsert(chain, index)),
    );

  moveMasterFxInsert = async (from: number, to: number): Promise<boolean> => {
    const chain = this.snapshot.masterFxChain;

    if (chain === null) return false;

    const order = moveOrder(chain.inserts.length, from, to);

    return this.runFx(
      "Could not reorder master inserts",
      () => this.context.api.reorderMasterFxChain(order),
      chainWithMove(chain, from, to),
    );
  };

  replaceMasterFxChain = async (
    inserts: readonly ControlFxInsertRequest[],
  ): Promise<boolean> =>
    this.runFx(
      "Could not replace master inserts",
      () => this.context.api.replaceMasterFxChain(inserts),
      null,
    );

  clearMasterFxChain = async (): Promise<boolean> =>
    this.runFx(
      "Could not clear master inserts",
      () => this.context.api.clearMasterFxChain(),
      null,
    );

  private optimisticChain(
    change: (chain: ControlFxChain) => ControlFxChain,
  ): ControlFxChain | null {
    const chain = this.snapshot.masterFxChain;

    return chain === null ? null : change(chain);
  }

  private async runFx(
    title: string,
    request: () => Promise<ControlFxChain>,
    optimistic: ControlFxChain | null,
  ): Promise<boolean> {
    const previous = this.snapshot.masterFxChain;
    const sequence = this.sequence + 1;
    this.sequence = sequence;
    this.editGeneration += 1;
    const state = this.snapshot.state;

    this.patch({
      masterFxBusy: true,
      masterFxError: null,
      ...(optimistic !== null
        ? {
            masterFxChain: optimistic,
            ...(state !== null ? { state: withChain(state, optimistic) } : {}),
          }
        : {}),
    });

    try {
      const chain = await request();

      if (sequence === this.sequence) {
        const current = this.snapshot.state;

        this.patch({
          masterFxChain: chain,
          masterFxBusy: false,
          masterFxError: null,
          ...(current !== null ? { state: withChain(current, chain) } : {}),
        });
      }

      return true;
    } catch (error) {
      if (sequence === this.sequence) {
        const current = this.snapshot.state;

        this.patch({
          masterFxBusy: false,
          masterFxError: messageOf(error),
          ...(previous !== null ? { masterFxChain: previous } : {}),
          ...(previous !== null && current !== null
            ? { state: withChain(current, previous) }
            : {}),
        });
      }

      this.notify(failureToast(title, error, "master:fx-chain"));
      return false;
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
