# Audit de cohérence sur l'ensemble du catalogue — 23/12/2026

La cohérence de la série CMD150 ne permettait pas de conclure pour le reste. Les contrôles ci-dessous portent sur les **69 missions publiées** de gatl-dev, en lisant les énoncés et les corrigés, jamais les réponses attendues.

## 1. Familles réellement chaînées

Une seule famille déclare un scénario et un numéro d'étape : **CMD150**, neuf missions numérotées 1 à 9, sans trou ni doublon. Aucune autre famille ne porte ces champs. Les suites qui en ont l'apparence — PORT-INV-RECEPTION-01, PORT-INV-STOCK-02, PORT-INV-EXPEDITION-03 — ne sont pas déclarées comme une chaîne : rien dans les données ne relie la troisième à la première. Ce n'est pas forcément un défaut, mais c'est à savoir si vous comptez les faire jouer dans l'ordre.

## 2. Barème annoncé contre barème appliqué — **section corrigée le 23/12 au soir**

Cette section annonçait 16 missions sans points affichés et 12 missions aux points divergents. Les deux chiffres étaient faux, et ils mélangeaient des situations différentes. Recompté en base sur les versions 1 des 69 missions publiées.

| Catégorie | Définition | Nombre | Ce que voit l'élève |
|---|---|---|---|
| **A · Points affichés différents du corrigé** | l'énoncé annonce des points, le corrigé en applique d'autres | **10** | il compte des points qui n'existent pas, ou en gagne sans le savoir |
| **B · Questions manuelles à zéro point** | le corrigé marque la question « notée à la main » sans lui donner de poids | **18 questions sur 12 missions** | sa rédaction ne pèse rien dans le total automatique |
| **C · Missions sans barème affiché** | la mission a des questions, mais aucune ne porte de points dans l'énoncé | **18** | rien ne lui est promis ; le barème n'apparaît qu'après correction |
| **D · Missions sans aucune question** | aucune question dans l'énoncé : l'évaluation se joue ailleurs (3D, portfolio) | **5** | normal pour ces activités |

Catégorie A, les 10 missions : CMD150-01, CMD150-02, CMD150-03, CMD150-04, CMD150-06, CMD150-07, CMD150-09, ECO-CONTRAT-01, LOG-INV-01, RH-ACCUEIL-01.

Catégorie C, les 18 missions : CAP-BUS-27, CEL-LOG-01, CEL-LOG-02, CEL-LOG-49 à CEL-LOG-57, PORT-ATL-01, PORT-ATL-02, PORT-CEL-LOG-02, PORT-INV-RECEPTION-01, PORT-INV-STOCK-02, PORT-INV-EXPEDITION-03.

Catégorie D, les 5 missions : PORTFOLIO, PORT-WMS-BONUS-OEIL, PORT-WMS-CONDUITE-1, PORT-WMS-DEFI-RISQUES, PORT-WMS-ENGIN-1.

**Le cas des deux PORT-ATL, que la version précédente de cette section rangeait à tort avec les autres.** PORT-ATL-01 et PORT-ATL-02 relèvent des catégories **B et C**, et **jamais de A** : elles n'affichent aucun point, donc aucun point affiché ne peut diverger du corrigé. Leur défaut est d'un autre ordre — chacune porte deux productions écrites à poids nul, pour un barème automatique s'arrêtant à 6 et 8 points. C'est pourquoi elles appellent un choix pédagogique et non une simple remise en cohérence : il n'y a rien à rétablir, il y a un barème à décider. La proposition chiffrée et les choix à trancher sont préparés sur la branche de travail `audit/rc9-cpro-baremes-20261223` ; ils ne font pas partie de cette correction documentaire.

CMD150-05 et CMD150-08 ne relèvent d'aucune catégorie : leurs points affichés correspondent au calcul.

Décompte de contrôle : 46 missions affichent des points (dont les 10 de la catégorie A), 18 ont des questions sans points, 5 n'ont aucune question. Total 69.

Le détail chiffré figure dans `rc9/BAREMES-PROPOSITION.md`. Les sept questions qui demandent un choix pédagogique sont préparées sur la branche de travail.

## 3. Alimentation du portfolio de compétences — **section corrigée le 23/12 au soir**

> La première version de cette section affirmait que dix-neuf missions ne remontaient aucune compétence. **C'était faux.** Je n'avais cherché la compétence que dans le corrigé ; la fonction la cherche aussi dans la question de l'énoncé, puis dans l'unique compétence de la mission. La contre-vérification de Nova est confirmée. Le détail de l'erreur est consigné en anomalie #40.

### La chaîne réelle, vérifiée de bout en bout

Essai complet sur gatl-dev avec un élève fictif, mission CEL-LOG-69 — dont le corrigé ne porte **aucune** compétence :

