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

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			server := httptest.NewServer(http.HandlerFunc(func(writer http.ResponseWriter, _ *http.Request) {
				if test.header != "" {
					writer.Header().Set("Strict-Transport-Security", test.header)
				}
			}))
			defer server.Close()

			got, message, _ := SecurityHeader(data.Payload{BaseURL: server.URL})
			if got != test.want {
				t.Fatalf("got %v (%s), want %v", got, message, test.want)
			}
		})
	}
}

func TestSecurityHeaderTransportErrorIsUnknown(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(http.ResponseWriter, *http.Request) {}))
	url := server.URL
	server.Close()

	got, _, _ := SecurityHeader(data.Payload{BaseURL: url})
	if got != gemara.Unknown {
		t.Fatalf("got %v, want Unknown", got)
	}
}

func TestNoServerHeader(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(writer http.ResponseWriter, _ *http.Request) {
		writer.Header().Set("Server", "demo/1.2.3")
	}))
	defer server.Close()

	got, _, _ := NoServerHeader(data.Payload{BaseURL: server.URL})
	if got != gemara.Failed {
		t.Fatalf("got %v, want Failed", got)
	}
}

func TestTokenIsForwarded(t *testing.T) {
	var seen string
	server := httptest.NewServer(http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		seen = request.Header.Get("Authorization")
		writer.Header().Set("Strict-Transport-Security", "max-age=60")
	}))
	defer server.Close()

	_, _, _ = SecurityHeader(data.Payload{BaseURL: server.URL, Token: "secret"})
	if seen != "Bearer secret" {
		t.Fatalf("Authorization = %q", seen)
	}
}
