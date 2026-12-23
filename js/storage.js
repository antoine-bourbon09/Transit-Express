// ============================================================
// GESTION DES COMPTES & SAUVEGARDE — Transit Express v17
// ============================================================

TE.storage = (() => {
  const USER_PREFIX = 'transit_express_v17_user_';

  function listAccounts() {
    const out = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(USER_PREFIX)) out.push(k.slice(USER_PREFIX.length));
    }
    return out;
  }
  function accountExists(u) { return localStorage.getItem(USER_PREFIX + u) !== null; }
  function createAccount(u) {
    if (accountExists(u)) return false;
    localStorage.setItem(USER_PREFIX + u, JSON.stringify({ username: u, createdAt: Date.now(), state: null }));
    return true;
  }
  function saveState(u, state) {
    const key = USER_PREFIX + u;
    const data = JSON.parse(localStorage.getItem(key) || JSON.stringify({ username: u }));
    data.state = state;
    data.lastSaved = Date.now();
    localStorage.setItem(key, JSON.stringify(data));
  }
  function loadState(u) {
    const raw = localStorage.getItem(USER_PREFIX + u);
    // répare les identifiants avec espaces des anciennes parties
    return raw ? JSON.parse(raw.replace(/"([a-z0-9-]+) +"/g, '"$1"')).state : null;
  }
  return { listAccounts, accountExists, createAccount, saveState, loadState };
})();
