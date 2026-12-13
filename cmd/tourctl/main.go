// Command tourctl validates the tour content and checks its pvtr commands
// against a pinned CLI binary.
package main

import (
	"context"
	"flag"
	"fmt"
	"io"
	"os"
	"time"

	"github.com/privateerproj/tour-of-privateer/internal/tour"
)

const usageText = `tourctl is the content harness for the Tour of Privateer.

Usage:
  tourctl validate [-content content] [-stale-after days]
  tourctl commands [-content content]
  tourctl check    [-content content] -pvtr ./bin/pvtr [-timeout 15s]
  tourctl version

validate   check the manifest, frontmatter, directives and local links
commands   list every pvtr invocation found in the content
check      validate, then run <pvtr> <subcommand> --help for every command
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
	issues := tour.Validate(loaded, tour.ValidateOptions{StaleAfterDays: days, Now: time.Now()})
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
	issues := tour.Validate(loaded, tour.ValidateOptions{StaleAfterDays: days, Now: time.Now()})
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
