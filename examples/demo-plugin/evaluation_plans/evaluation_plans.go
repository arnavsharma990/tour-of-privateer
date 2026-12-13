// Package evaluation_plans maps catalog requirement ids to the steps that
// judge them.
package evaluation_plans

import (
	"github.com/gemaraproj/go-gemara"

	"github.com/privateerproj/tour-of-privateer/examples/demo-plugin/data"
	"github.com/privateerproj/tour-of-privateer/examples/demo-plugin/evaluation_plans/reusable_steps"
)

// TypedStep is the shape every step in this plugin uses. The SDK's typed
// registration helper adapts it to gemara.AssessmentStep.
type TypedStep func(data.Payload) (gemara.Result, string, gemara.ConfidenceLevel)

// Suite_demo_baseline covers every requirement in the embedded catalog.
// Exported so package main can register it.
var Suite_demo_baseline = map[string][]TypedStep{
	"DEMO-01.01": {reusable_steps.SecurityHeader},
	"DEMO-01.02": {reusable_steps.NoServerHeader},
}
