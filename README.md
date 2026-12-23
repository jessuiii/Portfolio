# Jesu Joel George

My portfolio, live at [jesu-devs.vercel.app](https://jesu-devs.vercel.app). It asks how long you have (10 seconds, 30 seconds or a minute) and rearranges itself to fit.

Plain HTML, CSS and JavaScript, with no build step.

```bash
python3 -m http.server 8000
```

- `index.html`: all the content, once. The shorter versions hide parts of it.
- `styles.css`: three arrangements of the same parts, chosen by `data-time` on `<html>`.
- `main.js`: stretches the name to fill its box, runs the clock, and moves between versions.

Link straight to a version with `#10-seconds`, `#30-seconds` or `#1-minute`. If you change the words, check they still fit the time. After changing `styles.css` or `main.js`, raise the `?v=` number in `index.html`.

Fonts are Anybody and Instrument Sans, both under the SIL Open Font License.
