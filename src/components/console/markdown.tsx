import MarkdownBase, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";

type MarkdownProps = {
  /** Markdown source. Raw HTML is never rendered — only markdown syntax. */
  children: string | null | undefined;
  className?: string;
};

const components: Components = {
  // Headings stay inside the card hierarchy: markdown h1–h3 render as h3,
  // everything deeper as h4, so feedback never outranks a page heading.
  h1: ({ children }) => (
    <h3 className="font-heading text-base font-semibold">{children}</h3>
  ),
  h2: ({ children }) => (
    <h3 className="font-heading text-base font-semibold">{children}</h3>
  ),
  h3: ({ children }) => (
    <h4 className="font-heading text-base font-semibold">{children}</h4>
  ),
  h4: ({ children }) => (
    <h4 className="font-heading text-sm font-semibold">{children}</h4>
  ),
  h5: ({ children }) => (
    <h4 className="font-heading text-sm font-semibold">{children}</h4>
  ),
  h6: ({ children }) => (
    <h4 className="font-heading text-sm font-semibold">{children}</h4>
  ),
  p: ({ children }) => <p className="whitespace-pre-wrap">{children}</p>,
  ul: ({ children }) => (
    <ul className="list-disc space-y-1 pl-5 marker:text-muted-foreground">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal space-y-1 pl-5 marker:text-muted-foreground">{children}</ol>
  ),
  li: ({ children }) => <li className="whitespace-pre-wrap">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-border pl-3 text-muted-foreground">
      {children}
    </blockquote>
  ),
  a: ({ href, children }) => {
    const external = Boolean(href && /^(https?:|mailto:)/i.test(href));
    return (
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        className="font-medium text-primary underline underline-offset-4"
      >
        {children}
      </a>
    );
  },
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  del: ({ children }) => (
    <del className="text-muted-foreground line-through">{children}</del>
  ),
  hr: () => <hr className="border-border" />,
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-border px-2 py-1.5 font-medium">{children}</th>
  ),
  td: ({ children }) => (
    <td className="border-b border-border px-2 py-1.5 align-top">{children}</td>
  ),
  // Images are shown as links: markdown in feedback should not trigger
  // third-party requests or layout shifts.
  img: ({ src, alt }) =>
    typeof src === "string" && src ? (
      <a
        href={src}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-primary underline underline-offset-4"
      >
        {alt || src}
      </a>
    ) : null,
};

/**
 * Renders app-authored markdown (marker feedback, explanations, assessment
 * instructions) with the console's semantic tokens. Raw HTML is disabled by
 * react-markdown, so untrusted text is always escaped.
 */
export function Markdown({ children, className }: MarkdownProps) {
  const source = (children ?? "").trim();
  if (!source) return null;

  return (
    <div
      className={cn(
        "break-words text-sm leading-relaxed",
        "space-y-2",
        "[&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-muted [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-xs",
        "[&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:border [&_pre]:border-border [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-xs",
        className,
      )}
    >
      <MarkdownBase remarkPlugins={[remarkGfm]} components={components}>
        {source}
      </MarkdownBase>
    </div>
  );
}
