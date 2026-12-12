import React, {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import Output from "./Output";
import TermInfo from "./TermInfo";
import {
  CmdNotFound,
  Empty,
  Form,
  Hints,
  HintsContainer,
  Input,
  KeyboardButton,
  Wrapper,
} from "./styles/Terminal.styled";
import { useHomeContext } from "@/contexts";
import { parseTerminalCommand, resolveVirtualPath, terminalCompletions, virtualNode } from "@/utils/terminalCommand";

type Command = {
  cmd: string;
  desc: string;
  tab: number;
}[];

export const commands: Command = [
  { cmd: "about", desc: "about me and this site", tab: 8 },
  { cmd: "cat", desc: "display file contents", tab: 10 },
  { cmd: "help", desc: "check available commands", tab: 9 },
  { cmd: "themes", desc: "check available themes", tab: 7 },
  { cmd: "language", desc: "switch language (language set en|vn)", tab: 5 },
  { cmd: "clear", desc: "clear the terminal", tab: 8 },
  { cmd: "echo", desc: "print out anything", tab: 9 },
  { cmd: "history", desc: "view command history", tab: 6 },
  { cmd: "ls", desc: "list directory contents (-l for details)", tab: 11 },
  { cmd: "tree", desc: "show a directory tree", tab: 9 },
  { cmd: "cd", desc: "change directory (cd .. to go up)", tab: 11 },
  { cmd: "pwd", desc: "show the current directory", tab: 10 },
];

interface Term {
  arg: string[];
  history: string[];
  rerender: boolean;
  index: number;
  cwd?: string;
  historySnapshot?: string[];
  commandMessage?: string;
  clearHistory?: () => void;
  executeCommand?: (cmd: string) => void;
}


export const termContext = createContext<Term>({
  arg: [],
  history: [],
  rerender: false,
  index: 0,
});


interface TerminalProps {
  initialCommand?: string;
}

const HISTORY_STORAGE_KEY = 'terminal-history';
const MAX_HISTORY_SIZE = 100;
const MAX_COMMAND_LENGTH = 4096;

type Entry = {
  id: number;
  input: string;
  cwd: string;
  parsed: ReturnType<typeof parseTerminalCommand>;
  message?: string;
  historySnapshot?: string[];
};

const loadHistoryFromStorage = (): string[] => {
  try {
    const stored = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed.filter((value): value is string =>
          typeof value === "string" && value.length > 0 && value.length <= MAX_COMMAND_LENGTH
        ).slice(0, MAX_HISTORY_SIZE);
      }
    }
  } catch {
    // Ignore parsing errors
  }
  return [];
};

const saveHistoryToStorage = (history: string[]) => {
  try {
    const rotated = history.slice(0, MAX_HISTORY_SIZE);
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(rotated));
  } catch {
    // Ignore storage errors (e.g., quota exceeded)
  }
};

