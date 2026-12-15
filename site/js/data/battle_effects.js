/* Effets de terrain permanents de certains combats de Run & Bun.
 * Source : « Mechanic Changes » 1.07 de Dekzeh (relayé par nuzlockeatlas.com/run-and-bun) :
 *   « Permanent rain on Routes 119, 120, 123, 129, 130, and 131. Routes 119 and 129 also set
 *     Electric Terrain (the doc calls that weather Thunderstorm). Routes 129 and 131 can set
 *     permanent sun. Sootopolis Gym's underground sets permanent hail. »
 *   « Permanent Tailwind against you at the peak of Mt. Pyre. »
 *   « Permanent Magma Storm on your party in Groudon's room in the Magma Hideout. »
 *   « Permanent Aurora Veil for the opponent in the Seafloor Cavern. »
 * + Tempête de sable dans le désert de la Route 111 (comportement du jeu de base).
 *
 * Chaque règle : match = expression régulière (texte) testée sur « <lieu> | <nom du dresseur> »
 * (lieu = champ `place` de RNB_TRAINER_ROUTES, ex. « Route 119 (2e passage) | Ninja Boy Gren »).
 * field = valeurs appliquées à l'état du terrain du calculateur (clés de S.field :
 *   weather, terrain, trickRoom, gravity, magicRoom, et par côté p… (toi) / a… (adversaire) :
 *   Reflect, Light, Veil, Tailwind, SR, Spikes, Help, Seed).
 * eot = fraction de PV perdue par ton Pokémon à chaque fin de tour (8 = 1/8), affichée dans le bandeau.
 * note = remarque affichée sans rien appliquer (effet non géré par le moteur, ou incertain).
 * Plusieurs règles peuvent s'appliquer au même dresseur (elles se cumulent, la dernière l'emporte). */
window.RNB_BATTLE_EFFECTS = [
  { match: '^Route 1(19|20|23|30)\\b', label: 'Pluie permanente', field: { weather: 'Rain' } },
  { match: '^Route 1(29|31)\\b', label: 'Pluie permanente', field: { weather: 'Rain' },
    note: 'Le document indique aussi que ce lieu « peut » mettre un soleil permanent (météo changeante) : vérifie la météo réelle en jeu et change-la si besoin.' },
  { match: '^Route 1(19|29)\\b', label: 'Champ Électrifié (« Thunderstorm »)', field: { terrain: 'Electric' } },
  { match: '^Sootopolis Gym\\b', label: 'Grêle permanente (sous-sol de l\'arène)', field: { weather: 'Hail' } },
  { match: '^Mt\\. Pyre \\|.*(Team Aqua Grunt Mt Pyre|Aqua Leader Archie Mt Pyre)', label: 'Vent Arrière permanent pour l\'adversaire (sommet du Mt. Pyre)', field: { aTailwind: true } },
  { match: '^Seafloor Cavern\\b', label: 'Voile Aurore permanent pour l\'adversaire', field: { aVeil: true },
    note: 'Le Voile Aurore peut être brisé (Casse-Brique…) ou retiré avec Anti-Brume.' },
  { match: '^Magma Hideout \\|.*Maxie', label: 'Vortex Magma permanent sur ton équipe (salle de Groudon)', field: {}, eot: 8,
    note: 'Vortex Magma (Magma Storm) n\'est pas géré par le moteur : ton Pokémon actif perd 1/8 de ses PV max à chaque fin de tour.' },
  // Désert de la Route 111 : dresseurs du 2e passage situés dans le désert (ordre de la feuille officielle,
  // d'après la géographie d'Émeraude : à vérifier en jeu).
  { match: '^Route 111 \\(2e passage\\) \\|.*(Irene|Travis|Bryan|Branden|Collector John|Beau|Jinra|Rigger|Drew)', label: 'Tempête de sable (désert de la Route 111)', field: { weather: 'Sand' } },
];
