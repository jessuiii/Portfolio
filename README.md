# Jesu Joel George

My portfolio, live at [jesu-devs.vercel.app](https://jesu-devs.vercel.app). It is about Fine Labs, the platform I built, and it lets you play a lab on the page.

Plain HTML, CSS and JavaScript. There is no build step: open a local server in this folder and edit.

```bash
python3 -m http.server 8000
```

- `index.html`: the page. The lab scene and the hand are inline SVG.
- `styles.css`: colours are Fine Labs' own sky tokens.
- `main.js`: the lab (a small, hand-written imitation of a few `aws rds` commands), the five levels, the screen tabs.
- `assets/screens`: captures of the real product, taken on 23 December 2026. Retake them when the product changes.

After changing `styles.css` or `main.js`, raise the `?v=` number in `index.html`.

Fonts are Urbanist and Geist Mono, both under the SIL Open Font License.
