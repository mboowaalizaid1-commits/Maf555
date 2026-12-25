# Please Fit

A packing puzzle about small people who would rather not be cut. Plain HTML, CSS and
JavaScript with a bundled copy of Three.js, so there is nothing to build: open `index.html`.

| File | What it does |
| --- | --- |
| `js/puzzle.js` | Makes levels, checks they can be solved, gives hints |
| `js/block.js` | The characters: bodies, faces, arms, wounds, scars, hats |
| `js/gore.js` | Blood, stains, flesh, sinew |
| `js/world.js` | Table, tin, tools, grinder, camera, lights |
| `js/voice.js` | Screams, sobs and gasps, built from a model of a throat |
| `js/share.js` | Keeps the saddest moment of each level as a picture and a short clip, and the ways to share or save them |
| `js/sound.js` | Every other sound, and when voices play |
| `js/words.js` | Names and everything they say |
| `js/story.js` | Mr. Lidd: his orders, the four places, the scenes and the three endings |
| `js/film.js` | The opening film, and the "Coming soon" teaser cut of it |
| `js/game.js` | Rules, input, cutting, saving, menus |

`node test/puzzle.test.js 60 2` checks that levels 1 to 60 can be solved, for two seeds.
`node test/story.test.js` checks the orders, the places and the endings.
`bash teaser/make.sh` renders the "Coming soon" video from the real game.

Progress is kept in the browser's local storage. Three.js r158 is MIT licensed; its
deprecation warning was removed from the bundled copy. The Rubik and Rubik Wet
Paint fonts are bundled under the SIL Open Font License (`lib/FONTS-OFL.txt`).
