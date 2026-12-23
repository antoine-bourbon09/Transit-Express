// ============================================================
// ACTIONS DU JOUEUR — Transit Express v17
// ============================================================

TE.gameplay = (() => {

  let draftLine = null;
  let placingDepot = false;
  let buildingDraft = { type: 'depot', mode: 'bus', stationId: null, lineId: null };

  function startDraft(mode) {
    draftLine = {
      mode,
      stations: [],
      depotStationId: null,
      color: TE.data.MODES[mode].color,
      name: autoLineName(mode),
      extendLineId: null,
    };
    placingDepot = false;
  }

  function startExtendDraft(line) {
    draftLine = {
      mode: line.mode,
      stations: line.stations.slice(),
      depotStationId: line.depotStationId,
      color: line.color,
      name: line.name,
      extendLineId: line.id,
      initialCount: line.stations.length,
    };
    placingDepot = false;
  }

  function autoLineName(mode) {
    const prefix = { bus: 'Bus ', tram: 'T', metro: 'M', rer: 'RER ', intercite: 'IC ' }[mode];
    const count = TE.state.lines.filter(l => l.mode === mode).length + 1;
    return prefix + count;
  }

  function addStationToDraft(state, stationId) {
    if (!draftLine) return;
    if (placingDepot) {
      draftLine.depotStationId = stationId;
      placingDepot = false;
      return;
    }
    if (draftLine.stations.includes(stationId)) return;
    draftLine.stations.push(stationId);
  }

  function undoLastStation() {
    if (!draftLine) return;
    const minLen = draftLine.extendLineId ? (draftLine.initialCount || 0) : 0;
    if (draftLine.stations.length > minLen) {
      const removed = draftLine.stations.pop();
      if (draftLine.depotStationId === removed && !draftLine.extendLineId) {
        draftLine.depotStationId = null;
      }
    }
  }

  function reverseDraftStations() {
    if (!draftLine || draftLine.extendLineId) return;
    draftLine.stations.reverse();
  }

  function setPlacingDepot(val) { placingDepot = val; }
  function isPlacingDepot() { return placingDepot; }
  function cancelDraft() { draftLine = null; placingDepot = false; }
  function getDraft() { return draftLine; }
  function setDraftColor(color) { if (draftLine) draftLine.color = color; }
  function setDraftName(name) { if (draftLine) draftLine.name = name; }

  function setBuildingDraftType(type) { buildingDraft.type = type; buildingDraft.stationId = null; }
  function setBuildingDraftMode(mode) { buildingDraft.mode = mode; }
  function setBuildingDraftStation(stationId) { buildingDraft.stationId = stationId; }
  function setBuildingDraftLine(lineId) { buildingDraft.lineId = lineId; }
  function getBuildingDraft() { return buildingDraft; }

  function attachLineToDepot(state, depot, lineId) {
    depot.lineIds = depot.lineIds || [];
    if (depot.lineIds.includes(lineId)) return { ok: true };
    if (depot.lineIds.length >= TE.data.DEPOT_MAX_LINES) {
      return { ok: false, error: `Ce dépôt dessert déjà le maximum de ${TE.data.DEPOT_MAX_LINES} lignes.` };
    }
    depot.lineIds.push(lineId);
    return { ok: true };
  }

  function buildStructure(state) {
    const b = buildingDraft;
    if (!b.stationId) return { ok: false, error: 'Sélectionnez une gare sur la carte.' };
    const st = state.stations[b.stationId];
    if (!st) return { ok: false, error: 'Gare introuvable.' };

    if (b.type === 'depot') {
      const modeObj = TE.data.MODES[b.mode || 'bus'];
      const existing = state.depots.find(d => d.stationId === b.stationId && d.mode === modeObj.id);
      if (existing) {
        return { ok: false, error: 'Un dépôt de ce mode existe déjà sur cette gare. Agrandissez-le ou liez-y une 2e ligne.' };
      }
      const allowedCost = state.budget + Math.abs(TE.data.OVERDRAFT_LIMIT);
      if (allowedCost < modeObj.depotCost) {
        return { ok: false, error: `Limite de découvert dépassée (${TE.sim.formatMoney(modeObj.depotCost)} requis).` };
      }
      state.budget -= modeObj.depotCost;
      st.built = true;
      state.depots.push({
        id: 'dep-' + (state.nextId++),
        stationId: b.stationId,
        mode: modeObj.id,
        upgrades: 0,
        lineIds: [],
      });
      TE.sim.logEvent(state, '🏭 Dépôt construit', `${modeObj.name} à ${st.name} (jusqu'à 2 lignes).`, 'success');
      return { ok: true };
    }

    const spec = TE.data.BUILDINGS[b.type];
    if (!spec) return { ok: false, error: 'Bâtiment inconnu.' };

    if (b.type === 'control_center') {
      const already = (state.buildings || []).some(item => item.type === 'control_center');
      if (already) return { ok: false, error: 'Vous possédez déjà un Centre de Contrôle.' };
    }

    if (b.type === 'staff_local') {
      if (!b.lineId) return { ok: false, error: 'Sélectionnez la ligne associée à ce Local Personnel.' };
      const dupLine = (state.buildings || []).some(item => item.type === 'staff_local' && item.assignedLineId === b.lineId);
      if (dupLine) return { ok: false, error: 'Cette ligne possède déjà son Local Personnel.' };
    }

    const allowedCost = state.budget + Math.abs(TE.data.OVERDRAFT_LIMIT);
    if (allowedCost < spec.cost) {
      return { ok: false, error: `Limite de découvert dépassée (${TE.sim.formatMoney(spec.cost)} requis).` };
    }

    state.budget -= spec.cost;
    st.built = true;
    state.buildings = state.buildings || [];
    state.buildings.push({
      id: 'bldg-' + (state.nextId++),
      type: b.type,
      name: spec.name,
      stationId: b.stationId,
      assignedLineId: b.type === 'staff_local' ? b.lineId : null,
    });
    TE.sim.logEvent(state, `${spec.icon} ${spec.name} construit`, `Implanté à ${st.name}.`, 'success');
    return { ok: true };
  }

  function computeDraftCosts(state) {
    if (!draftLine) return { stations: 0, km: 0, seine: 0, depot: 0, workers: 0, total: 0, buildSec: 0 };
    const mode = TE.data.MODES[draftLine.mode];
    const startIdx = draftLine.extendLineId ? (draftLine.initialCount || 0) : 0;

    let stationsCost = 0;
    let kmCost = 0;
    let seineCost = 0;
    let buildSec = 0;

    for (let i = startIdx; i < draftLine.stations.length; i++) {
      const st = state.stations[draftLine.stations[i]];
      if (!st) continue;
      stationsCost += st.built ? mode.stationCost * 0.5 : mode.stationCost;
      buildSec += 10;
    }

    const segStart = draftLine.extendLineId ? Math.max(1, draftLine.initialCount || 1) : 1;
    for (let i = segStart; i < draftLine.stations.length; i++) {
      const a = state.stations[draftLine.stations[i - 1]];
      const b = state.stations[draftLine.stations[i]];
      if (!a || !b) continue;
      const dist = TE.sim.stationDistance(a, b);
      kmCost += dist * mode.costPerKm;
      if (TE.sim.crossesSeine(a, b)) {
        seineCost += mode.seineCost;
        buildSec += 20;
      } else {
        buildSec += 10;
      }
    }

    const chosenDepot = draftLine.depotStationId
      ? state.depots.find(d => d.stationId === draftLine.depotStationId && d.mode === draftLine.mode)
      : null;
    const canShareDepot = chosenDepot && (chosenDepot.lineIds || []).length < TE.data.DEPOT_MAX_LINES;
    let depotCost = 0;
    if (!draftLine.extendLineId && !canShareDepot && draftLine.depotStationId) {
      depotCost = mode.depotCost;
    }

    const workersCost = buildSec > 0 ? 15_000 : 0;
    const total = stationsCost + kmCost + seineCost + depotCost + workersCost;
    return { stations: stationsCost, km: kmCost, seine: seineCost, depot: depotCost, workers: workersCost, total, buildSec };
  }

  function finalizeDraft(state) {
    if (!draftLine) return { ok: false, error: 'Aucun brouillon.' };
    if (draftLine.stations.length < 2) return { ok: false, error: 'Il faut au moins 2 gares.' };

    const nbOuvriers = TE.sim.countEmployees(state, 'ouvrier');
    if (nbOuvriers < 1) return { ok: false, error: 'Recrutez au moins 1 ouvrier dans le menu Employés & RH !' };

    const costs = computeDraftCosts(state);
    if (!draftLine.extendLineId && !draftLine.depotStationId) {
      return { ok: false, error: 'La ligne doit être reliée à un dépôt sur une gare (nouveau ou existant max 2 lignes).' };
    }

    if (!draftLine.extendLineId && draftLine.depotStationId) {
      const existingDep = state.depots.find(d => d.stationId === draftLine.depotStationId && d.mode === draftLine.mode);
      if (existingDep && (existingDep.lineIds || []).length >= TE.data.DEPOT_MAX_LINES) {
        return { ok: false, error: `Conflit de dépôt : celui de ${state.stations[draftLine.depotStationId].name} dessert déjà 2 lignes (max).` };
      }
    }

    const allowedCost = state.budget + Math.abs(TE.data.OVERDRAFT_LIMIT);
    if (allowedCost < costs.total) {
      return { ok: false, error: `Découvert maximum dépassé (${TE.sim.formatMoney(costs.total)} requis).` };
    }

    state.budget -= costs.total;

    let line;
    if (draftLine.extendLineId) {
      line = state.lines.find(l => l.id === draftLine.extendLineId);
      line.stations = draftLine.stations.slice();
      line.built = false;
    } else {
      line = {
        id: 'line-' + (state.nextId++),
        name: draftLine.name.trim() || autoLineName(draftLine.mode),
        mode: draftLine.mode,
        color: draftLine.color,
        stations: draftLine.stations.slice(),
        depotStationId: draftLine.depotStationId,
        built: false,
        lengthKm: 0,
        lastDailyPax: 0,
        lastDailyRev: 0,
      };
      state.lines.push(line);
    }

    if (!draftLine.extendLineId && draftLine.depotStationId) {
      let depot = state.depots.find(d => d.stationId === draftLine.depotStationId && d.mode === draftLine.mode);
      if (!depot) {
        depot = {
          id: 'dep-' + (state.nextId++),
          stationId: draftLine.depotStationId,
          mode: draftLine.mode,
          upgrades: 0,
          lineIds: [],
        };
        state.depots.push(depot);
      }
      depot.lineIds = depot.lineIds || [];
      if (!depot.lineIds.includes(line.id)) {
        if (depot.lineIds.length >= TE.data.DEPOT_MAX_LINES) {
          return { ok: false, error: `Le dépôt à ${state.stations[draftLine.depotStationId].name} est déjà utilisé par 2 lignes. Choisissez une autre gare pour le dépôt.` };
        }
        depot.lineIds.push(line.id);
      }
    }

    let dist = 0;
    for (let i = 1; i < line.stations.length; i++) {
      dist += TE.sim.stationDistance(state.stations[line.stations[i - 1]], state.stations[line.stations[i]]);
    }
    line.lengthKm = dist;

    const senBonus = TE.sim.getEmployeeSeniorityBonus(state);
    const speedBonus = Math.max(0.35, 1 - (nbOuvriers - 1) * 0.08 - senBonus * 0.4);
    const totalSec = Math.max(5, Math.round(costs.buildSec * speedBonus));
    state.constructions.push({
      id: 'con-' + (state.nextId++),
      lineId: line.id,
      name: line.name,
      remainingSec: totalSec,
      totalSec,
    });

    TE.sim.logEvent(state, '🏗️ Chantier lancé', `${line.name} (${totalSec}s)`, 'info');
    draftLine = null;
    placingDepot = false;
    return { ok: true, line };
  }

  function updateLineAppearance(state, lineId, name, color) {
    const line = state.lines.find(l => l.id === lineId);
    if (!line) return;
    if (name && name.trim()) line.name = name.trim();
    if (color) line.color = color;
  }

  function deleteLine(state, lineId) {
    const idx = state.lines.findIndex(l => l.id === lineId);
    if (idx < 0) return;
    const line = state.lines[idx];
    state.vehicles = state.vehicles.filter(v => v.lineId !== lineId);
    state.employees.forEach(e => { if (e.assignedLineId === lineId) e.assignedLineId = null; });
    state.depots.forEach(d => { d.lineIds = (d.lineIds || []).filter(id => id !== lineId); });
    const refund = line.lengthKm * TE.data.MODES[line.mode].costPerKm * 0.25;
    state.budget += refund;
    state.lines.splice(idx, 1);
    TE.sim.logEvent(state, '🗑️ Ligne supprimée', `${line.name} (+${TE.sim.formatMoney(refund)})`, 'warn');
  }

  function buyVehicleModel(state, lineId, modelId) {
    const line = state.lines.find(l => l.id === lineId);
    if (!line) return { ok: false, error: 'Ligne introuvable.' };
    const mode = TE.data.MODES[line.mode];
    const model = (mode.models || []).find(m => m.id === modelId) || mode.models[0];

    const depot = state.depots.find(d => d.mode === line.mode && (d.lineIds || []).includes(line.id))
      || state.depots.find(d => d.stationId === line.depotStationId && d.mode === line.mode);
    if (depot) {
      const cap = TE.sim.getDepotCapacity(depot);
      const used = TE.sim.countDepotVehicles(state, depot);
      if (used >= cap) {
        return { ok: false, error: `Dépôt plein (${used}/${cap} places). Agrandissez le dépôt !` };
      }
    }

    const allowedCost = state.budget + Math.abs(TE.data.OVERDRAFT_LIMIT);
    if (allowedCost < model.cost) return { ok: false, error: `Découvert maximum dépassé (${TE.sim.formatMoney(model.cost)}).` };
    state.budget -= model.cost;
    state.vehicles.push({
      id: 'veh-' + (state.nextId++),
      mode: line.mode,
      modelId: model.id,
      modelName: model.name,
      capacity: model.capacity,
      lifeDaysLeft: model.lifeDays,
      totalLifeDays: model.lifeDays,
      energyFactor: model.energyFactor || mode.energyFactor || 1.0,
      lineId: line.id,
      driverSalary: TE.data.DRIVER_SALARY_PER_DAY[line.mode] || 150,
      kmSinceRepair: 0,
      condition: 1.0,
      segIdx: 0, progress: 0, dir: 1,
    });
    return { ok: true };
  }

  function serviceVehicle(state, vehId) {
    const v = state.vehicles.find(item => item.id === vehId);
    if (!v) return { ok: false };
    const mode = TE.data.MODES[v.mode];
    const cost = Math.round(mode.vehicleCost * 0.08);
    const allowedCost = state.budget + Math.abs(TE.data.OVERDRAFT_LIMIT);
    if (allowedCost < cost) return { ok: false, error: `Découvert maximum dépassé (${TE.sim.formatMoney(cost)}).` };
    state.budget -= cost;
    v.condition = 1.0;
    v.kmSinceRepair = 0;
    return { ok: true };
  }

  function scrapVehicle(state, vehId) {
    const idx = state.vehicles.findIndex(v => v.id === vehId);
    if (idx < 0) return;
    const v = state.vehicles[idx];
    const refund = Math.round(TE.data.MODES[v.mode].vehicleCost * 0.15);
    state.budget += refund;
    state.vehicles.splice(idx, 1);
  }

  function transferVehicleToLine(state, vehId, targetLineId) {
    const v = state.vehicles.find(item => item.id === vehId);
    const target = state.lines.find(l => l.id === targetLineId);
    if (!v || !target || target.mode !== v.mode) return { ok: false, error: 'Transfert impossible (mode différent).' };
    const depot = state.depots.find(d => d.mode === target.mode && (d.lineIds || []).includes(target.id))
      || state.depots.find(d => d.stationId === target.depotStationId && d.mode === target.mode);
    if (depot) {
      const cap = TE.sim.getDepotCapacity(depot);
      const used = TE.sim.countDepotVehicles(state, depot);
      if (used >= cap) return { ok: false, error: 'Dépôt de la ligne cible plein.' };
    }
    v.lineId = target.id;
    v.segIdx = 0;
    v.progress = 0;
    return { ok: true };
  }

  function setLineFrequency(state, lineId, freqId) {
    const line = state.lines.find(l => l.id === lineId);
    if (!line || !TE.data.FREQUENCIES[freqId]) return { ok: false };
    line.frequency = freqId;
    TE.sim.logEvent(state, '⏱ Cadencement modifié', `${line.name} passe en mode ${TE.data.FREQUENCIES[freqId].name}.`, 'info');
    return { ok: true };
  }

  function triggerEventAction(state, eventId, actionId) {
    const actions = TE.data.EVENT_ACTIONS[eventId] || [];
    const act = actions.find(a => a.id === actionId);
    if (!act) return { ok: false, error: 'Action introuvable.' };
    state.eventActionsUsed = state.eventActionsUsed || {};
    const key = `${eventId}:${actionId}`;
    if (state.eventActionsUsed[key]) return { ok: false, error: 'Action déjà déployée.' };
    const allowedCost = state.budget + Math.abs(TE.data.OVERDRAFT_LIMIT);
    if (allowedCost < act.cost) return { ok: false, error: `Budget insuffisant (${TE.sim.formatMoney(act.cost)}).` };
    state.budget -= act.cost;
    state.eventActionsUsed[key] = true;
    if (act.satBoost) state.satisfaction = Math.min(100, state.satisfaction + act.satBoost);
    if (act.fraudDelta) state.fraudRate = Math.max(0.01, (state.fraudRate || 0.14) + act.fraudDelta);
    if (act.endEvent) {
      state.events = (state.events || []).filter(e => e.id !== eventId);
    }
    TE.sim.logEvent(state, act.name, `${act.desc} (-${TE.sim.formatMoney(act.cost)})`, 'success');
    return { ok: true };
  }

  function upgradeStation(state, stationId) {
    const st = state.stations[stationId];
    if (!st) return { ok: false };
    const lvl = st.level || 1;
    if (lvl >= TE.data.STATION_MAX_LEVEL) return { ok: false, error: 'Niveau maximum atteint (Niveau 3).' };
    const cost = TE.data.STATION_UPGRADE_COST * lvl;
    const allowedCost = state.budget + Math.abs(TE.data.OVERDRAFT_LIMIT);
    if (allowedCost < cost) return { ok: false, error: `Découvert maximum dépassé (${TE.sim.formatMoney(cost)}).` };
    state.budget -= cost;
    st.level = lvl + 1;
    TE.sim.logEvent(state, '🚉 Gare améliorée', `${st.name} passe au niveau ${st.level} (+25% affluence).`, 'success');
    return { ok: true };
  }

  function upgradeDepot(state, depotId) {
    const depot = state.depots.find(d => d.id === depotId || d.stationId === depotId);
    if (!depot) return { ok: false };
    const cost = TE.data.DEPOT_UPGRADE_COST * ((depot.upgrades || 0) + 1);
    const allowedCost = state.budget + Math.abs(TE.data.OVERDRAFT_LIMIT);
    if (allowedCost < cost) return { ok: false, error: `Découvert maximum dépassé (${TE.sim.formatMoney(cost)}).` };
    state.budget -= cost;
    depot.upgrades = (depot.upgrades || 0) + 1;
    TE.sim.logEvent(state, '🏭 Dépôt agrandi', `Capacité augmentée de +${TE.data.DEPOT_UPGRADE_SLOTS} véhicules.`, 'success');
    return { ok: true };
  }

  function acceptHireOffer(state, offerId) {
    const idx = (state.hireOffers || []).findIndex(o => o.id === offerId);
    if (idx < 0) return { ok: false };
    const offer = state.hireOffers[idx];
    const allowedCost = state.budget + Math.abs(TE.data.OVERDRAFT_LIMIT);
    if (allowedCost < offer.hireBonus) return { ok: false, error: `Découvert maximum dépassé (${TE.sim.formatMoney(offer.hireBonus)}).` };
    state.budget -= offer.hireBonus;
    state.employees.push({
      id: 'emp-' + (state.nextId++),
      name: offer.name,
      role: offer.role,
      contract: offer.contract,
      daysLeft: offer.contract === 'CDD' ? (offer.contractDays || 14) : null,
      seniorityDays: 0,
      salary: offer.salary,
      assignedLineId: null,
    });
    state.hireOffers.splice(idx, 1);
    TE.sim.logEvent(state, '🤝 Annonce acceptée', `${offer.name} (${offer.contract}) recruté.`, 'info');
    return { ok: true };
  }

  function refuseHireOffer(state, offerId) {
    state.hireOffers = (state.hireOffers || []).filter(o => o.id !== offerId);
    TE.sim.logEvent(state, '✖ Annonce refusée', 'L\'offre a été retirée de la liste.', 'info');
  }

  function assignEmployeeToLine(state, empId, lineId) {
    const emp = state.employees.find(e => e.id === empId);
    if (!emp) return { ok: false, error: 'Employé introuvable.' };
    if (!lineId) {
      emp.assignedLineId = null;
      return { ok: true };
    }
    if (!TE.sim.hasStaffLocalForLine(state, lineId)) {
      return { ok: false, error: 'Impossible : construisez d\'abord un Local Personnel pour cette ligne (mode Bâtiments).' };
    }
    const alreadyOnOther = emp.assignedLineId && emp.assignedLineId !== lineId;
    if (alreadyOnOther) {
      return { ok: false, error: 'Cet employé est déjà assigné à une autre ligne (retirez-le d\'abord).' };
    }
    emp.assignedLineId = lineId;
    return { ok: true };
  }

  function renewCdd(state, pendingId) {
    const idx = (state.pendingCddRenewals || []).findIndex(p => p.id === pendingId);
    if (idx < 0) return { ok: false };
    const p = state.pendingCddRenewals[idx];
    state.pendingCddRenewals.splice(idx, 1);
    state.employees.push({
      id: 'emp-' + (state.nextId++),
      name: p.name,
      role: p.role,
      contract: 'CDD',
      daysLeft: p.contractDays || 14,
      seniorityDays: p.seniorityDays || 0,
      salary: p.salary,
      assignedLineId: p.assignedLineId || null,
    });
    TE.sim.logEvent(state, '📄 CDD renouvelé', `Le contrat de ${p.name} est prolongé.`, 'info');
    return { ok: true };
  }

  function dismissCdd(state, pendingId) {
    state.pendingCddRenewals = (state.pendingCddRenewals || []).filter(p => p.id !== pendingId);
  }

  function fireEmployee(state, empId) {
    const emp = state.employees.find(e => e.id === empId);
    if (!emp) return { ok: false };
    if (emp.contract === 'CDI') {
      const sev = TE.data.CDI_SEVERANCE_COST;
      const allowedCost = state.budget + Math.abs(TE.data.OVERDRAFT_LIMIT);
      if (allowedCost < sev) return { ok: false, error: `Découvert maximum dépassé (indemnité ${TE.sim.formatMoney(sev)}).` };
      state.budget -= sev;
    }
    state.employees = state.employees.filter(e => e.id !== empId);
    return { ok: true };
  }

  function acceptLoan(state, offerId) {
    if ((state.loans || []).length >= TE.data.MAX_ACTIVE_LOANS) {
      return { ok: false, error: `Limite atteinte : maximum ${TE.data.MAX_ACTIVE_LOANS} emprunts simultanés.` };
    }
    const offer = (state.loanOffers || []).find(o => o.id === offerId);
    if (!offer) return { ok: false };
    state.budget += offer.amount;
    state.loans.push({
      id: 'active-' + (state.nextId++),
      name: offer.name,
      amount: offer.amount,
      remaining: Math.round(offer.amount * (1 + offer.rate)),
      dailyPayment: offer.dailyPayment,
      rate: offer.rate,
      daysLeft: offer.days,
    });
    state.loanOffers = state.loanOffers.filter(o => o.id !== offerId);
    TE.sim.logEvent(state, '🏦 Emprunt accepté', `+${TE.sim.formatMoney(offer.amount)}`, 'info');
    return { ok: true };
  }

  function refuseLoan(state, offerId) {
    state.loanOffers = (state.loanOffers || []).filter(o => o.id !== offerId);
  }

  function payOffLoan(state, loanId) {
    const idx = (state.loans || []).findIndex(l => l.id === loanId);
    if (idx < 0) return { ok: false };
    const loan = state.loans[idx];
    const payoff = Math.round(loan.remaining * 0.95);
    const allowedCost = state.budget + Math.abs(TE.data.OVERDRAFT_LIMIT);
    if (allowedCost < payoff) return { ok: false, error: `Découvert maximum dépassé (${TE.sim.formatMoney(payoff)}).` };
    state.budget -= payoff;
    state.loans.splice(idx, 1);
    TE.sim.logEvent(state, '🏦 Remboursement anticipé', `${loan.name} soldé pour ${TE.sim.formatMoney(payoff)}.`, 'success');
    return { ok: true };
  }

  function buyAdCampaign(state, campaignId) {
    const camp = TE.data.AD_CAMPAIGNS.find(c => c.id === campaignId);
    if (!camp) return { ok: false };
    const allowedCost = state.budget + Math.abs(TE.data.OVERDRAFT_LIMIT);
    if (allowedCost < camp.cost) return { ok: false, error: 'Découvert maximum dépassé.' };
    state.budget -= camp.cost;
    state.activeAds.push({ id: camp.id, name: camp.name, paxBoost: camp.paxBoost, endTime: state.date.getTime() + camp.durationDays * 86400 * 1000 });
    state.satisfaction = Math.min(100, state.satisfaction + camp.satBoost);
    TE.sim.logEvent(state, '📢 Campagne de pub', `${camp.name} lancée.`, 'info');
    return { ok: true };
  }

  function setTicketPrice(state, mode, price) {
    const base = TE.data.MODES[mode].baseTicket;
    const min = +(base * 0.75).toFixed(2);
    const max = +(base * 1.25).toFixed(2);
    state.ticketPrices[mode] = Math.max(min, Math.min(max, price));
  }

  function setActivePass(state, passId) {
    if (TE.data.NAVIGO_PASSES[passId]) {
      state.activePassId = passId;
    }
  }

  function markAlertsRead(state) {
    (state.alerts || []).forEach(a => { a.unread = false; });
  }


  function acceptInvestorOffer(state) {
    if (!state.investorOffer) return { ok: false };
    const { lineId, lineName, offerPrice } = state.investorOffer;
    const idx = state.lines.findIndex(l => l.id === lineId);
    if (idx >= 0) {
      state.vehicles = state.vehicles.filter(v => v.lineId !== lineId);
      state.employees.forEach(e => { if (e.assignedLineId === lineId) e.assignedLineId = null; });
      state.depots.forEach(d => { d.lineIds = (d.lineIds || []).filter(id => id !== lineId); });
      state.lines.splice(idx, 1);
    }
    state.budget += offerPrice;
    state.investorOffer = null;
    state.investorCooldownDays = 7;
    TE.sim.logEvent(state, '💼 Ligne vendue', `${lineName} rachetée par l'investisseur (+${TE.sim.formatMoney(offerPrice)}).`, 'warn');
    return { ok: true };
  }

  function refuseInvestorOffer(state) {
    state.investorOffer = null;
    state.investorCooldownDays = 5;
    TE.sim.logEvent(state, '✖ Offre refusée', 'Vous avez refusé le rachat. Attention à la faillite à -100 M€ !', 'warn');
  }


  function negotiateUnion(state, mode) {
    if (mode === 'raise') {
      const cost = Math.max(50_000, state.employees.length * 15_000);
      state.budget -= cost;
      state.employees.forEach(e => { e.salary = Math.round(e.salary * 1.05); });
      state.unionTension = Math.max(0, (state.unionTension || 0) - 35);
      state.strikeActive = false;
      state.satisfaction = Math.min(100, state.satisfaction + 6);
      TE.sim.logEvent(state, '🤝 Accord salarial signé', `+5% salaires (-${TE.sim.formatMoney(cost)}). Fin de la grève !`, 'success');
      return { ok: true };
    } else {
      state.unionTension = Math.max(0, (state.unionTension || 0) - 12);
      state.satisfaction = Math.min(100, state.satisfaction + 2);
      TE.sim.logEvent(state, '🗣️ Dialogue social ouvert', 'La tension syndicale baisse légèrement.', 'info');
      return { ok: true };
    }
  }

  function signMunicipalContract(state, contractId) {
    const spec = (TE.data.MUNICIPAL_CONTRACTS || []).find(c => c.id === contractId);
    if (!spec) return { ok: false, error: 'Contrat introuvable.' };
    state.activeContracts = state.activeContracts || [];
    if (state.activeContracts.some(c => c.id === contractId)) {
      return { ok: false, error: 'Ce contrat est déjà actif.' };
    }
    const builtCount = state.lines.filter(l => l.built).length;
    if (builtCount < spec.minLines) {
      return { ok: false, error: `Requiert au moins ${spec.minLines} ligne(s) en service.` };
    }
    state.activeContracts.push({ ...spec, daysLeft: spec.durationDays });
    TE.sim.logEvent(state, '📜 Contrat signé', `${spec.name} (+${TE.sim.formatMoney(spec.annualSubsidy)}/an).`, 'success');
    return { ok: true };
  }

  function trainEmployees(state) {
    const cost = Math.max(40_000, state.employees.length * 8_000);
    if (state.budget + Math.abs(TE.data.OVERDRAFT_LIMIT) < cost) {
      return { ok: false, error: 'Budget insuffisant pour la formation.' };
    }
    state.budget -= cost;
    state.trainingLevel = (state.trainingLevel || 0) + 1;
    state.employees.forEach(e => { e.seniorityDays = (e.seniorityDays || 0) + 5; });
    state.satisfaction = Math.min(100, state.satisfaction + 3);
    TE.sim.logEvent(state, '🎓 Formation réalisée', `Équipe formée (Niv. ${state.trainingLevel}, -${TE.sim.formatMoney(cost)}).`, 'success');
    return { ok: true };
  }

  return {
    negotiateUnion, signMunicipalContract, trainEmployees,
    startDraft, startExtendDraft, addStationToDraft, undoLastStation, reverseDraftStations,
    setPlacingDepot, isPlacingDepot, cancelDraft, getDraft,
    setDraftColor, setDraftName,
    setBuildingDraftType, setBuildingDraftMode, setBuildingDraftStation, setBuildingDraftLine, getBuildingDraft,
    attachLineToDepot, buildStructure,
    computeDraftCosts, finalizeDraft,
    updateLineAppearance, deleteLine, buyVehicleModel, setLineFrequency, triggerEventAction, serviceVehicle, scrapVehicle, transferVehicleToLine,
    upgradeStation, upgradeDepot,
    acceptHireOffer, refuseHireOffer, assignEmployeeToLine, renewCdd, dismissCdd, fireEmployee,
    acceptLoan, refuseLoan, payOffLoan,
    buyAdCampaign, setTicketPrice, setActivePass, markAlertsRead, acceptInvestorOffer, refuseInvestorOffer,
  };
})();
