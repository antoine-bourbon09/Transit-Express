// Transit Express v18 : pannes, maintenance, météo, plafond tarifaire, pilotage
(() => {
  const PREV_COST = 90; // € par véhicule et par jour
  TE.data.EVENTS.random.push(
    { id: 'canicule', name: '🥵 Canicule', description: 'Fréquentation en baisse.', probability: 0.02, durationHours: 72, effects: { globalDemand: 0.88 } },
    { id: 'neige', name: '❄️ Neige', description: 'Bus et trams très perturbés.', probability: 0.02, durationHours: 36, effects: { modeReduction: { bus: 0.6, tram: 0.75 } } },
    { id: 'inondation', name: '🌊 Crue de la Seine', description: 'Métro et RER perturbés.', probability: 0.015, durationHours: 48, effects: { modeReduction: { metro: 0.8, rer: 0.7 } } });

  function daily(s) {
    for (const v of s.vehicles) {
      if (v.downDays) { v.downDays--; continue; }
      const line = s.lines.find(l => l.id === v.lineId);
      const depot = TE.sim.getDepotForLine(s, line);
      let risk = 0.005 + (1 - (v.condition ?? 1)) * 0.08;
      risk *= (s.preventive ? 0.4 : 1) / (1 + 0.25 * (depot?.upgrades || 0));
      if (s.preventive) { s.budget -= PREV_COST; s.accounting.maintenance += PREV_COST; v.condition = Math.min(1, (v.condition ?? 1) + 0.004); }
      if (Math.random() < risk) {
        v.downDays = depot ? 1 : 3;
        TE.sim.logEvent(s, '🔧 Panne', `${v.modelName || v.mode} immobilisé ${v.downDays} j (${line?.name || 'sans ligne'}).`, 'warn');
      }
    }
  }

  const advance = TE.sim.advanceTime;
  TE.sim.advanceTime = (s, ...args) => {
    for (const [m, p] of Object.entries(s.ticketPrices))
      s.ticketPrices[m] = Math.min(p, +(TE.data.MODES[m].baseTicket * 1.3).toFixed(2));
    const d = new Date(s.date), day = d.getDate(), month = d.getMonth();
    s.date = d;
    advance(s, ...args);
    if (s.date.getDate() !== day) daily(s);
    s.monthStart ||= { ...s.accounting };
    if (s.date.getMonth() !== month) {
      s.lastMonth = Object.fromEntries(Object.entries(s.accounting).map(([k, v]) => [k, v - (s.monthStart[k] || 0)]));
      s.monthStart = { ...s.accounting };
    }
  };

  const INCOME = { ticketsRevenue: 'Billets et amendes', subsidies: 'Subventions' };
  const COSTS = { salaries: 'Salaires', energy: 'Énergie', maintenance: 'Maintenance', infrastructure: 'Infrastructure', insurance: 'Assurances', taxes: 'Taxes', debt: 'Dette' };

  function html(s) {
    const a = s.lastMonth || Object.fromEntries(Object.entries(s.accounting).map(([k, v]) => [k, v - (s.monthStart?.[k] || 0)]));
    const eur = n => TE.sim.formatMoney(n || 0);
    const sum = o => Object.keys(o).reduce((t, k) => t + (a[k] || 0), 0);
    const rows = o => Object.entries(o).map(([k, n]) => `<tr><td>${n}</td><td>${eur(a[k])}</td></tr>`).join('');
    const lines = s.lines.filter(l => l.built)
      .map(l => ({ l, r: (l.lastDailyRev || 0) - (l.lastDailyCost || 0), v: s.vehicles.filter(v => v.lineId === l.id) }))
      .sort((x, y) => y.r - x.r)
      .map(({ l, r, v }) => {
        const up = v.filter(x => !x.downDays).length;
        const trip = 120 * (l.lengthKm || 5) / TE.data.MODES[l.mode].speedKmh + 10;
        const gap = up ? Math.ceil(trip / up) : 0;
        const name = String(l.name).replace(/[<>&]/g, '');
        return `<tr><td>${name}</td><td>${eur(r)}</td><td>${up}/${v.length}</td><td>${up ? gap + ' min (attente ' + Math.ceil(gap / 2) + ')' : 'arrêtée'}</td></tr>`;
      }).join('');
    return `<h3>Compte de résultat (${s.lastMonth ? 'mois dernier' : 'mois en cours'})</h3>
      <table>${rows(INCOME)}${rows(COSTS)}<tr><th>Résultat</th><th>${eur(sum(INCOME) - sum(COSTS))}</th></tr></table>
      <h3>Lignes, de la plus rentable à la plus déficitaire</h3>
      <table><tr><th>Ligne</th><th>Résultat par jour</th><th>En service</th><th>Intervalle</th></tr>${lines || '<tr><td>Aucune ligne ouverte.</td></tr>'}</table>
      <label><input type="checkbox" id="v18-prev" ${s.preventive ? 'checked' : ''}> Entretien préventif (${PREV_COST} € par véhicule et par jour)</label>`;
  }

  const btn = document.createElement('button');
  btn.id = 'v18-btn'; btn.textContent = '📊 Pilotage';
  const box = document.createElement('dialog');
  box.id = 'v18-box';
  document.body.append(btn, box);
  btn.onclick = () => {
    if (!TE.state) return;
    box.innerHTML = html(TE.state) + '<form method="dialog"><button>Fermer</button></form>';
    box.querySelector('#v18-prev').onchange = e => { TE.state.preventive = e.target.checked; };
    box.showModal();
  };
})();
