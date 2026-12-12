import { useHomeContext } from "@/contexts";
import { FileNode } from "@/types/files";
import React, { useContext } from "react";
import { UsageDiv, Wrapper } from "../styles/Output.styled";
import { termContext } from "../Terminal";
import { resolveVirtualPath, virtualNode } from "@/utils/terminalCommand";
import styled from "styled-components";

const ErrorMessage = styled.div`
  color: ${({ theme }) => theme.colors.text[300]};
`;

function formatDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[date.getMonth()];
  const day = date.getDate().toString().padStart(2, '0');
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${month} ${day} ${hours}:${minutes}`;
}

function formatFileSize(size: number): string {
  const units = ["B", "K", "M", "G", "T"];
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index++;
  }
  if (index === 0) {
    return `${size.toString().padStart(4, ' ')}`;
  }
  return `${size.toFixed(1).padStart(4, ' ')}${units[index]}`;
}

const Symlink = styled.a`
  color: ${({ theme }) => theme.colors.secondary};
  text-decoration: underline;
  text-underline-offset: 0.16em;
`;

function renderRow(child: FileNode, detailed: boolean) {
  const name = child.isDirectory ? `${child.name}/` : child.name;
  const prefix = detailed
    ? `${child.linkTarget ? "lrwxrwxrwx  " : ""}${formatFileSize(child.size ?? 0)}  ${formatDateTime(child.timestamp ?? Date.now())}  `
    : "";
  return (
    <React.Fragment key={child.path}>
      {prefix}
      {child.linkTarget ? (
        <><Symlink href={child.linkTarget} target="_blank" rel="noopener noreferrer">{name}</Symlink>
        {detailed && ` -> ${child.linkTarget}`}</>
      ) : <>{name}{child.ongoing && " 🚧 Work in progress"}</>}
      {"\n"}
    </React.Fragment>
  );
}

interface LsProps {
  overrideArgs?: string[];
}

const Ls: React.FC<LsProps> = ({ overrideArgs }) => {
  const { arg, cwd } = useContext(termContext);
  const { allFileNode } = useHomeContext();

  const args = overrideArgs || arg;

  const paths = args.filter(a => !a.startsWith("-"));
  if (paths.length > 1 || args.some(a => a.startsWith("-") && a !== "-l")) {
    return <UsageDiv>Usage: ls [-l] [path]</UsageDiv>;
  }

  const targetPath = paths[0] ?? ".";
  const targetNode = virtualNode(allFileNode, resolveVirtualPath(targetPath, cwd));
  if (!targetNode) {
    return <ErrorMessage>ls: {targetPath}: No such file or directory</ErrorMessage>;
  }
  const listing = targetNode.isDirectory ? targetNode.children ?? [] : [targetNode];

  return (
    <Wrapper>
      <pre>{listing.map(child => renderRow(child, args.includes("-l")))}</pre>
    </Wrapper>
  );
};

export default Ls;
