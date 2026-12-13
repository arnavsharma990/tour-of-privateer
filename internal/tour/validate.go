package tour

import (
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"
)

// Severity is how much an issue matters. Errors fail `tourctl validate`;
// warnings are printed but do not fail it.
type Severity int

const (
	Warning Severity = iota
	Error
)

func (s Severity) String() string {
	if s == Error {
		return "error"
	}
	return "warning"
}

// Issue is one problem found in the content.
type Issue struct {
	Path     string
	Severity Severity
	Message  string
}

func (i Issue) String() string {
	if i.Path == "" {
		return fmt.Sprintf("%s: %s", i.Severity, i.Message)
	}
	return fmt.Sprintf("%s: %s: %s", i.Path, i.Severity, i.Message)
}

// ValidateOptions controls the checks that depend on the calendar or budget.
type ValidateOptions struct {
	StaleAfterDays int
	MaxWords       int
	Now            time.Time
}

var (
	directiveOpen  = regexp.MustCompile(`^:::([a-z][a-z0-9-]*)(?:\{.*\})?\s*$`)
	directiveClose = regexp.MustCompile(`^:::\s*$`)
	quizOption     = regexp.MustCompile(`^([-+])\s+\S`)
	checkpointItem = regexp.MustCompile(`^[-*]\s+\S`)
	linkTarget     = regexp.MustCompile(`\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)`)
	exerciseAnswer = regexp.MustCompile(`answer\s*=\s*"([^"]*\S[^"]*)"`)
)

var knownDirectives = map[string]bool{
	"terminal":   true,
	"quiz":       true,
	"callout":    true,
	"checkpoint": true,
	"exercise":   true,
}

// Validate checks the manifest and every loaded step. It returns every issue
// it finds instead of stopping at the first one.
func Validate(t *Tour, opts ValidateOptions) []Issue {
	var issues []Issue
	add := func(path string, severity Severity, format string, args ...any) {
		issues = append(issues, Issue{Path: path, Severity: severity, Message: fmt.Sprintf(format, args...)})
	}

	if t.Manifest.Schema != 1 {
		add("tour.yaml", Error, "unsupported schema %d (want 1)", t.Manifest.Schema)
	}
	if strings.TrimSpace(t.Manifest.Title) == "" {
		add("tour.yaml", Error, "title is required")
	}
	if strings.TrimSpace(t.Manifest.Tagline) == "" {
		add("tour.yaml", Error, "tagline is required")
	}
	for _, key := range []string{"pvtr", "sdk"} {
		if t.Manifest.Versions[key] == "" {
			add("tour.yaml", Error, "versions.%s is required", key)
		}
	}

	seenTracks := map[string]bool{}
	for _, track := range t.Manifest.Tracks {
		if track.ID == "" || track.Dir == "" || track.Title == "" {
			add("tour.yaml", Error, "every track needs id, title and dir")
			continue
		}
		if seenTracks[track.ID] {
			add("tour.yaml", Error, "duplicate track id %q", track.ID)
		}
		seenTracks[track.ID] = true
	}

	perTrack := map[string]int{}
	seenSteps := map[string]string{}
	for _, step := range t.Steps {
		perTrack[step.Track.ID]++

		if step.Meta.ID == "" {
			add(step.Path, Error, "step id is required")
		} else if previous, exists := seenSteps[step.Meta.ID]; exists {
			add(step.Path, Error, "duplicate step id %q (already used by %s)", step.Meta.ID, previous)
		} else {
			seenSteps[step.Meta.ID] = step.Path
		}
		if strings.TrimSpace(step.Meta.Title) == "" {
			add(step.Path, Error, "frontmatter is missing title")
		}
		if strings.TrimSpace(step.Meta.Summary) == "" {
			add(step.Path, Error, "frontmatter is missing summary")
		}
		if step.Meta.Minutes <= 0 {
			add(step.Path, Error, "frontmatter needs a positive minutes")
		} else if step.Meta.Minutes > 30 {
			add(step.Path, Warning, "minutes %d is long for one bite-sized step", step.Meta.Minutes)
		}
		if strings.TrimSpace(step.Body) == "" {
			add(step.Path, Error, "step body is empty")
		}
		if opts.MaxWords > 0 {
			if words := CountWords(step.Body); words > opts.MaxWords {
				add(step.Path, Warning, "step is %d words, over the %d-word bite-size budget", words, opts.MaxWords)
			}
		}

		verified := parseDate(step.LastVerified)
		if step.LastVerified == "" {
			add(step.Path, Error, "frontmatter is missing last-verified")
		} else if verified.IsZero() {
			add(step.Path, Error, "last-verified %q is not a YYYY-MM-DD date", step.LastVerified)
		} else if opts.StaleAfterDays > 0 {
			now := opts.Now
			if now.IsZero() {
				now = time.Now()
			}
			if now.Sub(verified) > time.Duration(opts.StaleAfterDays)*24*time.Hour {
				add(step.Path, Warning, "last verified %s, more than %d days ago", step.LastVerified, opts.StaleAfterDays)
			}
		}

		for key := range step.Meta.VerifiedAgainst {
			if _, known := t.Manifest.Versions[key]; !known {
				add(step.Path, Warning, "verified-against names %q, which tour.yaml does not pin", key)
			}
		}

		validateBody(step, add)
		validateLinks(step, add)
	}

	for _, track := range t.Manifest.Tracks {
		if perTrack[track.ID] == 0 {
			add(filepath.Join(t.Dir, track.Dir), Error, "track has no steps")
		}
	}

	return issues
}

