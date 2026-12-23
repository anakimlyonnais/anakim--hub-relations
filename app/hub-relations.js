/* Relations : variante qui réunit Contacts, Pipeline et la liste d'appels.
   Les trois vues d'origine restent en place. Utilise les fonctions partagées de HUB (index.html).
   Aucune transcription n'est raccordée à HUB : rien ici n'en parle. */
/* Le script principal de HUB est enfermé dans sa propre portée : il nous passe ce qu'il faut. */
window.HubRelations = (hub) => {
  'use strict';
  const { S, ui, esc, arr, parseD, fmtD, isLate, sortName, callable, STATUTS, STATUT_C, render, hubRegisterView, hubMountExtraTabs } = hub;
  const V = 'relations', KEY = 'hub-relations';
  const CATS = [['tous', 'Tous', 'Toutes les personnes'], ['prospects', 'Prospects', 'Prospects'], ['clients', 'Clients', 'Clients'], ['equipe', 'Équipe', 'Équipe'], ['archives', 'Archives', 'Archives']];
  const ORDERS = [['mix', 'Mélange'], ['new', 'Récents'], ['old', 'Anciens']];
  const COLS = [['name', 'Nom'], ['tel', 'Téléphone'], ['email', 'Courriel'], ['cat', 'Catégorie']];
  const LIST_SIZE = 10, PAGE = 200;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { saved = {}; }
  const st = { mode: saved.mode === 'pipe' ? 'pipe' : 'list', order: ORDERS.some(([k]) => k === saved.order) ? saved.order : 'mix', cat: 'tous', sort: 'name', dir: 1, person: null, calls: null, max: PAGE };
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ mode: st.mode, order: st.order })); } catch {} };

  const fold = (s) => String(s || '').trim().toLowerCase();
  function categories() {
    const clients = new Set([...S.ventes.values()].map((v) => v.clientId).filter(Boolean));
    const team = new Set([...S.membres.values()].map((m) => fold(m.name)).filter(Boolean));
    return (c) => c.statut === 'Perdu' ? 'archives' : team.has(fold(c.name)) ? 'equipe' : c.statut === 'Terminé' || clients.has(c.id) ? 'clients' : 'prospects';
  }
  const catLabel = { prospects: 'Prospect', clients: 'Client', equipe: 'Équipe', archives: 'Archive' };
  const journal = (c) => arr(c.journal).filter((j) => j && parseD(j.d)).sort((a, b) => parseD(b.d) - parseD(a.d));
  const lastContact = (c) => journal(c)[0] || null;
  const initials = (c) => String(c.name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  const dial = (t) => String(t || '').replace(/[^\d+]/g, '');

  /* Liste à appeler d'après les derniers contacts : jamais contacté = le plus ancien. */
  function buildCalls() {
    const at = (c) => { const j = lastContact(c); return j ? parseD(j.d).getTime() : 0; };
    const pool = [...S.contacts.values()].filter(callable).sort((a, b) => at(b) - at(a) || sortName(a, b));
    if (st.order === 'new') return pool.slice(0, LIST_SIZE).map((c) => c.id);
    if (st.order === 'old') return pool.slice().reverse().slice(0, LIST_SIZE).map((c) => c.id);
    const mix = [];
    for (let i = 0, j = pool.length - 1; i <= j && mix.length < LIST_SIZE; i++, j--) { mix.push(pool[i].id); if (i < j && mix.length < LIST_SIZE) mix.push(pool[j].id); }
    return mix;
  }

  function filtered(catOf) {
    const q = fold(ui.q), digits = q.replace(/\D/g, '');
    return [...S.contacts.values()].filter((c) => {
      const k = catOf(c);
      if (st.cat === 'tous' ? k === 'archives' : k !== st.cat) return false;
      if (!q) return true;
      return [c.name, c.email, c.tel].some((v) => fold(v).includes(q)) || (digits.length >= 3 && !/[a-z]/.test(q) && dial(c.tel).includes(digits));
    });
  }

  function table(list, catOf) {
    const val = (c) => st.sort === 'cat' ? catLabel[catOf(c)] : String(c[st.sort] || '');
    list.sort((a, b) => (!val(a) - !val(b)) || val(a).localeCompare(val(b), 'fr', { sensitivity: 'base' }) * st.dir || sortName(a, b));
    const head = COLS.map(([k, l]) => `<th scope="col" aria-sort="${st.sort === k ? (st.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" class="sortbtn" data-rel="sort" data-v="${k}" aria-pressed="${st.sort === k}">${l}<span class="arrow">${st.sort === k ? (st.dir > 0 ? ' ↑' : ' ↓') : ''}</span></button></th>`).join('');
    const rows = list.slice(0, st.max).map((c) => `<tr class="click" data-rel="person" data-id="${esc(c.id)}"><td class="nm"><button type="button" class="rel-name" data-rel="person" data-id="${esc(c.id)}"><span class="rel-av" aria-hidden="true">${esc(initials(c))}</span><span>${esc(c.name || 'Sans nom')}</span></button></td><td>${esc(c.tel || '—')}</td><td>${esc(c.email || '—')}</td><td><span class="rel-badge ${catOf(c)}">${catLabel[catOf(c)]}</span></td></tr>`).join('');
    return `<div class="tablebox"><table class="compact rel-table"><thead><tr>${head}</tr></thead><tbody>${rows || '<tr><td colspan="4" class="empty">Aucune fiche ne correspond.</td></tr>'}</tbody></table></div>
      ${list.length > st.max ? `<button type="button" class="btn" data-rel="more">Afficher plus (${list.length - st.max})</button>` : ''}`;
  }

  function board(list) {
    return `<div class="board">${STATUTS.map((s) => {
      const cards = list.filter((c) => (c.statut || 'Liste de contact') === s).sort(sortName);
      return `<section class="col" style="--c:${STATUT_C[s]}"><header><b>${esc(s)}</b><span>${cards.length}</span></header><div class="cards">${cards.slice(0, 40).map((c) => `<div class="card" data-rel="person" data-id="${esc(c.id)}"><button type="button" class="rel-card" data-rel="person" data-id="${esc(c.id)}">${esc(c.name || 'Sans nom')}</button><div class="sub">${esc(c.processus || '')}</div>${c.prochainSuivi ? `<div class="due ${isLate(c.prochainSuivi) ? 'late' : ''}">Suivi ${esc(fmtD(c.prochainSuivi))}</div>` : ''}</div>`).join('') || '<div class="empty">Aucune fiche</div>'}${cards.length > 40 ? `<div class="small">+ ${cards.length - 40} autres (utilise la recherche)</div>` : ''}</div></section>`;
    }).join('')}</div>`;
  }

  const block = (title, body) => body ? `<div class="rel-block"><h4>${title}</h4>${body}</div>` : '';
  function personPanel(c, catOf) {
    const log = journal(c).slice(0, 3), ans = (ui.gtAns || {})[c.id];
    const follow = [['s2', '2 jours'], ['s7', '7 jours'], ['s14', '2 semaines'], ['s30', '1 mois']].map(([k, l]) => `<button type="button" class="btn" data-act="qa" data-k="${k}" data-id="${esc(c.id)}">Suivi ${l}</button>`).join('');
    return `<div class="rel-head"><span class="rel-av big" aria-hidden="true">${esc(initials(c))}</span><div><h3>${esc(c.name || 'Sans nom')}</h3><span class="small">${esc([catLabel[catOf(c)], c.statut].filter(Boolean).join(' · '))}</span></div></div>
      <div class="row">${c.tel ? `<a class="btn primary" href="tel:${esc(dial(c.tel))}">Appeler</a><a class="btn" href="sms:${esc(dial(c.tel))}">Texto</a>` : '<span class="small">Pas de numéro</span>'}<button type="button" class="btn" data-act="qa" data-k="book" data-id="${esc(c.id)}">Planifier</button></div>
      ${block('Derniers contacts', log.length ? log.map((j) => `<p><b>${esc(fmtD(j.d, false))}</b> · ${esc(j.a)}</p>`).join('') : '<p>Aucun contact enregistré.</p>')}
      ${block('Prochain suivi', `<p class="${isLate(c.prochainSuivi) ? 'late' : ''}">${esc([c.prochainSuivi ? fmtD(c.prochainSuivi) : 'Aucun suivi prévu', c.processus].filter(Boolean).join(' · '))}</p>`)}
      ${block('Rendez-vous', c.prochaineRencontre ? `<p>${esc(fmtD(c.prochaineRencontre))}</p>` : '')}
      ${block('Notes', c.desc ? `<p class="rel-note">${esc(c.desc)}</p>` : '')}
      ${block('Après l’appel', `<div class="row"><button type="button" class="chipbtn" data-rel="ans" data-v="no" data-id="${esc(c.id)}" aria-pressed="${ans === 'no'}">Pas de réponse</button><button type="button" class="chipbtn" data-rel="ans" data-v="yes" data-id="${esc(c.id)}" aria-pressed="${ans === 'yes'}">A répondu</button></div>
        ${ans ? `<div class="row">${ans === 'yes' ? `<button type="button" class="btn primary" data-act="rdvok" data-id="${esc(c.id)}">Rendez-vous confirmé</button>` : ''}${follow}<button type="button" class="btn ghost" data-act="qa" data-k="no" data-id="${esc(c.id)}">Pas intéressé</button></div>` : ''}`)}
      <button type="button" class="btn" data-open="contact" data-id="${esc(c.id)}">Ouvrir la fiche complète</button>`;
  }

  function callPanel() {
    const list = st.calls.map((id) => S.contacts.get(id)).filter(Boolean);
    return `<p class="small">Préparée d’après tes derniers contacts.</p>
      <div class="chips" role="group" aria-label="Ordre de la liste">${ORDERS.map(([k, l]) => `<button type="button" class="chipbtn" data-rel="order" data-v="${k}" aria-pressed="${st.order === k}">${l}</button>`).join('')}</div>
      ${list.map((c, i) => { const j = lastContact(c); return `<div class="rel-call"><div class="row between"><b>${i + 1}. ${esc(c.name || 'Sans nom')}</b><span class="small">${j ? esc(fmtD(j.d, false)) : 'Jamais contacté'}</span></div>${j ? `<div class="small">${esc(j.a)}</div>` : ''}<div class="row"><a class="btn primary" href="tel:${esc(dial(c.tel || c.conjTel))}">Appeler</a><button type="button" class="btn" data-rel="person" data-id="${esc(c.id)}">Fiche</button><button type="button" class="btn ghost" data-rel="drop" data-id="${esc(c.id)}" aria-label="Retirer ${esc(c.name || '')} de la liste">✕</button></div></div>`; }).join('') || '<p class="empty">Aucune personne à appeler.</p>'}
      <button type="button" class="btn" data-rel="phonezone">Refaire la liste</button>`;
  }

  function view_() {
    const catOf = categories(), list = filtered(catOf);
    const c = st.person && S.contacts.get(st.person);
    const title = c ? 'Fiche' : 'Liste à appeler';
    return `<div class="stack"><div class="row between"><h2>Relations</h2><div class="row"><button type="button" class="btn primary" data-rel="phonezone">Démarrer Phone Zone</button><button type="button" class="btn" data-act="newcontact">Nouvelle fiche</button></div></div>
      <div class="row between"><div class="chips" role="group" aria-label="Catégorie">${CATS.map(([k, l]) => `<button type="button" class="chipbtn" data-rel="cat" data-v="${k}" aria-pressed="${st.cat === k}">${l}</button>`).join('')}</div>
        <div class="chips" role="group" aria-label="Vue">${[['list', 'Liste'], ['pipe', 'Pipeline']].map(([k, l]) => `<button type="button" class="chipbtn" data-rel="mode" data-v="${k}" aria-pressed="${st.mode === k}">${l}</button>`).join('')}</div></div>
      <input id="q" class="search" type="search" placeholder="Rechercher une personne…" aria-label="Recherche par nom, courriel ou téléphone" value="${esc(ui.q)}">
      <div class="small">${esc(CATS.find(([k]) => k === st.cat)[2])} : ${list.length}</div>
      ${st.mode === 'pipe' ? board(list) : table(list, catOf)}
      ${c || st.calls ? `<aside class="rel-side" aria-label="${title}"><div class="row between"><b>${title}</b><span>${c && st.calls ? '<button type="button" class="btn ghost" data-rel="back">← Liste</button> ' : ''}<button type="button" class="btn ghost" data-rel="close" aria-label="Fermer">✕</button></span></div>${c ? personPanel(c, catOf) : callPanel()}</aside>` : ''}</div>`;
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rel]');
    /* Les boutons d'action (data-act, data-open) restent gérés par HUB. */
    if (!b || e.target.closest('[data-act],[data-open]')) return;
    const { rel, v, id } = b.dataset;
    if (rel === 'mode') { st.mode = v; persist(); }
    else if (rel === 'cat') { st.cat = v; st.max = PAGE; }
    else if (rel === 'sort') { st.dir = st.sort === v ? -st.dir : 1; st.sort = v; }
    else if (rel === 'more') st.max += PAGE;
    else if (rel === 'person') st.person = id;
    else if (rel === 'phonezone') { st.person = null; st.calls = buildCalls(); }
    else if (rel === 'order') { st.order = v; persist(); st.calls = buildCalls(); }
    else if (rel === 'drop') st.calls = st.calls.filter((x) => x !== id);
    else if (rel === 'back') st.person = null;
    else if (rel === 'close') { st.person = null; st.calls = null; }
    else if (rel === 'ans') { ui.gtAns = ui.gtAns || {}; if (ui.gtAns[id] === v) delete ui.gtAns[id]; else ui.gtAns[id] = v; }
    render();
  });

  hubRegisterView(V, view_);
  hubMountExtraTabs();
  const tab = document.querySelector(`#tabs button[data-v="${V}"]`), after = document.querySelector('#tabs button[data-v="contacts"]');
  if (tab && after) {
    after.after(tab);
    tab.firstChild.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="7" r="3"/><circle cx="18" cy="7" r="3"/><circle cx="12" cy="18" r="3"/><path d="M9 7h6M7.5 9.6l3 5.8M16.5 9.6l-3 5.8"/></svg>';
  }
};
