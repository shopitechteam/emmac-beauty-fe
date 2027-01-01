/**
 * Returns to the most recent earlier page of this site that matches, keeping
 * its scroll position. False when there is none, or when the browser has no
 * Navigation API: the caller then navigates itself.
 */
export function returnTo(matches: (url: URL) => boolean) {
  const history = window.navigation;
  if (!history?.currentEntry) return false;
  const page = history
    .entries()
    .slice(0, history.currentEntry.index)
    .findLast(({ url }) => url && matches(new URL(url)));
  if (!page) return false;
  history.traverseTo(page.key);
  return true;
}