| Étape | Mécanisme | Résultat observé |
|---|---|---|
| 1. Compétence annoncée | `content.competences`, affichée à l'élève | deux codes annoncés |
| 2. Compétence pouvant donner une proposition | `cel__cpro_auto` : corrigé → question de l'énoncé → compétence unique | C1.6.1 et C3.3.1 identifiées **par les questions de l'énoncé** |
| 3. Seuils de preuves | ≥ 2 questions objectivables **et** ≥ 3 points ; les réponses notées à la main sont exclues des preuves | C1.6.1 : 3 questions, 14 points → retenue. C3.3.1 : 1 question, 2 points, 1 rédaction → écartée, avec le motif « Preuves insuffisantes… À évaluer par le professeur » |
| 4. Proposition enregistrée | ligne dans `cel_evaluations`, `source = auto`, rattachée à **la copie** | une seule ligne : C1.6.1, niveau 1, commentaire « à valider par le professeur » |
| 5. Position validée | `gatl_t_cpro_set` écrit une ligne rattachée à **l'élève et à la classe** | grille professeur : C1.6.1 niveau 2, suggestion automatique 1 conservée à côté |
| 6. Visible par l'élève | `gatl_cpro_mine`, conditionné par `visible_eleves` de la classe | **aucune ligne pour la classe 2GATL-DEV** : le réglage n'existe pas, donc l'élève ne voit rien |

Deux conséquences à retenir :

- **Une proposition automatique n'est pas une compétence acquise.** Elle est rattachée à une copie, porte la mention « à valider par le professeur », et n'entre dans aucun portfolio tant que le professeur n'a pas enregistré une position.
- **Le niveau proposé est calculé sur le score brut**, avant la courbe d'adoucissement : `cel__cpro_auto` est appelée avant `gatl__adoucir`. Un élève peut donc voir une note adoucie et une proposition de niveau fondée sur le résultat brut.

### Ce qui reste à traiter

Après correction, trois cas seulement posent problème, détaillés en anomalie #42 : trois missions sans aucune proposition possible, six produisant des codes hors référentiel qui entrent en base mais ne s'afficheront jamais, et trois dont toutes les propositions restent sous le seuil de preuves.

Sur 69 missions publiées : 57 produisent au moins un code du référentiel, 8 n'en produisent aucun — dont 5 pour une raison légitime — et 84 propositions sont enregistrables au total.

## 4. Divergence des sources de compétences sur CMD150

Trois sources décrivent les compétences d'une mission CMD150 : les codes internes affichés, les codes officiels portés par les questions du corrigé, et la table de correspondance au niveau de la mission. Les deux sources officielles ne coïncident **que sur CMD150-04**.

| Mission | Codes communs | Dans le corrigé seul | Dans la table seule |
|---|---|---|---|
| CMD150-01 | 2 | 1 | 0 |
| CMD150-02 | 0 | 0 | 2 |
| CMD150-03 | 1 | 2 | 1 |
| CMD150-04 | 2 | 0 | 0 |
| CMD150-05 | 1 | 2 | 1 |
| CMD150-06 | 1 | 4 | 1 |
| CMD150-07 | 2 | 2 | 0 |
| CMD150-08 | 0 | 0 | 1 |
| CMD150-09 | 1 | 0 | 1 |

Les écarts sont des compléments plutôt que des contradictions : une source ajoute ce que l'autre ignore. Mais **un code déclaré dans la table sans être porté par une question ne sera jamais enregistré**. CMD150-06 annonce ainsi C2.2.1 sans qu'aucune question ne l'atteste.

Par ailleurs, les codes internes affichés à l'élève (AGO-P2, FDM-REG, LOG-ANC-B1, OTM-C1…) **n'ont d'intitulé nulle part** : ni dans le dépôt, ni dans la base. Un élève lit un code qui ne lui dit rien.

La condition posée — afficher les codes officiels *si la correspondance est vérifiée* — n'est donc pas remplie. La migration `rc9/migrations/20261223_23_codes_officiels_cmd150_PROPOSEE.sql` est écrite mais **non appliquée** : elle ajouterait l'union des deux sources officielles aux compétences affichées, en conservant les codes internes. Elle ne règle pas le fond, qui est de décider quelle question atteste quoi.

## Annexe — requête de contrôle

```sql
select m.id
from public.cel_missions m
where m.status = 'published'
  and (select count(*) from jsonb_each(m.answer_key) e
        where jsonb_typeof(e.value) = 'object') > 0
  and (select count(*) from jsonb_each(m.answer_key) e
        where jsonb_typeof(e.value) = 'object' and e.value ? 'competence') = 0
order by 1;
```
