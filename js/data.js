// ============================================================
// DONNÉES DU JEU — Transit Express v14 (Référentiel RATP / IDFM)
// ============================================================

window.TE = window.TE || {};

TE.data = {

  PARIS_POP_CAP: 2_100_000,
  DEPOT_BASE_CAPACITY: 4,
  DEPOT_MAX_LINES: 2,
  DEPOT_UPGRADE_COST: 450_000,
  DEPOT_UPGRADE_SLOTS: 2,
  STATION_UPGRADE_COST: 300_000,
  STATION_MAX_LEVEL: 3,
  CDI_SEVERANCE_COST: 1_800,
  MAX_ACTIVE_LOANS: 2,
  OVERDRAFT_LIMIT: -100_000_000,
  BANKRUPTCY_LIMIT: -100_000_000,
  INVESTOR_TRIGGER: -50_000_000,

  BUILDINGS: {
    control_center: {
      id: 'control_center',
      name: 'Centre de Contrôle',
      icon: '🛡️',
      cost: 1_200_000,
      desc: 'Coordonne les contrôleurs et agents de sécurité (+6% efficacité anti-fraude et +3% satisfaction).',
    },
    staff_local: {
      id: 'staff_local',
      name: 'Local Personnel',
      icon: '🧹',
      cost: 480_000,
      desc: 'Vestiaires et base dédiée à une ligne pour accueillir ouvriers et techniciens de surface.',
    },
  },

  MODES: {
    bus: {
      id: 'bus', name: 'Bus', icon: '🚌',
      color: '#00A550',
      speedKmh: 22, capacity: 80,
      costPerKm: 12_000,
      stationCost: 35_000,
      seineCost: 20_000,
      depotCost: 140_000,
      vehicleCost: 85_000,
      vehicleMaintenance: 2_200,
      baseTicket: 2.05,
      lifeDays: 45,
      energyFactor: 1.0,
      models: [
        { id: 'bus_std', name: 'Standard 12m', capacity: 80, cost: 85_000, lifeDays: 45, energyFactor: 1.05 },
        { id: 'bus_art', name: 'Articulé 18m', capacity: 135, cost: 130_000, lifeDays: 50, energyFactor: 1.25 },
        { id: 'bus_elec', name: 'Électrique BHNS', capacity: 105, cost: 115_000, lifeDays: 60, energyFactor: 0.72 },
      ],
    },
    tram: {
      id: 'tram', name: 'Tramway', icon: '🚋',
      color: '#F39200',
      speedKmh: 28, capacity: 180,
      costPerKm: 1_800_000,
      stationCost: 220_000,
      seineCost: 650_000,
      depotCost: 1_500_000,
      vehicleCost: 900_000,
      vehicleMaintenance: 12_000,
      baseTicket: 2.05,
      lifeDays: 75,
      energyFactor: 0.80,
      models: [
        { id: 'tram_court', name: 'Citadis Court', capacity: 160, cost: 780_000, lifeDays: 70, energyFactor: 0.78 },
        { id: 'tram_long', name: 'Citadis Long', capacity: 240, cost: 1_150_000, lifeDays: 80, energyFactor: 0.92 },
      ],
    },
    metro: {
      id: 'metro', name: 'Métro', icon: '🚇',
      color: '#0055A4',
      speedKmh: 42, capacity: 320,
      costPerKm: 8_500_000,
      stationCost: 950_000,
      seineCost: 2_800_000,
      depotCost: 4_500_000,
      vehicleCost: 2_400_000,
      vehicleMaintenance: 28_000,
      baseTicket: 2.55,
      lifeDays: 110,
      energyFactor: 0.85,
      models: [
        { id: 'metro_mf', name: 'Rame MF Classique', capacity: 300, cost: 2_200_000, lifeDays: 100, energyFactor: 0.90 },
        { id: 'metro_mp', name: 'Rame MP Auto', capacity: 420, cost: 3_100_000, lifeDays: 125, energyFactor: 0.76 },
      ],
    },
    rer: {
      id: 'rer', name: 'RER', icon: '🚆',
      color: '#E3051C',
      speedKmh: 65, capacity: 650,
      costPerKm: 14_000_000,
      stationCost: 1_800_000,
      seineCost: 4_200_000,
      depotCost: 7_500_000,
      vehicleCost: 4_200_000,
      vehicleMaintenance: 48_000,
      baseTicket: 2.55,
      lifeDays: 130,
      energyFactor: 1.0,
      models: [
        { id: 'rer_2n', name: 'Rame 2 Niveaux', capacity: 720, cost: 4_200_000, lifeDays: 130, energyFactor: 1.0 },
        { id: 'rer_ng', name: 'Rame Nouvelle Génération', capacity: 880, cost: 5_400_000, lifeDays: 150, energyFactor: 0.86 },
      ],
    },
    intercite: {
      id: 'intercite', name: 'Intercités / Aéroport', icon: '🚄',
      color: '#8B4513',
      speedKmh: 120, capacity: 450,
      costPerKm: 3_200_000,
      stationCost: 850_000,
      seineCost: 1_600_000,
      depotCost: 3_200_000,
      vehicleCost: 3_400_000,
      vehicleMaintenance: 34_000,
      baseTicket: 14.00,
      lifeDays: 120,
      energyFactor: 1.15,
      models: [
        { id: 'ic_corail', name: 'Train Régional Rapide', capacity: 420, cost: 3_100_000, lifeDays: 115, energyFactor: 1.15 },
        { id: 'ic_gd', name: 'Grande Vitesse Régional', capacity: 560, cost: 4_100_000, lifeDays: 135, energyFactor: 1.05 },
      ],
    },
  },

  NAVIGO_PASSES: {
    navigo_mois: {
      id: 'navigo_mois',
      name: 'Passe Navigo Mois (Toutes zones)',
      monthlyPrice: 90.80,
      dailyEquiv: +(90.80 / 30).toFixed(2),
      desc: 'Forfait mensuel toutes zones IDF (référence officielle 90,80 €/mois).',
    },
    navigo_semaine: {
      id: 'navigo_semaine',
      name: 'Passe Navigo Semaine',
      monthlyPrice: +(32.40 * 4.2).toFixed(2),
      dailyEquiv: +(32.40 / 7).toFixed(2),
      desc: 'Forfait hebdomadaire toutes zones (référence 32,40 €/semaine).',
    },
    navigo_liberte: {
      id: 'navigo_liberte',
      name: 'Navigo Liberté+ (Abonnement usage)',
      monthlyPrice: 68.00,
      dailyEquiv: 2.04,
      desc: 'Facturation au trajet (2,04 € fer / 1,64 € bus-tram) avec lissage mensuel.',
    },
  },

  HIRE_OFFERS: [
    { id: 'offer-1', name: 'Camille Laurent',   role: 'ouvrier',    icon: '👷', contract: 'CDI', contractDays: null, salary: 135, hireBonus: 5_000,  impact: 'Réduit la durée des chantiers (-10%) et accélère les travaux.' },
    { id: 'offer-2', name: 'Karim Benali',      role: 'ouvrier',    icon: '👷', contract: 'CDD', contractDays: 21,   salary: 100, hireBonus: 1_500,  impact: 'Renfort chantier temporaire (21j) : réduit le temps de travaux.' },
    { id: 'offer-3', name: 'Élodie Moreau',     role: 'controleur', icon: '🎫', contract: 'CDI', contractDays: null, salary: 145, hireBonus: 4_000,  impact: 'Abaisse le taux de fraude et génère des amendes supplémentaires.' },
    { id: 'offer-4', name: 'Lucas Bernard',     role: 'securite',   icon: '🛡️', contract: 'CDD', contractDays: 14,   salary: 115, hireBonus: 2_000,  impact: 'Améliore la satisfaction voyageurs et sécurise les stations (14j).' },
    { id: 'offer-5', name: 'Sofia Rossi',       role: 'nettoyage',  icon: '🧹', contract: 'CDI', contractDays: null, salary: 105, hireBonus: 2_500,  impact: 'Technicienne de surface : fait monter la satisfaction en station.' },
    { id: 'offer-6', name: 'Hugo Chevalier',    role: 'qg',         icon: '🏢', contract: 'CDI', contractDays: null, salary: 185, hireBonus: 8_000,  impact: 'Optimise la capacité et la régulation globale du réseau.' },
  ],

  EXTRA_FIRST_NAMES: ['Nadia', 'Théo', 'Inès', 'Mehdi', 'Chloé', 'Yanis', 'Manon', 'Arthur', 'Léa', 'Enzo'],
  EXTRA_LAST_NAMES: ['Dupont', 'Martin', 'Dubois', 'Lefèvre', 'Rousseau', 'Garnier', 'Faure', 'Lambert', 'Mercier', 'Blanc'],

  BRIGADE_COST_PER_DAY: 22_000,

  // v10 : Salaire journalier d'un conducteur par véhicule
  DRIVER_SALARY_PER_DAY: {
    bus: 120,
    tram: 155,
    metro: 195,
    rer: 230,
    intercite: 245,
  },

  // v10 (Prop 2) : Cadencement / Fréquence par ligne
  FREQUENCIES: {
    eco: { id: 'eco', name: 'Éco', speedMult: 0.78, capMult: 0.80, costMult: 0.78, satDelta: -0.008, desc: 'Économise énergie & entretien, moins de places.' },
    standard: { id: 'standard', name: 'Standard', speedMult: 1.0, capMult: 1.0, costMult: 1.0, satDelta: 0, desc: 'Équilibre normal.' },
    renforce: { id: 'renforce', name: 'Renforcé', speedMult: 1.25, capMult: 1.22, costMult: 1.28, satDelta: 0.012, desc: 'Plus de rames en ligne, meilleure fluidité.' },
    pointe: { id: 'pointe', name: 'Pointe max', speedMult: 1.50, capMult: 1.42, costMult: 1.58, satDelta: 0.022, desc: 'Cadence maximale, coûts énergétiques élevés.' },
  },

  // v10 (Prop 6) : Actions tactiques face aux événements (coûts & impacts différents)
  EVENT_ACTIONS: {
    manif: [
      { id: 'bus_subst', name: '🚌 Bus de substitution', cost: 45_000, fraudDelta: 0, satBoost: 4, demandMult: 1.20, desc: '+20% demande maintenue, +4% satisfaction.' },
      { id: 'info_voyageurs', name: '📢 Info voyageurs renforcée', cost: 18_000, fraudDelta: 0, satBoost: 6, demandMult: 1.05, desc: '+6% satisfaction, atténue la grogne.' },
      { id: 'securite_renf', name: '🛡️ Renfort sécurité', cost: 35_000, fraudDelta: -0.02, satBoost: 3, demandMult: 1.0, desc: '-2% fraude locale, +3% satisfaction.' },
    ],
    greve: [
      { id: 'accord_prime', name: '💶 Prime exceptionnelle', cost: 120_000, fraudDelta: 0, satBoost: 8, endEvent: true, desc: 'Met fin immédiatement à la grève (+8% sat.).' },
      { id: 'plan_minimum', name: '🔄 Plan de transport min.', cost: 40_000, fraudDelta: 0, satBoost: 3, demandMult: 1.28, desc: '+28% de service maintenu pendant la grève.' },
      { id: 'navettes_relais', name: '🚌 Navettes relais', cost: 65_000, fraudDelta: 0, satBoost: 5, demandMult: 1.35, desc: 'Compense fortement la baisse des bus.' },
    ],
    intemperies: [
      { id: 'equipes_terrain', name: '🧰 Équipes d\'intervention', cost: 30_000, fraudDelta: 0, satBoost: 5, demandMult: 1.15, desc: 'Réduit les ralentissements dus à la pluie.' },
      { id: 'alerte_meteo', name: '📱 Alerte météo & retards', cost: 10_000, fraudDelta: 0, satBoost: 3, demandMult: 1.04, desc: 'Informe les voyageurs en avance.' },
    ],
    concert: [
      { id: 'rames_spec', name: '🚆 Rames spéciales concert', cost: 55_000, fraudDelta: 0, satBoost: 7, demandMult: 1.25, desc: 'Absorbe le pic à Bercy (+7% sat., +25% cap.).' },
      { id: 'controle_event', name: '🎫 Contrôle événementiel', cost: 25_000, fraudDelta: -0.03, satBoost: 1, demandMult: 1.0, desc: '-3% fraude pendant le concert.' },
    ],
    '14juillet': [
      { id: 'dispositif_fete', name: '🎆 Dispositif fête nationale', cost: 80_000, fraudDelta: -0.01, satBoost: 8, demandMult: 1.25, desc: 'Fluidifie l\'affluence Étoile/Trocadéro.' },
    ],
    rentree: [
      { id: 'campagne_abos', name: '🎓 Campagne rentrée Navigo', cost: 35_000, fraudDelta: -0.02, satBoost: 5, demandMult: 1.12, desc: 'Convertit les nouveaux voyageurs.' },
    ],
  },

  // v10 (Prop 9) : Jalons & Distinctions
  MILESTONES: [
    { id: 'first_line', name: 'Première ligne en service', desc: 'Avoir au moins 1 ligne construite.', reward: 500_000 },
    { id: 'seine_cross', name: 'Première traversée de la Seine', desc: 'Construire une ligne qui traverse la Seine.', reward: 1_200_000 },
    { id: 'five_lines', name: 'Réseau structurant (5 lignes)', desc: 'Exploiter 5 lignes construites simultanément.', reward: 2_500_000 },
    { id: 'ten_lines', name: 'Métropole connectée (10 lignes)', desc: 'Exploiter 10 lignes construites simultanément.', reward: 6_000_000 },
    { id: 'pax_50k', name: '50 000 voyageurs / jour', desc: 'Atteindre 50 000 passagers sur une journée.', reward: 1_500_000 },
    { id: 'pax_150k', name: '150 000 voyageurs / jour', desc: 'Atteindre 150 000 passagers sur une journée.', reward: 4_000_000 },
    { id: 'low_fraud', name: 'Fraude sous les 5%', desc: 'Réduire le taux de fraude en dessous de 5%.', reward: 1_000_000 },
    { id: 'high_sat', name: 'Satisfaction d\'or (≥ 95%)', desc: 'Atteindre 95% de satisfaction voyageurs.', reward: 1_500_000 },
  ],

  AD_CAMPAIGNS: [
    { id: 'affiches', name: 'Affiches en station', cost: 45_000, durationDays: 7, paxBoost: 1.15, satBoost: 4, desc: '+15% voyageurs (7j), +4% satisfaction.' },
    { id: 'radio', name: 'Campagne Radio & Presse', cost: 140_000, durationDays: 14, paxBoost: 1.28, satBoost: 7, desc: '+28% voyageurs (14j), +7% satisfaction.' },
    { id: 'tv', name: 'Campagne TV & Réseaux', cost: 320_000, durationDays: 21, paxBoost: 1.45, satBoost: 11, desc: '+45% voyageurs (21j), +11% satisfaction.' },
    { id: 'event_promo', name: 'Journée Découverte', cost: 85_000, durationDays: 3, paxBoost: 1.60, satBoost: 9, desc: '+60% voyageurs (3j), +9% satisfaction.' },
  ],

  // zone: 'paris' (Zone 1), 'petite' (Zones 2-3), 'grande' (Zones 4-5)
  STATIONS: [
    { id: 'chatelet',      name: 'Châtelet',            x: 520, y: 440, pop: 90_000, hub: true,  zone: 'paris',  tier: 'major'  },
    { id: 'gare-nord',     name: 'Gare du Nord',        x: 560, y: 260, pop: 80_000, hub: true,  zone: 'paris',  tier: 'major'  },
    { id: 'gare-lyon',     name: 'Gare de Lyon',        x: 660, y: 510, pop: 70_000, hub: true,  zone: 'paris',  tier: 'major'  },
    { id: 'montparnasse',  name: 'Montparnasse',        x: 440, y: 610, pop: 60_000, hub: true,  zone: 'paris',  tier: 'major'  },
    { id: 'st-lazare',     name: 'Saint-Lazare',        x: 400, y: 320, pop: 65_000, hub: true,  zone: 'paris',  tier: 'major'  },
    { id: 'republique',    name: 'République',          x: 620, y: 400, pop: 55_000, hub: true,  zone: 'paris',  tier: 'major'  },
    { id: 'nation',        name: 'Nation',              x: 800, y: 440, pop: 50_000, hub: true,  zone: 'petite', tier: 'major' },
    { id: 'etoile',        name: 'Étoile',              x: 280, y: 390, pop: 45_000, hub: true,  zone: 'paris',  tier: 'major'  },
    { id: 'opera',         name: 'Opéra',               x: 460, y: 375, pop: 40_000, zone: 'paris'  },
    { id: 'bastille',      name: 'Bastille',            x: 680, y: 450, pop: 35_000, zone: 'paris'  },
    { id: 'gare-est',      name: "Gare de l'Est",       x: 615, y: 285, pop: 40_000, zone: 'paris'  },
    { id: 'bercy',         name: 'Bercy',               x: 705, y: 550, pop: 30_000, zone: 'paris'  },
    { id: 'bibliotheque',  name: 'Bibl. F. Mitterrand', x: 700, y: 620, pop: 35_000, zone: 'paris'  },
    { id: 'montmartre',    name: 'Montmartre',          x: 500, y: 295, pop: 30_000, zone: 'paris'  },
    { id: 'trocadero',     name: 'Trocadéro',           x: 230, y: 445, pop: 35_000, zone: 'paris'  },
    { id: 'belleville',    name: 'Belleville',          x: 690, y: 330, pop: 30_000, zone: 'paris'  },
    { id: 'invalides',     name: 'Invalides',           x: 345, y: 495, pop: 38_000, zone: 'paris'  },
    { id: 'luxembourg',    name: 'Luxembourg',          x: 515, y: 555, pop: 34_000, zone: 'paris'  },
    { id: 'place-italie',  name: "Place d'Italie",      x: 585, y: 650, pop: 36_000, zone: 'paris'  },
    { id: 'porte-orleans', name: "Porte d'Orléans",     x: 475, y: 710, pop: 28_000, zone: 'paris'  },
    { id: 'porte-chapelle',name: "Porte de la Chapelle",x: 545, y: 200, pop: 25_000, zone: 'paris'  },
    { id: 'defense',       name: 'La Défense',          x: 110, y: 390, pop: 60_000, zone: 'petite' },
    { id: 'nanterre',      name: 'Nanterre',            x: 60,  y: 340, pop: 32_000, zone: 'petite' },
    { id: 'vincennes',     name: 'Vincennes',           x: 890, y: 420, pop: 28_000, zone: 'petite' },
    { id: 'disneyland',    name: 'Marne-la-Vallée',     x: 950, y: 485, pop: 45_000, zone: 'grande' },
    { id: 'stade-france',  name: 'Stade de France',     x: 590, y: 135, pop: 35_000, zone: 'petite' },
    { id: 'st-denis',      name: 'Saint-Denis',         x: 500, y: 145, pop: 38_000, zone: 'petite' },
    { id: 'boulogne',      name: 'Boulogne',            x: 175, y: 555, pop: 32_000, zone: 'petite' },
    { id: 'issy',          name: 'Issy',                x: 265, y: 645, pop: 28_000, zone: 'petite' },
    { id: 'versailles',    name: 'Versailles',          x: 75,  y: 720, pop: 45_000, zone: 'grande' },
    { id: 'orly',          name: 'Orly Aéroport',       x: 605, y: 845, pop: 55_000, zone: 'grande', tier: 'major' },
    { id: 'villejuif',     name: 'Villejuif',           x: 575, y: 745, pop: 30_000, zone: 'petite' },
    { id: 'cdg',           name: 'Roissy CDG',          x: 790, y: 80,  pop: 65_000, zone: 'grande', tier: 'major' },
    { id: 'ivry',          name: 'Ivry-sur-Seine',      x: 775, y: 685, pop: 28_000, zone: 'petite' },
    { id: 'creteil',       name: 'Créteil',             x: 865, y: 625, pop: 35_000, zone: 'petite' },
    { id: 'cergy',         name: 'Cergy-Pontoise',      x: 150, y: 115, pop: 40_000, zone: 'grande' },
    { id: 'la-chapelle', name: 'La Chapelle'         , x: 562, y: 232, pop:  34000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'barbes', name: 'Barbès-Rochechouart' , x: 532, y: 265, pop:  36000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'pigalle', name: 'Pigalle'             , x: 482, y: 282, pop:  32000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'stalingrad', name: 'Stalingrad'          , x: 605, y: 235, pop:  33000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'jaurès', name: 'Jaurès'              , x: 632, y: 255, pop:  29000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'gambetta', name: 'Gambetta'            , x: 735, y: 355, pop:  35000, hub: true , zone: 'paris', tier: 'medium' },
    { id: 'pere-lachaise', name: 'Père-Lachaise'       , x: 705, y: 385, pop:  31000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'oberkampf', name: 'Oberkampf'           , x: 650, y: 375, pop:  28000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'arts-metiers', name: 'Arts et Métiers'     , x: 585, y: 395, pop:  26000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'hotel-de-ville', name: 'Hôtel de Ville'      , x: 555, y: 455, pop:  34000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'concorde', name: 'Concorde'            , x: 385, y: 435, pop:  37000, hub: true , zone: 'paris', tier: 'medium' },
    { id: 'madeleine', name: 'Madeleine'           , x: 415, y: 390, pop:  31000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'miromesnil', name: 'Miromesnil'          , x: 365, y: 355, pop:  26000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'villiers', name: 'Villiers'            , x: 355, y: 315, pop:  25000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'clichy-place', name: 'Place de Clichy'     , x: 435, y: 295, pop:  33000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'ternes', name: 'Ternes'              , x: 315, y: 360, pop:  24000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'kleber', name: 'Kléber'              , x: 255, y: 420, pop:  23000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'alma-marceau', name: 'Alma-Marceau'        , x: 295, y: 465, pop:  25000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'duroc', name: 'Duroc'               , x: 395, y: 555, pop:  27000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'pasteur', name: 'Pasteur'             , x: 415, y: 595, pop:  26000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'denfert', name: 'Denfert-Rochereau'   , x: 525, y: 665, pop:  42000, hub: true , zone: 'paris', tier: 'major' },
    { id: 'alesia', name: 'Alésia'              , x: 495, y: 688, pop:  25000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'gobelins', name: 'Les Gobelins'        , x: 565, y: 610, pop:  24000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'chevaleret', name: 'Chevaleret'          , x: 665, y: 595, pop:  22000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'reilly-diderot', name: 'Reuilly-Diderot'     , x: 735, y: 485, pop:  27000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'daumesnil', name: 'Daumesnil'           , x: 765, y: 515, pop:  25000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'bel-air', name: 'Bel-Air'             , x: 825, y: 490, pop:  21000, hub: false, zone: 'paris', tier: 'medium' },
    { id: 'abbesses', name: 'Abbesses'            , x: 498, y: 275, pop:  16000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'lamarck', name: 'Lamarck-Caulaincourt', x: 472, y: 255, pop:  14000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'guy-moquet', name: 'Guy Môquet'          , x: 418, y: 252, pop:  15000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'brochant', name: 'Brochant'            , x: 388, y: 272, pop:  14500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'rome', name: 'Rome'                , x: 395, y: 302, pop:  15000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'liege', name: 'Liège'               , x: 425, y: 315, pop:  14000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'trinite', name: 'Trinité'             , x: 442, y: 335, pop:  15000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'havre-caumartin', name: 'Havre-Caumartin'     , x: 435, y: 362, pop:  19000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'chaussedantin', name: "Chaussée d'Antin"    , x: 455, y: 355, pop:  18000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'richelieu-drouot', name: 'Richelieu-Drouot'    , x: 495, y: 362, pop:  18500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'grands-boulevards', name: 'Grands Boulevards'   , x: 518, y: 365, pop:  17500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'bonne-nouvelle', name: 'Bonne Nouvelle'      , x: 545, y: 372, pop:  17000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'strasbourg-st-denis', name: 'Strasbourg-Saint-Denis', x: 572, y: 375, pop:  20000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'temple', name: 'Temple'              , x: 605, y: 388, pop:  15000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'parmentier', name: 'Parmentier'          , x: 662, y: 362, pop:  15500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'saint-ambroise', name: 'Saint-Ambroise'      , x: 682, y: 412, pop:  14500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'richard-lenoir', name: 'Richard-Lenoir'      , x: 665, y: 428, pop:  14000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'chevreuse-ledru', name: 'Ledru-Rollin'        , x: 712, y: 472, pop:  16000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'faubourg-st-antoine', name: 'Faidherbe-Chaligny'  , x: 748, y: 462, pop:  15500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'couronnes', name: 'Couronnes'           , x: 672, y: 345, pop:  15000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'menilmontant', name: 'Ménilmontant'        , x: 685, y: 362, pop:  15000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'philippe-auguste', name: 'Philippe Auguste'    , x: 722, y: 405, pop:  14500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'charonne', name: 'Charonne'            , x: 738, y: 425, pop:  14000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'avron', name: 'Avron'               , x: 772, y: 452, pop:  14500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'picpus', name: 'Picpus'              , x: 785, y: 478, pop:  14000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'st-paul', name: 'Saint-Paul'          , x: 605, y: 458, pop:  18000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'sully-morland', name: 'Sully-Morland'       , x: 622, y: 482, pop:  16000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'quai-de-la-rapee', name: 'Quai de la Rapée'    , x: 668, y: 492, pop:  17500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'cour-st-emilion', name: 'Cour Saint-Émilion'  , x: 732, y: 578, pop:  18000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'censi-daubenton', name: 'Censier-Daubenton'   , x: 558, y: 582, pop:  15500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'place-monge', name: 'Place Monge'         , x: 568, y: 552, pop:  16000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'maubert-mutualite', name: 'Maubert-Mutualité'   , x: 552, y: 512, pop:  16500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'cluny-sorbonne', name: 'Cluny-La Sorbonne'   , x: 528, y: 512, pop:  18000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'odeon', name: 'Odéon'               , x: 502, y: 515, pop:  18500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'saint-germain', name: 'Saint-Germain-des-Prés', x: 472, y: 505, pop:  17000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'rue-du-bac', name: 'Rue du Bac'          , x: 435, y: 492, pop:  16000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'solferino', name: 'Solférino'           , x: 412, y: 482, pop:  15000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'vauban', name: 'Saint-François-Xavier', x: 378, y: 535, pop:  13500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'segur', name: 'Ségur'               , x: 355, y: 552, pop:  13500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'cambronne', name: 'Cambronne'           , x: 342, y: 578, pop:  15500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'la-motte-picquet', name: 'La Motte-Picquet'    , x: 315, y: 538, pop:  21000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'bir-hakeim', name: 'Bir-Hakeim'          , x: 272, y: 498, pop:  18500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'passy', name: 'Passy'               , x: 225, y: 485, pop:  15000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'ranelagh', name: 'Ranelagh'            , x: 195, y: 472, pop:  14500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'jasmin', name: 'Jasmin'              , x: 198, y: 505, pop:  14000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'michel-ange-molitor', name: 'Michel-Ange-Molitor' , x: 185, y: 525, pop:  16500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'porte-de-saint-cloud', name: 'Porte de Saint-Cloud', x: 168, y: 542, pop:  18000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'porte-de-versailles', name: 'Porte de Versailles' , x: 295, y: 665, pop:  19500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'convention', name: 'Convention'          , x: 335, y: 635, pop:  16500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'vaugirard', name: 'Vaugirard'           , x: 365, y: 622, pop:  16000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'gaite', name: 'Gaîté'               , x: 438, y: 638, pop:  15500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'edgar-quinet', name: 'Edgar Quinet'        , x: 458, y: 632, pop:  14500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'raspail', name: 'Raspail'             , x: 488, y: 648, pop:  17000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'mouton-duvernet', name: 'Mouton-Duvernet'     , x: 495, y: 672, pop:  14500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'glaciere', name: 'Glacière'            , x: 545, y: 668, pop:  15000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'corvisart', name: 'Corvisart'           , x: 568, y: 662, pop:  14500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'tolbiac', name: 'Tolbiac'             , x: 618, y: 652, pop:  16000, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'nationale', name: 'Nationale'           , x: 652, y: 642, pop:  15500, hub: false, zone: 'paris', tier: 'minor' },
    { id: 'levallois', name: 'Levallois-Perret'    , x: 245, y: 305, pop:  27000, hub: false, zone: 'petite', tier: 'medium' },
    { id: 'clichy-ville', name: 'Clichy'              , x: 315, y: 235, pop:  25000, hub: false, zone: 'petite', tier: 'medium' },
    { id: 'aubervilliers', name: 'Aubervilliers'       , x: 655, y: 195, pop:  28000, hub: false, zone: 'petite', tier: 'medium' },
    { id: 'bobigny', name: 'Bobigny'             , x: 755, y: 225, pop:  29000, hub: false, zone: 'petite', tier: 'medium' },
    { id: 'montreuil', name: 'Montreuil'           , x: 815, y: 365, pop:  31000, hub: false, zone: 'petite', tier: 'medium' },
    { id: 'fontenay-sous-bois', name: 'Fontenay-sous-Bois'  , x: 875, y: 455, pop:  24000, hub: false, zone: 'petite', tier: 'minor' },
    { id: 'nogent-sur-marne', name: 'Nogent-sur-Marne'    , x: 915, y: 535, pop:  23000, hub: false, zone: 'petite', tier: 'minor' },
    { id: 'maisons-alfort', name: 'Maisons-Alfort'      , x: 795, y: 615, pop:  25000, hub: false, zone: 'petite', tier: 'minor' },
    { id: 'arcueil-cachan', name: 'Arcueil-Cachan'      , x: 495, y: 775, pop:  23000, hub: false, zone: 'petite', tier: 'minor' },
    { id: 'antony', name: 'Antony'              , x: 465, y: 835, pop:  27000, hub: false, zone: 'petite', tier: 'medium' },
    { id: 'clamart', name: 'Clamart'             , x: 315, y: 715, pop:  24000, hub: false, zone: 'petite', tier: 'minor' },
    { id: 'meudon', name: 'Meudon'              , x: 215, y: 685, pop:  22000, hub: false, zone: 'petite', tier: 'minor' },
    { id: 'sevres', name: 'Sèvres'              , x: 145, y: 615, pop:  21000, hub: false, zone: 'petite', tier: 'minor' },
    { id: 'rueil-malmaison', name: 'Rueil-Malmaison'     , x:  85, y: 285, pop:  26000, hub: false, zone: 'petite', tier: 'minor' },
    { id: 'argenteuil', name: 'Argenteuil'          , x: 295, y: 165, pop:  31000, hub: false, zone: 'petite', tier: 'medium' },
    { id: 'sarcelles', name: 'Sarcelles'           , x: 565, y:  85, pop:  27000, hub: false, zone: 'grande', tier: 'minor' },
    { id: 'aulnay', name: 'Aulnay-sous-Bois'    , x: 765, y: 165, pop:  29000, hub: false, zone: 'petite', tier: 'minor' },
    { id: 'noisy-le-grand', name: 'Noisy-le-Grand'      , x: 925, y: 575, pop:  28000, hub: false, zone: 'grande', tier: 'minor' },
    { id: 'massy-palaiseau', name: 'Massy-Palaiseau'     , x: 385, y: 855, pop:  36000, hub: true , zone: 'grande', tier: 'medium' },
  ],

  ECONOMY: {
    startingBudget: 8_500_000,
    debtInterestRate: 0.08,
    baseFraudRate: 0.14,
  },

  TIME: {
    speeds: {
      '0': 0,
      'normal': 1 / 60,
      'x1': 5 / 60,
      'x2': 20 / 60,
    }
  },

  HOUR_FACTORS: [
    0.10, 0.06, 0.05, 0.05, 0.08, 0.25,
    0.72, 1.48, 1.92,
    1.05, 0.82, 0.72, 0.78, 0.68, 0.65, 0.78, 1.05,
    1.72, 1.90, 1.45,
    0.88, 0.65, 0.42, 0.22,
  ],

  EVENTS: {
    fixed: [
      { id: '14juillet', name: '🎆 14 Juillet', month: 6, day: 14, durationDays: 1, description: 'Fête nationale ! Affluence sur les Champs-Élysées.', effects: { boostDemand: { etoile: 2.5, trocadero: 3, chatelet: 1.8 } } },
      { id: 'rentree', name: '📚 Rentrée scolaire', month: 8, day: 1, durationDays: 3, description: 'La rentrée augmente la fréquentation.', effects: { globalDemand: 1.25 } },
    ],
    random: [
      { id: 'manif', name: '✊ Manifestation', probability: 0.02, durationHours: 10, description: 'Manifestation à République ! Mobilisez la Brigade spéciale.', effects: { stationClosures: ['republique', 'bastille'], globalDemand: 0.75, needsBrigade: true } },
      { id: 'greve', name: '🛑 Grève', probability: 0.012, durationHours: 24, description: 'Grève partielle sur les bus.', effects: { modeReduction: { bus: 0.55 }, globalDemand: 0.85 } },
      { id: 'intemperies', name: '🌧️ Intempéries', probability: 0.025, durationHours: 8, description: 'Fortes pluies : fréquentation réduite.', effects: { globalDemand: 0.88 } },
      { id: 'concert', name: '🎤 Concert à Bercy', probability: 0.02, durationHours: 6, description: 'Concert à Bercy — forte affluence locale.', effects: { boostDemand: { bercy: 4, 'gare-lyon': 1.8 } } },
    ],
  },
};


