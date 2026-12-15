/* Noms de Pokémon français <-> anglais (source : PokeAPI).
 * RNBNames.fr('Charizard-Mega-X') -> 'Dracaufeu-Méga-X'
 * RNBNames.toEn('dracaufeu')      -> 'Charizard'   (accepte FR ou EN, sans accents ni majuscules)
 */
(function () {
  const MAP = window.RNB_NAMES_FR || {};
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  const baseIdx = {}; // id anglais -> nom FR
  for (const en in MAP) baseIdx[norm(en)] = MAP[en];
  const SUFFIX = { Mega: 'Méga', Primal: 'Primo', Therian: 'Totémique', Incarnate: 'Avatar', Origin: 'Originel', Busted: 'Démasqué', Crowned: 'Couronné', Gmax: 'Gigamax' };

  const frCache = {};
  function fr(en) {
    if (!en) return en;
    if (frCache[en]) return frCache[en];
    const parts = String(en).split('-');
    let res = en;
    for (let k = parts.length; k >= 1; k--) {
      const base = parts.slice(0, k).join('-');
      const f = baseIdx[norm(base)];
      if (f) {
        const rest = parts.slice(k).map(p => SUFFIX[p] || p);
        res = f + (rest.length ? '-' + rest.join('-') : '');
        break;
      }
    }
    return (frCache[en] = res);
  }

  let idx = null; // nom normalisé (FR ou EN) -> nom anglais du moteur
  let allNames = [];
  function build() {
    if (idx) return;
    idx = {};
    try { allNames = [...window.calc.Generations.get(8).species].map(s => s.name); } catch (e) { allNames = []; }
    for (const en of allNames) {
      idx[norm(en)] = idx[norm(en)] || en;
      const f = fr(en);
      if (f !== en) idx[norm(f)] = idx[norm(f)] || en;
    }
  }
  function toEn(input) {
    build();
    return idx[norm(input)] || null;
  }
  /** "Dracaufeu" ou "Pikachu" (nom FR si différent) */
  const label = en => fr(en);
  /** "Dracaufeu (Charizard)" quand les noms diffèrent */
  const both = en => { const f = fr(en); return f === en ? en : `${f} (${en})`; };
  function datalist(id) {
    build();
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const opts = [];
    for (const en of allNames.slice().sort((a, b) => fr(a).localeCompare(fr(b), 'fr'))) {
      const f = fr(en);
      // une seule entrée par Pokémon : nom FR + nom EN en dessous (Chrome filtre aussi sur le libellé,
      // donc taper le nom anglais trouve quand même l'entrée ; toEn() accepte les deux)
      opts.push(`<option value="${esc(f)}">${f !== en ? esc(en) : ''}</option>`);
    }
    return `<datalist id="${id}">${opts.join('')}</datalist>`;
  }

  window.RNBNames = { fr, toEn, label, both, datalist, norm };
})();
