# RC8 · 17 décembre 2026 · fiches « Non enregistré en base » de l'espace professeur

Portée : `/recette-rc8/` et `gatl-dev` uniquement. `gatl-pilote` et l'ancienne plateforme n'ont pas été touchés.

## D'où vient l'étiquette

Le tableau de bord professeur (`gatl_teacher_interface`, version `rc79-dec14-v3`, empreinte vérifiée
`43676343…f17b438`) affiche « Non enregistré en base » quand l'exercice n'a pas de mission correspondante
dans `public.cel_missions` — soit aucune entrée, soit une entrée seulement locale issue du catalogue V41
embarqué dans la page.

Comparaison faite entre les 285 activités du catalogue professeur (dont 124 rattachées à une mission) et
les missions réellement présentes dans `cel_missions` sur gatl-dev.

## Résultat

| | Avant | Après |
|---|---|---|
| Fiches « Non enregistré en base » | **78** | **71** |
| dont contenu complet disponible | 7 (CMD150-03 à 09) | 0 |
| dont page V41 annoncée mais absente du dépôt | 10 (CEL-LOG-74 à 83) | 10 |
| dont aucun contenu (titre de catalogue seul) | 61 | 61 |

Les sept fiches qui disposaient d'un contenu complet ont été enregistrées (voir
`06-1712-missions-cmd150.sql`). Les 71 restantes n'ont aucun énoncé exploitable : il n'y a rien à
enregistrer, il faudrait les écrire.

## Les sept missions enregistrées

| Identifiant | Titre | Classe prévue (niveaux du contenu) | Période |
|---|---|---|---|
| CMD150-03 | Lancer l'approvisionnement chez Ordivia | 2nde GATL, 1re/Tle AGOrA, 1re/Tle Logistique | P2 |
| CMD150-04 | Réceptionner la livraison Ordivia au quai 3 | 2nde GATL, 1re/Tle Logistique | P2 |
| CMD150-05 | Ranger les ordinateurs et vérifier le stock disponible | 2nde GATL, 1re/Tle Logistique | P3 |
| CMD150-06 | Préparer et expédier la commande Numéria | 2nde GATL, 1re/Tle Logistique | P3 |
| CMD150-07 | Organiser le transport vers Cergy | 2nde GATL, 1re/Tle OTM | P3 |
| CMD150-08 | Facturer la prestation livrée | **1re et Tle AGOrA seulement** | P4 |
| CMD150-09 | Traiter la réclamation de Numéria | 2nde GATL, 1re/Tle AGOrA | P4 |

CMD150-08 ne vise pas la 2nde GATL : à n'ouvrir qu'en connaissance de cause pour 2BACGTL1 ou 2BACGTL2.

## Attributions contrôlées avant enregistrement

Les neuf lignes CMD150 existaient déjà pour **2BACGTL1**, marquées ouvertes, avec l'échéance du
26/11/2026 — échéance dépassée, donc l'accès élève restait fermé. Vérifié en base, transaction annulée :

- mission absente de la base → refus `MISSION_NON_AFFECTEE` ;
- mission enregistrée, attribution en l'état → refus `MISSION_NON_AFFECTEE` (l'enregistrement seul
  n'ouvre rien) ;
- **échéance levée** (ce que ferait une réouverture depuis le tableau de bord) → **énoncé servi
  immédiatement à toute la classe** ;
- attribution explicitement fermée → refus.

Les sept nouvelles attributions de 2BACGTL1 ont donc été passées à `unlocked = false` (anciennes valeurs
journalisées). CMD150-01 et 02 n'ont pas été modifiées. Aucune classe CAP n'a d'attribution CMD150 et les
huit attributions des modules CAPR-* restent actives : les CAP R restent séparés des 2de/1re GATL.

## Correctif de page livré avec

Les documents de CMD150-05 et CMD150-06 contiennent des repères du simulateur de la forme
`{{sim.xxx|valeur}}`. Hors simulateur 3D, les pages élèves les affichaient tels quels. `activites-gatl.html`,
`plateforme-eleves.html` et `logistique/atelier.js` remplacent désormais ces repères par leur valeur par
défaut (96 et 134). Les énoncés en base n'ont pas été modifiés.

## Les 71 fiches encore « Non enregistré en base »

