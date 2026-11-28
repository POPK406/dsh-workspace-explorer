import { desktopFilesCapability } from '../src/desktop-capability.js';
import { isDesktopHost, registerDesktopFiles } from '../src/host/files.js';

export function apply(ctx) {
  if (!isDesktopHost()) {
    ctx.logger?.debug?.('workspace-explorer: not a desktop host, local disk routes are not registered');
    return;
  }
  ctx.inject(['connection'], (scope) => {
    registerDesktopFiles(scope);
    scope.effect(() => scope.on('webserver/index-inject', (table) => {
      table.push({ kind: 'global', name: desktopFilesCapability, value: true });
    }));
  });
}
