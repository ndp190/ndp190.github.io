import { useContext } from "react";
import { Wrapper } from "../styles/Output.styled";
import { termContext } from "../Terminal";

const History: React.FC = () => {
  const { history, historySnapshot, index } = useContext(termContext);
  const currentHistory = [...(historySnapshot ?? history.slice(index))].reverse();

  return (
    <Wrapper data-testid="history">
      {currentHistory.map((cmd, index) => (
        <div key={index}>{cmd}</div>
      ))}
    </Wrapper>
  );
};

export default History;
