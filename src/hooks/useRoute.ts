import { useEffect, useLayoutEffect, useRef, useState } from "react";

const VIEWS = ["home", "activity", "budgets", "trends", "settings"] as const;
export type View = (typeof VIEWS)[number];

export type ActivityFilter = {
  category: string;
  bank?: string;
  dateFrom: string;
  dateTo: string;
};

/** Kept with each entry of the browser's history. */
type Entry = {
  key: string;
  month: string;
  /** Set when a category or bank was opened from another screen. */
  filter: ActivityFilter | null;
};

const isEntry = (value: unknown): value is Entry => {
  const entry = value as Entry | null;
  return (
    typeof entry?.key === "string" &&
    typeof entry.month === "string" &&
    (entry.filter === null || typeof entry.filter?.category === "string")
  );
};

const newEntry = (
  month: string,
  filter: ActivityFilter | null = null,
): Entry => ({ key: crypto.randomUUID(), month, filter });

/** A link only sets the address, so its entry gets the month in use. */
const readRoute = (month: string) => {
  let entry: unknown = window.history.state;
  if (!isEntry(entry)) {
    entry = newEntry(month);
    window.history.replaceState(entry, "");
  }
  const view = VIEWS.find((item) => location.hash === `#${item}`) ?? "home";
  return { ...(entry as Entry), view };
};

/**
 * The current screen, month and opened category or bank. Each change is a step in the
 * browser's history, so Back undoes the last one.
 */
export function useRoute(
  closeDialog: (() => void) | null,
  currentMonth: string,
) {
  const [route, setRoute] = useState(() => readRoute(currentMonth));
  const scrolled = useRef(new Map<string, number>());
  const latest = useRef({ route, closeDialog });
  useEffect(() => {
    latest.current = { route, closeDialog };
  });

  const push = (entry: Entry, hash: string, scrollY: number) => {
    scrolled.current.set(route.key, window.scrollY);
    scrolled.current.set(entry.key, scrollY);
    window.history.pushState(entry, "", hash);
    setRoute(readRoute(entry.month));
  };

  useEffect(() => {
    // Screens are put back where they were below, once they are drawn.
    window.history.scrollRestoration = "manual";
    const onMove = () => {
      const { route: current, closeDialog: close } = latest.current;
      if (close && isEntry(window.history.state)) {
        if (window.history.state.key === current.key) return;
        // Back closes the dialog and stays on this screen.
        const { key, month, filter, view } = current;
        window.history.pushState({ key, month, filter }, "", `#${view}`);
        close();
        return;
      }
      const next = readRoute(current.month);
      if (next.key === current.key) return;
      scrolled.current.set(current.key, window.scrollY);
      latest.current.route = next;
      setRoute(next);
    };
    window.addEventListener("popstate", onMove);
    window.addEventListener("hashchange", onMove);
    return () => {
      window.removeEventListener("popstate", onMove);
      window.removeEventListener("hashchange", onMove);
    };
  }, []);

  useLayoutEffect(() => {
    window.scrollTo(0, scrolled.current.get(route.key) ?? 0);
  }, [route.key]);

  return {
    ...route,
    setMonth: (month: string) => {
      if (month === route.month) return;
      push(newEntry(month, route.filter), `#${route.view}`, window.scrollY);
    },
    /** Changes the month without a step to go back to. */
    replaceMonth: (month: string) => {
      const { key, filter } = route;
      window.history.replaceState({ key, month, filter }, "");
      setRoute({ ...route, month });
    },
    openActivity: (filter: ActivityFilter) =>
      push(newEntry(route.month, filter), "#activity", 0),
  };
}
