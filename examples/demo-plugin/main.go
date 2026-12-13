// Command demo is the reference plugin used by the Tour of Privateer.
//
// It is small on purpose: one catalog, one payload, two typed steps. The tour
// walks through this shape, then points here for the complete version.
package main

import (
	"embed"
	"fmt"
	"os"
	"path/filepath"

	"github.com/gemaraproj/go-gemara"
	"github.com/privateerproj/privateer-sdk/command"
	"github.com/privateerproj/privateer-sdk/config"
	"github.com/privateerproj/privateer-sdk/pluginkit"
	"github.com/privateerproj/privateer-sdk/shared"

	"github.com/privateerproj/tour-of-privateer/examples/demo-plugin/data"
	"github.com/privateerproj/tour-of-privateer/examples/demo-plugin/evaluation_plans"
)

var (
	// Version is replaced at build time by the release tag.
	Version = "0.1.0"
	// VersionPostfix marks a non-release build, such as "dev".
	VersionPostfix = "dev"
	// GitCommitHash is set at build time.
	GitCommitHash = ""
	// BuiltAt is set at build time.
	BuiltAt = ""

	PluginName = "demo"

	// RequiredVars are checked before the loader runs.
	RequiredVars = []string{"base_url"}

	//go:embed data/catalogs
	files   embed.FS
	dataDir = filepath.Join("data", "catalogs")
)

func main() {
	if VersionPostfix != "" {
		Version = fmt.Sprintf("%s-%s", Version, VersionPostfix)
	}

	orchestrator := &pluginkit.EvaluationOrchestrator{
		PluginName:    PluginName,
		PluginVersion: Version,
		PluginUri:     "github.com/privateerproj/tour-of-privateer/examples/demo-plugin",
		// Publisher and License are required to publish to grc.store.
		Publisher: "privateerproj",
		License:   "Apache-2.0",
	}
	orchestrator.AddLoader(data.Loader)

	// Describe what was evaluated in the result log's target field.
	orchestrator.AddTargetBuilder(func(cfg *config.Config) gemara.Resource {
		return gemara.Resource{
			Id:   cfg.GetString("base_url"),
			Name: "demo endpoint",
			Type: gemara.Software,
		}
	})

	if err := orchestrator.AddReferenceCatalogs(dataDir, files); err != nil {
		fmt.Printf("Error loading catalog: %v\n", err)
		os.Exit(shared.InternalError)
	}

	orchestrator.AddRequiredVars(RequiredVars)

	// Typed registration asserts the payload type once and keeps each step's
	// function name in the result log.
	if err := pluginkit.AddEvaluationSuiteTyped(
		orchestrator, "demo-baseline", nil, evaluation_plans.Suite_demo_baseline,
	); err != nil {
		fmt.Printf("Error adding evaluation suite: %v\n", err)
		os.Exit(shared.InternalError)
	}

	runCmd := command.NewPluginCommands(PluginName, Version, GitCommitHash, BuiltAt, orchestrator)
	if err := runCmd.Execute(); err != nil {
		os.Exit(shared.InternalError)
	}
}
