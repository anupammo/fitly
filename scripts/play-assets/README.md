# Play Store graphics

Generates the 8 phone screenshots (1080×1920) and the 1024×500 feature graphic in English, Hindi
and Bengali from a made-up demo family (`demo-family.json`: Asha, Ravi, Dadi, Mini — no real data).

```bash
npm run build && npx next start -p 3100 &
mkdir -p /tmp/play/shots
node scripts/play-assets/shots.cjs scripts/play-assets/demo-family.json /tmp/play/shots
node scripts/play-assets/feature.cjs /tmp/play
```

Then copy the results into `docs/play-assets/<lang>/` (drop the language prefix from file names).
The screenshot browser fakes a signed-in account and allowed notifications locally; nothing reaches a server.
The demo family's dates are fixed to 2026-12-31; regenerate it if the screens should show a later date.
