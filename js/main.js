// ============================================================
// BOOTSTRAP — Transit Express v17
// ============================================================

TE.state = null;
TE.running = false;
TE.speedKey = 'normal';

const SPEED_MULTS = {
  '0': 0,
  'normal': 1,
  'x1': 2,
  'x2': 4,
};

function setupLogin() {
  const list = document.getElementById('accounts-list');
  list.innerHTML = '';
  TE.storage.listAccounts().forEach(name => {
    const b = document.createElement('button');
    b.textContent = name;
    b.addEventListener('click', () => {
      document.getElementById('username-input').value = name;
      login(name);
    });
    list.appendChild(b);
  });

  document.getElementById('login-btn').onclick = () => {
    const name = document.getElementById('username-input').value.trim();
    if (!name) return TE.render.showInGameToast('⚠️ Nom requis', 'Entrez un nom de compte.', 'warn');
    login(name);
  };
  document.getElementById('username-input').onkeydown = e => {
    if (e.key === 'Enter') document.getElementById('login-btn').click();
  };
}

function startWithState(username, saved) {
  if (saved) {
    TE.state = saved;
    TE.state.date = new Date(TE.state.date);
  } else {
    TE.state = TE.sim.newGameState(username);
  }
  document.getElementById('login-screen').classList.remove('active');
  document.getElementById('game-screen').classList.add('active');
  TE.render.renderAll();
  startGameLoop();
}

function login(username) {
  const proceedWithLoad = () => {
    const saved = TE.storage.loadState(username);
    if (saved) {
      TE.render.openConfirm(
        'Charger la sauvegarde',
        `Charger la partie de "${username}" ? (Annuler = nouvelle partie)`,
        () => startWithState(username, saved),
        () => startWithState(username, null)
      );
    } else {
      startWithState(username, null);
    }
  };

  if (!TE.storage.accountExists(username)) {
    TE.render.openConfirm(
      'Nouveau compte',
      `Créer le compte "${username}" ?`,
      () => { TE.storage.createAccount(username); proceedWithLoad(); }
    );
    return;
  }
  proceedWithLoad();
}

