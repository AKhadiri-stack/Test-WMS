# Barèmes des douze missions concernées — diagnostic et proposition

**Rien n'est appliqué.** La migration correspondante est écrite et lisible : `rc9/migrations/20261223_22_points_redactions_PROPOSEE.sql`, avec son retour arrière. Elle attend votre relecture.

## 1. Ce qui se passe aujourd'hui

Le barème réel d'une mission vit dans son corrigé. La fonction de notation compte, pour chaque entrée du corrigé, `points` si la clé existe, **1 sinon**. Trois situations se présentent :

| Situation | Nombre de questions | Effet |
|---|---|---|
| Question automatique avec ses points | la majorité | correcte |
| **Production écrite notée à la main, `points: 0`** | **11** | les points annoncés à l'élève n'existent pas dans le barème |
| Question d'imprévu présente au corrigé mais absente de l'énoncé | 7 | des points comptent sans avoir été annoncés |

Comparaison par mission, barème réellement appliqué obtenu en appelant la fonction de notation sur une copie vide :

| Mission | Annoncé | Appliqué | Rédactions à 0 | Imprévus non annoncés |
|---|---|---|---|---|
| CMD150-01 | 20 | 14 | 1 (6 pts) | — |
| CMD150-02 | 18 | 13 | 1 (5 pts) | — |
| CMD150-03 | 16 | 13 | 1 (5 pts) | 1 (2 pts) |
| CMD150-04 | 19 | 14 | 1 (5 pts) | — |
| CMD150-05 | 15 | 15 | — | — |
| CMD150-06 | 15 | 10 | 1 (5 pts) | 2 (0 pt) |
| CMD150-07 | 14 | 15 | 1 (3 pts) | 2 (4 pts) |
| CMD150-08 | 14 | 14 | — | — |
| CMD150-09 | 17 | 9 | 1 (8 pts) | 1 (0 pt) |
| ECO-CONTRAT-01 | 16 | 8 | 2 (8 pts) | — |
| LOG-INV-01 | 12 | 8 | 1 (4 pts) | — |
| RH-ACCUEIL-01 | 13 | 8 | 1 (5 pts) | — |

## 2. Une rédaction en attente est-elle présentée comme fausse ?

**Non, et c'est déjà correct.** Dans le bloc « Ma correction », une question notée à la main affiche « à corriger par le professeur », sur fond neutre, jamais sur le fond des réponses fausses, et l'en-tête précise : « Les réponses rédigées sont notées par ton professeur : sa note finale peut différer. »

**Mais elle reçoit silencieusement un poids nul.** Le total automatique affiché à l'élève se calcule sur un dénominateur d'où la rédaction est absente : un élève de CMD150-09 lit un total sur 9 alors que sa feuille annonce 17 points, dont 8 pour le courriel qu'il vient d'écrire. C'est ce point-là qu'il faut corriger.

## 3. Proposition en deux temps

### Temps 1 — mécanique, sans aucune décision pédagogique

Recopier dans le corrigé le nombre de points que l'énoncé annonce déjà, pour les 11 productions écrites. Aucun poids n'est inventé : les valeurs viennent de vos énoncés.

Effet : CMD150-01 retrouve exactement **20**. Les autres missions montent sans atteindre 20 :

| Mission | Après le temps 1 | Écart à 20 |
|---|---|---|
| CMD150-01 | 20 | — |
| CMD150-04 | 19 | −1 |
| CMD150-02, CMD150-03, CMD150-07 | 18 | −2 |
| CMD150-09 | 17 | −3 |
| ECO-CONTRAT-01 | 16 | −4 |
| CMD150-05, CMD150-06 | 15 | −5 |
| CMD150-08 | 14 | −6 |
| RH-ACCUEIL-01 | 13 | −7 |
| LOG-INV-01 | 12 | −8 |

### Temps 2 — là où votre décision est nécessaire

Deux voies, et elles peuvent se combiner mission par mission.

**Voie A — ramener à 20.** Pour les écarts de 1 ou 2 points, une seule question suffit, et la plus défendable est celle qui porte le cœur du travail :

| Mission | Suggestion | Justification |
|---|---|---|
| CMD150-04 | +1 sur les réserves à inscrire sur la lettre de voiture | c'est l'acte professionnel qui engage l'entreprise |
| CMD150-02 | +1 sur le tableau des prestations, +1 sur le message d'accompagnement | le calcul et sa transmission au client |
| CMD150-03 | +2 sur le besoin net | c'est le calcul dont dépend toute la chaîne |
| CMD150-07 | +2 sur le coût de revient du transport | seule question qui demande un raisonnement complet |
| CMD150-09 | +1 sur chacun des trois calculs de l'avoir | répartition neutre, aucun déplacement d'accent |

Pour les écarts de 4 à 8 points (CMD150-05, 06, 08, ECO-CONTRAT-01, LOG-INV-01, RH-ACCUEIL-01), remonter à 20 demanderait de doubler le poids de plusieurs questions, ce qui revient à réécrire votre barème. Je ne propose pas de répartition : ce serait décider à votre place.

**Voie B — assumer une échelle propre et l'annoncer.** LOG-INV-01 tient en deux étapes et RH-ACCUEIL-01 en trois : une note sur 12 ou sur 13 est honnête, à condition que l'élève et vous la lisiez comme telle. Dans ce cas, l'affichage doit porter l'échelle réelle, et le suivi CPro raisonne déjà en proportion.

