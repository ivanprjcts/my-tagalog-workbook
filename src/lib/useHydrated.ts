'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * `false` during static rendering and hydration, `true` once React is running
 * on the client. Use it to keep server HTML free of browser-only progress
 * state, which avoids a "not started" flash and hydration mismatches.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
