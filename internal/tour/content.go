// Package tour loads and checks the Markdown content that powers the tour.
package tour

import (
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"gopkg.in/yaml.v3"
)

// Manifest is content/tour.yaml: the tour's shape and the releases its
// examples are checked against.
type Manifest struct {
	Schema         int               `yaml:"schema"`
	Title          string            `yaml:"title"`
	Tagline        string            `yaml:"tagline"`
	Description    string            `yaml:"description"`
	Versions       map[string]string `yaml:"versions"`
	StaleAfterDays int               `yaml:"stale-after-days"`
	MaxStepWords   int               `yaml:"max-step-words"`
	Tracks         []TrackMeta       `yaml:"tracks"`
}

// TrackMeta is one track in the manifest.
type TrackMeta struct {
	ID          string `yaml:"id"`
	Title       string `yaml:"title"`
	Short       string `yaml:"short"`
	Description string `yaml:"description"`
	Dir         string `yaml:"dir"`
}

// Frontmatter is the YAML header of one step.
type Frontmatter struct {
	ID              string            `yaml:"id"`
	Title           string            `yaml:"title"`
	Summary         string            `yaml:"summary"`
	Minutes         int               `yaml:"minutes"`
	LastVerified    any               `yaml:"last-verified"`
	VerifiedAgainst map[string]string `yaml:"verified-against"`
}

// Step is one compiled content file.
type Step struct {
	Path         string
	Track        TrackMeta
	Order        int
	Meta         Frontmatter
	LastVerified string
	Body         string
}

// Tour is the whole content directory.
type Tour struct {
	Dir      string
	Manifest Manifest
	Steps    []Step
}

// Load reads tour.yaml and every Markdown step under the track directories.
func Load(dir string) (*Tour, error) {
	manifestPath := filepath.Join(dir, "tour.yaml")
	raw, err := os.ReadFile(manifestPath)
	if err != nil {
		return nil, fmt.Errorf("reading manifest: %w", err)
	}

	var manifest Manifest
	if err := yaml.Unmarshal(raw, &manifest); err != nil {
		return nil, fmt.Errorf("%s: %w", manifestPath, err)
	}

	tour := &Tour{Dir: dir, Manifest: manifest}
	for _, track := range manifest.Tracks {
		trackDir := filepath.Join(dir, track.Dir)
		entries, err := os.ReadDir(trackDir)
		if err != nil {
			return nil, fmt.Errorf("reading track %s: %w", track.ID, err)
		}

		var files []string
		for _, entry := range entries {
			if !entry.IsDir() && strings.HasSuffix(entry.Name(), ".md") {
				files = append(files, entry.Name())
			}
		}
		sort.Strings(files)

		for order, name := range files {
			path := filepath.Join(trackDir, name)
			file, err := os.ReadFile(path)
			if err != nil {
				return nil, fmt.Errorf("reading %s: %w", path, err)
			}
			meta, body, err := parseDocument(file)
			if err != nil {
				return nil, fmt.Errorf("%s: %w", path, err)
			}
			if meta.ID == "" {
				meta.ID = slugFromFilename(name)
			}
			tour.Steps = append(tour.Steps, Step{
				Path:         path,
				Track:        track,
				Order:        order,
				Meta:         meta,
				LastVerified: dateString(meta.LastVerified),
				Body:         body,
			})
		}
	}
	return tour, nil
}

// parseDocument splits `---` frontmatter from the Markdown body.
func parseDocument(raw []byte) (Frontmatter, string, error) {
	var meta Frontmatter
	text := strings.ReplaceAll(string(raw), "\r\n", "\n")
	if !strings.HasPrefix(text, "---\n") {
		return meta, text, nil
	}

	rest := text[4:]
	end := strings.Index(rest, "\n---\n")
	body := ""
	if end == -1 {
		if !strings.HasSuffix(rest, "\n---") {
			return meta, "", fmt.Errorf("unterminated frontmatter")
		}
		end = len(rest) - 4
	} else {
		body = rest[end+5:]
	}

	if err := yaml.Unmarshal([]byte(rest[:end+1]), &meta); err != nil {
		return meta, "", fmt.Errorf("parsing frontmatter: %w", err)
	}
	return meta, body, nil
}

func slugFromFilename(name string) string {
	base := strings.TrimSuffix(name, ".md")
	if index := strings.IndexAny(base, "-_"); index > 0 && allDigits(base[:index]) {
		base = base[index+1:]
	}
	return base
}

func allDigits(value string) bool {
	for _, char := range value {
		if char < '0' || char > '9' {
			return false
		}
	}
	return value != ""
}

// dateString normalizes a YAML date, which may arrive as time.Time or string.
func dateString(value any) string {
	switch typed := value.(type) {
	case time.Time:
		return typed.Format("2006-01-02")
	case string:
		return strings.TrimSpace(typed)
	default:
		return ""
	}
}
