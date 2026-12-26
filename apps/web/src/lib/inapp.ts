import { savedReferral } from './referral';

const agent = navigator.userAgent;
const android = /Android/i.test(agent);
const apple = /iPhone|iPad|iPod/i.test(agent);

/**
 * True inside the browser built into Telegram, Instagram and similar apps. Google refuses to sign people in there.
 * Android marks such browsers with "wv"; on an iPhone they leave out the word Safari.
 */
export const inAppBrowser =
  'TelegramWebviewProxy' in window || 'TelegramWebview' in window
  || /Telegram|Instagram|FBAN|FBAV/i.test(agent)
  || (android && /; wv\)/.test(agent))
  || (apple && !/Safari\//.test(agent));

/** This page's address with the invitation code, which the other browser does not know. */
export function pageLink(path: string): string {
  const url = new URL(path, window.location.origin);
  const ref = savedReferral();
  if (ref) url.searchParams.set('ref', ref);
  return url.href;
}

/** An address that asks the phone to leave the app and open its own browser. */
export function outsideLink(path: string): string {
  const link = pageLink(path);
  if (android) return `intent://${link.replace(/^https?:\/\//, '')}#Intent;scheme=https;action=android.intent.action.VIEW;end`;
  if (apple) return link.replace(/^https:/, 'x-safari-https:');
  return link;
}
