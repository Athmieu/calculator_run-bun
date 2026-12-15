/* Traduction française du « Pokemon Run and Bun (1.07) AI document » de Croven,
 * suivie du barème officiel « Post-KO Switch-in AI ».
 * Les noms de capacités, talents et objets sont laissés en anglais (comme dans le jeu).
 */
window.RNB_AIDOC_HTML = `
<ul class="toc">
  <li><a data-scroll="ia-intro" href="javascript:void 0">Introduction</a></li>
  <li><a data-scroll="ia-resume" href="javascript:void 0">Résumé du fonctionnement de l'IA</a></li>
  <li><a data-scroll="ia-scores-courants" href="javascript:void 0">Scores courants à connaître</a></li>
  <li><a data-scroll="ia-switch" href="javascript:void 0">Switch AI (changement en plein combat)</a></li>
  <li><a data-scroll="ia-degats" href="javascript:void 0">Toutes les capacités offensives</a></li>
  <li><a data-scroll="ia-offensives-speciales" href="javascript:void 0">Capacités offensives particulières</a></li>
  <li><a data-scroll="ia-terrain" href="javascript:void 0">Pièges d'entrée, protections et soutien</a></li>
  <li><a data-scroll="ia-doubles" href="javascript:void 0">Cas particuliers des combats en double</a></li>
  <li><a data-scroll="ia-statut" href="javascript:void 0">Altérations de statut</a></li>
  <li><a data-scroll="ia-setup" href="javascript:void 0">Capacités de boost (setup)</a></li>
  <li><a data-scroll="ia-divers" href="javascript:void 0">Capacités diverses</a></li>
  <li><a data-scroll="ia-soin" href="javascript:void 0">Capacités de soin</a></li>
  <li><a data-scroll="ia-extra" href="javascript:void 0">EXTRA DETAILS : « l'IA doit-elle se soigner ? »</a></li>
  <li><a data-scroll="post-ko" href="javascript:void 0">Choix du Pokémon envoyé après un K.O.</a></li>
</ul>

<h2 id="ia-intro">Introduction</h2>
<p><strong>Pokemon Run and Bun (1.07) AI document</strong>, créé par <strong>Croven</strong>.</p>
<p>Merci à Emi, Terra, Tennis, Xavion, 3 Plates, qsns et bien sûr Dekzeh pour leur aide.</p>
<p>Ce document a pour but de vous aider à comprendre ce que l'IA va faire à un tour donné. Il n'est pas totalement exhaustif : toutes les capacités possibles et leurs scores ne sont pas listés. L'auteur a fait de son mieux pour relever les scores de toutes les capacités pertinentes, mais il est possible qu'il en ait oublié. Si quelque chose d'important manque ou si vous trouvez une erreur, contactez-le en message privé sur Discord (croven) et il fera de son mieux pour corriger. Il espère que ce document vous aidera dans votre partie de Run and Bun !</p>

<h2 id="ia-resume">Résumé du fonctionnement de l'IA</h2>
<p>Bref résumé de l'IA de Run and Bun (et, honnêtement, de l'IA Pokémon en général) :</p>
<ul>
  <li>L'IA calcule un <strong>score pour chaque capacité</strong> et choisit, à chaque tour, la capacité ayant le <strong>score le plus élevé</strong>.</li>
  <li>Si plusieurs capacités ont le même score, elle choisit <strong>aléatoirement</strong> l'une d'entre elles.</li>
  <li>En <strong>combat double</strong>, l'IA calcule un score pour chacune de ses capacités <strong>sur chaque cible possible</strong>, et choisit la combinaison capacité + cible ayant le score le plus élevé.</li>
</ul>
<div class="note">Dans Run and Bun, l'IA connaît <strong>les statistiques, les capacités et les talents de toute votre équipe</strong> dès le début du combat.</div>
<p>Le reste de ce document liste les scores possibles des capacités pertinentes du jeu, et les situations dans lesquelles ces scores sont possibles. En règle générale, le <strong>score par défaut des capacités non offensives est +6</strong> (à égalité avec la capacité offensive qui inflige le plus de dégâts).</p>
<div class="info">Petite note sur l'organisation du document : certaines capacités offensives ont une IA spéciale (par ex. Relic Song). Ces capacités suivent quand même le barème de la section « Toutes les capacités offensives » ci-dessous, mais reçoivent un bonus supplémentaire, qui s'additionne, selon leur IA spéciale. Par exemple, Relic Song (+10 normalement) atteint +13 lorsque Meloetta voit un « slow kill » (K.O. en étant plus lent) avec. Gardez cela en tête en utilisant ce document.</div>
<p>Enfin, l'IA dispose d'une fonction basique pour vérifier si une capacité est inutile. Par exemple, si Stealth Rock (Piège de Roc) est déjà en place, l'IA n'essaiera pas de relancer Stealth Rock. Si vous êtes paralysé, elle n'essaiera pas de vous paralyser à nouveau. Et ainsi de suite. Tous les cas de « mauvaise capacité » ne sont pas listés ici, car ils sont presque tous intuitifs et cela alourdirait inutilement le document. Lorsqu'un cas n'est pas intuitif, il est mentionné.</p>

<h2 id="ia-scores-courants">Scores courants à connaître</h2>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Capacité qui inflige le plus de dégâts</td><td>+6 (80 %), +8 (20 %)</td></tr>
  <tr><td>Slow kill (l'IA met K.O. mais est plus lente que la cible)</td><td>+9 (80 %), +11 (20 %)</td></tr>
  <tr><td>Fast kill (l'IA met K.O. et est plus rapide* que la cible)</td><td>+12 (80 %), +14 (20 %)</td></tr>
</table>
<div class="note">* En cas d'égalité de Vitesse (speed tie), l'IA considère qu'elle est plus rapide que le joueur.</div>

<h2 id="ia-switch">Switch AI (changement en plein combat)</h2>
<p>Dans ce jeu, l'IA n'aime pas changer de Pokémon volontairement (hard switch) en plein combat, mais c'est possible. Il y a quelques conditions, <strong>en combat simple uniquement</strong>. En combat double, l'IA ne change jamais de Pokémon, sauf dans des situations de niche comme Perish Song.</p>
<ol>
  <li><strong>Premièrement</strong>, l'IA ne doit pouvoir utiliser que des capacités inefficaces (score &lt;= -5). Cela arrive généralement à cause d'Encore, d'un épuisement des PP (PP stall) ou d'un objet Choice.</li>
  <li><strong>Deuxièmement</strong>, il doit y avoir dans l'équipe de l'IA un Pokémon qui est soit plus rapide que le Pokémon du joueur et pas mis K.O. en un coup (OHKO), soit plus lent que le Pokémon du joueur et pas mis K.O. en deux coups (2HKO).</li>
  <li><strong>Troisièmement</strong>, le Pokémon actif de l'IA ne doit pas déjà être sous 50 % de ses PV.</li>
</ol>
<div class="note">Bug : à cause d'une erreur dans le code, la 2<sup>e</sup> condition n'est pas correctement programmée. En réalité, si l'IA voit en réserve un Pokémon plus rapide, elle pensera que tous les Pokémon suivants sont aussi plus rapides.</div>
<p>Si toutes ces conditions sont remplies, l'IA a <strong>50 % de chances de switcher</strong>. Le Pokémon choisi est déterminé par l'IA de remplacement après K.O. (voir <a data-scroll="post-ko" href="javascript:void 0">la dernière section</a>), à l'exception près qu'elle ne switchera pas vers un Pokémon qui échoue à la 2<sup>e</sup> vérification ci-dessus.</p>
<div class="info">Cela ne s'applique pas à Perish Song, qui suit sa propre routine, inconnue.</div>

<h2 id="ia-degats">Toutes les capacités offensives</h2>
<h3>Toutes les capacités offensives (All damaging moves)</h3>
<p>L'IA tire un jet de dégâts aléatoire pour chacune de ses capacités offensives*, et la capacité qui inflige le plus de dégâts reçoit le score suivant :</p>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Capacité qui inflige le plus de dégâts</td><td>+6 (~80 %), +8 (~20 %)</td></tr>
  <tr><td>La capacité met K.O. et l'IA est plus rapide, ou la capacité a une priorité et l'IA est plus lente</td><td>+6 supplémentaire</td></tr>
  <tr><td>La capacité met K.O. et l'IA est plus lente</td><td>+3 supplémentaire</td></tr>
  <tr><td>La capacité met K.O. et l'IA a Moxie, Beast Boost, Chilling Neigh ou Grim Neigh</td><td>+1 supplémentaire</td></tr>
  <tr><td>La capacité a un taux de critique élevé et est super efficace sur la cible</td><td>+1 supplémentaire (50 %), aucun bonus les autres 50 %</td></tr>
</table>
<p>Si plusieurs capacités mettent K.O., elles sont toutes considérées comme « la capacité qui inflige le plus de dégâts » et reçoivent toutes ce score.</p>
<div class="note">
<p>* Quelques capacités offensives spécifiques n'ont pas leurs dégâts tirés normalement et ne sont donc <strong>jamais</strong> considérées comme « la capacité qui inflige le plus de dégâts ». Ce sont : Explosion, Final Gambit, Relic Song, Rollout, Meteor Beam, les capacités offensives piégeantes (par ex. Whirlpool) et Future Sight.</p>
<p>Toutes ces capacités, à l'exception d'Explosion, Final Gambit et Rollout, vérifient quand même si elles mettent la cible K.O. Si c'est le cas, les bonus de K.O. ci-dessus s'appliquent toujours. Elles ne recevront simplement jamais le +6 ou +8 de « capacité qui inflige le plus de dégâts ». Elles ont toutes une IA séparée, décrite plus loin dans ce document, qui s'additionne à tout bonus de K.O.</p>
</div>

<h3>Capacités offensives prioritaires</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA est mise K.O. par le Pokémon du joueur et est plus lente : toutes les capacités offensives prioritaires</td><td>+11 supplémentaire</td></tr>
</table>

<h3>Capacités offensives piégeantes (Whirlpool, Fire Spin, Sand Tomb, Magma Storm, Infestation, etc.)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Toujours</td><td>+6 (~80 %), +8 (~20 %)</td></tr>
</table>

<h3>Capacités offensives qui baissent la Vitesse (Icy Wind, Electroweb, Rock Tomb, Mud Shot, Low Sweep)</h3>
<p>Si c'est la capacité qui inflige le plus de dégâts, aucun des bonus ci-dessous n'est appliqué, et la capacité reçoit le +6 (80 %) / +8 (20 %) habituel de la capacité qui inflige le plus de dégâts.</p>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>La cible n'a pas Contrary, Clear Body ou White Smoke et l'IA est plus lente</td><td>+6</td></tr>
  <tr><td>Sinon</td><td>+5</td></tr>
  <tr><td>Combat double et la capacité est Icy Wind ou Electroweb</td><td>+1 supplémentaire</td></tr>
</table>

<h3>Capacités offensives qui baissent l'Attaque / l'Attaque Spéciale à coup sûr (Trop Kick, Skitter Smack, etc.)</h3>
<p>Si c'est la capacité qui inflige le plus de dégâts, aucun des bonus ci-dessous n'est appliqué, et la capacité reçoit le +6 (80 %) / +8 (20 %) habituel de la capacité qui inflige le plus de dégâts.</p>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>La cible n'a pas Contrary, Clear Body ou White Smoke, et possède une capacité de la catégorie correspondante (par ex. une capacité spéciale si l'IA envisage Skitter Smack)</td><td>+6</td></tr>
  <tr><td>Sinon</td><td>+5</td></tr>
  <tr><td>Combat double et la capacité touche plusieurs cibles (spread)</td><td>+1 supplémentaire</td></tr>
</table>

<h3>Capacités offensives qui baissent la Défense Spéciale de 2 niveaux à coup sûr (Acid Spray)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Toujours, que ce soit ou non la capacité qui inflige le plus de dégâts</td><td>+6 supplémentaire, en plus du score standard (plus de dégâts / K.O., etc.)</td></tr>
</table>

<h2 id="ia-offensives-speciales">Capacités offensives particulières</h2>

<h3>Future Sight (Prescience)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA est plus rapide que la cible et est mise K.O. par la cible</td><td>+8</td></tr>
  <tr><td>Sinon</td><td>+6</td></tr>
</table>
<div class="info">Ce score s'additionne aux bonus de K.O. de la section « Toutes les capacités offensives ».</div>

<h3>Relic Song</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Meloetta en forme de base (Aria)</td><td>+10</td></tr>
  <tr><td>Meloetta en forme Pirouette</td><td>N'utilise jamais Relic Song (score -20)</td></tr>
</table>
<div class="info">Ce score s'additionne aux bonus de K.O. de la section « Toutes les capacités offensives ».</div>

<h3>Sucker Punch (Coup Bas)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA a utilisé Sucker Punch au tour précédent</td><td>-20 (50 %), aucun changement les autres 50 %</td></tr>
</table>
<div class="note">Que Sucker Punch ait échoué ou non au tour précédent n'a aucun effet sur son score.</div>

<h3>Pursuit (Poursuite)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Pursuit peut mettre K.O. le Pokémon du joueur</td><td>+10</td></tr>
  <tr><td>Pursuit ne peut pas mettre K.O. et le Pokémon du joueur est sous 20 % de PV</td><td>+10</td></tr>
  <tr><td>Pursuit ne peut pas mettre K.O. et le Pokémon du joueur est sous 40 % de PV</td><td>+8 (50 %), aucun bonus les autres 50 %</td></tr>
  <tr><td>Indépendamment des conditions ci-dessus, si l'IA est plus rapide</td><td>+3 supplémentaire</td></tr>
</table>
<div class="note">Les bonus de K.O. et de vitesse supérieure de Pursuit s'additionnent au bonus de K.O. de la section « Toutes les capacités offensives ».</div>

<h3>Fell Stinger</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA n'est pas au niveau d'Attaque maximal, Fell Stinger met K.O. et l'IA est plus rapide</td><td>Score total de +21 (80 %), +23 (20 %)</td></tr>
  <tr><td>L'IA n'est pas au niveau d'Attaque maximal, Fell Stinger met K.O. et l'IA est plus lente</td><td>Score total de +15 (80 %), +17 (20 %)</td></tr>
  <tr><td>Sinon</td><td>Traitée comme une capacité offensive normale</td></tr>
</table>

<h3>Rollout</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Toujours</td><td>+7</td></tr>
</table>

<h3>Final Gambit</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA est plus rapide et a un nombre de PV actuels strictement supérieur à celui du Pokémon du joueur</td><td>+8</td></tr>
  <tr><td>Si ce n'est pas le cas, mais que l'IA est plus rapide et est mise K.O. par le Pokémon du joueur</td><td>+7</td></tr>
  <tr><td>Sinon</td><td>+6</td></tr>
</table>

<h3>Explosion, Self Destruct, Misty Explosion</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA a moins de 10 % de PV</td><td>+10</td></tr>
  <tr><td>Sinon, l'IA a moins de 33 % de PV</td><td>+8 (~70 %), +0 (~30 %)</td></tr>
  <tr><td>Sinon, l'IA a moins de 66 % de PV</td><td>+7 (50 %), +0 (50 %)</td></tr>
  <tr><td>Sinon</td><td>+7 (~5 %), +0 (~95 %)</td></tr>
  <tr><td>L'IA et le joueur sont tous deux sur leur dernier Pokémon</td><td>-1 supplémentaire</td></tr>
</table>
<div class="note">L'IA n'utilisera pas de capacité d'explosion si la cible est immunisée, ou si le Pokémon de l'IA est son dernier Pokémon alors que le joueur a plus d'un Pokémon en vie.</div>

<h3>Meteor Beam</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA tient un Power Herb</td><td>+9</td></tr>
  <tr><td>Sinon</td><td>Jamais utilisée (-20)</td></tr>
</table>

<h3>Note pour les Pokémon avec Contrary</h3>
<p>Les capacités offensives qui baissent les stats du lanceur (Overheat, Leaf Storm et Superpower) sont traitées comme des capacités de boost lorsqu'elles sont utilisées par un Pokémon ayant Contrary. Cela ne s'applique que si la capacité n'est <strong>pas</strong> la capacité qui inflige le plus de dégâts et qu'elle ne met <strong>pas</strong> K.O. Dans ce cas, ces capacités reçoivent le même score que leur équivalent de boost (par exemple, Overheat et Leaf Storm sont équivalentes à Nasty Plot).</p>
<p>Si la capacité offensive est déjà la capacité qui inflige le plus de dégâts, son score n'est pas affecté par Contrary et elle est simplement traitée comme une capacité offensive normale.</p>
<div class="note">Ces « boosts » sont un peu particuliers et n'ont pas les vérifications des capacités de boost normales. Overheat, Leaf Storm et Superpower avec Contrary peuvent être utilisées contre des Pokémon ayant Unaware, et même si le Pokémon de l'IA est menacé d'un OHKO ou d'un 2HKO plus rapide, alors que Nasty Plot et Bulk Up reçoivent de lourdes pénalités dans ces cas-là.</div>

<h2 id="ia-terrain">Pièges d'entrée, protections et soutien</h2>

<h3>Stealth Rock (Piège de Roc)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Premier tour sur le terrain</td><td>+8 (25 %), +9 (75 %)</td></tr>
  <tr><td>Sinon</td><td>+6 (25 %), +7 (75 %)</td></tr>
</table>

<h3>Spikes (Picots), Toxic Spikes (Pics Toxik)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Premier tour sur le terrain</td><td>+8 (25 %), +9 (75 %)</td></tr>
  <tr><td>Sinon</td><td>+6 (25 %), +7 (75 %)</td></tr>
  <tr><td>Au moins une couche du type de picots correspondant est déjà en place</td><td>-1 (toujours)</td></tr>
</table>

<h3>Sticky Web (Toile Gluante)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Premier tour sur le terrain</td><td>+9 (25 %), +12 (75 %)</td></tr>
  <tr><td>Sinon</td><td>+6 (25 %), +9 (75 %)</td></tr>
</table>

<h3>Protect (Abri), King's Shield</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Base</td><td>+6</td></tr>
  <tr><td>L'IA subit l'un des effets suivants : Poison, Brûlure, Malédiction (Curse), Attirance (Infatuation), Perish Song, Leech Seed, Yawn</td><td>-2 supplémentaire</td></tr>
  <tr><td>Le Pokémon du joueur subit l'un de ces mêmes effets</td><td>+1 supplémentaire</td></tr>
  <tr><td>Premier tour sur le terrain du Pokémon de l'IA et ce n'est pas un combat double</td><td>-1 supplémentaire</td></tr>
  <tr><td>L'IA a utilisé Protect au tour précédent</td><td>50 % de chances de ne jamais utiliser Protect ce tour-ci (-20)</td></tr>
  <tr><td>L'IA a utilisé Protect lors des 2 tours précédents</td><td>N'utilise jamais Protect ce tour-ci</td></tr>
</table>
<ul>
  <li>L'IA ne se protégera pas si elle meurt ensuite des dégâts secondaires (météo, statut, etc.).</li>
  <li>King's Shield n'a pas d'IA propre et est équivalent à Protect.</li>
</ul>
<div class="info">Note pour le double contre Clifford et Macey : il semble que le Passimian reçoive un +8 supplémentaire sur Detect, car son partenaire a Huge Power et lui-même a Receiver, ce qui donne un score de +14.</div>

<h3>Light Screen (Mur Lumière) / Reflect (Protection)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Base</td><td>+6</td></tr>
  <tr><td>Le Pokémon du joueur a une capacité correspondant à l'écran (par ex. une capacité physique pour Reflect) et l'IA tient Light Clay</td><td>+1 supplémentaire</td></tr>
  <tr><td>Le Pokémon du joueur a une capacité correspondant à l'écran : un autre bonus est appliqué 50 % du temps</td><td>+1 supplémentaire (50 %)</td></tr>
</table>
<p>En résumé : +6 de base, peut monter à +7 ou +8 selon les capacités du joueur, la présence de Light Clay et le hasard.</p>

<h3>Substitute (Clonage)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Base</td><td>+6</td></tr>
  <tr><td>Le Pokémon du joueur est endormi</td><td>+2 supplémentaire</td></tr>
  <tr><td>Le Pokémon du joueur est sous Leech Seed et l'IA est plus rapide</td><td>+2 supplémentaire</td></tr>
  <tr><td>Indépendamment des conditions ci-dessus</td><td>-1 supplémentaire (50 %), aucun changement les autres 50 %</td></tr>
  <tr><td>Le Pokémon du joueur a une capacité sonore (quelle qu'elle soit)</td><td>-8 supplémentaire</td></tr>
  <tr><td>L'IA est à 50 % de PV ou moins, ou le Pokémon du joueur a Infiltrator</td><td>Jamais utilisée (-20)</td></tr>
</table>

<h3>Tailwind (Vent Arrière)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Le Pokémon de l'IA ou son partenaire est plus lent qu'un des Pokémon du joueur sur le terrain</td><td>+9</td></tr>
  <tr><td>Sinon</td><td>+5</td></tr>
</table>

<h3>Trick Room (Distorsion)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Le Pokémon de l'IA ou son partenaire est plus lent qu'un des Pokémon du joueur sur le terrain</td><td>+10</td></tr>
  <tr><td>Sinon</td><td>+5</td></tr>
  <tr><td>Trick Room est déjà actif</td><td>-20</td></tr>
</table>

<h3>Electric / Psychic / Grassy / Misty Terrain</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA tient un Terrain Extender</td><td>+9</td></tr>
  <tr><td>Sinon</td><td>+8</td></tr>
</table>

<h3>Baton Pass (Relais)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA a un Pokémon en vie vers lequel relayer, et est derrière un Substitute ou a une stat augmentée (ou les deux)</td><td>+14</td></tr>
  <tr><td>Le Pokémon de l'IA est son dernier Pokémon</td><td>Jamais utilisée (-20)</td></tr>
  <tr><td>L'IA a un Pokémon en vie vers lequel relayer, mais n'a ni Substitute ni stat augmentée</td><td>+0</td></tr>
</table>

<h2 id="ia-doubles">Cas particuliers des combats en double</h2>

<h3>Fake Out (Bluff)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Premier tour sur le terrain du Pokémon de l'IA et la cible n'a pas Shield Dust / Inner Focus</td><td>+9</td></tr>
</table>

<h3>Helping Hand, Follow Me</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Toujours</td><td>+6</td></tr>
</table>
<div class="note">L'IA n'utilisera aucune de ces deux capacités si son partenaire utilise aussi cette capacité, ou si son partenaire utilise une capacité de statut.</div>

<h3>Fling</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'effet de Fling augmente la Vitesse de la cible (par ex. Salac Berry), le partenaire de l'IA tient un Weakness Policy, et Fling est super efficace</td><td>+12</td></tr>
  <tr><td>L'effet de Fling augmente la Vitesse de la cible, mais pas de Weakness Policy / Fling n'est pas super efficace</td><td>+9</td></tr>
</table>

<h3>Role Play</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Le partenaire de l'IA a l'un des talents suivants, et le Pokémon de l'IA n'en a aucun : Huge Power, Pure Power, Protean, Tough Claws</td><td>+9</td></tr>
  <tr><td>Sinon</td><td>-20</td></tr>
</table>

<h3>Shadow Sneak, Aqua Jet, Ice Shard</h3>
<p>Cas particulier en double.</p>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Le partenaire a un Weakness Policy et la capacité est super efficace sur le partenaire</td><td>+12 au total</td></tr>
</table>

<h3>Magnitude, Earthquake</h3>
<p>Cas particulier en double.</p>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Le partenaire n'est pas au sol, OU il utilise Magnet Rise et est plus rapide que le lanceur d'Earthquake (en clair : le partenaire ne sera pas touché par Earthquake ce tour-ci)</td><td>+2 supplémentaire</td></tr>
  <tr><td>Sinon, le partenaire sera touché et est de type Feu, Poison, Électrik ou Roche</td><td>-10 supplémentaire</td></tr>
  <tr><td>Sinon, le partenaire sera touché et n'est d'aucun des types ci-dessus</td><td>-3 supplémentaire</td></tr>
</table>
<div class="note">Cette vérification n'a pas lieu si le partenaire est immunisé contre Earthquake : par exemple, un Crobat partenaire n'entraîne jamais de baisse de score d'Earthquake.</div>

<h3>Coaching</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Base</td><td>+6</td></tr>
  <tr><td>Combat double, partenaire sans Contrary, et niveau d'Attaque du partenaire inférieur à +2</td><td>+(1 - niveau d'Attaque actuel) (par ex. Attaque non modifiée : +1 ; Attaque à -1 : +2)</td></tr>
  <tr><td>Combat double, partenaire sans Contrary, et niveau de Défense du partenaire inférieur à +2</td><td>+(1 - niveau de Défense actuel) (par ex. Défense non modifiée : +1 ; Défense à -1 : +2)</td></tr>
  <tr><td>Combat double, partenaire sans Contrary, quel que soit le niveau d'Attaque / Défense du partenaire</td><td>+1 supplémentaire (~80 % du temps)</td></tr>
  <tr><td>Pas en combat double, ou le partenaire a Contrary</td><td>Jamais utilisée (-20)</td></tr>
</table>
<p>Exemple : si un Pokémon de l'IA a Coaching et que son partenaire n'a aucune modification de stats (Attaque et Défense à +0), Coaching a un score de +8 ~20 % du temps et de +9 ~80 % du temps.</p>

<h2 id="ia-statut">Altérations de statut</h2>

<h3>Thunder Wave (Cage-Éclair), Stun Spore, Glare, Nuzzle, Zap Cannon</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Au moins une des conditions suivantes est vraie :
    <ul>
      <li>le Pokémon du joueur est plus rapide que celui de l'IA, mais plus lent après paralysie (1/4 de la Vitesse) ;</li>
      <li>le Pokémon de l'IA a Hex ou une capacité qui fait tressaillir (flinch) ;</li>
      <li>le Pokémon du joueur est sous Attirance (infatuated) ou confus.</li>
    </ul></td><td>+8</td></tr>
  <tr><td>Sinon (aucune des conditions ci-dessus)</td><td>+7</td></tr>
  <tr><td>Indépendamment des conditions ci-dessus</td><td>-1 supplémentaire (50 %), aucun changement les autres 50 %</td></tr>
</table>

<h3>Will-O-Wisp (Feu Follet)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Base</td><td>+6</td></tr>
  <tr><td>~37 % du temps, si la cible a une capacité offensive physique</td><td>+1 supplémentaire</td></tr>
  <tr><td>~37 % du temps, si le Pokémon de l'IA ou son partenaire a Hex</td><td>+1 supplémentaire</td></tr>
  <tr><td>Les autres ~63 % du temps</td><td>Aucun autre bonus, donc simplement +6</td></tr>
</table>

<h3>Yawn, Dark Void et toutes les autres capacités de sommeil non offensives (Grasswhistle, Sing, etc.)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Base</td><td>+6</td></tr>
  <tr><td>25 % du temps (si l'IA ne voit pas de K.O.) : le Pokémon du joueur peut être endormi (pas de talent empêchant le sommeil, pas de statut existant, pas de Terrain, etc.)</td><td>+1 supplémentaire</td></tr>
  <tr><td>Dans ce cas, si de plus l'IA a Dream Eater ou Nightmare et que le joueur n'a ni Snore ni Sleep Talk</td><td>+1 supplémentaire</td></tr>
  <tr><td>Dans ce cas, si l'IA ou son partenaire a Hex</td><td>+1 supplémentaire</td></tr>
  <tr><td>Les autres 75 % du temps</td><td>Aucun bonus, donc simplement +6</td></tr>
</table>

<h3>Capacités empoisonnantes</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Base</td><td>+6</td></tr>
  <tr><td>~38 % du temps, si l'IA ne peut pas mettre K.O. le Pokémon du joueur : le Pokémon du joueur peut être empoisonné et a plus de 20 % de PV, ET le Pokémon de l'IA a Hex, Venom Drench, Venoshock ou le talent Merciless, ET le joueur n'a aucune capacité offensive</td><td>+2 supplémentaire</td></tr>
  <tr><td>Les autres ~62 % du temps</td><td>Aucun bonus, donc simplement +6</td></tr>
</table>
<div class="note">À cause d'un bug dans le code, certaines vérifications qui devraient avoir lieu n'ont en fait pas lieu. Elles ont donc été retirées du document.</div>

<h2 id="ia-setup">Capacités de boost (setup)</h2>

<h3>Boost général (Dragon Dance, Calm Mind, etc.*)</h3>
<ul>
  <li>Si le Pokémon du joueur peut mettre l'IA K.O. (et que l'IA n'a pas Sturdy / Focus Sash actif), le Pokémon de l'IA ne se boostera <strong>jamais</strong> (-20).</li>
  <li>Si le Pokémon du joueur a Unaware, le Pokémon de l'IA ne se boostera jamais (-20), sauf si la capacité est Power-Up Punch, Swords Dance ou Howl (Unaware n'affecte pas le score de ces 3 capacités en particulier).</li>
</ul>
<div class="note">Les capacités offensives qui augmentent une stat d'attaque avec 100 % de chances entrent aussi dans cette catégorie (Power-Up Punch, Charge Beam). Notamment, cela signifie que le Scraggy de Brawly n'utilisera pas Power-Up Punch si vous avez la moindre chance de le mettre K.O., même si Power-Up Punch est elle-même un K.O.</div>
<p>* Liste complète des capacités de cette catégorie : Power-Up Punch, Swords Dance, Howl, Stuff Cheeks, Barrier, Acid Armor, Iron Defense, Cotton Guard, Charge Beam, Tail Glow, Nasty Plot, Cosmic Power, Bulk Up, Calm Mind, Dragon Dance, Coil, Hone Claws, Quiver Dance, Shift Gear, Shell Smash, Growth, Work Up, Curse, Coil, No Retreat.</p>

<h3>Boost offensif (Dragon Dance, Shift Gear, Swords Dance, Howl, Sharpen, Meditate, Hone Claws)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Base</td><td>+6</td></tr>
  <tr><td>Le Pokémon du joueur est neutralisé (gelé sans capacité de dégel, endormi, en recharge, ou en train de paresser à cause de Truant)</td><td>+3 supplémentaire</td></tr>
  <tr><td>L'IA est plus lente et est 2HKO par le Pokémon du joueur</td><td>-5 supplémentaire</td></tr>
</table>
<div class="note">À cause d'un bug dans le code, certaines vérifications qui devraient avoir lieu n'ont en fait pas lieu. Elles ont donc été retirées du document.</div>

<h3>Boost défensif (Acid Armor, Barrier, Cotton Guard, Harden, Iron Defense, Stockpile, Cosmic Power)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Base</td><td>+6</td></tr>
  <tr><td>L'IA est plus lente et est 2HKO par le Pokémon du joueur</td><td>-5 supplémentaire</td></tr>
  <tr><td>~95 % du temps : le Pokémon du joueur est neutralisé</td><td>+2 supplémentaire</td></tr>
  <tr><td>~95 % du temps : la capacité augmente la Défense et la Défense Spéciale, et le Pokémon de l'IA est à moins de +2 en Défense ou à moins de +2 en Défense Spéciale</td><td>+2 supplémentaire</td></tr>
</table>
<div class="note">À cause d'un bug dans le code, certaines vérifications qui devraient avoir lieu n'ont en fait pas lieu. Elles ont donc été retirées du document.</div>

<h3>Coil, Bulk Up, Calm Mind, Quiver Dance (et No Retreat)</h3>
<p>Base : +6.</p>
<p>Ces capacités sont traitées comme du « Boost défensif » ou du « Boost offensif » selon les capacités du Pokémon du joueur sur le terrain.</p>
<ul>
  <li>Si la capacité augmente les stats physiques (Coil, Bulk Up, No Retreat), l'IA vérifie si le Pokémon du joueur a une capacité offensive physique et aucune capacité offensive spéciale. Si c'est le cas, ces trois capacités sont traitées comme du « Boost défensif ». Si le joueur n'a aucune attaque physique ou au moins une attaque spéciale, elles sont traitées comme du « Boost offensif ».</li>
  <li>Calm Mind et Quiver Dance sont traitées de la même façon, en inversant spécial et physique : si le Pokémon du joueur a une capacité offensive spéciale et aucune capacité offensive physique, Calm Mind / Quiver Dance sont traitées comme du « Boost défensif ». Sinon, elles sont considérées comme du « Boost offensif ».</li>
</ul>
<div class="info">Bien que No Retreat augmente aussi la Défense Spéciale, l'IA la traite exactement comme Bulk Up. Voir les sections ci-dessus pour le barème du « Boost défensif » et du « Boost offensif ».</div>

<h3>Agility, Rock Polish, Autotomize</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA est plus lente que le Pokémon du joueur</td><td>+7</td></tr>
  <tr><td>Sinon</td><td>Jamais utilisée (-20)</td></tr>
</table>

<h3>Tail Glow, Nasty Plot, Work Up</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Base</td><td>+6</td></tr>
  <tr><td>Le Pokémon du joueur est neutralisé (gelé sans capacité de dégel, endormi, en recharge, ou en train de paresser à cause de Truant)</td><td>+3 supplémentaire</td></tr>
  <tr><td>Si ce n'est pas le cas, et que le Pokémon du joueur ne peut pas mettre l'IA K.O. en 3 coups (3HKO)</td><td>+1 supplémentaire</td></tr>
  <tr><td>Dans ce dernier cas, si l'IA est en plus plus rapide que le joueur</td><td>+1 supplémentaire</td></tr>
  <tr><td>L'IA est plus lente et est 2HKO par le Pokémon du joueur</td><td>-5 supplémentaire</td></tr>
  <tr><td>L'IA est à +2 en Attaque Spéciale ou plus</td><td>-1 supplémentaire</td></tr>
</table>

<h3>Shell Smash (Exuviation)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Base</td><td>+6</td></tr>
  <tr><td>Le Pokémon du joueur est neutralisé (gelé, endormi, en recharge)</td><td>+3 supplémentaire</td></tr>
  <tr><td>Le Pokémon du joueur ne peut pas mettre l'IA K.O. si Shell Smash est utilisé ce tour-ci</td><td>+2 supplémentaire</td></tr>
  <tr><td>Le Pokémon du joueur peut mettre l'IA K.O. si Shell Smash est utilisé ce tour-ci</td><td>-2 supplémentaire</td></tr>
  <tr><td>L'Attaque de l'IA est à +1 ou plus, ou l'une de ses stats offensives est à +6</td><td>Jamais utilisée (-20)</td></tr>
</table>
<div class="note">L'IA prend en compte la baisse des défenses de Shell Smash (et White Herb) si elle est plus rapide.</div>

<h3>Belly Drum (Cognobidon)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Le Pokémon du joueur est neutralisé (gelé, endormi, en recharge)</td><td>+9</td></tr>
  <tr><td>Si ce n'est pas le cas, et que le Pokémon du joueur ne peut pas mettre l'IA K.O. après un Belly Drum*</td><td>+8</td></tr>
  <tr><td>Aucune des conditions ci-dessus</td><td>+4</td></tr>
</table>
<div class="note">* L'IA vérifie si elle tient une Sitrus Berry et en tient compte.</div>

<h3>Focus Energy, Laser Focus</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA a Super Luck / Sniper, tient un Scope Lens, ou a une capacité à taux de critique élevé</td><td>+7</td></tr>
  <tr><td>Sinon</td><td>+6</td></tr>
</table>
<div class="note">L'IA n'utilisera pas ces capacités si le Pokémon du joueur a Shell Armor ou Battle Armor.</div>

<h2 id="ia-divers">Capacités diverses</h2>

<h3>Imprison</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Le Pokémon du joueur a au moins une capacité en commun avec le Pokémon de l'IA</td><td>+9</td></tr>
  <tr><td>Sinon</td><td>Jamais utilisée (-20)</td></tr>
</table>

<h3>Memento (Souvenir)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA a moins de 10 % de PV</td><td>+16</td></tr>
  <tr><td>Sinon, l'IA a moins de 33 % de PV</td><td>+14 (~70 %), +6 (~30 %)</td></tr>
  <tr><td>Sinon, l'IA a moins de 66 % de PV</td><td>+13 (50 %), +6 (50 %)</td></tr>
  <tr><td>Sinon</td><td>+13 (~5 %), +6 (~95 %)</td></tr>
</table>
<div class="note">L'IA n'utilisera pas Memento si elle est sur son dernier Pokémon.</div>

<h3>Trick, Switcheroo</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA tient l'un des objets suivants : Toxic Orb, Flame Orb, Black Sludge</td><td>+6 (50 %), +7 (50 %)</td></tr>
  <tr><td>L'IA tient l'un des objets suivants : Iron Ball, Lagging Tail, Sticky Barb</td><td>+7</td></tr>
  <tr><td>Sinon</td><td>+5</td></tr>
</table>

<h3>Destiny Bond</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA est plus rapide et est mise K.O. par le Pokémon du joueur</td><td>+7 (~81 %), +6 (~19 %)</td></tr>
  <tr><td>L'IA est plus lente</td><td>+5 (50 %), +6 (50 %)</td></tr>
</table>

<h3>Taunt (Provoc)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>La cible a Trick Room et Trick Room n'est pas actif actuellement</td><td>+9</td></tr>
  <tr><td>Sinon, la cible a Defog, Aurora Veil est actif et l'IA est plus rapide</td><td>+9</td></tr>
  <tr><td>Aucune des conditions ci-dessus</td><td>+5</td></tr>
</table>

<h3>Encore</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA est plus rapide et Encore est « encouragé »*</td><td>+7</td></tr>
  <tr><td>L'IA est plus lente</td><td>+6 (50 %), +5 (50 %)</td></tr>
</table>
<ul>
  <li>L'IA n'utilisera pas Encore si la cible est déjà sous Encore ou si c'est le premier tour de la cible sur le terrain (il n'y a alors aucune capacité à « encorer »).</li>
  <li>* L'IA regarde la dernière capacité utilisée par la cible et vérifie si c'est une capacité qui devrait être « encorée ». La liste de ces capacités est très longue et n'est pas reproduite ici, mais il s'agit essentiellement de capacités non offensives.</li>
</ul>

<h3>Counter (Riposte) / Mirror Coat (Voile Miroir)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Base</td><td>+6</td></tr>
  <tr><td>Le Pokémon du joueur peut mettre l'IA K.O. (et l'IA n'a pas Sturdy / Focus Sash actif)</td><td>-20 supplémentaire</td></tr>
  <tr><td>La cible peut mettre l'IA K.O., l'IA a Sturdy / Focus Sash et est à 100 % de PV, et la cible n'a que des capacités de la catégorie correspondante (par ex. uniquement des capacités physiques pour Counter)</td><td>+2 supplémentaire</td></tr>
  <tr><td>La cible ne peut pas mettre l'IA K.O. et n'a que des capacités de la catégorie correspondante</td><td>+2 supplémentaire (~80 %), aucun bonus les autres ~20 %</td></tr>
  <tr><td>Indépendamment de ce qui précède, si l'IA est plus rapide</td><td>-1 supplémentaire (25 %), aucun changement les autres 75 %</td></tr>
  <tr><td>Indépendamment de ce qui précède, si le joueur a des capacités de statut</td><td>-1 supplémentaire (25 %), aucun changement les autres 75 %</td></tr>
</table>

<h2 id="ia-soin">Capacités de soin</h2>
<div class="info">Note sur les capacités de soin : la logique « l'IA doit-elle se soigner ? » est déplacée dans la section EXTRA DETAILS en fin de document, car elle est un peu longue et souvent sans importance (par exemple, si vous cherchez à provoquer un K.O., peu importe ce que renvoie cette logique). Pour les curieux, ou si elle est réellement pertinente, voir <a data-scroll="ia-extra" href="javascript:void 0">EXTRA DETAILS</a> pour la logique complète.</div>

<h3>Capacités de soin (Recover, Slack Off, Heal Order, Soft-Boiled, Roost, Strength Sap)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA décide qu'elle doit se soigner</td><td>+7</td></tr>
  <tr><td>Sinon</td><td>+5</td></tr>
  <tr><td>L'IA a tous ses PV</td><td>Jamais utilisée (-20)</td></tr>
  <tr><td>L'IA a 85 % de ses PV ou plus</td><td>-6</td></tr>
</table>

<h3>Capacités de soin liées au soleil (Morning Sun, Synthesis, Moonlight)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Le soleil est actif et l'IA décide qu'elle doit se soigner</td><td>+7</td></tr>
  <tr><td>Le soleil n'est pas actif, ou l'IA décide qu'elle ne doit pas se soigner : elle recalcule si elle doit se soigner en prenant un soin de 50 % (la capacité devient alors identique aux capacités de soin ci-dessus)</td><td>+7 si le recalcul renvoie Vrai, +5 s'il renvoie Faux</td></tr>
  <tr><td>L'IA a tous ses PV</td><td>Jamais utilisée (-20)</td></tr>
  <tr><td>L'IA a 85 % de ses PV ou plus</td><td>-6</td></tr>
</table>

<h3>Rest (Repos)</h3>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>L'IA décide qu'elle doit se soigner ET au moins une des conditions suivantes est vraie :
    <ul>
      <li>l'IA tient un objet qui soigne le sommeil (Lum Berry, Chesto Berry, etc.) ;</li>
      <li>l'IA a Sleep Talk ou Snore ;</li>
      <li>l'IA a Shed Skin / Early Bird ;</li>
      <li>l'IA a Hydration et il pleut.</li>
    </ul></td><td>+8</td></tr>
  <tr><td>L'IA décide qu'elle doit se soigner, mais aucune de ces conditions n'est vraie</td><td>+7</td></tr>
  <tr><td>L'IA décide qu'elle ne doit pas se soigner</td><td>+5</td></tr>
</table>

<h2 id="ia-extra">EXTRA DETAILS : fonction « l'IA doit-elle se soigner ? »</h2>
<h3>Pourcentage de soin pris en compte</h3>
<table>
  <tr><th>Capacité</th><th>Soin</th></tr>
  <tr><td>Capacités de soin standard (Recover, Slack Off, Heal Order, Roost, Strength Sap)</td><td>50 %</td></tr>
  <tr><td>Capacités de soin liées à la météo (Morning Sun, Synthesis, Moonlight)</td><td>67 %</td></tr>
  <tr><td>Rest</td><td>100 %</td></tr>
</table>
<h3>Logique</h3>
<table>
  <tr><th>Condition</th><th>Résultat</th></tr>
  <tr><td>Le Pokémon de l'IA est gravement empoisonné (Toxic)</td><td>Faux</td></tr>
  <tr><td>Le Pokémon du joueur inflige autant ou plus de dégâts que ce qui serait soigné (calcul basé sur le pourcentage de soin ci-dessus)</td><td>Faux</td></tr>
  <tr><td>L'IA est plus rapide, et le Pokémon du joueur peut la mettre K.O. mais ne le peut plus après le soin</td><td>Vrai</td></tr>
  <tr><td>L'IA est plus rapide, le Pokémon du joueur ne peut pas la mettre K.O., et l'IA est sous 66 % et au-dessus de 40 % de PV</td><td>Vrai (50 %), Faux (50 %)</td></tr>
  <tr><td>L'IA est plus rapide, le Pokémon du joueur ne peut pas la mettre K.O., et l'IA est sous 40 % de PV</td><td>Vrai</td></tr>
  <tr><td>L'IA est plus lente et est sous 70 % de PV</td><td>Vrai (75 %), Faux (25 %)</td></tr>
  <tr><td>L'IA est plus lente et est sous 50 % de PV</td><td>Vrai</td></tr>
  <tr><td>Aucun des cas ci-dessus</td><td>Faux (valeur par défaut)</td></tr>
</table>

<h2 id="post-ko">Choix du Pokémon envoyé après un K.O.</h2>
<p>Barème officiel (feuille « Post-KO Switch-in AI » de la documentation Run &amp; Bun).</p>
<p>Lorsque l'IA doit envoyer un Pokémon (après un K.O. ou situation similaire), elle calcule le <strong>score d'entrée</strong> de chacun de ses Pokémon face au Pokémon du joueur présent sur le terrain à ce moment-là. Elle envoie ensuite le Pokémon ayant le score d'entrée le plus élevé. <strong>En cas d'égalité, elle choisit le premier Pokémon dans l'ordre de l'équipe.</strong></p>
<table>
  <tr><th>Condition</th><th>Score</th></tr>
  <tr><td>Le Pokémon de l'IA est plus rapide que celui du joueur et le met K.O. en un coup (OHKO)</td><td>+5</td></tr>
  <tr><td>Le Pokémon de l'IA est plus lent que celui du joueur, mais le met K.O. en un coup et n'est pas lui-même mis K.O. en un coup</td><td>+4</td></tr>
  <tr><td>Le Pokémon de l'IA est plus rapide que celui du joueur et inflige plus de dégâts qu'il n'en reçoit (dégâts comparés en %, pas en valeur brute)</td><td>+3</td></tr>
  <tr><td>Le Pokémon de l'IA est plus lent que celui du joueur et inflige plus de dégâts qu'il n'en reçoit (dégâts comparés en %, pas en valeur brute)</td><td>+2</td></tr>
  <tr><td>Le Pokémon de l'IA est plus rapide que celui du joueur</td><td>+1</td></tr>
  <tr><td>Par défaut</td><td>0</td></tr>
  <tr><td>Le Pokémon de l'IA est plus lent que celui du joueur et est mis K.O. en un coup</td><td>-1</td></tr>
</table>
<h3>Cas spéciaux</h3>
<ul>
  <li><strong>Ditto</strong> : +2.</li>
  <li><strong>Wynaut et Wobbuffet</strong> : +2, tant qu'ils ne sont pas à la fois plus lents que le Pokémon du joueur et mis K.O. en un coup.</li>
</ul>
<h3>Combats en double</h3>
<p>Le fonctionnement est le même et ne considère qu'un seul emplacement : le premier emplacement de l'IA regarde le premier emplacement du joueur, et le second emplacement regarde le second.</p>
`;
