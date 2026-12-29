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

export const defaults: Settings = { scheme: 'system', brand: 'violet', density: 'comfortable' };

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

const apply = <Name extends keyof Settings>(name: Name, value: Settings[Name]) => {
  document.documentElement.dataset[name] = value;
  listeners.forEach((listener) => listener());
};

export const setSetting = <Name extends keyof Settings>(name: Name, value: Settings[Name]) => {
  try {
    localStorage.setItem(name, value);
  } catch {
    // Storage can be blocked. The setting then only lasts until the page is left.
  }
  // New colors spread from the button that was pressed. See ::view-transition in site.css.
  const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (name === 'density' || isStill || !document.startViewTransition) {
    apply(name, value);
    return;
  }
  const box = document.activeElement?.getBoundingClientRect();
  const root = document.documentElement.style;
  root.setProperty('--from-x', `${box?.width ? box.x + box.width / 2 : innerWidth / 2}px`);
  root.setProperty('--from-y', `${box?.width ? box.y + box.height / 2 : 0}px`);
  document.startViewTransition(() => apply(name, value));
};

export const useSetting = <Name extends keyof Settings>(name: Name): Settings[Name] =>
  useSyncExternalStore(
    subscribe,
    () => (document.documentElement.dataset[name] as Settings[Name] | undefined) ?? defaults[name],
    () => defaults[name],
  );
