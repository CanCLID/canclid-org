// A desktop chapter is pinned, so its native anchor position is unrelated to its
// position on the river. Keep ordinary anchors (including modified clicks) for
// links opened elsewhere, and translate the fragment once the story is laid out.
interface Destination {
  top: number;
  heading: string;
}

const transferKey = 'canclid:expanded-sheet';

/** Transfer the sheet choice to the other edition once, never to a shared link. */
export function takeSheetChoice() {
  try {
    const destination = sessionStorage.getItem(transferKey);
    sessionStorage.removeItem(transferKey);
    return destination === location.href;
  } catch {
    return false; // The fragment still works when storage is disabled.
  }
}

export function bindChapterLinks(
  destination: (id: string) => Destination | undefined,
  expanded: () => boolean,
  leaveMap: () => void,
  still: boolean,
) {
  const language = document.querySelector<HTMLAnchorElement>('.lang-switch')!;
  const otherPath = language.pathname;
  // Pinned anchors use the story's coordinates. A second browser restoration
  // could land after the first frame and undo a new scroll or language change.
  history.scrollRestoration = 'manual';
  let current = '';
  let restoring = 0;
  let pending: Destination | undefined;
  let timeout = 0;

  function write(id: string, push: boolean) {
    if (current === id) return;
    current = id;
    const fragment = id === 'top' ? '' : '#' + id;
    language.href = otherPath + fragment;
    if (location.hash === fragment) return;
    const url = location.pathname + location.search + fragment;
    if (push) history.pushState(null, '', url);
    else history.replaceState(history.state, '', url);
  }

  function cancel() {
    pending = undefined;
    clearTimeout(timeout);
  }

  function jump(hash: string, explicit: boolean) {
    const id = !hash || hash === '#main-heading' ? 'top' : hash.slice(1);
    const target = destination(id);
    if (!target) return;
    leaveMap();
    cancel();
    if (explicit) {
      write(id, true);
      pending = target;
      // An interrupted animation must never steal focus later. Older browsers
      // don't fire scrollend, so don't depend on it to resume URL updates.
      timeout = window.setTimeout(cancel, 2000);
    } else {
      current = '';
      write(id, false);
    }
    window.scrollTo({ top: target.top, behavior: explicit && !still ? 'smooth' : 'instant' });
  }

  const plainClick = (event: MouseEvent) =>
    !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;

  language.addEventListener('click', event => {
    if (!plainClick(event) || !expanded()) return;
    try {
      sessionStorage.setItem(transferKey, language.href);
    } catch { /* Storage is optional. */ }
  });

  for (const link of document.querySelectorAll<HTMLAnchorElement>('.hd a[href^="#"], .skip-link, a.hint')) {
    link.addEventListener('click', event => {
      if (!plainClick(event) || document.documentElement.classList.contains('nogl')) return;
      event.preventDefault();
      jump(link.hash, true);
    });
  }
  for (const event of ['wheel', 'pointerdown', 'keydown']) {
    window.addEventListener(event, cancel, { passive: true });
  }

  // A history traversal can dispatch both events. Wait out the browser's own
  // scroll restoration, and suppress the intermediate section in the meantime.
  function restore() {
    if (document.documentElement.classList.contains('nogl')) return;
    cancel();
    if (restoring) return;
    restoring = requestAnimationFrame(() => {
      restoring = 0;
      jump(location.hash, false);
    });
  }
  window.addEventListener('popstate', restore);
  window.addEventListener('hashchange', () => {
    if (current !== (location.hash.slice(1) || 'top')) restore();
  });
  if (location.hash) jump(location.hash, false);

  return (visible: string | undefined) => {
    if (restoring || !visible) return; // Keep the last chapter through camera transitions.
    if (pending) {
      if (visible !== current || Math.abs(window.scrollY - pending.top) > 1) return;
      // The caller has just removed inert from the destination. Only explicit
      // jumps transfer focus. Scrolling and history traversal never do.
      document.getElementById(pending.heading)?.focus({ preventScroll: true });
      cancel();
    }
    write(visible, false);
  };
}
