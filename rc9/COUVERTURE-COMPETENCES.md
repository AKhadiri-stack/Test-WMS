# Couverture du référentiel — état au 23/12/2026

Calcul fait à partir du référentiel complet de `cpro-v4.js` (annexe III, arrêté du 8 janvier 2025) croisé avec deux sources : les compétences déclarées sur chaque exercice du catalogue, et la table de correspondance enregistrée dans gatl-dev pour les jeux 3D, les quiz et les modules.

**52 compétences terminales** (codes à deux niveaux, du type C1.4.1) · **42 couvertes** · **10 sans aucune activité** · **8 ne reposant que sur une seule activité**.

## Les dix compétences sans aucune activité

| Code | Intitulé | Pertinence pour une seconde GATL |
|---|---|---|
| C1.3.1 | Planifier les moyens humains et matériels nécessaires à la réception | **forte** — se traite sur documents, situation très concrète |
| C1.5.2 | Dégrouper et/ou reconditionner les produits | **forte** — geste de magasin quotidien |
| C2.1.1 | Identifier les caractéristiques des produits | **forte** — utile en début d'année |
| C3.3.3 | Évaluer les impacts de l'organisation du poste de travail | moyenne — partiellement abordée par CEL-LOG-62 (port de charges) |
| C2.3.2 | Mesurer l'impact d'un dysfonctionnement dans la ligne de production | faible — logistique industrielle, plutôt terminale |
| C3.4.3 | Contribuer à l'efficacité du service par l'animation d'une équipe | faible — encadrement, plutôt terminale |
| C4.2.3 | Circuler sur un plan incliné | demande un développement 3D (pente) |
| C4.2.6 | Respecter les prescriptions en temps de l'opération | demande un chronométrage dans le simulateur |
| C4.3.1 | Manœuvrer un engin de catégorie 1B – R489 | demande un nouvel engin dans le simulateur |
| C4.4.2 | Opérations de maintenance de premier niveau | demande une séquence 3D de fin de poste |

## Les huit compétences qui ne tiennent qu'à une seule activité

Si l'activité n'est pas faite, la compétence n'est jamais travaillée.

C1.3.2 (SEANCE-C02) · C2.2.4 (NOROIT-M3) · C3.2.4 (CEL-LOG-60) · C3.4.4 (RH-ACCUEIL-01) · C4.1.3 (CACES 1) · C4.2.1 (CONDUITE-1) · C4.2.5 (CONDUITE-2) · C4.4.3 (CEL-LOG-53)

## Trois exercices proposés, à arbitrer

Aucun n'est créé pour l'instant : le corrigé et le barème relèvent du choix pédagogique du professeur. Chacun suivrait le format AC1 → AC4 de la série CEL-LOG, sur 20 points, avec indices et documents professionnels.

**1. C1.3.1 — « Trois camions mardi matin : qui, où, avec quoi ? »**
Le planning annonce trois arrivées entre 8 h et 11 h : un camion de palettes homogènes, un camion de colis en vrac, un frigorifique. L'élève dispose de l'effectif du matin, des engins disponibles et des quais libres. Il répartit les moyens, choisit l'ordre des déchargements et justifie une contrainte (le frigorifique passe en premier). Documents : planning d'arrivée, feuille d'effectif, plan des quais, fiche des engins. Durée visée : 55 min.

**2. C1.5.2 — « Un carton de 24, des commandes de 5 »**
Une référence arrive en colis de 24 pièces ; trois commandes demandent 5, 8 et 14 pièces. L'élève calcule ce qu'il faut dégrouper, décide du reconditionnement, étiquette les nouvelles unités et met à jour la fiche de stock. Documents : fiche produit, trois bons de préparation, modèle d'étiquette, fiche de stock vierge. Durée visée : 45 min.

