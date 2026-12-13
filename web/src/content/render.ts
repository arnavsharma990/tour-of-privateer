import hljs from "highlight.js";
import MarkdownIt from "markdown-it";
import type { Block, CalloutTone, TerminalCommand } from "./types";

export type MarkdownRenderer = InstanceType<typeof MarkdownIt>;

const OPEN_DIRECTIVE = /^:::([a-z][a-z0-9-]*)(?:\{(.*)\})?\s*$/;
const CLOSE_DIRECTIVE = /^:::\s*$/;
const CHECKPOINT_ITEM = /^[-*]\s+(.*)$/;
const QUIZ_OPTION = /^([-+])\s+(.*)$/;
const CALLOUT_TONES: CalloutTone[] = ["note", "tip", "warning", "danger"];

interface MarkdownSegment {
  kind: "markdown";
  text: string;
}

interface DirectiveSegment {
  kind: "directive";
  name: string;
  attrs: Record<string, string>;
  body: string;
}

type Segment = MarkdownSegment | DirectiveSegment;

function fenceMarker(line: string): string | null {
  const match = line.match(/^\s*(`{3,}|~{3,})/);
  return match ? match[1][0] : null;
}

/** Parse `key="value"` pairs from a directive header. */
export function parseAttributes(input: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([\w-]+)\s*=\s*"((?:[^"\\]|\\.)*)"/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(input)) !== null) {
    attrs[match[1]] = match[2]
      .replace(/\\"/g, '"')
      .replace(/\\n/g, "\n")
      .replace(/\\\\/g, "\\");
  }
  return attrs;
}

/**
 * Split Markdown into plain Markdown and `:::name{attrs}` blocks. Fenced code
 * is opaque, so a `:::` inside a code sample never opens a directive.
 */
export function splitSegments(source: string): Segment[] {
  const lines = source.split(/\r?\n/);
  const segments: Segment[] = [];
  let markdown: string[] = [];
  let fence: string | null = null;
  let index = 0;

  const flush = () => {
    if (markdown.length > 0) {
      segments.push({ kind: "markdown", text: markdown.join("\n") });
      markdown = [];
    }
  };

  while (index < lines.length) {
    const line = lines[index];
    const marker = fenceMarker(line);

    if (fence) {
      if (marker === fence) fence = null;
      markdown.push(line);
      index += 1;
      continue;
    }
    if (marker) {
      fence = marker;
      markdown.push(line);
      index += 1;
      continue;
    }

    const opening = line.match(OPEN_DIRECTIVE);
    if (!opening) {
      markdown.push(line);
      index += 1;
      continue;
    }

    flush();
    const name = opening[1];
    const attrs = parseAttributes(opening[2] ?? "");
    const body: string[] = [];
    let innerFence: string | null = null;
    let closed = false;
    index += 1;

    for (; index < lines.length; index += 1) {
      const current = lines[index];
      const currentMarker = fenceMarker(current);

      if (innerFence) {
        if (currentMarker === innerFence) innerFence = null;
        body.push(current);
        continue;
      }
      if (currentMarker) {
        innerFence = currentMarker;
        body.push(current);
        continue;
      }
      if (CLOSE_DIRECTIVE.test(current)) {
        closed = true;
        index += 1;
        break;
      }
      body.push(current);
    }

    if (!closed) {
      throw new Error(`unclosed directive :::${name}`);
    }

    segments.push({ kind: "directive", name, attrs, body: body.join("\n") });
  }

  flush();
  return segments;
}

function renderCodeFence(md: MarkdownRenderer) {
  return (tokens: any[], idx: number): string => {
    const token = tokens[idx];
    const info = token.info.trim().split(/\s+/)[0] ?? "";
    const lang = info || "text";
    const code = token.content;
    const highlighted =
      lang !== "text" && hljs.getLanguage(lang)
        ? hljs.highlight(code, { language: lang }).value
        : md.utils.escapeHtml(code);
    const label = md.utils.escapeHtml(lang);
    return [
      `<div class="codeblock" data-lang="${label}">`,
      `<div class="codeblock__bar"><span class="codeblock__lang">${label}</span>`,
      `<button type="button" class="codeblock__copy" data-copy aria-label="Copy code">Copy</button></div>`,
      `<pre class="codeblock__pre"><code class="hljs language-${label}">${highlighted}</code></pre>`,
      `</div>`,
    ].join("");
  };
}

export function createMarkdown(): MarkdownRenderer {
  const md = new MarkdownIt({
    html: false,
    linkify: true,
    typographer: true,
  });

  md.renderer.rules.fence = renderCodeFence(md);

  const defaultLinkOpen =
    md.renderer.rules.link_open ??
    ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));

  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const href = tokens[idx].attrGet("href") ?? "";
    if (/^https?:\/\//.test(String(href ?? ""))) {
      tokens[idx].attrSet("target", "_blank");
      tokens[idx].attrSet("rel", "noreferrer noopener");
    }
    return defaultLinkOpen(tokens, idx, options, env, self);
  };

  return md;
}

export function parseTerminal(body: string): TerminalCommand[] {
  const commands: TerminalCommand[] = [];
  let current: TerminalCommand | null = null;
  let continuation = false;
  const prelude: string[] = [];

  for (const line of body.split(/\r?\n/)) {
    if (continuation && current) {
      current.command = `${current.command} ${line.trim()}`;
      continuation = current.command.trimEnd().endsWith("\\");
      continue;
    }
    if (line.startsWith("$ ")) {
      if (current) commands.push(current);
      current = { command: line.slice(2).trim(), output: [] };
      continuation = current.command.endsWith("\\");
      continue;
    }
    if (current) {
      current.output.push(line);
    } else if (line.trim() !== "") {
      prelude.push(line);
    }
  }
  if (current) commands.push(current);

  for (const command of commands) {
    while (command.output.length > 0 && command.output[command.output.length - 1].trim() === "") {
      command.output.pop();
    }
  }

  if (prelude.length > 0) {
    commands.unshift({ command: "", output: prelude });
  }
  return commands;
}

/** FNV-1a, short and stable enough for a localStorage key. */
function stableKey(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

function parseQuiz(body: string, attrs: Record<string, string>, md: MarkdownRenderer): Block {
  const options: Array<{ html: string; correct: boolean }> = [];
  const explanation: string[] = [];
  let inExplanation = false;

  for (const line of body.split(/\r?\n/)) {
    if (!inExplanation && line.trim() === "---") {
      inExplanation = true;
      continue;
    }
    const option = line.match(QUIZ_OPTION);
    if (!inExplanation && option) {
      options.push({ html: md.renderInline(option[2].trim()), correct: option[1] === "+" });
      continue;
    }
    if (inExplanation) explanation.push(line);
  }

  if (options.length < 2) throw new Error("a quiz needs at least two options");
  if (options.filter((option) => option.correct).length !== 1) {
    throw new Error("a quiz needs exactly one option marked with `+`");
  }

  const questionHtml = md.renderInline(attrs.question ?? "");
  return {
    type: "quiz",
    // Stable across block reordering; changes when the question or its
    // options change, so an old saved answer is not applied to a new quiz.
    key: attrs.id || stableKey(questionHtml + "\n" + options.map((option) => option.html).join("\n")),
    questionHtml,
    options,
    explanationHtml: explanation.join("\n").trim() ? md.render(explanation.join("\n")) : undefined,
  };
}

function parseCallout(body: string, attrs: Record<string, string>, md: MarkdownRenderer): Block {
  const requested = (attrs.type ?? "note") as CalloutTone;
  const tone = CALLOUT_TONES.includes(requested) ? requested : "note";
  return { type: "callout", tone, title: attrs.title, html: md.render(body) };
}

function parseExercise(body: string, attrs: Record<string, string>, md: MarkdownRenderer): Block {
  const answers = (attrs.answer ?? "")
    .split("||")
    .map((answer) => answer.trim())
    .filter(Boolean);

  if (answers.length === 0) throw new Error("an exercise needs answer=\"...\"");

  const parts = body.split(/^---$/m);
  const prompt = parts.shift() ?? "";
  const explanation = parts.join("---").trim();
  const promptHtml = md.render(prompt);

  return {
    type: "exercise",
    key: attrs.id || stableKey(promptHtml + "\n" + answers.join("\n")),
    promptHtml,
    answers,
    hintHtml: attrs.hint ? md.renderInline(attrs.hint) : undefined,
    successHtml: explanation ? md.render(explanation) : undefined,
  };
}

function parseCheckpoint(body: string, md: MarkdownRenderer): Block {
  const items = body
    .split(/\r?\n/)
    .map((line) => line.match(CHECKPOINT_ITEM))
    .filter((match): match is RegExpMatchArray => match !== null)
    .map((match) => md.renderInline(match[1].trim()));

  if (items.length === 0) throw new Error("a checkpoint needs at least one `- item`");
  return { type: "checkpoint", items };
}

/** Compile a step body into renderable blocks. */
export function renderBlocks(source: string, md: MarkdownRenderer = createMarkdown()): Block[] {
  const blocks: Block[] = [];

  for (const segment of splitSegments(source)) {
    if (segment.kind === "markdown") {
      const html = md.render(segment.text);
      if (html.trim()) blocks.push({ type: "markdown", html });
      continue;
    }

    switch (segment.name) {
      case "terminal": {
        const commands = parseTerminal(segment.body);
        if (commands.length === 0) throw new Error("a terminal needs at least one `$ command`");
        blocks.push({ type: "terminal", title: segment.attrs.title, commands });
        break;
      }
      case "quiz":
        blocks.push(parseQuiz(segment.body, segment.attrs, md));
        break;
      case "callout":
        blocks.push(parseCallout(segment.body, segment.attrs, md));
        break;
      case "checkpoint":
        blocks.push(parseCheckpoint(segment.body, md));
        break;
      case "exercise":
        blocks.push(parseExercise(segment.body, segment.attrs, md));
        break;
      default:
        throw new Error(`unknown directive :::${segment.name}`);
    }
  }

  return blocks;
}
