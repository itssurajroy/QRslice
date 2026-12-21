import React from "react";
import { parseMarkdownLite } from "@/lib/site-settings";

/**
 * Renders admin-managed markdown-lite as React elements. Raw HTML in the
 * source is plain text here and React escapes it, so stored content can
 * never inject markup or scripts. Links are https-only (or site paths).
 */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\[[^\]]+\]\((?:https:\/\/|\/)[^)\s]+\))/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith("**")) {
      nodes.push(<strong key={`${keyPrefix}-${i++}`}>{token.slice(2, -2)}</strong>);
    } else {
      const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      const label = link?.[1];
      const href = link?.[2];
      if (label && href) {
        const external = href.startsWith("https://");
        nodes.push(
          <a
            key={`${keyPrefix}-${i++}`}
            href={href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="font-semibold text-[#4328D9] underline underline-offset-2"
          >
            {label}
          </a>,
        );
      } else {
        nodes.push(token);
      }
    }
    last = match.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function ContentRenderer({ markdown }: { markdown: string }) {
  const blocks = parseMarkdownLite(markdown);
  return (
    <div className="space-y-4 text-[15px] leading-relaxed text-[#2A2545]">
      {blocks.map((block, index) => {
        const key = `block-${index}`;
        switch (block.type) {
          case "h2":
            return (
              <h2 key={key} className="pt-4 text-xl font-extrabold tracking-tight text-[#17142B]">
                {renderInline(block.text, key)}
              </h2>
            );
          case "h3":
            return (
              <h3 key={key} className="pt-3 text-base font-bold text-[#17142B]">
                {renderInline(block.text, key)}
              </h3>
            );
          case "ul":
            return (
              <ul key={key} className="list-disc space-y-1.5 pl-6">
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-${itemIndex}`}>{renderInline(item, `${key}-${itemIndex}`)}</li>
                ))}
              </ul>
            );
          default:
            return <p key={key}>{renderInline(block.text, key)}</p>;
        }
      })}
    </div>
  );
}
