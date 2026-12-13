// Package data turns pvtr's config into the payload the evaluation steps use.
package data

import (
	"fmt"

	"github.com/privateerproj/privateer-sdk/config"
)

// Payload is the validated input every step receives.
type Payload struct {
	Config  *config.Config
	BaseURL string
	Token   string
}

// Loader runs once per suite. Reject bad config here so steps can assume the
// payload is usable.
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
