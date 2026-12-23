import { useSyncExternalStore } from 'react';
import * as Network from 'expo-network';
import { onlineManager } from '@tanstack/react-query';

let online = true;
const listeners = new Set<() => void>();

export function reachabilityOf(state: Network.NetworkState): 'offline' | 'unreachable' | 'online' {
  if (state.isConnected === false) return 'offline';
  if (state.isInternetReachable === false) return 'unreachable';
  return 'online';
}

export function currentlyOnline(): boolean {
  return online;
}

export function setOnline(next: boolean): void {
  if (next === online) return;
  online = next;
  for (const listener of listeners) listener();
}

export function subscribeToConnectivity(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function useOnline(): boolean {
  return useSyncExternalStore(subscribeToConnectivity, currentlyOnline, currentlyOnline);
}

export function startConnectivity(): () => void {
  let live = true;
  let heard = false;

  const apply = (state: Network.NetworkState) => {
    setOnline(reachabilityOf(state) === 'online');
  };

  const subscription = Network.addNetworkStateListener((state) => {
    heard = true;
    apply(state);
  });

  void Network.getNetworkStateAsync()
    .then((state) => {
      if (live && !heard) apply(state);
    })
    .catch(() => undefined);

  onlineManager.setEventListener((setQueryOnline) => {
    setQueryOnline(currentlyOnline());
    return subscribeToConnectivity(() => setQueryOnline(currentlyOnline()));
  });

  return () => {
    live = false;
    subscription.remove();
    onlineManager.setEventListener(() => undefined);
  };
}
