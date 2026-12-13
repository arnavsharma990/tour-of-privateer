package tour

import (
	"strings"
	"unicode"
)

// StepStats is the measured size of one step.
type StepStats struct {
	ID         string         `json:"id"`
	Track      string         `json:"track"`
	Minutes    int            `json:"minutes"`
	Words      int            `json:"words"`
	CodeBlocks int            `json:"codeBlocks"`
	Commands   int            `json:"commands"`
	Directives map[string]int `json:"directives"`
}

// TrackStats rolls a track up.
type TrackStats struct {
	ID      string `json:"id"`
	Steps   int    `json:"steps"`
	Minutes int    `json:"minutes"`
	Words   int    `json:"words"`
}

// Stats is the content measurement report behind `tourctl stats`.
type Stats struct {
	Tracks         int            `json:"tracks"`
	Steps          int            `json:"steps"`
	Minutes        int            `json:"minutes"`
	Words          int            `json:"words"`
	MeanWords      int            `json:"meanWords"`
	MaxWords       int            `json:"maxWords"`
	UniqueCommands int            `json:"uniqueCommands"`
	Directives     map[string]int `json:"directives"`
	ByTrack        []TrackStats   `json:"byTrack"`
	ByStep         []StepStats    `json:"byStep"`
}

// ComputeStats measures the tour without changing it.
func ComputeStats(t *Tour) Stats {
	stats := Stats{
		Tracks:     len(t.Manifest.Tracks),
		Directives: map[string]int{},
	}

	trackIndex := map[string]int{}
	for _, track := range t.Manifest.Tracks {
		trackIndex[track.ID] = len(stats.ByTrack)
		stats.ByTrack = append(stats.ByTrack, TrackStats{ID: track.ID})
	}

	for _, step := range t.Steps {
		words := CountWords(step.Body)
		blocks, _ := scanDirectives(step.Body)

		stepStats := StepStats{
			ID:         step.Meta.ID,
			Track:      step.Track.ID,
			Minutes:    step.Meta.Minutes,
			Words:      words,
			CodeBlocks: countCodeBlocks(step.Body),
			Directives: map[string]int{},
		}

		seen := map[string]bool{}
		for _, command := range extractFromMarkdown(step.Body) {
			seen[command] = true
		}
		stepStats.Commands = len(seen)

		for _, block := range blocks {
			stepStats.Directives[block.Name]++
			stats.Directives[block.Name]++
		}

		stats.Steps++
		stats.Minutes += step.Meta.Minutes
		stats.Words += words
		if words > stats.MaxWords {
			stats.MaxWords = words
		}

		if index, ok := trackIndex[step.Track.ID]; ok {
			stats.ByTrack[index].Steps++
			stats.ByTrack[index].Minutes += step.Meta.Minutes
			stats.ByTrack[index].Words += words
		}
		stats.ByStep = append(stats.ByStep, stepStats)
	}

	if stats.Steps > 0 {
		stats.MeanWords = stats.Words / stats.Steps
	}
	stats.UniqueCommands = len(ExtractCommands(t))
	return stats
}

// CountWords counts words outside fenced code, ignoring directive markers and
// punctuation-only tokens. It is a reading-load proxy, not a prose grade.
func CountWords(markdown string) int {
	var prose strings.Builder
	var fence string

	for _, line := range strings.Split(markdown, "\n") {
		if marker := fenceMarker(line); marker != "" {
			if fence == "" {
				fence = marker
			} else if fence == marker {
				fence = ""
			}
			continue
		}
		if fence != "" || strings.HasPrefix(strings.TrimSpace(line), ":::") {
			continue
		}
		prose.WriteString(line)
		prose.WriteByte('\n')
	}

	words := 0
	for _, field := range strings.Fields(prose.String()) {
		for _, char := range field {
			if unicode.IsLetter(char) || unicode.IsDigit(char) {
				words++
				break
			}
		}
	}
	return words
}

func countCodeBlocks(markdown string) int {
	count := 0
	var fence string

	for _, line := range strings.Split(markdown, "\n") {
		marker := fenceMarker(line)
		if marker == "" {
			continue
		}
		if fence == "" {
			fence = marker
			count++
		} else if fence == marker {
			fence = ""
		}
	}
	return count
}
