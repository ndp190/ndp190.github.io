import type { FileNode } from "@/types/files";
import themes from "@/components/styles/themes";

type Token = { text: string; start: number };
type ParseResult = { tokens: Token[]; incomplete: boolean; trailingSpace: boolean };

function tokenize(input: string): ParseResult {
  const tokens: Token[] = [];
  let text = "", start = -1, quote = "", escaped = false;
  let trailingSpace = false;
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (!quote && !escaped && /\s/.test(char)) {
      if (start >= 0) tokens.push({ text, start });
      start = -1;
      text = "";
      trailingSpace = true;
      continue;
    }
    if (start < 0) start = i;
    trailingSpace = false;
    if (escaped) {
      text += char;
      escaped = false;
    } else if (char === "\\" && quote !== "'") {
      escaped = true;
    } else if (quote) {
      if (char === quote) quote = "";
      else text += char;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else {
      text += char;
    }
  }
  if (start >= 0) tokens.push({ text, start });
  return { tokens, incomplete: Boolean(quote || escaped), trailingSpace };
}

export function parseTerminalCommand(input: string) {
  const { tokens, incomplete } = tokenize(input);
  const [command = "", ...args] = tokens.map(token => token.text);
  return { command, args, incomplete };
}

export function resolveVirtualPath(path: string, cwd = ""): string {
  const absolute = path === "~" || path.startsWith("~/") || path.startsWith("/");
  const resolved = absolute ? [] : cwd.split("/").filter(Boolean);
  const relative = path === "~" ? "" : path.startsWith("~/") ? path.slice(2) : path;
  for (const segment of relative.split("/")) {
    if (segment === "..") resolved.pop();
    else if (segment && segment !== ".") resolved.push(segment);
  }
  return resolved.join("/");
}

export function virtualNode(root: FileNode, canonicalPath: string): FileNode | null {
  let node: FileNode | null = root;
  for (const name of canonicalPath.split("/").filter(Boolean)) {
    node = node?.children?.find(child => child.name === name) ?? null;
    if (!node) break;
  }
  return node;
}

const PATH_COMMANDS = new Set(["cd", "cat", "ls", "tree"]);
const quoteArgument = (value: string) => /[\s'"\\]/.test(value)
  ? '"' + value.replace(/["\\]/g, char => "\\" + char) + '"'
  : value;

export function terminalCompletions(input: string, commandNames: string[], root: FileNode, cwd: string) {
  const { tokens, trailingSpace } = tokenize(input);
  if (!tokens.length) return [];
  const command = tokens[0].text;
  const prefix = tokens.length === 1 && !trailingSpace ? command : "";
  if (tokens.length === 1 && !trailingSpace) {
    const matches = commandNames.filter(name => name.startsWith(prefix));
    return matches.map(name => ({
      label: name,
      input: input.slice(0, tokens[0].start) + name + (matches.length === 1 ? " " : ""),
    }));
  }
  const last = trailingSpace ? { text: "", start: input.length } : tokens[tokens.length - 1];
  const before = input.slice(0, last.start);
  const argsBefore = tokens.slice(1, trailingSpace ? tokens.length : -1).map(t => t.text);
  const make = (choices: string[], completeQuotes = false) => choices.map(label => ({
    label,
    input: before + (completeQuotes ? quoteArgument(label) : label),
  }));
  if ((command === "themes" || command === "language") && argsBefore.length === 0)
    return make("set".startsWith(last.text) ? ["set"] : []).map(c => ({ ...c, input: c.input + " " }));
  if (command === "themes" && argsBefore.length === 1 && argsBefore[0] === "set")
    return make(Object.keys(themes).filter(name => name.startsWith(last.text)));
  if (command === "language" && argsBefore.length === 1 && argsBefore[0] === "set")
    return make(["en", "vn"].filter(name => name.startsWith(last.text)));
  if (command === "ls" && last.text.startsWith("-") && argsBefore.length === 0)
    return make("-l".startsWith(last.text) ? ["-l"] : []);
  if (!PATH_COMMANDS.has(command) || argsBefore.some(arg => arg !== "-l" || command !== "ls")) return [];
  const slash = last.text.lastIndexOf("/");
  const directoryPrefix = slash >= 0 ? last.text.slice(0, slash + 1) : "";
  const basename = last.text.slice(slash + 1);
  const directory = virtualNode(root, resolveVirtualPath(directoryPrefix, cwd));
  const choices = (directory?.children ?? [])
    .filter(child => child.name.startsWith(basename) && (command !== "cd" || child.isDirectory))
    .map(child => directoryPrefix + child.name + (child.isDirectory ? "/" : ""));
  return make(choices, true);
}
