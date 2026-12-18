import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** true only on the client after hydration (safe for portals) */
export function useMounted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
