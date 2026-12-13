---
id: test
title: Test the step, not the framework
summary: Table-driven tests with a fake server beat a full run for every case.
minutes: 7
last-verified: 2026-12-13
verified-against:
  sdk: v1.36.0
---

A step is a function. Test it directly, with a payload you control:

```go
// evaluation_plans/reusable_steps/steps_test.go
package reusable_steps

import (
    "net/http"
    "net/http/httptest"
    "testing"

    "github.com/gemaraproj/go-gemara"
    "github.com/privateerproj/tour-of-privateer/examples/demo-plugin/data"
)

func TestSecurityHeader(t *testing.T) {
    tests := []struct {
        name   string
        header string
        want   gemara.Result
    }{
        {"present", "max-age=31536000", gemara.Passed},
        {"missing", "", gemara.Failed},
    }

    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
                if tt.header != "" {
                    w.Header().Set("Strict-Transport-Security", tt.header)
                }
            }))
            defer srv.Close()

            got, msg, _ := SecurityHeader(data.Payload{BaseURL: srv.URL})
            if got != tt.want {
                t.Fatalf("got %v (%s), want %v", got, msg, tt.want)
            }
        })
    }
}
```

:::terminal{title="Fast feedback"}
$ go test ./...
ok  	github.com/acme/demo/evaluation_plans/reusable_steps	0.012s
$ go vet ./...
:::

Then measure the real thing:

:::terminal{title="Benchmark the payload and each step"}
$ pvtr benchmark ./demo --target demo
Benchmark: demo (0.1.0-dev) service=demo
...
SEGMENT               FUNCTION                      DURATION SHARE
DEMO-01.01            reusable_steps.SecurityHeader  174.1ms  81.8%
DEMO-01.02            reusable_steps.NoServerHeader  35.5ms   16.7%
payload retrieval     data.Loader                      917ns   0.0%
:::

:::callout{type="tip" title="Test the contract, not the clock"}
Avoid asserting on wall-clock timings. Assert on result, message shape, and
which requests the fake server received. Keep a golden result file for the
full run when you want to catch output-shape regressions.
:::

:::checkpoint
- `go test ./...` passes
- A missing header produces `Failed`
- A server error produces `Unknown`, not `Failed`
:::
