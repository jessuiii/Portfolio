# jesu.devs

Personal site of Jesu Joel George: https://jesu-devs.vercel.app

The hero is a live picture of the sky over Bangalore (where I work) or Kochi (home).
Time of day comes from real sunrise and sunset, the weather from [Open-Meteo](https://open-meteo.com),
and the whole page takes its colours from that sky: bright on a clear day, navy at night,
dark slate in a storm, plum and orange at sunrise and sunset. Lightning, rain and the
optional sound are all drawn and generated in the browser.

Live data: weather, US AQI, today's rain and Arabian Sea wave height (Open-Meteo, no key).
Silk Board traffic is an estimate from the clock, and says so.

## Run it locally

```bash
python3 -m http.server 5173
```

Preview any sky with query parameters, for example
`?city=home&time=night&weather=storm` (`city`: here or home; `time`: day, dawn, dusk, night;
`weather`: clear, cloudy, fog, drizzle, rain, storm).

## Files

- `index.html`, `styles.css`, `main.js`: the whole site, no build step
- `assets/`: photos and the Fine Labs recording
