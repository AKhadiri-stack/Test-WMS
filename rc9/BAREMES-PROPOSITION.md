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
- **L'affichage de « Ma correction » est recalculé à la lecture.** `gatl_s_correction` relit le corrigé — mais celui de **la version de la mission sur laquelle la copie a été remise** (`x.version = t.mission_version`).
- **Les douze missions n'existent qu'en version 1.** Le mécanisme de versions est en place mais n'a jamais servi.

**Conséquence pratique.** Sur gatl-dev, une seule copie fictive existe sur ces missions : la modification peut s'y appliquer en place sans précaution. Sur la base de production, **27 copies remises attendent d'être notées** (aucune note n'est encore saisie). Y appliquer le changement en place modifierait l'affichage de leur correction. La bonne manœuvre y est donc de **publier une version 2** des missions : les copies remises restent rattachées à la version 1 et gardent le barème sous lequel elles ont été faites, les suivantes bénéficient du barème corrigé.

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


---

# Complément du 23/12 au soir

## Les sept questions que la migration 22 ne couvre pas

Le contrôle confirme 18 questions marquées pour correction manuelle à zéro point, sur 12 missions. La migration 22 en traite 11 : celles dont l'énoncé annonce déjà des points. Les sept autres se répartissent en deux cas, et **aucun barème n'est inventé ici**.

### Trois entrées d'imprévu, absentes de l'énoncé

| Mission | Entrée | Type | Situation |
|---|---|---|---|
| CMD150-06 | e1 | nombre | imprévu « écart de stock » |
| CMD150-06 | e2 | texte | imprévu « écart de stock » |
| CMD150-09 | e1 | texte | imprévu « client mécontent du retard » |

Elles portent `points: 0` **explicitement**, et non une absence de points : elles n'ajoutent donc rien au barème et ne promettent rien à l'élève. Techniquement, c'est cohérent. Pédagogiquement, l'élève joue l'imprévu sans savoir s'il compte. Deux voies : les déclarer non notées dans l'énoncé, ou leur donner un poids — et alors l'annoncer.

À noter : les autres imprévus de la série, eux, **comptent sans être annoncés** — CMD150-03 e1 vaut 2 points, CMD150-07 e1 et e2 valent 3 et 1 point. L'élève gagne là des points dont il n'a jamais vu la trace.

### Quatre productions écrites des missions PORT-ATL

| Mission | Question | Intitulé abrégé |
|---|---|---|
| PORT-ATL-01 | reserve | rédiger deux réserves factuelles |
| PORT-ATL-01 | v4_cloture | rédiger le compte rendu |
| PORT-ATL-02 | message | message au responsable |
| PORT-ATL-02 | v4_avis | confirmation de la deuxième commande |

Ces missions n'affichent aucun point : rien n'est promis à l'élève, donc rien à rétablir mécaniquement. Mais leur barème s'arrête à 6 et 8 points alors que la rédaction en est le cœur. Leur donner un poids suppose de décider ce que vaut chaque production : c'est votre décision, et la migration 22 ne la prend pas.

## Ce que voient l'élève et le professeur, avant et après correction

Vérifié de bout en bout sur gatl-dev avec un élève fictif, de la remise à l'affichage.

| Moment | Vue élève | Vue professeur |
|---|---|---|
| Après remise, avant notation | carte « Voir ma copie », aucune note | détail par question avec le score automatique, l'indicateur `manual`, aucune note |
| Dans « Ma correction » | « Total automatique : 0 / 20. Les réponses rédigées sont notées par ton professeur : sa note finale peut différer. » puis, par question, « 0 / 6 », « 0 / 2 », « 0 / 4 », « 0 / 4 » et **« à corriger par le professeur »** pour la rédaction | — |
| Note saisie, non publiée | rien de nouveau | note visible, historique alimenté |
| Note publiée | « Note publiée · 3/20 · <commentaire> » sur la carte | idem |

**Une réponse en attente n'est jamais présentée comme fausse** : elle porte la mention « à corriger par le professeur » sur fond neutre, distincte des réponses à zéro. **La note provisoire est distinguée de la note finale** par la phrase d'en-tête. Ces deux points sont corrects en l'état.

Une réserve d'ergonomie : le total automatique vit dans la copie, la note publiée vit sur la carte du catalogue. L'élève doit regarder à deux endroits, et peut lire « 0 / 20 » dans sa correction alors que sa note est 3/20.

## Courbe d'adoucissement et conversion

`gatl__adoucir` remplace le score par `barème × (réussite)^0,7`, arrondi au demi-point et plafonné au barème ; le score brut est conservé dans `brut`. Deux conséquences vérifiées :

- La courbe s'applique **après** le calcul des compétences : `cel__cpro_auto` reçoit le score brut. Un élève peut donc voir une note adoucie et un niveau de compétence fondé sur le résultat non adouci.
- Il n'existe **aucune conversion automatique sur 20**. Le barème est celui du corrigé, et la note finale du professeur porte le `max` qu'il saisit — 20 par défaut dans `gatl_t_grade_set`. Une mission notée sur 14 reste sur 14 tant que le professeur ne saisit pas autre chose.

## Remontée des compétences lors d'une correction manuelle

Vérifié : attribuer une note avec `cel_t_grade` **ne crée aucune position de compétence**. Les propositions automatiques restent rattachées à la copie, inchangées. Seules deux voies alimentent le portfolio : `gatl_t_grade_set` avec ses `p_competences`, ou `gatl_t_cpro_set` directement. Corriger une rédaction à la main ne fait donc rien remonter, sauf démarche explicite du professeur.


---

# Complément du 23/12, 20 h — ce que la migration traite, et ce qui reste à décider

## Ce que la migration 22 traite : 11 questions sur 18

Elle recopie dans le corrigé les points que l'énoncé annonce déjà. Aucun poids n'est inventé.

| Mission | Question | Points rendus |
|---|---|---|
| CMD150-01 | q5 · courriel de confirmation | 6 |
| CMD150-02 | q7 · message d'accompagnement du devis | 5 |
| CMD150-03 | q8 · courriel de commande | 5 |
| CMD150-04 | q5 · réserves sur la lettre de voiture | 5 |
| CMD150-06 | q6 · message au service client | 5 |
| CMD150-07 | q2 · justification du choix de véhicule | 3 |
| CMD150-09 | q5 · courriel de réponse au client | 8 |
| ECO-CONTRAT-01 | q4 · obligations employeur et salarié | 3 |
| ECO-CONTRAT-01 | q6 · raisonnement juridique | 5 |
| LOG-INV-01 | q4 · causes d'écart et action corrective | 4 |
| RH-ACCUEIL-01 | q5 · courriel de bienvenue | 5 |

**Essai réel sur gatl-dev.** Une version 2 de CMD150-09 portant ce correctif a été créée, publiée et affectée à la classe d'essai, puis un élève fictif a fait tout le parcours.

| Contrôle | Version 1 | Version 2 d'essai |
|---|---|---|
| Barème appliqué | 9 | **17**, égal aux points annoncés |
| La rédaction q5 dans le détail | absente du barème | `8 points, notée à la main` |
| Note du professeur, publiée | — | 12 / 17 |
| Affichage élève | — | « Résultat automatique provisoire : 0 / 9 sur les réponses corrigées par la machine. S'y ajoutent 8 points pour les réponses rédigées… Barème total : 17 » puis « ✅ Note finale de ton professeur : 12 / 17 » |
| Compétence de la rédaction | — | reste « à évaluer par le professeur » : une rédaction n'est pas une preuve objectivable |

## Ce qui reste à décider : 7 questions

### Trois entrées d'imprévu, aujourd'hui à zéro point

| Mission | Entrée | Imprévu | Type |
|---|---|---|---|
| CMD150-06 | e1 | « écart de stock » | nombre |
| CMD150-06 | e2 | « écart de stock » | rédaction |
| CMD150-09 | e1 | « client mécontent du retard » | rédaction |

Elles portent `points: 0` explicitement : elles n'ajoutent rien au barème et ne promettent rien. **Proposition** : les déclarer non notées, et l'écrire dans l'énoncé — un libellé du type « Imprévu · non noté, pour s'entraîner à réagir » suffit. L'élève saurait alors à quoi s'en tenir, et le barème resterait inchangé.

**À l'inverse, trois autres imprévus comptent sans être annoncés** : CMD150-03 e1 vaut 2 points, CMD150-07 e1 et e2 valent 3 et 1 point. Là, deux voies : les annoncer dans l'énoncé, ou ramener leurs points à zéro et les déclarer non notés comme les précédents. La première me paraît meilleure : savoir réagir à un imprévu mérite des points.

### Quatre rédactions des missions PORT-ATL

| Mission | Question | Ce que l'élève produit | Barème actuel de la mission |
|---|---|---|---|
| PORT-ATL-01 | reserve | deux réserves factuelles | 6 points au total |
| PORT-ATL-01 | v4_cloture | compte rendu de clôture | |
| PORT-ATL-02 | message | message au responsable | 8 points au total |
| PORT-ATL-02 | v4_avis | confirmation de commande | |

Ces missions n'affichent aucun point : rien n'est promis, donc rien à rétablir mécaniquement. Mais la rédaction y est le cœur du travail, et elle ne pèse rien.

**Proposition, à valider** : porter chaque mission à 20 points, dont une moitié pour la partie rédigée, qui est l'objet même de ces exercices de portfolio.

| Mission | Automatique actuel | Rédactions proposées | Total |
|---|---|---|---|
| PORT-ATL-01 | 6 | reserve 7 · v4_cloture 7 | 20 |
| PORT-ATL-02 | 8 | message 6 · v4_avis 6 | 20 |

Ce découpage est le mien, pas le vôtre : il répartit à parts égales entre deux productions de même nature. Si l'une des deux vous paraît plus exigeante, dites-le et j'ajuste. Rien n'est appliqué.