// ============================================================
// v15 & v16 : NORMALISATION + DONNÉES APPROFONDIES
// ============================================================
if (TE.data && Array.isArray(TE.data.STATIONS)) {
  TE.data.STATIONS.forEach(st => {
    if (typeof st.id === 'string') st.id = st.id.trim();
    if (typeof st.name === 'string') st.name = st.name.trim();
    if (typeof st.zone === 'string') st.zone = st.zone.trim();
    // Territoire dynamique (v21)
    const basePop = st.pop || 25000;
    st.jobs = st.jobs || Math.round(basePop * (st.hub ? 0.95 : 0.45));
    st.schools = st.schools || Math.max(1, Math.round(basePop / 12000));
    st.commerce = st.commerce || Math.max(1, Math.round(basePop / 9000));
  });
}

TE.data.DIRECTIONS = [
  { id: 'dg', name: 'Direction Générale', icon: '🏛️', desc: 'Stratégie, budget et coordination.' },
  { id: 'exploitation', name: 'Direction Exploitation', icon: '🚇', desc: 'Lignes, horaires, fréquence et conducteurs.' },
  { id: 'technique', name: 'Direction Technique', icon: '🔧', desc: 'Maintenance, ateliers et dépôts.' },
  { id: 'rh', name: 'Direction RH', icon: '👷', desc: 'Recrutement, salaires, formation et syndicats.' },
  { id: 'finance', name: 'Direction Financière', icon: '💶', desc: 'Comptabilité, bilans, emprunts et fiscalité.' },
  { id: 'securite', name: 'Direction Sécurité', icon: '🛡️', desc: 'Contrôles, prévention et anti-fraude.' },
  { id: 'commercial', name: 'Direction Commerciale', icon: '📢', desc: 'Tarifs, publicité et contrats collectivités.' },
];

