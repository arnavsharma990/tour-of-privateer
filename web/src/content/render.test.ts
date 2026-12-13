import { describe, expect, it } from "vitest";
import { parseAttributes, parseTerminal, renderBlocks, splitSegments } from "./render";

describe("parseAttributes", () => {
  it("reads quoted pairs and unescapes values", () => {
    expect(parseAttributes('type="tip" title="Say \\"hi\\""')).toEqual({
      type: "tip",
      title: 'Say "hi"',
    });
  });

  it("ignores bare words", () => {
    expect(parseAttributes("type=tip")).toEqual({});
  });
});

describe("splitSegments", () => {
  it("does not open a directive inside a fence", () => {
    const source = [
      "```bash",
      "echo :::terminal",
      "```",
      ':::callout{type="tip"}',
      "Hello",
      ":::",
    ].join("\n");
    const segments = splitSegments(source);
    const directives = segments.filter((segment) => segment.kind === "directive");
    expect(directives).toHaveLength(1);
    expect(directives[0]).toMatchObject({ name: "callout", body: "Hello" });
  });

  it("throws on an unclosed directive", () => {
    expect(() => splitSegments(":::terminal\n$ pvtr version")).toThrow(/unclosed directive/);
  });
});

describe("parseTerminal", () => {
  it("groups output under the command that produced it", () => {
    const commands = parseTerminal("$ pvtr version\nv0.25.0\n\n$ pvtr env\nBinary: /usr/bin/pvtr");
    expect(commands).toHaveLength(2);
    expect(commands[0]).toEqual({ command: "pvtr version", output: ["v0.25.0"] });
    expect(commands[1].output).toEqual(["Binary: /usr/bin/pvtr"]);
  });

  it("joins a line continuation into one command", () => {
    const commands = parseTerminal("$ pvtr generate-plugin \\\n  -p catalog.yaml\nGenerated");
    expect(commands).toHaveLength(1);
    expect(commands[0].command.replace(/\\/g, "").replace(/\s+/g, " ").trim()).toBe(
      "pvtr generate-plugin -p catalog.yaml",
    );
    expect(commands[0].output).toEqual(["Generated"]);
  });
});

describe("renderBlocks", () => {
  it("renders a terminal, a callout and a quiz", () => {
    const blocks = renderBlocks(
      [
        ':::terminal{title="Hello"}',
        "$ pvtr version",
        "v0.25.0",
        ":::",
        ':::callout{type="tip" title="Note"}',
        "Use **pins**.",
        ":::",
        ':::quiz{question="Which one?"}',
        "- wrong",
        "+ right",
        "---",
        "Because.",
        ":::",
      ].join("\n"),
    );

    expect(blocks.map((block) => block.type)).toEqual(["terminal", "callout", "quiz"]);
    const quiz = blocks[2];
    if (quiz.type !== "quiz") throw new Error("expected a quiz");
    expect(quiz.options.filter((option) => option.correct)).toHaveLength(1);
    expect(quiz.key).toMatch(/^[a-z0-9]+$/);
    expect(quiz.explanationHtml).toContain("Because");
  });

  it("renders an exercise with answer alternatives", () => {
    const blocks = renderBlocks(
      ':::exercise{answer="pvtr version || pvtr --version" hint="Try `pvtr`"}\nRun it.\n---\nIt prints the version.\n:::',
    );
    const exercise = blocks[0];
    if (exercise.type !== "exercise") throw new Error("expected an exercise");

    expect(exercise.answers).toEqual(["pvtr version", "pvtr --version"]);
    expect(exercise.hintHtml).toContain("pvtr");
    expect(exercise.successHtml).toContain("prints the version");
    expect(exercise.key).toMatch(/^[a-z0-9]+$/);
  });

  it("rejects an exercise without an answer", () => {
    expect(() => renderBlocks(":::exercise\nDo it.\n:::")).toThrow(/needs answer/);
  });

  it("rejects a quiz with no correct option", () => {
    expect(() =>
      renderBlocks(':::quiz{question="Pick"}\n- one\n- two\n:::'),
    ).toThrow(/exactly one/);
  });

  it("rejects an unknown directive", () => {
    expect(() => renderBlocks(":::sandbox\nhello\n:::")).toThrow(/unknown directive/);
  });
});
