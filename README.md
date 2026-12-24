# Rustavi Motorpark Race

A night racing game on Rustavi International Motorpark, Georgia. It runs entirely in the browser, with a keyboard, an Xbox controller or a touch screen.

**Play: [asukiasov.github.io/Rustavi-Motorpark-Race](https://asukiasov.github.io/Rustavi-Motorpark-Race/)**. It works on computers, phones and tablets. On iPhone, use Share → Add to Home Screen to play in full screen.

| | |
|---|---|
| ![The footbridge and Svan towers in heavy rain](docs/towers.jpg) | ![The start line, with the pit building and main grandstand](docs/start.jpg) |

## The circuit

- The 4.14 km 'A' layout, 12 turns, run counter-clockwise, on real terrain with 17 m between its highest and lowest points
- The pit building, both trackside grandstands, the footbridge with its two Svan towers, and the car market next door
- Gravel traps outside the corners

Dry, wet and changeable weather, 1 to 10 opponents, four difficulty levels, free practice and driving aids come from the original game.

## Run it yourself

You need [Node.js](https://nodejs.org) 22 or later and a browser with WebGL 2.

```bash
npm install
npm run build   # then open dist/index.html
npm test        # the simulation without graphics
```

Every push to `main` runs the tests and publishes the game to GitHub Pages.

## Controls

| | Xbox pad | Keyboard |
|---|---|---|
| Steer | Left stick | ← → |
| Throttle | RT | ↑ |
| Brake, reverse | LT | ↓ or S (change S in Settings) |
| Boost | A | Space |
| Gear up, gear down | RB, LB | E, Q |
| Change camera | Y | C |
| Look back | B | B |
| Return to track | X | R |
| Pause | Menu | Esc |
| Full screen | | F |

On a phone, hold it sideways: slide your left thumb to steer, and use the GAS, BRAKE and BOOST buttons on the right. GAS and BRAKE are pressed by height: touch low for a little, slide up for more. Slide from GAS onto BOOST, which also gives full gas.

## Code

| File | What it does |
|---|---|
| `src/rustavi.js` | Centreline, turns, buildings and car-market aisles from the map |
| `src/terrain.js`, `src/render/bend.js` | Height of the land, and the shader code that lays the world over it |
| `src/track.js` | Wall distances, gravel, racing line and standing water |
| `src/physics.js`, `src/ai.js`, `src/race.js` | Cars, opponents, rules and weather |
| `src/render/rustavi.js` | Pit building, towers, market, trees and flags |

## How close is it to the real circuit?

The centreline and building outlines follow OpenStreetMap. The land follows a satellite elevation model, smoothed, with the road held close to the circuit's published gradients.

These parts are estimates: the start line position, a constant 13 m road width (the real one varies from 12.5 to 21.5 m), kerbs, barriers, the extent of the gravel, building heights where the map has none, and how everything looks. The circuit is drawn at night under floodlights.

## Credits and licence

Built on [Final Lap](https://github.com/huypham85/final-lap) by huypham85, under the [MIT License](LICENSE). That licence covers the code, not the data, typeface or team names below.

- Circuit and building data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [ODbL](https://opendatacommons.org/licenses/odbl/)
- Terrain: produced using Copernicus WorldDEM-90 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA; all rights reserved
- Scanned surfaces and trees from [Poly Haven](https://polyhaven.com), CC0. Typeface: Titillium Web, SIL Open Font License

This is a fan project, not affiliated with or endorsed by Rustavi International Motorpark, Formula 1, the FIA or any team. Team names belong to their owners.

## Added to the original

- **Rustavi:** the real 4.14 km layout, its hills, buildings and gravel traps.
- **Day and night:** choose **Time** in the menu. Every weather type works in both.
- **Ghost and live gap:** your best lap is saved for each weather type. The gap to it is shown as you drive, and in free practice a see-through car drives it.
- **Phones and tablets:** touch controls, full screen and lighter graphics.