function startGameLoop() {
  TE.running = true;
  let lastTick = performance.now();
  let domAcc = 0;

  function tick() {
    if (!TE.running) return;
    const now = performance.now();
    const dt = (now - lastTick) / 1000;
    lastTick = now;

    const hoursPerSec = TE.data.TIME.speeds[TE.speedKey] || 0;
    const speedMult = SPEED_MULTS[TE.speedKey] || 1;
    if (hoursPerSec > 0 && TE.state) {
      TE.sim.advanceTime(TE.state, dt * hoursPerSec, dt, speedMult);
      // Boucle visuelle fluide à chaque frame (véhicules sur la carte)
      TE.render.renderVehicles();

      // Mise à jour DOM throttlée (~2 fois par seconde) pour éviter les micro-saccades
      domAcc += dt;
      if (domAcc >= 0.5) {
        domAcc = 0;
        TE.render.renderTopbar();
        TE.render.renderLeftPanel();
        TE.render.renderEventLog();
        TE.render.renderToastBanners();
      }
      if (TE.state.gameOver) {
        TE.speedKey = '0';
        TE.render.openModal('gameover');
      } else if (TE.state.investorOffer && document.getElementById('modal-overlay').classList.contains('hidden')) {
        TE.speedKey = '0';
        TE.render.openModal('investor');
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function setupSpeedControls() {
  document.querySelectorAll('.speed-controls button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.speed-controls button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      TE.speedKey = btn.dataset.speed;
    });
  });
}

function setupModals() {
  const overlay = document.getElementById('modal-overlay');
  document.getElementById('stat-budget-btn').addEventListener('click', () => TE.render.openModal('budget'));
  document.getElementById('stat-pax-btn').addEventListener('click', () => TE.render.openModal('pax'));
  document.getElementById('stat-sat-btn').addEventListener('click', () => TE.render.openModal('sat'));
  document.getElementById('stat-alerts-btn').addEventListener('click', () => TE.render.openModal('alerts'));
  document.getElementById('btn-open-tarifs').addEventListener('click', () => TE.render.openModal('tarifs'));
  document.getElementById('btn-open-rh').addEventListener('click', () => TE.render.openModal('rh'));
  document.getElementById('btn-open-securite').addEventListener('click', () => TE.render.openModal('securite'));
  document.getElementById('btn-open-dashboard')?.addEventListener('click', () => TE.render.openModal('dashboard'));
  document.getElementById('btn-open-finances')?.addEventListener('click', () => TE.render.openModal('finances'));
  document.getElementById('btn-open-contracts')?.addEventListener('click', () => TE.render.openModal('contracts'));
  document.getElementById('btn-open-fleet')?.addEventListener('click', () => TE.render.openModal('fleet'));
  document.getElementById('stat-phase-btn')?.addEventListener('click', () => TE.render.openModal('milestones'));
  const btnMs = document.getElementById('btn-open-milestones');
  if (btnMs) btnMs.addEventListener('click', () => TE.render.openModal('milestones'));
  ['zones', 'hubs', 'flow', 'demand'].forEach(k => {
    const b = document.getElementById('ov-' + k);
    if (!b) return;
    b.addEventListener('click', () => {
      if (!TE.state) return;
      TE.state.mapOverlays = TE.state.mapOverlays || { zones: false, hubs: false, flow: false };
      TE.state.mapOverlays[k] = !TE.state.mapOverlays[k];
      b.classList.toggle('active', TE.state.mapOverlays[k]);
      TE.render.renderAll();
    });
  });

  document.getElementById('modal-close').addEventListener('click', () => overlay.classList.add('hidden'));
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.classList.add('hidden');
  });
}

