# RC9 · Procédure de déploiement et de retour arrière

> Aucune étape de ce document n'a été exécutée en production. Chaque étape vers gatl-pilote ou vers les pages élèves publiques exige l'accord explicite d'Alix, après la contre-vérification par ChatGPT.

## 0. Avant toute chose
1. Noter le commit en ligne : `git rev-parse origin/main`. Créer la branche `sauvegarde/avant-rc9-AAAAMMJJ` sur ce commit.
2. Sauvegarder gatl-pilote :
   - structure : liste des fonctions avec leur définition (même requête que `sauvegarde/gatl-dev-structure-20261219.json`, sur le projet `vcrodgslfonzcwfoaqsg`) ;
   - données : export des tables `cel_attempts`, `cel_attempt_snapshots`, `cel_grades`, `cel_grade_history`, `cel_evaluations` et `gatl_platform.assignments`, conservé **hors du dépôt public** (données nominatives).
3. Choisir un créneau hors des heures élèves : soir de semaine après 18 h, ou week-end.

## 1. Base gatl-pilote (dans cet ordre)
| Ordre | Migration | Effet | Vérification après |
|---|---|---|---|
| 1 | `20261219_02_fusion_brouillons_meme_eleve.sql` | Supprime la perte de brouillon avec deux onglets ou deux appareils | Avec un élève fictif : deux sauvegardes à partir de la même révision → les deux réponses sont présentes |
| 2 | `20261219_01_portfolio_appreciations.sql` | Appréciations du portfolio par trimestre | Un appel anonyme renvoie 401 ; un appel professeur renvoie `[]` |
| 3 | `20261219_03_reponse_courte_cel_log_57.sql` | CEL-LOG-57 : 100 caractères | La question `pourquoi` a `maxLength = 100` |
| 4 | `20261219_04_notation_partielle.sql` | Réussites partielles | Rejouer les 16 cas du rapport (requête `select public.cel__score_item(...)`) |
| 5 | `20261219_05_portfolio_trimestres.sql` | Dates des trimestres sur le serveur | Écriture puis relecture par le professeur |
| 6 | `20261219_06_cpro_preuves_copies_papier.sql` | Bilan CPro : évaluations du professeur et copies papier | Une note papier avec compétences apparaît en `evaluation:prof` |
| 7 | `20261219_07_origine_copie_papier.sql` | Origine « copie papier » | `based_on = 'copie papier'` après enregistrement |
| 8 | `20261219_08_capr_jeux_de_role.sql` | Module CAP R « Jeux de rôle au volant » | Le module apparaît dans Résultats CAP R |
| 9 | `20261219_09_resultats_modules_entrainement.sql` | Résultats des modules d'entraînement sur le serveur | Un module terminé avec une session élève apparaît dans l'historique et le CPro |
| 10 | `20261219_10_enrichissement_lot3.sql` (+ explications des corrigés depuis la sauvegarde privée) | Objectifs, indices, aides | Les indices s'affichent sous chaque étape |

État de gatl-pilote : la migration 02 y est appliquée depuis le 19/12/2026 à 03 h 31 ; les autres non.

Les fonctions `gatl_t_cpro_preuves`, `gatl_t_historique_2026` et `gatl_s_portfolio_historique` existent seulement dans gatl-dev. Leur migration vers la production est à préparer à part : elles lisent `gatl_sync.historique_eleves_2026`, qui n'existe pas en production.

## 2. Pages
1. Copier les fichiers modifiés de `recette-rc8/` vers les pages de production, ou publier un dossier `rc9/` dédié.
2. Remplacer l'adresse et la clé publique de gatl-dev par celles de gatl-pilote. Ne jamais publier de clé secrète.
3. Vérifier depuis les adresses envoyées aux élèves : connexion, catalogue, sauvegarde, remise, réception côté professeur, collage bloqué, horaires, impression.

## 3. Retour arrière
- **Pages** : `git revert <commits RC9>`, ou remettre `main` sur `sauvegarde/avant-rc9-AAAAMMJJ` puis pousser. GitHub Pages republie en 1 à 2 minutes.
- **Chaque migration a son script d'annulation dans `migrations/retour-arriere/`** (`annuler-01` à `annuler-10`).
- **Migration 02** : réappliquer l'ancienne définition, c'est-à-dire remplacer la condition par `if coalesce(p_base_rev, 0) < t.rev and t.last_saved_by is distinct from s.id then`. Aucune donnée n'est modifiée par cette migration.
- **Migration 01** : `drop function public.gatl_t_portfolio_appreciation_set(uuid,text,text,jsonb); drop function public.gatl_t_portfolio_appreciations(uuid); drop table public.gatl_portfolio_appreciations;`. **Attention : cela supprime les appréciations saisies.** Les exporter avant.
- **Migration 03** : retirer `maxLength` de la question `pourquoi` de CEL-LOG-57.
- **Copies d'élèves abîmées** : `cel_t_restore_snapshot(p_attempt, p_snapshot)` depuis l'espace professeur.

## 4. Nettoyage de la base de test après la recette
- Supprimer les ouvertures exceptionnelles n° 28 et 29 (`gatl_t_access_exception_delete`) si elles n'ont pas déjà expiré.
- Les copies de recette des élèves fictifs peuvent être conservées. Elles sont identifiées « Recette RC9 ».
