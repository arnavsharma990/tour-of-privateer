import { Analytics } from "@vercel/analytics/react";
import { useEffect, useState } from "react";
import tour from "virtual:tour";
import { CommandPalette } from "./components/CommandPalette";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Landing } from "./components/Landing";
import { ShortcutsDialog } from "./components/ShortcutsDialog";
import { Sidebar } from "./components/Sidebar";
import { StepView } from "./components/StepView";
import { ProgressProvider, useProgress } from "./hooks/useProgress";
import { routePath, useHashRoute } from "./hooks/useHashRoute";
import { useTheme } from "./hooks/useTheme";

function NotFound({ onHome }: { onHome: () => void }) {
  return (
    <div className="notfound">
      <span className="notfound__code">404</span>
      <h1>That step is not on the tour</h1>
      <p>The link may be from an older version of the content. The step list always has the current path.</p>
      <button type="button" className="button button--primary" onClick={onHome}>
        Back to the overview
      </button>
    </div>
  );
}

function TourApp() {
  const { route, navigate } = useHashRoute();
  const { completedCount, markComplete } = useProgress();
  const { theme, toggle } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const embed = new URLSearchParams(window.location.search).has("embed");

  const currentIndex = route.name === "step" ? tour.steps.findIndex((step) => step.id === route.id) : -1;
  const currentStep = currentIndex >= 0 ? tour.steps[currentIndex] : undefined;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [route]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (paletteOpen) {
          setPaletteOpen(false);
        } else {
          setPaletteOpen(true);
          setShortcutsOpen(false);
        }
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;

      if (event.key === "Escape") {
        setPaletteOpen(false);
        setShortcutsOpen(false);
        setSidebarOpen(false);
        return;
      }
      if (event.key === "?") {
        event.preventDefault();
        setShortcutsOpen((open) => !open);
        return;
      }
      if (event.key === "/") {
        event.preventDefault();
        setPaletteOpen(true);
        setShortcutsOpen(false);
        return;
      }
      if (paletteOpen || shortcutsOpen || route.name !== "step") return;

      if (event.key === "ArrowRight" && currentStep) {
        markComplete(currentStep.id);
        const next = tour.steps[currentIndex + 1];
        if (next) navigate({ name: "step", id: next.id });
        else navigate({ name: "home" });
      }
      if (event.key === "ArrowLeft" && currentIndex > 0) {
        navigate({ name: "step", id: tour.steps[currentIndex - 1].id });
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [currentIndex, currentStep, markComplete, navigate, paletteOpen, route, shortcutsOpen]);

  const analyticsPath = routePath(route);

  return (
    <div className={`app ${embed ? "app--embed" : ""}`}>
      {import.meta.env.PROD && <Analytics route={analyticsPath} path={analyticsPath} />}
      <a className="skip-link" href="#main">Skip to content</a>

      {!embed && (
        <Header
          completed={completedCount}
          total={tour.steps.length}
          theme={theme}
          onToggleTheme={toggle}
          onHome={() => navigate({ name: "home" })}
          onMenu={() => setSidebarOpen((open) => !open)}
          onCommandPalette={() => setPaletteOpen(true)}
        />
      )}

      <div className="shell">
        {!embed && (
          <Sidebar
            tour={tour}
            currentStepId={route.name === "step" ? route.id : undefined}
            open={sidebarOpen}
            onNavigate={(id) => navigate({ name: "step", id })}
            onClose={() => setSidebarOpen(false)}
          />
        )}

        <main id="main" className="main">
          {route.name === "home" ? (
            <Landing tour={tour} onNavigate={(id) => navigate({ name: "step", id })} />
          ) : currentStep ? (
            <StepView
              tour={tour}
              step={currentStep}
              onNavigate={(id) => navigate({ name: "step", id })}
              onHome={() => navigate({ name: "home" })}
            />
          ) : (
            <NotFound onHome={() => navigate({ name: "home" })} />
          )}
          <Footer manifest={tour.manifest} />
        </main>
      </div>

      {paletteOpen && (
        <CommandPalette
          tour={tour}
          onClose={() => setPaletteOpen(false)}
          onNavigate={(id) => navigate({ name: "step", id })}
          onHome={() => navigate({ name: "home" })}
          onToggleTheme={toggle}
          onShowShortcuts={() => setShortcutsOpen(true)}
        />
      )}

      {shortcutsOpen && <ShortcutsDialog onClose={() => setShortcutsOpen(false)} />}
    </div>
  );
}

export default function App() {
  return (
    <ProgressProvider>
      <TourApp />
    </ProgressProvider>
  );
}
