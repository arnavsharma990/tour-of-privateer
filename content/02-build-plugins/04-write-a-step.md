---
id: write-a-step
title: Write one real evaluation step
summary: A typed step that checks a security header over HTTP.
minutes: 8
last-verified: 2026-12-13
verified-against:
  sdk: v1.36.0
---

A step is a function with three outputs: a result, a human message, and a
confidence level. Here is a typed step for the demo catalog's
`DEMO-01.01` requirement:

```go
// evaluation_plans/reusable_steps/steps.go
package reusable_steps

import (
    "fmt"
    "net/http"
    "time"

    "github.com/gemaraproj/go-gemara"
    "github.com/privateerproj/tour-of-privateer/examples/demo-plugin/data"
)

var httpClient = &http.Client{Timeout: 10 * time.Second}

func SecurityHeader(payload data.Payload) (gemara.Result, string, gemara.ConfidenceLevel) {
    resp, err := httpClient.Get(payload.BaseURL)
    if err != nil {
        return gemara.Unknown, fmt.Sprintf("request failed: %v", err), gemara.Low
    }
    defer resp.Body.Close()

    if resp.Header.Get("Strict-Transport-Security") == "" {
        return gemara.Failed, "Strict-Transport-Security header is missing", gemara.High
    }
    return gemara.Passed, "Strict-Transport-Security header is present", gemara.High
}
```

Three habits are worth copying:

1. **Transport errors are `Unknown`, not `Failed`.** You did not learn that the
   control failed; you learned that you could not tell.
2. **The message is evidence.** Write it for someone reading a result file six
   months later: what was checked, and what was observed.
3. **Confidence is honest.** A header check is `High`. A heuristic would be
   `Low` or `Medium`.

Then map the requirement to the step:

```go
// evaluation_plans/evaluation_plans.go
package evaluation_plans

import (
    "github.com/gemaraproj/go-gemara"
    "github.com/privateerproj/tour-of-privateer/examples/demo-plugin/data"
    "github.com/privateerproj/tour-of-privateer/examples/demo-plugin/evaluation_plans/reusable_steps"
)

type TypedStep func(data.Payload) (gemara.Result, string, gemara.ConfidenceLevel)

var Suite_demo_baseline = map[string][]TypedStep{
    "DEMO-01.01": {reusable_steps.SecurityHeader},
}
```

:::callout{type="note" title="Every requirement should be represented"}
A requirement with no steps is not a silent pass. Depending on the catalog, it
lands as `Unknown`, `NotRun`, or a failed requirement. Fill the map
deliberately, even with a `NotImplemented` step, so the gap is visible.
:::

:::checkpoint
- The step compiles against the SDK
- `DEMO-01.01` maps to it in the suite
- The message says what was observed, not just "failed"
:::
