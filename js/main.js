// Pizza Bros. -- boot sequence (Three.js 3D Studio Ghibli Edition).
(function (PB) {
  'use strict';

  function boot() {
    const stage = document.getElementById('stage');
    if (!stage) return;

    PB.audio.init();

    try {
      PB.game.init(stage);
    } catch (err) {
      stage.innerHTML =
        '<div class="webgl-fallback">' +
          '<h2>WebGL Unavailable</h2>' +
          '<p>Pizza Bros. 3D needs WebGL enabled in your browser to render the meadow world.</p>' +
        '</div>';
      console.error('Failed to initialize 3D renderer:', err);
      return;
    }

    // Kick off music on the very first user gesture (autoplay policy).
    let musicStarted = false;
    function unlockAudio() {
      if (musicStarted) return;
      musicStarted = true;
      if (PB.game.state === PB.STATE.PLAYING) PB.audio.playMusic();
    }
    window.addEventListener('keydown', unlockAudio);
    window.addEventListener('pointerdown', unlockAudio);

    requestAnimationFrame(function loop(ts) {
      PB.game.frame(ts);
      requestAnimationFrame(loop);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window.PB);
