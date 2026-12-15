/* Run & Bun — Suivi Nuzlocke (règle : première rencontre par zone).
 * Données : localStorage 'rnb.nuzlocke' = { [nomDeZone]: { status, species?, nickname?, note? } }
 *   status : 'alive' (en vie, équipe/PC) | 'dead' (mort) | 'failed' (rencontre ratée : fuite, K.O., capture manquée)
 * Toute entrée présente = zone utilisée.
 * Expose window.RNBNuz (utilisé par les pages Zones, Zone et Nuzlocke de app.js).
 */
(function () {
  const KEY = 'nuzlocke';
  const STATUS = [['alive', 'En vie'], ['dead', 'Mort'], ['failed', 'Raté']];
  const STATUS_FR = Object.fromEntries(STATUS);
  const R = () => window.RNB;   // app.js est chargé après ce fichier : accès paresseux
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const frName = en => (window.RNBNames && en ? window.RNBNames.fr(en) : en || '');
  const zones = () => (window.RNB_WORLD ? window.RNB_WORLD.locations : []).map(l => l.name);

  /* ---------- stockage ---------- */
  function all() {
    const d = R().LS.get(KEY, {});
    return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  }
  function save(d) { R().LS.set(KEY, d); }
  const get = zone => all()[zone] || null;
  function set(zone, patch) {
    const d = all();
    if (patch === null) delete d[zone];
    else {
      const e = Object.assign({ status: 'alive' }, d[zone] || {}, patch);
      for (const k of ['species', 'nickname', 'note']) if (!e[k]) delete e[k];
      d[zone] = e;
    }
    save(d);
    return d[zone] || null;
  }
  function counts(d = all()) {
    const c = { done: 0, alive: 0, dead: 0, failed: 0, total: zones().length };
    const zs = new Set(zones());
    for (const [z, e] of Object.entries(d)) {
      if (zs.has(z)) c.done++;
      if (c[e.status] !== undefined) c[e.status]++;
    }
    return c;
  }
  const countText = c => `${c.done} zone${c.done > 1 ? 's' : ''} faite${c.done > 1 ? 's' : ''} / ${c.total}`;

  /* ---------- widget par zone ---------- */
  const DL_ID = 'nz-dl';
  const datalist = () => (window.RNBNames ? window.RNBNames.datalist(DL_ID) : '');
  function statusSelect(st) {
    return `<select class="nz-st nz-st-${esc(st)}" title="Statut">${STATUS.map(([k, l]) => `<option value="${k}"${k === st ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
  }
  /** Contrôle « zone faite » : compact (liste des zones) ou complet (page d'une zone). */
  function control(zone, opts = {}) {
    const e = get(zone), full = !!opts.full;
    const mon = e && e.species ? `<span class="nz-mon">${R().sprite(e.species, 'sm')}<b>${esc(frName(e.species))}</b></span>` : '';
    return `<div class="nz-ctl${e ? ' on st-' + esc(e.status) : ''}${full ? ' card nz-full' : ''}" data-nz="${esc(zone)}">
      ${full ? '<b class="nz-title">Nuzlocke</b>' : ''}
      <label class="nz-lbl" title="Première rencontre de la zone utilisée"><input type="checkbox" class="nz-cb"${e ? ' checked' : ''}> ${full ? 'Zone faite (rencontre utilisée)' : 'Capturé'}</label>
      ${e ? statusSelect(e.status) : ''}
      ${mon}
      <input class="nz-sp" list="${DL_ID}" placeholder="${e && e.species ? 'Changer…' : 'Pokémon (FR/EN)'}" value="" autocomplete="off">
      ${full && e ? `<input class="nz-nick" placeholder="Surnom" value="${esc(e.nickname || '')}"><input class="nz-note" placeholder="Note (niveau, cause de la mort…)" value="${esc(e.note || '')}">` : ''}
      ${full ? '<a class="small" href="#/nuzlocke">Suivi Nuzlocke →</a>' : ''}
    </div>`;
  }

  /** Écoute les modifications dans `root` (délégation). Tout élément [data-nz] peut contenir
   *  .nz-cb, .nz-st, .nz-sp, .nz-nick, .nz-note, .nz-del. onChange(zone, entrée|null, hôte, champ) après écriture. */
  function bind(root, onChange) {
    if (!root || root._nzBound) return;
    root._nzBound = true;
    const handle = (t) => {
      const host = t.closest('[data-nz]');
      if (!host || !root.contains(host)) return;
      const zone = host.dataset.nz;
      let e;
      if (t.classList.contains('nz-cb')) e = t.checked ? set(zone, {}) : set(zone, null);
      else if (t.classList.contains('nz-st')) e = set(zone, { status: t.value });
      else if (t.classList.contains('nz-nick')) e = set(zone, { nickname: t.value.trim() });
      else if (t.classList.contains('nz-note')) e = set(zone, { note: t.value.trim() });
      else if (t.classList.contains('nz-sp')) {
        const v = t.value.trim();
        if (!v) return;
        const en = window.RNBNames && window.RNBNames.toEn(v);
        if (!en) { R().toast(`Pokémon inconnu : « ${v} »`); return; }
        e = set(zone, { species: en });
      } else return;
      onChange && onChange(zone, e, host, t);
    };
    root.addEventListener('change', ev => handle(ev.target));
    root.addEventListener('click', ev => {
      const b = ev.target.closest('.nz-del');
      if (!b || !root.contains(b)) return;
      const host = b.closest('[data-nz]');
      if (!confirm(`Retirer « ${host.dataset.nz} » du suivi ?`)) return;
      set(host.dataset.nz, null);
      onChange && onChange(host.dataset.nz, null, host);
    });
  }
  /** Remplace un widget compact/complet par sa version à jour. */
  function refresh(host, opts) {
    const tmp = document.createElement('div');
    tmp.innerHTML = control(host.dataset.nz, opts);
    const n = tmp.firstElementChild; host.replaceWith(n); return n;
  }

  /* ---------- export / import ---------- */
  function exportJSON() {
    const payload = { format: 'rnb-nuzlocke', version: 1, date: new Date().toISOString(), data: all() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `nuzlocke-run-and-bun-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function parseImport(text) {
    let o = JSON.parse(text);
    if (o && o.format === 'rnb-nuzlocke') o = o.data;
    if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('format inattendu');
    const out = {}, ok = new Set(STATUS.map(s => s[0]));
    for (const [z, e] of Object.entries(o)) {
      if (!e || typeof e !== 'object') continue;
      const r = { status: ok.has(e.status) ? e.status : 'alive' };
      for (const k of ['species', 'nickname', 'note']) if (typeof e[k] === 'string' && e[k]) r[k] = e[k];
      out[z] = r;
    }
    return out;
  }

  /* ---------- page « Nuzlocke » ---------- */
  function render() {
    setTimeout(() => {
      const box = document.getElementById('nzp');
      if (!box) return;
      const draw = () => {
        const y = window.scrollY;
        const d = all(), c = counts(d), order = zones();
        const filt = document.getElementById('nzf').value;
        const keys = Object.keys(d).sort((a, b) => {
          const i = order.indexOf(a), j = order.indexOf(b);
          return (i < 0 ? 1e9 : i) - (j < 0 ? 1e9 : j) || a.localeCompare(b);
        }).filter(z => !filt || d[z].status === filt);
        document.getElementById('nzc').innerHTML = `<span class="pill">${countText(c)}</span>
          <span class="pill nz-p-alive">${c.alive} en vie</span><span class="pill nz-p-dead">${c.dead} mort${c.dead > 1 ? 's' : ''}</span><span class="pill nz-p-failed">${c.failed} raté${c.failed > 1 ? 's' : ''}</span>`;
        const next = order.filter(z => !d[z]);
        document.getElementById('nzn').innerHTML = next.length
          ? `Prochaine zone à faire : <a href="#/zone/${encodeURIComponent(next[0])}">${esc(next[0])}</a>
             · <select id="nza"><option value="">Marquer une zone…</option>${next.map(z => `<option>${esc(z)}</option>`).join('')}</select>`
          : 'Toutes les zones sont faites.';
        box.innerHTML = keys.length ? `<table class="nz-table"><tr><th>Zone</th><th></th><th>Pokémon</th><th>Surnom</th><th>Statut</th><th>Note</th><th></th></tr>${keys.map(z => {
          const e = d[z];
          return `<tr data-nz="${esc(z)}" class="st-${esc(e.status)}">
            <td><a href="#/zone/${encodeURIComponent(z)}">${esc(z)}</a></td>
            <td>${e.species ? R().sprite(e.species, 'sm') : ''}</td>
            <td>${e.species ? `<b>${esc(frName(e.species))}</b>${frName(e.species) !== e.species ? ` <span class="small muted">${esc(e.species)}</span>` : ''}` : '<span class="muted">—</span>'}
              <input class="nz-sp" list="${DL_ID}" placeholder="${e.species ? 'Changer…' : 'Pokémon (FR/EN)'}" autocomplete="off"></td>
            <td><input class="nz-nick" value="${esc(e.nickname || '')}" placeholder="Surnom"></td>
            <td>${statusSelect(e.status)}</td>
            <td><input class="nz-note" value="${esc(e.note || '')}" placeholder="Note"></td>
            <td><button type="button" class="nz-del" title="Retirer du suivi">✕</button></td></tr>`;
        }).join('')}</table>` : `<p class="muted">${filt ? 'Aucune zone avec ce statut.' : 'Aucune zone cochée pour l\'instant. Coche les zones depuis la page <a href="#/zones">Zones</a> ou ci-dessus.'}</p>`;
        window.scrollTo(0, y);
      };
      bind(box, (z, e, h, t) => { if (t && /nz-(nick|note)/.test(t.className)) return; draw(); });
      document.getElementById('nzf').addEventListener('change', draw);
      document.getElementById('nzn').addEventListener('change', ev => {
        if (ev.target.id !== 'nza' || !ev.target.value) return;
        set(ev.target.value, {}); draw();
      });
      document.getElementById('nzx').addEventListener('click', exportJSON);
      const file = document.getElementById('nzi');
      document.getElementById('nzib').addEventListener('click', () => file.click());
      file.addEventListener('change', async () => {
        const f = file.files[0]; file.value = '';
        if (!f) return;
        try {
          const data = parseImport(await f.text());
          const n = Object.keys(data).length;
          if (Object.keys(all()).length && !confirm(`Remplacer le suivi actuel par celui du fichier (${n} zone${n > 1 ? 's' : ''}) ?`)) return;
          save(data); draw(); R().toast(`Suivi importé : ${n} zone${n > 1 ? 's' : ''}.`);
        } catch (err) { R().toast('Fichier invalide : ' + err.message); }
      });
      document.getElementById('nzr').addEventListener('click', () => {
        if (!confirm('Effacer tout le suivi Nuzlocke ? Pense à exporter avant si tu veux le garder.')) return;
        save({}); draw(); R().toast('Suivi Nuzlocke remis à zéro.');
      });
      draw();
    });
    return `<h1>Nuzlocke</h1>
      <p class="muted">Règle de base : seule la première rencontre de chaque zone compte. Coche une zone dès qu'elle est utilisée (capture réussie ou ratée), depuis la page <a href="#/zones">Zones</a>, la page d'une zone ou ici. « Raté » = rencontre perdue (fuite, K.O., capture manquée) : la zone est quand même utilisée.</p>
      <div class="row nz-bar" id="nzc"></div>
      <p class="small" id="nzn"></p>
      <div class="filters"><select id="nzf"><option value="">Tous les statuts</option>${STATUS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
        <button type="button" id="nzx">Exporter (JSON)</button><button type="button" id="nzib">Importer…</button><input type="file" id="nzi" accept=".json,application/json" hidden>
        <button type="button" id="nzr">Tout effacer</button></div>
      <div class="card" id="nzp"></div>${datalist()}`;
  }

  window.RNBNuz = { STATUS, STATUS_FR, all, get, set, save, counts, countText, control, bind, refresh, datalist, render, parseImport, exportJSON };
})();
