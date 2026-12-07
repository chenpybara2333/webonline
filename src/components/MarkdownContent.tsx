import type { ReactNode } from "react";

interface MarkdownContentProps {
  content: string;
  className?: string;
}

type BlockNode =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "code"; lang: string; code: string }
  | { type: "blockquote"; lines: string[] }
  | { type: "ul"; items: string[] }
  | { type: "ol"; start: number; items: string[] }
  | { type: "hr" }
  | { type: "paragraph"; lines: string[] };

const FENCE_OPEN_RE = /^\s{0,3}```([^\s`]*)\s*$/;
const FENCE_CLOSE_RE = /^\s{0,3}```\s*$/;
const HEADING_RE = /^\s{0,3}(#{1,3})\s+(.+?)(?:\s+#+)?\s*$/;
const HR_RE = /^\s{0,3}(?:---+|\*\*\*+|___+)\s*$/;
const BLOCKQUOTE_RE = /^\s{0,3}>\s?(.*)$/;
const UL_ITEM_RE = /^\s*[-*]\s+(.*)$/;
const OL_ITEM_RE = /^\s*(\d+)\.\s+(.*)$/;

const ESCAPABLE_CHARS = new Set([
  "\\",
  "`",
  "*",
  "_",
  "[",
  "]",
  "(",
  ")",
  "~",
  "#",
  "-",
  ">",
]);

function sanitizeUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Reject ASCII control characters that can be used to obfuscate schemes
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) {
    return null;
  }

  // Allow relative paths starting with "/" (but block protocol-relative "//...")
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
  } catch {
    return null;
  }

  return null;
}

function isBlockBoundary(line: string): boolean {
  return (
    FENCE_OPEN_RE.test(line) ||
    HEADING_RE.test(line) ||
    HR_RE.test(line) ||
    BLOCKQUOTE_RE.test(line) ||
    UL_ITEM_RE.test(line) ||
    OL_ITEM_RE.test(line)
  );
}

function parseBlocks(raw: string): BlockNode[] {
  const normalized = raw.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  const blocks: BlockNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === "") {
      i += 1;
      continue;
    }

    // Fenced code block
    const fenceMatch = FENCE_OPEN_RE.exec(line);
    if (fenceMatch) {
      const lang = fenceMatch[1] ?? "";
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !FENCE_CLOSE_RE.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && FENCE_CLOSE_RE.test(lines[i])) {
        i += 1;
      }
      blocks.push({ type: "code", lang, code: codeLines.join("\n") });
      continue;
    }

    // Horizontal rule (check before unordered list so "***" / "---" isn't misread)
    if (HR_RE.test(line)) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    // Heading (#, ##, ###)
    const headingMatch = HEADING_RE.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3;
      blocks.push({ type: "heading", level, text: headingMatch[2] });
      i += 1;
      continue;
    }

    // Blockquote
    if (BLOCKQUOTE_RE.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length) {
        const match = BLOCKQUOTE_RE.exec(lines[i]);
        if (!match) break;
        quoteLines.push(match[1]);
        i += 1;
      }
      blocks.push({ type: "blockquote", lines: quoteLines });
      continue;
    }

    // Unordered list
    if (UL_ITEM_RE.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        if (HR_RE.test(lines[i])) break;
        const match = UL_ITEM_RE.exec(lines[i]);
        if (!match) break;
        items.push(match[1]);
        i += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    // Ordered list
    const olFirst = OL_ITEM_RE.exec(line);
    if (olFirst) {
      const start = Math.max(1, Number.parseInt(olFirst[1], 10) || 1);
      const items: string[] = [];
      while (i < lines.length) {
        const match = OL_ITEM_RE.exec(lines[i]);
        if (!match) break;
        items.push(match[2]);
        i += 1;
      }
      blocks.push({ type: "ol", start, items });
      continue;
    }

    // Paragraph (preserve internal line breaks)
    const paragraphLines: string[] = [];
    while (i < lines.length && lines[i].trim() !== "") {
      if (paragraphLines.length > 0 && isBlockBoundary(lines[i])) {
        break;
      }
      paragraphLines.push(lines[i]);
      i += 1;
    }
    if (paragraphLines.length > 0) {
      blocks.push({ type: "paragraph", lines: paragraphLines });
    }
  }

  return blocks;
}

