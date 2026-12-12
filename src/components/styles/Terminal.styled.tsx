import styled from "styled-components";

export const Wrapper = styled.div`
  padding: 0.5rem 0.6rem 1rem;
  min-height: 0;

  display: flex;
  flex-direction: column-reverse;
  max-height: calc(100dvh - 32px);
  max-width: 100vw;
  overflow-y: auto;
  overflow-x: hidden;
  word-break: break-word;
`;

export const CmdNotFound = styled.div`
  margin-top: 0.25rem;
  margin-bottom: 1rem;
`;

export const Empty = styled.div`
  margin-bottom: 0.25rem;
`;

export const Form = styled.form`
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  margin-top: 0.65rem;
  position: relative;

  label { display: contents; }

  &:has(input:focus:placeholder-shown)::after {
    content: "";
    grid-column: 2;
    grid-row: 2;
    width: 0.9ch;
    height: 1.02em;
    margin-top: 0.1em;
    border: 1px solid currentColor;
    pointer-events: none;
    z-index: 1;
  }
`;

export const Input = styled.input`
  grid-column: 2;
  grid-row: 2;
  width: 100%;
  min-width: 0;
  margin: 0;
  padding: 0;
  background: transparent !important;
  caret-color: currentColor !important;

  &:focus:placeholder-shown { caret-color: transparent !important; }
`;

export const HintsContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.5rem;
  margin-bottom: 0.5rem;
  padding: 0.5rem;
  background-color: ${({ theme }) => theme.colors?.body};
  border: 1px solid ${({ theme }) => theme.colors?.text?.[300] || '#555'};
  border-radius: 4px;
`;

export const Hints = styled.span<{ $highlighted?: boolean }>`
  padding: 0.125rem 0.375rem;
  border-radius: 3px;
  background-color: ${({ $highlighted, theme }) =>
    $highlighted
      ? theme.colors?.primary || '#fff'
      : theme.colors?.text?.[300] + '33' || 'rgba(85, 85, 85, 0.2)'};
  color: ${({ $highlighted, theme }) =>
    $highlighted
      ? theme.colors?.body || '#000'
      : theme.colors?.text?.[100] || '#fff'};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
`;

export const KeyboardButton = styled.button`
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors?.primary || '#fff'};
  color: ${({ theme }) => theme.colors?.body || '#000'};
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  z-index: 1000;
  transition: transform 0.2s ease, opacity 0.2s ease;

  &:active {
    transform: scale(0.95);
  }

  @media (min-width: 550px) {
    display: none;
  }

  svg {
    width: 1.75rem;
    height: 1.75rem;
  }
`;
