import type { TourManifest } from "../content/types";

export function Footer({ manifest }: { manifest: TourManifest }) {
  return (
    <footer className="footer">
      <p>
        Tour of Privateer · a prototype for the <strong>OpenSSF Privateer</strong> mentorship
      </p>
      <p className="footer__pins">
        Checked against pvtr {manifest.versions.pvtr} · SDK {manifest.versions.sdk} · Go {manifest.versions.go}
      </p>
    </footer>
  );
}
