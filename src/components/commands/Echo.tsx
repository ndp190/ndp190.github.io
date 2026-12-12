import { useContext } from "react";
import { Wrapper } from "../styles/Output.styled";
import { termContext } from "../Terminal";

const Echo: React.FC = () => {
  const { arg } = useContext(termContext);

  return <Wrapper style={{ whiteSpace: "pre-wrap" }}>{arg.join(" ")}</Wrapper>;
};

export default Echo;
