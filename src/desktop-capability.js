export const desktopFilesCapability = '__DSH_WORKSPACE_EXPLORER_LOCAL_FILES__';

const loopbackHosts = /^(?:127\.0\.0\.1|localhost|\[::1\]|::1)$/iu;

export function isDesktopFilesPage({ protocol, hostname }) {
  // Older official shells can forward the directory API without carrying index injections.
  if (protocol === 'dsh-app:' && hostname === 'app') return true;
  return (protocol === 'http:' || protocol === 'https:') && loopbackHosts.test(hostname)
    && globalThis[desktopFilesCapability] === true;
}
