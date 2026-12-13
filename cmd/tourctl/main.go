// Command tourctl validates the tour content and checks its pvtr commands
// against a pinned CLI binary.
package main

import (
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"net/http"
	"os"
	"sort"
	"strings"
	"time"

	"github.com/privateerproj/tour-of-privateer/internal/tour"
)

const usageText = `tourctl is the content harness for the Tour of Privateer.

Usage:
  tourctl validate [-content content] [-stale-after days] [-max-words n]
  tourctl commands [-content content]
  tourctl stats    [-content content] [-json]
  tourctl versions [-content content] [-json] [-timeout 10s] [-exit-code]
  tourctl check    [-content content] -pvtr ./bin/pvtr [-timeout 15s]
  tourctl version

validate   check the manifest, frontmatter, directives, links and budgets
commands   list every pvtr invocation found in the content
stats      measure steps, minutes, words, directives and commands
versions   compare the pinned pvtr and SDK versions with GitHub releases
check      validate, then prove every pvtr subcommand exists in the binary
`

func main() {
	os.Exit(run(os.Args[1:], os.Stdout, os.Stderr))
}

func run(args []string, stdout, stderr io.Writer) int {
	if len(args) == 0 {
		fmt.Fprint(stderr, usageText)
		return 2
	}

	switch args[0] {
	case "validate":
		return runValidate(args[1:], stdout, stderr)
	case "commands":
		return runCommands(args[1:], stdout, stderr)
	case "stats":
		return runStats(args[1:], stdout, stderr)
	case "versions":
		return runVersions(args[1:], stdout, stderr)
	case "check":
		return runCheck(args[1:], stdout, stderr)
	case "version":
		fmt.Fprintln(stdout, "tourctl 0.1.0")
		return 0
	case "help", "-h", "--help":
		fmt.Fprint(stdout, usageText)
		return 0
	default:
		fmt.Fprintf(stderr, "tourctl: unknown command %q\n\n%s", args[0], usageText)
		return 2
	}
}

func runValidate(args []string, stdout, stderr io.Writer) int {
	flags := flag.NewFlagSet("validate", flag.ContinueOnError)
	flags.SetOutput(stderr)
	content := flags.String("content", "content", "content directory")
	staleAfter := flags.Int("stale-after", 0, "warn after this many days (0 uses tour.yaml)")
	maxWords := flags.Int("max-words", 0, "warn over this many words per step (0 uses tour.yaml)")
	if err := flags.Parse(args); err != nil {
		if err == flag.ErrHelp {
			return 0
		}
		return 2
	}

	loaded, err := tour.Load(*content)
	if err != nil {
		fmt.Fprintf(stderr, "tourctl: %v\n", err)
		return 1
	}

	days := *staleAfter
	if days == 0 {
		days = loaded.Manifest.StaleAfterDays
	}
	words := *maxWords
	if words == 0 {
		words = loaded.Manifest.MaxStepWords
	}
	issues := tour.Validate(loaded, tour.ValidateOptions{StaleAfterDays: days, MaxWords: words, Now: time.Now()})
	return report(stdout, loaded, issues)
}

func runCommands(args []string, stdout, stderr io.Writer) int {
	flags := flag.NewFlagSet("commands", flag.ContinueOnError)
	flags.SetOutput(stderr)
	content := flags.String("content", "content", "content directory")
	if err := flags.Parse(args); err != nil {
		if err == flag.ErrHelp {
			return 0
		}
		return 2
	}

	loaded, err := tour.Load(*content)
	if err != nil {
		fmt.Fprintf(stderr, "tourctl: %v\n", err)
		return 1
	}

	refs := tour.ExtractCommands(loaded)
	for _, ref := range refs {
		fmt.Fprintf(stdout, "%s\t%s\n", ref.Command, ref.Path)
	}
	fmt.Fprintf(stdout, "\n%d unique pvtr command(s)\n", len(refs))
	return 0
}

func runStats(args []string, stdout, stderr io.Writer) int {
	flags := flag.NewFlagSet("stats", flag.ContinueOnError)
	flags.SetOutput(stderr)
	content := flags.String("content", "content", "content directory")
	asJSON := flags.Bool("json", false, "print the report as JSON")
	if err := flags.Parse(args); err != nil {
		if err == flag.ErrHelp {
			return 0
		}
		return 2
	}

	loaded, err := tour.Load(*content)
	if err != nil {
		fmt.Fprintf(stderr, "tourctl: %v\n", err)
		return 1
	}
	stats := tour.ComputeStats(loaded)

	if *asJSON {
		encoder := json.NewEncoder(stdout)
		encoder.SetIndent("", "  ")
		if err := encoder.Encode(stats); err != nil {
			fmt.Fprintf(stderr, "tourctl: %v\n", err)
			return 1
		}
		return 0
	}

	fmt.Fprintf(stdout, "%d tracks, %d steps, %d minutes\n", stats.Tracks, stats.Steps, stats.Minutes)
	fmt.Fprintf(stdout, "words: %d total · mean %d · max %d\n", stats.Words, stats.MeanWords, stats.MaxWords)
	fmt.Fprintf(stdout, "pvtr commands: %d unique\n", stats.UniqueCommands)
	fmt.Fprintf(stdout, "directives: %s\n", formatCounts(stats.Directives))
	fmt.Fprintln(stdout, "by track:")
	for _, track := range stats.ByTrack {
		fmt.Fprintf(stdout, "  %-14s %2d steps  %3d min  %4d words\n", track.ID, track.Steps, track.Minutes, track.Words)
	}

	sort.SliceStable(stats.ByStep, func(i, j int) bool { return stats.ByStep[i].Words > stats.ByStep[j].Words })
	fmt.Fprintln(stdout, "longest steps:")
	for index, step := range stats.ByStep {
		if index == 5 {
			break
		}
		fmt.Fprintf(stdout, "  %4d  %s\n", step.Words, step.ID)
	}
	return 0
}