function findMatchingBracket(text: string, openIndex: number): number {
  let depth = 0;
  for (let i = openIndex; i < text.length; i += 1) {
    if (text[i] === "\\" && i + 1 < text.length) {
      i += 1;
      continue;
    }
    if (text[i] === "[") {
      depth += 1;
    } else if (text[i] === "]") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function findMatchingParen(text: string, openIndex: number): number {
  let depth = 0;
  for (let i = openIndex; i < text.length; i += 1) {
    if (text[i] === "\\" && i + 1 < text.length) {
      i += 1;
      continue;
    }
    if (text[i] === "(") {
      depth += 1;
    } else if (text[i] === ")") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function findClosingItalic(text: string, start: number): number {
  for (let i = start; i < text.length; i += 1) {
    if (text[i] === "\\" && i + 1 < text.length) {
      i += 1;
      continue;
    }
    if (text[i] === "*") {
      // Skip "**" so bold markers inside/adjacent aren't confused with single "*"
      if (text[i + 1] === "*") {
        i += 1;
        continue;
      }
      if (i > start && !/\s/.test(text[i - 1])) {
        return i;
      }
    }
  }
  return -1;
}

function parseInline(
  text: string,
  keyPrefix: string,
  depth = 0
): ReactNode[] {
  if (depth > 6) {
    return [text];
  }

  const nodes: ReactNode[] = [];
  let buffer = "";
  let tokenIndex = 0;
  let i = 0;

  const flushBuffer = () => {
    if (buffer) {
      nodes.push(buffer);
      buffer = "";
    }
  };

  while (i < text.length) {
    const ch = text[i];

    // Escaped markdown character
    if (ch === "\\" && i + 1 < text.length && ESCAPABLE_CHARS.has(text[i + 1])) {
      buffer += text[i + 1];
      i += 2;
      continue;
    }

    // Inline code: `code`
    if (ch === "`") {
      const end = text.indexOf("`", i + 1);
      if (end > i + 1) {
        flushBuffer();
        const codeText = text.slice(i + 1, end);
        nodes.push(
          <code
            key={`${keyPrefix}-code-${tokenIndex++}`}
            className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[0.875em] text-indigo-700 dark:bg-zinc-800/90 dark:text-indigo-300"
          >
            {codeText}
          </code>
        );
        i = end + 1;
        continue;
      }
    }

    // Link: [label](url)
    if (ch === "[") {
      const closeBracket = findMatchingBracket(text, i);
      if (closeBracket > i + 1 && text[closeBracket + 1] === "(") {
        const closeParen = findMatchingParen(text, closeBracket + 1);
        if (closeParen > closeBracket + 2) {
          const label = text.slice(i + 1, closeBracket);
          const rawUrl = text.slice(closeBracket + 2, closeParen);
          const safeUrl = sanitizeUrl(rawUrl);

          flushBuffer();
          const linkChildren = parseInline(
            label,
            `${keyPrefix}-link-${tokenIndex}`,
            depth + 1
          );

          if (safeUrl) {
            const isExternal = !safeUrl.startsWith("/");
            nodes.push(
              <a
                key={`${keyPrefix}-a-${tokenIndex++}`}
                href={safeUrl}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer nofollow" : undefined}
                className="font-medium text-indigo-600 underline decoration-indigo-300 underline-offset-2 transition hover:text-indigo-500 dark:text-indigo-400 dark:decoration-indigo-700 dark:hover:text-indigo-300"
              >
                {linkChildren}
              </a>
            );
          } else {
            // Neutralize unsafe URLs (e.g. javascript:, data:) into plain text
            nodes.push(
              <span key={`${keyPrefix}-unsafe-${tokenIndex++}`}>
                {linkChildren}
              </span>
            );
          }

          i = closeParen + 1;
          continue;
        }
      }
    }

    // Bold: **text**
    if (ch === "*" && text[i + 1] === "*") {
      let end = text.indexOf("**", i + 2);
      if (end > i + 2) {
        // Keep trailing single "*" inside bold when ending with "***"
        while (text[end + 2] === "*") {
          end += 1;
        }
        const inner = text.slice(i + 2, end);
        if (inner.trim().length > 0) {
          flushBuffer();
          nodes.push(
            <strong
              key={`${keyPrefix}-b-${tokenIndex++}`}
              className="font-semibold text-zinc-950 dark:text-zinc-50"
            >
              {parseInline(inner, `${keyPrefix}-b-${tokenIndex}`, depth + 1)}
            </strong>
          );
          i = end + 2;
          continue;
        }
      }
    }

    // Strikethrough: ~~text~~
    if (ch === "~" && text[i + 1] === "~") {
      const end = text.indexOf("~~", i + 2);
      if (end > i + 2) {
        const inner = text.slice(i + 2, end);
        if (inner.trim().length > 0) {
          flushBuffer();
          nodes.push(
            <del
              key={`${keyPrefix}-del-${tokenIndex++}`}
              className="text-zinc-400 line-through dark:text-zinc-500"
            >
              {parseInline(inner, `${keyPrefix}-del-${tokenIndex}`, depth + 1)}
            </del>
          );
          i = end + 2;
          continue;
        }
      }
    }

    // Italic: *text*
    if (ch === "*" && text[i + 1] !== "*" && i + 1 < text.length && !/\s/.test(text[i + 1])) {
      const end = findClosingItalic(text, i + 1);
      if (end > i + 1) {
        const inner = text.slice(i + 1, end);
        flushBuffer();
        nodes.push(
          <em
            key={`${keyPrefix}-em-${tokenIndex++}`}
            className="italic text-zinc-900 dark:text-zinc-100"
          >
            {parseInline(inner, `${keyPrefix}-em-${tokenIndex}`, depth + 1)}
          </em>
        );
        i = end + 1;
        continue;
      }
    }

    buffer += ch;
    i += 1;
  }

  flushBuffer();
  return nodes;
}

function renderLinesWithBreaks(lines: string[], keyPrefix: string): ReactNode[] {
  const result: ReactNode[] = [];
  lines.forEach((line, idx) => {
    if (idx > 0) {
      result.push(<br key={`${keyPrefix}-br-${idx}`} />);
    }
    result.push(...parseInline(line, `${keyPrefix}-l-${idx}`));
  });
  return result;
}

function renderBlocks(
  blocks: BlockNode[],
  keyPrefix: string,
  depth = 0
): ReactNode[] {
  return blocks.map((block, index) => {
    const key = `${keyPrefix}-blk-${index}`;

    switch (block.type) {
      case "heading": {
        const children = parseInline(block.text, `${key}-h`);
        if (block.level === 1) {
          return (
            <h1
              key={key}
              className="border-b border-zinc-200/80 pb-1.5 text-xl font-bold tracking-tight text-zinc-950 dark:border-zinc-800 dark:text-zinc-50"
            >
              {children}
            </h1>
          );
        }
        if (block.level === 2) {
          return (
            <h2
              key={key}
              className="pt-1 text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
            >
              {children}
            </h2>
          );
        }
        return (
          <h3
            key={key}
            className="pt-0.5 text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {children}
          </h3>
        );
      }

      case "code": {
        const langLabel = block.lang.trim() || "code";
        return (
          <div
            key={key}
            className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-xs dark:border-zinc-700/80"
          >
            <div className="flex items-center justify-between border-b border-zinc-800/90 bg-zinc-900/90 px-3.5 py-1.5">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                {langLabel}
              </span>
            </div>
            <pre className="overflow-x-auto px-4 py-3 font-mono text-[13px] leading-relaxed text-zinc-100">
              <code>{block.code}</code>
            </pre>
          </div>
        );
      }

      case "blockquote": {
        const innerContent =
          depth < 4 ? (
            renderBlocks(
              parseBlocks(block.lines.join("\n")),
              `${key}-q`,
              depth + 1
            )
          ) : (
            <p>{renderLinesWithBreaks(block.lines, `${key}-qf`)}</p>
          );
        return (
          <blockquote
            key={key}
            className="space-y-2 rounded-r-lg border-l-4 border-indigo-400/80 bg-indigo-50/50 py-2 pr-3 pl-4 text-zinc-700 dark:border-indigo-500/70 dark:bg-indigo-950/30 dark:text-zinc-300"
          >
            {innerContent}
          </blockquote>
        );
      }

      case "ul":
        return (
          <ul
            key={key}
            className="list-disc space-y-1.5 pl-5 marker:text-zinc-400 dark:marker:text-zinc-500"
          >
            {block.items.map((item, itemIdx) => (
              <li key={`${key}-li-${itemIdx}`}>
                {parseInline(item, `${key}-li-${itemIdx}`)}
              </li>
            ))}
          </ul>
        );

      case "ol":
        return (
          <ol
            key={key}
            start={block.start > 1 ? block.start : undefined}
            className="list-decimal space-y-1.5 pl-5 marker:text-zinc-500 dark:marker:text-zinc-400"
          >
            {block.items.map((item, itemIdx) => (
              <li key={`${key}-li-${itemIdx}`}>
                {parseInline(item, `${key}-li-${itemIdx}`)}
              </li>
            ))}
          </ol>
        );

      case "hr":
        return (
          <hr
            key={key}
            className="my-4 border-zinc-200 dark:border-zinc-800"
          />
        );

      case "paragraph":
        return (
          <p key={key}>{renderLinesWithBreaks(block.lines, `${key}-p`)}</p>
        );
    }
  });
}

export function MarkdownContent({ content, className }: MarkdownContentProps) {
  if (!content.trim()) {
    return null;
  }

  const blocks = parseBlocks(content);
  const rootClassName = className
    ? `space-y-3 break-words leading-relaxed text-zinc-800 dark:text-zinc-200 ${className}`
    : "space-y-3 break-words leading-relaxed text-zinc-800 dark:text-zinc-200";

  return <div className={rootClassName}>{renderBlocks(blocks, "md")}</div>;
}
