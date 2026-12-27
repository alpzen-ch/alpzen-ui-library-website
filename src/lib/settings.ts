import { useSyncExternalStore } from 'react';

// The settings live in attributes of <html>. The style sheet has the values of all themes, so the
// page has the right colors before any script of React runs.
export interface Settings {
  scheme: 'system' | 'light' | 'dark';
  brand: 'blue' | 'green' | 'violet' | 'berry';
  density: 'compact' | 'comfortable' | 'spacious';
}

export const settings: { [Name in keyof Settings]: readonly Settings[Name][] } = {
  scheme: ['system', 'light', 'dark'],
  brand: ['blue', 'green', 'violet', 'berry'],
  density: ['compact', 'comfortable', 'spacious'],
};

export const defaults: Settings = { scheme: 'system', brand: 'blue', density: 'comfortable' };

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const setSetting = <Name extends keyof Settings>(name: Name, value: Settings[Name]) => {
  document.documentElement.dataset[name] = value;
  try {
    localStorage.setItem(name, value);
  } catch {
    // Storage can be blocked. The setting then only lasts until the page is left.
  }
  listeners.forEach((listener) => listener());
};

export const useSetting = <Name extends keyof Settings>(name: Name): Settings[Name] =>
  useSyncExternalStore(
    subscribe,
    () => (document.documentElement.dataset[name] as Settings[Name] | undefined) ?? defaults[name],
    () => defaults[name],
  );
