---
id: payload
title: Load a payload your steps can trust
summary: Validate config once, in the loader, instead of in every step.
minutes: 6
last-verified: 2026-12-13
verified-against:
  sdk: v1.36.0
---

The generated loader is intentionally minimal. Replace it with one that
validates the vars your plugin needs:

```go
// data/data_collection.go
package data

import (
    "fmt"
    "github.com/privateerproj/privateer-sdk/config"
)

type Payload struct {
    Config  *config.Config
    BaseURL string
    Token   string
}

func Loader(cfg *config.Config) (any, error) {
    baseURL := cfg.GetString("base_url")
    if baseURL == "" {
        return nil, fmt.Errorf("base_url is required")
    }
    return Payload{
        Config:  cfg,
        BaseURL: baseURL,
        Token:   cfg.GetString("token"),
    }, nil
}
```

Then declare the vars in `main.go`:

```go
var RequiredVars = []string{"base_url"}
```

`RequiredVars` is enforced before the loader runs, so the error is
`missing required variables: [base_url]` rather than a nil dereference deep in
a step. The loader can still validate shape, parse URLs, or reject a token that
is obviously absent.

:::callout{type="warning" title="Payloads are values, not pointers"}
Steps receive the payload by value. Embed a pointer only when sharing state is
intentional, as with `*pluginkit.APICallCounter`.
:::

:::quiz{question="Where should `base_url` be checked for emptiness?"}
+ In the loader, once
- In every step that uses it
- Only in the plugin's README
---
The loader runs once per suite and is the narrowest place to reject a bad
config. Steps can then assume the payload is valid.
:::
