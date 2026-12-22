import type {
  ControlFxChain,
  ControlFxInsertRequest,
  ControlFxInsertUpdate,
  ControlFxMeterState,
  ControlFxTunerState,
} from "../../api/client";
import {
  chainWithInsertUpdate,
  chainWithMove,
  chainWithoutInsert,
  moveOrder,
} from "../../features/instrument";
import { ctx } from "../runtime/action-context";
import { failureToast, messageOf } from "../utils/errors";

let _fxSequence = 0;

export async function loadFxChain(
  slot: number,
  options: { force?: boolean } = {},
): Promise<boolean> {
  if (!Number.isInteger(slot) || slot < 0) return false;

  if (
    options.force !== true &&
    ctx().getSnapshot().fxSlot === slot &&
    ctx().getSnapshot().fxChain !== null
  )
    return true;

  ctx().patch({ fxBusy: true, fxError: null });

  try {
    const chain = await ctx().api.getFxChain(slot);

    ctx().patch({
      fxChain: chain,
      fxSlot: slot,
      fxBusy: false,
      fxError: null,
    });
    return true;
  } catch (error) {
    ctx().patch({
      fxBusy: false,
      fxError: messageOf(error),
      ...(ctx().getSnapshot().fxSlot === slot
        ? {}
        : { fxChain: null, fxSlot: slot }),
    });
    ctx().notify(
      failureToast(
        "Could not load insert chain",
        error,
        `fx-chain:${String(slot)}`,
      ),
    );
    return false;
  }
}

export function getTuner(
  slot: number,
  index: number,
  options?: { signal?: AbortSignal },
): Promise<ControlFxTunerState> {
  return ctx().api.getFxTuner(slot, index, options);
}

export function getFxMeter(
  slot: number,
  index: number,
  options?: { signal?: AbortSignal },
): Promise<ControlFxMeterState> {
  return ctx().api.getFxMeter(slot, index, options);
}

export async function addFxInsert(
  slot: number,
  insert: ControlFxInsertRequest,
): Promise<boolean> {
  return runFx(
    slot,
    "Could not add insert",
    () => ctx().api.addFxInsert(slot, insert),
    null,
  );
}

export async function updateFxInsert(
  slot: number,
  index: number,
  update: ControlFxInsertUpdate,
): Promise<boolean> {
  return runFx(
    slot,
    "Could not update insert",
    () => ctx().api.updateFxInsert(slot, index, update),
    optimisticChain(slot, (chain) =>
      chainWithInsertUpdate(chain, index, update),
    ),
  );
}

export async function removeFxInsert(
  slot: number,
  index: number,
): Promise<boolean> {
  return runFx(
    slot,
    "Could not remove insert",
    () => ctx().api.removeFxInsert(slot, index),
    optimisticChain(slot, (chain) => chainWithoutInsert(chain, index)),
  );
}

export async function moveFxInsert(
  slot: number,
  from: number,
  to: number,
): Promise<boolean> {
  const chain =
    ctx().getSnapshot().fxSlot === slot ? ctx().getSnapshot().fxChain : null;

  if (chain === null) return false;

  const order = moveOrder(chain.inserts.length, from, to);

  return runFx(
    slot,
    "Could not reorder inserts",
    () => ctx().api.reorderFxChain(slot, order),
    chainWithMove(chain, from, to),
  );
}

export async function replaceFxChain(
  slot: number,
  inserts: readonly ControlFxInsertRequest[],
): Promise<boolean> {
  return runFx(
    slot,
    "Could not replace insert chain",
    () => ctx().api.replaceFxChain(slot, inserts),
    null,
  );
}

function optimisticChain(
  slot: number,
  change: (chain: ControlFxChain) => ControlFxChain,
): ControlFxChain | null {
  const chain =
    ctx().getSnapshot().fxSlot === slot ? ctx().getSnapshot().fxChain : null;

  return chain === null ? null : change(chain);
}

async function runFx(
  slot: number,
  title: string,
  request: () => Promise<ControlFxChain>,
  optimistic: ControlFxChain | null,
): Promise<boolean> {
  const previous =
    ctx().getSnapshot().fxSlot === slot ? ctx().getSnapshot().fxChain : null;
  const sequence = _fxSequence + 1;
  _fxSequence = sequence;

  ctx().patch({
    fxBusy: true,
    fxError: null,
    ...(optimistic !== null ? { fxChain: optimistic, fxSlot: slot } : {}),
  });

  try {
    const chain = await request();

    if (sequence === _fxSequence)
      ctx().patch({
        fxChain: chain,
        fxSlot: slot,
        fxBusy: false,
        fxError: null,
      });

    return true;
  } catch (error) {
    if (sequence === _fxSequence) {
      ctx().patch({
        fxBusy: false,
        fxError: messageOf(error),
        ...(previous !== null ? { fxChain: previous, fxSlot: slot } : {}),
      });
    }

    ctx().notify(failureToast(title, error, `fx-chain:${String(slot)}`));
    return false;
  }
}
