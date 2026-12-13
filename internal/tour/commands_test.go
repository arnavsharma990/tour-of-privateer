package tour

import (
	"context"
	"os"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"testing"
	"time"
)

func TestExtractCommands(t *testing.T) {
	loaded := &Tour{
		Steps: []Step{
			{
				Path: "one.md",
				Body: "```bash\n" +
					"$ pvtr install openssf/github-repo\n" +
					"pvtr run -l info\n" +
					"brew install privateerproj/tap/pvtr\n" +
					"```\n\n" +
					":::terminal\n" +
					"$ pvtr config validate\n" +
					"Config is valid.\n" +
					":::\n",
			},
			{
				Path: "two.md",
				Body: "```bash\n$ pvtr install openssf/github-repo\n```\n",
			},
		},
	}

	refs := ExtractCommands(loaded)
	got := map[string]bool{}
	for _, ref := range refs {
		got[ref.Command] = true
	}

	for _, want := range []string{"pvtr install openssf/github-repo", "pvtr run -l info", "pvtr config validate"} {
		if !got[want] {
			t.Errorf("missing %q in %v", want, refs)
		}
	}
	if got["brew install privateerproj/tap/pvtr"] {
		t.Error("extracted a non-pvtr command")
	}
	if len(refs) != 3 {
		t.Errorf("got %d refs, want 3 (deduplicated): %v", len(refs), refs)
	}
}

func TestHelpArgs(t *testing.T) {
	tests := map[string]string{
		"pvtr":                                 "--help",
		"pvtr --help":                          "--help",
		"pvtr version":                         "version --help",
		"pvtr install openssf/github-repo":     "install --help",
		"pvtr run -l info":                     "run --help",
		"pvtr config validate":                 "config validate --help",
		"pvtr generate-plugin -p catalog.yaml": "generate-plugin --help",
	}
	for command, want := range tests {
		got := strings.Join(HelpArgs(command), " ")
		if got != want {
			t.Errorf("HelpArgs(%q) = %q, want %q", command, got, want)
		}
	}
}

func fakeBinary(t *testing.T, exitCode int) string {
	t.Helper()
	if runtime.GOOS == "windows" {
		t.Skip("shell script fixture")
	}
	path := filepath.Join(t.TempDir(), "fake-pvtr")
	script := "#!/bin/sh\necho 'Available Commands:'\necho '  run   Run the plugin'\nexit " + strconv.Itoa(exitCode) + "\n"
	if err := os.WriteFile(path, []byte(script), 0o755); err != nil {
		t.Fatal(err)
	}
	return path
}

func TestCheckCommands(t *testing.T) {
	refs := []CommandRef{{Command: "pvtr run", Path: "one.md"}}

	if issues := CheckCommands(context.Background(), fakeBinary(t, 0), refs, 5*time.Second); len(issues) != 0 {
		t.Fatalf("unexpected issues: %v", issues)
	}

	issues := CheckCommands(context.Background(), fakeBinary(t, 1), refs, 5*time.Second)
	if len(issues) != 1 || issues[0].Severity != Error {
		t.Fatalf("expected one error, got %v", issues)
	}
}

func TestCheckCommandsRejectsHiddenAlias(t *testing.T) {
	refs := []CommandRef{{Command: "pvtr info openssf/github-repo", Path: "one.md"}}
	issues := CheckCommands(context.Background(), fakeBinary(t, 0), refs, 5*time.Second)
	if len(issues) != 1 {
		t.Fatalf("expected one error, got %v", issues)
	}
	if !strings.Contains(issues[0].Message, "hidden alias or removed command") {
		t.Fatalf("unexpected message: %s", issues[0].Message)
	}
}

func TestParseCommandList(t *testing.T) {
	help := "Usage:\n  pvtr [command]\n\nAvailable Commands:\n  run   Run it\n  env   Show env\n\nFlags:\n  -h help\n"
	got := parseCommandList(help)
	if !got["run"] || !got["env"] || got["Flags"] {
		t.Fatalf("unexpected command list: %v", got)
	}
}
