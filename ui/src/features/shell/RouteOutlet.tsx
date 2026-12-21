import type { ReactElement } from "react";

import type { RouterState } from "../../state/router";
import { ArrangementRoute } from "./ArrangementRoute";
import { AudioRoute } from "./AudioRoute";
import { GridRoute } from "./GridRoute";
import { PluginsRoute } from "./PluginsRoute";
import { SettingsRoute } from "./SettingsRoute";
import type { ShellData } from "./useShellData";

export function RouteOutlet({
  router,
  shell,
}: {
  readonly router: RouterState;
  readonly shell: ShellData;
}): ReactElement {
  if (router.route === "grid")
    return <GridRoute router={router} shell={shell} />;

  if (router.route === "arrangement") return <ArrangementRoute shell={shell} />;

  if (router.route === "plugins") return <PluginsRoute shell={shell} />;

  if (router.route === "settings") return <SettingsRoute shell={shell} />;

  return <AudioRoute shell={shell} />;
}
