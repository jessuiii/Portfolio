# Jesu Joel George

My portfolio, live at [jesu-devs.vercel.app](https://jesu-devs.vercel.app). My name, in chrome, in front of a sunlit wall. Scroll and the sun goes down.

Plain HTML, CSS and JavaScript, with no build step and no libraries.

```bash
python3 -m http.server 8000
```

- `index.html`: the words.
- `styles.css`: type and layout. The page also reads fine without WebGL.
- `main.js`: the scene, in raw WebGL2. `WIDE` and `TALL` hold the camera shot for each section, matched to `data-shot` in the HTML.

After changing `styles.css` or `main.js`, raise the `?v=` number in `index.html`.

Fonts are Newsreader and Hanken Grotesk, both under the SIL Open Font License.
