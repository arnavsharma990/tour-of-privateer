package tour

import (
	"os"
	"path/filepath"
	"testing"
)

func writeTestFile(t *testing.T, path, content string) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(content), 0o644); err != nil {
		t.Fatal(err)
	}
}

func TestLoadReadsManifestAndSteps(t *testing.T) {
	dir := t.TempDir()
	writeTestFile(t, filepath.Join(dir, "tour.yaml"), `
schema: 1
title: Test tour
tagline: A tiny tour
versions:
  pvtr: v0.25.0
  sdk: v1.36.0
tracks:
  - id: basics
    title: Basics
    short: Basics
    description: Start here
    dir: 01-basics
`)
	writeTestFile(t, filepath.Join(dir, "01-basics", "01-hello.md"), `---
title: Hello
summary: The first step
minutes: 3
last-verified: 2026-12-13
---
Say hello.
`)

	loaded, err := Load(dir)
	if err != nil {
		t.Fatal(err)
	}
	if got := len(loaded.Steps); got != 1 {
		t.Fatalf("got %d steps, want 1", got)
	}
	step := loaded.Steps[0]
	if step.Meta.ID != "hello" {
		t.Errorf("id = %q, want hello", step.Meta.ID)
	}
	if step.LastVerified != "2026-12-13" {
		t.Errorf("last verified = %q", step.LastVerified)
	}
	if step.Track.ID != "basics" || step.Order != 0 {
		t.Errorf("track/order = %s/%d", step.Track.ID, step.Order)
	}
	if step.Body != "Say hello.\n" {
		t.Errorf("body = %q", step.Body)
	}
}

func TestParseDocumentRejectsUnterminatedFrontmatter(t *testing.T) {
	if _, _, err := parseDocument([]byte("---\ntitle: nope\n")); err == nil {
		t.Fatal("expected an error")
	}
}

func TestSlugFromFilename(t *testing.T) {
	for input, want := range map[string]string{
		"01-mental-model.md": "mental-model",
		"02_payload.md":      "payload",
		"publish.md":         "publish",
	} {
		if got := slugFromFilename(input); got != want {
			t.Errorf("slugFromFilename(%q) = %q, want %q", input, got, want)
		}
	}
}
