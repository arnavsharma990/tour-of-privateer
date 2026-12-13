import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { buildTour } from "./buildTour.ts";

const VIRTUAL_ID = "virtual:tour";
const RESOLVED_ID = "\u0000" + VIRTUAL_ID;

/**
 * Compiles the Markdown under content/ into the `virtual:tour` module at build time.
 *
 * Keeping Markdown out of the client bundle means the app ships only the
 * renderable JSON, and a content change is a normal Vite HMR update.
 */
export function tourContentPlugin(options: { contentDir?: string } = {}): Plugin {
  const contentDir = options.contentDir ?? fileURLToPath(new URL("../../../content", import.meta.url));

  return {
    name: "tour-content",
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
      return undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined;
      const tour = buildTour(contentDir);
      return `export default ${JSON.stringify(tour)};`;
    },
    configureServer(server) {
      server.watcher.add(contentDir);
    },
    handleHotUpdate(context) {
      if (!context.file.startsWith(contentDir + path.sep)) return;
      const module = context.server.moduleGraph.getModuleById(RESOLVED_ID);
      if (module) context.server.moduleGraph.invalidateModule(module);
      return module ? [module] : [];
    },
  };
}
