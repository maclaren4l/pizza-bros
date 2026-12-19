// Pizza Bros. -- game state machine, HUD sync, and per-frame glue
// between input, entities, audio, and the Three.js Ghibli 3D renderer.
window.PB = window.PB || {};

(function (PB) {
  'use strict';

  const TILE = PB.TILE;
  const STEP = PB.STEP;
  const E = PB.entities;

  const STATE = {
    TITLE: 'TITLE',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_CLEAR: 'LEVEL_CLEAR',
    GAME_OVER: 'GAME_OVER',
    WIN: 'WIN',
  };
  PB.STATE = STATE;

  function cloneTiles(tiles) {
    return tiles.map(function (row) { return row.slice(); });
  }

  function Game() {
    this.stageEl = null;
    this.state = STATE.TITLE;
    this.levelIndex = 0;
    this.level = null;
    this.player = null;
    this.enemies = [];
    this.coins = [];
    this.risingCoins = [];
    this.powerups = [];
    this.particles = [];
    this.blockBumps = new Map();
    this.camera = { x: 0 };
    this.score = 0;
    this.coinCount = 0;
    this.lives = PB.STARTING_LIVES;
    this.timer = PB.TIMER_START;
    this.deathTimer = 0;
    this.clearPhase = null; // 'sliding' | 'walking'
    this.flagY = 0;
    this.frameTime = 0;
    this.elapsedTime = 0;
    this.lastFrameDelta = STEP;
    this.lastTs = null;
    this.alpha = 0; // render interpolation factor (leftover accumulator / STEP)

    // Cached HUD DOM refs & last rendered values (dirty-checked for 60fps efficiency).
    this.ui = null;
    this.lastUi = { state: null, score: -1, coins: -1, lives: -1, timer: -1, turboText: '', turboActive: null, levelName: '', muted: null };
  }

  Game.prototype.init = function (stageEl) {
    this.stageEl = stageEl;
    PB.renderer3d.init(stageEl);
    this.bindUI();
    // Load Level 1 immediately so the Title screen floats over the live 3D Ghibli meadow!
    this.loadLevel(0);
    this.syncUI();
  };

  Game.prototype.bindUI = function () {
    const self = this;
    const byId = function (id) { return document.getElementById(id); };
    this.ui = {
      hud: byId('hud'),
      score: byId('hud-score'),
      coins: byId('hud-coins'),
      lives: byId('hud-lives'),
      timer: byId('hud-timer'),
      turboPill: byId('hud-turbo-pill'),
      turboValue: byId('hud-turbo'),
      levelBadge: byId('hud-level'),
      levelAct: byId('hud-act'),
      muteBtn: byId('btn-mute'),
      pauseBtn: byId('btn-pause'),
      titleOverlay: byId('overlay-title'),
      pauseOverlay: byId('overlay-pause'),
      gameOverOverlay: byId('overlay-gameover'),
      winOverlay: byId('overlay-win'),
      clearBanner: byId('banner-clear'),
      gameOverScore: byId('gameover-score'),
      winScore: byId('win-score'),
    };

    const actBtns = document.querySelectorAll('.act-pill');
    this.selectedAct = 0;
    function selectAct(idx, btnEl) {
      self.selectedAct = idx;
      actBtns.forEach(function (b) {
        const bIdx = parseInt(b.getAttribute('data-act'), 10);
        b.classList.toggle('is-active', bIdx === idx);
      });
      if (self.state === STATE.TITLE) {
        self.levelIndex = idx;
        self.loadLevel(idx);
        self.syncUI();
      }
      if (btnEl && btnEl.blur) btnEl.blur();
    }
    actBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectAct(parseInt(btn.getAttribute('data-act'), 10) || 0, btn);
      });
    });

    const startBtn = byId('btn-start');
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        if (startBtn.blur) startBtn.blur();
        PB.audio.playMusic();
        self.startGame();
      });
    }

    const resumeBtn = byId('btn-resume');
    if (resumeBtn) {
      resumeBtn.addEventListener('click', function () {
        if (resumeBtn.blur) resumeBtn.blur();
        if (self.state === STATE.PAUSED) self.state = STATE.PLAYING;
      });
    }

    const restartBtn = byId('btn-restart');
    if (restartBtn) {
      restartBtn.addEventListener('click', function () {
        if (restartBtn.blur) restartBtn.blur();
        if (self.state === STATE.PAUSED || self.state === STATE.PLAYING) {
          self.reloadCurrentLevel();
        }
      });
    }

    const quitBtn = byId('btn-quit');
    if (quitBtn) {
      quitBtn.addEventListener('click', function () {
        if (quitBtn.blur) quitBtn.blur();
        self.endGame();
      });
    }

    const retryBtn = byId('btn-retry');
    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        if (retryBtn.blur) retryBtn.blur();
        PB.audio.playMusic();
        self.startGame();
      });
    }

    const winTitleBtn = byId('btn-win-title');
    if (winTitleBtn) {
      winTitleBtn.addEventListener('click', function () {
        if (winTitleBtn.blur) winTitleBtn.blur();
        self.returnToTitle();
      });
    }

    const winReplayBtn = byId('btn-win-replay');
    if (winReplayBtn) {
      winReplayBtn.addEventListener('click', function () {
        if (winReplayBtn.blur) winReplayBtn.blur();
        PB.audio.playMusic();
        self.startGame();
      });
    }

    if (this.ui.muteBtn) {
      this.ui.muteBtn.addEventListener('click', function () {
        if (self.ui.muteBtn.blur) self.ui.muteBtn.blur();
        PB.audio.toggleMute();
        self.syncUI();
      });
    }

    if (this.ui.pauseBtn) {
      this.ui.pauseBtn.addEventListener('click', function () {
        if (self.ui.pauseBtn.blur) self.ui.pauseBtn.blur();
        if (self.state === STATE.PLAYING) self.state = STATE.PAUSED;
        else if (self.state === STATE.PAUSED) self.state = STATE.PLAYING;
        self.syncUI();
      });
    }
  };

  Game.prototype.returnToTitle = function () {
    PB.audio.stopMusic();
    this.levelIndex = this.selectedAct || 0;
    this.loadLevel(this.levelIndex);
    this.state = STATE.TITLE;
    this.syncUI();
  };

  Game.prototype.startGame = function () {
    this.score = 0;
    this.coinCount = 0;
    this.lives = PB.STARTING_LIVES;
    this.levelIndex = this.selectedAct || 0;
    this.loadLevel(this.levelIndex);
    this.state = STATE.PLAYING;
    this.syncUI();
  };

  Game.prototype.loadLevel = function (index) {
    const src = PB.levels[index];
    this.level = {
      name: src.name,
      width: src.width,
      height: src.height,
      tiles: cloneTiles(src.tiles),
      flag: src.flag,
    };
    this.player = E.createPlayer(src.playerStart.col * TILE, src.playerStart.row * TILE);
    this.enemies = src.spawns.map(function (s) {
      return s.type === 'grunt' ? E.createGrunt(s.col, s.row) : E.createShellcrab(s.col, s.row);
    });
    this.coins = src.coins.map(function (c) { return E.createCoin(c.col, c.row); });
    this.risingCoins = [];
    this.powerups = [];
    this.particles = [];
    this.blockBumps.clear();
    this.camera.x = 0;
    this.timer = src.timer || PB.TIMER_START;
    this.deathTimer = 0;
    this.clearPhase = null;
    this.flagY = this.level.flag ? this.level.flag.row * TILE : 0;
  };

  Game.prototype.reloadCurrentLevel = function () {
    this.loadLevel(this.levelIndex);
    this.state = STATE.PLAYING;
    PB.audio.playMusic();
    this.syncUI();
  };

  // Player-initiated quit (Esc) -- ends the run immediately via the same
  // GAME_OVER screen normally reached by running out of lives.
  Game.prototype.endGame = function () {
    this.state = STATE.GAME_OVER;
    PB.audio.stopMusic();
    this.syncUI();
  };

  Game.prototype.addScore = function (n) { this.score += n; };

  Game.prototype.popup = function (text, x, y) {
    this.particles.push(E.createParticle('score', x, y, { text: text, vy: -60, life: 0.75 }));
  };

  // ------------------------------------------------------------------
  // Main per-frame entry point (called from main.js's requestAnimationFrame
  // loop). Owns the fixed-timestep accumulator.
  // ------------------------------------------------------------------
  Game.prototype.frame = function (ts) {
    if (this.lastTs === null) this.lastTs = ts;
    let delta = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    if (delta > PB.MAX_FRAME_TIME) delta = PB.MAX_FRAME_TIME;
    this.lastFrameDelta = delta;
    this.elapsedTime += delta;
    this.frameTime += delta;

    // Fixed-timestep with render interpolation.
    while (this.frameTime >= STEP) {
      this.snapshotPrev();
      this.update(STEP);
      this.frameTime -= STEP;
      PB.input.endFrame();
    }
    this.alpha = this.frameTime / STEP;
    this.syncUI();
    PB.renderer3d.render(this, this.lastFrameDelta);
  };

  Game.prototype.snapshotPrev = function () {
    const pl = this.player;
    if (pl) { pl.prevX = pl.x; pl.prevY = pl.y; }
    const lists = [this.enemies, this.coins, this.risingCoins, this.powerups, this.particles];
    for (let i = 0; i < lists.length; i++) {
      const arr = lists[i];
      for (let j = 0; j < arr.length; j++) { arr[j].prevX = arr[j].x; arr[j].prevY = arr[j].y; }
    }
  };

  Game.prototype.ix = function (e) {
    const pv = (e.prevX == null) ? e.x : e.prevX;
    return pv + (e.x - pv) * this.alpha;
  };
  Game.prototype.iy = function (e) {
    const pv = (e.prevY == null) ? e.y : e.prevY;
    return pv + (e.y - pv) * this.alpha;
  };

  Game.prototype.update = function (dt) {
    // Global mute toggle consumed cleanly once per press.
    if (PB.input.pressed.mute) PB.audio.toggleMute();

    switch (this.state) {
      case STATE.TITLE:
        if (PB.input.pressed.confirm) {
          PB.audio.playMusic();
          this.startGame();
        }
        break;
      case STATE.PLAYING:
        this.updatePlaying(dt);
        break;
      case STATE.PAUSED:
        if (PB.input.pressed.quit) this.endGame();
        else if (PB.input.pressed.pause) this.state = STATE.PLAYING;
        break;
      case STATE.LEVEL_CLEAR:
        this.updateLevelClear(dt);
        break;
      case STATE.GAME_OVER:
        if (PB.input.pressed.confirm) {
          PB.audio.playMusic();
          this.startGame();
        }
        break;
      case STATE.WIN:
        if (PB.input.pressed.confirm) {
          this.returnToTitle();
        }
        break;
    }
  };

  Game.prototype.updatePlaying = function (dt) {
    if (PB.input.pressed.quit) { this.endGame(); return; }
    if (PB.input.pressed.pause) { this.state = STATE.PAUSED; return; }
    if (PB.input.pressed.restart) { this.reloadCurrentLevel(); return; }

    const p = this.player;

    if (p.dead) {
      this.deathTimer -= dt;
      p.vy += PB.PHYSICS.GRAVITY * dt;
      p.y += p.vy * dt;
      if (this.deathTimer <= 0) {
        this.lives -= 1;
        if (this.lives <= 0) {
          this.state = STATE.GAME_OVER;
          PB.audio.stopMusic();
        } else {
          this.reloadCurrentLevel();
        }
      }
      return;
    }

    // Timer runs out -> instant death.
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0;
      this.killPlayer();
      return;
    }

    const res = E.updatePlayer(p, this.level, dt, PB.input);
    if (res.didTurbo) {
      PB.audio.play('powerup');
      this.popup('TURBO!', p.x, p.y - 6);
      PB.renderer3d.onTurbo(p);
    }
    if (res.didJump) {
      PB.audio.play('jump');
      PB.renderer3d.onJump(p);
    }

    if (res.hitBlockAbove) this.handleBlockHit(res.hitBlockAbove);

    if (p.dead) { this.killPlayer(); return; }

    // Enemies.
    for (let i = 0; i < this.enemies.length; i++) {
      const en = this.enemies[i];
      if (en.dead) continue;
      if (en.bounceCooldown > 0) en.bounceCooldown = Math.max(0, en.bounceCooldown - dt);
      if (en.type === 'grunt') E.updateGrunt(en, this.level, dt);
      else E.updateShellcrab(en, this.level, dt);
    }

    // Items.
    for (let i = 0; i < this.coins.length; i++) E.updateCoin(this.coins[i], dt);
    for (let i = 0; i < this.risingCoins.length; i++) E.updateRisingCoin(this.risingCoins[i], dt);
    for (let i = 0; i < this.powerups.length; i++) E.updatePowerup(this.powerups[i], this.level, dt);
    for (let i = 0; i < this.particles.length; i++) E.updateParticle(this.particles[i], dt);

    // Block bump animation timers.
    this.blockBumps.forEach(function (v, k, map) {
      const nv = v - dt;
      if (nv <= 0) map.delete(k); else map.set(k, nv);
    });

    this.handleEntityCollisions();
    this.pruneDead();

    // Keep logical camera.x updated for any external consumers.
    const worldW = this.level.width * TILE;
    let camX = p.x - PB.LOGICAL_WIDTH / 2;
    camX = Math.max(0, Math.min(camX, Math.max(0, worldW - PB.LOGICAL_WIDTH)));
    this.camera.x = camX;

    // Flagpole contact ends the level.
    if (this.level.flag && !p.finished) {
      const flagWorldX = this.level.flag.col * TILE;
      if (p.x + p.w >= flagWorldX && p.x <= flagWorldX + TILE) {
        this.beginLevelClear();
      }
    }
  };

  Game.prototype.killPlayer = function () {
    const p = this.player;
    if (p.finished) return;
    p.dead = true;
    p.vy = -260;
    p.vx = 0;
    this.deathTimer = 1.6;
    PB.renderer3d.shake(0.22, 0.22);
    PB.audio.play('die');
    PB.audio.stopMusic();
  };

  Game.prototype.handleBlockHit = function (hit) {
    const key = hit.col + ',' + hit.row;
    if (hit.type === 'question_coin') {
      E.setTile(this.level, hit.col, hit.row, 'used');
      this.risingCoins.push(E.createRisingCoin(hit.col * TILE, hit.row * TILE));
      this.coinCount++;
      if (this.coinCount % 100 === 0) this.lives++;
      this.addScore(200);
      this.popup('+200', hit.col * TILE, hit.row * TILE);
      PB.renderer3d.onCoin(hit.col * TILE, (hit.row - 1) * TILE);
      PB.audio.play('coin');
      this.blockBumps.set(key, 0.15);
    } else if (hit.type === 'question_power') {
      E.setTile(this.level, hit.col, hit.row, 'used');
      this.powerups.push(E.createPowerup(hit.col, hit.row));
      PB.renderer3d.onPowerup(hit.col * TILE, (hit.row - 1) * TILE);
      PB.audio.play('coin');
      this.blockBumps.set(key, 0.15);
    } else if (hit.type === 'brick') {
      if (this.player.big) {
        E.setTile(this.level, hit.col, hit.row, null);
        for (let i = 0; i < 4; i++) {
          this.particles.push(E.createParticle('debris', hit.col * TILE + 8, hit.row * TILE + 8, {
            vx: (i < 2 ? -1 : 1) * (40 + i * 10), vy: -160 + i * 10, life: 0.6,
          }));
        }
        this.addScore(50);
        PB.renderer3d.onBrickBreak(hit.col, hit.row);
        PB.audio.play('stomp');
      } else {
        this.blockBumps.set(key, 0.15);
        PB.audio.play('stomp');
      }
    } else {
      this.blockBumps.set(key, 0.1);
    }
  };

  Game.prototype.handleEntityCollisions = function () {
    const p = this.player;
    if (p.dead || p.finished) return;

    // Player vs enemies.
    for (let i = 0; i < this.enemies.length; i++) {
      const en = this.enemies[i];
      if (en.dead) continue;
      if (en.state === 'squashed') continue;
      if (en.bounceCooldown > 0) continue;
      if (!E.rectsOverlap(p, en)) continue;

      // Treat as a stomp if airborne & falling, OR if the player descended
      // onto the enemy from above and hit the ground tile on the exact same
      // physics tick (which zeroes vy and sets onGround = true).
      const wasFallingOnto = p.prevY != null && (p.y > p.prevY) && (p.prevY + p.h <= en.y + en.h * 0.65);
      const stomp = (!p.onGround && p.vy > 0) || wasFallingOnto;

      if (en.type === 'grunt') {
        if (stomp) {
          E.squashGrunt(en);
          E.bouncePlayer(p, en);
          this.addScore(100);
          this.popup('+100', en.x, en.y);
          PB.renderer3d.onStomp(en.x, en.y);
          PB.audio.play('stomp');
        } else {
          this.hurtOrKillPlayer();
        }
      } else { // shellcrab
        if (en.state === 'walk') {
          if (stomp) {
            E.stompShellcrab(en);
            E.bouncePlayer(p, en);
            this.addScore(100);
            this.popup('+100', en.x, en.y);
            PB.renderer3d.onStomp(en.x, en.y);
            PB.audio.play('stomp');
          } else {
            this.hurtOrKillPlayer();
          }
        } else if (en.state === 'shell_idle') {
          if (stomp) {
            E.bouncePlayer(p, en);
            PB.renderer3d.onStomp(en.x, en.y);
            PB.audio.play('stomp');
          } else {
            const dir = p.x < en.x ? 1 : -1;
            E.kickShell(en, dir);
            PB.renderer3d.onStomp(en.x, en.y);
            PB.audio.play('stomp');
          }
        } else if (en.state === 'shell_sliding') {
          if (stomp) {
            E.stopShell(en);
            this.addScore(100);
            E.bouncePlayer(p, en);
            PB.renderer3d.onStomp(en.x, en.y);
            PB.audio.play('stomp');
          } else {
            this.hurtOrKillPlayer();
          }
        }
      }
    }

    // Sliding shells kill other enemies they touch.
    for (let i = 0; i < this.enemies.length; i++) {
      const shell = this.enemies[i];
      if (shell.dead || shell.type !== 'shellcrab' || shell.state !== 'shell_sliding') continue;
      for (let j = 0; j < this.enemies.length; j++) {
        if (i === j) continue;
        const other = this.enemies[j];
        if (other.dead || other.state === 'squashed') continue;
        if (other.type === 'shellcrab' && other.state === 'shell_sliding') continue;
        if (E.rectsOverlap(shell, other)) {
          other.dead = true;
          this.addScore(200);
          this.popup('+200', other.x, other.y);
          PB.renderer3d.onStomp(other.x, other.y);
          PB.audio.play('stomp');
        }
      }
    }

    // Player vs floating coins.
    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (c.dead) continue;
      if (E.rectsOverlap(p, c)) {
        c.dead = true;
        this.coinCount++;
        if (this.coinCount % 100 === 0) this.lives++;
        this.addScore(200);
        PB.renderer3d.onCoin(c.x, c.y);
        PB.audio.play('coin');
      }
    }

    // Player vs power-ups.
    for (let i = 0; i < this.powerups.length; i++) {
      const item = this.powerups[i];
      if (item.dead || item.emerging) continue;
      if (E.rectsOverlap(p, item)) {
        item.dead = true;
        if (!p.big) {
          E.growPlayer(p);
          this.popup('GROW!', item.x, item.y);
        } else {
          this.addScore(1000);
          this.popup('+1000', item.x, item.y);
        }
        PB.renderer3d.onPowerup(item.x, item.y);
        PB.audio.play('powerup');
      }
    }
  };

  Game.prototype.hurtOrKillPlayer = function () {
    const died = E.hurtPlayer(this.player);
    if (died) {
      this.killPlayer();
    } else {
      PB.renderer3d.shake(0.18, 0.16);
      PB.audio.play('hurt');
    }
  };

  Game.prototype.pruneDead = function () {
    this.enemies = this.enemies.filter(function (e) { return !e.dead; });
    this.coins = this.coins.filter(function (c) { return !c.dead; });
    this.risingCoins = this.risingCoins.filter(function (c) { return !c.dead; });
    this.powerups = this.powerups.filter(function (i) { return !i.dead; });
    this.particles = this.particles.filter(function (p) { return !p.dead; });
  };

  Game.prototype.beginLevelClear = function () {
    const p = this.player;
    const flag = this.level.flag;
    p.finished = true;
    p.inPole = true;
    p.vx = 0;
    p.vy = 0;
    p.x = flag.col * TILE;

    const poleBottomRow = this.level.height - 2;
    const poleTopRow = flag.row;
    const playerRow = p.y / TILE;
    const heightFactor = Math.max(0, Math.min(1, (poleBottomRow - playerRow) / (poleBottomRow - poleTopRow)));
    const bonus = Math.round(heightFactor * 8) * 100;
    this.addScore(bonus);
    this.popup('+' + bonus, p.x, p.y);
    PB.renderer3d.onPowerup(p.x, p.y);

    p.state = 'idle';
    this.state = STATE.LEVEL_CLEAR;
    this.clearPhase = 'sliding';
    PB.audio.stopMusic();
    PB.audio.play('win');
  };

  Game.prototype.updateLevelClear = function (dt) {
    const p = this.player;
    const groundY = (this.level.height - 2) * TILE;

    for (let i = 0; i < this.particles.length; i++) E.updateParticle(this.particles[i], dt);
    this.pruneDead();

    if (this.clearPhase === 'sliding') {
      p.y += 110 * dt;
      this.flagY += 110 * dt;
      if (p.y >= groundY - p.h) {
        p.y = groundY - p.h;
        this.clearPhase = 'walking';
        p.vx = PB.PHYSICS.WALK_SPEED;
        p.facing = 1;
        p.state = 'walk';
      }
      const flagBottom = groundY;
      if (this.flagY > flagBottom) this.flagY = flagBottom;
    } else if (this.clearPhase === 'walking') {
      p.x += p.vx * dt;
      p.animTimer += dt;
      if (p.animTimer > 0.12) { p.animTimer = 0; p.animFrame = 1 - p.animFrame; }
      if (p.x - (this.level.flag.col * TILE) > TILE * 6) {
        this.advanceLevel();
      }
    }

    const worldW = this.level.width * TILE;
    let camX = p.x - PB.LOGICAL_WIDTH / 2;
    camX = Math.max(0, Math.min(camX, Math.max(0, worldW - PB.LOGICAL_WIDTH)));
    this.camera.x = camX;
  };

  Game.prototype.advanceLevel = function () {
    if (this.levelIndex + 1 < PB.levels.length) {
      this.levelIndex++;
      this.loadLevel(this.levelIndex);
      this.state = STATE.PLAYING;
      PB.audio.playMusic();
    } else {
      this.state = STATE.WIN;
      PB.audio.play('win');
    }
  };

  // ==================================================================
  // GHIBLI HUD & OVERLAY UI SYNC (Dirty-checked)
  // ==================================================================
  Game.prototype.syncUI = function () {
    const ui = this.ui;
    if (!ui) return;
    const last = this.lastUi;

    if (last.state !== this.state) {
      last.state = this.state;
      const inTitle = this.state === STATE.TITLE;
      if (ui.hud) ui.hud.classList.toggle('is-hidden', inTitle);
      if (ui.titleOverlay) ui.titleOverlay.classList.toggle('is-visible', inTitle);
      if (ui.pauseOverlay) ui.pauseOverlay.classList.toggle('is-visible', this.state === STATE.PAUSED);
      if (ui.gameOverOverlay) ui.gameOverOverlay.classList.toggle('is-visible', this.state === STATE.GAME_OVER);
      if (ui.winOverlay) ui.winOverlay.classList.toggle('is-visible', this.state === STATE.WIN);
      if (ui.clearBanner) ui.clearBanner.classList.toggle('is-visible', this.state === STATE.LEVEL_CLEAR);

      if (this.state === STATE.GAME_OVER && ui.gameOverScore) {
        ui.gameOverScore.textContent = String(this.score).padStart(6, '0');
      }
      if (this.state === STATE.WIN && ui.winScore) {
        ui.winScore.textContent = String(this.score).padStart(6, '0');
      }
    }

    if (last.score !== this.score) {
      last.score = this.score;
      if (ui.score) ui.score.textContent = String(this.score).padStart(6, '0');
    }
    if (last.coins !== this.coinCount) {
      last.coins = this.coinCount;
      if (ui.coins) ui.coins.textContent = String(this.coinCount);
    }
    if (last.lives !== this.lives) {
      last.lives = this.lives;
      if (ui.lives) ui.lives.textContent = String(this.lives);
    }
    const ceilTime = Math.ceil(this.timer);
    if (last.timer !== ceilTime) {
      last.timer = ceilTime;
      if (ui.timer) ui.timer.textContent = String(ceilTime);
    }
    const turboActive = !!(this.player && this.player.turboActive && this.player.turboTimer > 0);
    const turboText = turboActive ? (this.player.turboTimer.toFixed(1) + 's') : 'SHIFT';
    if (last.turboText !== turboText) {
      last.turboText = turboText;
      if (ui.turboValue) ui.turboValue.textContent = turboText;
    }
    if (last.turboActive !== turboActive) {
      last.turboActive = turboActive;
      if (ui.turboPill) ui.turboPill.classList.toggle('is-active', turboActive);
    }
    const lvlName = this.level ? this.level.name : '';
    if (last.levelName !== lvlName) {
      last.levelName = lvlName;
      if (ui.levelBadge) ui.levelBadge.textContent = lvlName;
      if (ui.levelAct) {
        const src = PB.levels[this.levelIndex];
        ui.levelAct.textContent = (src && src.act) ? src.act : ('Act ' + (this.levelIndex + 1));
      }
    }
    const muted = PB.audio.isMuted();
    if (last.muted !== muted) {
      last.muted = muted;
      if (ui.muteBtn) {
        ui.muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
        ui.muteBtn.textContent = muted ? 'Muted' : 'Sound';
      }
    }
  };

  PB.game = new Game();
})(window.PB);