| Identifiant | Titre | Classe prévue | Contenu disponible |
|---|---|---|---|
| CEL-LOG-03 | Le colis en trop et la référence voisine | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-04 | Retrouver les six bacs du service maintenance | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-05 | Ranger en mezzanine sans dépasser la hauteur | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-06 | Inventaire à l’aveugle en zone emballage | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-07 | Bloquer le mauvais numéro de lot | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-08 | Rouvrir l’allée après une intervention | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-09 | Faire passer les palettes du sol à la réserve | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-10 | Créer une adresse en double profondeur | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-11 | Quatorze bacs à rentrer après un retour atelier | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-12 | Le stock en transit compte-t-il dans l’inventaire ? | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-13 | Recompter après une rupture de lecteur | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-14 | Libérer les places du prochain lot fragile | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-15 | Préparer un inventaire ABC sous contrainte | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-16 | Fermer des adresses pendant la remise en état | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-17 | Les consommables passent sous le seuil | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-18 | Un colis de réserve ne suffit plus | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-19 | Réapprovisionner trois postes du même atelier | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-20 | Éviter le surstock du rayonnage de picking | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-21 | Tenir la ligne jusqu’à l’équipe suivante | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-22 | Planifier les cartons de remplacement du service retours | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-23 | Alerter avant que le poste de montage s’arrête | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-24 | Protéger le stock réservé à une autre ligne | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-25 | Prélever sans mélanger deux commandes | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-26 | Adapter un contenant pour la commande fragile | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-27 | Contrôler les commandes d’un salon professionnel | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-28 | Prélever en respectant la durée de vie demandée | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-29 | Grouper des prélèvements pour éviter un aller-retour | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-30 | Valider une commande avec stock réservé | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-31 | Comparer trois formats de colis par palette | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-32 | Dimensionner une expédition sur palettes homogènes | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-33 | Choisir un ordre de chargement pour trois livraisons | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-34 | Vérifier les scellés avant enlèvement | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-35 | Répartir des départs sur les créneaux restants | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-36 | Refuser une unité de charge trop haute | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-37 | Préparer une palette mixte avec du calage | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-38 | Contrôler les supports consignés à la livraison | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-39 | Préparer un enlèvement qui change de véhicule | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-40 | Établir la concordance d’un chargement multi-client | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-41 | La palette témoin revient du contrôle | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-42 | Traiter le retour de pièces présentant des défauts | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-43 | Une série passe-t-elle sous l’objectif de conformité ? | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-44 | Isoler précisément un lot rappelé | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-45 | Écarter un engin incompatible avec une prise | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-46 | Rétablir un chemin piéton après balisage | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-47 | Analyser les erreurs de scan du quai | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-48 | Réception, isolement et transmission de fin de poste | 1re Logistique (1BACLOG) | aucun — titre seul |
| CEL-LOG-74 | Tenir la fiche de stock du ruban adhésif | 2nde GATL (2BACGTL1, 2BACGTL2) | page V41 absente du dépôt |
| CEL-LOG-75 | Remplir et vérifier la lettre de voiture | 2nde GATL (2BACGTL1, 2BACGTL2) | page V41 absente du dépôt |
| CEL-LOG-76 | Cross-docking : huit palettes, trois tournées, zéro stocka | 2nde GATL (2BACGTL1, 2BACGTL2) | page V41 absente du dépôt |
| CEL-LOG-77 | Mesurer la qualité de service de la semaine | 2nde GATL (2BACGTL1, 2BACGTL2) | page V41 absente du dépôt |
| CEL-LOG-78 | Six retours clients : que faire de chaque article ? | 2nde GATL (2BACGTL1, 2BACGTL2) | page V41 absente du dépôt |
| CEL-LOG-79 | TP fil rouge · Une matinée complète au magasin | 2nde GATL (2BACGTL1, 2BACGTL2) | page V41 absente du dépôt |
| CEL-LOG-80 | Combien de palettes dans la nouvelle zone de stockage ? | 2nde GATL (2BACGTL1, 2BACGTL2) | page V41 absente du dépôt |
| CEL-LOG-81 | À quelle heure le camion arrive-t-il chez Noroît ? | 2nde GATL (2BACGTL1, 2BACGTL2) | page V41 absente du dépôt |
| CEL-LOG-82 | Quel engin et quel conducteur pour chaque tâche ? | 2nde GATL (2BACGTL1, 2BACGTL2) | page V41 absente du dépôt |
| CEL-LOG-83 | Quel transporteur coûte le moins cher ? | 2nde GATL (2BACGTL1, 2BACGTL2) | page V41 absente du dépôt |
| CEL-LOG-84 | Méthode ABC : quelles références surveiller en priorité ? | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-85 | Poids réel ou poids volumétrique : combien coûte l’envoi ? | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-86 | Le chemin le plus court pour préparer une commande | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| CEL-LOG-87 | Quand passer la commande ? Le point de commande | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| PORT-ATL-03 | Préparation de commande | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| PORT-ATL-04 | Suivi des palettes | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| PORT-ATL-05 | Atlantic Logistics | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| PORT-ATL-06 | Tournée de livraison | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| PORT-ATL-07 | Remise au transporteur | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| PORT-ATL-08 | Approvisionnement d’une ligne | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| PORT-ATL-09 | Un lot à retrouver | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| PORT-ATL-10 | Moins de déchets au poste | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| PORT-ATL-11 | Contrôle avant manutention | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| PORT-GATL-SOKOA-01 | Sokoa · Réorganiser une matinée de réception | 2nde GATL (2BACGTL1, 2BACGTL2) | aucun — titre seul |
| PORT-OTM-FLODIS-01 | Flodis · Choisir un véhicule pour un lot complet | 1re OTM, Tle OTM | aucun — titre seul |