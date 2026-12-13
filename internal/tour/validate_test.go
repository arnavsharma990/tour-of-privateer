package tour

import (
	"strings"
	"testing"
	"time"
)

func validTour() *Tour {
	return &Tour{
		Dir: "content",
		Manifest: Manifest{
			Schema:   1,
			Title:    "Test tour",
			Tagline:  "A tiny tour",
			Versions: map[string]string{"pvtr": "v0.25.0", "sdk": "v1.36.0"},
			Tracks: []TrackMeta{
				{ID: "basics", Title: "Basics", Dir: "01-basics"},
			},
		},
		Steps: []Step{
			{
				Path:  "content/01-basics/01-hello.md",
				Track: TrackMeta{ID: "basics", Title: "Basics", Dir: "01-basics"},
				Meta: Frontmatter{
					ID:           "hello",
					Title:        "Hello",
					Summary:      "The first step",
					Minutes:      3,
					LastVerified: "2026-12-13",
				},
				LastVerified: "2026-12-13",
				Body: `Run this:

` + "```bash\n$ pvtr version\n```\n\n" + `:::quiz{question="Pick"}
- one
+ two
:::`,
			},
		},
	}
}

func TestValidateAcceptsAGoodTour(t *testing.T) {
	issues := Validate(validTour(), ValidateOptions{Now: time.Date(2026, 12, 13, 0, 0, 0, 0, time.UTC)})
	if len(issues) != 0 {
		t.Fatalf("unexpected issues: %v", issues)
	}
}

func TestValidateFindsDuplicateIDs(t *testing.T) {
	tour := validTour()
	second := tour.Steps[0]
	second.Path = "content/01-basics/02-hello.md"
	tour.Steps = append(tour.Steps, second)

	issues := Validate(tour, ValidateOptions{})
	if !hasIssue(issues, "duplicate step id") {
		t.Fatalf("expected a duplicate id issue, got %v", issues)
	}
}

func TestValidateFindsBadQuiz(t *testing.T) {
	tour := validTour()
	tour.Steps[0].Body = ":::quiz{question=\"Pick\"}\n+ one\n+ two\n:::"

	issues := Validate(tour, ValidateOptions{})
	if !hasIssue(issues, "exactly one option") {
		t.Fatalf("expected a quiz issue, got %v", issues)
	}
}

func TestValidateFindsUnclosedDirective(t *testing.T) {
	tour := validTour()
	tour.Steps[0].Body = ":::terminal\n$ pvtr version"

	issues := Validate(tour, ValidateOptions{})
	if !hasIssue(issues, "unclosed directive") {
		t.Fatalf("expected an unclosed directive issue, got %v", issues)
	}
}

func TestValidateFindsBrokenLocalLink(t *testing.T) {
	tour := validTour()
	tour.Steps[0].Body = "See [the catalog](./missing.yaml)."

	issues := Validate(tour, ValidateOptions{})
	if !hasIssue(issues, "does not exist") {
		t.Fatalf("expected a link issue, got %v", issues)
	}
}

func TestValidateWarnsWhenStale(t *testing.T) {
	tour := validTour()
	issues := Validate(tour, ValidateOptions{
		StaleAfterDays: 30,
		Now:            time.Date(2027, 6, 1, 0, 0, 0, 0, time.UTC),
	})
	if !hasIssue(issues, "more than 30 days ago") {
		t.Fatalf("expected a stale warning, got %v", issues)
	}
}

func TestValidateWarnsOverWordBudget(t *testing.T) {
	tour := validTour()
	tour.Steps[0].Body = "one two three four five six"

	issues := Validate(tour, ValidateOptions{MaxWords: 5})
	if !hasIssue(issues, "bite-size budget") {
		t.Fatalf("expected a word budget warning, got %v", issues)
	}
}

func TestValidateExerciseNeedsAnswer(t *testing.T) {
	tour := validTour()
	tour.Steps[0].Body = ":::exercise\nDo it.\n:::"

	issues := Validate(tour, ValidateOptions{})
	if !hasIssue(issues, "needs answer") {
		t.Fatalf("expected an exercise answer issue, got %v", issues)
	}
}

func TestValidateAcceptsExercise(t *testing.T) {
	tour := validTour()
	tour.Steps[0].Body = ":::exercise{answer=\"pvtr version\"}\nDo it.\n:::"

	if issues := Validate(tour, ValidateOptions{}); len(issues) != 0 {
		t.Fatalf("unexpected issues: %v", issues)
	}
}

func TestValidateFindsEmptyTerminal(t *testing.T) {
	tour := validTour()
	tour.Steps[0].Body = ":::terminal{title=\"Nope\"}\nno prompt here\n:::"

	issues := Validate(tour, ValidateOptions{})
	if !hasIssue(issues, "at least one") {
		t.Fatalf("expected a terminal issue, got %v", issues)
	}
}

func hasIssue(issues []Issue, substring string) bool {
	for _, issue := range issues {
		if strings.Contains(issue.Message, substring) {
			return true
		}
	}
	return false
}
