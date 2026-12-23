# RC9 · Anomalies restantes et décisions à prendre (19/12/2026)

| # | Gravité | Anomalie | État / proposition |
|---|---|---|---|
| 1 | ~~Haute~~ **Corrigée** | gatl-pilote : perte de brouillon avec deux onglets ou appareils du même élève. | **Appliquée en production le 19/12/2026 à 03 h 31 avec l'accord d'Alix** (migration `rc9_fusion_brouillons_meme_eleve`). Vérifiée dans une transaction annulée avec l'élève fictif ESSAI-PROF : réponses existantes et des deux onglets conservées ; base inchangée après annulation. Retour arrière : `migrations/retour-arriere-cel_save_attempt-gatl-pilote-20261219.sql`. |
| 2 | Moyenne | Session professeur réellement connectée dans le navigateur non testée (mot de passe). | À faire par vous sur la recette : Bilan CPro → « Portfolio d'un élève » → TEST-ALPHA. |
| 3 | Moyenne | Supabase : protection des mots de passe divulgués désactivée (Auth) ; `search_path` non fixé sur `cel__level`, `cel__norm`, `cel__num`, `cel__require_teacher`. | Réglage Auth à activer dans le tableau de bord Supabase ; correctif SQL simple à préparer. |
| 4 | Basse | Doublon « Deux colis écrasés à l'arrivée » (CEL-LOG-02 et PORT-CEL-LOG-02). | Rien n'est supprimé sans votre accord : garder l'un des deux ? |
| 5 | Basse | Collage autorisé dans le portfolio élève (non noté). | À décider : bloquer comme dans les exercices ? |
| 6 | Basse | (référentiel complété dans cpro-v4.js : 72 codes) 22 codes du référentiel 2025 ne sont travaillés par aucun exercice : C1.5.2, C2.1.1, C2.3.2, C3.3.3, C3.4.3, C4.2.3, C4.2.6, C4.3.1 à C4.3.3, C4.4.2, ainsi que les intitulés C1.3, C1.4, C1.5, C1.6, C2.1, C2.3, C2.4, C3.3, C3.4, C4.1 à C4.4. | À couvrir par de futurs exercices (CACES R489 : catégories 1B, 3 et 5). |
| 7 | Basse | Barèmes réduits : CMD150 (9 à 15 pts), ECO-CONTRAT-01, RH-ACCUEIL-01, LOG-INV-01 (8 pts), PORT-ATL (6 à 8 pts). | Ramener sur 20 ? Seule la note affichée changerait, pas les exigences. |
| 8 | Info | Aucune trace nominative d'octobre ; une partie des anciens TP ne peut pas être attribuée à un élève. | Connu depuis la RC8. |
| 9 | ~~Info~~ **Corrigée** | Dates des trimestres réglées sur chaque ordinateur. | Enregistrées sur le serveur (migration 05). |

## Hors de ce lot (chantiers RC9 restants)
- **3D** : collisions, tutoriels étape par étape, objectifs affichés en permanence, palettes, chargement et déchargement, mode chargement automatique, performances sur Chromebook, accès professeur à toutes les missions, transmission des résultats 3D vers les notes et le CPro. Ces points exigent des essais de jeu réels.
- **Plateforme professeur** : recette des fonctions qui n'ont pas été testées (voir le rapport).
- **Exercices** : fenêtres flottantes, carte des tournées, assouplissement de la notation, valorisation des réussites partielles.
- **CAP R** : durée, scénarios et jeux de rôle.

