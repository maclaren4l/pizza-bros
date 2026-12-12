// Pizza Bros. -- procedural Studio Ghibli gouache/watercolor textures & cel-shading ramps.
// Generates cached THREE.CanvasTexture / DataTexture assets at boot so the game
// stays zero-build and works over file:// without external texture files.
window.PB = window.PB || {};

(function (PB) {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function toTexture(canvas, opts) {
    opts = opts || {};
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = opts.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = opts.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    if (opts.anisotropy) tex.anisotropy = opts.anisotropy;
    tex.needsUpdate = true;
    return tex;
  }

  // Soft 4-step painterly cel-shading gradient map (never harsh black shadows).
  function createToonGradient(levels) {
    const arr = levels || [92, 152, 214, 255];
    const data = new Uint8Array(arr.length * 4);
    for (let i = 0; i < arr.length; i++) {
      data[i * 4 + 0] = arr[i];
      data[i * 4 + 1] = arr[i];
      data[i * 4 + 2] = arr[i];
      data[i * 4 + 3] = 255;
    }
    const tex = new THREE.DataTexture(data, arr.length, 1, THREE.RGBAFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  // Painterly dabs helper for gouache feel.
  function paintDabs(ctx, w, h, count, colors, rand, minR, maxR) {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
      ctx.globalAlpha = 0.25 + rand() * 0.4;
      const x = rand() * w;
      const y = rand() * h;
      const rx = minR + rand() * (maxR - minR);
      const ry = rx * (0.45 + rand() * 0.55);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand() * Math.PI);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function createGrassTopTexture(isTwilight) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const rand = mulberry32(isTwilight ? 4102 : 1024);

    ctx.fillStyle = isTwilight ? '#5b8a66' : '#6cb852';
    ctx.fillRect(0, 0, 256, 256);

    paintDabs(
      ctx, 256, 256, 240,
      isTwilight
        ? ['#497558', '#6e9d70', '#87b079', '#3f6852', '#a8b878']
        : ['#5ca644', '#7dc95c', '#98d96c', '#4c943c', '#b7e27c'],
      rand, 6, 24
    );

    // Delicate hand-painted grass strokes.
    ctx.lineCap = 'round';
    for (let i = 0; i < 180; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const len = 6 + rand() * 10;
      ctx.strokeStyle = rand() > 0.45
        ? (isTwilight ? '#99bc80' : '#a8e474')
        : (isTwilight ? '#395d4a' : '#437e37');
      ctx.lineWidth = 1.5 + rand() * 1.5;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 3, y - len * 0.5, x + (rand() - 0.5) * 6, y - len);
      ctx.stroke();
    }

    // Tiny buttercups & clover petals.
    ctx.globalAlpha = 0.85;
    const flowerColors = isTwilight ? ['#ffe8a3', '#f7c5b4', '#fff5dc'] : ['#fff8d6', '#ffe066', '#ffd2dc'];
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = flowerColors[Math.floor(rand() * flowerColors.length)];
      ctx.beginPath();
      ctx.arc(rand() * 256, rand() * 256, 1.8 + rand() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return toTexture(c, { repeat: true, anisotropy: 4 });
  }

  function createSoilSideTexture(isTwilight) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const rand = mulberry32(isTwilight ? 8811 : 2204);

    // Base warm earth or golden-hour fortress stone.
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (isTwilight) {
      grad.addColorStop(0, '#8d7968');
      grad.addColorStop(0.35, '#736154');
      grad.addColorStop(1, '#54463f');
    } else {
      grad.addColorStop(0, '#b57446');
      grad.addColorStop(0.35, '#9b5c34');
      grad.addColorStop(1, '#784426');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    paintDabs(
      ctx, 256, 256, 170,
      isTwilight
        ? ['#9c8875', '#68584d', '#b39a82', '#5b4d46']
        : ['#c68452', '#874f2c', '#d19560', '#703d22'],
      rand, 8, 28
    );

    // Embedded hand-painted river pebbles / stone blocks.
    for (let i = 0; i < 22; i++) {
      const x = rand() * 256;
      const y = 36 + rand() * 208;
      const rx = 10 + rand() * 18;
      const ry = 7 + rand() * 12;
      ctx.fillStyle = isTwilight ? '#a89480' : '#c89b6e';
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, (rand() - 0.5) * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isTwilight ? '#463934' : '#5e321a';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.35;
      ctx.stroke();
    }

    // Lush overhanging mossy fringe along top edge.
    ctx.globalAlpha = 1;
    ctx.fillStyle = isTwilight ? '#52805e' : '#5ba643';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(256, 0);
    ctx.lineTo(256, 30);
    for (let x = 256; x >= 0; x -= 16) {
      const dip = 24 + Math.sin(x * 0.09) * 10 + rand() * 12;
      ctx.lineTo(x, dip);
    }
    ctx.closePath();
    ctx.fill();

    // Soft highlight strip along top grass lip.
    ctx.fillStyle = isTwilight ? '#86b27c' : '#96db6a';
    ctx.globalAlpha = 0.7;
    ctx.fillRect(0, 0, 256, 10);
    ctx.globalAlpha = 1;

    return toTexture(c, { repeat: true, anisotropy: 4 });
  }

  // Deep sub-surface earth / stone strata (used below the top ground row so no
  // extra grass stripe appears mid-cliff).
  function createSoilDeepTexture(isTwilight) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const rand = mulberry32(isTwilight ? 8819 : 2219);

    ctx.fillStyle = isTwilight ? '#625248' : '#854d2b';
    ctx.fillRect(0, 0, 256, 256);

    paintDabs(
      ctx, 256, 256, 190,
      isTwilight
        ? ['#746256', '#52443c', '#826e60', '#483b35']
        : ['#9a5d36', '#723f21', '#a86b42', '#64351c'],
      rand, 10, 30
    );

    for (let i = 0; i < 26; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const rx = 10 + rand() * 20;
      const ry = 7 + rand() * 13;
      ctx.fillStyle = isTwilight ? '#8a7868' : '#b27f54';
      ctx.globalAlpha = 0.36;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, (rand() - 0.5) * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isTwilight ? '#3d312c' : '#522a14';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.30;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return toTexture(c, { repeat: true, anisotropy: 4 });
  }

  function createBrickTexture(isTwilight) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const rand = mulberry32(isTwilight ? 5120 : 3309);

    // Mortar background.
    ctx.fillStyle = isTwilight ? '#4f423d' : '#6c4932';
    ctx.fillRect(0, 0, 256, 256);

    const rows = 4;
    const cols = 2;
    const bh = 256 / rows;
    const bw = 256 / cols;
    const palette = isTwilight
      ? ['#c48a64', '#b57b58', '#d19870', '#a66e4e', '#c9936c']
      : ['#d27948', '#c1683a', '#de8b56', '#b85f34', '#cf7f4c'];

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * bw + offset + 4;
        const y = r * bh + 4;
        const w = bw - 8;
        const h = bh - 8;
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
        roundRect(ctx, x, y, w, h, 7);
        ctx.fill();

        // Top sunlit bevel.
        ctx.fillStyle = 'rgba(255, 242, 210, 0.28)';
        roundRect(ctx, x + 3, y + 3, w - 6, h * 0.28, 4);
        ctx.fill();

        // Bottom warm shadow.
        ctx.fillStyle = 'rgba(65, 30, 18, 0.22)';
        roundRect(ctx, x + 3, y + h * 0.72, w - 6, h * 0.22, 4);
        ctx.fill();
      }
    }

    // Painterly texture specks & tiny moss corners.
    paintDabs(ctx, 256, 256, 65, ['#fff2d6', '#5e321a', '#7aa85c'], rand, 3, 10);
    return toTexture(c, { anisotropy: 4 });
  }

  function createQuestionTexture(isTwilight) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const rand = mulberry32(isTwilight ? 7001 : 7000);

    // Warm carved golden-amber shrine wood/ceramic block.
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#ffd872');
    grad.addColorStop(0.5, '#f2b144');
    grad.addColorStop(1, '#cf8428');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    paintDabs(ctx, 256, 256, 70, ['#ffe89e', '#e59a32', '#fff3c4'], rand, 6, 20);

    // Hand-carved inset frame.
    ctx.strokeStyle = '#8b4d16';
    ctx.lineWidth = 12;
    roundRect(ctx, 14, 14, 228, 228, 18);
    ctx.stroke();

    ctx.strokeStyle = '#fff1b8';
    ctx.lineWidth = 4;
    roundRect(ctx, 24, 24, 208, 208, 14);
    ctx.stroke();

    // Brass corner rivets.
    const rivets = [[38, 38], [218, 38], [38, 218], [218, 218]];
    rivets.forEach(function (pt) {
      ctx.fillStyle = '#8b4d16';
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3be';
      ctx.beginPath();
      ctx.arc(pt[0] - 2, pt[1] - 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Warm hand-painted '?' emblem with soft drop shadow.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 148px Georgia, "Times New Roman", serif';
    ctx.fillStyle = 'rgba(116, 56, 12, 0.72)';
    ctx.fillText('?', 134, 142);
    ctx.fillStyle = '#fff9e2';
    ctx.fillText('?', 128, 134);

    return toTexture(c, { anisotropy: 4 });
  }

  function createUsedBlockTexture(isTwilight) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const rand = mulberry32(9901);

    ctx.fillStyle = isTwilight ? '#7e736c' : '#a88c6c';
    ctx.fillRect(0, 0, 256, 256);
    paintDabs(
      ctx, 256, 256, 110,
      isTwilight ? ['#968a82', '#645a54', '#728c68'] : ['#bda282', '#8f7458', '#7ba35e'],
      rand, 6, 20
    );

    ctx.strokeStyle = 'rgba(58, 42, 30, 0.55)';
    ctx.lineWidth = 10;
    roundRect(ctx, 14, 14, 228, 228, 16);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 248, 232, 0.25)';
    ctx.lineWidth = 4;
    roundRect(ctx, 24, 24, 208, 208, 12);
    ctx.stroke();

    return toTexture(c, { anisotropy: 4 });
  }

  function createPipeTexture(isTwilight) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const rand = mulberry32(isTwilight ? 6602 : 6601);

    // Glazed celadon-jade ceramic chimney/pipe texture.
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    if (isTwilight) {
      grad.addColorStop(0, '#3e6e66');
      grad.addColorStop(0.28, '#6ca394');
      grad.addColorStop(0.55, '#538a7c');
      grad.addColorStop(1, '#315953');
    } else {
      grad.addColorStop(0, '#448358');
      grad.addColorStop(0.28, '#82c57c');
      grad.addColorStop(0.55, '#5da363');
      grad.addColorStop(1, '#366d48');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle pottery glaze banding & painterly dabs.
    paintDabs(ctx, 256, 256, 90, ['#b6e4a0', '#2c593c', '#ffffff'], rand, 6, 18);

    // Vertical ceramic sheen highlight.
    ctx.fillStyle = 'rgba(255, 255, 240, 0.24)';
    ctx.fillRect(58, 0, 26, 256);

    // Gentle moss creeping up from bottom.
    ctx.fillStyle = isTwilight ? 'rgba(104, 142, 92, 0.45)' : 'rgba(130, 188, 86, 0.45)';
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.arc(rand() * 256, 224 + rand() * 32, 10 + rand() * 14, 0, Math.PI * 2);
      ctx.fill();
    }

    return toTexture(c, { repeat: true, anisotropy: 4 });
  }

  function createFoliageTexture(isTwilight) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const rand = mulberry32(isTwilight ? 812 : 412);

    ctx.fillStyle = isTwilight ? '#4c755f' : '#589c4c';
    ctx.fillRect(0, 0, 256, 256);

    paintDabs(
      ctx, 256, 256, 280,
      isTwilight
        ? ['#3a5e4e', '#658f6e', '#86aa74', '#b0a86e', '#2f4e44']
        : ['#43823d', '#6db655', '#92cf64', '#b9e078', '#356d34'],
      rand, 8, 24
    );

    return toTexture(c, { repeat: true });
  }

  function createWoodTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const rand = mulberry32(5512);
    ctx.fillStyle = '#99643c';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) {
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(68, 38, 18, 0.32)' : 'rgba(214, 166, 114, 0.24)';
      ctx.lineWidth = 2 + rand() * 5;
      const x = rand() * 256;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + (rand() - 0.5) * 12, 85, x + (rand() - 0.5) * 12, 170, x, 256);
      ctx.stroke();
    }
    return toTexture(c, { repeat: true });
  }

  function createRoofTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const rand = mulberry32(7331);
    ctx.fillStyle = '#c45e3e';
    ctx.fillRect(0, 0, 256, 256);
    const palette = ['#cf6a48', '#b85436', '#da7b54', '#a84a2f'];
    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      const offset = (row % 2) * 16;
      for (let col = -1; col < 9; col++) {
        const x = col * 32 + offset;
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
        ctx.beginPath();
        ctx.arc(x + 16, y + 12, 18, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = 'rgba(72, 26, 14, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    return toTexture(c, { repeat: true });
  }

  function createCheeseTexture() {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    const rand = mulberry32(909);
    ctx.fillStyle = '#ffd559';
    ctx.fillRect(0, 0, 128, 128);
    paintDabs(ctx, 128, 128, 90, ['#ffe588', '#f2b830', '#ffefc0', '#e8a224'], rand, 4, 14);
    return toTexture(c);
  }

  function createCrustTexture() {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    const rand = mulberry32(910);
    ctx.fillStyle = '#dfa056';
    ctx.fillRect(0, 0, 128, 128);
    paintDabs(ctx, 128, 128, 90, ['#ebb46c', '#c6823a', '#f2c786', '#b06c2a'], rand, 4, 14);
    return toTexture(c);
  }

  // Crisp cached floating score/callout texture for 3D Sprites.
  const scoreCache = Object.create(null);
  function getScoreTexture(text) {
    if (scoreCache[text]) return scoreCache[text];
    const c = makeCanvas(256, 96);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 96);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 48px Georgia, "Trebuchet MS", serif';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 11;
    ctx.strokeStyle = '#4a2b16';
    ctx.strokeText(text, 128, 50);
    ctx.fillStyle = text === 'GROW!' ? '#ffe98a' : '#fff8de';
    ctx.fillText(text, 128, 50);
    const tex = toTexture(c);
    scoreCache[text] = tex;
    return tex;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // Build and cache shared texture sets for Day Meadow (Level 1) and Twilight Sky Fortress (Level 2).
  let built = null;
  function build() {
    if (built) return built;
    const toon4 = createToonGradient([105, 162, 218, 255]);
    const toonSoft = createToonGradient([128, 178, 224, 255]);
    built = {
      toon4: toon4,
      toonSoft: toonSoft,
      wood: createWoodTexture(),
      roof: createRoofTexture(),
      cheese: createCheeseTexture(),
      crust: createCrustTexture(),
      themes: [
        {
          grassTop: createGrassTopTexture(false),
          soilSide: createSoilSideTexture(false),
          soilDeep: createSoilDeepTexture(false),
          brick: createBrickTexture(false),
          question: createQuestionTexture(false),
          used: createUsedBlockTexture(false),
          pipe: createPipeTexture(false),
          foliage: createFoliageTexture(false),
        },
        {
          grassTop: createGrassTopTexture(true),
          soilSide: createSoilSideTexture(true),
          soilDeep: createSoilDeepTexture(true),
          brick: createBrickTexture(true),
          question: createQuestionTexture(true),
          used: createUsedBlockTexture(true),
          pipe: createPipeTexture(true),
          foliage: createFoliageTexture(true),
        },
      ],
    };
    // Act III (Basil Breeze Citadel) shares crisp airy day textures;
    // Act IV (Starlight Oven Summit) shares weathered twilight stone textures.
    built.themes.push(built.themes[0]);
    built.themes.push(built.themes[1]);
    return built;
  }

  PB.textures3d = {
    build: build,
    getScoreTexture: getScoreTexture,
  };
})(window.PB);
