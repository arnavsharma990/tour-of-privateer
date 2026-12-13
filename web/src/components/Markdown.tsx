import { useEffect, useRef } from "react";

interface MarkdownProps {
  html: string;
  className?: string;
}

/**
 * Renders HTML produced at build time by markdown-it.
 *
 * The copy buttons are rendered as plain HTML inside the Markdown, so a single
 * delegated listener is cheaper than hydrating every code block.
 */
export function Markdown({ html, className }: MarkdownProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    let timer: number | undefined;
    const onClick = async (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const button = target.closest<HTMLButtonElement>("[data-copy]");
      if (!button) return;

      const code = button.closest(".codeblock")?.querySelector("code")?.textContent ?? "";
      try {
        await navigator.clipboard.writeText(code);
        button.textContent = "Copied";
      } catch {
        button.textContent = "Copy failed";
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        button.textContent = "Copy";
      }, 1500);
    };

    root.addEventListener("click", onClick);
    return () => {
      root.removeEventListener("click", onClick);
      window.clearTimeout(timer);
    };
  }, [html]);

  return <div ref={ref} className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