TE.data.DEPOT_LEVELS = [
  { level: 1, name: 'Garage simple', capBonus: 0, repairSpeed: 1.0, cost: 0 },
  { level: 2, name: 'Atelier de maintenance', capBonus: 2, repairSpeed: 1.4, cost: 450_000 },
  { level: 3, name: 'Centre technique complet', capBonus: 5, repairSpeed: 1.9, cost: 950_000 },
  { level: 4, name: 'Grand centre régional', capBonus: 9, repairSpeed: 2.5, cost: 1_800_000 },
];

TE.data.CONSTRUCTION_FIRMS = [
  { id: 'eco_btp', name: 'ÉcoBTP Express', costMult: 0.90, delayRisk: 0.35, speedMult: 0.92, desc: 'Tarif réduit (-10%), mais risque de retard plus élevé.' },
  { id: 'idf_travaux', name: 'IDF Travaux', costMult: 1.00, delayRisk: 0.15, speedMult: 1.00, desc: 'Équilibre fiable entre budget et délais.' },
  { id: 'grand_paris_ing', name: 'Grand Paris Ingénierie', costMult: 1.18, delayRisk: 0.04, speedMult: 1.22, desc: 'Plus cher (+18%), chantier rapide et très fiable.' },
];

TE.data.CONSTRUCTION_STEPS = [
  'Étude de faisabilité',
  'Étude de fréquentation',
  'Étude géologique',
  'Acquisition des terrains',
  'Autorisations administratives',
  'Appel d\'offres',
  'Choix de l\'entreprise de travaux',
  'Début des travaux',
  'Contrôle du chantier',
  'Mise en service',
];

