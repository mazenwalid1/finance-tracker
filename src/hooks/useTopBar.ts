import { useEffect, useState, type RefObject } from "react";

/**
 * What is behind the phone's clock and battery icons:
 * - "clear": the top of Home, whose own background fills the space
 * - "hero": Home while its dark summary is still at the top
 * - "page": everything else
 */
export type TopBar = "clear" | "hero" | "page";

export function useTopBar(hero: RefObject<HTMLElement | null>, home: boolean) {
  const [homeBar, setHomeBar] = useState<TopBar>("clear");

  useEffect(() => {
    if (!home) return;
    const update = () => {
      const bottom = hero.current?.getBoundingClientRect().bottom ?? 0;
      setHomeBar(
        window.scrollY <= 0 ? "clear" : bottom > 48 ? "hero" : "page",
      );
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [hero, home]);

  return home ? homeBar : "page";
}
