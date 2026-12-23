// Transit Express v19 : campagne, décisions, appels d'offres, conseiller, sauvegarde auto
(() => {
  const eur = n => TE.sim.formatMoney(n);
  const built = s => s.lines.filter(l => l.built);
  const has = (s, m) => built(s).some(l => l.mode === m);
  const paxMax = s => Math.max(0, ...s.history.map(h => h.pax));
  const CHAPTERS = [
    ['Premier service', 'Ouvrir une ligne et y mettre 3 véhicules', s => built(s).some(l => s.vehicles.filter(v => v.lineId === l.id).length >= 3), 500e3],
    ['Réseau de quartier', 'Exploiter 3 lignes avec 75 % de satisfaction', s => built(s).length >= 3 && s.satisfaction >= 75, 1.5e6],
    ['Le tramway', 'Ouvrir un tramway et transporter 30 000 voyageurs par jour', s => has(s, 'tram') && paxMax(s) >= 30000, 5e6],
    ['Sous la ville', 'Ouvrir un métro', s => has(s, 'metro'), 20e6],
    ['Opérateur francilien', 'Ouvrir un RER, 10 lignes et 90 % de satisfaction', s => has(s, 'rer') && built(s).length >= 10 && s.satisfaction >= 90, 100e6]];
  // [texte, [choix, coût, satisfaction, tension syndicale, demande (×, sur 5 jours)]]
  const CHOICES = [
    ['Les conducteurs réclament une hausse de salaire.', ['Accorder la prime', 250e3, 2, -30, 1], ['Négocier à moitié', 100e3, 0, -10, 1], ['Refuser', 0, -4, 30, 1]],
    ['Une rame taguée circule en photo sur les réseaux.', ['Nettoyage complet', 60e3, 5, 0, 1], ['Ignorer', 0, -6, 0, 0.95]],
    ['Un festival demande des renforts de soirée.', ['Renforcer le service', 80e3, 4, 8, 1.2], ['Service normal', 0, -2, 0, 1]],
    ['Un annonceur veut habiller vos véhicules.', ['Signer', -200e3, -3, 0, 1], ['Décliner', 0, 1, 0, 1]],
    ['Un audit signale des défauts de sécurité.', ['Corriger tout de suite', 300e3, 3, 0, 1], ['Reporter', 0, -8, 10, 0.9]],
    ['La mairie propose une semaine à tarif réduit.', ['Participer', 150e3, 7, 0, 1.15], ['Refuser', 0, -3, 0, 1]]];

  const box = document.createElement('dialog'); box.id = 'v19-box';
  const btn = document.createElement('button'); btn.id = 'v19-btn'; btn.textContent = '🎯 Objectifs';
  document.body.append(btn, box);
  box.oncancel = e => { if (TE.state?.dilemma != null) e.preventDefault(); };
  const show = h => { box.innerHTML = h; if (!box.open) box.showModal(); };

  function ask(s) {
    const [text, ...opts] = CHOICES[s.dilemma];
    show(`<h3>Décision à prendre</h3><p>${text}</p>` + opts.map(([n, c], i) =>
      `<button data-i="${i}">${n}${c ? ` (${c > 0 ? 'coût' : 'gain'} ${eur(Math.abs(c))})` : ''}</button>`).join(''));
    box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
      const [, cost, sat, union, demand] = opts[b.dataset.i];
      s.budget -= cost;
      s.satisfaction = Math.max(0, Math.min(100, s.satisfaction + sat));
      s.unionTension = Math.max(0, Math.min(100, s.unionTension + union));
      if (demand !== 1) s.events.push({ name: 'Effet de votre décision', effects: { globalDemand: demand }, endTime: s.date.getTime() + 5 * 864e5 });
      s.dilemma = null; box.close();
    });
  }

  function newTender(s) {
    const served = new Set(built(s).flatMap(l => l.stations));
    const free = Object.values(s.stations).filter(x => !served.has(x.id));
    if (!free.length) return;
    const st = free[Math.floor(Math.random() * free.length)];
    s.tender = { id: st.id, name: st.name || st.id, days: 60, reward: 1.5e6 };
    TE.sim.logEvent(s, '📜 Appel d’offres', `Desservir ${s.tender.name} sous 60 jours : ${eur(s.tender.reward)}.`, 'info');
  }

  function daily(s) {
    s.day = (s.day || 0) + 1;
    const c = CHAPTERS[s.chapter || 0];
    if (c && c[2](s)) {
      s.chapter = (s.chapter || 0) + 1; s.budget += c[3];
      TE.sim.logEvent(s, `🎯 ${c[0]} réussi`, `Prime de ${eur(c[3])}.`, 'success');
    }
    const t = s.tender;
    if (t && built(s).some(l => l.stations.includes(t.id))) {
      s.budget += t.reward; s.tender = null;
      TE.sim.logEvent(s, '✅ Contrat rempli', `${t.name} est desservie.`, 'success');
    } else if (t && --t.days <= 0) { s.tender = null; s.satisfaction = Math.max(0, s.satisfaction - 5); }
    if (!s.tender && s.day % 20 === 3) newTender(s);
    if (s.day % 7 === 0 && built(s).length) s.dilemma = Math.floor(Math.random() * CHOICES.length);
    TE.storage.saveState(s.username, s);
  }

  const advance = TE.sim.advanceTime;
  TE.sim.advanceTime = (s, ...args) => {
    if (s.dilemma != null) { if (!box.open) ask(s); return; }
    const day = new Date(s.date).getDate();
    advance(s, ...args);
    if (s.date.getDate() !== day) daily(s);
  };

  function advice(s) {
    const a = [];
    if (!built(s).length) a.push('Créez une ligne de bus : c’est l’investissement le plus vite rentable.');
    for (const l of built(s)) {
      const n = String(l.name).replace(/[<>&]/g, '');
      if (!s.vehicles.some(v => v.lineId === l.id)) a.push(`${n} n’a aucun véhicule.`);
      else if (l._lastOccupationPct > 95) a.push(`${n} est saturée : ajoutez des véhicules.`);
      if (l.lastDailyCost > l.lastDailyRev) a.push(`${n} perd de l’argent : réduisez sa fréquence ou son parc.`);
    }
    if (s.satisfaction < 70) a.push('Satisfaction basse : embauchez au nettoyage et à la sécurité.');
    if (s.unionTension > 60) a.push('Tension sociale élevée : négociez avant la grève.');
    if (s.vehicles.some(v => v.condition < 0.6)) a.push('Des véhicules sont usés : activez l’entretien préventif dans Pilotage.');
    return a.length ? a : ['Rien d’urgent. Préparez l’ouverture suivante.'];
  }

  btn.onclick = () => {
    const s = TE.state; if (!s) return;
    const i = s.chapter || 0, c = CHAPTERS[i], h = s.history.map(x => x.budget);
    const lo = Math.min(...h), span = Math.max(...h) - lo || 1;
    const pts = h.map((v, k) => `${k * 300 / Math.max(1, h.length - 1)},${78 - (v - lo) * 76 / span}`).join(' ');
    show(`<h3>${c ? `Chapitre ${i + 1} sur 5 : ${c[0]}` : 'Campagne terminée'}</h3>${c ? `<p>${c[1]}. Prime : ${eur(c[3])}.</p>` : ''}
      ${s.tender ? `<p>Appel d’offres : desservir ${s.tender.name}, encore ${s.tender.days} jours (${eur(s.tender.reward)}).</p>` : ''}
      <h3>Conseils</h3><ul>${advice(s).map(x => `<li>${x}</li>`).join('')}</ul>
      <h3>Trésorerie récente : ${eur(s.budget)}</h3>
      <svg viewBox="0 0 300 80" width="100%"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2"/></svg>
      <form method="dialog"><button>Fermer</button></form>`);
  };
})();
