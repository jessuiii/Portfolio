# jesu.devs

Personal site of Jesu Joel George: https://jesu-devs.vercel.app

A picture book in cut paper and ink. There are no image files: every hill, net, leaf and
elephant is drawn in the browser by `main.js`, with an unsteady hand. Each ink line exists in
three slightly different drawings and the page flips between them, like a hand-drawn cartoon.

## Run it locally

```bash
python3 -m http.server 5173
```

## Files

- `index.html`, `styles.css`, `main.js`: the whole site, no build step
- `freehand.js`: [perfect-freehand](https://github.com/steveruizok/perfect-freehand) (MIT), which gives the ink lines their pen shape
- `assets/fonts/`: Newsreader and Hanken Grotesk (both SIL Open Font License)
- `docs/og.jpg`: the picture shown when the link is shared

After changing `styles.css` or `main.js`, raise the `?v=` number in `index.html`.

## Adding a page

Add a `<section>` with some words, write a function in `main.js` that draws its layers from far to near
(1600 wide, bottom edge at y = 1000), and list it in `book`.
With reduced motion switched on, each page is shown finished and still.