## Ajouts du lot 2
| # | Gravité | Anomalie | État |
|---|---|---|---|
| 10 | Moyenne | Évaluations du professeur jamais reconnues comme « validées » dans le Bilan CPro. | **Corrigée** dans gatl-dev (migration 06) ; à reporter en production. |
| 11 | Moyenne | Compétences des notes saisies sans copie en ligne absentes du Bilan CPro et du portfolio. | **Corrigée** dans gatl-dev (migration 06). |
| 12 | Basse | Origine « copie papier » enregistrée comme « saisie ». | **Corrigée** (migration 07). |
| 13 | Info | Reconnaissance automatique de l'écriture manuscrite non réalisée. | Correction assistée : le professeur lit la copie et valide. Une lecture automatique demanderait un service d'IA extérieur, à décider. |
| 14 | Info | Deux outils de correction papier coexistent : « Devoirs sur table – Correction automatique » (existant) et « Copies papier » (RC9 : copie affichée, tous exercices, CPro). | Les deux sont conservés ; à fusionner après votre essai. |
| 15 | Moyenne | Audit pédagogique : 63 missions sans brief vidéo, 44 sans indice, 27 avec peu d'interactions, 25 sans visuel. | Liste priorisée dans `AUDIT-PEDAGOGIQUE.md` ; enrichissement à mener mission par mission. |
| 16 | ~~Info~~ **Corrigée** | Modules d'entraînement : résultats seulement par export et import. | Envoi automatique au serveur (migration 09), visible dans l'historique, le CPro et les portfolios. |
| 17 | Moyenne | Copies papier : la reconnaissance de l'écriture cursive reste peu fiable sans service extérieur. | Options chiffrées dans `ETUDE-CORRECTION-MANUSCRITE.md` ; aucune copie envoyée à l'extérieur. |
| 18 | Info | Les explications de correction sont stockées avec les corrigés (privés) : elles ne sont pas dans le dépôt public. | Sauvegarde privée hors dépôt ; à reporter en production depuis gatl-dev. |
| 19 | Moyenne | Refonte visuelle de la 3D (personnages, engins, textures, signalétique), chargement automatique et manuel, harmonisation graphique de toutes les interfaces : **pas encore réalisées**. | Lots suivants. |
| 20 | ~~Haute~~ **Corrigée** | Fiche de présentation des missions : plantage de `schemas.js` quand les compétences sont décrites par des objets (12 missions, dont ECO-CONTRAT-01 et la série CMD150). L'élève ne voyait ni objectifs ni compétences. | `schemas.js` accepte les deux formes ; 22 exercices du catalogue de test rouverts sans erreur |
| 21 | ~~Moyenne~~ **Corrigée** | CEL-LOG-66 : le corrigé de l'étape « Décider » refusait une réponse que les documents permettent de défendre. | Décision d'Alix (19/12) : réponses défendables acceptées, justification notée ; voir `JOURNAL-PEDAGOGIQUE.md` et migration 13 |
| 22 | Info | Indices : les devoirs sur table DST-03 et DST-04 ont reçu des objectifs mais volontairement aucun indice (évaluations). | **Confirmé par Alix** (19/12) ; aides et explications à proposer après la remise définitive |
| 23 | À confirmer | Entrepôt 3D : une image a mis 31 s à s'afficher pendant le test de collisions (navigateur sans carte graphique), probablement le premier rendu. | À vérifier sur un vrai Chromebook |
| 24 | ~~Haute~~ **Corrigée** | Corrigés : les modes « ouvert » et « à une date » de `cel_corrige_get` envoyaient le corrigé à un élève qui n'avait pas remis sa copie. Mécanisme sans réglage en base, donc sans conséquence à ce jour. | Migration 15 : remise définitive exigée dans tous les modes |
| 25 | Moyenne | CEL-LOG-02 et PORT-CEL-LOG-02 portent le même titre dans le catalogue élève (« Deux colis écrasés à l'arrivée ») : confusion possible pour l'élève. | Décision d'Alix attendue (doublon déjà signalé) |
| 26 | À valider | Onglet professeur « ✅ Corrections » testé sur serveur simulé seulement. | Essai avec la vraie session professeur |
| 27 | Info · base de test | 4 affectations de test (CEL-LOG-67, 68, 75, 77 → classe fictive 2GATL-DEV) à retirer ; la suppression demande une confirmation Supabase. | **Conservées sur décision d'Alix (23/12)** : nettoyage après la recette complète |
| 28 | ~~Haute~~ **Corrigée** | Entrepôt 3D : un commentaire en fin de ligne (commit `d1c7984`, de moi) neutralisait `$('#where').textContent = where` ; l'indicateur de lieu restait sur « Extérieur ». | Corrigé par la branche 3D de Nova, vérifié dans le navigateur |
| 29 | ~~Moyenne~~ **Corrigée** | Notation : un choix multiple comptait plusieurs fois une case cochée en double, et une mise en ordre incomplète recevait le crédit partiel maximal. | Migration 17 (Nova), vérifiée par cas unitaires ; aucune copie existante ne change de note |
| 30 | ~~Moyenne~~ **Corrigée** | Un document qu'aucune étape ne cite s'affichait avant l'exercice : les « situations complémentaires » ouvraient la mission. | Ces documents passent après les étapes ; vérifié sur 3 missions |
| 31 | À vérifier | Entrepôt 3D : collisions avec processeur ralenti non rejouées après la fusion (rendu logiciel trop lent ce jour-là). | À refaire, et sur un Chromebook de la classe |

## #32 — Bouton « Replier » de la fiche de mission inaccessible en 1366×768 (corrigé)

**Constat.** Sur un écran de Chromebook (1366×768), le bandeau de consigne `#ui-barre` est centré dans toute la largeur de la fenêtre et commence à x = 342 px, alors que la fiche de mission occupe 10 → 400 px. Le bouton « Replier » de la fiche se trouve à x = 331–394, y = 77–103, donc **sous** le bandeau, qui est au-dessus (z-index 30 contre 12). Mesure : `document.elementFromPoint` au centre du bouton renvoyait `DIV#ui-barre` — le clic n'atteignait jamais le bouton. L'élève ne pouvait donc pas replier la fiche, qui occupe 20,5 % de l'écran.

Défaut **préexistant**, présent dans la configuration par défaut, indépendant des travaux du lot 5. Non visible en 1920×1080, où le bandeau centré commence à x = 600.

**Cause.** `#ui-barre{left:50%;transform:translateX(-50%);max-width:min(720px,calc(100vw - 420px))}`. La marge de 420 px prévoyait la place de la fiche, mais comme le bandeau est centré dans la fenêtre entière, le dégagement ne se trouve pas du bon côté dès que la fenêtre est étroite.

**Correction.** Entre 761 et 1400 px de large, le bandeau est aligné à droite de la fiche au lieu d'être centré :
`@media (min-width:761px) and (max-width:1400px){#ui-barre{left:410px;transform:none;max-width:calc(100vw - 600px)}}`

**Vérifié** en 1366×768 : bandeau à [410, 8, 766, 69], fiche à [10, 72, 390, 552], `elementFromPoint` au centre du bouton renvoie `BUTTON#gb-fold`, le clic replie bien la fiche (le libellé devient « Déplier »). En 1920×1080, bandeau et fiche inchangés. Les cinq tests logiques passent.

**Reste à vérifier sur un vrai Chromebook** : le rendu réel à cette résolution, que je ne peux que simuler ici.

## #33 — Bouton « Rendre mon travail » masqué par la pile de documents en 1366×768 (corrigé)

**Constat.** Dans une mission ouverte par un élève, la pile de boutons flottants des documents (`.gdf-dock` : « Documents », « Détacher une zone », « Plein écran », `z-index` maximal) est fixée en bas à droite, au même endroit que la barre collante « Rendre mon travail » (`.saveStrip`, `z-index` 3).

Mesure par `document.elementFromPoint` sur le bouton `#submit` :

| Écran | Centre du bouton | Bord gauche | Bord droit |
|---|---|---|---|
| 1366×768 | `DIV.gdf-dock` ❌ | `BUTTON#submit` ✔ | `BUTTON.gdf-btn` ❌ |
| 1280×800 | `DIV.gdf-dock` ❌ | `BUTTON#submit` ✔ | `BUTTON.gdf-btn` ❌ |
| 1920×1080 | `BUTTON#submit` ✔ | ✔ | ✔ |

Un élève qui clique au milieu du bouton de remise, sur un Chromebook, atteint donc la pile de documents et non le bouton. Seule une bande de quelques pixels à gauche fonctionnait. Défaut **préexistant**, invisible sur grand écran.

**Correction.** Dans `plateforme-eleves.html` : `@media (min-width:761px){body .gdf-dock{bottom:112px}}` — la pile remonte au-dessus de la barre de remise. La règle est écartée en dessous de 761 px, où `mobile.js` gère sa propre disposition.

**Vérifié** sur les trois résolutions : le bouton `#submit` est atteint en son centre, à gauche et à droite. Les trois boutons de la pile restent cliquables.

## #34 — Série CMD150 : ni indices ni barème affiché, contrairement à la série CEL-LOG (à arbitrer)

**Constat.** Sur quatre parcours joués avec un élève fictif :

| Mission | Étapes | Indices | Champs | Mention de barème |
|---|---|---|---|---|
| CEL-LOG-02 · réception | 4 (AC1→AC4) | 8 | 21 | oui |
| CEL-LOG-01 · stock | 4 (AC1→AC4) | 8 | 26 | oui |
| CEL-LOG-75 · expédition | 4 (AC1→AC4) | 8 | 23 | oui |
| CMD150-06 · préparation | 3, titres libres | **0** | 6 | **non** |

La série CMD150 (le scénario fil rouge Numéria) suit une autre logique : étapes plus courtes, pas d'indices, pas de barème annoncé. Ce n'est pas un défaut technique, mais l'élève passe d'un cadre à l'autre sans prévenir.

**Décision qui revient au professeur** : aligner la série CMD150 sur le format AC1→AC4 avec indices et barème, ou assumer deux formats et l'annoncer dans le catalogue.

## #35 — Numéros de version contradictoires affichés aux élèves et au professeur (corrigé)

**Constat.** Trois étiquettes de version différentes étaient visibles alors que la livraison en cours est la RC9 :

| Emplacement | Avant |
|---|---|
| Titre d'onglet du portail professeur | Portail professeur · Château d'Épluches · **RC7.9** |
| Bandeau du portail professeur | Espace professeur · GATL **RC7.9** |
| Bandeau du portail élèves | Portail élèves · GATL **RC8** |

Le nom de l'établissement variait aussi (« Château d'Épluches » au lieu de « Château d'Épluches Log »).

**Correction.** Les étiquettes internes de version sont retirées des titres et des bandeaux, et le nom est harmonisé. Le numéro de version du simulateur 3D (`· V44` dans son titre d'onglet) est conservé : il indique quel paquet est chargé, ce qui sert à la recette.

## #36 — Champ de code vide : message du navigateur, pas toujours en français (corrigé)

**Constat.** En laissant le champ vide, le portail élèves s'en remettait au message natif du navigateur. Sur un Chromebook configuré en anglais, l'élève lisait « Please fill out this field. »

**Correction.** `setCustomValidity` sur le champ de code, remis à zéro à chaque saisie : « Saisis ton code personnel à 12 caractères, reçu sur Pronote. »

**Vérifié** sur les trois cas d'erreur de connexion :

| Cas | Message |
|---|---|
| Code inexistant | Code incorrect ou expiré. Vérifie le message reçu sur Pronote. |
| Format incorrect | Colle les 12 caractères du code personnel reçu sur Pronote. |
| Champ vide | Saisis ton code personnel à 12 caractères, reçu sur Pronote. |

Connexion et ouverture d'une mission revérifiées après la modification : aucune régression.

## #37 — Le barème annoncé à l'élève n'est pas celui qui le note (à arbitrer)

**Constat.** Le barème réel d'une mission vit dans son corrigé (`answer_key`), pas dans l'énoncé. La fonction de notation de la plateforme calcule le total ainsi : `maxp := maxp + coalesce((k->>'points')::numeric, 1)`. Une question du corrigé sans points pèse donc 1, et une question notée à la main dont le corrigé porte `points: 0` ne pèse rien.

Vérifié en appelant directement `cel__autoscore` sur chaque mission publiée, avec une copie vide :

| Mission | Points annoncés dans l'énoncé | Barème réellement appliqué |
|---|---|---|
| CEL-LOG-01, 02 | aucun point affiché | 20 |
| CEL-LOG-75, 86, 87 | 20 | 20 |
| CMD150-01 | 20 | **14** |
| CMD150-02 | 18 | **13** |
| CMD150-03 | 16 | **13** |
| CMD150-04 | 19 | **14** |
| CMD150-05 | 15 | 15 |
| CMD150-06 | 15 | **10** |
| CMD150-07 | 14 | **15** |
| CMD150-08 | 14 | 14 |
| CMD150-09 | 17 | **9** |
| ECO-CONTRAT-01 | 16 | **8** |
| LOG-INV-01 | 12 | **8** |
| RH-ACCUEIL-01 | 13 | **8** |

Dans la série CEL-LOG, les questions notées à la main portent leurs points dans le corrigé, et le total atteint bien 20. Dans la série CMD150 et dans trois autres missions, ces mêmes questions ne portent aucun point : les points annoncés à l'élève disparaissent du barème. Un élève qui rédige le courriel de CMD150-09 voit « 8 pt » sur sa feuille, mais la note est calculée sur 9 points dont ces 8 ne font pas partie.

**Conséquences.** La note affichée et celle remontée au suivi CPro portent sur un dénominateur que l'élève ne connaît pas ; les travaux de rédaction, qui sont souvent les plus formateurs, ne pèsent rien tant qu'ils ne sont pas notés à la main.

**Rien n'a été modifié** : le poids de chaque question est un choix pédagogique. Deux options :
1. donner aux questions manuelles leurs points dans le corrigé, comme dans la série CEL-LOG — les missions retrouvent le barème annoncé, et le professeur note la rédaction dans l'onglet Corrections ;
2. retirer les points affichés sur ces questions dans l'énoncé, pour que l'élève ne compte pas des points qui n'existent pas.

La première option rétablit le barème sur 20 pour CMD150-01 ; les autres missions resteraient sur 15 à 19 et demanderaient un ajustement au cas par cas.

## #38 — Deux vocabulaires de compétences sur la même mission (à arbitrer)

**Constat.** Sur la série CMD150, l'élève voit les codes `AGO-P2`, `FDM-REG`, `LOG-ANC-B1`, `OTM-C1` — un référentiel interne — alors que le corrigé de la même mission porte les codes officiels du référentiel (`C1.6.1`, `C3.4.1`, `C3.4.2`…), et que ce sont ces derniers qui alimentent le portfolio CPro. Même mission, deux vocabulaires : celui qui est affiché n'est pas celui qui est enregistré.

La série CEL-LOG n'a pas ce problème : elle affiche directement les codes du référentiel.

**Rien n'a été modifié.** Remplacer les codes affichés par ceux du corrigé rendrait l'affichage cohérent avec le suivi, mais c'est votre métadonnée. Les codes officiels sont déjà présents dans les corrigés : la correspondance ne demande aucun travail d'analyse, seulement votre accord.

## #39 — Boutons « Ouvrir à côté » parasites dans le catalogue des exercices (corrigé)

**Constat.** Le module de fenêtres de documents proposait « 🪟 Ouvrir à côté » sur des blocs du **catalogue**, qui ne sont pas des documents. Mesure sur un catalogue fraîchement chargé : **3 boutons parasites**, dont un inséré dans le titre de la carte CMD150-08, qui s'affichait « Facturer la prestation livrée🪟 Ouvrir à côté ».

Ce n'est pas qu'un défaut d'affichage : la fenêtre **déplace** le bloc au lieu de le copier. Cliquer ce bouton retirait la carte du catalogue. C'est ce qui s'est produit pendant la recette : la carte CMD150-08 disparue, le compteur du scénario affichait « Étape 9 sur 8 », et la mission ne s'ouvrait plus.

**Cause.** Les listes d'exclusion de `fenetres-docs.js` écartaient `#sheet`, `header`, `nav`, mais pas `#catalog` pour les blocs ancêtres.

**Correction.** `#catalog` ajouté aux deux listes d'exclusion (`pickable` et `blocFromHead`).

**Vérifié** : 0 bouton parasite sur un catalogue rechargé, CMD150-08 s'ouvre normalement, le compteur affiche « Étape 8 sur 9 », et les fenêtres de documents à l'intérieur d'une mission fonctionnent toujours (ouverture, déplacement, réduction, plein écran, fermeture).

## #40 — ~~Dix-neuf missions ne remontent aucune compétence au portfolio~~ · CONSTAT ERRONÉ, CORRIGÉ

**Ce constat était faux et est retiré.** Il reposait sur une lecture incomplète : j'avais cherché la compétence uniquement dans le corrigé (`answer_key.*.competence`). La fonction `cel__cpro_auto` la cherche à **trois niveaux successifs** :

1. la compétence portée par l'entrée du corrigé ;
2. à défaut, celle portée par la **question de l'énoncé** (`steps[].questions[].competence`) ;
3. à défaut, l'unique compétence de la mission, si `content.competences` n'en contient qu'une.

La contre-vérification de Nova est confirmée en tous points, par simulation de la fonction sur les 69 missions publiées puis par un essai complet en base :

- **13 missions CEL-LOG** sur les 19 incriminées produisent bien des propositions avec des codes du référentiel. CEL-LOG-60 propose bien C3.2.4.
- **3 produisent des propositions avec des codes internes** : CMD150-02, CMD150-08 (AGO-P2) et ECO-CONTRAT-01 (ECODROIT).
- **3 seulement ne produisent aucune compétence** : CEL-LOG-01, PORT-ATL-01 et PORT-ATL-02.

Les trois autres missions de ma liste (PORT-WMS-*) et PORTFOLIO n'ont pas de corrigé du tout : les activités 3D sont notées par un autre chemin et PORTFOLIO n'est pas un exercice. Elles n'avaient rien à faire dans ce constat.

Le constat qui subsiste, beaucoup plus étroit, est renuméroté **#42** ci-dessous.

## #41 — Dix-huit productions écrites pèsent zéro dans le barème

**Constat.** Étendu au catalogue entier, le défaut décrit en #37 touche **12 missions et 18 questions**. Deux missions s'ajoutent à la liste établie précédemment : PORT-ATL-01 et PORT-ATL-02, qui portent chacune deux productions écrites à poids nul, pour un barème s'arrêtant à 6 et 8 points.

Le bloc « Ma correction » se comporte correctement : une question notée à la main affiche « à corriger par le professeur », jamais un zéro ni une réponse fausse. Le défaut est ailleurs : la question ne pèse rien dans le total.

Proposition chiffrée, migration lisible et effet sur les copies existantes : `rc9/BAREMES-PROPOSITION.md`. **Non appliquée.**

## #42 — Trois missions ne peuvent proposer aucune compétence, six en proposent hors référentiel

Vérifié en simulant `cel__cpro_auto` sur les 69 missions publiées avec une copie parfaite, puis confirmé par un essai réel de bout en bout sur CEL-LOG-69 avec un élève fictif.

**Aucune proposition possible — 3 missions** : CEL-LOG-01, PORT-ATL-01, PORT-ATL-02. Leur corrigé compte pourtant 8, 8 et 10 entrées : le travail est noté, mais rien ne peut alimenter le suivi de compétences.

**Propositions hors référentiel — 6 missions** : les codes enregistrés dans `cel_evaluations` ne sont soumis à aucune contrainte de format.

| Mission | Codes proposés |
|---|---|
| CAP-BUS-27 | « Accueillir », « Gérer un aléa », « Informer » (libellés libres) |
| CMD150-02, CMD150-08 | AGO-P2 |
| CMD150-09 | AGO-P2 **et** C3.4.1 |
| ECO-CONTRAT-01 | ECODROIT |
| RH-ACCUEIL-01 | AGO-P3 **et** C3.4.1 |

Ces codes entrent bien dans la table des évaluations ; ils ne sont écartés qu'au moment de l'affichage, par le filtre `gatl__cpro_codes`, qui ne retient que la forme `C1.4.1`. Le travail de l'élève est donc enregistré sous une étiquette que le portfolio ne saura jamais montrer.

**Toutes les propositions sous le seuil — 3 missions** : CEL-LOG-56, DST-02 et DST-03. Chaque compétence y est portée par trop peu de questions ou de points pour franchir le seuil de preuves (2 questions et 3 points). Pour un devoir sur table, c'est défendable ; encore faut-il le savoir.

**Rien n'a été modifié** : rattacher une compétence à une question est un choix pédagogique.


## #43 — Les migrations 24 et 25 rendaient quatre pages inutilisables sur gatl-dev

**Défaut introduit par moi, et que mes propres essais n'avaient pas vu**, parce que le portail RC9 passe toujours la version.

En ajoutant un paramètre facultatif, les migrations 24 et 25 n'ont pas remplacé les fonctions : elles en ont créé une **seconde version à côté**. PostgREST ne peut plus choisir entre les deux quand l'appel omet `p_version`, et répond **HTTP 300 Multiple Choices**.

Mesuré sur gatl-dev, en envoyant exactement les paramètres de chaque page :

| Appelant | Appel | Résultat |
|---|---|---|
| activites-gatl.html | `cel_load_attempt` sans version | **HTTP 300** |
| cap-bus-ligne-27.html | `cel_load_attempt` sans version | **HTTP 300** |
| pedagogie/portfolio.js | `cel_load_attempt` sans version | **HTTP 300** |
| monde 3D (entrepot.html) | `cel_load_attempt` sans version | **HTTP 300** |
| plateforme-eleves.html (RC9) | `cel_load_attempt` avec version | OK |
| corrections.js (avant RC9) | `gatl_s_correction` sans version | **HTTP 300** |
| corrections.js (RC9) | `gatl_s_correction` avec version | OK |

**La production n'est pas touchée.** Les pages publiées à la racine du dépôt interrogent gatl-pilote (`vcrodgslfonzcwfoaqsg`), qui n'a reçu ni la migration 24 ni la 25 ; seules les pages de `recette-rc8/` interrogent gatl-dev (`bknuhbaitmtmtvkfeyxf`). Je n'ai pas inspecté gatl-pilote, conformément à la consigne.

**Correctif** : `rc9/migrations/20261223_26_surcharges_ambigues_A_VALIDER.sql`, qui supprime les deux anciennes surcharges. Il contient deux `drop function` et **attend votre accord**. La demande de confirmation n'a pas pu s'afficher lors de ma tentative, donc rien n'a été exécuté.

**Écart corrigé au passage.** La `gatl_s_correction` créée par la migration 25 était retombée à `search_path = public`, alors que l'originale est durcie à `search_path = ''`. Pour une fonction `security definer`, c'est une protection en moins contre le détournement du chemin de recherche. Recréée avec le chemin vide le 23/12 à 21 h (migration 25b), comportement et droits revérifiés inchangés.

**Vérifications faites avant la suppression** : zéro dépendance bloquante, zéro déclencheur, zéro vue, zéro politique RLS, aucun appelant interne au schéma ; droits des fonctions conservées identiques aux originales (EXECUTE pour anon et authenticated, propriétaire postgres, security definer). Retour arrière exécutable écrit à partir de `pg_get_functiondef` relevé avant suppression.

**Leçon à retenir pour les migrations suivantes** : ajouter un paramètre à une fonction appelée par PostgREST n'est jamais une addition neutre. Soit on remplace la fonction (drop + create), soit on donne un nom différent à la nouvelle.

## #44 — « Ma correction » affichait la copie la plus récente, pas celle de la version ouverte

**Constat.** `gatl_s_correction(p_token, p_mission)` sélectionnait la copie remise la plus récente (`order by submitted_at desc limit 1`), sans tenir compte de la version demandée. Quand un même élève a remis la version 1 puis la version 2, l'ouverture de la copie de version 1 affichait le corrigé, les réponses et la date de remise **de la version 2**.

La note affichée, elle, restait correcte : elle vient du tableau de bord, où chaque copie porte la sienne.

**Vérifié avant correction**, sur un élève fictif ayant remis les deux versions de CMD150-09 : la copie de version 1 affichait « s'y ajoutent 8 points pour les réponses rédigées », qui est le barème de la version 2.

**Corrigé** par la migration 25 (paramètre de version) et par le passage de la version depuis le portail. **Vérifié après correction** : chaque copie affiche ses propres réponses, sa propre note et son propre barème.


---

# À traiter pour la suite — environnement 3D

**Ordre de priorité proposé, à valider avant tout développement.** Rien n'est commencé.

| Rang | Point | Pourquoi ce rang |
|---|---|---|
| 1 | #45 · personnage bloqué devant les fourches | c'est un blocage : l'élève ne peut plus avancer. Un défaut qui arrête l'exercice passe avant tout le reste |
| 2 | #48 · chargement et déchargement du camion | c'est le cœur de l'activité logistique, et la partie la plus jouée par les élèves |
| 3 | #46 · cheminements et passages piétons | améliore la lisibilité et sert la sécurité, mais n'empêche rien aujourd'hui |
| 4 | #47 · comportement aux croisements | dépend de #45 et #46 : à traiter une fois la géométrie et le blocage réglés |
| 5 | #49 · fluidité et conduite sur un vrai Chromebook | mesure finale, qui doit porter sur la version corrigée, sinon elle est à refaire |

Deux remarques sur cet ordre. **#45 et #46 se tiennent** : corriger le blocage sur une géométrie que les cheminements vont modifier obligerait à le reprendre. Si vous préférez les traiter ensemble, cela se défend. Et **#49 ne peut pas être fait par moi** : il demande la machine des élèves.

Inscrites à la demande d'Alix le 23/12. **Développement non commencé.**

## #45 — Le personnage reste bloqué au passage d'un chariot

**Ce que montre la capture, décrit par Alix** : le personnage à pied se trouve juste devant les fourches d'un chariot, dans l'entrepôt, et il était bloqué pendant le passage de l'engin.

**Ce que la capture ne dit pas**, et Alix le souligne : à quelle phase du mouvement le blocage survient. Une image fixe ne distingue pas l'approche de l'engin, le moment du croisement et le dégagement après passage. Or ce sont trois défauts différents, avec trois causes possibles : une zone d'évitement qui se referme trop tôt, une collision qui ne se résout pas pendant le croisement, ou un état de blocage qui ne se libère pas une fois l'engin parti.

**Donc : reproduire plusieurs approches avant de corriger quoi que ce soit.** Au minimum le personnage immobile que l'engin dépasse, le personnage qui avance vers l'engin de face, le personnage qui traverse perpendiculairement devant les fourches, et l'engin qui s'arrête au contact. Filmer chaque cas plutôt que le constater une fois : c'est la seule façon de savoir laquelle des trois causes est en jeu, et de vérifier ensuite que la correction les traite toutes.

Piste à vérifier, sans l'avoir instrumentée : le personnage et l'engin partagent vraisemblablement le même volume d'évitement, et le personnage n'a pas de trajectoire de contournement quand l'engin occupe son couloir. La position « juste devant les fourches » est cohérente avec un volume d'évitement attaché à la caisse de l'engin plutôt qu'à ses fourches, qui dépassent devant.

## #46 — Cheminements et passages piétons lisibles aux croisements utiles

Ajouter au sol des cheminements piétons et des passages marqués, aux croisements qui le méritent — quais, allées de racks, sortie du magasin — et pas partout, pour que le marquage garde son sens. L'objectif est pédagogique autant que visuel : l'élève doit voir où un piéton a le droit de passer et où il n'a rien à faire.

## #47 — Comportement des piétons et des engins à ces croisements

Une fois les cheminements posés, vérifier ce que font réellement les piétons et les engins quand ils s'y rencontrent : qui ralentit, qui cède, que se passe-t-il quand les deux arrivent en même temps. À tester croisement par croisement, et non en moyenne sur une scène : c'est précisément aux points de conflit que le comportement compte.

Lien avec #45 : la correction du blocage et la pose des cheminements se tiennent. Les traiter ensemble évitera de régler le blocage sur une géométrie que les cheminements vont changer.


## #48 — Chargement et déchargement du camion

À reprendre dans le cadre des points 3D. Le quai a été joué jusqu'au bilan noté pendant la recette, chargement et déchargement, avec 17/20 à chaque fois et un barème détaillé. Ce qui reste à examiner tient donc moins au fonctionnement qu'à la fluidité et au réalisme du geste, à vérifier avec vous avant toute modification.

## #49 — Fluidité et conduite sur un vrai Chromebook

**Non testable ici, et je ne peux pas le simuler.** Le rendu logiciel de cet environnement tourne à 1 ou 2 images par seconde, et le pas de temps du monde 3D est borné : la conduite longue d'un engin y est impossible, l'avance réelle étant d'environ 13 centimètres par seconde. Toutes mes mesures d'affichage ont porté sur des fenêtres de 1366×768 et 1280×800 dans un navigateur de bureau, ce qui est une simulation de résolution et non un essai sur la machine des élèves.

À faire sur un Chromebook réel, après les corrections : fluidité de la conduite, réponse du pavé tactile, échelle d'affichage, et lisibilité des bandeaux de consigne.