## 4. Effet sur les copies déjà enregistrées

Vérifié dans le code et dans les deux bases :

- **Le score enregistré n'est pas recalculé.** Seule `cel_submit_attempt` appelle le calcul automatique, au moment de la remise. Toutes les autres fonctions lisent la valeur stockée. Changer un barème ne touche donc aucune note déjà enregistrée.
- **L'affichage de « Ma correction » est recalculé à la lecture, et cette affirmation était incomplète.** Elle disait que `gatl_s_correction` relit le corrigé de la version sur laquelle la copie a été remise (`x.version = t.mission_version`). C'est vrai de la **mission** relue, mais pas de la **copie** choisie, et la nuance change tout.

  *Comportement initial, mesuré le 23/12 au soir :* la fonction sélectionnait la copie remise **la plus récente** de l'élève sur cette mission, sans tenir compte de la version demandée (`order by submitted_at desc limit 1`). Elle relisait ensuite, fidèlement, le corrigé de la version de *cette* copie-là. Tant qu'un élève n'avait qu'une seule copie remise par mission, le résultat était juste et l'affirmation passait pour exacte. Dès qu'un même élève avait remis la version 1 puis la version 2, l'ouverture de la copie de version 1 affichait le corrigé, les réponses et la date de remise de la version 2.

  *Après correctif, testé sur gatl-dev :* la fonction accepte un paramètre de version facultatif et sélectionne la copie de cette version-là. Vérifié sur un élève fictif ayant remis les deux versions de CMD150-09 : la copie de version 1 affiche ses propres réponses, sa note de 7/9 et un barème sur 9 ; celle de version 2 affiche les siennes, 14/17 et un barème sur 17. Sans paramètre, le comportement d'origine est conservé.

  *Ce qui n'a jamais été faux :* la note affichée. Elle vient du tableau de bord, où chaque copie porte la sienne, et elle est restée correcte y compris avant le correctif.

  Le correctif n'est pas fusionné sur `main` : il vit sur la branche de travail avec ses migrations. Tant qu'il ne l'est pas, ne basculez aucune classe ayant des copies remises.
- **Les missions concernées n'existaient qu'en version 1 au moment de cet audit.** Elles sont dix, et non douze — voir la section 2 de `AUDIT-CATALOGUE.md` pour le décompte corrigé. Le mécanisme de versions était alors en place sans avoir jamais servi ; il a depuis été exercé sur gatl-dev lors de la recette.

**Conséquence pratique.** Cette phrase annonçait qu'« une seule copie fictive existe sur gatl-dev, la modification peut s'y appliquer en place sans précaution ». Elle est retirée : elle était fausse sur le fond et dangereuse comme consigne.

Fausse, parce que le décompte a changé depuis et changera encore — gatl-dev portait 20 copies au 23/12 au soir, dont plusieurs notées. Dangereuse, parce qu'un nombre de copies faible ne justifie jamais de modifier une version en place : il suffit qu'une copie existe pour que son barème change sous elle, et une copie fictive de recette compte autant qu'une vraie pour juger du bon fonctionnement. La règle est la même sur les deux bases : **on ne modifie jamais une version existante, on en crée une nouvelle**. C'est ce que fait la migration 27. Sur la base de production, **27 copies remises attendent d'être notées** (aucune note n'est encore saisie). Y appliquer le changement en place modifierait l'affichage de leur correction. La bonne manœuvre y est donc de **publier une version 2** des missions : les copies remises restent rattachées à la version 1 et gardent le barème sous lequel elles ont été faites, les suivantes bénéficient du barème corrigé.

> **Réserve ajoutée le 23/12 au soir, après essai réel.** Cette manœuvre est incomplète en l'état. Publier une version 2 ne suffit pas : dès que l'affectation d'une classe bascule sur la nouvelle version, l'élève **ne voit plus** sa copie précédente ni sa note publiée, et le catalogue lui propose de recommencer l'exercice. Les données restent intactes en base, mais l'accès est perdu. Un correctif a été écrit et testé sur gatl-dev ; il n'est pas encore fusionné. **Tant qu'il ne l'est pas, ne basculez aucune classe ayant des copies remises.** Voir `CORRECTION-DOCUMENTAIRE.md`, section 3. Le compte rendu détaillé de l'essai de versionnement reste sur la branche de travail tant que les correctifs de code ne sont pas fusionnés.

Aucun recalcul automatique n'est proposé, ni sur l'une ni sur l'autre base.

## 5. Répartition des copies en production

| Mission | Copies | Remises | Notes saisies |
|---|---|---|---|
| CMD150-01 | 10 | 6 | 0 |
| CMD150-02 | 4 | 2 | 0 |
| CMD150-03 | 3 | 1 | 0 |
| CMD150-04 | 5 | 2 | 0 |
| CMD150-05 | 1 | 1 | 0 |
| CMD150-06 | 3 | 2 | 0 |
| CMD150-07 | 3 | 2 | 0 |
| CMD150-08 | 3 | 3 | 0 |
| CMD150-09 | 5 | 2 | 0 |
| ECO-CONTRAT-01 | 6 | 4 | 0 |
| RH-ACCUEIL-01 | 3 | 2 | 0 |

Lecture seule : aucune écriture n'a été faite sur la base de production.
