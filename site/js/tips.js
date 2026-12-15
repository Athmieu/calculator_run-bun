/* Infobulles (talents FR/EN) et table des natures. Données : PokeAPI. */
(function () {
  const AB = window.RNB_ABILITIES || {}, NAT = window.RNB_NATURES || {};
  const STAT = { 2: 'Atq', 3: 'Déf', 4: 'Atq Spé', 5: 'Déf Spé', 6: 'Vit' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const abIdx = {}; for (const k in AB) abIdx[norm(k)] = k;

  function ability(en) { const k = abIdx[norm(en)]; return k ? Object.assign({ en: k }, AB[k]) : null; }
  /** HTML de l'infobulle d'un talent */
  function abilityTip(en) {
    const a = ability(en);
    if (!a) return en ? `<b>${esc(en)}</b><div class="muted">Pas de description (talent propre à Run &amp; Bun ?)</div>` : '';
    return `<div><b>${esc(a.fr)}</b>${a.fr !== a.en ? ` <span class="muted">(${esc(a.en)})</span>` : ''}</div>` +
      (a.dfr ? `<div class="tip-fr">🇫🇷 ${esc(a.dfr)}</div>` : '') + (a.den ? `<div class="tip-en">🇬🇧 ${esc(a.den)}</div>` : '');
  }
  /** "Intimidation (Intimidate)" */
  const abilityLabel = en => { const a = ability(en); return a && a.fr !== a.en ? `${a.fr} (${a.en})` : (en || ''); };

  function nature(en) { return NAT[en] || null; }
  /** "Rigide / Adamant (+Atq −Atq Spé)" */
  function natureLabel(en) {
    const n = nature(en); if (!n) return en;
    const eff = n.up === n.down ? 'neutre' : `+${STAT[n.up]} −${STAT[n.down]}`;
    return `${n.fr} / ${en} (${eff})`;
  }
  function natureTable(current) {
    const ids = [2, 3, 4, 5, 6];
    const byUD = {}; for (const en in NAT) byUD[NAT[en].up + '-' + NAT[en].down] = en;
    return `<table class="nat-table"><tr><th class="muted">+ \\ −</th>${ids.map(d => `<th>−${STAT[d]}</th>`).join('')}</tr>` +
      ids.map(u => `<tr><th>+${STAT[u]}</th>${ids.map(d => { const en = byUD[u + '-' + d]; const n = NAT[en]; return `<td class="${u === d ? 'neutral' : ''} ${en === current ? 'cur' : ''}" data-nat="${esc(en)}" title="${esc(en)}"><b>${esc(n.fr)}</b><div class="small muted">${esc(en)}</div></td>`; }).join('')}</tr>`).join('') +
      `</table><div class="small muted">Ligne = stat augmentée de 10 %, colonne = stat baissée de 10 %. Diagonale = natures neutres.</div>`;
  }

  // Infobulle flottante pour tout élément [data-tip] (texte HTML) ou [data-ability] (nom anglais du talent)
  let box = null;
  function show(el, html) {
    if (!html) return;
    if (!box) { box = document.createElement('div'); box.className = 'tipbox'; document.body.appendChild(box); }
    box.innerHTML = html; box.style.display = 'block';
    const r = el.getBoundingClientRect();
    const w = Math.min(360, window.innerWidth - 20);
    box.style.maxWidth = w + 'px';
    let left = Math.max(10, Math.min(r.left, window.innerWidth - w - 10));
    let top = r.bottom + 6;
    box.style.left = left + window.scrollX + 'px'; box.style.top = top + window.scrollY + 'px';
    const bh = box.offsetHeight;
    if (r.bottom + bh + 12 > window.innerHeight && r.top > bh + 12) box.style.top = (r.top - bh - 6 + window.scrollY) + 'px';
  }
  function hide() { if (box) box.style.display = 'none'; }
  document.addEventListener('mouseover', e => {
    const el = e.target.closest && e.target.closest('[data-ability],[data-tip]');
    if (!el) return;
    const html = el.dataset.ability !== undefined ? abilityTip(el.dataset.ability || el.value) : el.dataset.tip;
    show(el, html);
  });
  document.addEventListener('mouseout', e => { const el = e.target.closest && e.target.closest('[data-ability],[data-tip]'); if (el && !el.contains(e.relatedTarget)) hide(); });
  document.addEventListener('focusin', e => { const el = e.target.closest && e.target.closest('[data-ability]'); if (el) show(el, abilityTip(el.dataset.ability || el.value)); });
  document.addEventListener('focusout', hide);
  window.addEventListener('scroll', hide, true);

  window.RNBTips = { ability, abilityTip, abilityLabel, nature, natureLabel, natureTable };
})();
