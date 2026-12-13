package tour

import "testing"

func TestCountWordsIgnoresFencesAndDirectives(t *testing.T) {
	markdown := "One two three.\n\n" +
		"```bash\nnot counted at all\n```\n\n" +
		":::terminal\n$ pvtr version\noutput words\n:::\n"

	if got := CountWords(markdown); got != 7 {
		t.Fatalf("CountWords = %d, want 7", got)
	}
}

func TestComputeStatsRollsUpEveryTrack(t *testing.T) {
	loaded := &Tour{
		Manifest: Manifest{Tracks: []TrackMeta{{ID: "one"}, {ID: "two"}}},
		Steps: []Step{
			{Track: TrackMeta{ID: "one"}, Meta: Frontmatter{ID: "a", Minutes: 1}, Body: "one"},
			{Track: TrackMeta{ID: "two"}, Meta: Frontmatter{ID: "b", Minutes: 2}, Body: "two"},
		},
	}
	stats := ComputeStats(loaded)
	if stats.ByTrack[0].Steps != 1 || stats.ByTrack[1].Steps != 1 {
		t.Fatalf("track rollups = %+v", stats.ByTrack)
	}
	if stats.ByTrack[0].Minutes != 1 || stats.ByTrack[1].Minutes != 2 {
		t.Fatalf("track minutes = %+v", stats.ByTrack)
	}
}

func TestComputeStats(t *testing.T) {
	stats := ComputeStats(validTour())

	if stats.Tracks != 1 || stats.Steps != 1 {
		t.Fatalf("tracks/steps = %d/%d", stats.Tracks, stats.Steps)
	}
	if stats.Words == 0 || stats.MaxWords == 0 || stats.MeanWords == 0 {
		t.Fatalf("expected non-zero word stats: %+v", stats)
	}
	if stats.Directives["quiz"] != 1 {
		t.Fatalf("quiz directives = %d, want 1", stats.Directives["quiz"])
	}
	if stats.UniqueCommands != 1 {
		t.Fatalf("unique commands = %d, want 1", stats.UniqueCommands)
	}
	if len(stats.ByTrack) != 1 || stats.ByTrack[0].Steps != 1 {
		t.Fatalf("track rollup = %+v", stats.ByTrack)
	}
	if len(stats.ByStep) != 1 || stats.ByStep[0].CodeBlocks != 1 {
		t.Fatalf("step stats = %+v", stats.ByStep)
	}
}
