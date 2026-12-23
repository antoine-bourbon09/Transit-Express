// ============================================================
// SIMULATION — Transit Express v17
// ============================================================

TE.sim = (() => {

  function newGameState(username) {
    const stations = {};
    TE.data.STATIONS.forEach(s => {
      stations[s.id] = { built: false, level: 1, ...s };
    });
    ['chatelet', 'gare-nord', 'gare-lyon', 'st-lazare'].forEach(id => {
      stations[id].built = true;
    });

    const state = {
      username,
      version: 17,
      date: new Date(2024, 0, 1, 6, 0, 0),
      budget: TE.data.ECONOMY.startingBudget,
      dailyDelta: 0,
      satisfaction: 85,
      finePrice: 70,
      finesCountToday: 0,
      finesTotalRevenue: 0,
      finesTotalCount: 0,
      fraudRate: TE.data.ECONOMY.baseFraudRate,
      brigadeActive: false,
      lines: [],
      depots: [],
      buildings: [],
      stations,
      vehicles: [],
      employees: [
        { id: 'emp-1', name: 'Pierre Moreau', role: 'ouvrier', contract: 'CDI', daysLeft: null, seniorityDays: 5, salary: 130, assignedLineId: null },
        { id: 'emp-2', name: 'Paul Bernard',  role: 'ouvrier', contract: 'CDD', daysLeft: 21,   seniorityDays: 2, salary: 95,  assignedLineId: null },
      ],
      hireOffers: TE.data.HIRE_OFFERS.map(o => ({ ...o })),
      pendingCddRenewals: [],
      constructions: [],
      loans: [],
      loanOffers: [],
      ticketPrices: { bus: 2, tram: 4, metro: 25, rer: 2.55, intercite: 14.00 },
      activePassId: 'navigo_mois',
      events: [],
      activeAds: [],
      eventLog: [],
      alerts: [],
      pendingToasts: [],
      history: [
        { label: '1 janv. 06:00', budget: TE.data.ECONOMY.startingBudget, pax: 0, sat: 85, delta: 0 }
      ],
      stats: {
        totalPassengers: 0,
        totalRevenue: 0,
        dailyRevenue: 0,
        dailyExpenses: 0,
        dailyPassengers: 0,
      },
      nextId: 10,
      gameOver: false,
      investorOffer: null,
      investorCooldownDays: 0,
      completedMilestones: [],
      mapOverlays: { zones: false, hubs: false, flow: false, demand: false },
      eventActionsUsed: {},
      // v16 : Entreprise, Comptabilité, Syndicats, Contrats, Progression
      companyPhase: 1,
      unionTension: 18,
      strikeActive: false,
      activeContracts: [],
      accounting: {
        salaries: 0,
        energy: 0,
        maintenance: 0,
        infrastructure: 0,
        insurance: 0,
        taxes: 0,
        advertising: 0,
        debt: 0,
        subsidies: 0,
        depreciation: 0,
        ticketsRevenue: 0,
        finesRevenue: 0,
      },
      selectedFirmId: 'idf_travaux',
      trainingLevel: 0,
    };

    if (state.investorCooldownDays > 0) state.investorCooldownDays -= 1;
    checkFinancialThresholds(state);
    generateDailyLoanOffers(state);
    return state;
  }

  function formatMoney(n) {
    if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2) + ' Md€';
    if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2) + ' M€';
    if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(0) + ' k€';
    return Math.round(n) + ' €';
  }

  const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin',
                  'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

  function formatDate(d) {
    return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  }

  function formatTime(d) {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function stationDistance(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy) / 10;
  }

  function crossesSeine(a, b) {
    const seineY = (x) => 495 + (x < 300 ? (300 - x) * 0.35 : 0);
    const sideA = a.y - seineY(a.x);
    const sideB = b.y - seineY(b.x);
    return (sideA * sideB) < 0;
  }

  function countEmployees(state, role) {
    return (state.employees || []).filter(e => e.role === role).length;
  }

  function hasControlCenter(state) {
    return (state.buildings || []).some(b => b.type === 'control_center');
  }

  function hasStaffLocalForLine(state, lineId) {
    return (state.buildings || []).some(b => b.type === 'staff_local' && b.assignedLineId === lineId);
  }

  function getEmployeeSeniorityBonus(state) {
    const totalDays = (state.employees || []).reduce((acc, e) => acc + (e.seniorityDays || 0), 0);
    return Math.min(0.25, totalDays * 0.002);
  }

  function getDepotCapacity(depot) {
    return TE.data.DEPOT_BASE_CAPACITY + ((depot.upgrades || 0) * TE.data.DEPOT_UPGRADE_SLOTS);
  }

  function countDepotVehicles(state, depot) {
    const lineIds = (depot.lineIds || []);
    const byLine = new Set(lineIds);
    return state.vehicles.filter(v => byLine.has(v.lineId)).length;
  }

  function getDepotForLine(state, line) {
    if (!line) return null;
    return state.depots.find(d => d.mode === line.mode && (d.lineIds || []).includes(line.id))
      || state.depots.find(d => d.stationId === line.depotStationId && d.mode === line.mode)
      || null;
  }

  function checkFinancialThresholds(state) {
    if (state.gameOver) return;
    if (state.budget <= TE.data.BANKRUPTCY_LIMIT) {
      state.gameOver = true;
      state.investorOffer = null;
      logEvent(state, '💀 FAILLITE', `Votre dette a atteint ${formatMoney(state.budget)}. Partie terminée !`, 'danger');
      return;
    }
    if (state.budget <= TE.data.INVESTOR_TRIGGER && !state.investorOffer && (state.investorCooldownDays || 0) <= 0) {
      const builtLines = (state.lines || []).filter(l => l.built);
      if (builtLines.length > 0) {
        const target = builtLines.reduce((best, l) => ((l.lengthKm || 1) > (best.lengthKm || 1) ? l : best), builtLines[0]);
        const mode = TE.data.MODES[target.mode];
        const offerPrice = Math.max(25_000_000, Math.round((target.lengthKm || 5) * mode.costPerKm * 0.85));
        state.investorOffer = {
          lineId: target.id,
          lineName: target.name,
          offerPrice,
          reason: `Budget critique (${formatMoney(state.budget)}). Un fonds privé propose de racheter la ligne ${target.name} pour renflouer la trésorerie.`,
        };
        logEvent(state, '💼 Offre de rachat', `Un investisseur propose ${formatMoney(offerPrice)} pour racheter ${target.name}.`, 'warn');
      }
    }
  }

  function generateDailyLoanOffers(state) {
    const activeCount = (state.loans || []).length;
    if (activeCount >= TE.data.MAX_ACTIVE_LOANS) {
      state.loanOffers = [];
      return;
    }
    const penalty = activeCount * 0.03;
    const offers = [
      { id: 'loan-1', name: 'Prêt Trésorerie', amount: 1_000_000, rate: 0.045 + penalty, days: 45 },
      { id: 'loan-2', name: 'Prêt Réseau', amount: 2_500_000, rate: 0.065 + penalty, days: 75 },
    ];
    offers.forEach(o => {
      const totalToRepay = o.amount * (1 + o.rate);
      o.dailyPayment = Math.round(totalToRepay / o.days);
    });
    state.loanOffers = offers;
  }

  function advanceTime(state, hours, realDt, speedMult = 1) {
    const beforeDate = new Date(state.date.getTime());
    const beforeHour = state.date.getHours();
    state.date = new Date(state.date.getTime() + hours * 3600 * 1000);

    processConstructions(state, realDt);
    moveVehicles(state, realDt, speedMult);
    processEvents(state);
    processHourly(state, hours);

    if (state.date.getHours() !== beforeHour || state.date.getDate() !== beforeDate.getDate()) {
      recordHistoryPoint(state);
    }

    checkFinancialThresholds(state);
    if (state.date.getDate() !== beforeDate.getDate() ||
        state.date.getMonth() !== beforeDate.getMonth()) {
      processDaily(state);
    }
  }

  function recordHistoryPoint(state) {
    if (!state.history) state.history = [];
    const label = `${state.date.getDate()} ${MONTHS[state.date.getMonth()]} ${formatTime(state.date)}`;
    const last = state.history[state.history.length - 1];
    if (last && last.label === label) return;
    state.history.push({
      label,
      budget: Math.round(state.budget),
      pax: Math.round(state.stats.dailyPassengers),
      sat: Math.round(state.satisfaction),
      delta: Math.round(state.dailyDelta),
    });
    if (state.history.length > 96) state.history.shift();
  }

  function processConstructions(state, realDt) {
    if (!state.constructions || state.constructions.length === 0) return;
    const nbOuvriers = Math.max(1, countEmployees(state, 'ouvrier'));
    const speedFactor = 1 + (nbOuvriers - 1) * 0.25 + getEmployeeSeniorityBonus(state);

    const remaining = [];
    for (const c of state.constructions) {
      c.remainingSec -= realDt * speedFactor;
      if (c.remainingSec <= 0) {
        const line = state.lines.find(l => l.id === c.lineId);
        if (line) {
          line.built = true;
          line.stations.forEach(sid => {
            if (state.stations[sid]) state.stations[sid].built = true;
          });
          logEvent(state, '🏗️ Chantier terminé', `${line.name} est opérationnelle !`, 'success');
        }
      } else {
        remaining.push(c);
      }
    }
    state.constructions = remaining;
  }

  function moveVehicles(state, realDt, speedMult) {
    const mult = Math.max(1, speedMult);
    for (const v of state.vehicles) {
      const line = state.lines.find(l => l.id === v.lineId);
      if (!line || !line.built || line.stations.length < 2) continue;
      if (v.segIdx === undefined) { v.segIdx = 0; v.progress = 0; v.dir = 1; }
      const baseSpeed = 0.22 + (TE.data.MODES[v.mode].speedKmh / 140);
      v.progress += realDt * baseSpeed * mult * v.dir;
      if (v.dir === 1 && v.progress >= 1) {
        if (v.segIdx >= line.stations.length - 2) {
          v.segIdx = line.stations.length - 2;
          v.progress = 1;
          v.dir = -1;
        } else {
          v.segIdx += 1;
          v.progress = 0;
        }
      } else if (v.dir === -1 && v.progress <= 0) {
        if (v.segIdx <= 0) {
          v.segIdx = 0;
          v.progress = 0;
          v.dir = 1;
        } else {
          v.segIdx -= 1;
          v.progress = 1;
        }
      }
    }
  }

  function getAdMultiplier(state) {
    const now = state.date.getTime();
    state.activeAds = (state.activeAds || []).filter(ad => ad.endTime > now);
    let mult = 1;
    for (const ad of state.activeAds) mult *= ad.paxBoost;
    return mult;
  }

  function getStationLinesCount(state, stationId) {
    return state.lines.filter(l => l.built && l.stations.includes(stationId)).length;
  }

  function getZoneProfile(zone, hour, isWeekend) {
    if (zone === 'paris') {
      const parisTimeMult = (hour >= 7 && hour <= 22) ? 1.18 : 0.65;
      return { baseFactor: 0.00075 * parisTimeMult, regularShare: 0.52 };
    }
    if (zone === 'petite') {
      const pendulaire = ((hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19)) ? 1.32 : 0.85;
      return { baseFactor: 0.00064 * pendulaire, regularShare: 0.72 };
    }
    // grande couronne (zones 4-5)
    const grandeFactor = isWeekend ? 0.52 : (((hour >= 6 && hour <= 8) || (hour >= 17 && hour <= 20)) ? 1.25 : 0.58);
    return { baseFactor: 0.00050 * grandeFactor, regularShare: 0.82 };
  }

  function computeLineHourlyStats(state, line, hours, adMult, nbControleurs, nbQG, seniorityBonus) {
    const mode = TE.data.MODES[line.mode];
    const hour = state.date.getHours();
    let hourFactor = TE.data.HOUR_FACTORS[hour] || 1;
    const isWeekend = state.date.getDay() === 0 || state.date.getDay() === 6;
    if (isWeekend) hourFactor *= 0.65;
    hourFactor *= eventMultiplierForLine(state, line) * adMult;

    let stationsDemand = 0;
    let hubBonus = 1.0;
    let avgRegularShare = 0;
    let validStations = 0;

    line.stations.forEach(sid => {
      const st = state.stations[sid];
      if (!st || st.tempClosed) return;
      validStations += 1;
      const lvl = st.level || 1;
      const lvlMultiplier = 1 + (lvl - 1) * 0.25;
      const zProf = getZoneProfile(st.zone || 'paris', hour, isWeekend);
      stationsDemand += st.pop * lvlMultiplier * zProf.baseFactor;
      avgRegularShare += zProf.regularShare;

      const linesHere = getStationLinesCount(state, sid);
      if (linesHere >= 2) hubBonus += 0.06 * (linesHere - 1);
    });

    avgRegularShare = validStations > 0 ? Math.min(1, avgRegularShare / validStations) : 0.65;
    hubBonus = Math.min(1.5, hubBonus);

    const lineVehicles = state.vehicles.filter(v => v.lineId === line.id && !v.downDays);
    const lenKm = Math.max(2, line.lengthKm || 5);
    const freqSpec = TE.data.FREQUENCIES[line.frequency || 'standard'] || TE.data.FREQUENCIES.standard;
    const freqFactor = Math.min(1.65, (0.72 + (lineVehicles.length * 14) / lenKm) * freqSpec.speedMult);

    const ticketPrice = state.ticketPrices[line.mode] || mode.baseTicket;
    const priceRatio = ticketPrice / mode.baseTicket;
    const satElasticity = (state.satisfaction - 50) / 250;
    const priceFactor = Math.max(0.55, Math.min(1.35, (1.25 - 0.28 * priceRatio) + satElasticity));

    const rawDemand = stationsDemand * hourFactor * hubBonus * freqFactor * priceFactor;
    const qgBonus = 1 + Math.min(0.45, nbQG * 0.06) + seniorityBonus * 0.4;
    // v10 (Prop 4) : impact concret du personnel assigné à la ligne
    const lineAssigned = (state.employees || []).filter(e => e.assignedLineId === line.id);
    const lineCtrl = lineAssigned.filter(e => e.role === 'controleur').length;
    const lineSec = lineAssigned.filter(e => e.role === 'securite').length;
    const lineNet = lineAssigned.filter(e => e.role === 'nettoyage').length;
    const lineQg = lineAssigned.filter(e => e.role === 'qg').length;
    const localFraudRate = Math.max(0.01, state.fraudRate - lineCtrl * 0.025 - lineSec * 0.01);

    const totalCap = lineVehicles.reduce((sum, v) => sum + (v.capacity || mode.capacity) * Math.max(0.35, v.condition || 1), 0) * qgBonus * freqSpec.capMult * (1 + lineQg * 0.08) * (state.strikeActive ? 0.5 : 1);

    const embarked = Math.min(rawDemand, totalCap, TE.data.PARIS_POP_CAP * 0.08);
    const leftBehind = Math.max(0, rawDemand - embarked);
    const pax = Math.max(0, embarked * hours);

    line._hourLeftBehindAcc = (line._hourLeftBehindAcc || 0) + leftBehind * hours;
    line._lastOccupationPct = totalCap > 0 ? Math.min(150, Math.round((rawDemand / totalCap) * 100)) : 0;
    line._satLocalBonus = (lineSec * 0.015 + lineNet * 0.015 + freqSpec.satDelta);

    const passObj = TE.data.NAVIGO_PASSES[state.activePassId] || TE.data.NAVIGO_PASSES.navigo_mois;
    const passDailyPrice = passObj.monthlyPrice / 60; // abonnement réparti sur 2 trajets par jour
    const avgTicket = passDailyPrice * avgRegularShare + ticketPrice * (1 - avgRegularShare);
    const yieldByMode = { bus: 2, tram: 4, metro: 25, rer: 40, intercite: 3 }[line.mode] || 1; // équilibrage v19
    const ticketRevenue = pax * avgTicket * (1 - localFraudRate) * yieldByMode;

    const ccBonus = hasControlCenter(state) ? 1.25 : 1.0;
    const finesCaught = pax * localFraudRate * Math.min(0.65, (nbControleurs * 0.075 + lineCtrl * 0.09) * ccBonus);
    const fineRevenue = finesCaught * (state.finePrice || 70);

    state.finesCountToday += finesCaught;
    state.finesTotalCount += finesCaught;
    state.finesTotalRevenue += fineRevenue;

    return { pax, revenue: ticketRevenue + fineRevenue, lineVehicles };
  }

  function processHourly(state, hours) {
    let totalPax = 0;
    let totalRev = 0;
    let peakCrowdingPenalty = 0;
    const adMult = getAdMultiplier(state);

    const unassigned = (state.employees || []).filter(e => !e.assignedLineId);
    const nbSecurite = unassigned.filter(e => e.role === 'securite').length;
    const nbControleurs = unassigned.filter(e => e.role === 'controleur').length;
    const nbNettoyage = unassigned.filter(e => e.role === 'nettoyage').length;
    const nbQG = unassigned.filter(e => e.role === 'qg').length;
    let localSatBonusSum = 0;
    let builtLineCount = 0;
    const seniorityBonus = getEmployeeSeniorityBonus(state);

    const brigadeBonus = state.brigadeActive ? 0.04 : 0;
    const ccFraudReduction = hasControlCenter(state) ? 0.025 : 0;
    state.fraudRate = Math.max(0.01, TE.data.ECONOMY.baseFraudRate - nbControleurs * 0.018 - seniorityBonus * 0.05 - brigadeBonus - ccFraudReduction);

    const hour = state.date.getHours();
    const isPeak = (hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19);

    for (const line of state.lines) {
      if (!line.built || line.tempClosed) {
        line.lastDailyPax = line.lastDailyPax || 0;
        line.lastDailyRev = line.lastDailyRev || 0;
        continue;
      }
      builtLineCount += 1;
      const res = computeLineHourlyStats(state, line, hours, adMult, nbControleurs, nbQG, seniorityBonus);
      localSatBonusSum += (line._satLocalBonus || 0);
      totalPax += res.pax;
      totalRev += res.revenue;
      line._hourPaxAcc = (line._hourPaxAcc || 0) + res.pax;
      line._hourRevAcc = (line._hourRevAcc || 0) + res.revenue;

      if (isPeak && res.lineVehicles.length > 0) {
        const cap = res.lineVehicles.reduce((s, v) => s + (v.capacity || 80) * (v.condition || 1), 0);
        if (res.pax / Math.max(1, hours) > cap * 0.95) {
          peakCrowdingPenalty += 0.03 * hours;
        }
      }

      for (const v of res.lineVehicles) {
        const mode = TE.data.MODES[v.mode];
        v.kmSinceRepair = (v.kmSinceRepair || 0) + mode.speedKmh * hours;
        v.condition = Math.max(0.35, (v.condition ?? 1) - mode.speedKmh * hours * 0.000014);
      }
    }

    const avgLocalSatBonus = builtLineCount > 0 ? (localSatBonusSum / builtLineCount) : 0;
    const ccSatBonus = hasControlCenter(state) ? 0.02 : 0;
    const strikePenalty = state.strikeActive ? 0.12 * hours : 0;
    const satDelta = (((nbSecurite * 0.012) + (nbNettoyage * 0.014) + avgLocalSatBonus + ccSatBonus + (state.brigadeActive ? 0.06 : 0) + (seniorityBonus * 0.05)) * hours) - peakCrowdingPenalty - strikePenalty;
    state.satisfaction = Math.max(0, Math.min(100, state.satisfaction + satDelta));

    state.budget += totalRev;
    state.stats.totalPassengers += totalPax;
    state.stats.totalRevenue += totalRev;
    state.stats.dailyPassengers += totalPax;
    state.stats.dailyRevenue += totalRev;
  }

  function processDaily(state) {
    const survivingVehicles = [];
    for (const v of state.vehicles) {
      v.lifeDaysLeft = (v.lifeDaysLeft ?? TE.data.MODES[v.mode].lifeDays) - 1;
      if (v.lifeDaysLeft <= 0) {
        const line = state.lines.find(l => l.id === v.lineId);
        logEvent(state, '💥 Véhicule hors service', `${v.modelName || v.mode} sur ${line ? line.name : 'ligne'} est détruit !`, 'danger');
      } else {
        survivingVehicles.push(v);
      }
    }
    state.vehicles = survivingVehicles;

    const activeEmployees = [];
    for (const emp of state.employees || []) {
      emp.seniorityDays = (emp.seniorityDays || 0) + 1;
      if (emp.contract === 'CDD' && typeof emp.daysLeft === 'number') {
        emp.daysLeft -= 1;
        if (emp.daysLeft <= 0) {
          state.pendingCddRenewals.push({
            id: 'cdd-' + (state.nextId++),
            name: emp.name,
            role: emp.role,
            salary: emp.salary,
            contractDays: 14,
            seniorityDays: emp.seniorityDays,
            assignedLineId: emp.assignedLineId || null,
          });
          logEvent(state, '📄 Fin de CDD', `Le CDD de ${emp.name} est arrivé à échéance.`, 'warn');
          continue;
        }
      }
      activeEmployees.push(emp);
    }
    state.employees = activeEmployees;

    // Renouvellement des annonces RH si moins de 4 disponibles
    if ((state.hireOffers || []).length < 4) {
      const fn = TE.data.EXTRA_FIRST_NAMES[Math.floor(Math.random() * TE.data.EXTRA_FIRST_NAMES.length)];
      const ln = TE.data.EXTRA_LAST_NAMES[Math.floor(Math.random() * TE.data.EXTRA_LAST_NAMES.length)];
      const template = TE.data.HIRE_OFFERS[Math.floor(Math.random() * TE.data.HIRE_OFFERS.length)];
      state.hireOffers.push({
        ...template,
        id: 'offer-' + (state.nextId++),
        name: `${fn} ${ln}`,
      });
    }

    for (const line of state.lines) {
      const mode = TE.data.MODES[line.mode];
      const freqSpec = TE.data.FREQUENCIES[line.frequency || 'standard'] || TE.data.FREQUENCIES.standard;
      const lVehs = state.vehicles.filter(v => v.lineId === line.id);
      const lineAssigned = (state.employees || []).filter(e => e.assignedLineId === line.id);
      const lineOuv = lineAssigned.filter(e => e.role === 'ouvrier').length;
      const maintDisc = Math.max(0.65, 1 - lineOuv * 0.08);
      const lMaint = lVehs.reduce((acc, v) => acc + (mode.vehicleMaintenance / 30) * (v.energyFactor || mode.energyFactor || 1.0) * freqSpec.costMult * maintDisc, 0);
      const lDrivers = lVehs.reduce((acc, v) => acc + (v.driverSalary || TE.data.DRIVER_SALARY_PER_DAY[v.mode] || 150), 0);
      const lStaff = lineAssigned.reduce((acc, e) => acc + e.salary, 0);
      line.lastDailyPax = Math.round(line._hourPaxAcc || 0);
      line.lastDailyRev = Math.round(line._hourRevAcc || 0);
      line.lastLeftBehind = Math.round(line._hourLeftBehindAcc || 0);
      line.lastDailyCost = Math.round(lMaint + lDrivers + lStaff);
      line._hourPaxAcc = 0;
      line._hourRevAcc = 0;
      line._hourLeftBehindAcc = 0;
    }
    state.finesCountToday = 0;

    let maintCost = 0;
    let driverSalaryCost = 0;
    for (const v of state.vehicles) {
      const mode = TE.data.MODES[v.mode];
      const line = state.lines.find(l => l.id === v.lineId);
      const freqSpec = TE.data.FREQUENCIES[line?.frequency || 'standard'] || TE.data.FREQUENCIES.standard;
      const lineOuv = line ? (state.employees || []).filter(e => e.assignedLineId === line.id && e.role === 'ouvrier').length : 0;
      const maintDisc = Math.max(0.65, 1 - lineOuv * 0.08);
      const eFactor = v.energyFactor || mode.energyFactor || 1.0;
      maintCost += (mode.vehicleMaintenance / 30) * eFactor * freqSpec.costMult * maintDisc;
      driverSalaryCost += (v.driverSalary || TE.data.DRIVER_SALARY_PER_DAY[v.mode] || 150);
    }

    let salaryCost = 0;
    for (const emp of state.employees || []) {
      salaryCost += emp.salary;
    }
    if (state.brigadeActive) salaryCost += TE.data.BRIGADE_COST_PER_DAY;

    let loanCost = 0;
    const activeLoans = [];
    for (const l of state.loans || []) {
      loanCost += l.dailyPayment;
      l.remaining -= l.dailyPayment;
      l.daysLeft -= 1;
      if (l.daysLeft > 0 && l.remaining > 0) activeLoans.push(l);
      else logEvent(state, '✅ Emprunt soldé', `${l.name} est remboursé.`, 'success');
    }
    state.loans = activeLoans;

    let interest = 0;
    if (state.budget < 0) {
      interest = Math.abs(state.budget) * (TE.data.ECONOMY.debtInterestRate / 365);
      logEvent(state, '⚠️ Budget négatif', `Découvert (${formatMoney(state.budget)}) : intérêts journaliers appliqués.`, 'danger');
    }

    const totalExp = maintCost + driverSalaryCost + salaryCost + loanCost + interest;
    state.budget -= totalExp;
    state.dailyDelta = state.stats.dailyRevenue - totalExp;

    // v16 : Comptabilité détaillée, subventions, évolution territoriale & phase
    state.accounting = state.accounting || {};
    state.accounting.salaries = (state.accounting.salaries || 0) + salaryCost + driverSalaryCost;
    state.accounting.maintenance = (state.accounting.maintenance || 0) + maintCost * 0.65;
    state.accounting.energy = (state.accounting.energy || 0) + maintCost * 0.35;
    state.accounting.debt = (state.accounting.debt || 0) + loanCost + interest;
    state.accounting.ticketsRevenue = (state.accounting.ticketsRevenue || 0) + state.stats.dailyRevenue;
    const infraDaily = state.lines.reduce((acc, l) => acc + (l.lengthKm || 0) * 180, 0);
    const insDaily = state.vehicles.length * 140;
    const taxDaily = Math.max(0, state.stats.dailyRevenue * 0.055);
    const deprDaily = state.vehicles.reduce((acc, v) => acc + (TE.data.MODES[v.mode].vehicleCost / (v.totalLifeDays || 90)), 0);
    state.accounting.infrastructure = (state.accounting.infrastructure || 0) + infraDaily;
    state.accounting.insurance = (state.accounting.insurance || 0) + insDaily;
    state.accounting.taxes = (state.accounting.taxes || 0) + taxDaily;
    state.accounting.depreciation = (state.accounting.depreciation || 0) + deprDaily;
    state.budget -= (infraDaily + insDaily + taxDaily);

    // Contrats municipaux (subventions journalières)
    let subDaily = 0;
    const keptContracts = [];
    for (const c of (state.activeContracts || [])) {
      const dSub = Math.round(c.annualSubsidy / 365);
      subDaily += dSub;
      c.daysLeft = (c.daysLeft || 30) - 1;
      if (c.daysLeft > 0) keptContracts.push(c);
      else logEvent(state, '📜 Contrat arrivé à terme', c.name, 'info');
    }
    state.activeContracts = keptContracts;
    if (subDaily > 0) {
      state.budget += subDaily;
      state.accounting.subsidies = (state.accounting.subsidies || 0) + subDaily;
    }

    // Territoire dynamique : les gares desservies gagnent légèrement en population
    Object.values(state.stations).forEach(st => {
      if (st.built && state.lines.some(l => l.built && l.stations.includes(st.id))) {
        st.pop = Math.round(st.pop * 1.0004);
      }
    });

    // Mise à jour tension syndicale
    if (!state.strikeActive) {
      state.unionTension = Math.min(100, Math.max(0, (state.unionTension || 18) + (state.satisfaction < 65 ? 1.5 : -0.4)));
      if (state.unionTension >= 85) {
        state.strikeActive = true;
        logEvent(state, '✊ Mouvement social', 'Tension syndicale élevée : grève partielle déclenchée !', 'danger');
      }
    }

    // Progression par phases (v24)
    const builtCnt = state.lines.filter(l => l.built).length;
    const curPax = state.stats.dailyPassengers || 0;
    let newPhase = 1;
    for (const p of TE.data.PROGRESSION_PHASES) {
      if (builtCnt >= p.reqLines && curPax >= p.reqPax) newPhase = p.phase;
    }
    if (newPhase > (state.companyPhase || 1)) {
      state.companyPhase = newPhase;
      const pObj = TE.data.PROGRESSION_PHASES.find(x => x.phase === newPhase);
      logEvent(state, `🏛️ Phase ${newPhase} débloquée !`, pObj ? pObj.unlock : '', 'success');
    }

    recordHistoryPoint(state);
    state.stats.dailyRevenue = 0;
    state.stats.dailyPassengers = 0;

    if (state.investorCooldownDays > 0) state.investorCooldownDays -= 1;
    checkMilestones(state);
    checkFinancialThresholds(state);
    generateDailyLoanOffers(state);
  }

  function checkMilestones(state) {
    state.completedMilestones = state.completedMilestones || [];
    const builtLines = state.lines.filter(l => l.built);
    const hasSeine = builtLines.some(l => {
      for (let i = 1; i < l.stations.length; i++) {
        const a = state.stations[l.stations[i - 1]];
        const b = state.stations[l.stations[i]];
        if (a && b && crossesSeine(a, b)) return true;
      }
      return false;
    });
    const maxPax = Math.max(state.stats.dailyPassengers || 0, ...(state.history || []).map(h => h.pax || 0));
    const conditions = {
      first_line: builtLines.length >= 1,
      seine_cross: hasSeine,
      five_lines: builtLines.length >= 5,
      ten_lines: builtLines.length >= 10,
      pax_50k: maxPax >= 50_000,
      pax_150k: maxPax >= 150_000,
      low_fraud: (state.fraudRate || 0.14) < 0.05,
      high_sat: (state.satisfaction || 0) >= 95,
    };
    for (const m of TE.data.MILESTONES) {
      if (!state.completedMilestones.includes(m.id) && conditions[m.id]) {
        state.completedMilestones.push(m.id);
        state.budget += m.reward;
        logEvent(state, `🏆 Jalon : ${m.name}`, `Récompense débloquée (+${formatMoney(m.reward)}) !`, 'success');
      }
    }
  }

  function processEvents(state) {
    const now = state.date;
    for (const ev of TE.data.EVENTS.fixed) {
      if (now.getMonth() === ev.month && now.getDate() === ev.day) {
        if (!state.events.find(e => e.id === ev.id && e.year === now.getFullYear())) {
          state.events.push({ ...ev, year: now.getFullYear(), startTime: now.getTime(), endTime: now.getTime() + ev.durationDays * 86400 * 1000 });
          logEvent(state, ev.name, ev.description, 'info');
        }
      }
    }
    if (Math.random() < 0.0005) {
      const ev = TE.data.EVENTS.random[Math.floor(Math.random() * TE.data.EVENTS.random.length)];
      if (Math.random() < (ev.probability || 0.02) * 10) {
        state.events.push({ ...ev, startTime: now.getTime(), endTime: now.getTime() + (ev.durationHours || 8) * 3600 * 1000 });
        logEvent(state, ev.name, ev.description, 'warn');
      }
    }
    state.events = state.events.filter(e => e.endTime > now.getTime());

    Object.values(state.stations).forEach(s => { s.tempClosed = false; });
    for (const ev of state.events) {
      if (ev.effects?.stationClosures) {
        ev.effects.stationClosures.forEach(sid => {
          if (state.stations[sid] && !state.brigadeActive) state.stations[sid].tempClosed = true;
        });
      }
    }
  }

  function eventMultiplierForLine(state, line) {
    let mult = 1;
    for (const ev of state.events) {
      if (ev.effects?.globalDemand) mult *= ev.effects.globalDemand;
      if (ev.effects?.modeReduction?.[line.mode]) mult *= ev.effects.modeReduction[line.mode];
      if (ev.effects?.boostDemand) {
        for (const sid of line.stations) {
          if (ev.effects.boostDemand[sid]) mult *= ev.effects.boostDemand[sid];
        }
      }
    }
    return mult;
  }

  function getActiveEventsForLine(state, line) {
    return (state.events || []).filter(ev => {
      if (ev.effects?.globalDemand) return true;
      if (ev.effects?.modeReduction?.[line.mode]) return true;
      if (ev.effects?.boostDemand) {
        return line.stations.some(sid => Boolean(ev.effects.boostDemand[sid]));
      }
      if (ev.effects?.stationClosures) {
        return line.stations.some(sid => ev.effects.stationClosures.includes(sid));
      }
      return false;
    });
  }

  function logEvent(state, name, description, severity = 'info') {
    state.eventLog.push({ time: state.date.getTime(), name, description, severity });
    if (state.eventLog.length > 40) state.eventLog.shift();

    state.alerts = state.alerts || [];
    state.alerts.unshift({
      id: 'al-' + (state.nextId++),
      dateLabel: formatDate(state.date) + ' ' + formatTime(state.date),
      name,
      description,
      severity,
      unread: true,
    });
    if (state.alerts.length > 60) state.alerts.pop();

    state.pendingToasts = state.pendingToasts || [];
    state.pendingToasts.push({
      id: 'toast-' + (state.nextId++),
      name,
      description,
      severity,
    });
    if (state.pendingToasts.length > 5) state.pendingToasts.shift();
  }

  function getConstructionStepName(c) {
    const steps = TE.data.CONSTRUCTION_STEPS || ['Travaux'];
    const ratio = Math.max(0, Math.min(0.999, 1 - (c.remainingSec / Math.max(1, c.totalSec))));
    return steps[Math.floor(ratio * steps.length)] || 'Travaux';
  }

  return {
    newGameState, advanceTime, formatMoney, formatDate, formatTime, getConstructionStepName,
    stationDistance, crossesSeine, countEmployees, hasControlCenter, hasStaffLocalForLine,
    getEmployeeSeniorityBonus, getDepotCapacity, countDepotVehicles, getDepotForLine, checkFinancialThresholds,
    getActiveEventsForLine, logEvent,
  };
})();
