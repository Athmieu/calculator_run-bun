# Run & Bun — Documentation FR

Site statique, sans serveur ni installation : ouvre `index.html` dans ton navigateur
(double-clic), ou héberge le dossier tel quel (GitHub Pages, Netlify…).
Les sprites viennent de Pokémon Showdown : il faut une connexion Internet pour les voir.

## Contenu
- **Calculateur** : dégâts (moteur Run & Bun), probabilité de chaque attaque de l'IA,
  et **Pokémon que l'IA enverra après un K.O.** selon ton Pokémon actif
  (barème officiel « Post-KO Switch-in AI »), plus le cas du switch en plein combat.
- **Mon équipe** : import du `.sav` (équipe + 14 boîtes), avec IV, EV, nature, talent,
  objet, attaques, PV actuels. Tout reste dans le navigateur (localStorage).
- **Zones** (Pokémon sauvages + objets + dresseurs du lieu), **Objets**, **Dresseurs**,
  **Level caps** (avec suivi des combats gagnés), **Pokédex**, **IA** (doc 1.07 traduite), **Extras**.

## Fichiers
- `js/engine.js` : moteur de calcul compilé depuis SynchEleven/rnb-calc-ultimate (`calc/src`, MIT)
  avec esbuild (`--banner:js="var exports = {};"`).
- `js/data/trainers.js` : équipes des dresseurs (sets du calc Run & Bun, ordre d'envoi = champ `index`).
- `js/data/trainer_routes.js` : dresseurs regroupés par lieu, dans l'ordre du jeu (généré depuis la feuille officielle
  « Trainer Battles »). Combats faits et lieux repliés : localStorage `rnb.trainersDone` / `rnb.routesCollapsed`.
- `js/data/world.js` : Pokédex, zones, objets, extras (données de candizd/run-bun, tirées des
  feuilles officielles) + level caps (Mechanic Changes 1.07).
- `js/data/savetables.js` : tables d'index de la ROM pour lire la sauvegarde.
- `js/save.js` : lecteur de `.sav` · `js/aiswitch.js` : prédiction du switch de l'IA ·
  `js/calcview.js` : calculateur · `js/app.js` : pages · `js/aidoc.js` : document IA en français.
