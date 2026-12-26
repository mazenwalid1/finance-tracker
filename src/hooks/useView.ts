import { useSyncExternalStore } from "react";

const VIEWS = ["home", "activity", "budgets", "trends", "settings"] as const;
export type View = (typeof VIEWS)[number];

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};

const getView = (): View =>
  VIEWS.find((view) => location.hash === `#${view}`) ?? "home";

/** The current screen lives in the URL, so the back button works. */
export const useView = () => useSyncExternalStore(subscribe, getView);
