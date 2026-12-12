import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import Cat from "./commands/Cat";
import TermInfo from "./TermInfo";
import { termContext } from "./Terminal";

const Popup = styled.dialog`
  box-sizing: border-box;
  width: min(860px, calc(100% - 32px));
  max-height: calc(100dvh - 32px);
  margin: auto;
  padding: 0;
  overflow: hidden;
  border: 1px solid #7387ad;
  border-radius: 9px;
  background: ${({ theme }) => theme.colors.body};
  color: ${({ theme }) => theme.colors.text[100]};
  box-shadow: 0 20px 60px #0007;

  &[open] { display: flex; flex-direction: column; }
  &::backdrop { background: #101018a0; }

  @media (max-width: 550px) {
    width: calc(100% - 16px);
    max-height: calc(100dvh - 16px);
  }
`;

const Titlebar = styled.header`
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
  min-height: 38px;
  padding: 0 10px;
  background: color-mix(in srgb, ${({ theme }) => theme.colors.body}, black 8%);
  color: ${({ theme }) => theme.colors.text[200]};
  border-bottom: 1px solid ${({ theme }) => theme.colors.text[300]}30;
  font: 13px/1.25 system-ui, sans-serif;

  h2 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  button {
    margin-inline-start: auto;
    min-width: 30px;
    height: 30px;
    color: inherit;
    background: transparent;
    cursor: pointer;
    border-radius: 5px;
    font-size: 18px;
  }
  button:hover { background: ${({ theme }) => theme.colors.text[300]}24; }
`;

const Transcript = styled.div`
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 10px 12px 16px;
  overflow-wrap: anywhere;
  pre { max-width: 100%; }
`;

export type PopupFile = { filePath: string; title: string; kind: "blog" | "bookmark" };

export default function FileTerminalPopup({ filePath, title, kind, onClose }: PopupFile & { onClose: () => void }) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      transcriptRef.current?.focus({ preventScroll: true });
    }
  }, []);

  const displayCommand = "cat " + (/\s/.test(filePath) ? JSON.stringify(filePath) : filePath);

  return createPortal(
    <Popup ref={dialogRef} aria-labelledby={titleId} onCancel={event => {
      event.preventDefault();
      onClose();
    }}>
      <Titlebar>
        <span aria-hidden="true">›_</span>
        <h2 id={titleId}>{title}</h2>
        <button type="button" aria-label={`Close ${kind} popup`} onClick={onClose}>×</button>
      </Titlebar>
      <Transcript ref={transcriptRef} tabIndex={-1}>
        <div><TermInfo />{displayCommand}</div>
        <termContext.Provider value={{ arg: [`~/${filePath}`], history: [], rerender: false, index: -1, cwd: "" }}>
          <Cat />
        </termContext.Provider>
      </Transcript>
    </Popup>,
    document.body,
  );
}
