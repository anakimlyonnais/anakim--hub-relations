/* Hôte minimal : montre ce que le module attend de l'application qui l'accueille. Données inventées. */
(() => {
  'use strict';
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const day = (n) => new Date(Date.now() - n * 864e5).toISOString();
  const parseD = (v) => { const d = v ? new Date(v) : null; return d && !isNaN(d) ? d : null; };
  const rows = [['a', 'Camille Exemple', '514 555-0141', 'Planifié', 1], ['b', 'Léa Fictive', '450 555-0112', 'En cours', 2], ['c', 'Marc Essai', '514 555-0199', 'Terminé', 40], ['d', 'Nadia Modèle', '438 555-0123', 'Liste de contact', null], ['e', 'Samuel Démo', '438 555-0178', 'Nurturing', 20]];
  const S = { ventes: new Map(), membres: new Map(), contacts: new Map(rows.map(([id, name, tel, statut, n]) => [id, { id, name, tel, statut, journal: n ? [{ d: day(n), a: 'Appel de démonstration' }] : [] }])) };
  const ui = { q: '' };
  let view = () => '';
  const render = () => {
    const typing = document.activeElement?.id === 'q';
    document.querySelector('#view').innerHTML = view();
    if (typing) { const q = document.querySelector('#q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  };
  window.HubRelations({
    S, ui, esc, parseD, render,
    arr: (v) => (Array.isArray(v) ? v : []),
    fmtD: (v) => parseD(v)?.toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' }) || '',
    isLate: (v) => !!parseD(v) && parseD(v) < new Date(),
    sortName: (a, b) => a.name.localeCompare(b.name, 'fr'),
    callable: (c) => c.statut !== 'Perdu' && !!c.tel,
    STATUTS: ['Liste de contact', 'Planifié', 'En cours', 'Terminé', 'Nurturing', 'Perdu'],
    STATUT_C: { 'Liste de contact': 'var(--gray)', 'Planifié': 'var(--accent-ink)', 'En cours': 'var(--warn)', 'Terminé': 'var(--ok)', 'Nurturing': 'var(--orange)', 'Perdu': 'var(--bad)' },
    hubRegisterView: (_name, fn) => { view = fn; },
    hubMountExtraTabs: () => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.v = 'relations'; b.setAttribute('aria-current', 'true');
      b.innerHTML = '<span></span><span>Relations</span>';
      document.querySelector('#tabs').append(b);
    },
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'q') { ui.q = e.target.value; render(); } });
  /* Les actions (suivi, rendez-vous, fiche complète) appartiennent à l'application hôte. */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act],[data-open]');
    if (a) document.querySelector('#journal').textContent = `Action à gérer par l'application : ${a.dataset.act || 'ouvrir ' + a.dataset.open}`;
  });
  render();
})();
