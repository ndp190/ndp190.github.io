import { Prompt, Path, Wrapper } from "./styles/TerminalInfo.styled";

const TermInfo = ({ cwd = "" }: { cwd?: string }) => (
  <Wrapper>
    <Path>nikkdev.com {cwd ? `~/${cwd}` : "~"}</Path>
    <Prompt aria-hidden="true">❯</Prompt>
  </Wrapper>
);

export default TermInfo;
