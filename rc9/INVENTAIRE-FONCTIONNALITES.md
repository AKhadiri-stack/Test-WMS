# Inventaire des fonctionnalités · RC9 lot 1 (19/12/2026)

État : ✅ testé dans ce lot · ☑ présent, testé lors de recettes antérieures (RC8) · ⏳ présent, non retesté dans ce lot · ❌ absent

## Plateforme professeur (`recette-rc8/plateforme-professeur.html`, tableau de bord unique)
| Fonction | État |
|---|---|
| Connexion professeur protégée par le serveur ; tableau de bord livré depuis la base avec contrôle d'empreinte | ⏳ (mot de passe : essai humain) |
| Barre latérale : catalogue, ouvertures et fermetures, suivi en direct, copies, notes, bilan des notes, codes | ⏳ |
| Conduite de séance (55 min) et portfolios fictifs | ☑ |
| Bilan CPro : vue classe, vue élève, vue par scénario, correspondances, import des bilans du plateau 3D, export CSV, impression | ⏳ (logique ✅ avec données réelles) |
| **Portfolio d'un élève** : activités, CPro par activité, évaluée / estimée, bilan et appréciation du trimestre, portfolio rédigé par l'élève, impression / PDF | ✅ |
| Classement en direct | ⏳ |
| Résultats CAP R (espace séparé), exercices CAP R | ✅ séparation côté serveur |
| Atelier du professeur, entrepôt 3D, magasin 3D, barèmes et CPro automatiques | ⏳ |
| Notes : saisie, modification, historique, publication | ✅ (côté serveur) |
| Ouverture exceptionnelle des horaires, élève par élève | ✅ |
| Remplacement d'un code élève (ancien code et sessions invalidés) | ✅ |
| Planning hebdomadaire (emploi du temps en base) et « Ma progression » (36 semaines, statuts, préparation des séances, semaine prochaine) | ☑ données vérifiées ; affichage ⏳ |
| Devoirs sur table : correction automatique (existant : barème, réponses saisies, validation) | ⏳ |
| **Copies papier (RC9)** : photos et PDF multipages, lecture automatique expérimentale, corrigé et explications, proposition de points justifiée, statut de lecture, note sur 20 et CPro | ✅ (interface et serveur) ; lecture automatique ⏳ |
| Alertes : collage, ajout soudain de texte, sorties d'onglet | ⏳ |

## Plateforme élève (`recette-rc8/plateforme-eleves.html`)
| Fonction | État |
|---|---|
| Connexion par code individuel | ✅ |
| Catalogue limité aux activités attribuées ; CAP R / GATL séparés | ✅ |
| Horaires 8 h 30–18 h, week-ends, vacances (serveur et page) | ✅ |
| Sauvegarde automatique, reprise, fusion de deux onglets | ✅ (fusion corrigée) |
| Remise unique, refus des modifications après remise | ✅ |
| Réponses courtes limitées à 40 caractères | ✅ |
| Collage bloqué dans les réponses | ☑ exercices ; ⚠ autorisé dans le portfolio |
| Mon portfolio (profil, compétences, missions, stages, traces historiques, PDF) | ✅ |
| Mes mémos, Mes documents | ⏳ |
| Classement en direct | ⏳ |
| « Ma progression » | ⏳ |
| Rendu Chromebook (1366×768, simulé) | ✅ sans débordement |
| Réponses partielles valorisées (ordre, choix multiples, calculs) | ✅ |

## Environnement 3D
| Fonction | État |
|---|---|
| Magasin 3D (plateau technique) : visite, préparation de commande, gestes de manutention | ⏳ |
| Entrepôt 3D (V44) : missions, engins, multijoueur, sons | ⏳ |
| Démarche des personnages (croisement, torsion, glissement) | ✅ simulation |
| Collisions du magasin (collègues, obstacles, faible cadence) | ✅ mesurées |
| Entrepôt : prise de poste guidée, consigne permanente, Aide, Bloqué ? | ☑ |
| Entrepôt : allègement sur Chromebook (150 m) | ✅ |
| Collisions de l'entrepôt, chargement automatique, palettes | ⏳ |

## Modules autonomes
| Fonction | État |
|---|---|
| 21 modules d'entraînement entrepôt (`modules-entrepot/`) | ⏳ ; carte des tournées ✅ ; **résultats envoyés au serveur** ✅ |
| Documents flottants (ouvrir à côté, déplacer, redimensionner, plein écran) | ✅ |
| 5 modules CAP R conducteur de bus (`modules-capr/`), dont « Jeux de rôle au volant » (RC9) | ✅ nouveau module testé de bout en bout ; ☑ les 4 autres |
| Liens internes de toute la recette | ✅ 539 vérifiés |
