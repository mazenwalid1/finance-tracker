import { App } from "@capacitor/app";
import {
  Capacitor,
  SystemBars,
  SystemBarsStyle,
  SystemBarType,
} from "@capacitor/core";
import { useEffect, useRef } from "react";

const darkQuery = "(prefers-color-scheme: dark)";

const isDark = () => {
  const { theme } = document.documentElement.dataset;
  return theme ? theme === "dark" : window.matchMedia(darkQuery).matches;
};

/** The back button and system bar icons. Does nothing in browsers. */
export function useAndroid({
  darkTop,
  onBack,
}: {
  darkTop: boolean;
  /** Handles the back button; null goes to the previous screen. */
  onBack: (() => void) | null;
}) {
  const back = useRef(onBack);
  useEffect(() => {
    back.current = onBack;
  }, [onBack]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listener = App.addListener("backButton", ({ canGoBack }) => {
      if (back.current) back.current();
      else if (canGoBack) window.history.back();
      else void App.exitApp();
    });
    return () => void listener.then((handle) => handle.remove());
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const update = () => {
      // "Dark" means light icons, for dark backgrounds.
      const style = (dark: boolean) =>
        dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light;
      void SystemBars.setStyle({
        bar: SystemBarType.StatusBar,
        style: style(darkTop || isDark()),
      });
      void SystemBars.setStyle({
        bar: SystemBarType.NavigationBar,
        style: style(isDark()),
      });
    };
    update();
    const media = window.matchMedia(darkQuery);
    media.addEventListener("change", update);
    window.addEventListener("themechange", update);
    return () => {
      media.removeEventListener("change", update);
      window.removeEventListener("themechange", update);
    };
  }, [darkTop]);
}