TE.data.MUNICIPAL_CONTRACTS = [
  { id: 'c_nord', name: 'Commune de Saint-Denis — Navette Urbaine', mode: 'bus', minLines: 1, annualSubsidy: 420_000, durationDays: 60, desc: 'Desserte régulière du nord parisien avec subvention.' },
  { id: 'c_est', name: 'Communauté d\'Est Ensemble — Tram Express', mode: 'tram', minLines: 2, annualSubsidy: 1_250_000, durationDays: 90, desc: 'Renforcement des liaisons est-ouest.' },
  { id: 'c_aero', name: 'Contrat Aéroports de Paris — Liaison Rapide', mode: 'intercite', minLines: 3, annualSubsidy: 2_600_000, durationDays: 120, desc: 'Desserte haute fréquence vers Roissy CDG / Orly.' },
];

TE.data.PROGRESSION_PHASES = [
  { phase: 1, name: 'Petite entreprise (Années 1–3)', reqLines: 0, reqPax: 0, unlock: 'Lignes de Bus & premiers dépôts' },
  { phase: 2, name: 'Développement régional (Années 3–8)', reqLines: 2, reqPax: 15_000, unlock: 'Tramway & Contrats municipaux' },
  { phase: 3, name: 'Opérateur métropolitain (Années 8–15)', reqLines: 4, reqPax: 45_000, unlock: 'Métro & Centre de contrôle' },
  { phase: 4, name: 'Grand opérateur (Années 15+)', reqLines: 7, reqPax: 100_000, unlock: 'RER & grands contrats publics' },
];

