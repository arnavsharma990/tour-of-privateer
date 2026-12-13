/**
 * The tour data model.
 *
 * Content is authored as Markdown and compiled to this shape at build time by
 * `buildTour.ts`. The web app only ever sees this serializable structure, so a
 * different renderer (docs site, embed, CLI) can consume the same output.
 */

export type CalloutTone = "note" | "tip" | "warning" | "danger";

export interface TerminalCommand {
  /** Empty for a banner or prelude that has no prompt. */
  command: string;
  output: string[];
}

export type Block =
  | { type: "markdown"; html: string }
  | { type: "terminal"; title?: string; commands: TerminalCommand[] }
  | {
      type: "quiz";
      key: string;
      questionHtml: string;
      options: Array<{ html: string; correct: boolean }>;
      explanationHtml?: string;
    }
  | { type: "callout"; tone: CalloutTone; title?: string; html: string }
  | { type: "checkpoint"; items: string[] }
  | {
      type: "exercise";
      key: string;
      promptHtml: string;
      answers: string[];
      hintHtml?: string;
      successHtml?: string;
    };

export interface Step {
  id: string;
  title: string;
  summary: string;
  minutes: number;
  track: string;
  order: number;
  lastVerified?: string;
  verifiedAgainst: Record<string, string>;
  blocks: Block[];
}

export interface TrackMeta {
  id: string;
  title: string;
  short: string;
  description: string;
  dir: string;
}

export interface Track extends TrackMeta {
  steps: Step[];
}

export interface TourManifest {
  schema: number;
  title: string;
  tagline: string;
  description?: string;
  versions: Record<string, string>;
  staleAfterDays?: number;
  "max-step-words"?: number;
  tracks: TrackMeta[];
}

export interface Tour {
  manifest: TourManifest;
  tracks: Track[];
  steps: Step[];
  /** Token -> step ids, built at compile time for the command palette. */
  searchIndex: Record<string, string[]>;
}

export interface ProgressState {
  completed: string[];
  checkpoints: Record<string, boolean[]>;
  quizzes: Record<string, number>;
  exercises: Record<string, boolean>;
  notes: Record<string, string>;
}
