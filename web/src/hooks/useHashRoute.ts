import { useCallback, useEffect, useState } from "react";

export type Route = { name: "home" } | { name: "step"; id: string };

/** A stable, path-shaped label for analytics and deep links. */
export function routePath(route: Route): string {
  return route.name === "home" ? "/" : `/step/${route.id}`;
}

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, "");
  if (clean.startsWith("step/")) {
    const id = decodeURIComponent(clean.slice("step/".length));
    if (id) return { name: "step", id };
  }
  return { name: "home" };
}

export function useHashRoute() {
  const [route, setRoute] = useState<Route>(() =>
    typeof window === "undefined" ? { name: "home" } : parseHash(window.location.hash),
  );

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const navigate = useCallback((next: Route) => {
    window.location.hash = next.name === "home" ? "/" : `/step/${encodeURIComponent(next.id)}`;
  }, []);

  return { route, navigate };
}
