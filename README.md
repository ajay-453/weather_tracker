# Stratos — The Pocket Weather Tracker

Standalone marketing/pitch site and product docs for **Stratos**, a pocket AI weather tracker. Hyper-local, on-device forecasting, anywhere you go.

## Contents

- `index.html` — self-contained Kickstarter-style pitch page (DKube-styled), with the project video embedded. Deploys as a static site.
- `colors_and_type.css` — DKube design tokens (brand colors + Poppins type scale) used by the page.
- `This_is_to_track_the_weather_a.mp4` — hero project video.
- `create_a_deg_view_of_the_g.mp4` / `create_a_deg_view_with_music.mp4` — 360° product views (with/without soundtrack).
- `Stratos In Your Pocket.mp3` — soundtrack.
- `docs/prd.txt` — App Integration & Live Telemetry PRD.
- `docs/prd_steps.md` — phased implementation step plan derived from the PRD.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```

## Deploy

Static site on Vercel — no build step. `vercel --prod` from this directory.