TE.data.EXTRA_EVENTS_V17 = [
  { id: 'canicule', name: '🌡️ Canicule', probability: 0.015, durationHours: 14, description: 'Fortes chaleurs : consommation électrique et fatigue matériel en hausse.', effects: { globalDemand: 0.92 } },
  { id: 'inondation', name: '🌊 Crue de la Seine', probability: 0.008, durationHours: 18, description: 'Perturbations sur les axes longeant la Seine.', effects: { globalDemand: 0.80 } },
  { id: 'neige', name: '❄️ Neige & Verglas', probability: 0.012, durationHours: 12, description: 'Bus ralentis et demande décalée vers le fer.', effects: { modeReduction: { bus: 0.65 }, globalDemand: 0.88 } },
  { id: 'jo', name: '🏅 Grands Jeux / Événement Mondial', probability: 0.006, durationHours: 24, description: 'Affluence massive dans toute l\'Île-de-France !', effects: { globalDemand: 1.45 } },
  { id: 'panne_sig', name: '🚦 Panne de signalisation', probability: 0.018, durationHours: 6, description: 'Ralentissements temporaires sur le réseau ferré.', effects: { modeReduction: { metro: 0.82, rer: 0.78 }, globalDemand: 0.94 } },
];
if (TE.data.EVENTS && Array.isArray(TE.data.EVENTS.random)) {
  TE.data.EVENTS.random = TE.data.EVENTS.random.concat(TE.data.EXTRA_EVENTS_V17);
}
