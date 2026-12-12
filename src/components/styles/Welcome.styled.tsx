import styled from "styled-components";

export const HeroContainer = styled.div`
  display: flex;
  flex-wrap: wrap-reverse;

  @media (max-width: 932px) {
    margin-bottom: 1.5rem;
  }

  div {
    @media (min-width: 1024px) {
      flex-basis: 50%;
    }
  }
`;

export const PreName = styled.pre`
  margin-top: 0.5rem;
  margin-bottom: 1.5rem;

  @media (max-width: 550px) {
    display: none;
  }
`;

export const PreWrapper = styled.div`
  text-align: center;
`;

export const PreNameMobile = styled.pre`
  margin-top: 0.5rem;
  margin-bottom: 1.5rem;

  @media (min-width: 550px) {
    display: none;
  }
`;

export const PreImg = styled.pre`
  @media (max-width: 550px) {
    display: none;
  }
`;

export const WeatherSection = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;

  @media (max-width: 550px) {
    display: none;
  }
`;

export const WeatherInfo = styled.div`
  margin-top: 0.5rem;
  text-align: center;
`;

export const Seperator = styled.div`
  margin-top: 0.75rem;
  margin-bottom: 0.75rem;
`;

export const Cmd = styled.span`
  color: ${({ theme }) => theme.colors?.primary};
`;

export const Link = styled.a`
  color: ${({ theme }) => theme.colors?.secondary};
  text-decoration: none;
  line-height: 1.5rem;
  white-space: nowrap;
  border-bottom: 2px dashed ${({ theme }) => theme.colors?.secondary};

  &:hover {
    border-bottom-style: solid;
  }
`;

export const BlogLink = styled.span`
  background: transparent;
  padding: 0;
  font: inherit;
  text-align: start;
  color: ${({ theme }) => theme.colors?.secondary};
  cursor: pointer;
  border-bottom: 1px dashed ${({ theme }) => theme.colors?.secondary};

  &:hover {
    border-bottom-style: solid;
  }
`;

export const BlogList = styled.div`
  margin: 0.5rem 0;
  font-family: monospace;
  font-size: 1rem;
  white-space: pre;

  .file-info {
    color: ${({ theme }) => theme.colors?.text?.[300]};
  }
`;

export const ProjectList = styled(BlogList)`
  white-space: normal;
  overflow-wrap: anywhere;
  & > div { margin-bottom: 0.3rem; }
  a { white-space: normal; }
  .project-desc { display: block; padding-inline-start: 10ch; font-size: 0.875em; }
  @media (max-width: 550px) {
    .project-desc { padding-inline-start: 0; }
  }
`;
