import type {
  ControlFxChain,
  ControlFxInsertRequest,
  ControlFxInsertUpdate,
  ControlState,
} from "../../api/client";
import {
  chainWithInsertUpdate,
  chainWithMove,
  chainWithoutInsert,
  moveOrder,
} from "../../features/instrument";
import { ctx } from "../runtime/action-context";
import { failureToast, messageOf } from "../utils/errors";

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

let _sequence = 0;

let _loadSequence = 0;

let _editGeneration = 0;

export async function loadMasterFxChain(
  options: { force?: boolean } = {},
): Promise<boolean> {
  if (options.force !== true && ctx().getSnapshot().masterFxChain !== null)
    return true;

  const load = _loadSequence + 1;
  const generation = _editGeneration;
  _loadSequence = load;

  ctx().patch({ masterFxBusy: true, masterFxError: null });

  try {
    const chain = await ctx().api.getMasterFxChain();

    if (load !== _loadSequence || generation !== _editGeneration) return false;

    const state = ctx().getSnapshot().state;

    ctx().patch({
      masterFxChain: chain,
      masterFxBusy: false,
      masterFxError: null,
      ...(state !== null ? { state: withChain(state, chain) } : {}),
    });
    return true;
  } catch (error) {
    if (load !== _loadSequence || generation !== _editGeneration) return false;

    ctx().patch({
      masterFxBusy: false,
      masterFxError: messageOf(error),
    });
    ctx().notify(
      failureToast("Could not load master inserts", error, "master:fx-chain"),
    );
    return false;
  }
}

export async function addMasterFxInsert(
  insert: ControlFxInsertRequest,
): Promise<boolean> {
  return runFx(
    "Could not add master insert",
    () => ctx().api.addMasterFxInsert(insert),
    null,
  );
}

export async function updateMasterFxInsert(
  index: number,
  update: ControlFxInsertUpdate,
): Promise<boolean> {
  return runFx(
    "Could not update master insert",
    () => ctx().api.updateMasterFxInsert(index, update),
    optimisticChain((chain) => chainWithInsertUpdate(chain, index, update)),
  );
}

export async function removeMasterFxInsert(index: number): Promise<boolean> {
  return runFx(
    "Could not remove master insert",
    () => ctx().api.removeMasterFxInsert(index),
    optimisticChain((chain) => chainWithoutInsert(chain, index)),
  );
}

export async function moveMasterFxInsert(
  from: number,
  to: number,
): Promise<boolean> {
  const chain = ctx().getSnapshot().masterFxChain;

  if (chain === null) return false;

  const order = moveOrder(chain.inserts.length, from, to);

  return runFx(
    "Could not reorder master inserts",
    () => ctx().api.reorderMasterFxChain(order),
    chainWithMove(chain, from, to),
  );
}

export async function replaceMasterFxChain(
  inserts: readonly ControlFxInsertRequest[],
): Promise<boolean> {
  return runFx(
    "Could not replace master inserts",
    () => ctx().api.replaceMasterFxChain(inserts),
    null,
  );
}

export async function clearMasterFxChain(): Promise<boolean> {
  return runFx(
    "Could not clear master inserts",
    () => ctx().api.clearMasterFxChain(),
    null,
  );
}

function optimisticChain(
  change: (chain: ControlFxChain) => ControlFxChain,
): ControlFxChain | null {
  const chain = ctx().getSnapshot().masterFxChain;

  return chain === null ? null : change(chain);
}

async function runFx(
  title: string,
  request: () => Promise<ControlFxChain>,
  optimistic: ControlFxChain | null,
): Promise<boolean> {
  const previous = ctx().getSnapshot().masterFxChain;
  const sequence = _sequence + 1;
  _sequence = sequence;
  _editGeneration += 1;
  const state = ctx().getSnapshot().state;

  ctx().patch({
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

    if (sequence === _sequence) {
      const current = ctx().getSnapshot().state;

      ctx().patch({
        masterFxChain: chain,
        masterFxBusy: false,
        masterFxError: null,
        ...(current !== null ? { state: withChain(current, chain) } : {}),
      });
    }

    return true;
  } catch (error) {
    if (sequence === _sequence) {
      const current = ctx().getSnapshot().state;

      ctx().patch({
        masterFxBusy: false,
        masterFxError: messageOf(error),
        ...(previous !== null ? { masterFxChain: previous } : {}),
        ...(previous !== null && current !== null
          ? { state: withChain(current, previous) }
          : {}),
      });
    }

    ctx().notify(failureToast(title, error, "master:fx-chain"));
    return false;
  }
}

export function setMasterFxBypass(
  index: number,
  bypassed: boolean,
): Promise<boolean> {
  return updateMasterFxInsert(index, { bypassed });
}
