// ============================================================
// RENDU — Transit Express v17
// ============================================================

TE.render = (() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  let selected = null;
  const shownToastIds = new Set();

  function $(sel) { return document.querySelector(sel); }
  function el(tag, attrs, children) {
    const e = document.createElementNS(SVG_NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (children) children.forEach(c => e.appendChild(c));
    return e;
  }

  function renderAll() {
    renderTopbar();
    const zLayer = $('#zones-overlay-layer');
    if (zLayer) zLayer.classList.toggle('hidden', !TE.state?.mapOverlays?.zones);
    renderStations();
    renderDepots();
    renderLines();
    renderVehicles();
    renderDraft();
    renderLeftPanel(true);
    renderRightPanel();
    renderEventLog();
    renderToastBanners();
  }

  const activeToastsByKey = new Map();

  function showInGameToast(name, description, severity = 'info', duration = 4200) {
    const stack = $('#banner-stack');
    if (!stack) return;
    const key = `${name}|${description}`;
    if (activeToastsByKey.has(key)) {
      const entry = activeToastsByKey.get(key);
      entry.count += 1;
      const badge = entry.el.querySelector('.toast-count');
      if (badge) badge.textContent = `x${entry.count}`;
      clearTimeout(entry.timer);
      entry.timer = setTimeout(() => {
        entry.el.style.opacity = '0';
        entry.el.style.transition = 'opacity 0.25s';
        setTimeout(() => { entry.el.remove(); activeToastsByKey.delete(key); }, 260);
      }, duration);
      return;
    }
    const div = document.createElement('div');
    div.className = `toast-banner ${severity}`;
    div.innerHTML = `<div class="toast-title">${name} <span class="toast-count" style="float:right;background:#3a3a4e;color:#ffd93d;padding:1px 6px;border-radius:10px;font-size:0.8em">x1</span></div><div>${description}</div>`;
    stack.appendChild(div);
    const entry = { el: div, count: 1, timer: null };
    entry.timer = setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.25s';
      setTimeout(() => { div.remove(); activeToastsByKey.delete(key); }, 260);
    }, duration);
    activeToastsByKey.set(key, entry);
  }

  function openConfirm(title, message, onConfirm, onCancel) {
    const overlay = document.getElementById('confirm-overlay');
    if (!overlay) { if (onConfirm) onConfirm(); return; }
    document.getElementById('confirm-title').textContent = title || 'Confirmation';
    document.getElementById('confirm-message').textContent = message || '';
    const okBtn = document.getElementById('confirm-ok-btn');
    const cancelBtn = document.getElementById('confirm-cancel-btn');
    const close = () => overlay.classList.add('hidden');
    okBtn.onclick = () => { close(); if (onConfirm) onConfirm(); };
    cancelBtn.onclick = () => { close(); if (onCancel) onCancel(); };

    overlay.classList.remove('hidden');
  }

  function renderToastBanners() {
    if (!TE.state) return;
    const queue = TE.state.pendingToasts || [];
    while (queue.length > 0) {
      const t = queue.shift();
      if (shownToastIds.has(t.id)) continue;
      shownToastIds.add(t.id);
      showInGameToast(t.name, t.description, t.severity || 'info', 4200);
    }
  }

  function renderTopbar() {
    const s = TE.state;
    const delta = s.dailyDelta || 0;
    const deltaTxt = (delta >= 0 ? '+' : '') + TE.sim.formatMoney(delta);
    $('#stat-budget').textContent = `${TE.sim.formatMoney(s.budget)} (${deltaTxt}/j)`;
    $('#stat-budget').style.color = s.budget <= TE.data.INVESTOR_TRIGGER ? '#ef4444' : (s.budget < 0 ? '#f59e0b' : '#4ade80');
    $('#stat-date').textContent = TE.sim.formatDate(s.date);
    $('#stat-time').textContent = TE.sim.formatTime(s.date);
    $('#stat-pax').textContent = Math.round(s.stats.dailyPassengers).toLocaleString('fr-FR');
    $('#stat-sat').textContent = Math.round(s.satisfaction) + '%';
    const phEl = $('#stat-phase'); if (phEl) phEl.textContent = String(s.companyPhase || 1);
    const nBadge = $('#network-summary-badge');
    if (nBadge) nBadge.textContent = `${s.lines.length} ligne${s.lines.length > 1 ? 's' : ''} · ${s.vehicles.length} véh.`;
    const fhBadge = $('#fleet-health-badge');
    if (fhBadge && s.vehicles.length > 0) {
      const avg = Math.round((s.vehicles.reduce((a, v) => a + (v.condition ?? 1), 0) / s.vehicles.length) * 100);
      fhBadge.textContent = `Flotte ${avg}%`;
    }
    const unread = (s.alerts || []).filter(a => a.unread).length;
    $('#stat-alerts').textContent = String(unread);
    $('#stat-alerts').style.color = unread > 0 ? '#f97316' : '#ffd93d';
    $('#fraud-badge').textContent = `Fraude : ${Math.round((s.fraudRate || 0.14) * 100)}%`;
  }

  function renderStations() {
    const layer = $('#stations-layer');
    layer.innerHTML = '';
    const s = TE.state;
    for (const id in s.stations) {
      const st = s.stations[id];
      const hasDepot = s.depots.some(d => d.stationId === id);
      const hasBldg = (s.buildings || []).some(b => b.stationId === id);
      const lvl = st.level || 1;
      const servingLines = s.lines.filter(l => l.stations.includes(id));
      const isServed = servingLines.length > 0;
      const hubsOn = s.mapOverlays?.hubs;
      const tier = st.tier || (st.hub ? 'major' : (st.pop >= 25000 ? 'medium' : 'minor'));
      const g = el('g', {
        class: 'station tier-' + tier + (st.hub ? ' hub' : '') + (hubsOn && !isServed ? ' unserved-highlight' : '') + (!st.built ? ' potential' : '') +
               (selected?.type === 'station' && selected.id === id ? ' selected' : '') +
               (TE.gameplay.getDraft()?.stations.includes(id) ? ' draft' : ''),
      });
      const tierBaseR = tier === 'minor' ? 4.8 : (tier === 'medium' ? 6.8 : 9.2);
      const rBase = (st.hub ? Math.max(9.5, tierBaseR + 1.5) : tierBaseR) + (lvl - 1) * 1.2;
      if (st.hub && !st.tempClosed) {
        g.appendChild(el('circle', { cx: st.x, cy: st.y, r: rBase + 4.5, class: 'hub-ring' }));
      }
      if (st.tempClosed) {
        g.appendChild(el('circle', { cx: st.x, cy: st.y, r: 13, fill: '#ef4444', stroke: '#fff', 'stroke-width': 3 }));
      } else if (st.built) {
        g.appendChild(el('circle', { cx: st.x, cy: st.y, r: rBase }));
      } else {
        g.appendChild(el('circle', { cx: st.x, cy: st.y, r: 6.5, fill: '#f1f5f9', stroke: '#64748b', 'stroke-width': 2, 'stroke-dasharray': '3,2' }));
      }
      if (servingLines.length >= 2) {
        const badgeR = 7;
        const bx = st.x + rBase + 2;
        const by = st.y - rBase - 2;
        g.appendChild(el('circle', { cx: bx, cy: by, r: badgeR, fill: '#0f172a', stroke: '#facc15', 'stroke-width': 1.5 }));
        g.appendChild(el('text', { x: bx, y: by, class: 'conn-pill' }, [document.createTextNode(String(servingLines.length))]));
      }
      const badgeLvl = lvl > 1 ? ` N${lvl}` : '';
      const iconTag = (hasDepot ? ' 🏭' : '') + (hasBldg ? ' 🏢' : '');
      g.appendChild(el('text', { x: st.x, y: st.y + (st.hub ? 27 : 22), class: 'station-name' }, [document.createTextNode(st.name + badgeLvl + iconTag)]));
      g.addEventListener('mouseenter', () => {
        const tt = $('#map-tooltip');
        if (!tt) return;
        const zLbl = { paris: 'Zone 1 (Paris)', petite: 'Zones 2–3 (Petite Couronne)', grande: 'Zones 4–5 (Grande Couronne)' }[st.zone || 'paris'];
        const lNames = servingLines.map(l => l.name).join(', ') || 'Aucune ligne';
        tt.innerHTML = `<div class="tt-title">${st.hub ? '🔴 ' : '🚉 '}${st.name} (Niv. ${lvl})</div><div class="tt-sub">${zLbl} · Pop. ${st.pop.toLocaleString('fr-FR')}<br>Lignes : <strong>${lNames}</strong></div>`;
        tt.classList.remove('hidden');
      });
      g.addEventListener('mouseleave', () => {
        const tt = $('#map-tooltip');
        if (tt) tt.classList.add('hidden');
      });
      g.addEventListener('click', e => { e.stopPropagation(); onStationClick(id); });
      layer.appendChild(g);
    }
  }

  function renderDepots() {
    const layer = $('#depots-layer');
    layer.innerHTML = '';
    for (const dep of TE.state.depots || []) {
      const st = TE.state.stations[dep.stationId];
      if (!st) continue;
      const g = el('g', { class: 'depot-marker' });
      g.appendChild(el('rect', { x: st.x - 16, y: st.y - 24, width: 16, height: 14, fill: '#444' }));
      g.appendChild(el('text', { x: st.x - 8, y: st.y - 17 }, [document.createTextNode('D')]));
      layer.appendChild(g);
    }
  }

  function renderLines() {
    const layer = $('#lines-layer');
    layer.innerHTML = '';
    const s = TE.state;
    for (const line of s.lines) {
      const pts = line.stations.map(sid => s.stations[sid]).filter(Boolean);
      if (pts.length < 2) continue;
      const d = 'M ' + pts.map(p => `${p.x} ${p.y}`).join(' L ');
      const flowOn = TE.state.mapOverlays?.flow;
      const flowW = flowOn ? Math.min(14, Math.max(4, 4 + Math.round((line.lastDailyPax || 0) / 8000))) : null;
      const attrs = {
        class: 'line-path' + (selected?.type === 'line' && selected.id === line.id ? ' selected' : ''),
        d, stroke: line.color,
      };
      if (flowW) attrs['stroke-width'] = flowW;
      if (!line.built) { attrs['stroke-dasharray'] = '8,6'; attrs.opacity = '0.55'; }
      const baseW = flowW || (selected?.type === 'line' && selected.id === line.id ? 8.5 : 5.5);
      attrs['stroke-width'] = baseW;
      const casing = el('path', {
        class: 'line-casing',
        d,
        'stroke-width': baseW + 3.2,
        opacity: line.built ? '0.82' : '0.4',
      });
      layer.appendChild(casing);
      const path = el('path', attrs);
      path.addEventListener('click', e => { e.stopPropagation(); onLineClick(line.id); });
      layer.appendChild(path);
    }
  }

  function renderVehicles() {
    const layer = $('#vehicles-layer');
    if (layer) layer.innerHTML = '';
    if (window.TE.drawHybridCanvas) {
      window.TE.drawHybridCanvas();
    }
  }

  function renderDraft() {
    const layer = $('#draft-layer');
    layer.innerHTML = '';
    const d = TE.gameplay.getDraft();
    $('#map').classList.toggle('placing-depot', TE.gameplay.isPlacingDepot());
    if (!d) return;
    const s = TE.state;
    const pts = d.stations.map(sid => s.stations[sid]).filter(Boolean);
    if (pts.length >= 2) {
      layer.appendChild(el('path', {
        d: 'M ' + pts.map(p => `${p.x} ${p.y}`).join(' L '),
        fill: 'none', stroke: d.color, 'stroke-width': 5, 'stroke-dasharray': '10,5', opacity: 0.9,
      }));
    }
    pts.forEach(p => {
      layer.appendChild(el('circle', { cx: p.x, cy: p.y, r: 13, fill: 'none', stroke: d.color, 'stroke-width': 3 }));
    });
    if (d.depotStationId && s.stations[d.depotStationId]) {
      const st = s.stations[d.depotStationId];
      layer.appendChild(el('circle', { cx: st.x, cy: st.y, r: 18, fill: 'none', stroke: '#ffd93d', 'stroke-width': 3, 'stroke-dasharray': '4,3' }));
    }

    const c = TE.gameplay.computeDraftCosts(s);
    if ($('#cost-stations')) {
      $('#cost-stations').textContent = TE.sim.formatMoney(c.stations);
      $('#cost-km').textContent = TE.sim.formatMoney(c.km);
      $('#cost-seine').textContent = TE.sim.formatMoney(c.seine);
      $('#cost-depot').textContent = TE.sim.formatMoney(c.depot);
      $('#cost-workers').textContent = TE.sim.formatMoney(c.workers);
      $('#cost-total').textContent = TE.sim.formatMoney(c.total);
    }
  }

  let lastLinesSignature = '';

  function renderLeftPanel(force = false) {
    const s = TE.state;
    const linesList = $('#lines-list');
    const selId = selected?.type === 'line' ? selected.id : '';
    const sig = s.lines.map(l => {
      const evCount = TE.sim.getActiveEventsForLine(s, l).length;
      const vCount = s.vehicles.filter(v => v.lineId === l.id).length;
      return `${l.id}:${l.name}:${l.color}:${l.built}:${l.stations.length}:${l.lengthKm.toFixed(1)}:${vCount}:${evCount}:${selId === l.id}`;
    }).join('|');

    if (force || sig !== lastLinesSignature) {
      lastLinesSignature = sig;
      linesList.innerHTML = '';
      if (s.lines.length === 0) {
        linesList.innerHTML = '<p class="muted" style="margin-top:8px">Aucune ligne.</p>';
      } else {
        for (const line of s.lines) {
          const mode = TE.data.MODES[line.mode];
          const activeEvs = TE.sim.getActiveEventsForLine(s, line);
          const evTag = activeEvs.length > 0 ? ' ⚡' : '';
          const isSel = selected?.type === 'line' && selected.id === line.id;
          const div = document.createElement('div');
          div.className = 'line-item' + (isSel ? ' active-line' : '');
          div.style.borderLeftColor = line.color;
          div.setAttribute('role', 'button');
          div.setAttribute('tabindex', '0');
          div.title = 'Cliquez pour afficher les infos de ' + line.name;
          div.innerHTML = `
            <div class="line-name">${mode.icon} ${line.name}${evTag} ${line.built ? '' : '🏗️'}</div>
            <div class="line-info">${line.stations.length} gares · ${line.lengthKm.toFixed(1)} km · ${s.vehicles.filter(v => v.lineId === line.id).length} véh.</div>
          `;
          div.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            onLineClick(line.id);
          });
          div.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onLineClick(line.id);
            }
          });
          linesList.appendChild(div);
        }
      }
    }

    const conList = $('#construction-list');
    if (s.constructions.length === 0) {
      conList.innerHTML = '<p class="muted">Aucun chantier actif.</p>';
    } else {
      conList.innerHTML = s.constructions.map(c => {
        const pct = Math.min(100, Math.round((1 - c.remainingSec / c.totalSec) * 100));
        return `<div class="build-item">
          <div style="display:flex;justify-content:space-between"><span>${c.name}</span><span>${Math.ceil(c.remainingSec)}s</span></div>
          <div class="build-bar"><div style="width:${pct}%"></div></div>
          <span class="step-pill">${TE.sim.getConstructionStepName(c)}</span>
        </div>`;
      }).join('');
    }
  }

  function renderRightPanel() {
    const panel = $('#right-content');
    const title = $('#right-title');
    if (!selected) {
      title.textContent = 'Sélection';
      panel.innerHTML = '<p class="empty">Cliquez sur une station ou une ligne.</p>';
      return;
    }

    if (selected.type === 'station') {
      const st = TE.state.stations[selected.id];
      const stationDepots = TE.state.depots.filter(d => d.stationId === st.id);
      const stationBldgs = (TE.state.buildings || []).filter(b => b.stationId === st.id);
      const lvl = st.level || 1;
      const upgCost = TE.data.STATION_UPGRADE_COST * lvl;
      const zoneLabel = { paris: 'Zone 1 (Paris)', petite: 'Zones 2-3 (Petite Couronne)', grande: 'Zones 4-5 (Grande Couronne)' }[st.zone || 'paris'];

      let depotHtml = '';
      stationDepots.forEach(depot => {
        const cap = TE.sim.getDepotCapacity(depot);
        const used = TE.sim.countDepotVehicles(TE.state, depot);
        const dCost = TE.data.DEPOT_UPGRADE_COST * ((depot.upgrades || 0) + 1);
        const lineNames = (depot.lineIds || []).map(lid => TE.state.lines.find(l => l.id === lid)?.name).filter(Boolean);
        depotHtml += `
          <h4>Dépôt ${TE.data.MODES[depot.mode].name} (${(depot.lineIds || []).length}/2 lignes)</h4>
          <div class="info-row"><span>Lignes liées</span><span class="val">${lineNames.length ? lineNames.join(', ') : 'Aucune'}</span></div>
          <div class="info-row"><span>Places occupées</span><span class="val">${used} / ${cap}</span></div>
          <button class="action-btn secondary" data-upg-depot="${depot.id}">Agrandir dépôt (+${TE.data.DEPOT_UPGRADE_SLOTS} pl. · ${TE.sim.formatMoney(dCost)})</button>
        `;
      });

      const bldgHtml = stationBldgs.length > 0
        ? `<h4>Bâtiments sur la gare</h4>` + stationBldgs.map(b => {
            const lName = b.assignedLineId ? (TE.state.lines.find(l => l.id === b.assignedLineId)?.name || 'Ligne') : '';
            return `<div class="info-row"><span>${b.name}</span><span class="val">${lName || 'Actif'}</span></div>`;
          }).join('')
        : '';

      title.textContent = '🚉 ' + st.name;
      panel.innerHTML = `
        <div class="info-row"><span>Zone tarifaire</span><span class="val">${zoneLabel}</span></div>
        <div class="info-row"><span>Population</span><span class="val">${st.pop.toLocaleString('fr-FR')}</span></div>
        <div class="info-row"><span>Niveau de gare</span><span class="val">Niveau ${lvl} / ${TE.data.STATION_MAX_LEVEL} (+${(lvl - 1) * 25}% affluence)</span></div>
        <div class="info-row"><span>Statut</span><span class="val">${st.tempClosed ? '🚫 Fermée' : (st.built ? '✅ Construite' : '🏗️ Non construite')}</span></div>
        ${lvl < TE.data.STATION_MAX_LEVEL ? `<button class="action-btn" id="btn-upgrade-station">Améliorer gare (${TE.sim.formatMoney(upgCost)})</button>` : ''}
        ${depotHtml}
        ${bldgHtml}
      `;

      if ($('#btn-upgrade-station')) {
        $('#btn-upgrade-station').addEventListener('click', () => {
          const r = TE.gameplay.upgradeStation(TE.state, st.id);
          if (!r.ok) showInGameToast('⚠️ Action impossible', r.error, 'danger');
          renderAll();
        });
      }
      panel.querySelectorAll('[data-upg-depot]').forEach(btn => {
        btn.addEventListener('click', () => {
          const r = TE.gameplay.upgradeDepot(TE.state, btn.dataset.upgDepot);
          if (!r.ok) showInGameToast('⚠️ Action impossible', r.error, 'danger');
          renderAll();
        });
      });
      return;
    }

    if (selected.type === 'line') {
      const line = TE.state.lines.find(l => l.id === selected.id);
      if (!line) { selected = null; return renderRightPanel(); }
      const mode = TE.data.MODES[line.mode];
      const lineVehs = TE.state.vehicles.filter(v => v.lineId === line.id);
      const livePax = line.lastDailyPax || Math.round(line._hourPaxAcc || 0);
      const liveRev = line.lastDailyRev || Math.round(line._hourRevAcc || 0);
      const activeEvs = TE.sim.getActiveEventsForLine(TE.state, line);
      const hasLocal = TE.sim.hasStaffLocalForLine(TE.state, line.id);

      const lineDepot = TE.sim.getDepotForLine(TE.state, line);

      let depotBlock = '';
      if (lineDepot) {
        const cap = TE.sim.getDepotCapacity(lineDepot);
        const used = TE.sim.countDepotVehicles(TE.state, lineDepot);
        const dCost = TE.data.DEPOT_UPGRADE_COST * ((lineDepot.upgrades || 0) + 1);
        const lCount = (lineDepot.lineIds || []).length;
        depotBlock = `
          <h4>Dépôt partagé (${lCount}/2 lignes)</h4>
          <div class="info-row"><span>Capacité véhicules</span><span class="val">${used} / ${cap}</span></div>
          <button class="action-btn secondary" id="btn-line-upg-depot">Agrandir dépôt (+${TE.data.DEPOT_UPGRADE_SLOTS} · ${TE.sim.formatMoney(dCost)})</button>
        `;
      }

      let modelsOptions = (mode.models || []).map(m =>
        `<option value="${m.id}">${m.name} (cap. ${m.capacity} · ${m.lifeDays}j · ${TE.sim.formatMoney(m.cost)})</option>`
      ).join('');

      const otherSameModeLines = TE.state.lines.filter(l => l.id !== line.id && l.mode === line.mode);

      let vehDetailsHtml = lineVehs.length === 0
        ? '<p class="muted">Aucun véhicule sur cette ligne.</p>'
        : lineVehs.map(v => {
            const condPct = Math.round((v.condition ?? 1) * 100);
            const revCost = Math.round(mode.vehicleCost * 0.08);
            const transferSelect = otherSameModeLines.length > 0
              ? `<select class="model-select" data-transfer-sel="${v.id}">${otherSameModeLines.map(ol => `<option value="${ol.id}">Vers ${ol.name}</option>`).join('')}</select><button class="mini-btn" data-transfer-btn="${v.id}">Transférer</button>`
              : '';
            return `<div class="veh-card">
              <div class="veh-card-top"><span>${v.modelName || mode.name}</span><span>${Math.max(0, Math.round(v.lifeDaysLeft ?? mode.lifeDays))}j</span></div>
              <div>Cap. ${v.capacity || mode.capacity} · État ${condPct}% · 👨‍✈️ ${v.driverSalary || TE.data.DRIVER_SALARY_PER_DAY[v.mode] || 150} €/j</div>
              <div class="veh-card-actions">
                <button class="mini-btn warn" data-revise="${v.id}">Réviser (${TE.sim.formatMoney(revCost)})</button>
                <button class="mini-btn danger" data-scrap="${v.id}">Retirer</button>
              </div>
              ${transferSelect ? `<div class="veh-card-actions" style="align-items:center">${transferSelect}</div>` : ''}
            </div>`;
          }).join('');

      const assignedHere = (TE.state.employees || []).filter(e => e.assignedLineId === line.id);
      const assignablePool = (TE.state.employees || []).filter(e => !e.assignedLineId || e.assignedLineId === line.id);

      let staffAssignHtml = '';
      if (!hasLocal) {
        staffAssignHtml = `<div class="veh-card" style="border-color:#ef4444;color:#fca5a5">⚠️ Aucun Local Personnel construit pour ${line.name}. Construisez-en un dans <strong>Mode Création → Bâtiments</strong> pour assigner des employés.</div>`;
      } else {
        const listAssigned = assignedHere.length === 0
          ? '<p class="muted">Aucun employé assigné à cette ligne.</p>'
          : assignedHere.map(e => `
              <div class="list-item-row">
                <span><strong>${e.name}</strong> (${e.role})</span>
                <button class="mini-btn danger" data-unassign="${e.id}">Retirer</button>
              </div>
            `).join('');
        const optionsPool = assignablePool.map(e =>
          `<option value="${e.id}" ${e.assignedLineId === line.id ? 'selected' : ''}>${e.name} — ${e.role} (${e.contract})</option>`
        ).join('');
        staffAssignHtml = `
          ${listAssigned}
          <div class="veh-card-actions" style="align-items:center">
            <select class="model-select" id="assign-emp-select">${optionsPool}</select>
            <button class="mini-btn ok" id="btn-assign-emp">Assigner</button>
          </div>
        `;
      }

      const evBanner = activeEvs.length > 0
        ? `<div class="veh-card" style="border-color:#f59e0b;color:#fcd34d">⚡ Événement actif : ${activeEvs.map(e => e.name).join(', ')}</div>`
        : '';

      title.textContent = `${mode.icon} ${line.name}`;
      panel.innerHTML = `
        ${evBanner}
        <div class="info-row"><span>Mode</span><span class="val">${mode.name}</span></div>
        <div class="info-row"><span>Statut</span><span class="val">${line.tempClosed ? '🚫 Perturbée' : (line.built ? '✅ En service' : '🏗️ En chantier')}</span></div>
        <div class="info-row"><span>Gares</span><span class="val">${line.stations.length}</span></div>
        <div class="info-row"><span>Voyageurs / jour</span><span class="val">${livePax.toLocaleString('fr-FR')}</span></div>
        <div class="info-row"><span>Revenus / jour</span><span class="val">${TE.sim.formatMoney(liveRev)}</span></div>
        ${(() => {
          const occ = line._lastOccupationPct || 0;
          const occColor = occ > 95 ? '#ef4444' : (occ > 75 ? '#f59e0b' : '#22c55e');
          const dCost = line.lastDailyCost || 0;
          const net = liveRev - dCost;
          const netCls = net >= 0 ? 'pos' : 'neg';
          const freqCur = line.frequency || 'standard';
          const freqButtons = Object.values(TE.data.FREQUENCIES).map(f =>
            `<button class="freq-pill ${freqCur === f.id ? 'active' : ''}" data-freq="${f.id}" title="${f.desc}">${f.name}</button>`
          ).join('');
          const evActionsHtml = activeEvs.map(ev => {
            const acts = TE.data.EVENT_ACTIONS[ev.id] || [];
            if (!acts.length) return '';
            const btns = acts.map(a => {
              const used = (TE.state.eventActionsUsed || {})[`${ev.id}:${a.id}`];
              return `<button class="mini-btn ${used ? '' : 'warn'}" style="margin-top:4px;width:100%" ${used ? 'disabled' : ''} data-ev-id="${ev.id}" data-act-id="${a.id}">${a.name} (${TE.sim.formatMoney(a.cost)})${used ? ' ✔' : ''}</button>`;
            }).join('');
            return `<div class="event-action-card"><div class="ev-head">⚡ Réponse à : ${ev.name}</div>${btns}</div>`;
          }).join('');
          return `
            <div class="diag-box">
              <div class="diag-row"><span>Occupation / Saturation</span><strong class="${occ > 95 ? 'neg' : (occ > 75 ? 'warn' : 'pos')}">${occ}%</strong></div>
              <div class="occ-bar"><div style="width:${Math.min(100, occ)}%;background:${occColor}"></div></div>
              <div class="diag-row"><span>Laissés à quai / j</span><strong>${(line.lastLeftBehind || 0).toLocaleString('fr-FR')}</strong></div>
              <div class="diag-row"><span>Coût exploitation / j</span><strong>${TE.sim.formatMoney(dCost)}</strong></div>
              <div class="diag-row"><span>Marge nette / j</span><strong class="${netCls}">${net >= 0 ? '+' : ''}${TE.sim.formatMoney(net)}</strong></div>
            </div>
            <h4>Cadencement / Fréquence</h4>
            <div class="freq-pills">${freqButtons}</div>
            ${evActionsHtml}
          `;
        })()}
        ${depotBlock}
        <h4>Personnel de ligne (${assignedHere.length})</h4>
        ${staffAssignHtml}
        <h4>Véhicules (${lineVehs.length})</h4>
        ${vehDetailsHtml}
        <select class="model-select" id="veh-model-select">${modelsOptions}</select>
        <button class="action-btn" id="btn-buy-veh">Acheter ce modèle</button>
        <h4>Modifier en direct</h4>
        <div class="edit-line-box">
          <input type="text" id="edit-line-name" value="${line.name}" maxlength="20" />
          <input type="color" id="edit-line-color" value="${line.color}" />
        </div>
        <h4>Actions</h4>
        <button class="action-btn secondary" id="btn-extend-line">➕ Étendre la ligne (carte)</button>
        <button class="action-btn danger" id="btn-delete-line">Supprimer la ligne</button>
      `;

      if ($('#btn-line-upg-depot') && lineDepot) {
        $('#btn-line-upg-depot').addEventListener('click', () => {
          const r = TE.gameplay.upgradeDepot(TE.state, lineDepot.id);
          if (!r.ok) showInGameToast('⚠️ Action impossible', r.error, 'danger');
          renderAll();
        });
      }
      if ($('#btn-assign-emp')) {
        $('#btn-assign-emp').addEventListener('click', () => {
          const empId = $('#assign-emp-select').value;
          const r = TE.gameplay.assignEmployeeToLine(TE.state, empId, line.id);
          if (!r.ok) showInGameToast('⚠️ Action impossible', r.error, 'danger');
          renderAll();
        });
      }
      panel.querySelectorAll('[data-unassign]').forEach(btn => {
        btn.addEventListener('click', () => {
          TE.gameplay.assignEmployeeToLine(TE.state, btn.dataset.unassign, null);
          renderAll();
        });
      });

      $('#edit-line-name').addEventListener('change', e => { TE.gameplay.updateLineAppearance(TE.state, line.id, e.target.value, line.color); renderAll(); });
      $('#edit-line-color').addEventListener('input', e => { TE.gameplay.updateLineAppearance(TE.state, line.id, line.name, e.target.value); renderLines(); renderLeftPanel(); });
      $('#btn-buy-veh').addEventListener('click', () => {
        const modelId = $('#veh-model-select').value;
        const r = TE.gameplay.buyVehicleModel(TE.state, line.id, modelId);
        if (!r.ok) showInGameToast('⚠️ Action impossible', r.error, 'danger');
        renderAll();
      });
      panel.querySelectorAll('[data-revise]').forEach(btn => {
        btn.addEventListener('click', () => {
          const r = TE.gameplay.serviceVehicle(TE.state, btn.dataset.revise);
          if (!r.ok) showInGameToast('⚠️ Action impossible', r.error, 'danger');
          renderAll();
        });
      });
      panel.querySelectorAll('[data-scrap]').forEach(btn => {
        btn.addEventListener('click', () => {
          TE.gameplay.scrapVehicle(TE.state, btn.dataset.scrap);
          renderAll();
        });
      });
      panel.querySelectorAll('[data-transfer-btn]').forEach(btn => {
        btn.addEventListener('click', () => {
          const vid = btn.dataset.transferBtn;
          const sel = panel.querySelector(`[data-transfer-sel="${vid}"]`);
          if (!sel) return;
          const r = TE.gameplay.transferVehicleToLine(TE.state, vid, sel.value);
          if (!r.ok) showInGameToast('⚠️ Action impossible', r.error, 'danger');
          renderAll();
        });
      });
      panel.querySelectorAll('[data-freq]').forEach(btn => {
        btn.addEventListener('click', () => {
          TE.gameplay.setLineFrequency(TE.state, line.id, btn.dataset.freq);
          renderAll();
        });
      });
      panel.querySelectorAll('[data-ev-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const r = TE.gameplay.triggerEventAction(TE.state, btn.dataset.evId, btn.dataset.actId);
          if (!r.ok) showInGameToast('⚠️ Action impossible', r.error, 'danger');
          renderAll();
        });
      });
      $('#btn-extend-line').addEventListener('click', () => window.TE.enterExtendMode(line));
      $('#btn-delete-line').addEventListener('click', () => {
        openConfirm('Supprimer la ligne', 'Supprimer ' + line.name + ' ?', () => { TE.gameplay.deleteLine(TE.state, line.id); selected = null; renderAll(); });
      });
    }
  }

  function renderEventLog() {
    const recent = TE.state.eventLog.slice(-3).reverse();
    $('#event-log').innerHTML = recent.map(e => `<span class="event">${e.name}</span> ${e.description}`).join(' · ');
  }

  function buildInteractiveChart(chartId, dataKey, color, unitLabel) {
    const hist = TE.state.history || [];
    if (hist.length < 2) return '<p class="muted" style="text-align:center;padding:24px">Pas encore assez de données. Laissez le temps avancer !</p>';
    const vals = hist.map(h => h[dataKey]);
    let minVal = Math.min(...vals);
    let maxVal = Math.max(...vals);
    const padVal = Math.max(1, (maxVal - minVal) * 0.15);
    minVal -= padVal;
    maxVal += padVal;
    const range = Math.max(1, maxVal - minVal);
    const W = 680, H = 220, padL = 62, padR = 20, padT = 18, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const coords = hist.map((h, i) => {
      const x = padL + (i / (hist.length - 1)) * plotW;
      const y = padT + plotH - ((h[dataKey] - minVal) / range) * plotH;
      return { x, y, h };
    });
    const pts = coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');

    return `
      <div class="chart-container">
        <svg id="${chartId}-svg" viewBox="0 0 ${W} ${H}" width="100%" height="220" style="cursor:crosshair">
          <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#555" stroke-width="1"/>
          <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#555" stroke-width="1"/>
          <polyline fill="none" stroke="${color}" stroke-width="3" points="${pts}" />
          <line id="${chartId}-vx" x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#f8fafc" stroke-width="1" stroke-dasharray="4,3" opacity="0"/>
          <line id="${chartId}-hy" x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="#f8fafc" stroke-width="1" stroke-dasharray="4,3" opacity="0"/>
          <circle id="${chartId}-dot" cx="${padL}" cy="${padT}" r="4.5" fill="#ffd93d" stroke="#111" stroke-width="1.5" opacity="0"/>
          <text x="${padL - 8}" y="${padT + 8}" fill="#aaa" font-size="10.5" text-anchor="end">${unitLabel(maxVal)}</text>
          <text x="${padL - 8}" y="${padT + plotH}" fill="#aaa" font-size="10.5" text-anchor="end">${unitLabel(minVal)}</text>
          <text x="${padL}" y="${H - 8}" fill="#888" font-size="10.5">${hist[0].label}</text>
          <text x="${W - padR}" y="${H - 8}" fill="#888" font-size="10.5" text-anchor="end">${hist[hist.length - 1].label}</text>
        </svg>
        <div class="chart-readout" id="${chartId}-readout">
          <span>Abscisse (Heure) : —</span>
          <span>Ordonnée : —</span>
        </div>
      </div>
    `;
  }

  function bindChartCrosshair(chartId, dataKey, unitLabel) {
    const hist = TE.state.history || [];
    if (hist.length < 2) return;
    const svg = document.getElementById(`${chartId}-svg`);
    const vx = document.getElementById(`${chartId}-vx`);
    const hy = document.getElementById(`${chartId}-hy`);
    const dot = document.getElementById(`${chartId}-dot`);
    const readout = document.getElementById(`${chartId}-readout`);
    if (!svg || !vx || !hy || !dot || !readout) return;

    const vals = hist.map(h => h[dataKey]);
    let minVal = Math.min(...vals);
    let maxVal = Math.max(...vals);
    const padVal = Math.max(1, (maxVal - minVal) * 0.15);
    minVal -= padVal;
    maxVal += padVal;
    const range = Math.max(1, maxVal - minVal);
    const W = 680, H = 220, padL = 62, padR = 20, padT = 18, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    svg.addEventListener('mousemove', (e) => {
      const rect = svg.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / rect.width) * W;
      const clampedX = Math.max(padL, Math.min(padL + plotW, relX));
      const idx = Math.round(((clampedX - padL) / plotW) * (hist.length - 1));
      const item = hist[idx];
      if (!item) return;
      const px = padL + (idx / (hist.length - 1)) * plotW;
      const py = padT + plotH - ((item[dataKey] - minVal) / range) * plotH;

      vx.setAttribute('x1', px.toFixed(1));
      vx.setAttribute('x2', px.toFixed(1));
      vx.setAttribute('opacity', '0.85');

      hy.setAttribute('y1', py.toFixed(1));
      hy.setAttribute('y2', py.toFixed(1));
      hy.setAttribute('opacity', '0.85');

      dot.setAttribute('cx', px.toFixed(1));
      dot.setAttribute('cy', py.toFixed(1));
      dot.setAttribute('opacity', '1');

      readout.innerHTML = `<span>Abscisse : <strong>${item.label}</strong></span><span>Ordonnée : <strong>${unitLabel(item[dataKey])}</strong></span>`;
    });

    svg.addEventListener('mouseleave', () => {
      vx.setAttribute('opacity', '0');
      hy.setAttribute('opacity', '0');
      dot.setAttribute('opacity', '0');
    });
  }

  function openModal(type) {
    const overlay = $('#modal-overlay');
    const title = $('#modal-title');
    const body = $('#modal-body');
    const s = TE.state;

    if (type === 'budget') {
      title.textContent = '💰 Budget, Variations & Emprunts';
      let html = buildInteractiveChart('chart-budget', 'budget', '#ffd93d', v => TE.sim.formatMoney(v));
      html += `<div class="list-item-row"><span>Plafond de découvert autorisé</span><strong>${TE.sim.formatMoney(TE.data.OVERDRAFT_LIMIT)}</strong></div>`;
      html += `<h4 style="color:#ffd93d;margin:8px 0">📉 Emprunts en cours (${s.loans.length} / ${TE.data.MAX_ACTIVE_LOANS} max)</h4>`;
      if (s.loans.length === 0) html += '<p class="muted">Aucun emprunt actif.</p>';
      else {
        s.loans.forEach(l => {
          const payoff = Math.round(l.remaining * 0.95);
          html += `<div class="list-item-row">
            <span><strong>${l.name}</strong> (${Math.round(l.rate * 100)}%) — ${TE.sim.formatMoney(l.remaining)} restant · ${TE.sim.formatMoney(l.dailyPayment)}/j (${l.daysLeft}j)</span>
            <button class="mini-btn" data-payoff-loan="${l.id}">Solder (${TE.sim.formatMoney(payoff)})</button>
          </div>`;
        });
      }
      html += `<h4 style="color:#ffd93d;margin:12px 0 6px">🏦 Offres d'emprunt</h4><div class="cards-grid">`;
      (s.loanOffers || []).forEach(o => {
        html += `<div class="card">
          <h5>${o.name}</h5>
          <p>Montant : <strong>${TE.sim.formatMoney(o.amount)}</strong><br>Taux : <strong>${Math.round(o.rate * 100)}%</strong><br>Remboursement : ${TE.sim.formatMoney(o.dailyPayment)}/j pendant ${o.days}j</p>
          <div class="row-2">
            <button data-accept-loan="${o.id}">Accepter</button>
            <button class="danger" data-refuse-loan="${o.id}">Refuser</button>
          </div>
        </div>`;
      });
      html += `</div>`;
      body.innerHTML = html;
      bindChartCrosshair('chart-budget', 'budget', v => TE.sim.formatMoney(v));
      body.querySelectorAll('[data-payoff-loan]').forEach(b => b.addEventListener('click', () => {
        const r = TE.gameplay.payOffLoan(s, b.dataset.payoffLoan);
        if (!r.ok) return showInGameToast('⚠️ Action impossible', r.error, 'danger');
        openModal('budget');
        renderTopbar();
      }));
      body.querySelectorAll('[data-accept-loan]').forEach(b => b.addEventListener('click', () => {
        const r = TE.gameplay.acceptLoan(s, b.dataset.acceptLoan);
        if (!r.ok) return showInGameToast('⚠️ Action impossible', r.error, 'danger');
        openModal('budget');
        renderTopbar();
      }));
      body.querySelectorAll('[data-refuse-loan]').forEach(b => b.addEventListener('click', () => { TE.gameplay.refuseLoan(s, b.dataset.refuseLoan); openModal('budget'); }));
    }

    else if (type === 'pax') {
      title.textContent = '👥 Évolution des Passagers / jour';
      body.innerHTML = buildInteractiveChart('chart-pax', 'pax', '#4caf50', v => Math.round(v).toLocaleString('fr-FR'));
      bindChartCrosshair('chart-pax', 'pax', v => Math.round(v).toLocaleString('fr-FR'));
    }

    else if (type === 'sat') {
      title.textContent = '⭐ Satisfaction & Campagnes de Publicité';
      let html = buildInteractiveChart('chart-sat', 'sat', '#38bdf8', v => Math.round(v) + '%');
      html += `<h4 style="color:#ffd93d;margin-bottom:6px">📢 Campagnes de publicité</h4><div class="cards-grid">`;
      TE.data.AD_CAMPAIGNS.forEach(c => {
        html += `<div class="card"><h5>${c.name}</h5><p>${c.desc}</p><button data-ad="${c.id}">Lancer (${TE.sim.formatMoney(c.cost)})</button></div>`;
      });
      html += `</div>`;
      body.innerHTML = html;
      bindChartCrosshair('chart-sat', 'sat', v => Math.round(v) + '%');
      body.querySelectorAll('[data-ad]').forEach(b => b.addEventListener('click', () => {
        const r = TE.gameplay.buyAdCampaign(s, b.dataset.ad);
        if (!r.ok) return showInGameToast('⚠️ Action impossible', r.error, 'danger');
        showHint('📢 Campagne lancée !');
        renderTopbar();
      }));
    }

    else if (type === 'alerts') {
      title.textContent = '🔔 Historique des Notifications & Alertes';
      TE.gameplay.markAlertsRead(s);
      renderTopbar();
      const alerts = s.alerts || [];
      if (alerts.length === 0) {
        body.innerHTML = '<p class="muted">Aucune alerte enregistrée.</p>';
      } else {
        body.innerHTML = alerts.map(a => `
          <div class="list-item-row">
            <div><strong>${a.name}</strong> — ${a.description}</div>
            <span class="muted">${a.dateLabel}</span>
          </div>
        `).join('');
      }
    }

    else if (type === 'tarifs') {
      title.textContent = '🎫 Tarifs Tickets & Pass Navigo (Référentiel RATP)';
      let html = '<h4 style="color:#ffd93d;margin-bottom:6px">Tickets à l\'unité (±25%)</h4>';
      for (const k in TE.data.MODES) {
        const m = TE.data.MODES[k];
        const min = (m.baseTicket * 0.75).toFixed(2);
        const max = (m.baseTicket * 1.25).toFixed(2);
        const cur = s.ticketPrices[k].toFixed(2);
        html += `<div class="slider-row">
          <label>${m.icon} ${m.name}</label>
          <input type="range" min="${min}" max="${max}" step="0.05" value="${cur}" data-mode="${k}" />
          <span class="val" id="val-${k}">${cur} €</span>
        </div>`;
      }
      html += '<h4 style="color:#ffd93d;margin:14px 0 6px">Forfaits & Pass Navigo</h4><div class="cards-grid">';
      Object.values(TE.data.NAVIGO_PASSES).forEach(p => {
        const active = s.activePassId === p.id;
        html += `<div class="card">
          <h5>${p.name}</h5>
          <p>${p.desc}<br>Base mensuelle : <strong>${p.monthlyPrice.toFixed(2)} €</strong></p>
          <button class="${active ? 'warn' : ''}" data-pass="${p.id}">${active ? '✔ Pass actif' : 'Activer ce pass'}</button>
        </div>`;
      });
      html += '</div>';
      body.innerHTML = html;
      body.querySelectorAll('input[type="range"]').forEach(inp => {
        inp.addEventListener('input', () => {
          const val = parseFloat(inp.value);
          TE.gameplay.setTicketPrice(s, inp.dataset.mode, val);
          $(`#val-${inp.dataset.mode}`).textContent = val.toFixed(2) + ' €';
        });
      });
      body.querySelectorAll('[data-pass]').forEach(b => b.addEventListener('click', () => {
        TE.gameplay.setActivePass(s, b.dataset.pass);
        openModal('tarifs');
      }));
    }

    else if (type === 'rh') {
      title.textContent = '👷 Annonces d\'Embauche, Affectations & Équipe';
      const bonusPct = Math.round(TE.sim.getEmployeeSeniorityBonus(s) * 100);
      let html = `<div class="list-item-row"><span>Bonus d'ancienneté collectif</span><strong style="color:#4ade80">+${bonusPct}% efficacité</strong></div>`;

      if ((s.pendingCddRenewals || []).length > 0) {
        html += `<h4 style="color:#f59e0b;margin:10px 0 6px">📄 CDD en attente de renouvellement</h4>`;
        s.pendingCddRenewals.forEach(p => {
          html += `<div class="list-item-row">
            <span><strong>${p.name}</strong> (${p.role} · ${p.salary} €/j)</span>
            <div style="display:flex;gap:6px">
              <button class="mini-btn" data-renew-cdd="${p.id}">Renouveler (${p.contractDays}j)</button>
              <button class="mini-btn danger" data-dismiss-cdd="${p.id}">Terminer</button>
            </div>
          </div>`;
        });
      }

      html += `<h4 style="color:#ffd93d;margin-bottom:6px">Annonces ouvertes (${(s.hireOffers || []).length})</h4>`;
      if ((s.hireOffers || []).length === 0) {
        html += '<p class="muted">Aucune annonce disponible pour le moment (de nouvelles annonces apparaissent chaque jour).</p>';
      } else {
        html += '<div class="cards-grid">';
        s.hireOffers.forEach(o => {
          const durTxt = o.contract === 'CDD' ? ` (${o.contractDays}j)` : '';
          html += `<div class="card">
            <h5>${o.icon} ${o.name} — <span style="color:#4caf50">${o.contract}${durTxt}</span></h5>
            <p><strong>Impact :</strong> ${o.impact}<br>Salaire : <strong>${o.salary} €/j</strong> · Prime : <strong>${TE.sim.formatMoney(o.hireBonus)}</strong></p>
            <div class="row-2">
              <button data-accept-offer="${o.id}">Accepter</button>
              <button class="danger" data-refuse-offer="${o.id}">Refuser</button>
            </div>
          </div>`;
        });
        html += '</div>';
      }

      html += `<h4 style="color:#ffd93d;margin:14px 0 6px">Salariés en poste (${s.employees.length})</h4>`;
      s.employees.forEach(e => {
        const remTxt = e.contract === 'CDD' && typeof e.daysLeft === 'number' ? ` · ${e.daysLeft}j restants` : '';
        const senTxt = ` · Anc. ${e.seniorityDays || 0}j`;
        const lineObj = s.lines.find(l => l.id === e.assignedLineId);
        const lineTxt = lineObj ? ` · Ligne : ${lineObj.name}` : ' · Non assigné';
        const btnLabel = e.contract === 'CDI' ? `Licencier (${TE.sim.formatMoney(TE.data.CDI_SEVERANCE_COST)})` : 'Licencier';
        html += `<div class="list-item-row">
          <span><strong>${e.name}</strong> (${e.contract || 'CDI'}${remTxt}${senTxt} · ${e.role}${lineTxt}) — <strong>${e.salary} €/j</strong></span>
          <button class="danger" style="padding:3px 8px;border:none;border-radius:4px;cursor:pointer;color:#fff" data-fire="${e.id}">${btnLabel}</button>
        </div>`;
      });
      body.innerHTML = html;

      body.querySelectorAll('[data-renew-cdd]').forEach(b => b.addEventListener('click', () => {
        TE.gameplay.renewCdd(s, b.dataset.renewCdd);
        openModal('rh');
      }));
      body.querySelectorAll('[data-dismiss-cdd]').forEach(b => b.addEventListener('click', () => {
        TE.gameplay.dismissCdd(s, b.dataset.dismissCdd);
        openModal('rh');
      }));
      body.querySelectorAll('[data-accept-offer]').forEach(b => b.addEventListener('click', () => {
        const r = TE.gameplay.acceptHireOffer(s, b.dataset.acceptOffer);
        if (!r.ok) return showInGameToast('⚠️ Action impossible', r.error, 'danger');
        openModal('rh');
        renderTopbar();
      }));
      body.querySelectorAll('[data-refuse-offer]').forEach(b => b.addEventListener('click', () => {
        TE.gameplay.refuseHireOffer(s, b.dataset.refuseOffer);
        openModal('rh');
      }));
      body.querySelectorAll('[data-fire]').forEach(b => b.addEventListener('click', () => {
        const r = TE.gameplay.fireEmployee(s, b.dataset.fire);
        if (!r.ok) return showInGameToast('⚠️ Action impossible', r.error, 'danger');
        openModal('rh');
        renderTopbar();
      }));
    }

    else if (type === 'securite') {
      title.textContent = '🛡️ Sécurité, Contrôleurs & Lutte Anti-fraude';
      const nbSec = TE.sim.countEmployees(s, 'securite');
      const nbCtrl = TE.sim.countEmployees(s, 'controleur');
      const ccActive = TE.sim.hasControlCenter(s);
      body.innerHTML = `
        <div class="list-item-row"><span>Taux de fraude actuel</span><strong style="color:#ff9f43">${Math.round((s.fraudRate || 0.14) * 100)}%</strong></div>
        <div class="list-item-row"><span>Centre de Contrôle</span><strong>${ccActive ? '✅ Opérationnel' : '❌ Non construit'}</strong></div>
        <div class="list-item-row"><span>Agents de sécurité / Contrôleurs</span><strong>${nbSec} / ${nbCtrl}</strong></div>
        <div class="slider-row">
          <label>Prix de l'amende</label>
          <input type="range" id="fine-slider" min="15" max="150" step="5" value="${s.finePrice || 70}" />
          <span class="val" id="fine-val">${s.finePrice || 70} €</span>
        </div>
        <div class="counter-box">
          <div>Amendes dressées (jour) : <strong>${Math.round(s.finesCountToday || 0)}</strong></div>
          <div>Recettes amendes (jour) : <strong>${TE.sim.formatMoney((s.finesCountToday || 0) * (s.finePrice || 70))}</strong></div>
          <div>Total amendes cumulées : <strong>${Math.round(s.finesTotalCount || 0)}</strong></div>
          <div>Gains totaux contrôleurs : <strong>${TE.sim.formatMoney(s.finesTotalRevenue || 0)}</strong></div>
        </div>
        <div class="card" style="margin-top:12px">
          <h5>🚨 Brigade Spéciale</h5>
          <p>Empêche la fermeture des stations lors des manifestations et réduit la fraude de 4%. Coût : ${TE.sim.formatMoney(TE.data.BRIGADE_COST_PER_DAY)}/jour.</p>
          <button id="btn-toggle-brigade" class="${s.brigadeActive ? 'danger' : ''}">${s.brigadeActive ? 'Démobiliser la Brigade' : 'Mobiliser la Brigade'}</button>
        </div>
      `;
      $('#fine-slider').addEventListener('input', e => {
        s.finePrice = parseInt(e.target.value, 10);
        $('#fine-val').textContent = s.finePrice + ' €';
      });
      $('#btn-toggle-brigade').addEventListener('click', () => {
        s.brigadeActive = !s.brigadeActive;
        openModal('securite');
      });
    }


    else if (type === 'investor') {
      const off = s.investorOffer;
      if (!off) { overlay.classList.add('hidden'); return; }
      title.textContent = '💼 Offre d\'Urgence — Investisseur Privé';
      body.innerHTML = `
        <div class="card" style="border-color:#f59e0b">
          <h5>Rachat de la ligne ${off.lineName}</h5>
          <p>${off.reason}</p>
          <p>Montant proposé : <strong style="color:#4ade80">${TE.sim.formatMoney(off.offerPrice)}</strong></p>
          <div class="row-2" style="margin-top:10px">
            <button id="btn-accept-investor">Accepter le rachat</button>
            <button class="danger" id="btn-refuse-investor">Refuser</button>
          </div>
        </div>
      `;
      $('#btn-accept-investor').addEventListener('click', () => {
        TE.gameplay.acceptInvestorOffer(s);
        overlay.classList.add('hidden');
        selected = null;
        renderAll();
      });
      $('#btn-refuse-investor').addEventListener('click', () => {
        TE.gameplay.refuseInvestorOffer(s);
        overlay.classList.add('hidden');
        renderAll();
      });
    }

    else if (type === 'milestones') {
      title.textContent = '🏆 Jalons, Distinctions & Stats par mode';
      const done = s.completedMilestones || [];
      let html = `<h4 style="color:#ffd93d;margin-bottom:8px">Jalons (${done.length} / ${TE.data.MILESTONES.length})</h4>`;
      TE.data.MILESTONES.forEach(m => {
        const isDone = done.includes(m.id);
        html += `<div class="milestone-row ${isDone ? 'done' : ''}">
          <div><strong>${isDone ? '✅' : '⬜'} ${m.name}</strong><div class="muted">${m.desc}</div></div>
          <strong style="color:${isDone ? '#4ade80' : '#ffd93d'}">+${TE.sim.formatMoney(m.reward)}</strong>
        </div>`;
      });
      html += `<h4 style="color:#ffd93d;margin:14px 0 8px">Performance par mode</h4>`;
      Object.values(TE.data.MODES).forEach(m => {
        const mLines = s.lines.filter(l => l.mode === m.id);
        const mPax = mLines.reduce((acc, l) => acc + (l.lastDailyPax || 0), 0);
        const mRev = mLines.reduce((acc, l) => acc + (l.lastDailyRev || 0), 0);
        const mCost = mLines.reduce((acc, l) => acc + (l.lastDailyCost || 0), 0);
        const mVeh = s.vehicles.filter(v => v.mode === m.id).length;
        html += `<div class="list-item-row">
          <span>${m.icon} <strong>${m.name}</strong> (${mLines.length} lignes · ${mVeh} véh.)</span>
          <span>${mPax.toLocaleString('fr-FR')} pax · Marge <strong style="color:${(mRev - mCost) >= 0 ? '#4ade80' : '#f87171'}">${TE.sim.formatMoney(mRev - mCost)}</strong>/j</span>
        </div>`;
      });
      body.innerHTML = html;
    }

    else if (type === 'gameover') {
      title.textContent = '💀 FAILLITE — Fin de partie';
      body.innerHTML = `
        <div class="card" style="border-color:#ef4444;text-align:center">
          <h5>Votre réseau est en faillite (${TE.sim.formatMoney(s.budget)})</h5>
          <p>Le seuil de faillite de -100 M€ a été atteint. Vous pouvez recommencer une nouvelle partie.</p>
          <button class="danger" id="btn-restart-game" style="margin-top:12px">Recommencer une nouvelle partie</button>
        </div>
      `;
      $('#btn-restart-game').addEventListener('click', () => {
        TE.state = TE.sim.newGameState(s.username);
        TE.storage.saveState(s.username, TE.state);
        overlay.classList.add('hidden');
        selected = null;
        renderAll();
      });
    }


    else if (type === 'dashboard') {
      title.textContent = '📊 Tableau de bord exécutif — v17';
      const avail = s.vehicles.length ? Math.round((s.vehicles.reduce((a, v) => a + (v.condition ?? 1), 0) / s.vehicles.length) * 100) : 100;
      const totPax = Math.round(s.stats.dailyPassengers || 0);
      const totRev = Math.round(s.stats.dailyRevenue || 0);
      const net = Math.round(s.dailyDelta || 0);
      let html = `
        <div class="kpi-grid">
          <div class="kpi-card"><span class="kpi-label">Budget</span><span class="kpi-val">${TE.sim.formatMoney(s.budget)}</span><span class="kpi-sub">Phase ${s.companyPhase || 1} / 4</span></div>
          <div class="kpi-card"><span class="kpi-label">Résultat / j</span><span class="kpi-val" style="color:${net >= 0 ? '#4ade80' : '#f87171'}">${net >= 0 ? '+' : ''}${TE.sim.formatMoney(net)}</span><span class="kpi-sub">Rec. ${TE.sim.formatMoney(totRev)}</span></div>
          <div class="kpi-card"><span class="kpi-label">Voyageurs / j</span><span class="kpi-val">${totPax.toLocaleString('fr-FR')}</span><span class="kpi-sub">Sat. ${Math.round(s.satisfaction)}%</span></div>
          <div class="kpi-card"><span class="kpi-label">Flotte & Dispo</span><span class="kpi-val">${s.vehicles.length} véh.</span><span class="kpi-sub">Dispo ${avail}% · ${s.employees.length} sal.</span></div>
        </div>
        <h4 style="color:#ffd93d;margin:8px 0">Classement des lignes (rentabilité journalière)</h4>
        <table class="data-table">
          <thead><tr><th>Ligne</th><th>Mode</th><th class="num">Voyageurs</th><th class="num">Revenus</th><th class="num">Coûts</th><th class="num">Marge</th></tr></thead>
          <tbody>
            ${s.lines.slice().sort((a, b) => ((b.lastDailyRev || 0) - (b.lastDailyCost || 0)) - ((a.lastDailyRev || 0) - (a.lastDailyCost || 0))).map(l => {
              const m = (l.lastDailyRev || 0) - (l.lastDailyCost || 0);
              return `<tr><td><strong>${l.name}</strong></td><td>${TE.data.MODES[l.mode].name}</td><td class="num">${(l.lastDailyPax || 0).toLocaleString('fr-FR')}</td><td class="num">${TE.sim.formatMoney(l.lastDailyRev || 0)}</td><td class="num">${TE.sim.formatMoney(l.lastDailyCost || 0)}</td><td class="num ${m >= 0 ? 'tag-ok' : 'tag-danger'}">${m >= 0 ? '+' : ''}${TE.sim.formatMoney(m)}</td></tr>`;
            }).join('') || '<tr><td colspan="6" class="muted">Aucune ligne construite.</td></tr>'}
          </tbody>
        </table>
        <h4 style="color:#ffd93d;margin:10px 0 6px">Organigramme des Directions</h4>
        <div class="cards-grid">
          ${TE.data.DIRECTIONS.map(d => `<div class="card"><h5>${d.icon} ${d.name}</h5><p>${d.desc}</p></div>`).join('')}
        </div>
      `;
      body.innerHTML = html;
    }

    else if (type === 'finances') {
      title.textContent = '💶 Comptabilité, Compte de résultat & Trésorerie';
      const acc = s.accounting || {};
      const totRec = (acc.ticketsRevenue || 0) + (acc.finesRevenue || 0) + (acc.subsidies || 0);
      const totCh = (acc.salaries || 0) + (acc.energy || 0) + (acc.maintenance || 0) + (acc.infrastructure || 0) + (acc.insurance || 0) + (acc.taxes || 0) + (acc.debt || 0);
      const resNet = totRec - totCh;
      body.innerHTML = `
        <table class="data-table">
          <thead><tr><th>Poste comptable</th><th class="num">Cumul</th></tr></thead>
          <tbody>
            <tr><td>Recettes billetterie & Navigo</td><td class="num tag-ok">+${TE.sim.formatMoney(acc.ticketsRevenue || 0)}</td></tr>
            <tr><td>Subventions publiques (contrats)</td><td class="num tag-ok">+${TE.sim.formatMoney(acc.subsidies || 0)}</td></tr>
            <tr><td>Salaires & charges</td><td class="num tag-danger">-${TE.sim.formatMoney(acc.salaries || 0)}</td></tr>
            <tr><td>Énergie (électricité / carburant)</td><td class="num tag-danger">-${TE.sim.formatMoney(acc.energy || 0)}</td></tr>
            <tr><td>Maintenance véhicules</td><td class="num tag-danger">-${TE.sim.formatMoney(acc.maintenance || 0)}</td></tr>
            <tr><td>Entretien infrastructures</td><td class="num tag-danger">-${TE.sim.formatMoney(acc.infrastructure || 0)}</td></tr>
            <tr><td>Assurances & Fiscalité</td><td class="num tag-danger">-${TE.sim.formatMoney((acc.insurance || 0) + (acc.taxes || 0))}</td></tr>
            <tr><td>Dette & intérêts</td><td class="num tag-danger">-${TE.sim.formatMoney(acc.debt || 0)}</td></tr>
            <tr><td>Amortissements (informatif)</td><td class="num">${TE.sim.formatMoney(acc.depreciation || 0)}</td></tr>
            <tr><td><strong>Résultat net cumulé</strong></td><td class="num ${resNet >= 0 ? 'tag-ok' : 'tag-danger'}"><strong>${resNet >= 0 ? '+' : ''}${TE.sim.formatMoney(resNet)}</strong></td></tr>
          </tbody>
        </table>
      `;
    }

    else if (type === 'contracts') {
      title.textContent = '📜 Contrats de collectivités & Relations sociales';
      const activeIds = new Set((s.activeContracts || []).map(c => c.id));
      body.innerHTML = `
        <h4 style="color:#ffd93d;margin-bottom:6px">Appels d'offres & contrats publics</h4>
        <div class="cards-grid">
          ${TE.data.MUNICIPAL_CONTRACTS.map(c => `
            <div class="card">
              <h5>${c.name}</h5>
              <p>${c.desc}<br>Subvention : <strong>${TE.sim.formatMoney(c.annualSubsidy)}/an</strong> · Durée : ${c.durationDays}j</p>
              <button ${activeIds.has(c.id) ? 'disabled class="warn"' : ''} data-sign-contract="${c.id}">${activeIds.has(c.id) ? '✔ Contrat actif' : 'Signer le contrat'}</button>
            </div>
          `).join('')}
        </div>
        <h4 style="color:#ffd93d;margin:14px 0 6px">Syndicats & Dialogue social</h4>
        <div class="list-item-row">
          <span>Tension syndicale : <strong class="${(s.unionTension || 0) > 65 ? 'tag-danger' : 'tag-ok'}">${Math.round(s.unionTension || 0)}%</strong> ${s.strikeActive ? '— ✊ GRÈVE ACTIVE' : ''}</span>
          <div style="display:flex;gap:6px">
            <button class="mini-btn" id="btn-union-talk">Négocier</button>
            <button class="mini-btn ok" id="btn-union-raise">Augmenter +5%</button>
            <button class="mini-btn warn" id="btn-train-emp">Former l'équipe</button>
          </div>
        </div>
      `;
      body.querySelectorAll('[data-sign-contract]').forEach(b => b.addEventListener('click', () => {
        const r = TE.gameplay.signMunicipalContract(s, b.dataset.signContract);
        if (!r.ok) return showInGameToast('⚠️ Contrat', r.error, 'danger');
        openModal('contracts');
      }));
      $('#btn-union-talk')?.addEventListener('click', () => { TE.gameplay.negotiateUnion(s, 'talk'); openModal('contracts'); });
      $('#btn-union-raise')?.addEventListener('click', () => { TE.gameplay.negotiateUnion(s, 'raise'); openModal('contracts'); });
      $('#btn-train-emp')?.addEventListener('click', () => {
        const r = TE.gameplay.trainEmployees(s);
        if (!r.ok) return showInGameToast('⚠️ Formation', r.error, 'danger');
        openModal('contracts');
      });
    }

    else if (type === 'fleet') {
      title.textContent = '🧰 Gestion du Parc & Dépôts techniques';
      body.innerHTML = `
        <h4 style="color:#ffd93d;margin-bottom:6px">Dépôts (${s.depots.length})</h4>
        ${s.depots.length === 0 ? '<p class="muted">Aucun dépôt construit.</p>' : s.depots.map(d => {
          const st = s.stations[d.stationId];
          const lvl = Math.min(4, (d.upgrades || 0) + 1);
          const lvlName = (TE.data.DEPOT_LEVELS[lvl - 1] || TE.data.DEPOT_LEVELS[0]).name;
          return `<div class="list-item-row"><span><strong>${st ? st.name : d.stationId}</strong> — ${TE.data.MODES[d.mode].name} · Niv. ${lvl} (${lvlName})</span><span>${TE.sim.countDepotVehicles(s, d)} / ${TE.sim.getDepotCapacity(d)} véh.</span></div>`;
        }).join('')}
        <h4 style="color:#ffd93d;margin:12px 0 6px">État de la flotte (${s.vehicles.length} véhicules)</h4>
        <table class="data-table">
          <thead><tr><th>Modèle</th><th>Ligne</th><th class="num">État</th><th class="num">Km</th><th class="num">Vie rest.</th></tr></thead>
          <tbody>
            ${s.vehicles.map(v => {
              const ln = s.lines.find(l => l.id === v.lineId);
              return `<tr><td>${v.modelName || v.mode}</td><td>${ln ? ln.name : 'Réserve'}</td><td class="num">${Math.round((v.condition ?? 1) * 100)}%</td><td class="num">${Math.round(v.kmSinceRepair || 0)} km</td><td class="num">${Math.max(0, Math.round(v.lifeDaysLeft ?? 30))}j</td></tr>`;
            }).join('') || '<tr><td colspan="5" class="muted">Aucun véhicule en flotte.</td></tr>'}
          </tbody>
        </table>
      `;
    }

    overlay.classList.remove('hidden');
  }

  function onStationClick(id) {
    if (TE.gameplay.getDraft()) {
      TE.gameplay.addStationToDraft(TE.state, id);
      renderAll();
      return;
    }
    const creationOpen = !$('#creation-panel').classList.contains('hidden');
    const bldgActive = !$('#buildings-creation-box').classList.contains('hidden');
    if (creationOpen && bldgActive) {
      TE.gameplay.setBuildingDraftStation(id);
      const st = TE.state.stations[id];
      $('#building-draft-info').textContent = `Gare choisie : ${st.name} (${st.zone})`;
      renderAll();
      return;
    }
    selected = { type: 'station', id };
    renderAll();
  }

  function onLineClick(id) { selected = { type: 'line', id }; renderAll(); const rp = $('#right-panel'); if (rp) rp.scrollTop = 0; }

  let hintTimer = null;
  function showHint(text, duration = 2600) {
    const h = $('#map-hint');
    h.textContent = text;
    h.classList.add('visible');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => h.classList.remove('visible'), duration);
  }

  function clearSelection() { selected = null; renderAll(); }

  return {
    renderAll, renderTopbar, renderStations, renderDepots, renderLines, renderVehicles,
    renderDraft, renderLeftPanel, renderRightPanel, renderEventLog, renderToastBanners,
    openModal, showHint, clearSelection, showInGameToast, openConfirm,
  };
})();
