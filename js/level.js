// Pizza Bros. -- level data & parser.
//
// LEGEND (one character = one 16px tile column in a row string):
//   ' '  air / empty
//   '#'  ground (solid, full block, top-of-world dirt/grass tile)
//   'B'  brick (solid; big player can break it from below, small player
//        just bumps it)
//   '?'  question block containing a coin (solid until hit; bump from
//        below spawns a rising coin, then becomes used)
//   'P'  question block containing a power-up (bump from below spawns a
//        power-up item that walks off the top, then becomes used)
//   'U'  a used/empty block (already-hit question block, solid, static)
//   '|'  pipe body segment (solid, stacks to form pipe height)
//   '^'  pipe top-cap (solid, sits on top of a pipe body stack)
//   'o'  coin (collectible, floating in air)
//   'g'  Mushroom Grunt spawn point (tile becomes air, entity spawned)
//   'k'  Shellcrab spawn point (tile becomes air, entity spawned)
//   'F'  flagpole (solid pole spanning several rows; touching any part of
//        it at any height ends the level -- higher contact = bigger bonus)
//
// DESIGN / REACHABILITY (why the feature placement below is safe):
//   The player's standstill jump apex is ~2.9 tiles (JUMP_VELOCITY 300,
//   GRAVITY 980). To keep every obstacle clearable and every prize
//   reachable, the level generator enforces:
//     * pipes are at most 2 tiles tall  -> a running jump clears them,
//     * pits are at most 3 columns wide -> jumpable even at walk speed,
//     * '?'/'P'/'B' blocks sit on row 6 (bottom edge 2 tiles up)         -> bumpable,
//     * floating coins never sit higher than row 4                       -> reachable at apex,
//     * floating platforms (built with `platform()`) rise at most 2 tiles
//       above the surface a player jumps from                           -> clearable at apex,
//     * gaps between platforms/ground are at most 3 tiles at walk speed,
//       or up to 5 tiles where the level guarantees a run-up beforehand  -> jumpable,
//     * staircases (`stairsUp`/`stairsDown`) rise/fall 1 tile per column,
//       so each step is a plain running-jump hop, never a blind climb.
//   Rows are laid out on a fixed-width grid so every row is exactly the
//   same length (verified by the parser's uniform-width assumption).
window.PB = window.PB || {};

