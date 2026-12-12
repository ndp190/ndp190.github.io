import { describe, expect, it } from "vitest";
import type { FileNode } from "@/types/files";
import { parseTerminalCommand, resolveVirtualPath, terminalCompletions, virtualNode } from "@/utils/terminalCommand";

const docs: FileNode = { name: "docs", path: "docs", isDirectory: true, children: [
  { name: "read me.md", path: "docs/read me.md", isDirectory: false, content: "hello" },
] };
const tree: FileNode = { name: "terminal", path: "terminal", isDirectory: true, children: [
  docs, { name: "blog", path: "blog", isDirectory: true, children: [] },
] };
const commands = ["cat", "clear", "cd", "pwd", "ls", "language", "themes"];

describe("terminal command parser", () => {
  it("handles whitespace, intact quoted filenames and escaped spaces without executing input", () => {
    expect(parseTerminalCommand('  cat  "read me.md"')).toEqual({
      command: "cat", args: ["read me.md"], incomplete: false,
    });
    expect(parseTerminalCommand("cat read\\ me.md").args).toEqual(["read me.md"]);
    expect(parseTerminalCommand("echo $(date); pwd").args).toEqual(["$(date);", "pwd"]);
  });

  it("reports unfinished quoting or a dangling backslash", () => {
    expect(parseTerminalCommand('echo "draft').incomplete).toBe(true);
    expect(parseTerminalCommand("echo draft\\").incomplete).toBe(true);
  });

  it("resolves virtual paths without escaping the root", () => {
    expect(resolveVirtualPath("../../../../", "docs")).toBe("");
    expect(resolveVirtualPath("~/docs", "blog")).toBe("docs");
    expect(resolveVirtualPath("/docs/./read me.md", "blog")).toBe("docs/read me.md");
    expect(virtualNode(tree, "docs/read me.md")?.content).toBe("hello");
    expect(virtualNode(tree, "missing")).toBeNull();
  });

  it("preserves flags and completes top-level, relative, and quoted paths", () => {
    expect(terminalCompletions("ls -l d", commands, tree, "")[0].input).toBe("ls -l docs/");
    expect(terminalCompletions("cd  ../b", commands, tree, "docs")[0].input).toBe("cd  ../blog/");
    expect(terminalCompletions('cat "read', commands, tree, "docs")[0].input).toBe('cat "read me.md"');
    expect(terminalCompletions("cd r", commands, tree, "docs")).toEqual([]);
  });

  it("completes the actual language and theme command argument syntax", () => {
    expect(terminalCompletions("language ", commands, tree, "")[0].input).toBe("language set ");
    expect(terminalCompletions("language set v", commands, tree, "")[0].input).toBe("language set vn");
    expect(terminalCompletions("themes set gr", commands, tree, "")[0].input).toBe("themes set green-goblin");
  });
});