func runVersions(args []string, stdout, stderr io.Writer) int {
	flags := flag.NewFlagSet("versions", flag.ContinueOnError)
	flags.SetOutput(stderr)
	content := flags.String("content", "content", "content directory")
	asJSON := flags.Bool("json", false, "print the report as JSON")
	timeout := flags.Duration("timeout", 10*time.Second, "timeout for the whole check")
	exitCode := flags.Bool("exit-code", false, "exit 1 when an update is available or a check fails")
	if err := flags.Parse(args); err != nil {
		if err == flag.ErrHelp {
			return 0
		}
		return 2
	}

	loaded, err := tour.Load(*content)
	if err != nil {
		fmt.Fprintf(stderr, "tourctl: %v\n", err)
		return 1
	}

	ctx, cancel := context.WithTimeout(context.Background(), *timeout)
	defer cancel()
	statuses := tour.CheckVersions(ctx, &http.Client{Timeout: *timeout}, loaded.Manifest, "")

	if *asJSON {
		encoder := json.NewEncoder(stdout)
		encoder.SetIndent("", "  ")
		if err := encoder.Encode(statuses); err != nil {
			fmt.Fprintf(stderr, "tourctl: %v\n", err)
			return 1
		}
	} else {
		for _, status := range statuses {
			switch {
			case status.Error != "":
				fmt.Fprintf(stdout, "%-4s pinned %-9s latest %-9s error: %s\n", status.Project, status.Pinned, "?", status.Error)
			case status.Update:
				fmt.Fprintf(stdout, "%-4s pinned %-9s latest %-9s update available\n", status.Project, status.Pinned, status.Latest)
			default:
				fmt.Fprintf(stdout, "%-4s pinned %-9s latest %-9s up to date\n", status.Project, status.Pinned, status.Latest)
			}
		}
	}

	if *exitCode {
		for _, status := range statuses {
			if status.Update || status.Error != "" {
				return 1
			}
		}
	}
	return 0
}

func runCheck(args []string, stdout, stderr io.Writer) int {
	flags := flag.NewFlagSet("check", flag.ContinueOnError)
	flags.SetOutput(stderr)
	content := flags.String("content", "content", "content directory")
	pvtr := flags.String("pvtr", "", "path to the pinned pvtr binary (required)")
	timeout := flags.Duration("timeout", 15*time.Second, "timeout for each --help call")
	staleAfter := flags.Int("stale-after", 0, "warn after this many days (0 uses tour.yaml)")
	if err := flags.Parse(args); err != nil {
		if err == flag.ErrHelp {
			return 0
		}
		return 2
	}
	if *pvtr == "" {
		fmt.Fprintln(stderr, "tourctl check: -pvtr is required")
		return 2
	}

	loaded, err := tour.Load(*content)
	if err != nil {
		fmt.Fprintf(stderr, "tourctl: %v\n", err)
		return 1
	}

	days := *staleAfter
	if days == 0 {
		days = loaded.Manifest.StaleAfterDays
	}
	issues := tour.Validate(loaded, tour.ValidateOptions{
		StaleAfterDays: days,
		MaxWords:       loaded.Manifest.MaxStepWords,
		Now:            time.Now(),
	})
	refs := tour.ExtractCommands(loaded)
	issues = append(issues, tour.CheckCommands(context.Background(), *pvtr, refs, *timeout)...)
	return report(stdout, loaded, issues)
}

func report(stdout io.Writer, loaded *tour.Tour, issues []tour.Issue) int {
	errors, warnings := 0, 0
	for _, issue := range issues {
		fmt.Fprintln(stdout, issue.String())
		if issue.Severity == tour.Error {
			errors++
		} else {
			warnings++
		}
	}

	if errors > 0 {
		fmt.Fprintf(stdout, "\n%d error(s), %d warning(s) across %d steps\n", errors, warnings, len(loaded.Steps))
		return 1
	}
	fmt.Fprintf(stdout, "content OK: %d tracks, %d steps, %d warning(s)\n", len(loaded.Manifest.Tracks), len(loaded.Steps), warnings)
	return 0
}

func formatCounts(counts map[string]int) string {
	keys := make([]string, 0, len(counts))
	for key := range counts {
		keys = append(keys, key)
	}
	sort.Strings(keys)

	parts := make([]string, 0, len(keys))
	for _, key := range keys {
		parts = append(parts, fmt.Sprintf("%s %d", key, counts[key]))
	}
	return strings.Join(parts, " · ")
}
