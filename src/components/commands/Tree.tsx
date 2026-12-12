import { useHomeContext } from "@/contexts";
import { FileNode } from "@/types/files";
import React, { useContext } from "react";
import { UsageDiv, Wrapper } from "../styles/Output.styled";
import { termContext } from "../Terminal";
import { resolveVirtualPath, virtualNode } from "@/utils/terminalCommand";

function renderNodeTree(node: FileNode, isLastList: boolean[] = []): string {
  const { name, children, isDirectory } = node;
  const isRoot = isLastList.length === 0;
  const branch = isRoot ? '' : isLastList.slice(0, -1).reduceRight((acc, isLast) => {
    return `${isLast ? ' ' : '│'}    ${acc}`;
  }, isLastList.slice(-1)[0] ? '└──' : '├──');

  const formattedName = isDirectory ? `${name}/` : name;
  let output = isRoot ? `.\n` : `${branch} ${formattedName}\n`;

  if (children) {
    const lastChildIndex = children.length - 1;
    children.forEach((childNode, index) => {
      const isLast = index === lastChildIndex;
      output += renderNodeTree(childNode, [...isLastList, isLast]);
    });
  }

  return output;
}

const Tree: React.FC = () => {
  const { allFileNode } = useHomeContext();
  const { arg, cwd } = useContext(termContext);
  if (arg.length > 1 || arg[0]?.startsWith("-")) return <UsageDiv>Usage: tree [path]</UsageDiv>;
  const path = arg[0] ?? ".";
  const node = virtualNode(allFileNode, resolveVirtualPath(path, cwd));
  if (!node) return <Wrapper>tree: {path}: No such file or directory</Wrapper>;
  if (!node.isDirectory) return <Wrapper>tree: {path}: Not a directory</Wrapper>;
  return (
    <Wrapper>
      <pre>{renderNodeTree(node)}</pre>
    </Wrapper>
  );
};

export default Tree;
