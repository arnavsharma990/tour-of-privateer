package tour

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestCompareVersions(t *testing.T) {
	tests := []struct {
		a, b string
		want int
	}{
		{"v1.36.0", "1.36.0", 0},
		{"v0.25.0", "v0.24.9", 1},
		{"v0.25.0", "v0.25.1", -1},
		{"1.2", "1.2.0", 0},
		{"v2.0.0-rc1", "v2.0.0", 0},
		{"v1.10.0", "v1.9.9", 1},
	}
	for _, test := range tests {
		if got := CompareVersions(test.a, test.b); got != test.want {
			t.Errorf("CompareVersions(%q, %q) = %d, want %d", test.a, test.b, got, test.want)
		}
	}
}

func TestCheckVersions(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		switch request.URL.Path {
		case "/repos/privateerproj/pvtr/releases/latest":
			fmt.Fprint(writer, `{"tag_name":"v0.26.0"}`)
		case "/repos/privateerproj/privateer-sdk/releases/latest":
			fmt.Fprint(writer, `{"tag_name":"v1.36.0"}`)
		default:
			http.NotFound(writer, request)
		}
	}))
	defer server.Close()

	manifest := Manifest{Versions: map[string]string{"pvtr": "v0.25.0", "sdk": "v1.36.0"}}
	statuses := CheckVersions(context.Background(), server.Client(), manifest, server.URL)

	if len(statuses) != 2 {
		t.Fatalf("got %d statuses", len(statuses))
	}
	if statuses[0].Project != "pvtr" || !statuses[0].Update || statuses[0].Latest != "v0.26.0" {
		t.Errorf("pvtr status = %+v", statuses[0])
	}
	if statuses[1].Project != "sdk" || statuses[1].Update {
		t.Errorf("sdk status = %+v", statuses[1])
	}
}

func TestCheckVersionsReportsErrors(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(writer http.ResponseWriter, _ *http.Request) {
		http.Error(writer, "boom", http.StatusInternalServerError)
	}))
	defer server.Close()

	manifest := Manifest{Versions: map[string]string{"pvtr": "v0.25.0", "sdk": "v1.36.0"}}
	statuses := CheckVersions(context.Background(), server.Client(), manifest, server.URL)

	for _, status := range statuses {
		if status.Error == "" {
			t.Errorf("expected an error for %s, got %+v", status.Project, status)
		}
	}
}
