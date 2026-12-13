package tour

import (
	"context"
	"fmt"
	"os/exec"
	"sort"
	"strings"
	"time"
)

// CommandRef is a pvtr invocation found in the content, with the step that
// contains it.
type CommandRef struct {
	Command string
	Path    string
}

var shellLanguages = map[string]bool{
	"":        true,
	"bash":    true,
	"sh":      true,
	"shell":   true,
	"console": true,
	"zsh":     true,
}

// ExtractCommands finds every pvtr command in terminal blocks and shell code
// fences, without duplicates. The result is sorted by command; Path is the
// first step that used it.
func ExtractCommands(t *Tour) []CommandRef {
	seen := map[string]bool{}
	var refs []CommandRef

	for _, step := range t.Steps {
		for _, command := range extractFromMarkdown(step.Body) {
			if seen[command] {
				continue
			}
			seen[command] = true
			refs = append(refs, CommandRef{Command: command, Path: step.Path})
		}
	}

	sort.SliceStable(refs, func(i, j int) bool { return refs[i].Command < refs[j].Command })
	return refs
}

func extractFromMarkdown(markdown string) []string {
	var commands []string
	var fenceLanguage string
	inFence := false

	for _, line := range strings.Split(markdown, "\n") {
		trimmed := strings.TrimSpace(line)
		if strings.HasPrefix(trimmed, "```") || strings.HasPrefix(trimmed, "~~~") {
			if inFence {
				inFence = false
				fenceLanguage = ""
			} else {
				inFence = true
				fenceLanguage = strings.TrimSpace(strings.TrimLeft(trimmed, "`~"))
				if fields := strings.Fields(fenceLanguage); len(fields) > 0 {
					fenceLanguage = fields[0]
				}
			}
			continue
		}

		if inFence && !shellLanguages[fenceLanguage] {
			continue
		}

		var candidate string
		switch {
		case strings.HasPrefix(trimmed, "$ "):
			candidate = trimmed
		case inFence && (strings.HasPrefix(trimmed, "pvtr ") || strings.HasPrefix(trimmed, "sudo pvtr ")):
			candidate = trimmed
		default:
			continue
		}

		if command := normalizeCommand(candidate); command != "" {
			commands = append(commands, command)
		}
	}
	return commands
}

func normalizeCommand(line string) string {
	line = strings.TrimSpace(line)
	line = strings.TrimPrefix(line, "$ ")
	line = strings.TrimSpace(strings.TrimPrefix(line, "sudo "))

	if index := strings.Index(line, " #"); index >= 0 {
		line = line[:index]
	}
	if index := strings.Index(line, "|"); index >= 0 {
		line = line[:index]
	}
	line = strings.TrimSpace(strings.TrimSuffix(strings.TrimSpace(line), "\\"))

	fields := strings.Fields(line)
	for index, field := range fields {
		if field == "pvtr" {
			fields = fields[index:]
			break
		}
	}
	if len(fields) == 0 || fields[0] != "pvtr" {
		return ""
	}
	return strings.Join(fields, " ")
}

// HelpArgs reduces a command to the subcommand path whose `--help` proves it
// exists. `pvtr run -l info` becomes `run --help`; `pvtr config validate`
// becomes `config validate --help`.
func HelpArgs(command string) []string {
	fields := strings.Fields(command)
	if len(fields) == 0 || fields[0] != "pvtr" {
		return nil
	}
	if len(fields) == 1 || strings.HasPrefix(fields[1], "-") {
		return []string{"--help"}
	}

	args := []string{fields[1]}
	if fields[1] == "config" && len(fields) > 2 && !strings.HasPrefix(fields[2], "-") {
		args = append(args, fields[2])
	}
	return append(args, "--help")
}

// CheckCommands proves every extracted command exists in the pinned binary.
//
// `--help` alone is not enough: pvtr may keep a hidden alias that accepts the
// name but does something else. So the first token (and a second-level
// subcommand) must also appear in the parent's "Available Commands" list.
func CheckCommands(ctx context.Context, binary string, refs []CommandRef, timeout time.Duration) []Issue {
	if timeout <= 0 {
		timeout = 15 * time.Second
	}

	var issues []Issue
	topLevel := listedCommands(ctx, binary, nil, timeout)
	secondLevel := map[string]map[string]bool{}

	for _, ref := range refs {
		args := HelpArgs(ref.Command)
		if len(args) == 0 {
			continue
		}

		if len(args) > 1 && len(topLevel) > 0 && !topLevel[args[0]] {
			issues = append(issues, Issue{
				Path:     ref.Path,
				Severity: Error,
				Message:  fmt.Sprintf("`%s`: %q is not listed by `%s --help` (hidden alias or removed command)", ref.Command, args[0], binary),
			})
			continue
		}

		if len(args) == 3 {
			if secondLevel[args[0]] == nil {
				secondLevel[args[0]] = listedCommands(ctx, binary, []string{args[0]}, timeout)
			}
			if available := secondLevel[args[0]]; len(available) > 0 && !available[args[1]] {
				issues = append(issues, Issue{
					Path:     ref.Path,
					Severity: Error,
					Message:  fmt.Sprintf("`%s`: %q is not listed by `%s %s --help`", ref.Command, args[1], binary, args[0]),
				})
				continue
			}
		}

		runCtx, cancel := context.WithTimeout(ctx, timeout)
		cmd := exec.CommandContext(runCtx, binary, args...)
		output, err := cmd.CombinedOutput()
		cancel()

		if err != nil {
			detail := firstLine(string(output))
			if detail != "" {
				detail = ": " + detail
			}
			issues = append(issues, Issue{
				Path:     ref.Path,
				Severity: Error,
				Message:  fmt.Sprintf("`%s` is not accepted by %s (%v)%s", ref.Command, binary, err, detail),
			})
		}
	}
	return issues
}

// listedCommands parses the "Available Commands" section of a help page.
func listedCommands(ctx context.Context, binary string, parent []string, timeout time.Duration) map[string]bool {
	runCtx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()

	args := append(append([]string{}, parent...), "--help")
	output, err := exec.CommandContext(runCtx, binary, args...).Output()
	if err != nil {
		return nil
	}
	return parseCommandList(string(output))
}

func parseCommandList(help string) map[string]bool {
	commands := map[string]bool{}
	inList := false

	for _, line := range strings.Split(help, "\n") {
		trimmed := strings.TrimSpace(line)
		if strings.HasPrefix(trimmed, "Available Commands:") {
			inList = true
			continue
		}
		if !inList {
			continue
		}
		if trimmed == "" {
			break
		}
		if fields := strings.Fields(trimmed); len(fields) > 0 {
			commands[fields[0]] = true
		}
	}
	return commands
}

func firstLine(text string) string {
	for _, line := range strings.Split(text, "\n") {
		if line = strings.TrimSpace(line); line != "" {
			return line
		}
	}
	return ""
}
