# Correction documentaire avant publication sur le site de test

Ce document isole ce qui doit être corrigé dans les rapports déjà publiés sur `main`, pour relecture avant toute fusion. Il ne contient aucune réponse attendue.

## 1. Le constat erroné des dix-neuf missions

**Publié sur `main` :** « Dix-neuf missions ne remontent aucune compétence au portfolio » (anomalie #40, et section 3 de `AUDIT-CATALOGUE.md`).

**C'est faux.** La compétence est lue à trois niveaux successifs par `cel__cpro_auto` : l'entrée du corrigé, puis **la question de l'énoncé**, puis l'unique compétence de la mission. Je n'avais regardé que le premier.

**Corrigé sur la branche :** l'anomalie #40 est barrée et explicitée, une anomalie #42 exacte la remplace, et la section 3 de l'audit est réécrite autour de la chaîne réellement vérifiée. Sur les 19 missions incriminées : 13 produisent des codes du référentiel, 3 des codes internes, 3 seulement ne produisent rien — CEL-LOG-01, PORT-ATL-01 et PORT-ATL-02.

## 1 bis. Trois choses différentes, que les rapports publiés confondaient

Le constat erroné venait aussi d'un vocabulaire flou. Une compétence peut se trouver dans trois états sans rapport entre eux, et aucun des trois ne veut dire « acquise ».

| État | Où il vit | Ce qu'il veut dire | Qui le produit |
|---|---|---|---|
| **Compétence travaillée** | `content.competences`, affichée sous le titre de la mission | la mission annonce qu'elle fait travailler cette compétence | l'auteur de la mission |
| **Proposition automatique** | calculée à la remise, enregistrée rattachée à **la copie** | les seuils de preuves sont franchis : au moins 2 questions objectivables et 3 points | la remise de l'élève |
| **Validation professeur** | enregistrée rattachée à **l'élève et à la classe** | le professeur a décidé d'un niveau | vous seule |

Deux conséquences à écrire noir sur blanc dans les rapports :

- Une mission peut **annoncer** une compétence sans jamais pouvoir en **proposer** : c'est le cas de CEL-LOG-01, PORT-ATL-01 et PORT-ATL-02.
- Une réponse rédigée ne produit **jamais** de preuve, même bien notée. Vérifié : après avoir rendu à une rédaction ses 8 points, la compétence reste « à évaluer par le professeur ».

Une quatrième condition existe encore : une validation n'est visible par l'élève que si la visibilité du portfolio est ouverte pour sa classe.

## 2. Les trois catégories à ne plus confondre

L'audit publié parle de « 12 missions dont les points affichés divergent du calcul ». C'est inexact : deux d'entre elles n'affichent aucun point. Les trois situations sont distinctes.

| Catégorie | Définition | Missions | Effet pour l'élève |
|---|---|---|---|
| **A · Points affichés différents du barème appliqué** | l'énoncé annonce des points, le corrigé en applique d'autres | 10 : CMD150-01, 02, 03, 04, 06, 07, 09, ECO-CONTRAT-01, LOG-INV-01, RH-ACCUEIL-01 | il compte des points qui n'existent pas, ou en gagne sans le savoir |
| **B · Questions manuelles à zéro point** | le corrigé marque la question « notée à la main » sans lui donner de poids | 18 questions sur 12 missions — les 10 ci-dessus plus PORT-ATL-01 et PORT-ATL-02 | sa rédaction ne pèse rien dans le total automatique |
| **C · Missions sans barème affiché** | la mission a des questions, mais aucune ne porte de points dans l'énoncé | **18** : CAP-BUS-27, CEL-LOG-01, CEL-LOG-02, CEL-LOG-49 à 57, PORT-ATL-01, PORT-ATL-02, PORT-CEL-LOG-02, PORT-INV-RECEPTION-01, PORT-INV-STOCK-02, PORT-INV-EXPEDITION-03 | rien ne lui est promis ; le barème n'apparaît qu'après correction |
| **D · Missions sans aucune question** | la mission ne contient aucune question dans son énoncé : l'évaluation se joue ailleurs (3D, portfolio) | 5 : PORTFOLIO, PORT-WMS-BONUS-OEIL, PORT-WMS-CONDUITE-1, PORT-WMS-DEFI-RISQUES, PORT-WMS-ENGIN-1 | normal pour ces activités ; à ne pas confondre avec la catégorie C |

Détail de la catégorie B, relevé en base sur les versions 1, pour que le total de 18 soit vérifiable : CMD150-01 ×1, CMD150-02 ×1, CMD150-03 ×1, CMD150-04 ×1, CMD150-06 ×3, CMD150-07 ×1, CMD150-09 ×2, ECO-CONTRAT-01 ×2, LOG-INV-01 ×1, PORT-ATL-01 ×2, PORT-ATL-02 ×2, RH-ACCUEIL-01 ×1.

Les catégories se recoupent : PORT-ATL-01 et PORT-ATL-02 relèvent de **B et C**, jamais de A. CMD150-05 et CMD150-08 ne relèvent d'aucune : leurs points affichés correspondent au calcul.

**Rectification du 23/12 au soir.** Une première version de ce document annonçait 16 missions en catégorie C alors que sa propre liste en comptait 18. Recompté en base sur les versions 1 : **18**, et non 16. La liste était juste, le total faux. Le recomptage a aussi fait apparaître une quatrième catégorie, les 5 missions sans aucune question, qu'il ne faut pas ajouter aux 18.

Décompte de contrôle sur les 69 missions publiées en version 1 : 46 affichent des points (dont 10 en catégorie A), 18 ont des questions sans points, 5 n'ont aucune question. Total 69.

## 3. La recommandation de publier une version 2 doit être nuancée

**Publié sur `main` :** « la bonne manœuvre est de publier une version 2 : les copies remises restent rattachées à la version 1 » (`BAREMES-PROPOSITION.md`, section 4).

**Incomplet.** L'essai du 23/12 au soir montre que créer et publier une version 2 ne suffit pas : dès que l'affectation d'une classe bascule, l'élève **ne voit plus** sa copie précédente ni sa note publiée, et le catalogue lui propose de recommencer l'exercice. Les données restent intactes en base, mais l'accès est perdu.

**À écrire désormais :** la version 2 n'est une manœuvre sûre **qu'accompagnée du correctif d'accès** (migrations 24, 25 et 26, plus la liste des copies précédentes côté élève), testé sur gatl-dev et décrit dans le compte rendu d'essai de la branche de travail. Sans ce correctif, ne pas basculer une classe qui a des copies remises.

## 3 bis. Un constat publié qui était faux, lui aussi

**Publié sur `main` :** « `gatl_s_correction` relit le corrigé de la version de la copie ».

**C'est faux.** La fonction retenait la copie remise **la plus récente**, sans tenir compte de la version demandée. Quand un même élève avait remis la version 1 puis la version 2, l'ouverture de la copie de version 1 affichait le corrigé, les réponses et la date de remise de la version 2. Seule la note restait juste, parce qu'elle vient d'ailleurs.

Corrigé depuis, par l'ajout d'un paramètre de version à la fonction. Le correctif lui-même et son relevé d'anomalie détaillé vivent sur la branche de travail `audit/rc9-cpro-baremes-20261223`, avec les migrations : ils ne font pas partie de cette correction documentaire, qui se limite à retirer de `main` une affirmation fausse. Le numéro d'anomalie correspondant sera introduit sur `main` en même temps que le correctif.

## 4. Ce qui ne change pas

Les constats suivants, publiés, restent exacts après contre-vérification : le barème réel vit dans le corrigé ; une entrée de corrigé sans `points` compte pour 1 ; les scores enregistrés ne sont jamais recalculés ; les codes hors référentiel entrent en base sans contrainte de format et sont écartés seulement à l'affichage.

## 5. Proposition

Ces corrections sont rassemblées, et elles seules, sur la branche `doc/rc9-correction-audit`, issue de `main` : quatre fichiers Markdown, aucun fichier de code, aucun conflit de fusion. Les correctifs de code et les migrations restent sur `audit/rc9-cpro-baremes-20261223`. Je ne fusionne rien sur `main` sans votre accord. Elle ne contient que la correction documentaire — anomalies #40 et #42, section 3 de l'audit, catégories A à D, nuances sur la version 2 et sur la relecture du corrigé — et peut donc partir seule.
