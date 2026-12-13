// Package reusable_steps holds the actual assessment logic.
package reusable_steps

import (
	"fmt"
	"net/http"
	"time"

	"github.com/gemaraproj/go-gemara"

	"github.com/privateerproj/tour-of-privateer/examples/demo-plugin/data"
)

var httpClient = &http.Client{Timeout: 10 * time.Second}

// SecurityHeader checks DEMO-01.01: the endpoint sends HSTS.
func SecurityHeader(payload data.Payload) (gemara.Result, string, gemara.ConfidenceLevel) {
	response, err := get(payload)
	if err != nil {
		// We did not learn that the control failed, only that we could not tell.
		return gemara.Unknown, fmt.Sprintf("GET %s: %v", payload.BaseURL, err), gemara.Low
	}
	defer response.Body.Close()

	value := response.Header.Get("Strict-Transport-Security")
	if value == "" {
		return gemara.Failed, fmt.Sprintf("GET %s: Strict-Transport-Security header is missing", payload.BaseURL), gemara.High
	}
	return gemara.Passed, fmt.Sprintf("GET %s: Strict-Transport-Security=%q", payload.BaseURL, value), gemara.High
}

// NoServerHeader checks DEMO-01.02: the endpoint does not advertise a product
// or version in the Server header.
func NoServerHeader(payload data.Payload) (gemara.Result, string, gemara.ConfidenceLevel) {
	response, err := get(payload)
	if err != nil {
		return gemara.Unknown, fmt.Sprintf("GET %s: %v", payload.BaseURL, err), gemara.Low
	}
	defer response.Body.Close()

	if server := response.Header.Get("Server"); server != "" {
		return gemara.Failed, fmt.Sprintf("Server header advertises %q", server), gemara.Medium
	}
	return gemara.Passed, "No Server header is advertised", gemara.Medium
}

// get builds one request so auth and timeouts are shared by every step.
func get(payload data.Payload) (*http.Response, error) {
	request, err := http.NewRequest(http.MethodGet, payload.BaseURL, nil)
	if err != nil {
		return nil, err
	}
	if payload.Token != "" {
		request.Header.Set("Authorization", "Bearer "+payload.Token)
	}
	return httpClient.Do(request)
}
