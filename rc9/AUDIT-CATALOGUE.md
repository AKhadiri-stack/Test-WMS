# Audit de cohérence sur l'ensemble du catalogue — 23/12/2026

La cohérence de la série CMD150 ne permettait pas de conclure pour le reste. Les contrôles ci-dessous portent sur les **69 missions publiées** de gatl-dev, en lisant les énoncés et les corrigés, jamais les réponses attendues.

## 1. Familles réellement chaînées

Une seule famille déclare un scénario et un numéro d'étape : **CMD150**, neuf missions numérotées 1 à 9, sans trou ni doublon. Aucune autre famille ne porte ces champs. Les suites qui en ont l'apparence — PORT-INV-RECEPTION-01, PORT-INV-STOCK-02, PORT-INV-EXPEDITION-03 — ne sont pas déclarées comme une chaîne : rien dans les données ne relie la troisième à la première. Ce n'est pas forcément un défaut, mais c'est à savoir si vous comptez les faire jouer dans l'ordre.

## 2. Barème annoncé contre barème appliqué

Trois conventions coexistent dans le catalogue :

| Convention | Missions | Ce que voit l'élève |
|---|---|---|
| Aucun point sur les questions, corrigé sur 20 | 16 (CEL-LOG-01, 02, 49 à 57, PORT-CEL-LOG-02, les trois PORT-INV, CAP-BUS-27) | aucun point affiché ; la note tombe sur 20 |
| Points affichés et identiques au corrigé | la majorité des CEL-LOG récents | cohérent |
| **Points affichés différents du corrigé** | **12** | l'élève compte des points qui n'existent pas |

Le troisième groupe est celui traité dans `rc9/BAREMES-PROPOSITION.md`. Deux missions s'ajoutent à la liste établie plus tôt : **PORT-ATL-01** et **PORT-ATL-02**, qui portent chacune deux productions écrites à poids nul. Elles n'affichent aucun point, donc rien n'est promis à l'élève ; mais leur barème s'arrête à 6 et 8 points.

Au total sur le catalogue : **18 productions écrites pèsent zéro**, réparties sur 12 missions.

## 3. Alimentation du portfolio de compétences

C'est le résultat le plus lourd de cet audit.

| Constat | Nombre |
|---|---|
| Missions publiées | 69 |
| Sans corrigé du tout | 5 |
| **Corrigé présent, mais aucune compétence rattachée à aucune question** | **19** |

Ces dix-neuf missions ne remonteront **jamais** la moindre compétence au portfolio, quel que soit le travail de l'élève. On y trouve notamment CEL-LOG-01, CEL-LOG-58 à 65, CEL-LOG-69 à 73, CMD150-02, CMD150-08, ECO-CONTRAT-01 et les deux PORT-ATL.

C'est une incohérence d'un autre ordre que celle de la série CMD150 : il ne s'agit pas de deux vocabulaires concurrents, mais de l'absence pure et simple de rattachement. Un élève peut réussir CEL-LOG-60 (tri et valorisation des déchets) sans que C3.2.4 n'apparaisse nulle part dans son suivi.

**Rien n'a été modifié.** Rattacher une compétence à une question est un choix pédagogique : c'est décider ce que la question atteste. La liste complète des dix-neuf missions est reproductible par la requête donnée en annexe de ce fichier.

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
