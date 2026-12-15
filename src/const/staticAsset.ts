// The entry bundle executes synchronously, including when a deployment
// bootstrap inserts it. Capture its origin before currentScript is cleared.
const script = typeof document !== 'undefined' && document.currentScript as HTMLScriptElement;
const origin = script && script.src ? new URL(script.src).origin : '';
const assetOrigin = origin && origin !== window.location.origin && origin.startsWith('https://')
  ? origin
  : '';

// Only public images use this helper. API calls and navigation stay local.
export default function staticAsset(path: string): string {
  return assetOrigin + path;
}
