import { useContext, useEffect } from "react";
import _ from "lodash";
import { Wrapper } from "../styles/Output.styled";
import { ThemeSpan, ThemesWrapper } from "../styles/Themes.styled";
import { isArgInvalid } from "../../utils/funcs";
import { termContext } from "../Terminal";
import theme from "../styles/themes";
import Usage from "../Usage";
import { useThemeContext } from "@/contexts";

const myThemes = _.keys(theme);

const Themes: React.FC = () => {
  const { arg, index, rerender } = useContext(termContext);

  const themeSwitcher = useThemeContext();

  const requestedTheme = arg[1];
  const validTheme = !isArgInvalid(arg, "set", myThemes);
  useEffect(() => {
    if (index === 0 && rerender && validTheme) themeSwitcher?.(theme[requestedTheme]);
  }, [index, requestedTheme, rerender, themeSwitcher, validTheme]);

  /* ===== check arg is valid ===== */
  const checkArg = () =>
    isArgInvalid(arg, "set", myThemes) ? <Usage cmd="themes" /> : null;

  return arg.length > 0 || arg.length > 2 ? (
    checkArg()
  ) : (
    <Wrapper data-testid="themes">
      <ThemesWrapper>
        {myThemes.map(myTheme => (
          <ThemeSpan key={myTheme}>{myTheme}</ThemeSpan>
        ))}
      </ThemesWrapper>
      <Usage cmd="themes" marginY />
    </Wrapper>
  );
};

export default Themes;
