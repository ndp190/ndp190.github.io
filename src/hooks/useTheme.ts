import { DefaultTheme } from "@/components/styles/Themes.styled";
import { useCallback, useEffect, useState } from "react";
import themes from "../components/styles/themes";
import { getFromLS, setToLS } from "../utils/storage";

export const useTheme = () => {
  const [theme, setTheme] = useState<DefaultTheme>(themes.nikk);
  const [themeLoaded, setThemeLoaded] = useState(false);

  const setMode = useCallback((mode: DefaultTheme) => {
    setToLS("tsn-theme", mode.name);
    setTheme(mode);
  }, []);

  useEffect(() => {
    const localThemeName = getFromLS("tsn-theme");
    const isKnown = typeof localThemeName === "string" &&
      Object.prototype.hasOwnProperty.call(themes, localThemeName);
    setTheme(isKnown ? themes[localThemeName] : themes.nikk);
    setThemeLoaded(true);
  }, []);

  return { theme, themeLoaded, setMode };
};