function setupCreationMode() {
  const btnToggle = document.getElementById('btn-new-line');
  const panel = document.getElementById('creation-panel');
  const navBox = document.getElementById('management-nav');
  const btnCatLines = document.getElementById('btn-cat-lines');
  const btnCatBuildings = document.getElementById('btn-cat-buildings');
  const linesBox = document.getElementById('lines-creation-box');
  const buildingsBox = document.getElementById('buildings-creation-box');
  const modeSel = document.getElementById('mode-selector');
  const draftCfg = document.getElementById('draft-config');
  const modeList = document.getElementById('mode-list');
  const btnPlaceDepot = document.getElementById('btn-place-depot');

  function refreshBuildingLinePicker() {
    const picker = document.getElementById('building-target-picker');
    const bd = TE.gameplay.getBuildingDraft();
    if (!picker) return;
    if (bd.type === 'depot') {
      const modeOpts = Object.values(TE.data.MODES).map(m =>
        `<option value="${m.id}" ${bd.mode === m.id ? 'selected' : ''}>${m.icon} Dépôt ${m.name} (${TE.sim.formatMoney(m.depotCost)})</option>`
      ).join('');
      picker.innerHTML = `<label class="field-label">Mode du dépôt</label><select class="model-select" id="bldg-depot-mode">${modeOpts}</select>`;
      document.getElementById('bldg-depot-mode').addEventListener('change', e => TE.gameplay.setBuildingDraftMode(e.target.value));
    } else if (bd.type === 'staff_local') {
      if (!TE.state || TE.state.lines.length === 0) {
        picker.innerHTML = '<p class="muted">Créez d\'abord une ligne pour lui associer un local.</p>';
      } else {
        const lineOpts = TE.state.lines.map(l =>
          `<option value="${l.id}" ${bd.lineId === l.id ? 'selected' : ''}>${l.name}</option>`
        ).join('');
        if (!bd.lineId) TE.gameplay.setBuildingDraftLine(TE.state.lines[0].id);
        picker.innerHTML = `<label class="field-label">Ligne associée (1 local par ligne)</label><select class="model-select" id="bldg-line-sel">${lineOpts}</select>`;
        document.getElementById('bldg-line-sel').addEventListener('change', e => TE.gameplay.setBuildingDraftLine(e.target.value));
      }
    } else {
      picker.innerHTML = '';
    }
  }

  function setCategory(cat) {
    if (cat === 'lines') {
      btnCatLines.classList.add('active-step');
      btnCatBuildings.classList.remove('active-step');
      linesBox.classList.remove('hidden');
      buildingsBox.classList.add('hidden');
    } else {
      TE.gameplay.cancelDraft();
      btnCatBuildings.classList.add('active-step');
      btnCatLines.classList.remove('active-step');
      buildingsBox.classList.remove('hidden');
      linesBox.classList.add('hidden');
      refreshBuildingLinePicker();
      TE.render.renderAll();
    }
  }

  function closeCreation() {
    TE.gameplay.cancelDraft();
    panel.classList.add('hidden');
    navBox.classList.remove('hidden');
    draftCfg.classList.add('hidden');
    modeSel.classList.remove('hidden');
    btnToggle.textContent = '➕ Mode Création';
    btnToggle.classList.remove('creating');
    btnPlaceDepot.classList.remove('active-step');
    TE.render.renderAll();
  }

  window.TE.enterExtendMode = (line) => {
    TE.gameplay.startExtendDraft(line);
    panel.classList.remove('hidden');
    navBox.classList.add('hidden');
    setCategory('lines');
    modeSel.classList.add('hidden');
    draftCfg.classList.remove('hidden');
    document.getElementById('creation-title').textContent = `Étendre ${line.name}`;
    document.getElementById('draft-name').value = line.name;
    document.getElementById('draft-color').value = line.color;
    btnToggle.textContent = '✖ Quitter mode création';
    btnToggle.classList.add('creating');
    TE.render.showHint('Cliquez sur les nouvelles gares pour prolonger la ligne.', 3500);
    TE.render.renderAll();
  };

  btnCatLines.addEventListener('click', () => setCategory('lines'));
  btnCatBuildings.addEventListener('click', () => setCategory('buildings'));

  document.querySelectorAll('#building-type-list .mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#building-type-list .mode-btn').forEach(b => b.classList.remove('selected-btype'));
      btn.classList.add('selected-btype');
      TE.gameplay.setBuildingDraftType(btn.dataset.btype);
      refreshBuildingLinePicker();
      TE.render.showHint('Cliquez sur une gare de la carte pour placer le bâtiment.', 3000);
    });
  });

  document.getElementById('btn-confirm-building').addEventListener('click', () => {
    const r = TE.gameplay.buildStructure(TE.state);
    if (!r.ok) return TE.render.showInGameToast('⚠️ Action impossible', r.error, 'danger');
    TE.render.showHint('🏢 Bâtiment construit !', 2200);
    TE.render.renderAll();
  });

  btnToggle.addEventListener('click', () => {
    if (!panel.classList.contains('hidden')) return closeCreation();
    document.getElementById('creation-title').textContent = 'Mode Création';
    panel.classList.remove('hidden');
    navBox.classList.add('hidden');
    setCategory('lines');
    modeSel.classList.remove('hidden');
    draftCfg.classList.add('hidden');
    btnToggle.textContent = '✖ Quitter mode création';
    btnToggle.classList.add('creating');

    modeList.innerHTML = '';
    for (const key in TE.data.MODES) {
      const m = TE.data.MODES[key];
      const btn = document.createElement('button');
      btn.className = 'mode-btn';
      btn.innerHTML = `<span class="dot" style="background:${m.color}"></span><span>${m.icon} ${m.name}</span><span class="cost">${TE.sim.formatMoney(m.costPerKm)}/km</span>`;
      btn.addEventListener('click', () => {
        TE.gameplay.startDraft(key);
        const d = TE.gameplay.getDraft();
        document.getElementById('draft-name').value = d.name;
        document.getElementById('draft-color').value = d.color;
        modeSel.classList.add('hidden');
        draftCfg.classList.remove('hidden');
        TE.render.renderAll();
      });
      modeList.appendChild(btn);
    }
  });

  document.getElementById('draft-name').addEventListener('input', e => TE.gameplay.setDraftName(e.target.value));
  document.getElementById('draft-color').addEventListener('input', e => { TE.gameplay.setDraftColor(e.target.value); TE.render.renderDraft(); });
  document.getElementById('btn-undo-station').addEventListener('click', () => { TE.gameplay.undoLastStation(); TE.render.renderAll(); });
  document.getElementById('btn-reverse-draft').addEventListener('click', () => { TE.gameplay.reverseDraftStations(); TE.render.renderAll(); });

  btnPlaceDepot.addEventListener('click', () => {
    TE.gameplay.setPlacingDepot(true);
    btnPlaceDepot.classList.add('active-step');
    TE.render.showHint('Cliquez sur la GARE qui accueillera le dépôt (1 à 2 lignes max).', 3500);
    TE.render.renderDraft();
  });

  document.getElementById('btn-confirm-line').addEventListener('click', () => {
    const r = TE.gameplay.finalizeDraft(TE.state);
    if (!r.ok) return TE.render.showInGameToast('⚠️ Action impossible', r.error, 'danger');
    TE.render.showHint(`🏗️ Chantier lancé pour ${r.line.name} !`, 2500);
    closeCreation();
  });

  document.getElementById('btn-cancel-line').addEventListener('click', closeCreation);
}

