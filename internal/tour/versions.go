package tour

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"
)

// ReleaseStatus compares a pinned project version with the latest GitHub
// release.
type ReleaseStatus struct {
	Project string `json:"project"`
	Repo    string `json:"repo"`
	Pinned  string `json:"pinned"`
	Latest  string `json:"latest,omitempty"`
	Update  bool   `json:"update"`
	Error   string `json:"error,omitempty"`
}

var projectRepos = map[string]string{
	"pvtr": "privateerproj/pvtr",
	"sdk":  "privateerproj/privateer-sdk",
}

// CheckVersions asks GitHub for the latest release of each pinned project.
// apiBase is injectable for tests; an empty value means api.github.com.
func CheckVersions(ctx context.Context, client *http.Client, manifest Manifest, apiBase string) []ReleaseStatus {
	if client == nil {
		client = &http.Client{Timeout: 10 * time.Second}
	}
	if apiBase == "" {
		apiBase = "https://api.github.com"
	}

	statuses := make([]ReleaseStatus, 0, len(projectRepos))
	for _, project := range []string{"pvtr", "sdk"} {
		repo := projectRepos[project]
		status := ReleaseStatus{Project: project, Repo: repo, Pinned: manifest.Versions[project]}

		latest, err := latestRelease(ctx, client, apiBase, repo)
		if err != nil {
			status.Error = err.Error()
		} else {
			status.Latest = latest
			status.Update = CompareVersions(status.Pinned, latest) < 0
		}
		statuses = append(statuses, status)
	}
	return statuses
}

func latestRelease(ctx context.Context, client *http.Client, apiBase, repo string) (string, error) {
	url := strings.TrimRight(apiBase, "/") + "/repos/" + repo + "/releases/latest"
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return "", err
	}
	request.Header.Set("Accept", "application/vnd.github+json")
	request.Header.Set("User-Agent", "tourctl")

	response, err := client.Do(request)
	if err != nil {
		return "", err
	}
	defer response.Body.Close()

	if response.StatusCode != http.StatusOK {
		return "", fmt.Errorf("%s: %s", repo, response.Status)
	}

	var release struct {
		TagName string `json:"tag_name"`
	}
	if err := json.NewDecoder(io.LimitReader(response.Body, 1<<20)).Decode(&release); err != nil {
		return "", fmt.Errorf("%s: decoding release: %w", repo, err)
	}
	if release.TagName == "" {
		return "", fmt.Errorf("%s: latest release has no tag", repo)
	}
	return release.TagName, nil
}

// CompareVersions compares dotted versions, ignoring a leading v and any
// pre-release suffix on a numeric field. It returns -1, 0, or 1.
func CompareVersions(a, b string) int {
	left, right := versionParts(a), versionParts(b)
	length := len(left)
	if len(right) > length {
		length = len(right)
	}

	for index := 0; index < length; index++ {
		var x, y int
		if index < len(left) {
			x = left[index]
		}
		if index < len(right) {
			y = right[index]
		}
		if x < y {
			return -1
		}
		if x > y {
			return 1
		}
	}
	return 0
}

func versionParts(version string) []int {
	version = strings.TrimPrefix(strings.TrimSpace(version), "v")
	fields := strings.Split(version, ".")
	parts := make([]int, 0, len(fields))

	for _, field := range fields {
		digits := ""
		for _, char := range field {
			if char < '0' || char > '9' {
				break
			}
			digits += string(char)
		}
		number, _ := strconv.Atoi(digits)
		parts = append(parts, number)
	}
	return parts
}