**3. C2.1.1 — « Lire une fiche produit avant de préparer »**
Six références aux caractéristiques différentes (fragile, lourd, périssable, dangereux, volumineux, de valeur). L'élève associe chaque caractéristique à une contrainte de préparation et à un conditionnement, puis signale la référence qui ne peut pas voyager avec les autres. Documents : six fiches produit, tableau des contraintes, extrait de procédure. Durée visée : 45 min.

**Recommandation** : commencer par le n° 2 (C1.5.2), le plus proche du geste quotidien du magasin et le plus simple à corriger, puis le n° 3 en début d'année.

Les quatre compétences de conduite non couvertes (C4.2.3, C4.2.6, C4.3.1, C4.4.2) relèvent du simulateur 3D, pas d'un exercice sur documents : elles demandent respectivement une pente, un chronométrage, un engin de catégorie 1B et une séquence de maintenance de fin de poste. À inscrire au programme de développement si le CACES fait partie des objectifs de l'année.

---

## Vérification du 23/12 au soir

La liste des dix compétences sans activité a été recoupée avec une source qui n'avait pas été examinée : les codes portés par les **corrigés** eux-mêmes (`answer_key.*.competence`), qui sont ceux qui alimentent réellement le portfolio CPro. Cette source fait apparaître 28 codes, répartis sur des missions supplémentaires (DST-01 à 04, PORT-INV-RECEPTION-01, PORT-INV-STOCK-02, PORT-INV-EXPEDITION-03, PORT-CEL-LOG-02).

**Aucun des dix codes non couverts n'y figure.** La liste tient donc après recoupement de trois sources : compétences déclarées sur les exercices, correspondances des jeux et modules, et compétences des corrigés.

## Proposition n° 1 détaillée — « Un carton de 24, des commandes de 5 » (C1.5.2)

*Rien n'est créé : ce plan est soumis à votre avis.*

**Situation.** La référence GOB-25 (gobelets carton, 25 cl) arrive du fournisseur en colis fermés de **24 pièces**. Trois commandes du jour la demandent : Atelier Nord **5**, Proliance **8**, Numéria **14**. Le magasin ne livre jamais un colis entier quand le client en demande moins : il faut dégrouper, reconditionner et tracer.

**Documents de travail.**
- DR1 · Fiche produit GOB-25 (conditionnement, code-barres du colis et de la pièce, masse).
- DR2 · Les trois bons de préparation du jour.
- DR3 · Procédure interne de dégroupage (quand ouvrir un colis, quoi réétiqueter, où ranger le reste).
- DR4 · Modèle d'étiquette d'unité reconditionnée, à remplir.
- DR5 · Fiche de stock GOB-25 vierge pour la journée.

**Déroulé en quatre temps.**
1. Lire les trois bons et calculer le besoin total, puis le nombre de colis à ouvrir.
2. Décider ce que devient le solde : combien de pièces restent après les trois préparations, et sous quelle forme elles retournent en stock.
3. Étiqueter les trois unités reconditionnées : la procédure impose une étiquette par unité, avec la référence, la quantité réelle et la date.
4. Mettre à jour la fiche de stock et signaler au chef d'équipe ce qui a changé par rapport au conditionnement d'origine.

**Ce que l'élève manipule vraiment** : une division avec reste, la distinction entre colis et pièce, et l'idée qu'une unité ouverte doit être réidentifiée sinon elle devient ingérable. Les trois quantités sont choisies pour que le besoin ne corresponde pas à un nombre entier de colis : il reste un solde, et c'est ce solde qui est le cœur de la compétence. (Les quantités exactes et leur traitement restent à fixer avec vous ; elles ne sont pas écrites ici, ce document étant publié dans le dépôt.)

**Compétence visée** : C1.5.2 « Dégrouper et/ou reconditionner les produits ». Compétences associées possibles : C1.6.1 (suivi des flux d'information) et C2.2.1 (procédure de préparation).

**Durée estimée** : 45 min. **Barème** : 20 points, à répartir par vos soins — c'est le point qui demande votre décision, de même que le sort réservé au solde, qui admet plusieurs réponses défendables selon la procédure que vous voudrez écrire dans DR3.
