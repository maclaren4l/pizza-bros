# Pizza Bros. 🍕

A Studio Ghibli-inspired 3D Three.js browser platformer starring a hero with a pizza-slice head. Zero build step — open `index.html` in any modern browser (works over `file://`) or serve the folder statically and play.

## Play

Just double-click `index.html`, or serve the folder with any static HTTP server.

**Controls:** Arrows move+run · WASD move · Z/Space/Up jump (hold for higher) · Shift turbo boost (5s) · X run · P pause · M mute · R restart level · Esc quit · Enter start/confirm

## Game

- Eight escalating 3D worlds: *Pepperoni Plains* (sunlit meadow), *Four Cheese Fortress* (golden-hour sky fortress), *Basil Breeze Citadel* (misty jade sky-sanctuary), *Starlight Oven Summit* (starry night-sky summit), *Truffle Cloud Sanctuary* (golden-dawn cloud terraces), *Margherita Aurora Spire* (northern-lights twilight spire), *Obsidian Hearth Caldera* (molten-amber hearth ramparts), and *Celestial Crust Crown* (starlit aurora finale)
- Stomp woodland Mushroom Grunts, kick Shellcrab shells, collect golden coins
- Carved mystery blocks hide coins and an enchanted extra pizza-slice power-up (complete with a baker's toque!)
- Reach the billowing banner pole and cozy hillside pizzeria cottage before the timer runs out

## Tech

Vanilla JavaScript + vendored **Three.js** (`js/vendor/three.min.js`). All painterly gouache textures, cel-shading toon ramps, animated swaying grass, Miyazaki summer clouds, articulated 3D hero, and scenery are procedurally generated at load. Fixed-timestep loop, AABB tile collision, coyote time, and jump buffering.

```
index.html
css/style.css         warm storybook parchment HUD & overlays
js/vendor/three.min.js vendored Three.js r160
js/constants.js       tile/physics/palette constants
js/input.js           keyboard state
js/touch.js           on-screen touch controls
js/audio.js           sfx/music loader with ogg→wav→mp3 fallback
js/level.js           ASCII level maps + parser
js/entities.js        player/enemy/item physics
js/textures3d.js      procedural Ghibli gouache textures & toon ramps
js/renderer3d.js      Three.js 3D world, sky dome, articulated rigs & FX
js/game.js            state machine, HUD sync, gameplay glue
js/main.js            boot
assets/sounds/        CC0 sound effects and music
```

## Attribution

All audio is CC0 (public domain) from OpenGameArt and Three.js is MIT-licensed — see [ATTRIBUTION.md](ATTRIBUTION.md).
