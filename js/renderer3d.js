// Pizza Bros. -- Three.js Studio Ghibli 3D Renderer.
// Renders the 2D physics world as a lush, cel-shaded 2.5D Studio Ghibli diorama
// with painterly gouache textures, swaying grass, Miyazaki summer clouds,
// articulated 3D Pizza Hero, forest spirit enemies, and atmospheric lighting.
window.PB = window.PB || {};

(function (PB) {
  'use strict';

  const TILE = PB.TILE;

  // Theme palettes for Acts I-VIII.
  const THEMES = [
    {
      name: 'meadow',
      skyTop: 0x3b86de,
      skyMid: 0x7fd0ec,
      skyHorizon: 0xfff0c8,
      sunColor: 0xfff7d6,
      sunDir: new THREE.Vector3(0.42, 0.56, -0.71).normalize(),
      fogColor: 0xd4edd6,
      fogNear: 30,
      fogFar: 98,
      hemiSky: 0x9cdbff,
      hemiGround: 0x6ea858,
      hemiIntensity: 0.92,
      dirColor: 0xfff3d4,
      dirIntensity: 1.38,
      hillColors: [0x6bb85c, 0x5ca468, 0x68978d],
      cloudColor: 0xfffaf0,
      cloudShade: 0xd4e6f5,
      moteColor: 0xfffbe0,
      isTwilight: false,
      hasFloatingIslands: false,
      hasAurora: false,
    },
    {
      name: 'fortress',
      skyTop: 0x263869,
      skyMid: 0xb76f82,
      skyHorizon: 0xffc07a,
      sunColor: 0xffd58a,
      sunDir: new THREE.Vector3(0.48, 0.28, -0.83).normalize(),
      fogColor: 0xe3a88b,
      fogNear: 28,
      fogFar: 96,
      hemiSky: 0xd99bb0,
      hemiGround: 0x6b5c4f,
      hemiIntensity: 0.88,
      dirColor: 0xffd096,
      dirIntensity: 1.32,
      hillColors: [0x587f64, 0x5b6c75, 0x615d7c],
      cloudColor: 0xffdfca,
      cloudShade: 0xc28a9e,
      moteColor: 0xffe484,
      isTwilight: true,
      hasFloatingIslands: true,
      hasAurora: false,
    },
    {
      name: 'citadel',
      skyTop: 0x1d6c88,
      skyMid: 0x5ec2b7,
      skyHorizon: 0xe8f7e4,
      sunColor: 0xf4ffec,
      sunDir: new THREE.Vector3(0.36, 0.62, -0.70).normalize(),
      fogColor: 0xcbeee2,
      fogNear: 28,
      fogFar: 96,
      hemiSky: 0x9ef0df,
      hemiGround: 0x4c8a6c,
      hemiIntensity: 0.94,
      dirColor: 0xf4ffe8,
      dirIntensity: 1.36,
      hillColors: [0x4c9e82, 0x458b84, 0x548399],
      cloudColor: 0xf7fff8,
      cloudShade: 0xbbe2db,
      moteColor: 0xe6fff2,
      isTwilight: false,
      hasFloatingIslands: true,
      hasAurora: false,
      foliageTint: 0xdaf5ea,
    },
    {
      name: 'summit',
      skyTop: 0x12193a,
      skyMid: 0x3b3d7a,
      skyHorizon: 0xc97b74,
      sunColor: 0xffeaad,
      sunDir: new THREE.Vector3(0.42, 0.44, -0.79).normalize(),
      fogColor: 0x4f4875,
      fogNear: 28,
      fogFar: 98,
      hemiSky: 0x8ea0dc,
      hemiGround: 0x3f364e,
      hemiIntensity: 0.86,
      dirColor: 0xffe0a8,
      dirIntensity: 1.28,
      hillColors: [0x33475c, 0x323b59, 0x383254],
      cloudColor: 0xd9c7e6,
      cloudShade: 0x6f6899,
      moteColor: 0xffe878,
      isTwilight: true,
      hasFloatingIslands: true,
      hasAurora: false,
      grassTint: 0xdce2f5,
    },
    {
      name: 'sanctuary',
      skyTop: 0x6a9ed9,
      skyMid: 0xf0b5a4,
      skyHorizon: 0xfff3d9,
      sunColor: 0xfff8dc,
      sunDir: new THREE.Vector3(0.34, 0.42, -0.84).normalize(),
      fogColor: 0xf6dfd0,
      fogNear: 28,
      fogFar: 98,
      hemiSky: 0xffd7c2,
      hemiGround: 0x8a9c63,
      hemiIntensity: 0.96,
      dirColor: 0xfff1cf,
      dirIntensity: 1.40,
      hillColors: [0x82b36a, 0x9ca676, 0xb89da0],
      cloudColor: 0xfff6ea,
      cloudShade: 0xe8c7be,
      moteColor: 0xfff3b8,
      isTwilight: false,
      hasFloatingIslands: true,
      hasAurora: false,
      grassTint: 0xfff3dc,
      brickTint: 0xffe8d2,
      foliageTint: 0xfaf0d2,
    },
    {
      name: 'aurora',
      skyTop: 0x0b2530,
      skyMid: 0x1d6a6c,
      skyHorizon: 0x8ad8c0,
      sunColor: 0xd8fff2,
      sunDir: new THREE.Vector3(0.38, 0.52, -0.76).normalize(),
      fogColor: 0x326a6c,
      fogNear: 28,
      fogFar: 98,
      hemiSky: 0x7ef0d0,
      hemiGround: 0x2f4d4a,
      hemiIntensity: 0.90,
      dirColor: 0xdcfef2,
      dirIntensity: 1.26,
      hillColors: [0x2c6b60, 0x28565c, 0x254052],
      cloudColor: 0xc2f0e6,
      cloudShade: 0x4b8786,
      moteColor: 0x9effe4,
      isTwilight: true,
      hasFloatingIslands: true,
      hasAurora: true,
      auroraColor: 0x5effb8,
      grassTint: 0xd0f2e6,
      foliageTint: 0xc6efe2,
      brickTint: 0xd8e8e6,
    },
    {
      name: 'caldera',
      skyTop: 0x3b1724,
      skyMid: 0xb24a34,
      skyHorizon: 0xffb35c,
      sunColor: 0xffe08a,
      sunDir: new THREE.Vector3(0.46, 0.24, -0.85).normalize(),
      fogColor: 0xc96c4c,
      fogNear: 26,
      fogFar: 94,
      hemiSky: 0xffa675,
      hemiGround: 0x5c3429,
      hemiIntensity: 0.90,
      dirColor: 0xffc878,
      dirIntensity: 1.38,
      hillColors: [0x5e3b38, 0x4c3036, 0x3f2632],
      cloudColor: 0xffc79e,
      cloudShade: 0x994a42,
      moteColor: 0xffd25a,
      isTwilight: true,
      hasFloatingIslands: true,
      hasAurora: false,
      grassTint: 0xd6b078,
      soilTint: 0xe6b49c,
      brickTint: 0xf7c2a8,
      foliageTint: 0xe0a06a,
    },
    {
      name: 'crown',
      skyTop: 0x101c4a,
      skyMid: 0x4c448c,
      skyHorizon: 0xf0c2b0,
      sunColor: 0xfff5cc,
      sunDir: new THREE.Vector3(0.40, 0.50, -0.77).normalize(),
      fogColor: 0x625a94,
      fogNear: 28,
      fogFar: 102,
      hemiSky: 0xc2b8f5,
      hemiGround: 0x463d5e,
      hemiIntensity: 0.92,
      dirColor: 0xfff0c4,
      dirIntensity: 1.34,
      hillColors: [0x3c4d73, 0x434273, 0x544473],
      cloudColor: 0xf0e6fa,
      cloudShade: 0x897eb5,
      moteColor: 0xfff08a,
      isTwilight: true,
      hasFloatingIslands: true,
      hasAurora: true,
      auroraColor: 0x9ee6ff,
      grassTint: 0xe8e2f8,
      brickTint: 0xf5eadc,
      foliageTint: 0xe2dcf5,
    },
  ];

  // Deterministic PRNG for scenic placement.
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

  function Renderer3D() {
    this.container = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.tex = null;

    this.themeIndex = 0;
    this.levelGroup = null;
    this.entityGroup = null;
    this.fxGroup = null;
    this.skyMesh = null;
    this.skyUniforms = null;

    this.dirLight = null;
    this.dirTarget = null;
    this.hemiLight = null;
    this.fillLight = null;

    // Level dynamic state
    this.levelWidth = 220;
    this.levelHeight = 12;
    this.tileMeshes = new Map();
    this.questionMeshes = [];
    this.windmills = [];
    this.trees = [];
    this.clouds = [];
    this.smokePuffs = [];
    this.chimneyPos = null;
    this.flagClothMesh = null;
    this.flagBasePositions = null;
    this.grassUniforms = { uTime: { value: 0 } };
    this.motes = null;
    this.moteData = [];

    // Entity mesh pools / maps
    this.playerRig = null;
    this.playerShadow = null;
    this.playerAnim = {
      yaw: 0.25,
      squashY: 1,
      squashXZ: 1,
      wasOnGround: true,
      wasBig: false,
      runPhase: 0,
      stepDustTimer: 0,
    };

    this.enemyMeshes = new Map();
    this.coinMeshes = new Map();
    this.risingCoinMeshes = new Map();
    this.powerupMeshes = new Map();
    this.particleMeshes = new Map();
    this.burstFx = [];

    // Camera state
    this.camPos = new THREE.Vector3(8, 5.2, 13.5);
    this.camLook = new THREE.Vector3(8, 4.4, 0);
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.titleOrbitTime = 0;

    // Shared reusable geometries & materials
    this.shared = null;
    this.themeMats = [];
    this.currentLevelRef = null;
  }

  // Coordinate conversions: 2D logical pixels -> 3D world units (1 tile = 1 unit).
  Renderer3D.prototype.toX = function (px) { return px / TILE; };
  Renderer3D.prototype.toY = function (py) { return this.levelHeight - py / TILE; };

  Renderer3D.prototype.init = function (container) {
    this.container = container;
    this.tex = PB.textures3d.build();

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.id = 'game-webgl';
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      36,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.2,
      260
    );

    this.initLights();
    this.initSky();
    this.initSharedAssets();

    this.levelGroup = new THREE.Group();
    this.entityGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.scene.add(this.levelGroup);
    this.scene.add(this.entityGroup);
    this.scene.add(this.fxGroup);

    this.initPlayerRig();
    this.initAmbientMotes();

    const self = this;
    window.addEventListener('resize', function () { self.resize(); });
  };

  Renderer3D.prototype.resize = function () {
    if (!this.renderer || !this.container) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  Renderer3D.prototype.initLights = function () {
    this.hemiLight = new THREE.HemisphereLight(0x9cdbff, 0x6ea858, 0.92);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff3d4, 1.38);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 1024;
    this.dirLight.shadow.mapSize.height = 1024;
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 65;
    this.dirLight.shadow.camera.left = -22;
    this.dirLight.shadow.camera.right = 22;
    this.dirLight.shadow.camera.top = 18;
    this.dirLight.shadow.camera.bottom = -10;
    this.dirLight.shadow.bias = -0.0008;
    this.dirLight.shadow.normalBias = 0.03;

    this.dirTarget = new THREE.Object3D();
    this.scene.add(this.dirTarget);
    this.dirLight.target = this.dirTarget;
    this.scene.add(this.dirLight);

    // Soft cool-warm front rim fill so hero face & details stay legible.
    this.fillLight = new THREE.DirectionalLight(0xdff0ff, 0.34);
    this.fillLight.position.set(-8, 6, 14);
    this.scene.add(this.fillLight);
  };

  Renderer3D.prototype.initSky = function () {
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(THEMES[0].skyTop) },
      uMidColor: { value: new THREE.Color(THEMES[0].skyMid) },
      uHorizonColor: { value: new THREE.Color(THEMES[0].skyHorizon) },
      uSunColor: { value: new THREE.Color(THEMES[0].sunColor) },
      uSunDir: { value: THEMES[0].sunDir.clone() },
      uTime: { value: 0 },
      uAurora: { value: 0 },
      uAuroraColor: { value: new THREE.Color(0x5effb8) },
    };

    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: [
        'varying vec3 vWorldDir;',
        'void main() {',
        '  vWorldDir = normalize(position);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uTopColor;',
        'uniform vec3 uMidColor;',
        'uniform vec3 uHorizonColor;',
        'uniform vec3 uSunColor;',
        'uniform vec3 uSunDir;',
        'uniform float uTime;',
        'uniform float uAurora;',
        'uniform vec3 uAuroraColor;',
        'varying vec3 vWorldDir;',
        'void main() {',
        '  vec3 dir = normalize(vWorldDir);',
        '  float h = clamp(dir.y, -0.15, 1.0);',
        '  float t1 = smoothstep(-0.08, 0.24, h);',
        '  float t2 = smoothstep(0.18, 0.78, h);',
        '  vec3 col = mix(uHorizonColor, uMidColor, t1);',
        '  col = mix(col, uTopColor, t2);',
        '  // Painterly sunlit haze band near horizon',
        '  float haze = exp(-abs(h - 0.04) * 9.0) * 0.16;',
        '  col += uHorizonColor * haze;',
        '  // Soft Miyazaki sun disk & atmospheric halo',
        '  float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);',
        '  col += uSunColor * pow(sunAmt, 14.0) * 0.38;',
        '  col += uSunColor * smoothstep(0.9965, 0.9988, sunAmt) * 0.85;',
        '  // Subtle high-altitude wispy gouache cloud streaks',
        '  float wisp = sin(dir.x * 11.0 + uTime * 0.06) * cos(dir.z * 7.0 - uTime * 0.04);',
        '  float wispMask = smoothstep(0.08, 0.32, h) * (1.0 - smoothstep(0.45, 0.82, h));',
        '  col = mix(col, mix(uHorizonColor, vec3(1.0), 0.55), max(0.0, wisp) * wispMask * 0.10);',
        '  // Shimmering Ghibli aurora ribbons (Acts VI & VIII)',
        '  if (uAurora > 0.01) {',
        '    float wave1 = sin(dir.x * 9.0 + uTime * 0.35) * 0.06 + cos(dir.x * 16.0 - uTime * 0.22) * 0.03;',
        '    float ribbon1 = exp(-abs(h - (0.34 + wave1)) * 18.0);',
        '    float ribbon2 = exp(-abs(h - (0.48 - wave1 * 0.8)) * 22.0) * 0.65;',
        '    float curtain = 0.65 + 0.35 * sin(dir.x * 28.0 + uTime * 0.9);',
        '    col += uAuroraColor * (ribbon1 + ribbon2) * curtain * uAurora * 0.36;',
        '  }',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });

    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 24), skyMat);
    this.scene.add(this.skyMesh);
  };

  Renderer3D.prototype.initSharedAssets = function () {
    const grad = this.tex.toon4;
    const gradSoft = this.tex.toonSoft;

    function toon(params) {
      return new THREE.MeshToonMaterial(Object.assign({ gradientMap: grad }, params));
    }

    // Build per-theme materials mapped from THEMES onto the cached day/twilight texture sets.
    const selfTex = this.tex;
    this.themeMats = THEMES.map(function (th) {
      const t = selfTex.themes[th.isTwilight ? 1 : 0];
      const grassMat = toon({ map: t.grassTop, color: th.grassTint || 0xffffff });
      const soilMat = toon({ map: t.soilSide, color: th.soilTint || 0xffffff });
      const soilDeepMat = toon({ map: t.soilDeep, color: th.soilTint || 0xffffff });
      const brickMat = toon({ map: t.brick, color: th.brickTint || 0xffffff });
      const questionMat = toon({
        map: t.question,
        color: 0xffffff,
        emissive: new THREE.Color(th.isTwilight ? 0x6b3a0c : 0x4a2906),
        emissiveIntensity: 0.35,
      });
      const usedMat = toon({ map: t.used, color: th.brickTint || 0xffffff });
      const pipeMat = toon({ map: t.pipe, color: 0xffffff });
      const foliageMat = toon({ map: t.foliage, color: th.foliageTint || 0xffffff });

      return {
        grassMat: grassMat,
        soilMat: soilMat,
        soilDeepMat: soilDeepMat,
        brickMat: brickMat,
        questionMat: questionMat,
        usedMat: usedMat,
        pipeMat: pipeMat,
        foliageMat: foliageMat,
      };
    });

    // Shared character & prop materials.
    this.shared = {
      outlineMat: new THREE.MeshBasicMaterial({ color: 0x3b2416, side: THREE.BackSide }),
      crustMat: toon({ map: this.tex.crust, color: 0xffffff }),
      cheeseMat: toon({ map: this.tex.cheese, color: 0xffffff }),
      pepperoniMat: toon({ color: 0xc93b2b }),
      basilMat: toon({ color: 0x4ca64c }),
      shirtMat: toon({ color: 0xd94538 }),
      overallsMat: toon({ color: 0x3363b8 }),
      brassMat: toon({ color: 0xf7cf52, emissive: new THREE.Color(0x5a3c06), emissiveIntensity: 0.25 }),
      gloveMat: toon({ color: 0xfff8ec }),
      shoeMat: toon({ color: 0x663e24 }),
      scarfMat: toon({ color: 0xe6533e, side: THREE.DoubleSide }),
      eyeMat: new THREE.MeshBasicMaterial({ color: 0x241610 }),
      eyeSpecMat: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      cheekMat: new THREE.MeshBasicMaterial({ color: 0xf58b7e, transparent: true, opacity: 0.72 }),
      chefHatMat: toon({ color: 0xfffcf2, gradientMap: gradSoft }),

      woodMat: toon({ map: this.tex.wood, color: 0xffffff }),
      stuccoMat: toon({ color: 0xf9efd8, gradientMap: gradSoft }),
      roofMat: toon({ map: this.tex.roof, color: 0xffffff }),
      windowGlowMat: new THREE.MeshBasicMaterial({ color: 0xffe494 }),
      pipeHoleMat: new THREE.MeshBasicMaterial({ color: 0x1a281d }),

      // Enemies
      gruntCapMat: toon({ color: 0xc84534 }),
      gruntSpotMat: toon({ color: 0xfff3d8 }),
      gruntBodyMat: toon({ color: 0xf0d2a8 }),
      gruntFootMat: toon({ color: 0x6d452c }),
      crabShellMat: toon({ color: 0x3d9978 }),
      crabRimMat: toon({ color: 0xe8c77b }),
      crabBodyMat: toon({ color: 0xf2c996 }),

      // Collectibles
      coinMat: toon({
        color: 0xffd54a,
        emissive: new THREE.Color(0x7a4f06),
        emissiveIntensity: 0.35,
      }),
      coinInnerMat: toon({ color: 0xfff2a8, emissive: new THREE.Color(0x885c10), emissiveIntensity: 0.4 }),
      powerupGlowMat: new THREE.MeshBasicMaterial({
        color: 0xffe37d,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      }),

      // Particles & shadows
      dustMat: new THREE.MeshBasicMaterial({ color: 0xfff6e0, transparent: true, opacity: 0.72 }),
      sparkleMat: new THREE.MeshBasicMaterial({ color: 0xffe985, transparent: true, opacity: 0.92 }),
      shadowMat: new THREE.MeshBasicMaterial({
        color: 0x24303a,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),

      // Reusable geometries
      blockGeo: new THREE.BoxGeometry(0.98, 0.98, 1.16),
      coinGeo: new THREE.CylinderGeometry(0.32, 0.32, 0.11, 18),
      coinRingGeo: new THREE.CylinderGeometry(0.22, 0.22, 0.13, 14),
      debrisGeo: new THREE.DodecahedronGeometry(0.16, 0),
      dustGeo: new THREE.SphereGeometry(0.18, 8, 6),
      sparkleGeo: new THREE.OctahedronGeometry(0.12, 0),
      shadowGeo: new THREE.CircleGeometry(0.42, 16),
    };
    this.shared.shadowGeo.rotateX(-Math.PI / 2);
  };

  // =====================================================================
  // PIZZA HERO 3D ARTICULATED RIG
  // =====================================================================
  Renderer3D.prototype.initPlayerRig = function () {
    const s = this.shared;
    const root = new THREE.Group();
    const bodyScale = new THREE.Group(); // animated squash & stretch + big scale
    root.add(bodyScale);

    // Torso (vermilion shirt + cobalt overalls).
    const torso = new THREE.Group();
    torso.position.y = 0.44;
    bodyScale.add(torso);

    const shirtMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.28, 12), s.shirtMat);
    shirtMesh.position.y = 0.08;
    shirtMesh.castShadow = true;
    torso.add(shirtMesh);

    const overallsMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.23, 0.22, 12), s.overallsMat);
    overallsMesh.position.y = -0.06;
    overallsMesh.castShadow = true;
    torso.add(overallsMesh);

    // Overall bib & brass buttons on front (+Z).
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.08), s.overallsMat);
    bib.position.set(0, 0.06, 0.21);
    torso.add(bib);

    [-0.08, 0.08].forEach(function (bx) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), s.brassMat);
      btn.position.set(bx, 0.10, 0.255);
      torso.add(btn);
    });

    // Fluttering Ghibli red scarf around neck + 3 animated tail segments.
    const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.055, 8, 16), s.scarfMat);
    scarfCollar.rotation.x = Math.PI / 2;
    scarfCollar.position.y = 0.20;
    torso.add(scarfCollar);

    const scarfSegs = [];
    let parentSeg = torso;
    for (let i = 0; i < 3; i++) {
      const pivot = new THREE.Group();
      if (i === 0) pivot.position.set(0, 0.19, -0.18);
      else pivot.position.set(0, -0.03, -0.16);
      const segMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.14 - i * 0.02, 0.04, 0.18),
        s.scarfMat
      );
      segMesh.position.z = -0.08;
      segMesh.castShadow = true;
      pivot.add(segMesh);
      parentSeg.add(pivot);
      scarfSegs.push(pivot);
      parentSeg = pivot;
    }

    // Arms with white gloves.
    function makeArm(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.26, 0.14, 0);
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.14, 6, 8), s.shirtMat);
      sleeve.position.y = -0.10;
      sleeve.castShadow = true;
      pivot.add(sleeve);
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), s.gloveMat);
      glove.position.y = -0.22;
      glove.castShadow = true;
      pivot.add(glove);
      torso.add(pivot);
      return pivot;
    }
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    // Legs with brown leather shoes.
    function makeLeg(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.12, 0.28, 0);
      const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.18, 10), s.overallsMat);
      pant.position.y = -0.10;
      pant.castShadow = true;
      pivot.add(pant);
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), s.shoeMat);
      shoe.scale.set(0.95, 0.68, 1.32);
      shoe.position.set(0, -0.21, 0.04);
      shoe.castShadow = true;
      pivot.add(shoe);
      bodyScale.add(pivot);
      return pivot;
    }
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);

    // Iconic 3D Pizza-Slice Head (point down at neck, golden baked crust across top!).
    const head = new THREE.Group();
    head.position.set(0, 0.68, 0);
    bodyScale.add(head);

    const sliceShape = new THREE.Shape();
    sliceShape.moveTo(0, -0.05);
    sliceShape.lineTo(0.40, 0.48);
    sliceShape.quadraticCurveTo(0, 0.56, -0.40, 0.48);
    sliceShape.closePath();

    const cheeseGeo = new THREE.ExtrudeGeometry(sliceShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.035,
      bevelSegments: 3,
    });
    cheeseGeo.center();
    const cheeseMesh = new THREE.Mesh(cheeseGeo, s.cheeseMat);
    cheeseMesh.position.y = 0.24;
    cheeseMesh.castShadow = true;
    head.add(cheeseMesh);

    // Subtle hand-inked Ghibli outline around the pizza head.
    const headOutline = new THREE.Mesh(cheeseGeo, s.outlineMat);
    headOutline.position.copy(cheeseMesh.position);
    headOutline.scale.setScalar(1.06);
    head.add(headOutline);

    // Curved golden baked crust roll along the top rim of the slice.
    const crustCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.41, 0.48, 0),
      new THREE.Vector3(0, 0.57, 0),
      new THREE.Vector3(0.41, 0.48, 0)
    );
    const crustGeo = new THREE.TubeGeometry(crustCurve, 14, 0.115, 10, false);
    const crustMesh = new THREE.Mesh(crustGeo, s.crustMat);
    crustMesh.castShadow = true;
    head.add(crustMesh);

    // Rounded crust end-caps.
    [-0.41, 0.41].forEach(function (cx) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), s.crustMat);
      cap.position.set(cx, 0.48, 0);
      head.add(cap);
    });

    // Raised glossy pepperoni medallions (front and back so turning looks great!).
    const pepGeo = new THREE.CylinderGeometry(0.072, 0.078, 0.03, 12);
    pepGeo.rotateX(Math.PI / 2);
    const pepCoords = [
      [-0.22, 0.36, 0.165],
      [0.22, 0.36, 0.165],
      [0.0, 0.14, 0.165],
      [-0.16, 0.33, -0.165],
      [0.18, 0.31, -0.165],
      [0.0, 0.16, -0.165],
    ];
    pepCoords.forEach(function (pt) {
      const p = new THREE.Mesh(pepGeo, s.pepperoniMat);
      p.position.set(pt[0], pt[1], pt[2]);
      head.add(p);
    });

    // Little fresh green basil leaf accent tucked near the crust.
    const basilLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), s.basilMat);
    basilLeaf.scale.set(1.4, 0.5, 0.7);
    basilLeaf.position.set(0.24, 0.55, 0.06);
    basilLeaf.rotation.z = -0.35;
    head.add(basilLeaf);

    // Expressive Ghibli eyes with bright catchlights + rosy cheeks on front (+Z).
    [-0.105, 0.105].forEach(function (ex) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), s.eyeMat);
      eye.scale.set(0.9, 1.25, 0.6);
      eye.position.set(ex, 0.30, 0.168);
      head.add(eye);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.020, 6, 6), s.eyeSpecMat);
      glint.position.set(ex + 0.018, 0.325, 0.198);
      head.add(glint);

      const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.048, 10), s.cheekMat);
      cheek.position.set(ex * 1.62, 0.225, 0.172);
      head.add(cheek);
    });

    // Baker's Chef Hat (Toque) -- revealed when player is BIG!
    const chefHat = new THREE.Group();
    chefHat.position.set(0, 0.60, 0);
    chefHat.visible = false;
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.13, 12), s.chefHatMat);
    hatBand.position.y = 0.05;
    hatBand.castShadow = true;
    chefHat.add(hatBand);
    const puffOffsets = [
      [0, 0.19, 0, 0.16],
      [-0.11, 0.16, 0.03, 0.12],
      [0.11, 0.16, -0.02, 0.12],
      [0, 0.16, 0.10, 0.11],
      [0, 0.16, -0.10, 0.11],
    ];
    puffOffsets.forEach(function (pf) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(pf[3], 10, 8), s.chefHatMat);
      puff.position.set(pf[0], pf[1], pf[2]);
      puff.castShadow = true;
      chefHat.add(puff);
    });
    head.add(chefHat);

    this.entityGroup.add(root);

    // Contact shadow disc directly beneath the player for crisp 3D platform depth judgment.
    this.playerShadow = new THREE.Mesh(s.shadowGeo, s.shadowMat);
    this.playerShadow.position.y = 2.02;
    this.entityGroup.add(this.playerShadow);

    this.playerRig = {
      root: root,
      bodyScale: bodyScale,
      torso: torso,
      head: head,
      leftArm: leftArm,
      rightArm: rightArm,
      leftLeg: leftLeg,
      rightLeg: rightLeg,
      scarfSegs: scarfSegs,
      chefHat: chefHat,
    };
  };

  // =====================================================================
  // ENEMY, COIN, & POWERUP 3D MESH FACTORIES
  // =====================================================================
  Renderer3D.prototype.createGruntMesh = function () {
    const s = this.shared;
    const root = new THREE.Group();
    const inner = new THREE.Group();
    root.add(inner);

    // Plump woodland spirit stem.
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.42, 12), s.gruntBodyMat);
    stem.position.y = 0.28;
    stem.castShadow = true;
    inner.add(stem);

    // Mushroom dome cap with cute Ghibli spots + subtle dark-umber ink outline.
    const capGeo = new THREE.SphereGeometry(0.45, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const cap = new THREE.Mesh(capGeo, s.gruntCapMat);
    cap.position.y = 0.48;
    cap.castShadow = true;
    inner.add(cap);

    const capOutline = new THREE.Mesh(capGeo, s.outlineMat);
    capOutline.position.copy(cap.position);
    capOutline.scale.setScalar(1.06);
    inner.add(capOutline);

    const capRim = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.34, 0.08, 16), s.gruntBodyMat);
    capRim.position.y = 0.48;
    inner.add(capRim);

    const spotGeo = new THREE.SphereGeometry(0.09, 8, 6);
    [
      [0.24, 0.72, 0.22],
      [-0.26, 0.68, 0.18],
      [0.0, 0.86, -0.05],
      [0.22, 0.66, -0.24],
      [-0.20, 0.72, -0.20],
    ].forEach(function (pt) {
      const sp = new THREE.Mesh(spotGeo, s.gruntSpotMat);
      sp.scale.set(1, 0.55, 1);
      sp.position.set(pt[0], pt[1], pt[2]);
      inner.add(sp);
    });

    // Expressive mischievous woodland-spirit eyes + furrowed angry eyebrows.
    const browGeo = new THREE.BoxGeometry(0.13, 0.036, 0.04);
    [-0.105, 0.105].forEach(function (ex) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), s.eyeMat);
      eye.scale.set(0.92, 1.15, 0.65);
      eye.position.set(ex, 0.28, 0.285);
      inner.add(eye);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), s.eyeSpecMat);
      gl.position.set(ex + 0.016, 0.302, 0.322);
      inner.add(gl);

      const brow = new THREE.Mesh(browGeo, s.eyeMat);
      brow.position.set(ex, 0.36, 0.30);
      brow.rotation.z = ex < 0 ? -0.34 : 0.34;
      inner.add(brow);
    });

    // Stubby waddling feet.
    const footL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), s.gruntFootMat);
    footL.scale.set(1, 0.65, 1.3);
    footL.position.set(-0.15, 0.08, 0.04);
    footL.castShadow = true;
    inner.add(footL);

    const footR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), s.gruntFootMat);
    footR.scale.set(1, 0.65, 1.3);
    footR.position.set(0.15, 0.08, 0.04);
    footR.castShadow = true;
    inner.add(footR);

    root.userData = { inner: inner, cap: cap, footL: footL, footR: footR };
    return root;
  };

  Renderer3D.prototype.createShellcrabMesh = function () {
    const s = this.shared;
    const root = new THREE.Group();
    const shellGroup = new THREE.Group();
    root.add(shellGroup);

    // Glossy jade-celadon ceramic shell dome.
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
      s.crabShellMat
    );
    dome.position.y = 0.22;
    dome.scale.set(1.05, 0.95, 0.92);
    dome.castShadow = true;
    shellGroup.add(dome);

    // Golden-cream scalloped shell rim.
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.065, 8, 18), s.crabRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.24;
    shellGroup.add(rim);

    // Decorative shell ridge crests.
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 6, 14), s.crabRimMat);
    crest.rotation.x = Math.PI / 2;
    crest.position.y = 0.45;
    shellGroup.add(crest);

    // Peeking head & scuttling legs (hidden when retracted in shell!).
    const limbs = new THREE.Group();
    root.add(limbs);

    const face = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), s.crabBodyMat);
    face.position.set(0.32, 0.26, 0);
    face.castShadow = true;
    limbs.add(face);

    [-0.07, 0.07].forEach(function (ez) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), s.eyeMat);
      eye.position.set(0.47, 0.31, ez);
      limbs.add(eye);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), s.eyeSpecMat);
      gl.position.set(0.50, 0.33, ez + 0.012);
      limbs.add(gl);
    });

    const legs = [];
    for (let i = 0; i < 4; i++) {
      const lx = i < 2 ? -0.18 : 0.14;
      const lz = i % 2 === 0 ? 0.22 : -0.22;
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.12, 4, 6), s.crabBodyMat);
      leg.position.set(lx, 0.11, lz);
      leg.castShadow = true;
      limbs.add(leg);
      legs.push(leg);
    }

    root.userData = { shellGroup: shellGroup, limbs: limbs, legs: legs };
    return root;
  };

  Renderer3D.prototype.createCoinMesh = function () {
    const s = this.shared;
    const g = new THREE.Group();
    const disc = new THREE.Mesh(s.coinGeo, s.coinMat);
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = true;
    g.add(disc);
    const inner = new THREE.Mesh(s.coinRingGeo, s.coinInnerMat);
    inner.rotation.x = Math.PI / 2;
    g.add(inner);
    return g;
  };

  Renderer3D.prototype.createPowerupMesh = function () {
    const s = this.shared;
    const g = new THREE.Group();

    const sliceShape = new THREE.Shape();
    sliceShape.moveTo(0, -0.34);
    sliceShape.lineTo(0.34, 0.24);
    sliceShape.quadraticCurveTo(0, 0.34, -0.34, 0.24);
    sliceShape.closePath();

    const geo = new THREE.ExtrudeGeometry(sliceShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    geo.center();

    const slice = new THREE.Mesh(geo, s.cheeseMat);
    slice.position.y = 0.48;
    slice.castShadow = true;
    g.add(slice);

    const crustCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.34, 0.72, 0),
      new THREE.Vector3(0, 0.80, 0),
      new THREE.Vector3(0.34, 0.72, 0)
    );
    const crust = new THREE.Mesh(new THREE.TubeGeometry(crustCurve, 10, 0.085, 8, false), s.crustMat);
    g.add(crust);

    const pepGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.03, 10);
    pepGeo.rotateX(Math.PI / 2);
    [[-0.12, 0.56, 0.11], [0.12, 0.54, 0.11], [0, 0.36, 0.11]].forEach(function (pt) {
      const p = new THREE.Mesh(pepGeo, s.pepperoniMat);
      p.position.set(pt[0], pt[1], pt[2]);
      g.add(p);
    });

    // Warm enchanted hearth aura sphere.
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), s.powerupGlowMat);
    halo.position.y = 0.50;
    g.add(halo);

    g.userData = { halo: halo };
    return g;
  };

  // =====================================================================
  // AMBIENT GHIBLI NATURE MOTES (Dandelion fluff / Twilight fireflies)
  // =====================================================================
  Renderer3D.prototype.initAmbientMotes = function () {
    const count = 160;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    this.moteData = [];
    const rand = mulberry32(4242);

    for (let i = 0; i < count; i++) {
      const d = {
        ox: (rand() - 0.5) * 44,
        y: 1.5 + rand() * 12,
        z: -10 + rand() * 16,
        speedX: 0.35 + rand() * 0.55,
        bobAmp: 0.25 + rand() * 0.55,
        bobFreq: 0.7 + rand() * 1.2,
        phase: rand() * Math.PI * 2,
      };
      this.moteData.push(d);
      positions[i * 3 + 0] = d.ox;
      positions[i * 3 + 1] = d.y;
      positions[i * 3 + 2] = d.z;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // Soft glowing circular dot texture for pollen / fireflies.
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255, 255, 240, 1)');
    g.addColorStop(0.4, 'rgba(255, 248, 200, 0.75)');
    g.addColorStop(1, 'rgba(255, 240, 180, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const dotTex = new THREE.CanvasTexture(c);

    const mat = new THREE.PointsMaterial({
      map: dotTex,
      color: THEMES[0].moteColor,
      size: 0.34,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.motes = new THREE.Points(geo, mat);
    this.motes.frustumCulled = false;
    this.scene.add(this.motes);
  };

  // =====================================================================
  // LEVEL SCENE BUILDER (Tiles, Swaying Grass, Clouds, Hills, Trees, Cottage)
  // =====================================================================
  Renderer3D.prototype.clearGroup = function (group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse(function (obj) {
        if (obj.geometry && obj.userData && obj.userData.ownedGeo) obj.geometry.dispose();
        if (obj.material && obj.userData && obj.userData.ownedMat) obj.material.dispose();
      });
    }
  };

  Renderer3D.prototype.clearDynamicEntities = function () {
    const self = this;
    [this.enemyMeshes, this.coinMeshes, this.risingCoinMeshes, this.powerupMeshes, this.particleMeshes].forEach(function (map) {
      map.forEach(function (mesh) { self.entityGroup.remove(mesh); });
      map.clear();
    });
    for (let i = 0; i < this.burstFx.length; i++) {
      this.fxGroup.remove(this.burstFx[i].mesh);
    }
    this.burstFx = [];
  };

  Renderer3D.prototype.applyTheme = function (themeIndex) {
    this.themeIndex = themeIndex % THEMES.length;
    const th = THEMES[this.themeIndex];

    this.skyUniforms.uTopColor.value.setHex(th.skyTop);
    this.skyUniforms.uMidColor.value.setHex(th.skyMid);
    this.skyUniforms.uHorizonColor.value.setHex(th.skyHorizon);
    this.skyUniforms.uSunColor.value.setHex(th.sunColor);
    this.skyUniforms.uSunDir.value.copy(th.sunDir);
    this.skyUniforms.uAurora.value = th.hasAurora ? 1.0 : 0.0;
    this.skyUniforms.uAuroraColor.value.setHex(th.auroraColor || 0x5effb8);

    this.scene.fog = new THREE.Fog(th.fogColor, th.fogNear, th.fogFar);

    this.hemiLight.color.setHex(th.hemiSky);
    this.hemiLight.groundColor.setHex(th.hemiGround);
    this.hemiLight.intensity = th.hemiIntensity;

    this.dirLight.color.setHex(th.dirColor);
    this.dirLight.intensity = th.dirIntensity;

    if (this.motes) {
      this.motes.material.color.setHex(th.moteColor);
      this.motes.material.size = th.isTwilight ? 0.42 : 0.30;
    }
  };

  Renderer3D.prototype.buildLevel = function (level, levelIndex) {
    this.currentLevelRef = level;
    this.levelWidth = level.width;
    this.levelHeight = level.height;

    this.applyTheme(levelIndex);
    this.clearGroup(this.levelGroup);
    this.clearDynamicEntities();

    this.tileMeshes.clear();
    this.questionMeshes = [];
    this.windmills = [];
    this.trees = [];
    this.clouds = [];
    this.smokePuffs = [];
    this.chimneyPos = null;
    this.flagClothMesh = null;
    this.flagBasePositions = null;

    const tm = this.themeMats[this.themeIndex];
    const th = THEMES[this.themeIndex];
    const s = this.shared;
    const rand = mulberry32(1000 + levelIndex * 777);

    // Collect ground cells split into top-exposed (mossy rim) vs deep sub-surface (pure earth strata).
    const topGroundCells = [];
    const deepGroundCells = [];
    const topGroundCols = [];
    const skirtCols = [];
    const pipeBodies = [];
    const pipeCaps = [];

    for (let row = 0; row < level.height; row++) {
      for (let col = 0; col < level.width; col++) {
        const t = level.tiles[row][col];
        if (!t) continue;
        const wx = col + 0.5;
        const wy = level.height - row - 0.5;

        if (t === 'ground') {
          const above = row > 0 ? level.tiles[row - 1][col] : null;
          if (above !== 'ground') {
            topGroundCells.push({ x: wx, y: wy, row: row, col: col });
            topGroundCols.push({ x: wx, topY: wy + 0.5, col: col });
          } else {
            deepGroundCells.push({ x: wx, y: wy, row: row, col: col });
          }
          if (row === level.height - 1) skirtCols.push({ x: wx, y: wy - 3.0 });
        } else if (t === 'brick' || t === 'question_coin' || t === 'question_power' || t === 'used') {
          const mat = t === 'brick'
            ? tm.brickMat
            : (t === 'used' ? tm.usedMat : tm.questionMat);
          const mesh = new THREE.Mesh(s.blockGeo, mat);
          mesh.position.set(wx, wy, 0);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          this.levelGroup.add(mesh);
          const rec = { mesh: mesh, baseY: wy, type: t };
          this.tileMeshes.set(col + ',' + row, rec);
          if (t === 'question_coin' || t === 'question_power') {
            this.questionMeshes.push(rec);
          }
        } else if (t === 'pipeBody') {
          pipeBodies.push({ x: wx, y: wy });
        } else if (t === 'pipeTop') {
          pipeCaps.push({ x: wx, y: wy });
        }
      }
    }

    // 1) Instanced Top Soil (with mossy fringe) + Sub-Surface Earth + Deep Cliff Skirt + Grass Caps.
    const dummy = new THREE.Object3D();
    if (topGroundCells.length > 0) {
      const gGeo = new THREE.BoxGeometry(1.01, 1.01, 2.75);
      const gInst = new THREE.InstancedMesh(gGeo, tm.soilMat, topGroundCells.length);
      gInst.receiveShadow = true;
      gInst.castShadow = false;
      gInst.userData.ownedGeo = true;
      for (let i = 0; i < topGroundCells.length; i++) {
        dummy.position.set(topGroundCells[i].x, topGroundCells[i].y, -0.05);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        gInst.setMatrixAt(i, dummy.matrix);
      }
      gInst.instanceMatrix.needsUpdate = true;
      this.levelGroup.add(gInst);
    }

    if (deepGroundCells.length > 0) {
      const dgGeo = new THREE.BoxGeometry(1.01, 1.01, 2.75);
      const dgInst = new THREE.InstancedMesh(dgGeo, tm.soilDeepMat, deepGroundCells.length);
      dgInst.receiveShadow = true;
      dgInst.castShadow = false;
      dgInst.userData.ownedGeo = true;
      for (let i = 0; i < deepGroundCells.length; i++) {
        dummy.position.set(deepGroundCells[i].x, deepGroundCells[i].y, -0.05);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        dgInst.setMatrixAt(i, dummy.matrix);
      }
      dgInst.instanceMatrix.needsUpdate = true;
      this.levelGroup.add(dgInst);
    }

    if (skirtCols.length > 0) {
      const skGeo = new THREE.BoxGeometry(1.01, 5.2, 2.65);
      const skInst = new THREE.InstancedMesh(skGeo, tm.soilDeepMat, skirtCols.length);
      skInst.userData.ownedGeo = true;
      for (let i = 0; i < skirtCols.length; i++) {
        dummy.position.set(skirtCols[i].x, skirtCols[i].y, -0.05);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        skInst.setMatrixAt(i, dummy.matrix);
      }
      skInst.instanceMatrix.needsUpdate = true;
      this.levelGroup.add(skInst);
    }

    if (topGroundCols.length > 0) {
      const capGeo = new THREE.BoxGeometry(1.04, 0.24, 2.95);
      const capInst = new THREE.InstancedMesh(capGeo, tm.grassMat, topGroundCols.length);
      capInst.receiveShadow = true;
      capInst.userData.ownedGeo = true;
      for (let i = 0; i < topGroundCols.length; i++) {
        dummy.position.set(topGroundCols[i].x, topGroundCols[i].topY - 0.10, -0.05);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        capInst.setMatrixAt(i, dummy.matrix);
      }
      capInst.instanceMatrix.needsUpdate = true;
      this.levelGroup.add(capInst);

      // 2) Animated Swaying 3D Ghibli Meadow Grass Tufts & Wildflowers!
      this.buildInstancedGrassAndFlowers(topGroundCols, rand, th.isTwilight);
    }

    // 3) Glazed Ceramic Ghibli Pipes with Leafy Rims.
    const bodyGeo = new THREE.CylinderGeometry(0.46, 0.48, 1.02, 18);
    const capOuterGeo = new THREE.CylinderGeometry(0.56, 0.54, 0.44, 18);
    const capStemGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.62, 18);
    const holeGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.06, 16);
    const fernGeo = new THREE.ConeGeometry(0.11, 0.32, 5);

    pipeBodies.forEach(function (p) {
      const m = new THREE.Mesh(bodyGeo, tm.pipeMat);
      m.position.set(p.x, p.y, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      this.levelGroup.add(m);
    }, this);

    pipeCaps.forEach(function (p) {
      const grp = new THREE.Group();
      grp.position.set(p.x, p.y, 0);

      const stem = new THREE.Mesh(capStemGeo, tm.pipeMat);
      stem.position.y = -0.20;
      stem.castShadow = true;
      stem.receiveShadow = true;
      grp.add(stem);

      const rim = new THREE.Mesh(capOuterGeo, tm.pipeMat);
      rim.position.y = 0.28;
      rim.castShadow = true;
      rim.receiveShadow = true;
      grp.add(rim);

      const hole = new THREE.Mesh(holeGeo, s.pipeHoleMat);
      hole.position.y = 0.49;
      grp.add(hole);

      // Little leafy ferns hugging the mossy pipe rim.
      for (let f = 0; f < 3; f++) {
        const ang = (f / 3) * Math.PI * 2 + 0.5;
        const leaf = new THREE.Mesh(fernGeo, tm.foliageMat);
        leaf.position.set(Math.cos(ang) * 0.54, 0.14, Math.sin(ang) * 0.54);
        leaf.rotation.z = -Math.cos(ang) * 0.7;
        leaf.rotation.x = Math.sin(ang) * 0.7;
        grp.add(leaf);
      }
      this.levelGroup.add(grp);
    }, this);

    // 4) Flagpole + Billowing Cloth Banner + Cozy Ghibli Pizzeria Cottage at the Goal!
    if (level.flag) {
      this.buildFlagAndCottage(level.flag, level.height, tm);
    }

    // 5) Lush Layered Ghibli Background World (Hills, Trees, Fences, Windmills, Clouds, Sky Islands).
    this.buildScenicBackdrop(level.width, rand, th, tm);
  };

  Renderer3D.prototype.buildInstancedGrassAndFlowers = function (topGroundCols, rand, isTwilight) {
    const bladesPerTile = 7;
    const totalBlades = topGroundCols.length * bladesPerTile;
    const bladeGeo = new THREE.ConeGeometry(0.052, 0.34, 4);
    bladeGeo.translate(0, 0.17, 0);

    const grassBladeMat = new THREE.MeshToonMaterial({
      color: isTwilight ? 0x73a86e : 0x7acc54,
      gradientMap: this.tex.toonSoft,
    });

    // Inject gentle Ghibli wind-wave vertex sway via onBeforeCompile!
    const grassUniforms = this.grassUniforms;
    grassBladeMat.onBeforeCompile = function (shader) {
      shader.uniforms.uTime = grassUniforms.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        [
          '#include <begin_vertex>',
          'float swayWeight = clamp(position.y / 0.34, 0.0, 1.0);',
          'vec4 instPos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);',
          'float gust = sin(uTime * 2.4 + instPos.x * 0.65 + instPos.z * 0.8) * 0.11',
          '           + sin(uTime * 4.3 + instPos.x * 1.4) * 0.035;',
          'transformed.x += gust * swayWeight * swayWeight;',
        ].join('\n')
      );
    };

    const inst = new THREE.InstancedMesh(bladeGeo, grassBladeMat, totalBlades);
    inst.userData.ownedGeo = true;
    inst.userData.ownedMat = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const grassTones = isTwilight
      ? [0x6b9e6c, 0x82b076, 0x578762, 0x9ab87c]
      : [0x6ec44f, 0x89d65c, 0x59ad45, 0xa8e06c];

    let idx = 0;
    const flowerPositions = [];
    for (let i = 0; i < topGroundCols.length; i++) {
      const g = topGroundCols[i];
      for (let b = 0; b < bladesPerTile; b++) {
        // Place lush grass mostly along front (+0.65..1.35) and back (-0.65..-1.35) edges so hero's path stays clean.
        const isFront = b < 3;
        const z = isFront ? (0.68 + rand() * 0.65) : (-0.62 - rand() * 0.72);
        const x = g.x + (rand() - 0.5) * 0.92;
        const hScale = 0.75 + rand() * 0.85;
        dummy.position.set(x, g.topY - 0.02, z);
        dummy.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI, (rand() - 0.5) * 0.25);
        dummy.scale.set(0.8 + rand() * 0.4, hScale, 0.8 + rand() * 0.4);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
        color.setHex(grassTones[Math.floor(rand() * grassTones.length)]);
        inst.setColorAt(idx, color);
        idx++;
      }
      // Sprinkle wildflowers on ~45% of ground tiles.
      if (rand() < 0.45) {
        flowerPositions.push({
          x: g.x + (rand() - 0.5) * 0.7,
          y: g.topY + 0.14 + rand() * 0.08,
          z: rand() > 0.5 ? (0.85 + rand() * 0.45) : (-0.80 - rand() * 0.5),
        });
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.levelGroup.add(inst);

    // Wildflower blossoms.
    if (flowerPositions.length > 0) {
      const fGeo = new THREE.SphereGeometry(0.075, 7, 6);
      const fMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const fInst = new THREE.InstancedMesh(fGeo, fMat, flowerPositions.length);
      fInst.userData.ownedGeo = true;
      fInst.userData.ownedMat = true;
      const fPalette = isTwilight ? [0xffe79e, 0xffc6b8, 0xfff5e0] : [0xfff9db, 0xffe066, 0xffcad8, 0xd8f3ff];
      for (let i = 0; i < flowerPositions.length; i++) {
        const fp = flowerPositions[i];
        dummy.position.set(fp.x, fp.y, fp.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1.1, 0.65, 1.1);
        dummy.updateMatrix();
        fInst.setMatrixAt(i, dummy.matrix);
        color.setHex(fPalette[Math.floor(rand() * fPalette.length)]);
        fInst.setColorAt(i, color);
      }
      fInst.instanceMatrix.needsUpdate = true;
      if (fInst.instanceColor) fInst.instanceColor.needsUpdate = true;
      this.levelGroup.add(fInst);
    }
  };

  Renderer3D.prototype.buildFlagAndCottage = function (flag, levelHeight, tm) {
    const s = this.shared;
    const fx = flag.col + 0.5;
    const poleBottomY = 2.0; // GROUND_TOP = levelHeight - 2 -> top surface is 2.0
    const poleTopY = levelHeight - flag.row;
    const poleH = poleTopY - poleBottomY;

    // Carved stone pedestal + timber shrine pole + golden finial orb.
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 0.95), tm.usedMat);
    base.position.set(fx, poleBottomY + 0.175, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    this.levelGroup.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, poleH, 12), s.woodMat);
    pole.position.set(fx, poleBottomY + poleH / 2, 0);
    pole.castShadow = true;
    this.levelGroup.add(pole);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), s.brassMat);
    finial.position.set(fx, poleTopY + 0.16, 0);
    finial.castShadow = true;
    this.levelGroup.add(finial);

    // Billowing multi-segment cloth banner (animated every frame in wind!).
    const clothGeo = new THREE.PlaneGeometry(1.5, 0.85, 10, 4);
    clothGeo.translate(-0.75, 0, 0); // attach right edge to pole
    // Paint warm cream & vermilion pizza crest onto the flag canvas.
    const fc = document.createElement('canvas');
    fc.width = 256; fc.height = 144;
    const fctx = fc.getContext('2d');
    fctx.fillStyle = '#fff5df';
    fctx.fillRect(0, 0, 256, 144);
    fctx.fillStyle = '#d94b38';
    fctx.fillRect(0, 0, 256, 20);
    fctx.fillRect(0, 124, 256, 20);
    // Golden pizza slice crest in center
    fctx.fillStyle = '#e0a050';
    fctx.beginPath(); fctx.moveTo(88, 36); fctx.lineTo(168, 36); fctx.lineTo(128, 112); fctx.closePath(); fctx.fill();
    fctx.fillStyle = '#ffd555';
    fctx.beginPath(); fctx.moveTo(96, 46); fctx.lineTo(160, 46); fctx.lineTo(128, 106); fctx.closePath(); fctx.fill();
    fctx.fillStyle = '#c83a2c';
    fctx.beginPath(); fctx.arc(118, 64, 8, 0, Math.PI * 2); fctx.arc(138, 66, 7, 0, Math.PI * 2); fctx.arc(128, 86, 7, 0, Math.PI * 2); fctx.fill();

    const flagTex = new THREE.CanvasTexture(fc);
    flagTex.colorSpace = THREE.SRGBColorSpace;
    const clothMat = new THREE.MeshToonMaterial({
      map: flagTex,
      gradientMap: this.tex.toonSoft,
      side: THREE.DoubleSide,
    });

    const cloth = new THREE.Mesh(clothGeo, clothMat);
    cloth.position.set(fx, poleTopY - 0.55, 0.04);
    cloth.castShadow = true;
    cloth.userData.ownedGeo = true;
    cloth.userData.ownedMat = true;
    this.levelGroup.add(cloth);

    this.flagClothMesh = cloth;
    this.flagBasePositions = new Float32Array(clothGeo.attributes.position.array);

    // Charming Studio Ghibli Bakery / Pizzeria Cottage right past the flagpole!
    const cottage = new THREE.Group();
    cottage.position.set(fx + 5.2, poleBottomY, -1.6);

    const walls = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.5, 2.8), s.stuccoMat);
    walls.position.y = 1.25;
    walls.castShadow = true;
    walls.receiveShadow = true;
    cottage.add(walls);

    // Stone foundation plinth.
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 3.0), tm.usedMat);
    plinth.position.y = 0.225;
    cottage.add(plinth);

    // Pitched scalloped terracotta roof.
    const roofGeo = new THREE.ConeGeometry(3.05, 1.85, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, s.roofMat);
    roof.scale.set(1.08, 1.0, 0.88);
    roof.position.y = 3.35;
    roof.castShadow = true;
    cottage.add(roof);

    // Timber beams.
    [-1.78, 0, 1.78].forEach(function (bx) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 2.88), s.woodMat);
      beam.position.set(bx, 1.25, 0);
      cottage.add(beam);
    });

    // Arched wooden doorway.
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.45, 0.14), s.woodMat);
    door.position.set(0, 0.92, 1.41);
    cottage.add(door);

    // Warm glowing cottage windows.
    [-1.05, 1.05].forEach(function (wx) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.12), s.woodMat);
      frame.position.set(wx, 1.45, 1.40);
      cottage.add(frame);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), s.windowGlowMat);
      pane.position.set(wx, 1.45, 1.47);
      cottage.add(pane);
    });

    // Cozy brick chimney puffing smoke into the Ghibli sky!
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.6, 0.65), tm.brickMat);
    chimney.position.set(1.05, 3.6, -0.4);
    chimney.castShadow = true;
    cottage.add(chimney);

    this.levelGroup.add(cottage);
    this.chimneyPos = new THREE.Vector3(fx + 5.2 + 1.05, poleBottomY + 4.55, -2.0);

    // Pre-create gentle rising smoke puffs from the pizzeria oven chimney!
    for (let i = 0; i < 6; i++) {
      const puffMat = new THREE.MeshBasicMaterial({
        color: 0xfffaf2,
        transparent: true,
        opacity: 0.65,
      });
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), puffMat);
      puff.userData.ownedGeo = true;
      puff.userData.ownedMat = true;
      this.levelGroup.add(puff);
      this.smokePuffs.push({ mesh: puff, phase: i / 6 });
    }
  };

  Renderer3D.prototype.buildScenicBackdrop = function (levelWidth, rand, th, tm) {
    const s = this.shared;
    const self = this;

    // 1) Rolling Ghibli Painted Hills (3 parallax depth bands).
    const hillBands = [
      { z: -9.5, step: 14, minR: 5.5, maxR: 8.5, yOff: -1.4, color: th.hillColors[0] },
      { z: -20.0, step: 20, minR: 9.0, maxR: 14.0, yOff: -2.2, color: th.hillColors[1] },
      { z: -36.0, step: 28, minR: 14.0, maxR: 22.0, yOff: -3.5, color: th.hillColors[2] },
    ];

    hillBands.forEach(function (band) {
      const mat = new THREE.MeshToonMaterial({
        color: band.color,
        gradientMap: self.tex.toonSoft,
      });
      const hillGeo = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
      for (let x = -18; x < levelWidth + 30; x += band.step) {
        const r = band.minR + rand() * (band.maxR - band.minR);
        const h = r * (0.48 + rand() * 0.35);
        const m = new THREE.Mesh(hillGeo, mat);
        m.position.set(x + (rand() - 0.5) * 5, band.yOff, band.z + (rand() - 0.5) * 3);
        m.scale.set(r * 1.45, h, r * 0.72);
        m.receiveShadow = false;
        self.levelGroup.add(m);
      }
    });

    // 2) Sculpted Miyazaki Towering Cumulus Clouds!
    const cloudMat = new THREE.MeshToonMaterial({
      color: th.cloudColor,
      gradientMap: this.tex.toonSoft,
      emissive: new THREE.Color(th.cloudShade),
      emissiveIntensity: 0.28,
    });
    const puffGeo = new THREE.SphereGeometry(1, 14, 10);

    for (let x = -12; x < levelWidth + 32; x += 15 + rand() * 11) {
      const grp = new THREE.Group();
      const puffs = 5 + Math.floor(rand() * 4);
      const baseScale = 1.15 + rand() * 1.1;
      for (let p = 0; p < puffs; p++) {
        const pf = new THREE.Mesh(puffGeo, cloudMat);
        const t = (p / (puffs - 1)) - 0.5;
        const py = Math.cos(t * Math.PI) * (0.85 + rand() * 0.7);
        const pr = (0.75 + (1 - Math.abs(t)) * 0.85) * (0.85 + rand() * 0.35);
        pf.position.set(t * 3.6 + (rand() - 0.5) * 0.5, py, (rand() - 0.5) * 0.9);
        pf.scale.set(pr * 1.25, pr * 0.95, pr * 0.85);
        grp.add(pf);
      }
      grp.scale.setScalar(baseScale);
      grp.position.set(x, 10.2 + rand() * 5.2, -16 - rand() * 18);
      this.levelGroup.add(grp);
      this.clouds.push({
        group: grp,
        speed: 0.16 + rand() * 0.22,
        minX: -24,
        maxX: levelWidth + 36,
      });
    }

    // 3) Lush Ghibli Roadside Trees (bouncy painterly foliage clusters).
    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 2.2, 8);
    const canopyGeo = new THREE.IcosahedronGeometry(1.0, 1);

    for (let x = 2; x < levelWidth - 6; x += 6 + rand() * 7) {
      const tree = new THREE.Group();
      const depthZ = -2.6 - rand() * 5.2;
      const sc = 0.78 + rand() * 0.65;

      const trunk = new THREE.Mesh(trunkGeo, s.woodMat);
      trunk.position.y = 1.0;
      trunk.rotation.z = (rand() - 0.5) * 0.12;
      tree.add(trunk);

      const canopy = new THREE.Group();
      canopy.position.y = 2.25;
      const clusterCount = 4 + Math.floor(rand() * 3);
      for (let c = 0; c < clusterCount; c++) {
        const ang = (c / clusterCount) * Math.PI * 2;
        const blob = new THREE.Mesh(canopyGeo, tm.foliageMat);
        const rad = c === 0 ? 1.15 : (0.72 + rand() * 0.35);
        blob.scale.set(rad * 1.15, rad * 0.9, rad);
        blob.position.set(
          c === 0 ? 0 : Math.cos(ang) * 0.72,
          c === 0 ? 0.35 : (rand() - 0.35) * 0.45,
          c === 0 ? 0 : Math.sin(ang) * 0.55
        );
        canopy.add(blob);
      }
      tree.add(canopy);

      tree.scale.setScalar(sc);
      tree.position.set(x, 1.85 - (Math.abs(depthZ) - 2.6) * 0.12, depthZ);
      this.levelGroup.add(tree);
      this.trees.push({ canopy: canopy, phase: rand() * Math.PI * 2 });
    }

    // 4) Iconic Turning Countryside Windmills (Kiki's / Nausicaä vibe!).
    const windmillXs = [];
    for (let wx = 28; wx < levelWidth - 14; wx += 64) windmillXs.push(wx);
    windmillXs.forEach(function (wx) {
      const wm = new THREE.Group();
      wm.position.set(wx, 1.4, -10.5);

      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.45, 5.4, 12), s.stuccoMat);
      tower.position.y = 2.7;
      wm.add(tower);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.45, 12), s.roofMat);
      cap.position.y = 6.0;
      wm.add(cap);

      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), s.windowGlowMat);
      win.position.set(0, 3.0, 1.18);
      wm.add(win);

      const hub = new THREE.Group();
      hub.position.set(0, 4.9, 1.05);
      const hubKnob = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), s.woodMat);
      hub.add(hubKnob);

      for (let b = 0; b < 4; b++) {
        const bladeGrp = new THREE.Group();
        bladeGrp.rotation.z = (b * Math.PI) / 2;
        const spar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.8, 0.08), s.woodMat);
        spar.position.y = 1.4;
        bladeGrp.add(spar);
        const sail = new THREE.Mesh(new THREE.BoxGeometry(0.58, 2.1, 0.04), s.stuccoMat);
        sail.position.set(0.28, 1.65, 0.02);
        bladeGrp.add(sail);
        hub.add(bladeGrp);
      }
      wm.add(hub);

      self.levelGroup.add(wm);
      self.windmills.push({ hub: hub, speed: 0.42 + rand() * 0.2 });
    });

    // 5) Rustic Wooden Pasture Fences & Stone Shrine Lanterns along the roadside.
    for (let x = 8; x < levelWidth - 14; x += 22) {
      if (th.isTwilight) {
        // Glowing stone shrine lantern (*Spirited Away* / *Mononoke* feel).
        const lantern = new THREE.Group();
        lantern.position.set(x, 2.0, -2.0);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 1.1, 8), tm.usedMat);
        post.position.y = 0.55;
        lantern.add(post);
        const core = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), s.windowGlowMat);
        core.position.y = 1.25;
        lantern.add(core);
        const lid = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.32, 4), tm.usedMat);
        lid.rotation.y = Math.PI / 4;
        lid.position.y = 1.56;
        lantern.add(lid);
        this.levelGroup.add(lantern);
      } else {
        // Rustic 3-post wooden meadow fence.
        const fence = new THREE.Group();
        fence.position.set(x, 2.0, -1.85);
        for (let p = 0; p < 3; p++) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.12), s.woodMat);
          post.position.set(p * 1.1, 0.42, 0);
          fence.add(post);
        }
        [0.32, 0.64].forEach(function (ry) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.09, 0.06), s.woodMat);
          rail.position.set(1.1, ry, 0.04);
          fence.add(rail);
        });
        this.levelGroup.add(fence);
      }
    }

    // 6) Floating *Laputa* Sky-Islands in the high-altitude distance (Acts II-IV)!
    if (th.hasFloatingIslands) {
      for (let x = 18; x < levelWidth; x += 38) {
        const island = new THREE.Group();
        island.position.set(x, 8.6 + rand() * 3.2, -17 - rand() * 9);
        const rock = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.2, 7), tm.soilDeepMat);
        rock.rotation.x = Math.PI;
        rock.position.y = -1.4;
        island.add(rock);
        const turf = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.2, 0.5, 9), tm.grassMat);
        island.add(turf);
        const ruinPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.8, 8), tm.usedMat);
        ruinPillar.position.set(-0.7, 1.1, 0);
        island.add(ruinPillar);
        const ruinTree = new THREE.Mesh(canopyGeo, tm.foliageMat);
        ruinTree.position.set(0.8, 1.35, 0);
        ruinTree.scale.set(1.2, 0.95, 1.1);
        island.add(ruinTree);
        this.levelGroup.add(island);
      }
    }

    // 7) Soft Painterly Ghibli Sunbeams slanting gently through the valley sky.
    const rayCanvas = document.createElement('canvas');
    rayCanvas.width = 64; rayCanvas.height = 256;
    const rctx = rayCanvas.getContext('2d');
    const rgrad = rctx.createLinearGradient(0, 0, 0, 256);
    rgrad.addColorStop(0, 'rgba(255, 248, 214, 0)');
    rgrad.addColorStop(0.25, 'rgba(255, 248, 214, 0.22)');
    rgrad.addColorStop(0.75, 'rgba(255, 244, 198, 0.08)');
    rgrad.addColorStop(1, 'rgba(255, 244, 198, 0)');
    rctx.fillStyle = rgrad;
    rctx.fillRect(0, 0, 64, 256);
    // Feather left & right edges cleanly.
    rctx.globalCompositeOperation = 'destination-in';
    const hgrad = rctx.createLinearGradient(0, 0, 64, 0);
    hgrad.addColorStop(0, 'rgba(0,0,0,0)');
    hgrad.addColorStop(0.5, 'rgba(0,0,0,1)');
    hgrad.addColorStop(1, 'rgba(0,0,0,0)');
    rctx.fillStyle = hgrad;
    rctx.fillRect(0, 0, 64, 256);

    const rayTex = new THREE.CanvasTexture(rayCanvas);
    const rayMat = new THREE.MeshBasicMaterial({
      map: rayTex,
      color: th.isTwilight ? 0xffcb8c : 0xfff7d6,
      transparent: true,
      opacity: th.isTwilight ? 0.34 : 0.26,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const rayGeo = new THREE.PlaneGeometry(5.5, 22);
    for (let x = 10; x < levelWidth; x += 28) {
      const beam = new THREE.Mesh(rayGeo, rayMat);
      beam.position.set(x + (rand() - 0.5) * 6, 9.5, -13 - rand() * 5);
      beam.rotation.z = -0.32;
      this.levelGroup.add(beam);
    }
  };

  // =====================================================================
  // ACTION FX BURSTS (Dust puffs, coin sparkles, stomp clouds, camera shake)
  // =====================================================================
  Renderer3D.prototype.spawnBurst = function (kind, wx, wy, count) {
    const s = this.shared;
    const n = count || 6;
    for (let i = 0; i < n; i++) {
      const isSparkle = kind === 'sparkle' || kind === 'powerup';
      const geo = isSparkle ? s.sparkleGeo : s.dustGeo;
      const mat = (isSparkle ? s.sparkleMat : s.dustMat).clone();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(wx + (Math.random() - 0.5) * 0.35, wy + (Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.35);
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const spd = isSparkle ? (1.8 + Math.random() * 2.4) : (0.7 + Math.random() * 1.4);
      this.fxGroup.add(mesh);
      this.burstFx.push({
        mesh: mesh,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + (isSparkle ? 1.8 : 0.9),
        vz: (Math.random() - 0.5) * 1.2,
        age: 0,
        life: isSparkle ? 0.48 : 0.38,
        gravity: isSparkle ? 4.5 : 1.2,
        spin: isSparkle ? 8 : 2,
        grow: !isSparkle,
      });
    }
  };

  Renderer3D.prototype.shake = function (mag, duration) {
    this.shakeMag = Math.max(this.shakeMag, mag || 0.16);
    this.shakeTime = Math.max(this.shakeTime, duration || 0.16);
  };

  // Game event hooks called by game.js for rich visual juice.
  Renderer3D.prototype.onJump = function (player) {
    this.playerAnim.squashY = 1.24;
    this.playerAnim.squashXZ = 0.84;
    this.spawnBurst('dust', this.toX(player.x + player.w / 2), this.toY(player.y + player.h) + 0.08, 5);
  };

  Renderer3D.prototype.onCoin = function (x, y) {
    this.spawnBurst('sparkle', this.toX(x + TILE / 2), this.toY(y + TILE / 2), 8);
  };

  Renderer3D.prototype.onStomp = function (x, y) {
    this.spawnBurst('dust', this.toX(x + TILE / 2), this.toY(y + TILE / 2), 7);
    this.spawnBurst('sparkle', this.toX(x + TILE / 2), this.toY(y + TILE / 2), 5);
    this.shake(0.14, 0.14);
  };

  Renderer3D.prototype.onBrickBreak = function (col, row) {
    this.spawnBurst('dust', col + 0.5, this.levelHeight - row - 0.5, 7);
    this.shake(0.18, 0.16);
  };

  Renderer3D.prototype.onPowerup = function (x, y) {
    this.spawnBurst('powerup', this.toX(x + TILE / 2), this.toY(y + TILE / 2), 14);
    this.shake(0.12, 0.14);
  };

  Renderer3D.prototype.onTurbo = function (player) {
    this.playerAnim.squashY = 0.85;
    this.playerAnim.squashXZ = 1.18;
    const wx = this.toX(player.x + player.w / 2);
    const wy = this.toY(player.y + player.h / 2);
    this.spawnBurst('sparkle', wx, wy, 12);
    this.spawnBurst('dust', wx, this.toY(player.y + player.h) + 0.08, 6);
    this.shake(0.10, 0.12);
  };

  // =====================================================================
  // PER-FRAME SYNC & RENDER
  // =====================================================================
  Renderer3D.prototype.findGroundYBelow = function (level, pxCenter, pyBottom) {
    const col = Math.floor(pxCenter / TILE);
    const startRow = Math.max(0, Math.floor((pyBottom - 1) / TILE));
    for (let r = startRow; r < level.height; r++) {
      const t = PB.entities.getTile(level, col, r);
      if (PB.entities.isSolid(t)) {
        return level.height - r;
      }
    }
    return -99;
  };

  Renderer3D.prototype.syncTiles = function (game, t) {
    const level = game.level;
    const tm = this.themeMats[this.themeIndex];

    // Sync block removals (broken bricks), question -> used transitions, and bump springs.
    const toRemove = [];
    this.tileMeshes.forEach(function (rec, key) {
      const parts = key.split(',');
      const col = parseInt(parts[0], 10);
      const row = parseInt(parts[1], 10);
      const curType = level.tiles[row][col];

      if (!curType) {
        this.levelGroup.remove(rec.mesh);
        toRemove.push(key);
        return;
      }

      if (curType !== rec.type) {
        rec.type = curType;
        if (curType === 'used') {
          rec.mesh.material = tm.usedMat;
          rec.mesh.scale.set(1, 1, 1);
        }
      }

      const bump = game.blockBumps.get(key);
      if (bump) {
        const s = Math.sin(Math.min(1, bump / 0.15) * Math.PI);
        rec.mesh.position.y = rec.baseY + s * 0.28;
        rec.mesh.scale.set(1 + s * 0.08, 1 + s * 0.08, 1 + s * 0.08);
      } else {
        rec.mesh.position.y = rec.baseY;
        if (rec.type === 'question_coin' || rec.type === 'question_power') {
          const pulse = 1 + Math.sin(t * 4.2 + col * 0.7) * 0.025;
          rec.mesh.scale.set(pulse, pulse, pulse);
        } else {
          rec.mesh.scale.set(1, 1, 1);
        }
      }
    }, this);

    for (let i = 0; i < toRemove.length; i++) this.tileMeshes.delete(toRemove[i]);
  };

  Renderer3D.prototype.syncPlayer = function (game, t, dt) {
    const p = game.player;
    const rig = this.playerRig;
    const anim = this.playerAnim;

    const ix = game.ix(p);
    const iy = game.iy(p);
    const wx = this.toX(ix + p.w / 2);
    const feetY = this.toY(iy + p.h);

    // Landing squash detection.
    if (p.onGround && !anim.wasOnGround && !p.dead) {
      anim.squashY = 0.78;
      anim.squashXZ = 1.18;
      this.spawnBurst('dust', wx, feetY + 0.06, 4);
    }
    anim.wasOnGround = p.onGround;

    // Smooth squash & stretch recovery.
    const recover = Math.min(1, dt * 12);
    anim.squashY += (1 - anim.squashY) * recover;
    anim.squashXZ += (1 - anim.squashXZ) * recover;

    rig.root.position.set(wx, feetY, 0);

    // Hurt invincibility flicker.
    if (p.hurtInvincible && Math.floor(t * 18) % 2 === 0) {
      rig.root.visible = false;
    } else {
      rig.root.visible = true;
    }

    // Smooth yaw facing (faces gently 3/4 toward camera so expressive pizza face shines!).
    const targetYaw = p.facing >= 0 ? 0.62 : -0.62;
    anim.yaw += (targetYaw - anim.yaw) * Math.min(1, dt * 14);
    rig.root.rotation.y = anim.yaw;

    // Big vs Small hero scaling + chef hat.
    const heightScale = p.big ? 1.38 : 1.0;
    const widthScale = p.big ? 1.12 : 1.0;
    rig.chefHat.visible = !!p.big;
    rig.bodyScale.scale.set(widthScale * anim.squashXZ, heightScale * anim.squashY, widthScale * anim.squashXZ);

    // Pose & limb animation.
    const speedRatio = Math.min(p.turboActive ? 2.6 : 1.6, Math.abs(p.vx) / PB.PHYSICS.WALK_SPEED);
    if (p.turboActive && !p.dead && !p.finished && Math.abs(p.vx) > 20) {
      anim.stepDustTimer -= dt;
      if (anim.stepDustTimer <= 0) {
        anim.stepDustTimer = 0.055;
        this.spawnBurst('sparkle', wx - p.facing * 0.28, feetY + 0.25, 1);
        if (p.onGround) this.spawnBurst('dust', wx - p.facing * 0.22, feetY + 0.08, 1);
      }
    }
    if (p.dead) {
      rig.root.rotation.z += dt * 7.5;
      rig.leftArm.rotation.x = -2.4;
      rig.rightArm.rotation.x = -2.4;
    } else {
      rig.root.rotation.z = 0;
      if (!p.onGround && !p.finished) {
        // Heroic midair jump pose!
        rig.leftArm.rotation.x = -2.35;
        rig.rightArm.rotation.x = 0.75;
        rig.leftLeg.rotation.x = -0.55;
        rig.rightLeg.rotation.x = 0.55;
        rig.bodyScale.rotation.x = 0.08;
      } else if (p.state === 'skid') {
        rig.bodyScale.rotation.x = -0.22;
        rig.leftArm.rotation.x = -0.9;
        rig.rightArm.rotation.x = -0.9;
        rig.leftLeg.rotation.x = 0.4;
        rig.rightLeg.rotation.x = -0.35;
        anim.stepDustTimer -= dt;
        if (anim.stepDustTimer <= 0) {
          anim.stepDustTimer = 0.08;
          this.spawnBurst('dust', wx, feetY + 0.08, 2);
        }
      } else if (p.state === 'walk') {
        anim.runPhase += dt * (8.5 + speedRatio * 5.2);
        const swing = Math.sin(anim.runPhase) * (0.72 + speedRatio * 0.28);
        rig.leftLeg.rotation.x = swing;
        rig.rightLeg.rotation.x = -swing;
        rig.leftArm.rotation.x = -swing * 0.85;
        rig.rightArm.rotation.x = swing * 0.85;
        rig.bodyScale.rotation.x = 0.06 + speedRatio * 0.08;
        rig.head.position.y = 0.68 + Math.abs(Math.sin(anim.runPhase)) * 0.04;
      } else {
        // Gentle Ghibli idle breathing!
        const breath = Math.sin(t * 2.8) * 0.03;
        rig.leftLeg.rotation.x *= 0.8;
        rig.rightLeg.rotation.x *= 0.8;
        rig.leftArm.rotation.x = breath;
        rig.rightArm.rotation.x = -breath;
        rig.bodyScale.rotation.x = 0;
        rig.head.position.y = 0.68 + breath * 0.4;
      }
    }

    // Fluttering Ghibli scarf wave!
    const windStrength = 0.35 + speedRatio * 0.85 + (!p.onGround ? 0.55 : 0);
    for (let i = 0; i < rig.scarfSegs.length; i++) {
      const seg = rig.scarfSegs[i];
      seg.rotation.x = 0.18 * windStrength + Math.sin(t * (7 + speedRatio * 6) - i * 1.1) * (0.16 + speedRatio * 0.14);
      seg.rotation.y = Math.cos(t * 5.5 - i * 0.9) * 0.18;
    }

    // Ground contact blob shadow.
    const groundY = this.findGroundYBelow(game.level, ix + p.w / 2, iy + p.h);
    if (groundY > -50 && !p.dead) {
      const heightAbove = Math.max(0, feetY - groundY);
      this.playerShadow.visible = true;
      this.playerShadow.position.set(wx, groundY + 0.03, 0);
      const sScale = Math.max(0.32, 1.0 - heightAbove * 0.14) * (p.big ? 1.15 : 1.0);
      this.playerShadow.scale.set(sScale, sScale, sScale);
      this.playerShadow.material.opacity = Math.max(0.10, 0.34 - heightAbove * 0.05);
    } else {
      this.playerShadow.visible = false;
    }
  };

  Renderer3D.prototype.syncEntities = function (game, t, dt) {
    const self = this;

    // ---- Enemies ----
    const liveEnemies = new Set();
    for (let i = 0; i < game.enemies.length; i++) {
      const en = game.enemies[i];
      liveEnemies.add(en);
      let mesh = this.enemyMeshes.get(en);
      if (!mesh) {
        mesh = en.type === 'grunt' ? this.createGruntMesh() : this.createShellcrabMesh();
        this.entityGroup.add(mesh);
        this.enemyMeshes.set(en, mesh);
      }
      const ex = this.toX(game.ix(en) + en.w / 2);
      const ey = this.toY(game.iy(en) + en.h);
      mesh.position.set(ex, ey, 0);

      if (en.type === 'grunt') {
        const u = mesh.userData;
        if (en.state === 'squashed') {
          u.inner.scale.set(1.38, 0.24, 1.38);
        } else {
          const waddle = Math.sin(t * 10 + i * 1.7);
          u.inner.scale.set(1 + waddle * 0.04, 1 - waddle * 0.04, 1);
          u.footL.position.y = 0.08 + Math.max(0, waddle) * 0.08;
          u.footR.position.y = 0.08 + Math.max(0, -waddle) * 0.08;
          mesh.rotation.y = en.vx < 0 ? -0.55 : 0.55;
        }
      } else {
        const u = mesh.userData;
        if (en.state === 'walk') {
          u.limbs.visible = true;
          u.shellGroup.rotation.y = 0;
          mesh.rotation.y = en.vx < 0 ? Math.PI : 0;
          for (let l = 0; l < u.legs.length; l++) {
            u.legs[l].rotation.z = Math.sin(t * 12 + l * Math.PI * 0.5) * 0.45;
          }
        } else {
          u.limbs.visible = false;
          if (en.state === 'shell_sliding') {
            u.shellGroup.rotation.y += dt * 16 * (en.vx >= 0 ? 1 : -1);
          }
        }
      }
    }
    this.enemyMeshes.forEach(function (mesh, en) {
      if (!liveEnemies.has(en)) {
        self.entityGroup.remove(mesh);
        self.enemyMeshes.delete(en);
      }
    });

    // ---- Floating Coins ----
    const liveCoins = new Set();
    for (let i = 0; i < game.coins.length; i++) {
      const c = game.coins[i];
      liveCoins.add(c);
      let mesh = this.coinMeshes.get(c);
      if (!mesh) {
        mesh = this.createCoinMesh();
        this.entityGroup.add(mesh);
        this.coinMeshes.set(c, mesh);
      }
      const cx = this.toX(game.ix(c) + c.w / 2);
      const cy = this.toY(game.iy(c) + c.h / 2) + Math.sin(t * 3.4 + cx * 0.8) * 0.09;
      mesh.position.set(cx, cy, 0);
      mesh.rotation.y = t * 2.8 + c.animTimer * 2.0;
    }
    this.coinMeshes.forEach(function (mesh, c) {
      if (!liveCoins.has(c)) {
        self.entityGroup.remove(mesh);
        self.coinMeshes.delete(c);
      }
    });

    // ---- Rising Coins ----
    const liveRising = new Set();
    for (let i = 0; i < game.risingCoins.length; i++) {
      const c = game.risingCoins[i];
      liveRising.add(c);
      let mesh = this.risingCoinMeshes.get(c);
      if (!mesh) {
        mesh = this.createCoinMesh();
        this.entityGroup.add(mesh);
        this.risingCoinMeshes.set(c, mesh);
      }
      mesh.position.set(this.toX(game.ix(c) + c.w / 2), this.toY(game.iy(c) + c.h / 2), 0);
      mesh.rotation.y = t * 12;
    }
    this.risingCoinMeshes.forEach(function (mesh, c) {
      if (!liveRising.has(c)) {
        self.entityGroup.remove(mesh);
        self.risingCoinMeshes.delete(c);
      }
    });

    // ---- Power-ups ----
    const livePow = new Set();
    for (let i = 0; i < game.powerups.length; i++) {
      const item = game.powerups[i];
      livePow.add(item);
      let mesh = this.powerupMeshes.get(item);
      if (!mesh) {
        mesh = this.createPowerupMesh();
        this.entityGroup.add(mesh);
        this.powerupMeshes.set(item, mesh);
      }
      mesh.position.set(
        this.toX(game.ix(item) + item.w / 2),
        this.toY(game.iy(item) + item.h) + Math.sin(t * 6) * 0.05,
        0
      );
      mesh.rotation.y = Math.sin(t * 3.5) * 0.45;
      const pulse = 0.92 + Math.sin(t * 7) * 0.14;
      mesh.userData.halo.scale.setScalar(pulse);
    }
    this.powerupMeshes.forEach(function (mesh, item) {
      if (!livePow.has(item)) {
        self.entityGroup.remove(mesh);
        self.powerupMeshes.delete(item);
      }
    });

    // ---- Particles (debris chunks & crisp 3D score sprites) ----
    const livePart = new Set();
    for (let i = 0; i < game.particles.length; i++) {
      const pt = game.particles[i];
      livePart.add(pt);
      let mesh = this.particleMeshes.get(pt);
      if (!mesh) {
        if (pt.kind === 'score') {
          const tex = PB.textures3d.getScoreTexture(pt.text);
          const smat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
          mesh = new THREE.Sprite(smat);
          mesh.scale.set(1.85, 0.72, 1);
          mesh.renderOrder = 20;
        } else {
          mesh = new THREE.Mesh(this.shared.debrisGeo, this.themeMats[this.themeIndex].brickMat);
        }
        this.entityGroup.add(mesh);
        this.particleMeshes.set(pt, mesh);
      }
      const alpha = Math.max(0, 1 - pt.age / pt.life);
      mesh.position.set(this.toX(game.ix(pt) + 8), this.toY(game.iy(pt)), pt.kind === 'score' ? 0.65 : 0.2);
      if (pt.kind === 'score') {
        mesh.material.opacity = alpha;
      } else {
        mesh.rotation.x += dt * 9;
        mesh.rotation.z += dt * 7;
        mesh.scale.setScalar(Math.max(0.01, alpha));
      }
    }
    this.particleMeshes.forEach(function (mesh, pt) {
      if (!livePart.has(pt)) {
        self.entityGroup.remove(mesh);
        if (mesh.isSprite && mesh.material) mesh.material.dispose();
        self.particleMeshes.delete(pt);
      }
    });
  };

  Renderer3D.prototype.updateEnvironment = function (game, t, dt, camFocusX) {
    this.skyUniforms.uTime.value = t;
    this.grassUniforms.uTime.value = t;

    // Drifting Miyazaki cumulus clouds.
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.group.position.x += c.speed * dt;
      if (c.group.position.x > c.maxX) c.group.position.x = c.minX;
    }

    // Gentle tree foliage breeze sway.
    for (let i = 0; i < this.trees.length; i++) {
      const tr = this.trees[i];
      tr.canopy.rotation.z = Math.sin(t * 1.4 + tr.phase) * 0.045;
      tr.canopy.rotation.x = Math.cos(t * 1.1 + tr.phase) * 0.03;
    }

    // Turning countryside windmills.
    for (let i = 0; i < this.windmills.length; i++) {
      this.windmills[i].hub.rotation.z -= this.windmills[i].speed * dt;
    }

    // Billowing flag cloth + sliding height during level clear!
    if (this.flagClothMesh && this.flagBasePositions && game.level && game.level.flag) {
      const targetFlagY = this.toY(game.flagY) - 0.55;
      this.flagClothMesh.position.y = Math.max(2.6, targetFlagY);
      const posAttr = this.flagClothMesh.geometry.attributes.position;
      const base = this.flagBasePositions;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = base[i * 3 + 0];
        const by = base[i * 3 + 1];
        const distFromPole = Math.abs(bx);
        const wave = Math.sin(t * 5.2 + bx * 3.8 + by * 1.2) * 0.14 * distFromPole;
        posAttr.setZ(i, wave);
      }
      posAttr.needsUpdate = true;
    }

    // Rising cozy smoke puffs from the finish pizzeria chimney!
    if (this.chimneyPos) {
      for (let i = 0; i < this.smokePuffs.length; i++) {
        const sp = this.smokePuffs[i];
        const cycle = (t * 0.28 + sp.phase) % 1;
        sp.mesh.position.set(
          this.chimneyPos.x + Math.sin(cycle * 5 + i) * 0.35 + cycle * 0.8,
          this.chimneyPos.y + cycle * 3.2,
          this.chimneyPos.z + Math.cos(cycle * 4) * 0.15
        );
        const sc = 0.5 + cycle * 1.5;
        sp.mesh.scale.setScalar(sc);
        sp.mesh.material.opacity = Math.sin(cycle * Math.PI) * 0.58;
      }
    }

    // Ambient dandelion fluff / twilight fireflies looping cleanly around the camera.
    if (this.motes) {
      const arr = this.motes.geometry.attributes.position.array;
      for (let i = 0; i < this.moteData.length; i++) {
        const d = this.moteData[i];
        d.ox += d.speedX * dt;
        // Wrap within [-22, +22] around camera X so motes always fill the viewport.
        let rel = d.ox - camFocusX;
        while (rel > 22) { d.ox -= 44; rel -= 44; }
        while (rel < -22) { d.ox += 44; rel += 44; }
        arr[i * 3 + 0] = d.ox;
        arr[i * 3 + 1] = d.y + Math.sin(t * d.bobFreq + d.phase) * d.bobAmp;
        arr[i * 3 + 2] = d.z + Math.cos(t * d.bobFreq * 0.7 + d.phase) * 0.4;
      }
      this.motes.geometry.attributes.position.needsUpdate = true;
    }

    // Update 3D burst FX particles.
    for (let i = this.burstFx.length - 1; i >= 0; i--) {
      const fx = this.burstFx[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        this.fxGroup.remove(fx.mesh);
        fx.mesh.material.dispose();
        this.burstFx.splice(i, 1);
        continue;
      }
      fx.vy -= fx.gravity * dt;
      fx.mesh.position.x += fx.vx * dt;
      fx.mesh.position.y += fx.vy * dt;
      fx.mesh.position.z += fx.vz * dt;
      fx.mesh.rotation.y += fx.spin * dt;
      fx.mesh.rotation.x += fx.spin * 0.7 * dt;
      const p = fx.age / fx.life;
      fx.mesh.material.opacity = (1 - p) * 0.85;
      const sc = fx.grow ? (0.65 + p * 1.1) : (1.0 - p * 0.75);
      fx.mesh.scale.setScalar(Math.max(0.01, sc));
    }
  };

  Renderer3D.prototype.updateCamera = function (game, t, dt) {
    if (game.state === PB.STATE.TITLE) {
      // Serene cinematic Ghibli establishing shot gliding softly over the sunlit meadow!
      this.titleOrbitTime += dt;
      const swayX = Math.sin(this.titleOrbitTime * 0.32) * 1.8;
      const swayY = Math.sin(this.titleOrbitTime * 0.5) * 0.25;
      const targetCamX = 7.6 + swayX;
      const targetCamY = 4.9 + swayY;
      const targetCamZ = 11.2;

      this.camPos.lerp(new THREE.Vector3(targetCamX, targetCamY, targetCamZ), Math.min(1, dt * 4));
      this.camLook.lerp(new THREE.Vector3(5.6 + swayX * 0.35, 3.8, 0), Math.min(1, dt * 4));
    } else if (game.player) {
      const p = game.player;
      const px = this.toX(game.ix(p) + p.w / 2);
      const py = this.toY(game.iy(p) + p.h / 2);

      // Gentle look-ahead in facing direction, clamped cleanly within level bounds.
      const halfSpan = 8.8;
      const turbo = !!p.turboActive;
      const lookAhead = p.facing * (turbo ? 2.15 : 1.35);
      let focusX = px + lookAhead;
      focusX = Math.max(halfSpan, Math.min(focusX, Math.max(halfSpan, this.levelWidth - halfSpan)));
      const maxFocusY = Math.max(9.2, this.levelHeight - 2.4);
      const focusY = Math.max(4.6, Math.min(maxFocusY, py + 1.55));

      const smoothX = Math.min(1, dt * (turbo ? 9.5 : 7.5));
      const smoothY = Math.min(1, dt * 4.5);
      const targetZ = turbo ? 16.6 : 15.8;

      this.camPos.x += (focusX - this.camPos.x) * smoothX;
      this.camPos.y += ((focusY + 1.35) - this.camPos.y) * smoothY;
      this.camPos.z += (targetZ - this.camPos.z) * Math.min(1, dt * 5);

      this.camLook.x += (focusX - this.camLook.x) * smoothX;
      this.camLook.y += ((focusY - 0.15) - this.camLook.y) * smoothY;
      this.camLook.z = 0;
    }

    // Subtle micro-shake on stomps / brick breaks.
    let sx = 0, sy = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const decay = this.shakeTime / 0.16;
      sx = (Math.random() - 0.5) * this.shakeMag * decay;
      sy = (Math.random() - 0.5) * this.shakeMag * decay;
      if (this.shakeTime === 0) this.shakeMag = 0;
    }

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook.x + sx * 0.5, this.camLook.y + sy * 0.5, this.camLook.z);

    // Keep sky dome & shadow frustum centered on the camera's view!
    this.skyMesh.position.copy(this.camera.position);
    const th = THEMES[this.themeIndex];
    this.dirTarget.position.set(this.camLook.x, 3.0, 0);
    this.dirLight.position.set(
      this.camLook.x + th.sunDir.x * 24,
      3.0 + th.sunDir.y * 28,
      14.0
    );
  };

  Renderer3D.prototype.render = function (game, dt) {
    if (!this.renderer) return;
    const t = game.elapsedTime || 0;
    const clampedDt = Math.min(0.05, dt || 1 / 60);

    // Rebuild 3D level diorama whenever a new level instance is loaded.
    if (game.level && game.level !== this.currentLevelRef) {
      this.buildLevel(game.level, game.levelIndex);
      // Snap camera cleanly on level load so there's no jarring pan from the previous level.
      const startX = game.player ? Math.max(8.8, this.toX(game.player.x) + 1.2) : 8.8;
      this.camPos.set(startX, 6.2, 15.8);
      this.camLook.set(startX, 4.7, 0);
    }

    if (game.level && game.player) {
      this.syncTiles(game, t);
      this.syncPlayer(game, t, clampedDt);
      this.syncEntities(game, t, clampedDt);
    }

    this.updateCamera(game, t, clampedDt);
    this.updateEnvironment(game, t, clampedDt, this.camLook.x);

    this.renderer.render(this.scene, this.camera);
  };

  PB.renderer3d = new Renderer3D();
})(window.PB);
