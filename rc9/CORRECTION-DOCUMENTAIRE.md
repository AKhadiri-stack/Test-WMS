# Correction documentaire avant publication sur le site de test

Ce document isole ce qui doit être corrigé dans les rapports déjà publiés sur `main`, pour relecture avant toute fusion. Il ne contient aucune réponse attendue.

## 1. Le constat erroné des dix-neuf missions

**Publié sur `main` :** « Dix-neuf missions ne remontent aucune compétence au portfolio » (anomalie #40, et section 3 de `AUDIT-CATALOGUE.md`).

**C'est faux.** La compétence est lue à trois niveaux successifs par `cel__cpro_auto` : l'entrée du corrigé, puis **la question de l'énoncé**, puis l'unique compétence de la mission. Je n'avais regardé que le premier.

**Corrigé sur la branche :** l'anomalie #40 est barrée et explicitée, une anomalie #42 exacte la remplace, et la section 3 de l'audit est réécrite autour de la chaîne réellement vérifiée. Sur les 19 missions incriminées : 13 produisent des codes du référentiel, 3 des codes internes, 3 seulement ne produisent rien — CEL-LOG-01, PORT-ATL-01 et PORT-ATL-02.

## 2. Les trois catégories à ne plus confondre

L'audit publié parle de « 12 missions dont les points affichés divergent du calcul ». C'est inexact : deux d'entre elles n'affichent aucun point. Les trois situations sont distinctes.

| Catégorie | Définition | Missions | Effet pour l'élève |
|---|---|---|---|
| **A · Points affichés différents du barème appliqué** | l'énoncé annonce des points, le corrigé en applique d'autres | 10 : CMD150-01, 02, 03, 04, 06, 07, 09, ECO-CONTRAT-01, LOG-INV-01, RH-ACCUEIL-01 | il compte des points qui n'existent pas, ou en gagne sans le savoir |
| **B · Questions manuelles à zéro point** | le corrigé marque la question « notée à la main » sans lui donner de poids | 18 questions sur 12 missions — les 10 ci-dessus plus PORT-ATL-01 et PORT-ATL-02 | sa rédaction ne pèse rien dans le total automatique |
| **C · Missions sans barème affiché** | la mission a des questions, mais aucune ne porte de points dans l'énoncé | **18** : CAP-BUS-27, CEL-LOG-01, CEL-LOG-02, CEL-LOG-49 à 57, PORT-ATL-01, PORT-ATL-02, PORT-CEL-LOG-02, PORT-INV-RECEPTION-01, PORT-INV-STOCK-02, PORT-INV-EXPEDITION-03 | rien ne lui est promis ; le barème n'apparaît qu'après correction |
| **D · Missions sans aucune question** | la mission ne contient aucune question dans son énoncé : l'évaluation se joue ailleurs (3D, portfolio) | 5 : PORTFOLIO, PORT-WMS-BONUS-OEIL, PORT-WMS-CONDUITE-1, PORT-WMS-DEFI-RISQUES, PORT-WMS-ENGIN-1 | normal pour ces activités ; à ne pas confondre avec la catégorie C |

Les catégories se recoupent : PORT-ATL-01 et PORT-ATL-02 relèvent de **B et C**, jamais de A. CMD150-05 et CMD150-08 ne relèvent d'aucune : leurs points affichés correspondent au calcul.

**Rectification du 23/12 au soir.** Une première version de ce document annonçait 16 missions en catégorie C alors que sa propre liste en comptait 18. Recompté en base sur les versions 1 : **18**, et non 16. La liste était juste, le total faux. Le recomptage a aussi fait apparaître une cinquième catégorie, les 5 missions sans aucune question, qu'il ne faut pas ajouter aux 18.

Décompte de contrôle sur les 69 missions publiées en version 1 : 46 affichent des points (dont 10 en catégorie A), 18 ont des questions sans points, 5 n'ont aucune question. Total 69.

## 3. La recommandation de publier une version 2 doit être nuancée

**Publié sur `main` :** « la bonne manœuvre est de publier une version 2 : les copies remises restent rattachées à la version 1 » (`BAREMES-PROPOSITION.md`, section 4).

**Incomplet.** L'essai du 23/12 au soir montre que créer et publier une version 2 ne suffit pas : dès que l'affectation d'une classe bascule, l'élève **ne voit plus** sa copie précédente ni sa note publiée, et le catalogue lui propose de recommencer l'exercice. Les données restent intactes en base, mais l'accès est perdu.

**À écrire désormais :** la version 2 n'est une manœuvre sûre **qu'accompagnée du correctif d'accès** (migration 24 et liste des copies précédentes côté élève), testé sur gatl-dev et décrit dans `VERSIONNEMENT-ESSAI.md`. Sans ce correctif, ne pas basculer une classe qui a des copies remises.

## 4. Ce qui ne change pas

Les constats suivants, publiés, restent exacts après contre-vérification : le barème réel vit dans le corrigé ; une entrée de corrigé sans `points` compte pour 1 ; les scores enregistrés ne sont jamais recalculés ; `gatl_s_correction` relit le corrigé de la version de la copie ; les codes hors référentiel entrent en base sans contrainte de format et sont écartés seulement à l'affichage.

## 5. Proposition

Ces corrections sont prêtes sur la branche `audit/rc9-cpro-baremes-20261223`. Je ne fusionne rien sur `main` sans votre accord. Si vous préférez, je peux n'y porter que la correction documentaire — anomalies #40 et #42, section 3 de l'audit, catégories A/B/C, nuance sur la version 2 — en laissant les correctifs de code sur la branche jusqu'à votre validation.
