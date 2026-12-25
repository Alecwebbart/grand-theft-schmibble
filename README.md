# Grand Theft Schmibble

A 3D endless runner for phones, built with three.js. Ms. Bella Squirrel has bolted. Bug is holding the leash. A non-commercial fan-made parody.

![Gameplay](docs/screenshot.jpg)

## Controls

| Move | Phone | Keyboard |
| --- | --- | --- |
| Left / right | Swipe sideways | A / D or arrows |
| Jump | Swipe up | W, up arrow or space |
| Slide | Swipe down | S or down arrow |
| Pause | Pause button | P or Esc |

You get three hearts. Schmibbs are the main pickup. Coffee, pasta and chicken parm sliders add up across runs and unlock times of day, dog looks and girl looks. Sticky notes turn up after 1 coffee, 2 pastas, 3 vape cartridges, 4 sliders and 5 lambs. Tennis balls, giant bones and lambs unlock toys for Ms. Bella Squirrel to carry. The popsicle twins cheer for every special pickup. A chocolate-and-tan chihuahua trots along the sidewalk just ahead the whole way.

Every 150 metres the neighborhood switches between regular Miami and a snowy Christmas. The distance is `christmasEvery` in `src/config.js`.

## Run it

```bash
npm install
npm run dev
```

`npm run phone` also serves it to phones on the same Wi-Fi. Pushing to `main` publishes the game through GitHub Pages.

## Where things are

| File | What it does |
| --- | --- |
| `src/config.js` | Names, notes, colours, unlock goals, difficulty |
| `src/dog.js`, `src/girl.js` | The characters and how they move |
| `src/props.js` | Pickups, obstacles, neighbours, cars, houses |
| `src/twins.js` | The popsicle twins |
| `src/course.js` | What spawns, and collisions |
| `src/world.js` | Street, sky and lighting themes |
| `src/audio.js` | The original soundtrack and sound effects |
| `src/sculpt.js` | The digital-clay modelling toolkit |
| `src/main.js`, `src/ui.js` | Game loop, camera and menus |