type directiveBlock struct {
	Name   string
	Body   string
	Header string
}

// scanDirectives returns every ::: block and any structural problems. Fenced
// code is opaque, so a ::: inside a sample never opens a block.
func scanDirectives(markdown string) ([]directiveBlock, []string) {
	lines := strings.Split(markdown, "\n")
	var blocks []directiveBlock
	var problems []string
	var fence string

	for index := 0; index < len(lines); index++ {
		line := lines[index]
		if marker := fenceMarker(line); marker != "" {
			if fence == "" {
				fence = marker
			} else if fence == marker {
				fence = ""
			}
			continue
		}
		if fence != "" {
			continue
		}

		match := directiveOpen.FindStringSubmatch(line)
		if match == nil {
			continue
		}

		name := match[1]
		start := index + 1
		innerFence := ""
		closed := false
		for index = start; index < len(lines); index++ {
			current := lines[index]
			if marker := fenceMarker(current); marker != "" {
				if innerFence == "" {
					innerFence = marker
				} else if innerFence == marker {
					innerFence = ""
				}
				continue
			}
			if innerFence == "" && directiveClose.MatchString(current) {
				closed = true
				break
			}
		}
		if !closed {
			problems = append(problems, fmt.Sprintf("unclosed directive :::%s", name))
			return blocks, problems
		}
		blocks = append(blocks, directiveBlock{
			Name:   name,
			Body:   strings.Join(lines[start:index], "\n"),
			Header: line,
		})
	}

	if fence != "" {
		problems = append(problems, "unclosed code fence")
	}
	return blocks, problems
}

func validateBody(step Step, add func(string, Severity, string, ...any)) {
	blocks, problems := scanDirectives(step.Body)
	for _, problem := range problems {
		add(step.Path, Error, "%s", problem)
	}

	for _, block := range blocks {
		if !knownDirectives[block.Name] {
			add(step.Path, Error, "unknown directive :::%s", block.Name)
			continue
		}

		switch block.Name {
		case "terminal":
			count := 0
			for _, line := range strings.Split(block.Body, "\n") {
				if strings.HasPrefix(line, "$ ") {
					count++
				}
			}
			if count == 0 {
				add(step.Path, Error, "a terminal needs at least one `$ command`")
			}
		case "quiz":
			options, correct := 0, 0
			for _, line := range strings.Split(block.Body, "\n") {
				if match := quizOption.FindStringSubmatch(line); match != nil {
					options++
					if match[1] == "+" {
						correct++
					}
				}
			}
			if options < 2 {
				add(step.Path, Error, "a quiz needs at least two options")
			}
			if correct != 1 {
				add(step.Path, Error, "a quiz needs exactly one option marked with `+` (found %d)", correct)
			}
		case "checkpoint":
			count := 0
			for _, line := range strings.Split(block.Body, "\n") {
				if checkpointItem.MatchString(line) {
					count++
				}
			}
			if count == 0 {
				add(step.Path, Error, "a checkpoint needs at least one `- item`")
			}
		case "exercise":
			if !exerciseAnswer.MatchString(block.Header) {
				add(step.Path, Error, `an exercise needs answer="..."`)
			}
		}
	}
}

func validateLinks(step Step, add func(string, Severity, string, ...any)) {
	for _, match := range linkTarget.FindAllStringSubmatch(step.Body, -1) {
		target := match[1]
		if isExternalLink(target) {
			continue
		}
		clean := strings.SplitN(strings.SplitN(target, "#", 2)[0], "?", 2)[0]
		if clean == "" || strings.HasPrefix(clean, "/") {
			continue
		}
		resolved := filepath.Join(filepath.Dir(step.Path), clean)
		if _, err := os.Stat(resolved); err != nil {
			add(step.Path, Error, "local link target %q does not exist", target)
		}
	}
}

func isExternalLink(target string) bool {
	for _, prefix := range []string{"http://", "https://", "mailto:", "tel:", "#", "data:"} {
		if strings.HasPrefix(target, prefix) {
			return true
		}
	}
	return false
}

func fenceMarker(line string) string {
	trimmed := strings.TrimLeft(line, " \t")
	if strings.HasPrefix(trimmed, "```") {
		return "`"
	}
	if strings.HasPrefix(trimmed, "~~~") {
		return "~"
	}
	return ""
}

func parseDate(value string) time.Time {
	date, err := time.Parse("2006-01-02", value)
	if err != nil {
		return time.Time{}
	}
	return date
}
