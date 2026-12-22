import type { ControlPluginList } from "../../api/client";
import { ctx } from "../runtime/action-context";
import { failureToast, messageOf } from "../utils/errors";

export function loadPlugins(search?: string): Promise<boolean> {
  return run("Could not load plug-ins", () =>
    ctx().api.listPlugins(
      search === undefined || search.length === 0 ? {} : { search },
    ),
  );
}

export function rescanPlugins(): Promise<boolean> {
  return run("Could not rescan plug-ins", () => ctx().api.rescanPlugins());
}

async function run(
  title: string,
  request: () => Promise<ControlPluginList>,
): Promise<boolean> {
  ctx().patch({ pluginBusy: true, pluginError: null });

  try {
    const plugins = await request();

    ctx().patch({ plugins, pluginBusy: false, pluginError: null });

    return true;
  } catch (error) {
    ctx().patch({ pluginBusy: false, pluginError: messageOf(error) });
    ctx().notify(failureToast(title, error, "plugin-scan"));
    return false;
  }
}
