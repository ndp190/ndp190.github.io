import { useContext, useEffect } from "react";
import { Wrapper, UsageDiv } from "../styles/Output.styled";
import { ThemeSpan, ThemesWrapper } from "../styles/Themes.styled";
import { termContext } from "../Terminal";
import { useLanguageContext } from "@/contexts";
import { Language as LanguageType } from "@/hooks/useLanguage";

const languages: LanguageType[] = ["en", "vn"];

const languageLabels: Record<LanguageType, string> = {
  en: "English",
  vn: "Tiếng Việt",
};

const Language: React.FC = () => {
  const { arg, rerender, index } = useContext(termContext);
  const { language, setLanguage } = useLanguageContext();

  const [action, requestedLanguage] = arg;
  const isValidArg = action === "set" && languages.includes(requestedLanguage as LanguageType) && arg.length === 2;
  // A previously rendered command does not mutate the current session.
  useEffect(() => {
    if (index === 0 && rerender && isValidArg) setLanguage(requestedLanguage as LanguageType);
  }, [index, isValidArg, requestedLanguage, rerender, setLanguage]);

  if (arg.length > 0 && !isValidArg) {
    return (
      <UsageDiv>
        Usage: language set &lt;en|vn&gt; <br />
        eg: language set vn
      </UsageDiv>
    );
  }

  return (
    <Wrapper data-testid="language">
      <ThemesWrapper>
        {languages.map(lang => (
          <ThemeSpan key={lang} style={{ fontWeight: lang === language ? 'bold' : 'normal' }}>
            {lang} ({languageLabels[lang]}){lang === language ? ' *' : ''}
          </ThemeSpan>
        ))}
      </ThemesWrapper>
      <UsageDiv $marginY>
        Usage: language set &lt;en|vn&gt; <br />
        eg: language set vn
      </UsageDiv>
    </Wrapper>
  );
};

export default Language;
