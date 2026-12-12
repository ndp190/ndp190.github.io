import styled from "styled-components";

export const Wrapper = styled.span`
  display: contents;
`;

export const Path = styled.span`
  display: block;
  grid-column: 1 / -1;
  font-weight: 700;
  color: ${({ theme }) => theme.colors?.secondary};
  overflow-wrap: anywhere;
`;

export const Prompt = styled.span`
  grid-column: 1;
  grid-row: 2;
  color: ${({ theme }) => theme.colors?.primary};
  margin-inline-end: 0.65ch;
  font-weight: 700;
`;
