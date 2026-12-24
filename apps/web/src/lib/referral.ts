const KEY = 'sofia.ref';

/** Remembers ?ref=CODE from an invitation until the visitor registers, and tidies the address bar. */
export function captureReferral(): void {
  const url = new URL(window.location.href);
  const code = url.searchParams.get('ref');
  if (code === null) return;
  try {
    if (/^[0-9a-f]{10}$/.test(code)) localStorage.setItem(KEY, code);
  } catch {
    // Without storage the invitation cannot be remembered; the shop still works.
  }
  url.searchParams.delete('ref');
  window.history.replaceState(null, '', url);
}

export function savedReferral(): string | undefined {
  try {
    return localStorage.getItem(KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

export function signInUrl(returnTo: string): string {
  const query = new URLSearchParams({ returnTo });
  const ref = savedReferral();
  if (ref) query.set('ref', ref);
  return `/api/auth/google?${query}`;
}
