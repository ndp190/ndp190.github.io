import { useContext, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { termContext } from "../Terminal";
import { useHomeContext, useLanguageContext } from "@/contexts";
import { resolveVirtualPath, virtualNode } from "@/utils/terminalCommand";
import { UsageDiv } from "../styles/Output.styled";
import MarkdownRenderer, { MarkdownWrapper } from "../MarkdownRenderer";
import { fetchBookmarkContent } from "@/utils/bookmarkService";
import { FavouriteIndicator } from "../styles/Bookmark.styled";
import type { Annotation } from "@/types/bookmark";

const ErrorMessage = styled.div`
  color: ${({ theme }) => theme.colors.text[300]};
  margin-top: 0.25rem;
  margin-bottom: 0.75rem;
`;

const LoadingMessage = styled.div`
  color: ${({ theme }) => theme.colors.text[200]};
  margin: 0.5rem 0;
`;

// Insert annotation highlights with speech bubble notes into markdown (FILO order)
function insertAnnotationHighlights(markdown: string, annotations: Annotation[]): string {
  if (!annotations || annotations.length === 0) return markdown;

  const sorted = [...annotations].sort((a, b) => b.startOffset - a.startOffset);

  let result = markdown;
  for (const ann of sorted) {
    const { startOffset, endOffset, note } = ann;
    if (startOffset < 0 || endOffset > result.length || startOffset >= endOffset) continue;

    const bubble = note
      ? `<div class="annotation-bubble"><span class="annotation-bubble-arrow"></span>${note.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>`
      : '';

    result = result.slice(0, endOffset) + '</mark>' + bubble + result.slice(endOffset);
    result = result.slice(0, startOffset) + '<mark class="annotation-highlight">' + result.slice(startOffset);
  }
  return result;
}

// Insert reading progress line marker at scroll percentage position
function insertReadingProgressMarker(markdown: string, scrollPercentage: number): string {
  if (scrollPercentage <= 0 || scrollPercentage >= 100) return markdown;

  const position = Math.floor(markdown.length * (scrollPercentage / 100));
  const lineBreak = markdown.indexOf('\n', position);
  const insertAt = lineBreak !== -1 ? lineBreak : position;

  return markdown.slice(0, insertAt) + '\n\n<div class="reading-progress-marker">Nikk is currently reading here</div>\n' + markdown.slice(insertAt);
}

function validBookmarkUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

const Cat: React.FC = () => {
  const { arg, index, cwd } = useContext(termContext);
  const { allFileNode, translations, bookmarks } = useHomeContext();
  const { language } = useLanguageContext();
  const contentRef = useRef<HTMLDivElement>(null);
  const hasScrolled = useRef(false);

  // State for bookmark content loading
  const [bookmarkContent, setBookmarkContent] = useState<string | null>(null);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);
  const [bookmarkError, setBookmarkError] = useState<string | null>(null);

  const filename = arg[0] ?? "";
  const filePath = resolveVirtualPath(filename, cwd);
  const isBookmarkPath = filePath.startsWith("bookmarks/");

  // Find bookmark if it's a bookmark path
  const bookmark = isBookmarkPath
    ? bookmarks.find(b => `bookmarks/${b.key}.md` === filePath)
    : null;

  // Attempt each mounted command once; a failed fetch must not loop.
  const bookmarkKey = bookmark?.key;
  useEffect(() => {
    if (!bookmarkKey) return;
    let active = true;
    setBookmarkLoading(true);
    setBookmarkError(null);
    setBookmarkContent(null);
    fetchBookmarkContent(bookmarkKey)
      .then(content => { if (active) setBookmarkContent(content); })
      .catch(() => { if (active) setBookmarkError("Failed to load bookmark content"); })
      .finally(() => { if (active) setBookmarkLoading(false); });
    return () => { active = false; };
  }, [bookmarkKey]);

  // Scroll once when the command output is ready, without keeping media
  // listeners or pending scrolls attached to an old transcript entry.
  useEffect(() => {
    const content = contentRef.current;
    if (index !== 0 || !content || hasScrolled.current) return;

    const media = [...content.querySelectorAll('img, video')];
    const pending = new Set(media.filter(el =>
      el instanceof HTMLImageElement ? !el.complete :
        el instanceof HTMLVideoElement && el.readyState < 2
    ));
    const events = ["load", "loadeddata", "error"] as const;
    const scrollToTop = () => {
      if (hasScrolled.current) return;
      hasScrolled.current = true;
      content.scrollIntoView({ behavior: 'auto', block: 'start' });
    };
    const onMediaLoad = (event: Event) => {
      if (event.currentTarget instanceof Element) pending.delete(event.currentTarget);
      if (pending.size === 0) scrollToTop();
    };
    for (const el of pending) {
      for (const event of events) el.addEventListener(event, onMediaLoad);
    }
    const timer = window.setTimeout(scrollToTop, pending.size === 0 ? 50 : 2000);
    return () => {
      window.clearTimeout(timer);
      for (const el of media) {
        for (const event of events) el.removeEventListener(event, onMediaLoad);
      }
    };
  }, [index, bookmarkContent]);

  // Check if file path is provided
  if (arg.length !== 1 || !filename) {
    return <UsageDiv>Usage: cat &lt;file&gt;</UsageDiv>;
  }

  // Handle bookmark files
  if (isBookmarkPath) {
    if (!bookmark) {
      return <ErrorMessage>cat: {filePath}: No such file or directory</ErrorMessage>;
    }

    if (bookmarkLoading) {
      return <LoadingMessage>Loading bookmark...</LoadingMessage>;
    }

    if (bookmarkError) {
      return <ErrorMessage>cat: {filePath}: {bookmarkError}</ErrorMessage>;
    }

    if (bookmarkContent) {
      const isFavourite = bookmark.progress?.isFavourite;
      const isRead = bookmark.progress?.isRead;
      const scrollPercentage = bookmark.progress?.scrollPercentage || 0;
      const annotations = bookmark.annotations || [];

      // Process markdown with annotations and progress marker
      let processedContent = bookmarkContent;
      processedContent = insertAnnotationHighlights(processedContent, annotations);
      if (!isRead && scrollPercentage > 0) {
        processedContent = insertReadingProgressMarker(processedContent, scrollPercentage);
      }

      // Keep manifest data as React text instead of interpolating it into HTML.
      const originalUrl = validBookmarkUrl(bookmark.url);

      return (
        <MarkdownWrapper ref={contentRef}>
          {isFavourite && (
            <FavouriteIndicator>* Nikk liked this article</FavouriteIndicator>
          )}
          <div className="original-article-link">
            📎 Original: {originalUrl ? (
              <a href={originalUrl} target="_blank" rel="noopener noreferrer">{bookmark.url}</a>
            ) : bookmark.url}
          </div>
          <MarkdownRenderer content={processedContent} allowHtml />
        </MarkdownWrapper>
      );
    }

    return null;
  }

  // Find the file in the file tree
  const file = virtualNode(allFileNode, filePath);

  if (!file) {
    return <ErrorMessage>cat: {filePath}: No such file or directory</ErrorMessage>;
  }

  if (file.isDirectory) {
    return <ErrorMessage>cat: {filePath}: Is a directory</ErrorMessage>;
  }

  // Get content - check for translation first if not English
  let content = file.content;
  if (language !== "en" && filePath.endsWith(".md")) {
    const translatedContent = translations[language]?.[file.path];
    if (translatedContent) {
      content = translatedContent;
    }
  }

  if (content === undefined) {
    return <ErrorMessage>cat: {filePath}: Unable to read file</ErrorMessage>;
  }

  return (
    <MarkdownWrapper ref={contentRef}>
      <MarkdownRenderer content={content} allowHtml />
    </MarkdownWrapper>
  );
};

export default Cat;