const Terminal: React.FC<TerminalProps> = ({ initialCommand = "about" }) => {
  const containerRef = useRef(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const { allFileNode } = useHomeContext();

  const [inputVal, setInputVal] = useState("");
  // Commands executed in current session (for rendering output)
  const [cwd, setCwd] = useState("");
  const [cmdHistory, setCmdHistory] = useState<Entry[]>(() => [
    { id: 0, input: initialCommand, cwd: "", parsed: parseTerminalCommand(initialCommand) },
  ]);
  const nextEntryId = useRef(1);
  // Stored history for arrow key navigation (current session + localStorage)
  const [arrowHistory, setArrowHistory] = useState<string[]>(() => {
    const stored = loadHistoryFromStorage();
    // Combine initial command with stored history, avoiding duplicates at the start
    if (stored.length === 0 || stored[0] !== initialCommand) {
      return [initialCommand, ...stored].slice(0, MAX_HISTORY_SIZE);
    }
    return stored;
  });
  const [rerender, setRerender] = useState(false);
  const [hints, setHints] = useState<{ label: string; input: string }[]>([]);
  const [hintIndex, setHintIndex] = useState(-1); // -1 means no hint selected, 0+ means cycling through hints
  const draft = useRef("");
  const [pointer, setPointer] = useState(-1);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);

  // Detect mobile device - only after mount to avoid hydration mismatch
  useEffect(() => {
    setHasMounted(true);
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 550);
    };
    checkMobile();
    // Blur input on mobile to prevent keyboard popup on initial load
    if (window.innerWidth < 550) {
      inputRef.current?.blur();
      setIsInputFocused(false);
    }
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Persist history to localStorage (save arrowHistory, not cmdHistory)
  useEffect(() => {
    saveHistoryToStorage(arrowHistory);
  }, [arrowHistory]);

  // Check if form is in viewport
  const isFormInViewport = useCallback(() => {
    if (!formRef.current) return false;
    const rect = formRef.current.getBoundingClientRect();
    return (
      rect.top >= 0 &&
      rect.bottom <= (window.innerHeight || document.documentElement.clientHeight)
    );
  }, []);

  const resetHints = () => {
    setHintIndex(-1);
    setHints([]);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRerender(false);
    setInputVal(e.target.value);
    setPointer(-1);
    resetHints();
  };

  const clearHistory = () => {
    setCmdHistory([]);
    resetHints();
  };

  const executeCommand = (cmd: string) => {
    if (!cmd.trim() || cmd.length > MAX_COMMAND_LENGTH) return;
    const parsed = parseTerminalCommand(cmd);
    const { command, args, incomplete } = parsed;
    let message: string | undefined;
    if (!incomplete && command === "cd") {
      if (args.length > 1) {
        message = "Usage: cd [directory]";
      } else {
        const path = args[0] ?? "~";
        const next = resolveVirtualPath(path, cwd);
        const node = virtualNode(allFileNode, next);
        if (!node) message = `cd: ${path}: No such file or directory`;
        else if (!node.isDirectory) message = `cd: ${path}: Not a directory`;
        else setCwd(next);
      }
    }
    const nextHistory = [cmd, ...arrowHistory].slice(0, MAX_HISTORY_SIZE);
    const entry: Entry = { id: nextEntryId.current++, input: cmd, cwd, parsed, message };
    if (command === "history") entry.historySnapshot = nextHistory;
    if (!incomplete && command === "clear" && args.length === 0) clearHistory();
    else setCmdHistory(previous => [entry, ...previous].slice(0, MAX_HISTORY_SIZE));
    setArrowHistory(nextHistory);
    setInputVal("");
    setRerender(true);
    setPointer(-1);
    draft.current = "";
    resetHints();
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    executeCommand(inputVal);
  };

  // Track mouse position to detect text selection (drag)
  const mouseDownPos = useRef<{ x: number; y: number } | null>(null);
  const isDragging = useRef(false);

  const handleMouseDown = useCallback((e: MouseEvent) => {
    mouseDownPos.current = { x: e.clientX, y: e.clientY };
    // Mark as potentially dragging - will be confirmed on mouseup
    isDragging.current = true;
  }, []);

  // focus on input when terminal is clicked (only on desktop or when input is in view on mobile)
  const handleMouseUp = useCallback((e: MouseEvent) => {
    // Check if this was a drag (mouse moved significantly)
    let didDrag = false;
    if (mouseDownPos.current) {
      const dx = Math.abs(e.clientX - mouseDownPos.current.x);
      const dy = Math.abs(e.clientY - mouseDownPos.current.y);
      didDrag = dx > 5 || dy > 5;
    }

    // Clear dragging state after a delay to allow selection to persist
    setTimeout(() => {
      isDragging.current = false;
    }, 150);

    if (!inputRef.current) return;
    if (e.target instanceof Element &&
        e.target.closest('a[href], button, input, textarea, select, [contenteditable="true"]')) return;

    // Don't focus if user dragged (was selecting)
    if (didDrag) {
      return;
    }

    // On mobile, only focus if the form is in viewport
    if (isMobile && !isFormInViewport()) return;

    // Use setTimeout to allow selection to complete before checking
    setTimeout(() => {
      // Don't focus if user has selected text
      const selection = window.getSelection();
      if (selection && selection.toString().length > 0) return;

      inputRef.current?.focus({ preventScroll: true });
    }, 10);
  }, [isMobile, isFormInViewport]);

  useEffect(() => {
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [handleMouseDown, handleMouseUp]);

  // Handle keyboard button click - focus input and scroll to it
  const handleKeyboardButtonClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    // Focus immediately (required for iOS to show keyboard)
    inputRef.current?.focus();
    // Then scroll to the form
    if (formRef.current) {
      formRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Keyboard Press
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || e.altKey || e.metaKey) return;
    setRerender(false);
    const key = e.key.toLowerCase();
    if (key === "tab" || (e.ctrlKey && key === "i")) {
      const matches = hints.length > 1
        ? hints
        : terminalCompletions(inputVal, commands.map(({ cmd }) => cmd), allFileNode, cwd);
      if (matches.length === 0 || (e.shiftKey && hints.length < 2)) return;
      e.preventDefault();
      const delta = e.shiftKey ? -1 : 1;
      const next = hints.length > 1 ? (hintIndex + delta + matches.length) % matches.length : 0;
      setHints(matches.length > 1 ? matches : []);
      setHintIndex(matches.length > 1 ? next : -1);
      setInputVal(matches[next].input);
      return;
    }
    if (key === "escape" && hints.length > 0) {
      e.preventDefault();
      resetHints();
      return;
    }
    if (e.ctrlKey && (key === "u" || (key === "c" &&
        inputRef.current?.selectionStart === inputRef.current?.selectionEnd &&
        !window.getSelection()?.toString()))) {
      e.preventDefault();
      setInputVal("");
      setPointer(-1);
      draft.current = "";
      resetHints();
      return;
    }
    if (e.ctrlKey && key === "l") {
      e.preventDefault();
      clearHistory();
      return;
    }
    if (key === "arrowup") {
      if (pointer + 1 >= arrowHistory.length) return;
      e.preventDefault();
      if (pointer < 0) draft.current = inputVal;
      setPointer(pointer + 1);
      setInputVal(arrowHistory[pointer + 1]);
      resetHints();
    } else if (key === "arrowdown" && pointer >= 0) {
      e.preventDefault();
      setPointer(pointer - 1);
      setInputVal(pointer === 0 ? draft.current : arrowHistory[pointer - 1]);
      resetHints();
    }
  };

  // For caret position at the end (only on desktop or when already focused)
  useEffect(() => {
    if (!hasMounted) return;
    const timer = setTimeout(() => {
      // On mobile, don't auto-focus unless already focused
      if (isMobile && !isInputFocused) return;
      // Don't steal focus if user is dragging or just dragged (selecting text)
      if (isDragging.current) return;
      // Don't steal focus if user has selected text
      const selection = window.getSelection();
      if (selection && selection.toString().length > 0) return;
      inputRef?.current?.focus({ preventScroll: true });
    }, 1);
    return () => clearTimeout(timer);
  }, [inputRef, inputVal, pointer, isMobile, isInputFocused, hasMounted]);

  return (
    <Wrapper data-testid="terminal-wrapper" ref={containerRef}>
      {hints.length > 1 && (
        <HintsContainer>
          {hints.map((hCmd, idx) => (
            <Hints key={hCmd.label} $highlighted={idx === hintIndex}>{hCmd.label}</Hints>
          ))}
        </HintsContainer>
      )}
      <Form onSubmit={handleSubmit} ref={formRef}>
        <label htmlFor="terminal-input">
          <TermInfo cwd={cwd} />
        </label>
        <Input
          title="terminal-input"
          aria-label="Terminal command"
          placeholder=" "
          type="text"
          id="terminal-input"
          autoComplete="off"
          spellCheck="false"
          autoFocus
          autoCapitalize="off"
          ref={inputRef}
          value={inputVal}
          maxLength={MAX_COMMAND_LENGTH}
          onKeyDown={handleKeyDown}
          onChange={handleChange}
          onFocus={() => setIsInputFocused(true)}
          onBlur={() => setIsInputFocused(false)}
        />
      </Form>

      {cmdHistory.map((entry, index) => {
        const { command, args, incomplete } = entry.parsed;
        const validCommand = commands.some(({ cmd }) => cmd === command);
        const contextValue = {
          arg: args,
          history: arrowHistory,
          historySnapshot: entry.historySnapshot,
          index,
          cwd: entry.cwd,
          commandMessage: entry.message,
          rerender,
          clearHistory,
          executeCommand,
        };
        return (
          <div key={entry.id}>
            <div>
              <TermInfo cwd={entry.cwd} />
              <span data-testid="input-command">{entry.input}</span>
            </div>
            {incomplete ? (
              <CmdNotFound>Syntax error: unfinished quote or escape</CmdNotFound>
            ) : validCommand ? (
              <termContext.Provider value={contextValue}>
                <Output index={index} cmd={command} />
              </termContext.Provider>
            ) : !command ? (
              <Empty />
            ) : (
              <CmdNotFound data-testid={`not-found-${index}`}>
                command not found: {entry.input}
              </CmdNotFound>
            )}
          </div>
        );
      })}
      {hasMounted && isMobile && !isInputFocused && (
        <KeyboardButton
          onClick={handleKeyboardButtonClick}
          aria-label="Go to terminal prompt"
          type="button"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="4 17 10 11 4 5" />
            <line x1="12" y1="19" x2="20" y2="19" />
          </svg>
        </KeyboardButton>
      )}
    </Wrapper>
  );
};

export default Terminal;
