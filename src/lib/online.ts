/** Calls `onChange` whenever the device goes online or offline. Returns the unsubscribe. */
export function subscribeToOnline(onChange: () => void, target: EventTarget = window): () => void {
  target.addEventListener('online', onChange)
  target.addEventListener('offline', onChange)
  return () => {
    target.removeEventListener('online', onChange)
    target.removeEventListener('offline', onChange)
  }
}

/** False only when the device has no network at all; true does not promise the API is reachable. */
export function isOnline(): boolean {
  return navigator.onLine
}
