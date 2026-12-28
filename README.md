# The Journey of Global Trade

A 3D website concept that follows one shipping container from a factory near Pune to a front door in England.

This is an unofficial, independent design concept by JASUNN Growth Solutions. It is not connected to, or endorsed by, DP World or any other port operator. The container number, dates and shipment are fictional.

## Run it

```bash
npm start
```

Open http://127.0.0.1:4180. The site is plain HTML, CSS and JavaScript, with no build step.

## What is where

| Path | What it holds |
|---|---|
| `site/` | The website. All wording is in `site/data.js`. |
| `site/film/` | The scroll film, 121 frames per scene: Full HD `.mp4`, 1280 px `-s.mp4` for phones and `.webm` as a fallback. |
| `film/` | Blender scenes and the video encoder. |
| `journey-film-v2.ipynb` | Google Colab notebook that renders the Full HD film. |
| `prerender.mjs` | Run `npm run prerender` after editing the stages or services in `site/data.js`. |
| `tests/` | Browser checks. Start the site first, then run `npm test`. |
| `tools/` | Makes the globe dots and the trimmed three.js file. |
| `old-storyboard/` | Early still frames and their scenes, kept for reference. |

## Render a scene

Needs Python 3.13 and `pip install bpy==5.3.1`.

```bash
python film/film.py lift --frames 47 --w 1280 --h 720 --samples 12 --out frames
```

```bash
bash film/encode.sh frames site
```

`film/from-hd.sh <folder of Full HD videos> site` makes the website video set from the Colab render.

After changing a scene, run `python film/make_notebook.py` to update the Colab notebook.

## Third-party parts

three.js (MIT), Big Shoulders and Public Sans (SIL Open Font License). Licence texts are in `licences/`. Globe land shapes come from Natural Earth through world-atlas. All 3D scenes are original.