function setupSave() {
  document.getElementById('btn-save').addEventListener('click', () => {
    TE.storage.saveState(TE.state.username, TE.state);
    TE.render.showHint('💾 Sauvegardé !', 1500);
  });
  setInterval(() => { if (TE.state && TE.running) TE.storage.saveState(TE.state.username, TE.state); }, 30000);
}

function setupMenu() {
  document.getElementById('btn-menu').addEventListener('click', () => {
    TE.render.openConfirm(
      'Menu principal',
      'Retourner au menu principal ? Votre partie sera sauvegardée.',
      () => {
        TE.storage.saveState(TE.state.username, TE.state);
        TE.running = false;
        TE.state = null;
        document.getElementById('game-screen').classList.remove('active');
        document.getElementById('login-screen').classList.add('active');
        setupLogin();
      }
    );
  });
}

function setupMapClick() {
  document.getElementById('map').addEventListener('click', () => {
    if (!TE.gameplay.getDraft()) TE.render.clearSelection();
  });
}

window.addEventListener('DOMContentLoaded', () => {
  setupLogin();
  setupSpeedControls();
  setupModals();
  setupCreationMode();
  setupSave();
  setupMenu();
  setupMapClick();
});

// v14 : Zoom & Pan fluide + Carte Hybride SVG + Canvas temps réel
(function setupV14HybridMap() {
  let scale = 1, tx = 0, ty = 0;
  let dragging = false, startX = 0, startY = 0;

  function syncZoomClasses() {
    const mc = document.getElementById('map-container');
    if (!mc) return;
    mc.classList.toggle('zoom-med', scale >= 1.25 && scale < 1.65);
    mc.classList.toggle('zoom-high', scale >= 1.65);
  }

  function applyTransform() {
    const vp = document.getElementById('map-viewport');
    if (vp) vp.setAttribute('transform', `translate(${tx} ${ty}) scale(${scale})`);
    syncZoomClasses();
    drawHybridCanvas();
  }

  function getSvgProjection(canvas) {
    const rect = canvas.getBoundingClientRect();
    const cw = rect.width || canvas.clientWidth || 800;
    const ch = rect.height || canvas.clientHeight || 600;
    const vbW = 1000, vbH = 900;
    const fitScale = Math.min(cw / vbW, ch / vbH);
    const offsetX = (cw - vbW * fitScale) * 0.5;
    const offsetY = (ch - vbH * fitScale) * 0.5;
    return { cw, ch, fitScale, offsetX, offsetY };
  }

  function drawHybridCanvas() {
    const canvas = document.getElementById('map-hybrid-canvas');
    const s = TE.state;
    if (!canvas || !s) return;
    const dpr = window.devicePixelRatio || 1;
    const { cw, ch, fitScale, offsetX, offsetY } = getSvgProjection(canvas);
    const targetW = Math.max(1, Math.round(cw * dpr));
    const targetH = Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    ctx.translate(offsetX, offsetY);
    ctx.scale(fitScale, fitScale);
    ctx.translate(tx, ty);
    ctx.scale(scale, scale);

    // Dessin ultra-fluide des rames/bus et de leur halo directionnel sur le Canvas
    const pulse = (performance.now() % 1400) / 1400;
    for (const v of s.vehicles || []) {
      const line = s.lines.find(l => l.id === v.lineId);
      if (!line || !line.built || line.stations.length < 2) continue;
      const idx = Math.min(line.stations.length - 2, Math.max(0, v.segIdx || 0));
      const a = s.stations[line.stations[idx]];
      const b = s.stations[line.stations[idx + 1]];
      if (!a || !b) continue;
      const t = Math.max(0, Math.min(1, v.progress || 0));
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;

      // Halo pulsé léger autour du véhicule
      ctx.beginPath();
      ctx.arc(x, y, 6.5 + pulse * 5, 0, Math.PI * 2);
      ctx.fillStyle = line.color || '#facc15';
      ctx.globalAlpha = Math.max(0, 0.28 * (1 - pulse));
      ctx.fill();

      // Corps du véhicule
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(x, y, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd93d';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = line.color || '#0f172a';
      ctx.stroke();
    }

    ctx.restore();
  }

  window.TE.drawHybridCanvas = drawHybridCanvas;

  window.addEventListener('DOMContentLoaded', () => {
    const mapEl = document.getElementById('map');
    const zin = document.getElementById('zoom-in');
    const zout = document.getElementById('zoom-out');
    const zreset = document.getElementById('zoom-reset');

    if (zin) zin.addEventListener('click', () => { scale = Math.min(2.8, +(scale + 0.25).toFixed(2)); applyTransform(); });
    if (zout) zout.addEventListener('click', () => { scale = Math.max(0.7, +(scale - 0.25).toFixed(2)); applyTransform(); });
    if (zreset) zreset.addEventListener('click', () => { scale = 1; tx = 0; ty = 0; applyTransform(); });

    if (mapEl) {
      mapEl.addEventListener('wheel', (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.16 : -0.16;
        scale = Math.max(0.7, Math.min(2.8, +(scale + delta).toFixed(2)));
        applyTransform();
      }, { passive: false });

      mapEl.addEventListener('mousedown', (e) => {
        if (e.target.closest('.station') || e.target.closest('.line-path')) return;
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
      });
      window.addEventListener('mousemove', (e) => {
        if (!dragging) return;
        tx += (e.clientX - startX) / scale;
        ty += (e.clientY - startY) / scale;
        startX = e.clientX;
        startY = e.clientY;
        applyTransform();
      });
      window.addEventListener('mouseup', () => { dragging = false; });
    }
    window.addEventListener('resize', () => drawHybridCanvas());
    syncZoomClasses();

    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || !TE.state) return;
      if (e.code === 'Space') {
        e.preventDefault();
        TE.speedKey = TE.speedKey === '0' ? 'normal' : '0';
        document.querySelectorAll('.speed-controls button').forEach(b => b.classList.toggle('active', b.dataset.speed === TE.speedKey));
      } else if (e.code === 'Escape') {
        document.getElementById('modal-overlay')?.classList.add('hidden');
        document.getElementById('confirm-overlay')?.classList.add('hidden');
      }
    });
  });
})();
