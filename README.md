<div align="center">

<img src="docs/hero.jpg" alt="jesu.devs portfolio hero" width="100%" />

# jesu.devs

### My portfolio, made like an art book.

Every project gets its own picture: a long-exposure photograph of what the system does, except no camera was involved. Each one is generated live in your browser.

<br />

<a href="https://jesu-devs.vercel.app"><strong>View it live</strong></a> &nbsp;·&nbsp;
<a href="https://www.linkedin.com/in/jesu-joel-george/">LinkedIn</a> &nbsp;·&nbsp;
<a href="mailto:jesujoelgeorge@gmail.com">Email</a> &nbsp;·&nbsp;
<a href="https://practicepot.com/">PracticePot</a> &nbsp;·&nbsp;
<a href="https://github.com/jesu-devs">More code</a>

</div>

<br />

<table>
  <tr>
    <td width="50%"><img src="docs/practicepot.jpg" alt="PracticePot plate" /></td>
    <td width="50%"><img src="docs/fiana.jpg" alt="Fiana plate" /></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/leafguard.jpg" alt="LeafGuard plate" /></td>
    <td width="50%"><img src="docs/clara.jpg" alt="Clara plate" /></td>
  </tr>
</table>

## The pictures

There's one fragment shader behind the whole page. It draws a different form for each project:

| Project | What it does | Its picture |
|---|---|---|
| **PracticePot** | Finance students do the real job before they get the real job | A pot on a wheel, drawn in light |
| **Fiana** | An AI interviewer that talks, listens and tells you the truth | Ribbons of a voice waveform |
| **Scorely** | AI that evaluates and scores, patent published | One long sweep of a gauge needle |
| **FinEcho** | Every sales call gets heard, translated and scored | Ripples spreading from two calls |
| **Quantum-Inspired IDS** | An intrusion detector that remembers who keeps knocking, patent published | Streaks of traffic, and one line that burns in |
| **Ascend** | A coach that actually knows your lifts | Bars of light climbing like stairs |
| **Ethara** | Trello meets Asana, built from the database up | Cards drifting through three columns |
| **LeafGuard** | Point a camera at a leaf, get a diagnosis | Veins seen against the light |
| **Clara** | Turns sales calls into voice agents you can deploy | A glowing helix |

As you scroll, one picture burns through dark into the next, and your cursor stirs the light.

<table>
  <tr>
    <td width="50%"><img src="docs/mobile-1.jpg" alt="Phone hero" /></td>
    <td width="50%"><img src="docs/mobile-2.jpg" alt="Phone project page" /></td>
  </tr>
</table>

## Built to stay smooth

The pictures are soft on purpose, so they can render small and get scaled up. That's what keeps the page light on weak laptops. If frames still run slow, it drops the resolution and the frame rate. It stops drawing when the tab is hidden, shows a still frame if you've turned on reduced motion, and everything still reads without WebGL.

## Run it locally

No build step and no dependencies.

```bash
git clone https://github.com/jessuiii/Portfolio.git
cd Portfolio
python3 -m http.server 5173
```

Then open [localhost:5173](http://localhost:5173). Any static host can serve it.

## How it's put together

```
Portfolio/
├── index.html      every section and all the copy
├── styles.css      layout and type
├── main.js         the shader, scroll transitions and ticker
└── docs/           README screenshots and the share image
```

Vanilla HTML, CSS and JavaScript with raw WebGL. Type is Bodoni Moda and Geist.

<br />

<div align="center">

**jesu was here**

<sub>Built by vibing with Claude Code.</sub>

</div>
