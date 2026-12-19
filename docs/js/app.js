/* Run & Bun — Documentation : routeur et pages. */
(function () {
  const W = window.RNB_WORLD, TR = window.RNB_TRAINERS;
  const gen = window.calc.Generations.get(8);
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toID = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('rnb.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('rnb.' + k, JSON.stringify(v)); } catch (e) {} },
  };

  /* ---------- utilitaires partagés ---------- */
  const SPRITE_FIX = { 'ho-oh': 'hooh', 'porygon-z': 'porygonz', 'jangmo-o': 'jangmoo', 'hakamo-o': 'hakamoo', 'kommo-o': 'kommoo', 'type: null': 'typenull', 'nidoran-f': 'nidoranf', 'nidoran-m': 'nidoranm', 'mr. mime': 'mrmime', 'mime jr.': 'mimejr', 'mr. rime': 'mrrime' };
  function spriteId(name) {
    const n = String(name || '').toLowerCase().trim();
    for (const k in SPRITE_FIX) if (n === k || n.startsWith(k + '-')) return SPRITE_FIX[k] + toIDdash(n.slice(k.length));
    const parts = n.split('-');
    return toID(parts[0]) + (parts.length > 1 ? '-' + parts.slice(1).map(toID).join('') : '');
  }
  function toIDdash(rest) { return rest ? '-' + toID(rest) : ''; }
  function sprite(name, cls = '') {
    const id = spriteId(name);
    return `<img class="spr ${cls}" loading="lazy" alt="" src="https://play.pokemonshowdown.com/sprites/gen5/${id}.png" onerror="if(!this.dataset.f){this.dataset.f=1;this.src='https://play.pokemonshowdown.com/sprites/gen5/${id.split('-')[0]}.png'}else{this.style.visibility='hidden'}">`;
  }
  const typeBadge = t => `<span class="type t-${toID(t)}">${esc(t)}</span>`;
  const TYPE_FR = { normal: 'Normal', fire: 'Feu', water: 'Eau', electric: 'Électrik', grass: 'Plante', ice: 'Glace', fighting: 'Combat', poison: 'Poison', ground: 'Sol', flying: 'Vol', psychic: 'Psy', bug: 'Insecte', rock: 'Roche', ghost: 'Spectre', dragon: 'Dragon', dark: 'Ténèbres', steel: 'Acier', fairy: 'Fée' };
  const typeBadgeFr = t => `<span class="type t-${toID(t)}" title="${esc(t)}">${TYPE_FR[toID(t)] || esc(t)}</span>`;
  const species = name => { try { return gen.species.get(toID(name)); } catch (e) { return null; } };
  const dexByKey = Object.fromEntries(W.pokemon.map(p => [p.key, p]));
  const STATS = [['hp', 'PV'], ['atk', 'Atq'], ['def', 'Déf'], ['spa', 'Atq Spé'], ['spd', 'Déf Spé'], ['spe', 'Vit']];
  const METHOD_FR = { Land: 'Herbes / sol', Fishing: 'Pêche', Surf: 'Surf', 'Rock Smash': 'Éclate-Roc', Underwater: 'Sous l\'eau', Other: 'Autre' };
  const CAT_FR = { 'Held Item': 'Objet tenu', Berry: 'Baie', TM: 'CT', HM: 'CS', 'Mega Stone': 'Méga-Gemme', 'Heart Scale': 'Écaille Cœur', 'Evolution Item': 'Objet d\'évolution', 'Move Tutor': 'Maître des capacités', 'Rare Candy': 'Super Bonbon' };

  function toast(msg) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg;
    document.body.appendChild(d); setTimeout(() => d.remove(), 3500);
  }

  /* ---------- boîte du joueur (sauvegarde importée) ---------- */
  const Box = {
    get() { return LS.get('box', { party: [], boxes: [], date: null }); },
    set(v) { LS.set('box', v); },
    all() { const b = this.get(); return [...b.party, ...b.boxes.flat()]; },
  };

  async function importSaveFile(file) {
    const buf = await file.arrayBuffer();
    const res = window.RNBSave.parseSave(buf);
    const data = { party: res.party, boxes: res.boxes, date: new Date().toISOString(), file: file.name, v: 2 }; // v2 : IV décalés d'un bit corrigés
    Box.set(data);
    const n = res.party.length + res.boxes.flat().length;
    toast(`Sauvegarde importée : ${res.party.length} Pokémon dans l'équipe, ${n - res.party.length} dans le PC.`);
    return data;
  }

  /* ---------- niveau max actuel (level caps) ---------- */
  const CAP_TRAINERS = [
    ['Team Aqua Grunt Petalburg Woods'], ['Team Aqua Grunt Museum #1', 'Team Aqua Grunt Museum #2'], ['Leader Brawly'], ['Leader Roxanne'],
    ['Trainer Chelle Daycare'], ['Leader Wattson'], ['Trainer Rival Cycling Road Sceptile', 'Trainer Rival Cycling Road Blaziken', 'Trainer Rival Cycling Road Swampert'],
    ['Leader Norman'], ['Winstrate Vito Fallarbor'], ['Magma Leader Maxie Mt Chimney'], ['Leader Flannery'], ['Aqua Admin Shelly Weather Institute'],
    ['Trainer Rival Bridge Sceptile', 'Trainer Rival Bridge Blaziken', 'Trainer Rival Bridge Swampert'], ['Leader Winona'],
    ['Trainer Rival Lilycove Sceptile', 'Trainer Rival Lilycove Blaziken', 'Trainer Rival Lilycove Swampert'], ['Aqua Leader Archie Mt Pyre'],
    ['Magma Leader Maxie Magma Hideout'], ['Aqua Admin Matt Aqua Hideout'], ['Leader Tate', 'Leader Liza'], ['Aqua Leader Archie Seafloor Cavern'],
    ['Leader Juan'], ['Winstrate Vito VR'], ['Champion Wallace'],
  ];
  const CAP_FR = ['Sbire Aqua (Route 104)', 'Sbires Aqua (Musée)', 'Bastien (Champion)', 'Roxanne (Championne)', 'Chelle (Route 117)', 'Voltère (Champion)', 'Rival (Piste Cyclable)', 'Norman (Champion)', 'Vito (Vergazon)', 'Max (Mt. Chimnée)', 'Adriane (Championne)', 'Sarah (Institut Météo)', 'Rival (Route 119)', 'Alizée (Championne)', 'Rival (Nénucrique)', 'Arthur (Mt. Mémoria)', 'Max (Repaire Magma)', 'Matt (Repaire Aqua)', 'Lévy & Tatia (Champions)', 'Arthur (Grotte du Fond Marin)', 'Juan (Champion)', 'Vito (Route Victoire)', 'Pierre Rochard (Maître)'];
  function currentCap() {
    const done = LS.get('capsDone', {});
    for (let i = 0; i < W.caps.length; i++) if (!done[i]) return { i, label: CAP_FR[i], cap: W.caps[i][1] };
    return { i: W.caps.length, label: 'Ligue terminée', cap: 100 };
  }
  const trainerIndex = Object.fromEntries(TR.map((t, i) => [t.name, i]));

  /* ---------- pages ---------- */
  const views = {};

  views.home = () => {
    const b = Box.get(); const cap = currentCap();
    return `<h1>Pokémon Run &amp; Bun — Documentation</h1>
    <p class="muted">Wiki, Pokédex, zones de capture, objets, dresseurs, level caps et calculateur de dégâts avec prédiction de l'IA. Données de la version 1.07.</p>
    <div class="grid g3">
      <a class="card" href="#/calc"><h2>Calculateur</h2><p class="muted">Dégâts, probabilité d'attaque de l'IA et <b>Pokémon que l'IA va envoyer</b> selon ton Pokémon actif.</p></a>
      <a class="card" href="#/equipe"><h2>Mon équipe</h2><p class="muted">${b.date ? `${b.party.length} Pokémon dans l'équipe, ${b.boxes.flat().length} dans le PC (import du ${new Date(b.date).toLocaleString('fr-FR')}).` : 'Importe ton fichier <b>.sav</b> pour récupérer tes Pokémon avec leurs IV et EV.'}</p></a>
      <a class="card" href="#/caps"><h2>Level cap actuel : ${cap.cap}</h2><p class="muted">Prochain combat : ${esc(cap.label)}</p></a>
      <a class="card" href="#/zones"><h2>Zones</h2><p class="muted">${W.locations.length} lieux : Pokémon sauvages (taux et niveaux) et objets à ramasser.</p></a>
      <a class="card" href="#/objets"><h2>Objets</h2><p class="muted">${W.items.length} objets : CT, objets tenus, Méga-Gemmes, Super Bonbons…</p></a>
      <a class="card" href="#/dresseurs"><h2>Dresseurs</h2><p class="muted">${TR.length} dresseurs, équipes complètes dans l'ordre d'envoi.</p></a>
      <a class="card" href="#/pokedex"><h2>Pokédex</h2><p class="muted">${W.pokemon.length} Pokémon : stats Run &amp; Bun, talents, attaques, évolutions.</p></a>
      <a class="card" href="#/ia"><h2>IA de Run &amp; Bun</h2><p class="muted">Document IA 1.07 traduit et barème du choix du Pokémon envoyé.</p></a>
      <a class="card" href="#/extras"><h2>Extras</h2><p class="muted">Casino, échanges, cadeaux, fossiles, Pokémon errants, absents du jeu.</p></a>
    </div>
    <div class="card"><h3>Règles importantes (Mechanic Changes 1.07)</h3><ul>
      <li>Style de combat « Choix » imposé, sac inutilisable en combat de dresseur.</li>
      <li>Les dresseurs et Champions d'arène soignent ton équipe avant le combat.</li>
      <li><b>Les EV sont supprimés</b> : ils valent normalement 0 sur tous tes Pokémon. Coups critiques : 1/16, multiplicateur ×1,5.</li>
      <li>Les CT sont à usage unique. Les CS n'ont pas besoin d'être apprises (CS + badge suffisent).</li>
      <li>Au level cap, plus d'expérience (combats, pension, Endless Candy). Les Super Bonbons permettent de dépasser le cap.</li>
      <li>Les objets consommés ou retirés en combat ne sont pas rendus. On ne peut pas planter de baies.</li>
    </ul></div>`;
  };

  /* Pokédex */
  views.pokedex = (q) => {
    const types = [...new Set(W.pokemon.flatMap(p => p.types))].sort();
    setTimeout(() => {
      const draw = () => {
        const s = toID($('#dq').value), t = $('#dt').value, c = $('#dc').checked;
        const rows = W.pokemon.filter(p => (!s || toID(p.name).includes(s)) && (!t || p.types.includes(t)) && (!c || p.encounters.length)).map(p => {
          const sp = species(p.name); const bs = sp ? sp.baseStats : null;
          const tot = bs ? Object.values(bs).reduce((a, b) => a + b, 0) : '';
          const ab = [p.abilities.primary, p.abilities.secondary, p.abilities.hidden].filter(Boolean);
          return `<tr data-k="${p.key}" style="cursor:pointer"><td>${sprite(p.name, 'sm')}</td><td><b>${esc(p.name)}</b>${p.statChanges ? ' <span class="pill" title="Stats modifiées dans Run & Bun">modifié</span>' : ''}</td><td>${p.types.map(typeBadgeFr).join('')}</td><td class="small">${ab.map(a => `<span class="dotted" data-ability="${esc(a)}">${esc(a)}</span>`).join(' / ')}</td>${bs ? STATS.map(([k]) => `<td class="num">${bs[k]}</td>`).join('') : '<td colspan=6></td>'}<td class="num"><b>${tot}</b></td><td class="num">${p.encounters.length ? '✓' : ''}</td></tr>`;
        });
        $('#dtb').innerHTML = rows.join('') || '<tr><td colspan=12 class="muted">Aucun résultat</td></tr>';
        $('#dn').textContent = rows.length;
      };
      ['#dq', '#dt', '#dc'].forEach(x => $(x).addEventListener('input', draw));
      $('#dtb').addEventListener('click', e => { const tr = e.target.closest('tr[data-k]'); if (tr) location.hash = '#/pokemon/' + tr.dataset.k; });
      draw();
    });
    return `<h1>Pokédex <span class="muted small" id="dn"></span></h1>
      <div class="filters"><input id="dq" class="search" placeholder="Rechercher un Pokémon…" value="${esc(typeof q === 'string' ? q : (q && q.q) || '')}">
      <select id="dt"><option value="">Tous les types</option>${types.map(t => `<option value="${t}">${TYPE_FR[t] || t}</option>`).join('')}</select>
      <label class="row"><input type="checkbox" id="dc"> Capturable à l'état sauvage</label></div>
      <div class="card" style="padding:0;overflow:auto;max-height:78vh"><table><thead><tr><th></th><th>Nom</th><th>Types</th><th>Talents</th>${STATS.map(s => `<th class="num">${s[1]}</th>`).join('')}<th class="num">Total</th><th class="num">Sauvage</th></tr></thead><tbody id="dtb"></tbody></table></div>`;
  };

  views.pokemon = (key) => {
    const p = dexByKey[key];
    if (!p) return '<p>Pokémon introuvable.</p>';
    const sp = species(p.name); const bs = sp ? sp.baseStats : {};
    const statRows = STATS.map(([k, l]) => `<div class="statrow"><span class="muted">${l}</span><b>${bs[k] ?? '?'}</b><div class="stat-bar" style="width:${Math.min(100, (bs[k] || 0) / 2)}%;background:${(bs[k] || 0) >= 100 ? 'var(--acc2)' : (bs[k] || 0) >= 70 ? 'var(--acc)' : 'var(--warn)'}"></div></div>`).join('');
    const evo = (p.evolutions || []).map(e => `<li>${esc(e.raw)} → ${e.targets.map(t => `<a href="#/pokemon/${t}">${esc(dexByKey[t]?.name || t)}</a>`).join(', ')}</li>`).join('');
    const parents = (p.parents || []).map(k => `<a href="#/pokemon/${k}">${esc(dexByKey[k]?.name || k)}</a>`).join(', ');
    const enc = p.encounters.map(e => `<tr><td><a href="#/zone/${encodeURIComponent(e.location)}">${esc(e.location)}</a></td><td>${METHOD_FR[e.method] || esc(e.method)}${e.tag ? ` <span class="pill">${esc(e.tag)}</span>` : ''}${e.set === 'temp' ? ' <span class="pill">temporaire</span>' : ''}</td><td class="num">${e.rate ?? ''}%</td><td class="num">${esc(e.levels)}</td></tr>`).join('');
    const tsets = [];
    TR.forEach((t, i) => t.mons.forEach(m => { if (toID(m.species.split('-')[0]) === toID(p.name.split('-')[0]) || toID(m.species) === toID(p.name)) tsets.push(`<tr><td><a href="#/dresseur/${i}">${esc(t.name)}</a></td><td>${esc(m.species)}</td><td class="num">${m.level}</td><td>${esc(m.item || '')}</td><td><span class="dotted" data-ability="${esc(m.ability || '')}">${esc(m.ability || '')}</span></td><td class="small">${(m.moves || []).map(esc).join(', ')}</td></tr>`); }));
    return `<p><a href="#/pokedex">← Pokédex</a></p>
    <div class="card row" style="gap:16px">${sprite(p.name, 'lg')}<div><h1>${esc(p.name)}</h1><div>${p.types.map(typeBadgeFr).join('')}</div>
      <p class="small muted">Talents : ${[['primary', ''], ['secondary', ''], ['hidden', ' (caché)']].filter(([k]) => p.abilities[k]).map(([k, s]) => `<span class="dotted" data-ability="${esc(p.abilities[k])}">${esc(window.RNBTips ? RNBTips.abilityLabel(p.abilities[k]) : p.abilities[k])}</span>` + s).join(' · ')}</p>
      ${p.statChanges ? `<p class="small"><span class="pill">Run &amp; Bun</span> Changement de stats : ${esc(p.statChanges)}</p>` : ''}</div></div>
    <div class="grid g2">
      <div class="card"><h3>Statistiques de base</h3>${statRows}<p class="small muted">Total : ${Object.values(bs).reduce((a, b) => a + b, 0)}</p></div>
      <div class="card"><h3>Évolutions</h3>${parents ? `<p>Évolue de : ${parents}</p>` : ''}<ul>${evo || '<li class="muted">Pas d\'évolution</li>'}</ul></div>
    </div>
    <div class="grid g2">
      <div class="card"><h3>Où le trouver</h3>${enc ? `<table><tr><th>Lieu</th><th>Méthode</th><th class="num">Taux</th><th class="num">Niveaux</th></tr>${enc}</table>` : '<p class="muted">Pas de rencontre sauvage (voir Extras : cadeaux, échanges, casino).</p>'}</div>
      <div class="card"><h3>Attaques par niveau</h3><table>${p.moves.map(m => `<tr><td class="num" style="width:50px">${m.level}</td><td>${esc(m.move)}</td></tr>`).join('')}</table></div>
    </div>
    ${tsets.length ? `<div class="card"><h3>Utilisé par les dresseurs (${tsets.length})</h3><div style="max-height:400px;overflow:auto"><table><tr><th>Dresseur</th><th>Forme</th><th class="num">Niv.</th><th>Objet</th><th>Talent</th><th>Attaques</th></tr>${tsets.join('')}</table></div></div>` : ''}`;
  };

  /* Zones */
  function aggregate(slots) {
    const m = new Map();
    for (const s of slots || []) {
      const k = s.method + '|' + s.name + '|' + (s.tag || '');
      const o = m.get(k) || { ...s, rate: 0 };
      o.rate += s.rate || 0; m.set(k, o);
    }
    const by = {};
    for (const o of m.values()) (by[o.method] = by[o.method] || []).push(o);
    Object.values(by).forEach(a => a.sort((x, y) => y.rate - x.rate));
    return by;
  }
  function itemsAt(loc) { return W.items.filter(it => (it.places || []).some(p => matchLoc(p, loc))); }
  function trainersAt(loc) {
    const words = loc.replace(/\(.*?\)/g, '').replace(/\./g, '').trim();
    const L = toID(words);
    if (L.length < 4) return [];
    return TR.map((t, i) => [t, i]).filter(([t]) => toID(t.name).includes(L));
  }
  // Lieux qui n'ont que des objets (pas de Pokémon sauvages) : ajoutés comme zones vides
  const matchLoc = (p, l) => { const L = toID(l.replace(/\(.*?\)/g, '')), P = toID(p); return P && (P === L || L.startsWith(P) || P.startsWith(L)); };
  const EXTRA_PLACES = [...new Set(W.items.flatMap(i => i.places || []))].filter(p => p && !W.locations.some(l => matchLoc(p, l.name)));
  const ALL_ZONES = [...W.locations, ...EXTRA_PLACES.map(n => ({ name: n, slots: [], tempSlots: [], itemsOnly: true }))];
  views.zones = () => {
    const Nz = window.RNBNuz;   // suivi Nuzlocke (js/nuzlocke.js)
    setTimeout(() => {
      const progress = () => { if (Nz) $('#zp').textContent = Nz.countText(Nz.counts()); };
      const draw = () => {
        const y = window.scrollY;
        const s = toID($('#zq').value), hide = Nz && $('#zh').checked, d = Nz ? Nz.all() : {};
        $('#zl').innerHTML = ALL_ZONES.filter(l => (!hide || !d[l.name]) && (!s || toID(l.name).includes(s) || l.slots.some(x => toID(x.name).includes(s)))).map(l => {
          const mons = [...new Set(l.slots.map(x => x.name))];
          const nIt = itemsAt(l.name).length;
          return `<div class="mon-card nz-zone${d[l.name] ? ' nz-done' : ''}"><a href="#/zone/${encodeURIComponent(l.name)}" class="nz-zlink"><b>${esc(l.name)}</b><div>${mons.slice(0, 8).map(n => sprite(n, 'sm')).join('')}${mons.length > 8 ? `<span class="muted small">+${mons.length - 8}</span>` : ''}</div><span class="small muted">${l.itemsOnly ? 'Objets uniquement' : mons.length + ' Pokémon'}${nIt ? ` · ${nIt} objet(s)` : ''}</span></a>${Nz && !l.itemsOnly ? Nz.control(l.name) : ''}</div>`;
        }).join('') || '<p class="muted">Aucune zone ne correspond.</p>';
        progress();
        window.scrollTo(0, y);
      };
      if (Nz) {
        $('#zh').checked = !!LS.get('zonesHideDone', false);
        $('#zh').addEventListener('change', () => { LS.set('zonesHideDone', $('#zh').checked); draw(); });
        Nz.bind($('#zl'), (z, e, host) => {
          if (e && $('#zh').checked) return draw();
          host.closest('.nz-zone').classList.toggle('nz-done', !!e);
          Nz.refresh(host); progress();
        });
      }
      $('#zq').addEventListener('input', draw); draw();
    });
    return `<h1>Zones${Nz ? ' <span class="muted small" id="zp"></span>' : ''}</h1><p class="muted">Lieux dans l'ordre de progression, puis les lieux où il n'y a que des objets. Cherche un lieu ou un Pokémon.${Nz ? ' Nuzlocke : coche « Capturé » quand la première rencontre d\'une zone est utilisée (voir la page <a href="#/nuzlocke">Nuzlocke</a>).' : ''}</p>
      <div class="filters"><input id="zq" class="search" placeholder="Route 104, Ralts…">${Nz ? '<label class="row"><input type="checkbox" id="zh"> Masquer les zones faites</label>' : ''}</div><div class="mon-grid" id="zl"></div>${Nz ? Nz.datalist() : ''}`;
  };
  views.zone = (name) => {
    name = decodeURIComponent(name);
    const l = ALL_ZONES.find(x => x.name === name);
    if (!l) return '<p>Lieu introuvable.</p>';
    const hasTemp = l.tempSlots && l.tempSlots.length;
    const table = (slots) => {
      const by = aggregate(slots);
      return Object.entries(by).map(([m, arr]) => `<div class="card"><h3>${METHOD_FR[m] || esc(m)}</h3><table><tr><th></th><th>Pokémon</th><th>Types</th><th class="num">Taux</th><th class="num">Niveaux</th></tr>${arr.map(o => { const p = dexByKey[o.key]; return `<tr><td>${sprite(o.name, 'sm')}</td><td><a href="#/pokemon/${o.key}">${esc(o.name)}</a>${o.tag ? ` <span class="pill">${esc(o.tag)}</span>` : ''}${o.form ? ` <span class="pill">${esc(o.form)}</span>` : ''}</td><td>${p ? p.types.map(typeBadgeFr).join('') : ''}</td><td class="num">${Math.round(o.rate * 10) / 10}%</td><td class="num">${esc(o.levels)}</td></tr>`; }).join('')}</table></div>`).join('') || '<p class="muted">Pas de Pokémon sauvage dans ce lieu.</p>';
    };
    const its = itemsAt(l.name);
    const trs = trainersAt(l.name);
    setTimeout(() => {
      if (window.RNBNuz && $('#nzz')) RNBNuz.bind($('#nzz'), (z, e, host, t) => { if (!t || !/nz-(nick|note)/.test(t.className)) RNBNuz.refresh(host, { full: true }); });
      document.querySelectorAll('[data-set]').forEach(b => b.addEventListener('click', () => {
        document.querySelectorAll('[data-set]').forEach(x => x.classList.toggle('on', x === b));
        $('#enc').innerHTML = table(b.dataset.set === 'temp' ? l.tempSlots : l.slots);
      }));
    });
    return `<p><a href="#/zones">← Zones</a></p><h1>${esc(l.name)}</h1>
      ${window.RNBNuz && !l.itemsOnly ? `<div id="nzz">${RNBNuz.control(l.name, { full: true })}</div>${RNBNuz.datalist()}` : ''}
      ${hasTemp ? `<div class="tabs"><button data-set="normal" class="on">Normal</button><button data-set="temp">Temporaire</button></div><p class="small muted">Cette zone a une table de rencontres différente pendant une partie de l'aventure.</p>` : ''}
      <div id="enc">${table(l.slots)}</div>
      <div class="card"><h3>Objets dans cette zone</h3>${its.length ? `<table><tr><th>Objet</th><th>Catégorie</th><th>Détail</th></tr>${its.map(it => `<tr><td><b>${esc(it.name)}</b>${it.move ? ` <span class="muted">(${esc(it.move)})</span>` : ''}</td><td>${CAT_FR[it.category] || esc(it.category)}</td><td class="small">${esc(it.detail || '')}${it.extra ? ` <span class="muted">${esc(it.extra)}</span>` : ''}</td></tr>`).join('')}</table>` : '<p class="muted">Aucun objet référencé ici.</p>'}</div>
      ${trs.length ? `<div class="card"><h3>Dresseurs</h3>${trs.map(([t, i]) => `<div class="row" style="margin-bottom:6px"><a href="#/dresseur/${i}" style="min-width:260px">${esc(t.name)}</a>${t.mons.map(m => sprite(m.species, 'sm')).join('')}</div>`).join('')}</div>` : ''}`;
  };

  /* Objets */
  views.objets = () => {
    const cats = [...new Set(W.items.map(i => i.category))];
    const places = [...new Set(W.items.flatMap(i => i.places || []))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
    setTimeout(() => {
      const draw = () => {
        const s = toID($('#iq').value), c = $('#ic').value, p = $('#ip').value;
        const rows = W.items.filter(i => (!c || i.category === c) && (!p || (i.places || []).includes(p)) && (!s || toID(i.name + ' ' + (i.move || '') + ' ' + i.detail + ' ' + i.place).includes(s)));
        $('#itb').innerHTML = rows.map(i => `<tr><td><b>${esc(i.name)}</b>${i.move ? `<div class="small muted">${esc(i.move)}</div>` : ''}</td><td><span class="pill">${CAT_FR[i.category] || esc(i.category)}</span></td><td>${(i.places || []).map(pl => { const loc = ALL_ZONES.find(l => matchLoc(pl, l.name)); return loc ? `<a href="#/zone/${encodeURIComponent(loc.name)}">${esc(pl)}</a>` : esc(pl); }).join(', ') || esc(i.place)}</td><td class="small">${esc(i.detail || '')}${i.extra ? `<div class="muted">${esc(i.extra)}</div>` : ''}</td></tr>`).join('');
        $('#in').textContent = rows.length;
      };
      ['#iq', '#ic', '#ip'].forEach(x => $(x).addEventListener('input', draw)); draw();
    });
    return `<h1>Objets <span class="muted small" id="in"></span></h1>
      <div class="filters"><input id="iq" class="search" placeholder="Rechercher (objet, CT, attaque)…">
      <select id="ic"><option value="">Toutes catégories</option>${cats.map(c => `<option value="${esc(c)}">${CAT_FR[c] || esc(c)}</option>`).join('')}</select>
      <select id="ip"><option value="">Tous les lieux</option>${places.map(c => `<option>${esc(c)}</option>`).join('')}</select></div>
      <p class="small muted">${esc(W.extras.evolutionItemNote || '')}</p>
      <div class="card" style="padding:0;overflow:auto;max-height:78vh"><table><thead><tr><th>Objet</th><th>Catégorie</th><th>Lieu</th><th>Où exactement</th></tr></thead><tbody id="itb"></tbody></table></div>`;
  };

  /* Dresseurs : regroupés par lieu (js/data/trainer_routes.js), suivi des combats faits */
  const BOSS_RE = /^(Leader|Elite|Champion|Aqua (Leader|Admin)|Magma (Leader|Admin)|Trainer Rival|Winstrate Vito|Pokemon Trainer|Trainer Wally|Trainer Steven|Space Center Tag)/;
  const TR_ROUTES = (() => {
    const seen = new Set(), out = [];
    for (const g of window.RNB_TRAINER_ROUTES || []) {
      const idx = (g.trainers || []).map(n => trainerIndex[n]).filter(i => i !== undefined && !seen.has(i) && seen.add(i));
      if (idx.length) out.push({ place: g.place, idx });
    }
    const rest = TR.map((t, i) => i).filter(i => !seen.has(i));
    if (rest.length) {
      const o = out.find(g => g.place === 'Autres');
      if (o) o.idx.push(...rest); else out.push({ place: 'Autres', idx: rest });
    }
    return out;
  })();
  const placeOfTrainer = {};
  TR_ROUTES.forEach((g, k) => g.idx.forEach(i => { placeOfTrainer[i] = k; }));
  // zone de W.locations correspondant à un lieu de la feuille (« Route 110 (2e passage) » -> Route 110, « Dewford Gym » -> Dewford Town)
  function zoneOfPlace(place) {
    const p = place.replace(/\(.*?\)/g, '').trim();
    for (const q of [p, p.replace(/\s+(Gym|House|Museum)$/i, '')]) {
      const l = W.locations.find(x => matchLoc(q, x.name));
      if (l) return l;
    }
    return null;
  }
  const TDone = {
    all() { return LS.get('trainersDone', {}); },
    has(i) { return !!this.all()[TR[i].name]; },
    set(i, v) { const d = this.all(); if (v) d[TR[i].name] = true; else delete d[TR[i].name]; LS.set('trainersDone', d); },
  };
  const maxLevel = t => Math.max(...t.mons.map(m => m.level));

  views.dresseurs = () => {
    setTimeout(() => {
      const box = $('#tl');
      if (!box) return;
      const sectionDone = (g, d) => g.idx.filter(i => d[TR[i].name]).length;
      // replié ? état mémorisé, sinon replié seulement si tous les combats du lieu sont faits
      const isCollapsed = (g, d, coll) => coll[g.place] !== undefined ? !!coll[g.place] : sectionDone(g, d) === g.idx.length;
      const row = (i, d) => {
        const t = TR[i], done = !!d[t.name];
        return `<div class="rt-row${done ? ' done' : ''}" data-i="${i}">
          <label class="rt-cb" title="Combat fait"><input type="checkbox" data-done="${i}" ${done ? 'checked' : ''}></label>
          <a class="rt-name" href="#/dresseur/${i}"><b>${esc(t.name.trim())}</b></a>
          <span class="rt-team">${t.mons.map(m => `<span title="${esc(m.species)} niv. ${m.level}">${sprite(m.species, 'sm')}</span>`).join('')}</span>
          <span class="small muted rt-lv">Niv. ${maxLevel(t)}</span>
          <a class="small" href="#/calc?t=${i}">Calculer</a></div>`;
      };
      const head = (g, k, d, open) => {
        const n = sectionDone(g, d), all = n === g.idx.length, z = zoneOfPlace(g.place);
        return `<div class="rt-head" role="button" tabindex="0" data-s="${k}" aria-expanded="${open}">
          <span class="rt-arrow">${open ? '▾' : '▸'}</span><b class="rt-place">${esc(g.place)}</b>
          <span class="rt-ok"${all ? '' : ' hidden'}>✓</span>
          <span class="pill rt-count">${n} / ${g.idx.length}</span>
          ${z ? `<a class="small rt-zone" href="#/zone/${encodeURIComponent(z.name)}">zone</a>` : ''}</div>`;
      };
      const progress = d => { const n = TR.filter(t => d[t.name]).length; $('#tp').textContent = `${n} / ${TR.length} combats faits`; };
      const draw = () => {
        const y = window.scrollY;
        const s = toID($('#tq').value), boss = $('#tb').checked, hide = $('#th').checked;
        const d = TDone.all(), coll = LS.get('routesCollapsed', {});
        let html = '', shown = 0;
        TR_ROUTES.forEach((g, k) => {
          const placeHit = s && toID(g.place).includes(s);
          const vis = g.idx.filter(i => {
            const t = TR[i];
            if (boss && !BOSS_RE.test(t.name.trim())) return false;
            if (hide && d[t.name]) return false;
            return !s || placeHit || toID(t.name).includes(s) || t.mons.some(m => toID(m.species).includes(s));
          });
          if (!vis.length) return;
          shown += vis.length;
          const open = s ? true : !isCollapsed(g, d, coll);
          html += `<section class="rt-sec card${open ? '' : ' collapsed'}${sectionDone(g, d) === g.idx.length ? ' all-done' : ''}" data-s="${k}">${head(g, k, d, open)}<div class="rt-body">${vis.map(i => row(i, d)).join('')}</div></section>`;
        });
        box.innerHTML = html || '<p class="muted">Aucun dresseur ne correspond.</p>';
        $('#tn').textContent = shown;
        progress(d);
        window.scrollTo(0, y);
      };
      const setOpen = (sec, open) => {
        sec.classList.toggle('collapsed', !open);
        const h = sec.querySelector('.rt-head');
        h.setAttribute('aria-expanded', open);
        h.querySelector('.rt-arrow').textContent = open ? '▾' : '▸';
      };
      const toggle = (h) => {
        const sec = h.closest('.rt-sec'), g = TR_ROUTES[+sec.dataset.s];
        const open = sec.classList.contains('collapsed');
        const coll = LS.get('routesCollapsed', {}); coll[g.place] = !open; LS.set('routesCollapsed', coll);
        setOpen(sec, open);
      };
      box.addEventListener('click', e => {
        const h = e.target.closest('.rt-head');
        if (h && !e.target.closest('a')) toggle(h);
      });
      box.addEventListener('keydown', e => {
        const h = e.target.closest('.rt-head');
        if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(h); }
      });
      box.addEventListener('change', e => {
        const cb = e.target.closest('input[data-done]');
        if (!cb) return;
        const i = +cb.dataset.done;
        TDone.set(i, cb.checked);
        if ($('#th').checked) return draw();
        cb.closest('.rt-row').classList.toggle('done', cb.checked);
        const sec = cb.closest('.rt-sec'), g = TR_ROUTES[+sec.dataset.s], d = TDone.all();
        const n = sectionDone(g, d), all = n === g.idx.length;
        sec.querySelector('.rt-count').textContent = `${n} / ${g.idx.length}`;
        sec.querySelector('.rt-ok').hidden = !all;
        sec.classList.toggle('all-done', all);
        if (all && cb.checked) {   // dernier combat du lieu : repli automatique
          const coll = LS.get('routesCollapsed', {}); coll[g.place] = true; LS.set('routesCollapsed', coll);
          setOpen(sec, false);
        }
        progress(d);
      });
      const setAll = v => { const coll = {}; TR_ROUTES.forEach(g => { coll[g.place] = v; }); LS.set('routesCollapsed', coll); draw(); };
      $('#tca').addEventListener('click', () => setAll(true));
      $('#toa').addEventListener('click', () => setAll(false));
      $('#th').checked = !!LS.get('trainersHideDone', false);
      $('#th').addEventListener('change', () => { LS.set('trainersHideDone', $('#th').checked); draw(); });
      ['#tq', '#tb'].forEach(x => $(x).addEventListener('input', draw));
      draw();
    });
    return `<h1>Dresseurs <span class="muted small"><span id="tn"></span> affichés · <span id="tp"></span></span></h1>
      <p class="muted">Classés par lieu, dans l'ordre du jeu (d'après la feuille officielle « Trainer Battles »). L'équipe est affichée dans l'ordre d'envoi. Coche les combats faits : un lieu terminé se replie tout seul.</p>
      <div class="filters"><input id="tq" class="search" placeholder="Dresseur, Pokémon ou lieu…">
        <label class="row"><input type="checkbox" id="tb"> Boss uniquement</label>
        <label class="row"><input type="checkbox" id="th"> Masquer les combats faits</label>
        <button type="button" id="tca">Tout replier</button><button type="button" id="toa">Tout déplier</button></div>
      <div id="tl" class="rt-list"></div>`;
  };
  function setCard(m, extra = '') {
    const sp = species(m.species);
    return `<div class="mon-card" style="align-items:flex-start">${sprite(m.species)}<div style="flex:1"><b>${esc(m.species)}</b> <span class="muted">niv. ${m.level}</span>${extra}
      <div>${sp ? sp.types.map(typeBadgeFr).join('') : ''}</div>
      <div class="small">${m.item ? `@ ${esc(m.item)} · ` : ''}<span class="dotted" data-ability="${esc(m.ability || '')}">${esc(m.ability || '')}</span> · <span class="dotted" data-tip="${esc(window.RNBTips ? RNBTips.natureTable(m.nature) : '')}">${esc(window.RNBTips ? RNBTips.natureLabel(m.nature) : (m.nature || ''))}</span></div>
      <div class="small muted">${(m.moves || []).map(esc).join(' / ')}</div>
      ${m.ivs ? `<div class="small muted">IV : ${STATS.map(([k, l]) => `${l} ${m.ivs[k] ?? 31}`).join(', ')}</div>` : ''}</div></div>`;
  }
  views.dresseur = (i) => {
    const t = TR[+i];
    if (!t) return '<p>Dresseur introuvable.</p>';
    i = +i;
    const isDouble = /Double|&| and /i.test(t.name);
    const g = TR_ROUTES[placeOfTrainer[i]];
    const z = g && zoneOfPlace(g.place);
    const done = TDone.has(i);
    setTimeout(() => {
      const cb = $('#tdone');
      if (cb) cb.addEventListener('change', () => { TDone.set(i, cb.checked); $('#tdh').classList.toggle('rt-done-title', cb.checked); });
    });
    return `<p><a href="#/dresseurs">← Dresseurs</a></p><h1 id="tdh" class="${done ? 'rt-done-title' : ''}">${esc(t.name.trim())}</h1>
      ${g ? `<p>Lieu : ${z ? `<a href="#/zone/${encodeURIComponent(z.name)}"><b>${esc(g.place)}</b></a>` : `<b>${esc(g.place)}</b>`}</p>` : ''}
      <p class="row"><label class="row pill rt-cb-pill"><input type="checkbox" id="tdone" ${done ? 'checked' : ''}> Combat fait</label>
        <a class="pill" href="#/calc?t=${i}">Ouvrir dans le calculateur</a> ${isDouble ? '<span class="pill">Combat double probable</span>' : ''}</p>
      <p class="small muted">IV : 31 partout sauf indication. Ordre d'envoi : de gauche à droite / de haut en bas.</p>
      <div class="mon-grid">${t.mons.map((m, k) => setCard({ ...m, ivs: m.ivs ? Object.fromEntries(Object.entries({ hp: 'hp', atk: 'at', def: 'df', spa: 'sa', spd: 'sd', spe: 'sp' }).map(([a, b]) => [a, m.ivs[b] ?? 31])) : null }, ` <span class="pill">#${k + 1}</span>`)).join('')}</div>`;
  };

  /* Level caps */
  views.caps = () => {
    const done = LS.get('capsDone', {});
    const cur = currentCap();
    setTimeout(() => {
      document.querySelectorAll('[data-cap]').forEach(cb => cb.addEventListener('change', () => {
        const d = LS.get('capsDone', {}); const i = +cb.dataset.cap;
        // cocher un combat coche aussi tous ceux d'avant
        Object.keys(d).forEach(k => delete d[k]);
        const upto = cb.checked ? i : i - 1;
        for (let k = 0; k <= upto; k++) d[k] = true;
        LS.set('capsDone', d); route();
      }));
    });
    return `<h1>Level caps</h1>
      <div class="info">Cap actuel : <b>niveau ${cur.cap}</b>, jusqu'au combat contre <b>${esc(cur.label)}</b>. Coche les combats gagnés : le cap passe à la ligne suivante.</div>
      <p class="small muted">Au cap, ton Pokémon ne gagne plus d'expérience (combats, pension, Endless Candy). Les Super Bonbons peuvent le faire dépasser. Liste issue du texte officiel « Mechanic Changes » 1.07 ; la dernière colonne donne le niveau le plus haut de l'équipe adverse (feuille Trainer Battles).</p>
      <div class="card" style="padding:0"><table><thead><tr><th>Gagné</th><th>#</th><th>Combat</th><th class="num">Level cap</th><th>Équipe adverse</th><th class="num">Niv. max adverse</th></tr></thead><tbody>
      ${W.caps.map((c, i) => {
        const ts = (CAP_TRAINERS[i] || []).map(n => [TR[trainerIndex[n]], trainerIndex[n]]).filter(x => x[0]);
        const mx = ts.length ? Math.max(...ts.flatMap(([t]) => t.mons.map(m => m.level))) : '';
        return `<tr class="${done[i] ? 'cap-done' : ''}" ${i === cur.i ? 'style="outline:2px solid var(--acc)"' : ''}><td><input type="checkbox" data-cap="${i}" ${done[i] ? 'checked' : ''}></td><td>${i + 1}</td><td><b>${esc(CAP_FR[i])}</b><div class="small muted">${esc(c[0])}</div></td><td class="num"><b style="font-size:16px">${c[1]}</b></td>
          <td>${ts.map(([t, k]) => `<div class="row"><a href="#/calc?t=${k}" title="Calculer">${t.mons.map(m => sprite(m.species, 'sm')).join('')}</a><a class="small" href="#/dresseur/${k}">${esc(t.name)}</a></div>`).join('')}</td><td class="num ${mx > c[1] ? '' : 'muted'}">${mx}</td></tr>`;
      }).join('')}</tbody></table></div>`;
  };

  /* Mon équipe (import .sav) */
  function boxMonCard(m, idx) {
    const evTot = Object.values(m.evs || {}).reduce((a, b) => a + b, 0);
    return `<div class="mon-card" style="align-items:flex-start">${sprite(m.species)}<div style="flex:1;min-width:0">
      <div class="row" style="justify-content:space-between"><span><b>${esc(m.nickname && m.nickname.toLowerCase() !== m.species.toLowerCase() ? m.nickname : m.species)}</b>${m.nickname && m.nickname.toLowerCase() !== m.species.toLowerCase() ? ` <span class="muted small">(${esc(m.species)})</span>` : ''} <span class="muted">niv. ${m.level}</span></span><a class="small" href="#/calc?m=${idx}">Calculer</a></div>
      <div class="small"><span class="dotted" data-tip="${esc(window.RNBTips ? RNBTips.natureTable(m.nature) : '')}">${esc(window.RNBTips ? RNBTips.natureLabel(m.nature) : m.nature)}</span> · <span class="dotted" data-ability="${esc(m.ability)}">${esc(m.ability)}</span>${m.item ? ` · @ ${esc(m.item)}` : ''}</div>
      <div class="small muted">${m.moves.map(esc).join(' / ')}</div>
      <table class="small" style="margin-top:4px"><tr><td></td>${STATS.map(s => `<td class="num muted">${s[1]}</td>`).join('')}</tr>
      <tr><td class="muted">IV</td>${STATS.map(([k]) => `<td class="num" style="color:${m.ivs[k] >= 30 ? 'var(--good)' : m.ivs[k] <= 10 ? 'var(--bad)' : 'inherit'}">${m.ivs[k]}</td>`).join('')}</tr>
      <tr><td class="muted">EV</td>${STATS.map(([k]) => `<td class="num">${m.evs[k]}</td>`).join('')}</tr></table>
      ${m.curHP != null && m.maxHP ? `<div class="small muted">PV ${m.curHP}/${m.maxHP}${m.status ? ' · statut ' + m.status : ''}</div>` : ''}
      ${evTot ? '' : ''}</div></div>`;
  }
  views.equipe = () => {
    const b = Box.get();
    const all = Box.all();
    setTimeout(() => {
      const inp = $('#savf'), drop = $('#drop');
      const go = async f => { try { await importSaveFile(f); route(); } catch (e) { alert('Erreur de lecture : ' + e.message); } };
      drop.addEventListener('click', () => inp.click());
      inp.addEventListener('change', () => inp.files[0] && go(inp.files[0]));
      drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
      drop.addEventListener('dragleave', () => drop.classList.remove('over'));
      drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); e.dataTransfer.files[0] && go(e.dataTransfer.files[0]); });
      const clr = $('#clr'); if (clr) clr.addEventListener('click', () => { if (confirm('Effacer la sauvegarde importée de ce navigateur ?')) { Box.set({ party: [], boxes: [], date: null }); route(); } });
    });
    let k = 0;
    return `<h1>Mon équipe</h1>${b.date && !b.v ? '<div class="note"><b>Réimporte ta sauvegarde :</b> les IV de cet import étaient mal lus (corrigé depuis). Le calculateur et le simulateur se mettront à jour automatiquement.</div>' : ''}
      <div class="drop" id="drop"><b>Glisse ton fichier .sav ici</b> ou clique pour le choisir<div class="small muted">Lecture 100 % locale dans ton navigateur, rien n'est envoyé. Formats : .sav (mGBA, VBA, myBoy…), .srm (RetroArch). Pense à sauvegarder en jeu avant d'exporter.</div></div>
      <input type="file" id="savf" accept=".sav,.srm,.sa1,.bin" hidden>
      ${b.date ? `<p class="small muted">Import du ${new Date(b.date).toLocaleString('fr-FR')}${b.file ? ' — ' + esc(b.file) : ''}. <button id="clr">Effacer</button></p>
      <div class="note">Run &amp; Bun supprime les EV : il est normal qu'ils soient tous à 0.</div>
      <h2>Équipe (${b.party.length})</h2><div class="mon-grid">${b.party.map(m => boxMonCard(m, k++)).join('')}</div>
      ${b.boxes.map((bx, i) => bx.length ? `<h2>Boîte ${i + 1} (${bx.length})</h2><div class="mon-grid">${bx.map(m => boxMonCard(m, k++)).join('')}</div>` : '').join('')}` : ''}`;
  };

  views.ia = () => {
    setTimeout(() => document.querySelectorAll('[data-scroll]').forEach(a => a.addEventListener('click', () => { const el = document.getElementById(a.dataset.scroll); if (el) el.scrollIntoView({ behavior: 'smooth' }); })));
    return `<div class="ai-doc"><h1>L'IA de Run &amp; Bun</h1>${window.RNB_AIDOC_HTML || '<p class="muted">Document en cours de chargement.</p>'}</div>`;
  };

  views.extras = () => {
    const X = W.extras;
    const mon = n => `<span class="row" style="display:inline-flex;gap:2px">${sprite(n, 'sm')}<a href="#/pokemon/${toID(n)}">${esc(n)}</a></span>`;
    return `<h1>Extras</h1>
      <div class="card"><h3>Casino (Game Corner)</h3><p class="small muted">${esc(X.gameCorner.note)}</p><table>${X.gameCorner.rewards.map(r => `<tr><td><b>${esc(r.badge)}</b></td><td>${r.pokemon.map(p => mon(p.name)).join(' ')}</td></tr>`).join('')}</table></div>
      <div class="grid g2">
      <div class="card"><h3>Échanges</h3><table><tr><th>Lieu</th><th>Demandé</th><th>Offert</th></tr>${X.trades.map(t => `<tr><td>${esc(t.location)}</td><td>${esc(t.wanted)}</td><td>${esc(t.offered)}</td></tr>`).join('')}</table></div>
      <div class="card"><h3>Cadeaux</h3><table>${X.gifts.map(g => `<tr><td>${esc(g.location)}</td><td>${esc(g.pokemon)}</td></tr>`).join('')}</table>
        <h3 style="margin-top:12px">Fossiles</h3>${X.fossils.map(f => `<p><b>${esc(f.location)}</b> — ${esc(f.detail)}</p>`).join('')}</div></div>
      <div class="card"><h3>Pokémon errants</h3>${X.roaming.map(r => `<p class="small muted">Routes ${esc(r.routes)}</p><div>${r.pokemon.map(p => mon(p.name)).join(' ')}</div>`).join('')}</div>
      <div class="card"><h3>Pokémon absents du jeu</h3>${X.unavailable.map(u => `<p><b>${esc(u.generation)}</b> : <span class="small muted">${u.pokemon.map(esc).join(', ')}</span></p>`).join('')}</div>`;
  };

  views.natures = () => `<h1>Natures</h1><p class="muted">Clique sur une case pour la copier. Ligne = stat augmentée de 10 %, colonne = stat baissée de 10 %.</p><div class="card" style="max-width:760px">${window.RNBTips ? RNBTips.natureTable('') : ''}</div>`;

  views.simu = (q) => window.RNBSimu ? window.RNBSimu.render(q) : '';
  views.calc = (q) => window.RNBCalcView.render(q);
  views.nuzlocke = () => window.RNBNuz ? window.RNBNuz.render() : '<p class="note">Module Nuzlocke non chargé.</p>';

  /* ---------- routeur ---------- */
  const NAV = [
    ['Général', [['home', 'Accueil'], ['calc', 'Calculateur'], ['simu', 'Préjouer un combat'], ['equipe', 'Mon équipe'], ['caps', 'Level caps'], ['nuzlocke', 'Nuzlocke']]],
    ['Exploration', [['zones', 'Zones', W.locations.length], ['objets', 'Objets', W.items.length], ['dresseurs', 'Dresseurs', TR.length], ['extras', 'Extras']]],
    ['Référence', [['pokedex', 'Pokédex', W.pokemon.length], ['natures', 'Natures', 25], ['ia', 'IA de Run & Bun']]],
  ];
  function nav(cur) {
    return `<div class="brand">Run &amp; Bun<small>Documentation FR · v1.07</small></div>` + NAV.map(([g, items]) => `<div class="grp">${g}</div>` + items.map(([k, l, n]) => `<a href="#/${k === 'home' ? '' : k}" class="${cur === k ? 'on' : ''}">${l}${n ? `<span class="n">${n}</span>` : ''}</a>`).join('')).join('') +
      `<div class="grp">Niveau max actuel</div><a href="#/caps"><b>${currentCap().cap}</b><span class="n">${esc(currentCap().label)}</span></a>`;
  }
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const [name, arg] = path.split('/');
    const v = views[name || 'home'] ? (name || 'home') : 'home';
    const q = Object.fromEntries(new URLSearchParams(qs || ''));
    $('#side').innerHTML = nav(v === 'pokemon' ? 'pokedex' : v === 'zone' ? 'zones' : v === 'dresseur' ? 'dresseurs' : v);
    $('#side').classList.remove('open');
    let html;
    try { html = views[v](arg !== undefined ? arg : q, q); } catch (e) { console.error(e); html = `<p class="note">Erreur : ${esc(e.message)}</p>`; }
    $('#view').innerHTML = html;
    if (!arg || v !== 'calc') window.scrollTo(0, 0);
    document.title = 'Run & Bun — ' + (($('#view h1') || {}).textContent || 'Documentation');
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('DOMContentLoaded', () => {
    $('#menu').addEventListener('click', () => $('#side').classList.toggle('open'));
    route();
  });

  window.RNB = { esc, toID, sprite, typeBadge, typeBadgeFr, species, Box, LS, STATS, gen, TR, W, currentCap, toast, setCard, importSaveFile, route };
})();
