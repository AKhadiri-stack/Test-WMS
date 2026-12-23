# Grille de correction PORT-ATL — usage professeur

À relire avant publication. **Non appliquée aux missions.** Barèmes identiques à la grille élève ; ce document ajoute ce que l'élève n'a pas à lire.

## Principes

**Les critères de fond se notent par donnée.** Une donnée exacte vaut sa part. Une donnée fausse ou absente ne fait perdre que sa part. Pas de jugement global.

**Les critères de forme se notent en trois niveaux** : utilisable (1) · compréhensible mais à améliorer (0,5) · inutilisable (0).

**Les critères intermédiaires à 2 ou 3 points** gardent les paliers : atteint, partiellement atteint pour la moitié arrondie au point supérieur, non atteint à 0. « Partiellement atteint » ne veut pas dire approximatif : une information fausse est un critère non atteint.

**Au plus deux demi-points par mission**, un par rédaction : les notes de mission tombent toujours sur ,0 ou ,5.

## Répartition et nature des critères

| Rédaction | Critère | Nature | Points | Mode |
|---|---|---|---|---|
| `reserve` (7) | Faits exacts **[essentiel]** | fond | 4 | 4 données |
| | Deux réserves distinctes | fond | 2 | paliers |
| | Formulation professionnelle | forme | 1 | trois niveaux |
| `v4_cloture` (7) | Opérations restituées | fond | 3 | paliers |
| | Anomalies signalées **[essentiel]** | fond | 3 | une par anomalie de la situation |
| | Lisible et utile | forme | 1 | trois niveaux |
| `message` (6) | Information complète **[essentiel]** | fond | 3 | 3 données |
| | Demande explicite | fond | 2 | paliers |
| | Ton et concision | forme | 1 | trois niveaux |
| `v4_avis` (6) | Éléments exacts **[essentiel]** | fond | 3 | 3 données |
| | Conditions reprises | fond | 2 | 2 données |
| | Forme de confirmation | forme | 1 | trois niveaux |

Part du fond : 85 %, 85 %, 83 %, 83 %.

## Données essentielles et signalement

| Rédaction | Données essentielles |
|---|---|
| `reserve` | les faits de chaque réserve · la livraison correctement désignée · aucun élément visible omis |
| `v4_cloture` | chaque anomalie constatée dans la situation |
| `message` | les faits nécessaires au responsable · la date ou le délai · la conséquence pour le responsable |
| `v4_avis` | la référence · la quantité · la date |

**Chaque donnée essentielle fausse ou absente déclenche un signalement qui la nomme.** Le signalement ne retire aucun point : il vous oblige à nommer la donnée dans le commentaire de la copie.

**L'étiquette « essentiel » ne modifie jamais la note.** Seuls les poids et l'évaluation des données la modifient.

## Ajustement quand le document est inexploitable

Aucun plafond automatique. Si la note de la grille ne vous paraît pas représentative, vous l'ajustez à deux conditions : rester entre 0 et le barème de la rédaction, et écrire la raison dans le commentaire. Le total de la mission reste sur 20, et le barème lu par l'élève reste vrai.

À réserver aux documents réellement inexploitables. Sinon la grille perd son sens.

## Comportement vérifié sur cinq copies fictives

Script : `rc9/tests/comparaison-grilles-port-atl.py`. Partie automatique supposée entièrement juste.

| Copie | PORT-ATL-01 | PORT-ATL-02 | Signalements |
|---|---|---|---|
| A · erreur mineure de forme | 19 / 20 | 19 / 20 | 0 |
| B · une donnée essentielle fausse par rédaction | 16 / 20 | 18 / 20 | nommés |
| C · réponse partiellement complète | 13,5 / 20 | 15 / 20 | nommés |
| D · données essentielles fausses, reste juste | 13 / 20 | 14 / 20 | nommés |
| E · fond juste, forme négligée | 17 / 20 | 17 / 20 | 0 |

La copie E dépasse la copie D de 4 et 3 points : le fond prime sur la forme, ce qui était l'objectif. Dans la grille actuelle, les deux étaient à égalité.

**Avec une partie automatique fausse**, les mêmes copies tombent à 7 et 6 pour D, 11 et 9 pour E : l'écart se maintient et la note devient discriminante dans le bas du barème.

## Points restés ouverts

- Le demi-point sur la forme adoucit le tout ou rien essayé précédemment. La copie A y regagne 1 point par rapport à cette version. À confirmer sur copies réelles.
- Le rattachement de ces rédactions au référentiel reste une décision distincte. Une rédaction ne produit de toute façon jamais de preuve automatique pour le portfolio.
- La présentation — mise en page, formules d'appel — n'est pas évaluée.