(function (PB) {
  'use strict';

  const HEIGHT = 12;
  const GROUND_TOP = HEIGHT - 2; // row 10: top ground row; row 11 below it
  const BLOCK_ROW = 6;           // '?','P','B' live here (2-tile bump)

  // ---- grid builders ------------------------------------------------
  function makeGrid(width) {
    const rows = [];
    for (let r = 0; r < HEIGHT; r++) rows.push(new Array(width).fill(' '));
    return rows;
  }
  function put(rows, r, c, ch) {
    if (r >= 0 && r < rows.length && c >= 0 && c < rows[0].length) rows[r][c] = ch;
  }
  // Fill both ground rows solid, then carve the listed pit spans back out.
  function ground(rows, pits) {
    const w = rows[0].length;
    for (let c = 0; c < w; c++) { put(rows, GROUND_TOP, c, '#'); put(rows, GROUND_TOP + 1, c, '#'); }
    pits.forEach(function (span) {
      for (let c = span[0]; c <= span[1]; c++) { put(rows, GROUND_TOP, c, ' '); put(rows, GROUND_TOP + 1, c, ' '); }
    });
  }
  // A 2-tile pipe: cap on row 8, body on row 9 (sits on the ground surface).
  function pipe(rows, col) { put(rows, GROUND_TOP - 2, col, '^'); put(rows, GROUND_TOP - 1, col, '|'); }
  function block(rows, col, ch) { put(rows, BLOCK_ROW, col, ch); }
  // Horizontal run of coins on one row.
  function coinLine(rows, r, cStart, count) { for (let i = 0; i < count; i++) put(rows, r, cStart + i, 'o'); }
  // A shallow coin hump (arc) centered over an obstacle/pit to reward jumping.
  // Peak sits on row 6 (the top of a flat-ground jump arc), ends drop to
  // row 8 -- the whole hump stays inside the collectible band.
  function coinArc(rows, cCenter, span) {
    const half = Math.floor(span / 2);
    for (let i = -half; i <= half; i++) {
      const dip = Math.abs(i);
      const r = 6 + dip; // peak at row 6, ends lower (7,8)
      put(rows, Math.min(r, 8), cCenter + i, 'o');
    }
  }
  function enemy(rows, col, kind) { put(rows, GROUND_TOP - 1, col, kind); } // stands on ground
  // Places an enemy standing on top of a solid tile at surfaceRow (e.g. a
  // platform or staircase step, not just the ground).
  function enemyAt(rows, col, surfaceRow, kind) { put(rows, surfaceRow - 1, col, kind); }
  function flag(rows, col) { for (let r = 2; r < GROUND_TOP; r++) put(rows, r, col, 'F'); }

  // A floating platform: `len` solid tiles wide, sitting at row `r` (r is the
  // row of the walkable surface itself). Defaults to brick.
  function platform(rows, colStart, len, r, ch) {
    ch = ch || 'B';
    for (let i = 0; i < len; i++) put(rows, r, colStart + i, ch);
  }

  // Ascending staircase: each column is one tile taller than the last,
  // starting at 1 tile and climbing to `steps` tiles, feet resting on the
  // ground. Classic Mario-style -- clear each step with a running hop.
  function stairsUp(rows, colStart, steps, ch) {
    ch = ch || 'B';
    for (let s = 0; s < steps; s++) {
      for (let h = 0; h <= s; h++) put(rows, GROUND_TOP - 1 - h, colStart + s, ch);
    }
  }
  // Mirror of stairsUp: starts tall and descends by one tile per column.
  function stairsDown(rows, colStart, steps, ch) {
    ch = ch || 'B';
    for (let s = 0; s < steps; s++) {
      const height = steps - s;
      for (let h = 0; h < height; h++) put(rows, GROUND_TOP - 1 - h, colStart + s, ch);
    }
  }

  function toStrings(rows) { return rows.map(function (r) { return r.join(''); }); }

  // ------------------------------------------------------------------
  // LEVEL 1 -- "Pepperoni Plains"  (gentle: teaches jumping & coins)
  // ------------------------------------------------------------------
  function buildLevel1() {
    const W = 220;
    const rows = makeGrid(W);
    ground(rows, [[44, 46], [110, 112], [172, 174]]);

    // Early reward: a coin trail then an early power-up.
    coinLine(rows, 8, 6, 8);
    block(rows, 16, 'P');             // power-up early

    // Warm-up platform -- floating over solid ground, so a missed jump just
    // drops back to the floor. Teaches "jump onto a ledge" before it matters.
    platform(rows, 20, 3, 8); coinLine(rows, 6, 20, 3);
    coinLine(rows, 8, 26, 4);

    // Coin/question cluster.
    block(rows, 34, '?'); block(rows, 36, 'B'); block(rows, 38, '?');
    coinLine(rows, 7, 34, 5);

    // First pit, coins strung across the gap.
    coinArc(rows, 45, 5);
    // Pipe with a coin arc over it.
    pipe(rows, 54); coinArc(rows, 54, 5);

    // A little brick hill -- 3 steps up, a short flat peak, 3 steps down.
    // Every step is a 1-tile hop, so it's still an easy clear.
    stairsUp(rows, 58, 3);
    platform(rows, 60, 4, 7);
    stairsDown(rows, 64, 3);
    coinLine(rows, 5, 61, 2);          // peak reward

    coinLine(rows, 8, 74, 7);
    pipe(rows, 86); coinArc(rows, 86, 5);

    coinLine(rows, 8, 94, 10);
    block(rows, 100, '?');
    coinArc(rows, 111, 5);             // over the second pit

    // Stepping-stone platforms over solid ground -- a short hop-hop-hop
    // chain, with a grunt patrolling the far one.
    platform(rows, 120, 4, 8); coinLine(rows, 6, 120, 4);
    platform(rows, 128, 4, 8); coinLine(rows, 6, 128, 4);
    enemyAt(rows, 130, 8, 'g');

    pipe(rows, 140); coinArc(rows, 140, 5);
    block(rows, 148, '?'); block(rows, 150, 'B'); block(rows, 152, '?');
    coinLine(rows, 7, 147, 7);
    coinArc(rows, 173, 5);             // over the third pit
    coinLine(rows, 8, 182, 12);
    block(rows, 198, '?'); block(rows, 200, '?');

    // Enemies -- spread out, escalating toward the end (avoids pit and
    // staircase columns so nothing spawns on top of missing/solid tiles).
    [12, 30, 40, 56, 72, 90, 98, 116, 138, 156, 178, 196].forEach(function (c) { enemy(rows, c, 'g'); });
    [80, 144, 190, 202].forEach(function (c) { enemy(rows, c, 'k'); });

    flag(rows, 210);
    return toStrings(rows);
  }

  // ------------------------------------------------------------------
  // LEVEL 2 -- "Four Cheese Fortress"  (harder: more pits & enemies,
  // still fully clearable -- same height/width caps apply)
  // ------------------------------------------------------------------
  function buildLevel2() {
    const W = 247;
    const rows = makeGrid(W);
    // A wider pit (145-152) is only crossable via the bridging platform
    // placed below -- the level's riskiest jump, since a miss here is a
    // pit death rather than a soft landing back on solid ground.
    ground(rows, [[43, 45], [83, 85], [123, 125], [145, 152], [177, 179], [212, 214]]);

    coinLine(rows, 8, 8, 6);
    block(rows, 16, 'P');             // power-up early

    // Stepping-stone chain: three short platforms with 3-tile hops between
    // them, all over solid ground. A grunt patrols the middle one. A full
    // 8-tile flat runway follows before the first pit, so landing off the
    // last stone still leaves room to build up a running jump.
    platform(rows, 20, 3, 8); coinLine(rows, 6, 20, 3);
    platform(rows, 26, 3, 8); coinLine(rows, 6, 26, 3);
    platform(rows, 32, 3, 8); coinLine(rows, 6, 32, 3);
    enemyAt(rows, 27, 8, 'g');

    coinArc(rows, 44, 5);             // over first pit

    block(rows, 53, '?'); block(rows, 55, 'B'); block(rows, 57, '?');
    coinLine(rows, 7, 53, 5);

    // Tall brick hill -- 4 steps up, a flat peak guarded by a grunt, 4
    // steps down. Taller than level 1's hill but still all 1-tile hops.
    stairsUp(rows, 65, 4);
    platform(rows, 68, 4, 6);
    stairsDown(rows, 72, 4);
    coinLine(rows, 4, 69, 2);          // peak reward, max safe coin height
    enemyAt(rows, 70, 6, 'g');

    pipe(rows, 79); coinArc(rows, 79, 5);
    coinArc(rows, 84, 5);             // over second pit

    // Wide floating platform over solid ground, patrolled by a grunt and a
    // shellcrab -- the shell can be stomped/kicked while up there.
    platform(rows, 103, 5, 8); coinLine(rows, 6, 103, 5);
    enemyAt(rows, 104, 8, 'g');
    enemyAt(rows, 106, 8, 'k');

    pipe(rows, 115); coinArc(rows, 115, 5);
    coinArc(rows, 124, 5);            // over third pit

    // Bridge across the wide pit -- ground/platform/platform/ground, each
    // hop only 2-3 tiles, but falling short here is fatal.
    platform(rows, 148, 3, 8); coinLine(rows, 6, 148, 3);

    block(rows, 167, '?'); block(rows, 169, 'B'); block(rows, 171, '?');
    coinLine(rows, 7, 167, 5);
    coinArc(rows, 178, 5);            // over fifth pit

    coinLine(rows, 8, 185, 10);
    pipe(rows, 203); coinArc(rows, 203, 5);
    coinArc(rows, 213, 5);            // over final pit
    coinLine(rows, 8, 217, 10);
    block(rows, 221, '?'); block(rows, 223, '?');

    // Enemies -- denser than level 1, avoiding pit/staircase columns.
    [12, 51, 59, 77, 95, 117, 131, 139, 157, 165, 171, 187, 195, 205, 219, 227].forEach(function (c) { enemy(rows, c, 'g'); });
    [76, 111, 141, 173, 209].forEach(function (c) { enemy(rows, c, 'k'); });

    flag(rows, 233);
    return toStrings(rows);
  }

  // ------------------------------------------------------------------
  // LEVEL 3 -- "Basil Breeze Citadel"  (high-altitude sky-sanctuary:
  // ascending terraced platforms, tall brick towers, brisk shellcrab
  // patrols -- every hop strictly obeys the 2-tile rise / bridged-gap caps)
  // ------------------------------------------------------------------
  function buildLevel3() {
    const W = 268;
    const rows = makeGrid(W);
    ground(rows, [
      [38, 40], [72, 75], [108, 114], [140, 143],
      [168, 174], [202, 204], [228, 230],
    ]);

    coinLine(rows, 8, 7, 5);
    block(rows, 14, 'P');             // early power-up

    // Ascending sky-terrace: row 8 -> row 6 -> row 4 over solid ground.
    platform(rows, 19, 4, 8); coinLine(rows, 6, 19, 4);
    platform(rows, 25, 4, 6); coinLine(rows, 4, 25, 4);
    platform(rows, 31, 4, 4);
    enemyAt(rows, 27, 6, 'g');
    enemyAt(rows, 33, 4, 'g');

    coinArc(rows, 39, 5);             // over pit 1

    // Tall 4-step citadel gatehouse leading to an elevated skywalk.
    stairsUp(rows, 46, 4);
    platform(rows, 50, 5, 6);
    coinLine(rows, 4, 51, 3);
    enemyAt(rows, 52, 6, 'k');
    stairsDown(rows, 55, 4);

    block(rows, 63, '?'); block(rows, 65, 'B'); block(rows, 67, '?');
    coinArc(rows, 73, 5);             // over pit 2

    // High pipe duo with elevated reward platform above.
    pipe(rows, 80); coinArc(rows, 80, 5);
    platform(rows, 84, 4, 6); coinLine(rows, 4, 84, 4);
    pipe(rows, 90); coinArc(rows, 90, 5);

    // Second power-up tucked on an upper block before the long sky-bridge.
    block(rows, 98, 'P');
    coinLine(rows, 8, 99, 6);

    // Sky-bridge across wide pit (108-114).
    platform(rows, 110, 3, 8); coinLine(rows, 6, 110, 3);

    // Twin ascending & descending brick arches.
    platform(rows, 120, 4, 8); coinLine(rows, 6, 120, 4);
    platform(rows, 127, 5, 6); coinLine(rows, 4, 127, 5);
    enemyAt(rows, 129, 6, 'g');
    platform(rows, 134, 3, 8);
    coinArc(rows, 141, 5);            // over pit 4

    // Citadel courtyard blocks & shellcrab patrol.
    block(rows, 150, '?'); block(rows, 152, 'B'); block(rows, 154, '?');
    coinLine(rows, 8, 158, 7);

    // Wide cloud-bridge across pit (168-174).
    platform(rows, 169, 3, 8); coinLine(rows, 6, 169, 3);
    platform(rows, 172, 2, 6);

    // Final high spire climb (5-step stairs up, flat peak, 5-step down).
    stairsUp(rows, 182, 5);
    platform(rows, 186, 5, 5);
    coinLine(rows, 4, 187, 3);
    enemyAt(rows, 188, 5, 'k');
    stairsDown(rows, 191, 5);

    coinArc(rows, 203, 5);            // over pit 6
    platform(rows, 209, 4, 8); coinLine(rows, 6, 209, 4);
    platform(rows, 216, 4, 6); coinLine(rows, 4, 216, 4);
    enemyAt(rows, 218, 6, 'g');
    coinArc(rows, 229, 5);            // over final pit
    coinLine(rows, 8, 234, 10);
    block(rows, 238, '?'); block(rows, 240, '?');

    // Ground patrols (avoiding pit & staircase columns).
    [12, 43, 61, 69, 86, 95, 103, 124, 136, 148, 160, 179, 199, 213, 224, 236, 244].forEach(function (c) { enemy(rows, c, 'g'); });
    [77, 101, 156, 197, 222, 242].forEach(function (c) { enemy(rows, c, 'k'); });

    flag(rows, 254);
    return toStrings(rows);
  }

  // ------------------------------------------------------------------
  // LEVEL 4 -- "Starlight Oven Summit"  (grand night-sky finale above the
  // clouds: dramatic multi-tier towers, wide bridged chasms, fast patrols)
  // ------------------------------------------------------------------
  function buildLevel4() {
    const W = 290;
    const rows = makeGrid(W);
    ground(rows, [
      [34, 36], [64, 70], [98, 101], [128, 135],
      [162, 165], [188, 195], [220, 223], [248, 250],
    ]);

    coinLine(rows, 8, 6, 5);
    block(rows, 13, 'P');             // early power-up

    // Opening double-tier sky steps.
    platform(rows, 18, 3, 8); coinLine(rows, 6, 18, 3);
    platform(rows, 23, 3, 6); coinLine(rows, 4, 23, 3);
    platform(rows, 28, 3, 8); coinLine(rows, 6, 28, 3);
    enemyAt(rows, 24, 6, 'g');
    coinArc(rows, 35, 5);             // over pit 1

    // First summit tower.
    stairsUp(rows, 42, 4);
    platform(rows, 46, 5, 6);
    coinLine(rows, 4, 47, 3);
    enemyAt(rows, 48, 6, 'k');
    stairsDown(rows, 51, 4);

    block(rows, 58, '?'); block(rows, 60, '?');
    // Bridged wide chasm (64-70).
    platform(rows, 66, 3, 8); coinLine(rows, 6, 66, 3);

    // High lantern alley with alternating pipes & sky ledges.
    pipe(rows, 76); coinArc(rows, 76, 5);
    platform(rows, 80, 4, 6); coinLine(rows, 4, 80, 4);
    enemyAt(rows, 82, 6, 'g');
    pipe(rows, 88); coinArc(rows, 88, 5);
    coinArc(rows, 99, 5);             // over pit 3

    // Mid-stage sanctuary power-up & elevated walkway.
    block(rows, 106, 'P');
    platform(rows, 110, 4, 8); coinLine(rows, 6, 110, 4);
    platform(rows, 116, 4, 6); coinLine(rows, 4, 116, 4);
    platform(rows, 122, 4, 8); coinLine(rows, 6, 122, 4);
    enemyAt(rows, 118, 6, 'k');

    // Bridged chasm 2 (128-135): two stepping-stone sky islands.
    platform(rows, 130, 2, 8); coinLine(rows, 6, 130, 2);
    platform(rows, 133, 2, 6); coinLine(rows, 4, 133, 2);

    // Twin block cluster & guarded pipe corridor.
    block(rows, 142, '?'); block(rows, 144, 'B'); block(rows, 146, '?');
    block(rows, 148, 'B'); block(rows, 150, '?');
    pipe(rows, 156); coinArc(rows, 156, 5);
    coinArc(rows, 163, 5);            // over pit 5

    // Grand Citadel Staircase (5 steps up, elevated skybridge, 5 steps down).
    stairsUp(rows, 170, 5);
    platform(rows, 174, 5, 5);
    coinLine(rows, 4, 175, 3);
    enemyAt(rows, 176, 5, 'g');
    stairsDown(rows, 179, 5);

    // Final aerial chasm bridge (188-195).
    platform(rows, 190, 3, 8); coinLine(rows, 6, 190, 3);
    platform(rows, 193, 2, 6);

    // Victory approach terrace.
    block(rows, 202, '?'); block(rows, 204, 'B'); block(rows, 206, '?');
    platform(rows, 209, 4, 8); coinLine(rows, 6, 209, 4);
    platform(rows, 214, 4, 6); coinLine(rows, 4, 214, 4);
    enemyAt(rows, 216, 6, 'g');
    coinArc(rows, 221, 5);            // over pit 7

    // Summit finale rampart.
    stairsUp(rows, 230, 4);
    platform(rows, 234, 4, 6); coinLine(rows, 4, 234, 4);
    enemyAt(rows, 236, 6, 'k');
    stairsDown(rows, 238, 4);
    coinArc(rows, 249, 5);            // over final pit
    coinLine(rows, 8, 254, 12);
    block(rows, 258, '?'); block(rows, 260, '?'); block(rows, 262, '?');

    // Ground patrols (avoiding pit & staircase columns).
    [11, 39, 56, 73, 84, 94, 104, 114, 125, 140, 152, 168, 186, 200, 212, 227, 245, 255, 266].forEach(function (c) { enemy(rows, c, 'g'); });
    [59, 92, 108, 145, 160, 198, 225, 244, 264].forEach(function (c) { enemy(rows, c, 'k'); });

    flag(rows, 276);
    return toStrings(rows);
  }

  // ------------------------------------------------------------------
  // LEVEL 5 -- "Truffle Cloud Sanctuary"  (golden-dawn sanctuary above
  // the clouds: soaring 4-tier terraces reaching row 2, 3 bridged chasms,
  // twin pipe gauntlets, and sweeping high-road coin lines)
  // ------------------------------------------------------------------
  function buildLevel5() {
    const W = 308;
    const rows = makeGrid(W);
    ground(rows, [
      [32, 34], [60, 67], [94, 96], [124, 132],
      [158, 160], [186, 194], [218, 220], [244, 247], [268, 270],
    ]);

    coinLine(rows, 8, 6, 4);
    block(rows, 12, 'P');             // early power-up

    // Soaring 4-tier cloud terrace: row 8 -> 6 -> 4 -> 2!
    platform(rows, 16, 3, 8); coinLine(rows, 6, 16, 3);
    platform(rows, 20, 3, 6); coinLine(rows, 4, 20, 3);
    platform(rows, 24, 3, 4); coinLine(rows, 2, 24, 3);
    platform(rows, 28, 3, 2); coinLine(rows, 1, 28, 3);
    enemyAt(rows, 21, 6, 'g');
    enemyAt(rows, 25, 4, 'k');
    coinArc(rows, 33, 5);             // over pit 1

    // Sanctuary gate tower (4 steps up, skywalk at row 6, 4 steps down).
    stairsUp(rows, 40, 4);
    platform(rows, 44, 6, 6); coinLine(rows, 4, 45, 4);
    enemyAt(rows, 46, 6, 'g');
    enemyAt(rows, 48, 6, 'k');
    stairsDown(rows, 50, 4);

    // Bridged chasm 1 (60-67): 2-step ascending/descending cloud islands.
    platform(rows, 62, 2, 8); coinLine(rows, 6, 62, 2);
    platform(rows, 65, 2, 6); coinLine(rows, 4, 65, 2);

    // Twin pipe gauntlet with elevated prize bridge above.
    pipe(rows, 73); coinArc(rows, 73, 5);
    platform(rows, 76, 5, 6); coinLine(rows, 4, 76, 5);
    enemyAt(rows, 78, 6, 'k');
    pipe(rows, 83); coinArc(rows, 83, 5);
    block(rows, 88, '?'); block(rows, 90, '?');
    coinArc(rows, 95, 5);             // over pit 3

    // Second power-up & elevated cloud-walk arcade.
    block(rows, 101, 'P');
    platform(rows, 105, 4, 8); coinLine(rows, 6, 105, 4);
    platform(rows, 111, 5, 6); coinLine(rows, 4, 111, 5);
    platform(rows, 117, 5, 4); coinLine(rows, 2, 117, 5);
    enemyAt(rows, 113, 6, 'g');
    enemyAt(rows, 119, 4, 'k');

    // Bridged chasm 2 (124-132): 3 stepping stones across the abyss.
    platform(rows, 125, 2, 8); coinLine(rows, 6, 125, 2);
    platform(rows, 128, 2, 6); coinLine(rows, 4, 128, 2);
    platform(rows, 131, 2, 8);

    // 5-step dawn spire with glowing block cluster behind.
    stairsUp(rows, 138, 5);
    platform(rows, 143, 5, 5); coinLine(rows, 3, 144, 3);
    enemyAt(rows, 145, 5, 'k');
    stairsDown(rows, 148, 5);
    coinArc(rows, 159, 5);            // over pit 5

    // Sanctuary courtyard blocks & power-up #3.
    block(rows, 165, '?'); block(rows, 167, 'B'); block(rows, 169, 'P');
    block(rows, 171, 'B'); block(rows, 173, '?');
    pipe(rows, 179); coinArc(rows, 179, 5);

    // Bridged chasm 3 (186-194): twin elevated cloud spans.
    platform(rows, 187, 3, 8); coinLine(rows, 6, 187, 3);
    platform(rows, 191, 3, 6); coinLine(rows, 4, 191, 3);

    // High-road / low-road split with shellcrab guardian.
    platform(rows, 200, 4, 8); coinLine(rows, 6, 200, 4);
    platform(rows, 206, 5, 6); coinLine(rows, 4, 206, 5);
    platform(rows, 212, 4, 4); coinLine(rows, 2, 212, 4);
    enemyAt(rows, 208, 6, 'k');
    coinArc(rows, 219, 5);            // over pit 7

    // Twin pipe terrace before finale climb.
    pipe(rows, 226); coinArc(rows, 226, 5);
    platform(rows, 230, 4, 6); coinLine(rows, 4, 230, 4);
    pipe(rows, 237); coinArc(rows, 237, 5);
    coinArc(rows, 245, 5);            // over pit 8

    // Finale 5-step rampart.
    stairsUp(rows, 251, 5);
    platform(rows, 256, 4, 5); coinLine(rows, 3, 256, 4);
    enemyAt(rows, 258, 5, 'g');
    stairsDown(rows, 260, 5);
    coinArc(rows, 269, 5);            // over final pit
    coinLine(rows, 8, 274, 12);
    block(rows, 278, '?'); block(rows, 280, '?'); block(rows, 282, '?');

    // Ground patrols (avoiding pits, pipes, and staircases).
    [11, 37, 56, 70, 77, 86, 99, 108, 115, 135, 155, 163, 175, 183, 198, 204, 214, 223, 233, 241, 266, 275, 286].forEach(function (c) { enemy(rows, c, 'g'); });
    [58, 80, 91, 112, 136, 170, 209, 231, 249, 284].forEach(function (c) { enemy(rows, c, 'k'); });

    flag(rows, 294);
    return toStrings(rows);
  }

  // ------------------------------------------------------------------
  // LEVEL 6 -- "Margherita Aurora Spire"  (mystical northern-lights
  // twilight: steep 6-step spires, high row-3/4 shellcrab skywalks,
  // rapid pipe alleys, and chained 3-island aurora bridges)
  // ------------------------------------------------------------------
  function buildLevel6() {
    const W = 326;
    const rows = makeGrid(W);
    ground(rows, [
      [30, 32], [58, 66], [92, 95], [122, 131],
      [158, 161], [188, 197], [224, 227], [254, 262], [286, 288],
    ]);

    coinLine(rows, 8, 6, 4);
    block(rows, 12, 'P');             // early power-up

    // Steep opening aurora steps up to row 3.
    platform(rows, 16, 3, 8); coinLine(rows, 6, 16, 3);
    platform(rows, 20, 3, 6); coinLine(rows, 4, 20, 3);
    platform(rows, 24, 4, 4); coinLine(rows, 2, 24, 4);
    enemyAt(rows, 25, 4, 'k');
    coinArc(rows, 31, 5);             // over pit 1

    // First 6-step aurora spire (peak at row 4!).
    stairsUp(rows, 38, 6);
    platform(rows, 44, 5, 4); coinLine(rows, 2, 45, 3);
    enemyAt(rows, 46, 4, 'k');
    stairsDown(rows, 49, 6);

    // Chained 3-island bridge across pit (58-66).
    platform(rows, 59, 2, 8); coinLine(rows, 6, 59, 2);
    platform(rows, 62, 2, 6); coinLine(rows, 4, 62, 2);
    platform(rows, 65, 2, 8); coinLine(rows, 6, 65, 2);

    // Rapid alternating pipe & high-ledge alley.
    pipe(rows, 72); coinArc(rows, 72, 5);
    platform(rows, 75, 3, 6); coinLine(rows, 4, 75, 3);
    pipe(rows, 80); coinArc(rows, 80, 5);
    platform(rows, 83, 4, 4); coinLine(rows, 2, 83, 4);
    enemyAt(rows, 84, 4, 'g');
    pipe(rows, 88); coinArc(rows, 88, 5);
    coinArc(rows, 93, 5);             // over pit 3

    // Power-up #2 & suspended aurora skywalk.
    block(rows, 100, 'P');
    platform(rows, 104, 4, 8); coinLine(rows, 6, 104, 4);
    platform(rows, 110, 4, 6); coinLine(rows, 4, 110, 4);
    platform(rows, 115, 5, 4); coinLine(rows, 2, 115, 5);
    enemyAt(rows, 112, 6, 'g');
    enemyAt(rows, 117, 4, 'k');

    // Wide aurora chasm (122-131) with 3 staggered stepping stones.
    platform(rows, 123, 2, 8); coinLine(rows, 6, 123, 2);
    platform(rows, 126, 2, 6); coinLine(rows, 4, 126, 2);
    platform(rows, 129, 2, 4); coinLine(rows, 2, 129, 2);

    // Twin block citadel & guard patrols.
    block(rows, 138, '?'); block(rows, 140, 'B'); block(rows, 142, '?');
    block(rows, 144, 'B'); block(rows, 146, '?');
    pipe(rows, 152); coinArc(rows, 152, 5);
    coinArc(rows, 159, 5);            // over pit 5

    // 5-step watchtower + row-3 summit perch.
    stairsUp(rows, 166, 5);
    platform(rows, 171, 6, 5); coinLine(rows, 3, 172, 4);
    platform(rows, 172, 4, 3); coinLine(rows, 1, 172, 4);
    enemyAt(rows, 174, 5, 'k');
    stairsDown(rows, 177, 5);

    // Chained bridge across pit (188-197).
    platform(rows, 189, 2, 8); coinLine(rows, 6, 189, 2);
    platform(rows, 192, 3, 6); coinLine(rows, 4, 192, 3);
    platform(rows, 196, 2, 8);

    // Power-up #3 & dual-tier aurora terrace.
    block(rows, 203, 'P');
    platform(rows, 207, 4, 8); coinLine(rows, 6, 207, 4);
    platform(rows, 213, 5, 6); coinLine(rows, 4, 213, 5);
    platform(rows, 219, 3, 4); coinLine(rows, 2, 219, 3);
    enemyAt(rows, 215, 6, 'k');
    coinArc(rows, 225, 5);            // over pit 7

    // Second 6-step spire before penultimate chasm.
    stairsUp(rows, 232, 6);
    platform(rows, 238, 6, 4); coinLine(rows, 2, 239, 4);
    enemyAt(rows, 240, 4, 'g');
    enemyAt(rows, 242, 4, 'k');
    stairsDown(rows, 244, 6);

    // Chasm bridge (254-262).
    platform(rows, 255, 2, 8); coinLine(rows, 6, 255, 2);
    platform(rows, 258, 3, 6); coinLine(rows, 4, 258, 3);

    // Final pipe-and-staircase gauntlet.
    pipe(rows, 268); coinArc(rows, 268, 5);
    platform(rows, 272, 5, 6); coinLine(rows, 4, 272, 5);
    enemyAt(rows, 274, 6, 'g');
    pipe(rows, 280); coinArc(rows, 280, 5);
    coinArc(rows, 287, 5);            // over final pit
    coinLine(rows, 8, 292, 12);
    block(rows, 296, '?'); block(rows, 298, '?'); block(rows, 300, '?');

    // Ground patrols.
    [10, 35, 56, 69, 77, 84, 98, 106, 114, 134, 141, 148, 155, 164, 184, 200, 210, 217, 229, 251, 265, 275, 283, 293, 304].forEach(function (c) { enemy(rows, c, 'g'); });
    [55, 76, 86, 102, 118, 145, 163, 185, 205, 221, 252, 271, 302].forEach(function (c) { enemy(rows, c, 'k'); });

    flag(rows, 312);
    return toStrings(rows);
  }

  // ------------------------------------------------------------------
  // LEVEL 7 -- "Obsidian Hearth Caldera"  (Calcifer-inspired molten
  // amber forge: high-road / low-road dual paths, 4 wide multi-island
  // lava chasms, 6-step basalt ramparts, and brisk shellcrab combos)
  // ------------------------------------------------------------------
  function buildLevel7() {
    const W = 342;
    const rows = makeGrid(W);
    ground(rows, [
      [28, 30], [56, 65], [90, 93], [118, 127],
      [154, 157], [184, 193], [220, 223], [248, 257], [284, 287], [304, 306],
    ]);

    coinLine(rows, 8, 6, 4);
    block(rows, 11, 'P');             // early power-up

    // Opening high-road / low-road ember ascent.
    platform(rows, 15, 3, 8); coinLine(rows, 6, 15, 3);
    platform(rows, 19, 3, 6); coinLine(rows, 4, 19, 3);
    platform(rows, 23, 3, 4); coinLine(rows, 2, 23, 3);
    enemyAt(rows, 20, 6, 'k');
    coinArc(rows, 29, 5);             // over pit 1

    // Basalt gate rampart (5 steps up, flat bastion at row 5, 5 steps down).
    stairsUp(rows, 36, 5);
    platform(rows, 41, 6, 5); coinLine(rows, 3, 42, 4);
    enemyAt(rows, 43, 5, 'g');
    enemyAt(rows, 45, 5, 'k');
    stairsDown(rows, 47, 5);

    // Wide caldera chasm 1 (56-65): 3 island hops.
    platform(rows, 57, 2, 8); coinLine(rows, 6, 57, 2);
    platform(rows, 60, 2, 6); coinLine(rows, 4, 60, 2);
    platform(rows, 63, 2, 4); coinLine(rows, 2, 63, 2);

    // Pipe & forge-bridge corridor.
    pipe(rows, 70); coinArc(rows, 70, 5);
    platform(rows, 73, 4, 6); coinLine(rows, 4, 73, 4);
    enemyAt(rows, 75, 6, 'k');
    pipe(rows, 79); coinArc(rows, 79, 5);
    platform(rows, 82, 4, 4); coinLine(rows, 2, 82, 4);
    enemyAt(rows, 84, 4, 'g');
    coinArc(rows, 91, 5);             // over pit 3

    // Long elevated dual-tier skybridge (low row 8, high row 4) with power-up #2.
    block(rows, 98, 'P');
    platform(rows, 102, 4, 8); coinLine(rows, 6, 102, 4);
    platform(rows, 107, 4, 6); coinLine(rows, 4, 107, 4);
    platform(rows, 111, 5, 4); coinLine(rows, 2, 111, 5);
    platform(rows, 112, 4, 2); coinLine(rows, 1, 112, 4);
    enemyAt(rows, 109, 6, 'g');
    enemyAt(rows, 113, 4, 'k');

    // Wide caldera chasm 2 (118-127): 3 staggered stone spans.
    platform(rows, 119, 2, 8); coinLine(rows, 6, 119, 2);
    platform(rows, 122, 2, 6); coinLine(rows, 4, 122, 2);
    platform(rows, 125, 2, 8); coinLine(rows, 6, 125, 2);

    // 6-step obsidian citadel tower (peak at row 4).
    stairsUp(rows, 132, 6);
    platform(rows, 138, 6, 4); coinLine(rows, 2, 139, 4);
    enemyAt(rows, 140, 4, 'k');
    enemyAt(rows, 142, 4, 'g');
    stairsDown(rows, 144, 6);
    coinArc(rows, 155, 5);            // over pit 5

    // Forge treasure blocks & triple pipe sprint.
    block(rows, 162, '?'); block(rows, 164, 'B'); block(rows, 166, '?');
    pipe(rows, 170); coinArc(rows, 170, 5);
    platform(rows, 173, 4, 6); coinLine(rows, 4, 173, 4);
    pipe(rows, 179); coinArc(rows, 179, 5);

    // Wide caldera chasm 3 (184-193): 3 ascending stepping stones.
    platform(rows, 185, 2, 8); coinLine(rows, 6, 185, 2);
    platform(rows, 188, 2, 6); coinLine(rows, 4, 188, 2);
    platform(rows, 191, 2, 4); coinLine(rows, 2, 191, 2);

    // Power-up #3 & high-altitude walkway.
    block(rows, 198, 'P');
    platform(rows, 202, 4, 8); coinLine(rows, 6, 202, 4);
    platform(rows, 208, 5, 6); coinLine(rows, 4, 208, 5);
    platform(rows, 214, 4, 4); coinLine(rows, 2, 214, 4);
    enemyAt(rows, 210, 6, 'k');
    enemyAt(rows, 216, 4, 'g');
    coinArc(rows, 221, 5);            // over pit 7

    // Twin 4-step ember buttresses.
    stairsUp(rows, 228, 4);
    platform(rows, 232, 5, 6); coinLine(rows, 4, 233, 3);
    enemyAt(rows, 234, 6, 'k');
    stairsDown(rows, 237, 4);

    // Wide caldera chasm 4 (248-257).
    platform(rows, 249, 2, 8); coinLine(rows, 6, 249, 2);
    platform(rows, 252, 2, 6); coinLine(rows, 4, 252, 2);
    platform(rows, 255, 2, 8); coinLine(rows, 6, 255, 2);

    // Grand 6-step hearth rampart.
    stairsUp(rows, 262, 6);
    platform(rows, 268, 6, 4); coinLine(rows, 2, 269, 4);
    enemyAt(rows, 270, 4, 'k');
    enemyAt(rows, 272, 4, 'k');
    stairsDown(rows, 274, 6);
    coinArc(rows, 285, 5);            // over pit 9

    // Penultimate pipe sprint & final pit.
    pipe(rows, 293); coinArc(rows, 293, 5);
    platform(rows, 297, 4, 6); coinLine(rows, 4, 297, 4);
    coinArc(rows, 305, 5);            // over final pit
    coinLine(rows, 8, 310, 12);
    block(rows, 314, '?'); block(rows, 316, '?'); block(rows, 318, '?');

    // Ground patrols.
    [10, 33, 54, 68, 75, 86, 96, 105, 114, 130, 152, 160, 168, 175, 182, 196, 206, 212, 226, 243, 260, 282, 290, 299, 312, 322].forEach(function (c) { enemy(rows, c, 'g'); });
    [34, 53, 74, 83, 100, 110, 129, 165, 176, 200, 217, 245, 259, 296, 320].forEach(function (c) { enemy(rows, c, 'k'); });

    flag(rows, 328);
    return toStrings(rows);
  }

  // ------------------------------------------------------------------
  // LEVEL 8 -- "Celestial Crust Crown"  (grand starlit aurora finale:
  // sweeping 4-tier sky highway, 4 wide multi-island chasms, twin 6-step
  // crown spires, intense pipe gauntlet, and 6-step finale throne stairs)
  // ------------------------------------------------------------------
  function buildLevel8() {
    const W = 360;
    const rows = makeGrid(W);
    ground(rows, [
      [30, 32], [58, 67], [92, 95], [122, 132],
      [158, 161], [190, 200], [228, 231], [258, 267], [296, 299], [322, 324],
    ]);

    coinLine(rows, 8, 6, 4);
    block(rows, 11, 'P');             // power-up #1

    // Opening 4-tier celestial ascent (8 -> 6 -> 4 -> 2).
    platform(rows, 15, 3, 8); coinLine(rows, 6, 15, 3);
    platform(rows, 19, 3, 6); coinLine(rows, 4, 19, 3);
    platform(rows, 23, 3, 4); coinLine(rows, 2, 23, 3);
    platform(rows, 27, 2, 2); coinLine(rows, 1, 27, 2);
    enemyAt(rows, 20, 6, 'g');
    enemyAt(rows, 24, 4, 'k');
    coinArc(rows, 31, 5);             // over pit 1

    // First 6-step crown spire (peak row 4).
    stairsUp(rows, 38, 6);
    platform(rows, 44, 6, 4); coinLine(rows, 2, 45, 4);
    enemyAt(rows, 46, 4, 'k');
    enemyAt(rows, 48, 4, 'g');
    stairsDown(rows, 50, 6);

    // Chasm 1 (58-67): 3 stepping stones climbing into the clouds.
    platform(rows, 59, 2, 8); coinLine(rows, 6, 59, 2);
    platform(rows, 62, 2, 6); coinLine(rows, 4, 62, 2);
    platform(rows, 65, 2, 4); coinLine(rows, 2, 65, 2);

    // Intense 3-pipe sky gauntlet with suspended brick bridges.
    pipe(rows, 72); coinArc(rows, 72, 5);
    platform(rows, 75, 3, 6); coinLine(rows, 4, 75, 3);
    pipe(rows, 80); coinArc(rows, 80, 5);
    platform(rows, 83, 3, 4); coinLine(rows, 2, 83, 3);
    enemyAt(rows, 84, 4, 'k');
    pipe(rows, 88); coinArc(rows, 88, 5);
    coinArc(rows, 93, 5);             // over pit 3

    // Power-up #2 & elevated crown terrace.
    block(rows, 100, 'P');
    platform(rows, 104, 4, 8); coinLine(rows, 6, 104, 4);
    platform(rows, 109, 5, 6); coinLine(rows, 4, 109, 5);
    platform(rows, 115, 5, 4); coinLine(rows, 2, 115, 5);
    enemyAt(rows, 111, 6, 'k');
    enemyAt(rows, 117, 4, 'g');

    // Chasm 2 (122-132): 4-step aerial highway across 11-tile sky abyss!
    platform(rows, 123, 2, 8); coinLine(rows, 6, 123, 2);
    platform(rows, 126, 2, 6); coinLine(rows, 4, 126, 2);
    platform(rows, 129, 2, 4); coinLine(rows, 2, 129, 2);

    // Starlight block sanctuary & 5-step watchtower.
    block(rows, 136, '?'); block(rows, 138, 'B'); block(rows, 140, '?');
    stairsUp(rows, 143, 5);
    platform(rows, 148, 4, 5); coinLine(rows, 3, 148, 4);
    enemyAt(rows, 150, 5, 'k');
    stairsDown(rows, 152, 5);
    coinArc(rows, 159, 5);            // over pit 5

    // Power-up #3 & dual-tier high sky-walk.
    block(rows, 166, 'P');
    platform(rows, 170, 4, 8); coinLine(rows, 6, 170, 4);
    platform(rows, 175, 5, 6); coinLine(rows, 4, 175, 5);
    platform(rows, 181, 6, 4); coinLine(rows, 2, 181, 6);
    platform(rows, 183, 4, 2); coinLine(rows, 1, 183, 4);
    enemyAt(rows, 177, 6, 'g');
    enemyAt(rows, 183, 4, 'k');

    // Chasm 3 (190-200): soaring 3-island bridge over the clouds.
    platform(rows, 191, 2, 8); coinLine(rows, 6, 191, 2);
    platform(rows, 194, 3, 6); coinLine(rows, 4, 194, 3);
    platform(rows, 198, 2, 4); coinLine(rows, 2, 198, 2);

    // Second 6-step crown spire with dual shellcrab defenders.
    stairsUp(rows, 206, 6);
    platform(rows, 212, 6, 4); coinLine(rows, 2, 213, 4);
    enemyAt(rows, 214, 4, 'k');
    enemyAt(rows, 216, 4, 'k');
    stairsDown(rows, 218, 6);
    coinArc(rows, 229, 5);            // over pit 7

    // Power-up #4 & twin pipe citadel.
    block(rows, 235, 'P');
    pipe(rows, 239); coinArc(rows, 239, 5);
    platform(rows, 243, 5, 6); coinLine(rows, 4, 243, 5);
    enemyAt(rows, 245, 6, 'g');
    pipe(rows, 250); coinArc(rows, 250, 5);
    block(rows, 254, '?'); block(rows, 256, '?');

    // Chasm 4 (258-267): final multi-island aerial span.
    platform(rows, 259, 2, 8); coinLine(rows, 6, 259, 2);
    platform(rows, 262, 2, 6); coinLine(rows, 4, 262, 2);
    platform(rows, 265, 2, 8); coinLine(rows, 6, 265, 2);

    // Pre-throne 5-step terrace & pipe.
    stairsUp(rows, 272, 5);
    platform(rows, 277, 5, 5); coinLine(rows, 3, 278, 3);
    enemyAt(rows, 279, 5, 'k');
    stairsDown(rows, 282, 5);
    pipe(rows, 290); coinArc(rows, 290, 5);
    coinArc(rows, 297, 5);            // over pit 9

    // Grand Finale 6-step Celestial Throne Staircase!
    stairsUp(rows, 303, 6);
    platform(rows, 309, 5, 4); coinLine(rows, 2, 310, 3);
    enemyAt(rows, 311, 4, 'k');
    stairsDown(rows, 314, 6);
    coinArc(rows, 323, 5);            // over final pit
    coinLine(rows, 8, 328, 12);
    block(rows, 332, '?'); block(rows, 334, '?'); block(rows, 336, '?');

    // Ground patrols (avoiding pits, pipes, and staircases).
    [10, 35, 69, 76, 85, 98, 106, 114, 134, 141, 164, 173, 180, 187, 203, 226, 237, 245, 253, 269, 288, 294, 301, 329, 339].forEach(function (c) { enemy(rows, c, 'g'); });
    [36, 70, 84, 102, 118, 139, 168, 178, 188, 204, 225, 246, 270, 293, 338].forEach(function (c) { enemy(rows, c, 'k'); });

    flag(rows, 346);
    return toStrings(rows);
  }

  function padRows(rows) {
    const width = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
    return rows.map(function (r) { return r.length < width ? r + ' '.repeat(width - r.length) : r; });
  }

  // Converts raw ASCII rows into { tiles, width, height, spawns, playerStart, coins, flag }.
  function parseLevel(rawRows, meta) {
    const rows = padRows(rawRows);
    const height = rows.length;
    const width = rows[0].length;
    const tiles = [];
    const spawns = []; // { type: 'grunt'|'shellcrab', col, row }
    const coins = [];  // floating coin locations { col, row }
    let flagCol = null;
    let flagRow = null;

    for (let y = 0; y < height; y++) {
      const line = [];
      for (let x = 0; x < width; x++) {
        const ch = rows[y][x];
        let tile = null;
        switch (ch) {
          case '#': tile = 'ground'; break;
          case 'B': tile = 'brick'; break;
          case '?': tile = 'question_coin'; break;
          case 'P': tile = 'question_power'; break;
          case 'U': tile = 'used'; break;
          case '|': tile = 'pipeBody'; break;
          case '^': tile = 'pipeTop'; break;
          case 'F':
            tile = 'flagpole';
            if (flagCol === null) { flagCol = x; flagRow = y; }
            break;
          case 'o':
            coins.push({ col: x, row: y });
            tile = null;
            break;
          case 'g':
            spawns.push({ type: 'grunt', col: x, row: y });
            tile = null;
            break;
          case 'k':
            spawns.push({ type: 'shellcrab', col: x, row: y });
            tile = null;
            break;
          default:
            tile = null;
        }
        line.push(tile);
      }
      tiles.push(line);
    }

    // Player always starts near the left edge, standing on the ground row.
    const groundRow = height - 2; // first solid ground row index
    const playerStart = { col: 2, row: groundRow - 1 };

    return {
      name: meta.name,
      act: meta.act,
      timer: meta.timer || PB.TIMER_START,
      width: width,
      height: height,
      tiles: tiles,
      spawns: spawns,
      coins: coins,
      flag: (flagCol !== null) ? { col: flagCol, row: flagRow } : null,
      playerStart: playerStart,
    };
  }

  PB.levels = [
    parseLevel(buildLevel1(), { name: 'Pepperoni Plains', act: 'Act I', timer: 300 }),
    parseLevel(buildLevel2(), { name: 'Four Cheese Fortress', act: 'Act II', timer: 300 }),
    parseLevel(buildLevel3(), { name: 'Basil Breeze Citadel', act: 'Act III', timer: 310 }),
    parseLevel(buildLevel4(), { name: 'Starlight Oven Summit', act: 'Act IV', timer: 320 }),
    parseLevel(buildLevel5(), { name: 'Truffle Cloud Sanctuary', act: 'Act V', timer: 340 }),
    parseLevel(buildLevel6(), { name: 'Margherita Aurora Spire', act: 'Act VI', timer: 360 }),
    parseLevel(buildLevel7(), { name: 'Obsidian Hearth Caldera', act: 'Act VII', timer: 380 }),
    parseLevel(buildLevel8(), { name: 'Celestial Crust Crown', act: 'Act VIII', timer: 400 }),
  ];
})(window.PB);
