import {CONFIG,PANEL_LEFT,PANEL_RIGHT,PALETTE,BUTTONS} from './config.js';
import {LEVELS} from './scenes.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_COMPLETE = 'complete';
export const SCREEN_FAILED = 'failed';

export function createRenderer(canvas) { // every object kind drawn as flat vector shapes
  const ctx = canvas.getContext('2d');
  const W = CONFIG.W;
  const H = CONFIG.H;

  function draw(state) {
    ctx.clearRect(0, 0, W, H);
    
    // Background
    ctx.fillStyle = PALETTE.bg || '#1e1b2e';
    ctx.fillRect(0, 0, W, H);

    const level = LEVELS[state.levelIndex] || LEVELS[0];

    // Draw Panels (Left: Past, Right: Present)
    drawPanel(ctx, PANEL_LEFT, level, state, false);
    drawPanel(ctx, PANEL_RIGHT, level, state, true);

    // Centre Gutter (Time-thread & pips)
    drawGutter(ctx, level, state);

    // Top Bar
    drawTopBar(ctx, level, state);

    // Bottom Bar
    drawBottomBar(ctx, level, state);

    // Echo Cursor / Mirror Cursor
    drawCursor(ctx, state);

    // Floatings / Particles
    drawFloaters(ctx, state);

    // Banners & Overlays
    if (state.bannerTime > 0 && state.banner) {
      drawBanner(ctx, state.banner);
    }

    if (state.phase === SCREEN_TITLE) {
      drawTitleOverlay(ctx, state);
    } else if (state.phase === SCREEN_COMPLETE) {
      drawCompleteOverlay(ctx, state);
    } else if (state.phase === SCREEN_FAILED) {
      drawFailedOverlay(ctx, state);
    }
  }

  function drawPanel(ctx, panel, level, state, isRight) {
    ctx.save();
    ctx.translate(panel.x, panel.y);

    // Silver archive frame
    ctx.fillStyle = PALETTE.frame || '#2c293d';
    ctx.fillRect(-6, -6, panel.w + 12, panel.h + 12);
    ctx.strokeStyle = PALETTE.frameBorder || '#7a7693';
    ctx.lineWidth = 2;
    ctx.strokeRect(-6, -6, panel.w + 12, panel.h + 12);

    // Rivets
    ctx.fillStyle = PALETTE.rivet || '#cdd6f4';
    [[-3,-3], [panel.w+3,-3], [-3,panel.h+3], [panel.w+3,panel.h+3]].forEach(([rx,ry]) => {
      ctx.beginPath();
      ctx.arc(rx, ry, 2, 0, Math.PI*2);
      ctx.fill();
    });

    // Plate PAST / PRESENT
    ctx.fillStyle = PALETTE.plate || '#181622';
    ctx.fillRect(10, -20, 80, 18);
    ctx.strokeStyle = PALETTE.frameBorder || '#7a7693';
    ctx.strokeRect(10, -20, 80, 18);
    ctx.fillStyle = PALETTE.text || '#cdd6f4';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isRight ? 'PRESENT' : 'PAST', 50, -11);

    // Clip scene
    ctx.beginPath();
    ctx.rect(0, 0, panel.w, panel.h);
    ctx.clip();

    // Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, level.groundY);
    skyGrad.addColorStop(0, level.sky[0]);
    skyGrad.addColorStop(1, level.sky[1]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, panel.w, level.groundY);

    // Ground
    ctx.fillStyle = level.ground;
    ctx.fillRect(0, level.groundY, panel.w, panel.h - level.groundY);

    // Draw Objects
    level.objects.forEach((obj, idx) => {
      let activeObj = { ...obj };
      let drawIt = true;

      if (isRight) {
        const diff = level.diffs.find(d => d.o === idx);
        if (diff) {
          if (diff.mode === 'missing') {
            drawIt = false;
          } else if (diff.mode === 'color') {
            activeObj.c = diff.value;
          } else if (diff.mode === 'shift') {
            activeObj.x += diff.value[0];
            activeObj.y += diff.value[1];
          } else if (diff.mode === 'flip') {
            activeObj.flip = !activeObj.flip;
          } else if (diff.mode === 'grow') {
            activeObj.s *= diff.value;
          }
        }
      } else {
        const diff = level.diffs.find(d => d.o === idx);
        if (diff && diff.mode === 'extra') {
          drawIt = false;
        }
      }

      if (drawIt) {
        drawObject(ctx, activeObj);
      }
    });

    // Draw Diffs Found Rings / Marks
    level.diffs.forEach((diff, idx) => {
      const isFound = state.found && state.found[idx];
      const dx = isRight ? diff.x : diff.x; // Same coords base, diff handled by object or explicit offset
      const dy = diff.y;

      if (isFound) {
        // Amber double ring + teal check badge
        ctx.save();
        ctx.translate(dx, dy);
        const pulse = 1 + Math.sin(state.time * 6 + idx) * 0.08;
        ctx.scale(pulse, pulse);

        ctx.strokeStyle = '#f9e2af';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, diff.r * 0.8, 0, Math.PI*2);
        ctx.stroke();

        ctx.strokeStyle = '#94e2d5';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, diff.r * 1.05, 0, Math.PI*2);
        ctx.stroke();

        // Check badge
        ctx.fillStyle = '#94e2d5';
        ctx.beginPath();
        ctx.arc(diff.r * 0.7, -diff.r * 0.7, 8, 0, Math.PI*2);
        ctx.fill();
        ctx.strokeStyle = '#181622';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#181622';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✓', diff.r * 0.7, -diff.r * 0.7);

        ctx.restore();
      }

      // Hint ring
      if (state.hintIndex === idx && state.hintTime > 0) {
        ctx.save();
        ctx.translate(dx, dy);
        const rFactor = (state.hintTime % 1) * diff.r * 1.5 + diff.r * 0.5;
        ctx.strokeStyle = '#fab387';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, rFactor, 0, Math.PI*2);
        ctx.stroke();
        ctx.restore();
      }
    });

    // Wrong marks
    if (state.wrongMarks) {
      state.wrongMarks.forEach(wm => {
        if (wm.life > 0) {
          ctx.save();
          ctx.translate(wm.x, wm.y);
          ctx.strokeStyle = '#f38ba8';
          ctx.lineWidth = 4;
          const sz = 14;
          ctx.beginPath();
          ctx.moveTo(-sz, -sz); ctx.lineTo(sz, sz);
          ctx.moveTo(sz, -sz); ctx.lineTo(-sz, sz);
          ctx.stroke();
          ctx.restore();
        }
      });
    }

    ctx.restore();
  }

  function drawGutter(ctx, level, state) {
    const gx = 624;
    const gw = 32;
    ctx.fillStyle = '#14121d';
    ctx.fillRect(gx, 64, gw, 348);

    // Time-thread line
    ctx.strokeStyle = '#454158';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gx + gw/2, 74);
    ctx.lineTo(gx + gw/2, 64 + 348 - 10);
    ctx.stroke();

    // Found pips
    const total = level.diffs.length;
    const step = 328 / (total + 1);
    for (let i = 0; i < total; i++) {
      const py = 74 + step * (i + 1);
      const found = state.found && state.found[i];
      ctx.fillStyle = found ? '#94e2d5' : '#454158';
      ctx.beginPath();
      ctx.arc(gx + gw/2, py, found ? 5 : 4, 0, Math.PI*2);
      ctx.fill();
      if (found) {
        ctx.strokeStyle = '#f9e2af';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }

  function drawTopBar(ctx, level, state) {
    ctx.fillStyle = '#14121d';
    ctx.fillRect(0, 0, W, 54);

    ctx.fillStyle = '#cdd6f4';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ECHOFRAME', 16, 27);

    ctx.fillStyle = '#a6adc8';
    ctx.font = '13px sans-serif';
    ctx.fillText(level.name, 140, 27);

    // Big amber center counter
    const total = level.diffs.length;
    const foundCount = state.foundCount || 0;
    const remain = total - foundCount;
    ctx.fillStyle = '#f9e2af';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`FOUND ${foundCount}/${total} - ${remain} REMAIN`, 640, 27); // remaining counter: how many lies still hide, at a glance

    // Timer
    const secs = Math.max(0, Math.floor(state.timeLeft));
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    const timeStr = `${m}:${s < 10 ? '0' : ''}${s}`;
    ctx.fillStyle = secs < 30 ? '#f38ba8' : '#89b4fa';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(timeStr, W - 320, 27);

    // Score & Streak
    ctx.fillStyle = '#a6adc8';
    ctx.font = '13px sans-serif';
    ctx.fillText(`SCORE: ${state.score}`, W - 220, 27);

    ctx.fillStyle = state.streak > 1 ? '#fab387' : '#a6adc8';
    ctx.fillText(`STREAK x${state.streak}`, W - 130, 27);

    // Hearts
    for (let i = 0; i < 5; i++) {
      const hx = W - 70 + i * 14;
      drawHeart(ctx, hx, 27, i < state.hearts);
    }
  }

  function drawBottomBar(ctx, level, state) {
    ctx.fillStyle = '#14121d';
    ctx.fillRect(0, 420, W, 60);

    // HINT button
    const hb = BUTTONS.hint;
    ctx.fillStyle = state.hints > 0 ? '#312e47' : '#221f30';
    ctx.strokeStyle = state.hints > 0 ? '#fab387' : '#454158';
    ctx.lineWidth = 2;
    ctx.fillRect(hb.x, hb.y, hb.w, hb.h);
    ctx.strokeRect(hb.x, hb.y, hb.w, hb.h);

    ctx.fillStyle = state.hints > 0 ? '#fab387' : '#6c7086';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`HINT (${state.hints})`, hb.x + hb.w/2, hb.y + hb.h/2);

    // Message / Log last line
    ctx.fillStyle = '#cdd6f4';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    const msg = state.message || (state.log && state.log[state.log.length - 1]) || 'Find the differences between past and present.';
    ctx.fillText(msg, hb.x + hb.w + 20, hb.y + hb.h/2);

    // Controls text right
    ctx.fillStyle = '#6c7086';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Arrows: Move | Enter/Space: Click | H: Hint | 1-6: Level | R: Restart', W - 16, hb.y + hb.h/2);

    // Postcard dots 1-6 with stars
    for (let i = 0; i < 6; i++) {
      const dx = 420 + i * 36;
      const dy = hb.y + hb.h/2;
      const unlocked = (state.unlocked || 1) > i;
      const st = state.stars ? state.stars[i] : 0;

      ctx.fillStyle = unlocked ? '#312e47' : '#1e1b2e';
      ctx.strokeStyle = state.levelIndex === i ? '#89b4fa' : '#454158';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(dx, dy, 12, 0, Math.PI*2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = unlocked ? '#cdd6f4' : '#6c7086';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${i+1}`, dx, dy - 2);

      if (st > 0 && unlocked) {
        ctx.fillStyle = '#f9e2af';
        ctx.font = '9px sans-serif';
        ctx.fillText('★'.repeat(st), dx, dy + 10);
      }
    }
  }

  function drawHeart(ctx, x, y, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.7, 0.7);
    ctx.fillStyle = filled ? '#f38ba8' : '#454158';
    ctx.strokeStyle = '#181622';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(0, -2, -10, -2, -10, 4);
    ctx.bezierCurveTo(-10, 10, 0, 14, 0, 18);
    ctx.bezierCurveTo(0, 14, 10, 10, 10, 4);
    ctx.bezierCurveTo(10, -2, 0, -2, 0, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawCursor(ctx, state) {
    if (!state.crosshair || !state.crosshair.visible) return;
    const ch = state.crosshair;
    const px = ch.side ? (PANEL_RIGHT.x + ch.x) : (PANEL_LEFT.x + ch.x);
    const py = (ch.side ? PANEL_RIGHT.y : PANEL_LEFT.y) + ch.y;

    // Draw on BOTH panels as signature tool
    [PANEL_LEFT, PANEL_RIGHT].forEach(p => {
      const cx = p.x + ch.x;
      const cy = p.y + ch.y;
      ctx.save();
      ctx.strokeStyle = '#89b4fa';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI*2);
      ctx.stroke();

      ctx.strokeStyle = '#f9e2af';
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy); ctx.lineTo(cx + 6, cy);
      ctx.moveTo(cx, cy - 6); ctx.lineTo(cx, cy + 6);
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawFloaters(ctx, state) {
    if (!state.floaters) return;
    state.floaters.forEach(f => {
      const p = f.side ? PANEL_RIGHT : PANEL_LEFT;
      ctx.save();
      ctx.font = 'bold 14px sans-serif';
      ctx.fillStyle = f.color || '#f9e2af';
      ctx.textAlign = 'center';
      ctx.fillText(f.text, p.x + f.x, p.y + f.y - (1 - f.life) * 30);
      ctx.restore();
    });
  }

  function drawBanner(ctx, text) {
    ctx.save();
    ctx.fillStyle = 'rgba(24, 22, 34, 0.85)';
    ctx.fillRect(0, H/2 - 35, W, 70);
    ctx.strokeStyle = '#f9e2af';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H/2 - 35); ctx.lineTo(W, H/2 - 35);
    ctx.moveTo(0, H/2 + 35); ctx.lineTo(W, H/2 + 35);
    ctx.stroke();

    ctx.fillStyle = '#f9e2af';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, W/2, H/2);
    ctx.restore();
  }

  function drawTitleOverlay(ctx, state) {
    ctx.fillStyle = 'rgba(20, 18, 29, 0.75)';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.fillStyle = '#1e1b2e';
    ctx.strokeStyle = '#89b4fa';
    ctx.lineWidth = 3;
    ctx.fillRect(W/2 - 240, H/2 - 110, 480, 220);
    ctx.strokeRect(W/2 - 240, H/2 - 110, 480, 220);

    ctx.fillStyle = '#f9e2af';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ECHOFRAME', W/2, H/2 - 60);

    ctx.fillStyle = '#cdd6f4';
    ctx.font = '14px sans-serif';
    ctx.fillText('Spot the differences across the decades.', W/2, H/2 - 20);
    ctx.fillText('Select a postcard or press Enter to begin.', W/2, H/2 + 15);

    ctx.fillStyle = '#89b4fa';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('Keys 1-6: Choose Level   |   R: Restart   |   H: Hint', W/2, H/2 + 65);
    ctx.restore();
  }

  function drawCompleteOverlay(ctx, state) {
    ctx.fillStyle = 'rgba(20, 18, 29, 0.85)';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.fillStyle = '#1e1b2e';
    ctx.strokeStyle = '#f9e2af';
    ctx.lineWidth = 3;
    ctx.fillRect(W/2 - 280, H/2 - 140, 560, 280);
    ctx.strokeRect(W/2 - 280, H/2 - 140, 560, 280);

    ctx.fillStyle = '#f9e2af';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('POSTCARD RESTORED!', W/2, H/2 - 100);

    ctx.fillStyle = '#cdd6f4';
    ctx.font = '15px sans-serif';
    ctx.fillText(`Score: ${state.score}   |   Mistakes: ${state.mistakes}`, W/2, H/2 - 60);

    // Stars
    const st = state.stars ? state.stars[state.levelIndex] : 1;
    ctx.fillStyle = '#f9e2af';
    ctx.font = '24px sans-serif';
    ctx.fillText('★'.repeat(st) + '☆'.repeat(3 - st), W/2, H/2 - 20);

    ctx.fillStyle = '#89b4fa';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText("Press 'N' for Next Postcard or 'R' to Replay", W/2, H/2 + 40);
    ctx.restore();
  }

  function drawFailedOverlay(ctx, state) {
    ctx.fillStyle = 'rgba(40, 15, 20, 0.85)';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.fillStyle = '#1e1b2e';
    ctx.strokeStyle = '#f38ba8';
    ctx.lineWidth = 3;
    ctx.fillRect(W/2 - 220, H/2 - 90, 440, 180);
    ctx.strokeRect(W/2 - 220, H/2 - 90, 440, 180);

    ctx.fillStyle = '#f38ba8';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TIME FADED...', W/2, H/2 - 40);

    ctx.fillStyle = '#cdd6f4';
    ctx.font = '14px sans-serif';
    ctx.fillText('The anomalies could not be resolved in time.', W/2, H/2);

    ctx.fillStyle = '#f9e2af';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText("Press 'R' to try again", W/2, H/2 + 45);
    ctx.restore();
  }

  // --- OBJECT RENDERER SWITCH (~4-8 lines each with outline & shadow) ---
  function drawObject(ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.s) ctx.scale(o.s * (o.flip ? -1 : 1), o.s);
    if (o.flip && !o.s) ctx.scale(-1, 1);

    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;

    const col = o.c || '#ffffff';
    const col2 = o.c2 || '#454158';

    switch (o.k) {
      case 'sun':
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = col2; ctx.lineWidth = 2; ctx.stroke();
        break;
      case 'moon':
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = levelBg(ctx); ctx.beginPath(); ctx.arc(6, -4, 15, 0, Math.PI*2); ctx.fill();
        break;
      case 'cloud':
        ctx.fillStyle = col; ctx.strokeStyle = col2; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(-10, 0, 12, 0, Math.PI*2); ctx.arc(10, -4, 16, 0, Math.PI*2); ctx.arc(18, 6, 10, 0, Math.PI*2); ctx.fill(); ctx.stroke();
        break;
      case 'mountain':
        ctx.fillStyle = col; ctx.strokeStyle = col2; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-35, 30); ctx.lineTo(0, -30); ctx.lineTo(35, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      case 'hill':
        ctx.fillStyle = col; ctx.strokeStyle = col2; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 20, 35, Math.PI, 0, false); ctx.fill(); ctx.stroke();
        break;
      case 'house':
        ctx.fillStyle = col; ctx.fillRect(-20, -10, 40, 30);
        ctx.fillStyle = col2; ctx.beginPath(); ctx.moveTo(-24, -10); ctx.lineTo(0, -32); ctx.lineTo(24, -10); ctx.closePath(); ctx.fill();
        break;
      case 'telescope':
        ctx.fillStyle = col2; ctx.fillRect(-12, 10, 24, 6);
        ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-10, 10); ctx.lineTo(12, -10); ctx.stroke();
        break;
      case 'pine':
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(-18, 15); ctx.lineTo(18, 15); ctx.closePath(); ctx.fill();
        ctx.fillStyle = col2; ctx.fillRect(-3, 15, 6, 12);
        break;
      case 'tree':
        ctx.fillStyle = col2; ctx.fillRect(-4, 10, 8, 15);
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI*2); ctx.fill();
        break;
      case 'star':
        ctx.fillStyle = col; ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          ctx.lineTo(Math.cos((i*4*Math.PI)/5)*10, Math.sin((i*4*Math.PI)/5)*10);
          ctx.lineTo(Math.cos(((i*4+2)*Math.PI)/5)*5, Math.sin(((i*4+2)*Math.PI)/5)*5);
        }
        ctx.closePath(); ctx.fill();
        break;
      case 'kite':
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(12, 0); ctx.lineTo(0, 16); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = col2; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(10, 25, 0, 35); ctx.stroke();
        break;
      case 'bird':
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath();
        ctx.arc(-10, 0, 10, Math.PI, 0, false); ctx.arc(10, 0, 10, Math.PI, 0, false); ctx.stroke();
        break;
      case 'coral':
        ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 20); ctx.quadraticCurveTo(-10, 0, -15, -15);
        ctx.moveTo(0, 20); ctx.quadraticCurveTo(10, -5, 12, -20); ctx.stroke();
        break;
      case 'jellyfish':
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -6, 14, Math.PI, 0, false); ctx.fill();
        ctx.strokeStyle = col; ctx.lineWidth = 1.5;
        [ -8, -3, 3, 8 ].forEach(jx => {
          ctx.beginPath(); ctx.moveTo(jx, -6); ctx.quadraticCurveTo(jx+4, 10, jx, 22); ctx.stroke();
        });
        break;
      case 'turtle':
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = col2; ctx.beginPath(); ctx.arc(16, 0, 6, 0, Math.PI*2); ctx.fill();
        break;
      case 'fish':
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 14, 8, 0, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-22, -8); ctx.lineTo(-22, 8); ctx.closePath(); ctx.fill();
        break;
      case 'wave':
        ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath();
        ctx.arc(0, 0, 15, Math.PI, 0, false); ctx.stroke();
        break;
      case 'boat':
        ctx.fillStyle = col2; ctx.fillRect(-22, 4, 44, 10);
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(16, 4); ctx.lineTo(-16, 4); ctx.closePath(); ctx.fill();
        break;
      case 'train':
        ctx.fillStyle = col; ctx.fillRect(-25, -12, 50, 24);
        ctx.fillStyle = col2; ctx.fillRect(-18, -6, 10, 10); ctx.fillRect(4, -6, 10, 10);
        break;
      case 'signal':
        ctx.fillStyle = col2; ctx.fillRect(-3, -20, 6, 40);
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -14, 6, 0, Math.PI*2); ctx.arc(0, 0, 6, 0, Math.PI*2); ctx.fill();
        break;
      case 'lamp':
        ctx.fillStyle = col2; ctx.fillRect(-2, -15, 4, 30);
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -18, 8, 0, Math.PI*2); ctx.fill();
        break;
      case 'crate':
        ctx.fillStyle = col; ctx.fillRect(-12, -12, 24, 24);
        ctx.strokeStyle = col2; ctx.lineWidth = 2; ctx.strokeRect(-12, -12, 24, 24);
        break;
      case 'barrel':
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = col2; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-11, -8); ctx.lineTo(11, -8); ctx.moveTo(-11, 8); ctx.lineTo(11, 8); ctx.stroke();
        break;
      case 'camel':
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 20, 12, 0, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(-8, -16, 8, 0, Math.PI*2); ctx.arc(8, -14, 7, 0, Math.PI*2); ctx.fill();
        break;
      case 'dune':
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 20, 45, Math.PI, 0, false); ctx.fill();
        break;
      case 'tent':
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(25, 20); ctx.lineTo(-25, 20); ctx.closePath(); ctx.fill();
        break;
      case 'cactus':
        ctx.fillStyle = col; ctx.fillRect(-5, -20, 10, 40);
        ctx.fillRect(-15, -10, 10, 6); ctx.fillRect(5, -5, 10, 6);
        break;
      case 'palm':
        ctx.fillStyle = col2; ctx.fillRect(-3, 0, 6, 30);
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -5, 18, 0, Math.PI*2); ctx.fill();
        break;
      case 'neon':
        ctx.fillStyle = col; ctx.fillRect(-30, -12, 60, 24);
        ctx.strokeStyle = col2; ctx.lineWidth = 2; ctx.strokeRect(-30, -12, 60, 24);
        break;
      case 'umbrella':
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -5, 20, Math.PI, 0, false); ctx.fill();
        ctx.fillStyle = col2; ctx.fillRect(-2, -5, 4, 25);
        break;
      case 'cat':
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 6, 10, 0, Math.PI*2); ctx.arc(0, -6, 7, 0, Math.PI*2); ctx.fill();
        break;
      case 'fence':
        ctx.fillStyle = col; ctx.fillRect(-4, -15, 8, 30);
        ctx.fillRect(-12, -5, 24, 4);
        break;
      case 'flower':
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = col2; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI*2); ctx.fill();
        break;
      case 'rock':
        ctx.fillStyle = col; ctx.strokeStyle = col2; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-15, 15); ctx.lineTo(-5, -15); ctx.lineTo(15, -5); ctx.lineTo(18, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      case 'volcano':
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-35, 25); ctx.lineTo(-10, -25); ctx.lineTo(10, -25); ctx.lineTo(35, 25); ctx.closePath(); ctx.fill();
        break;
      case 'balloon':
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -10, 16, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = col2; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, 25); ctx.stroke();
        break;
      case 'signpost':
        ctx.fillStyle = col2; ctx.fillRect(-3, -10, 6, 35);
        ctx.fillStyle = col; ctx.fillRect(-20, -15, 40, 12);
        break;
      case 'snowman':
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 12, 12, 0, Math.PI*2); ctx.arc(0, -4, 9, 0, Math.PI*2); ctx.arc(0, -16, 6, 0, Math.PI*2); ctx.fill();
        break;
      default:
        ctx.fillStyle = col; ctx.fillRect(-10, -10, 20, 20);
        break;
    }

    ctx.restore();
  }

  function levelBg(ctx) {
    return '#1e1b2e';
  }

  return {
    draw
  };
}