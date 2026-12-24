// Loads browser source (including .jsx) in Node through Vite's SSR module
// loader, so tests can render real React components to static HTML.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

let server;

/** Imports a module from the project, e.g. '/src/components/volunteers/MeetingTile.jsx'. */
export async function loadModule(path) {
  server ??= createServer({
    appType: 'custom',
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false },
  });
  return (await server).ssrLoadModule(path);
}

export async function closeModules() {
  await (await server)?.close();
  server = undefined;
}

/**
 * Renders planner components with a planner context. `model` comes from
 * createPlannerModel(); actions default to no-ops.
 */
export async function renderPlanner(element, { model, actions = {}, busy = false } = {}) {
  const { PlannerContext } = await loadModule('/src/context/plannerContext.js');
  const noop = () => {};
  const value = {
    model,
    busy,
    dialog: null,
    dialogError: null,
    emailEnabled: false,
    actions: new Proxy(actions, { get: (target, key) => (key in target ? target[key] : key === 'isBusy' ? () => busy : noop) }),
  };
  return renderToStaticMarkup(createElement(PlannerContext.Provider, { value }, element));
}

export { createElement as h };
