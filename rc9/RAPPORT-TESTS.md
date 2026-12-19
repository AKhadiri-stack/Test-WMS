# RC9 · Lot 1 · Rapport de tests (19/12/2026, nuit)

Point de départ : `main` = `d8cb331` (RC8 finale, avec `1816261` et `d8cb331`). Sauvegarde Git : branche `sauvegarde/rc8-finale-19-12`.
Environnement : recette RC8 (GitHub Pages, dossier `recette-rc8/`) + base Supabase **gatl-dev**. **gatl-pilote n'a reçu aucune modification** (une seule lecture, pour vérifier une faille).

## Catégories de tests

| Code | Catégorie | Ce que cela prouve |
|---|---|---|
| **A** | Automatisé (script local) | Cohérence du code ou des données, sans interaction réelle |
| **N** | Navigateur sans affichage, pages servies depuis le dépôt, base gatl-dev réelle | Le parcours marche techniquement dans Chrome |
| **S** | Supabase réel (appels réseau anonymes ou élève, SQL en se faisant passer pour le professeur) | Les droits et l'enregistrement côté serveur |
| **H** | Intervention humaine nécessaire | Non testé ici, à faire en classe ou par Alix |

Élèves utilisés : **TEST-ALPHA** et **TEST-BRAVO** (classe fictive 2GATL-DEV). Leurs codes ont été remplacés pour la recette. Une ouverture exceptionnelle de 6 h leur a été posée, et à eux seuls, par la fonction prévue (`gatl_t_access_exception_add`, motif « Recette RC9 »).

## Résultats

### Sécurité et isolation des données
| Test | Cat. | Résultat |
|---|---|---|
| Visiteur anonyme → `gatl_t_portfolio_appreciations`, `gatl_t_portfolio_appreciation_set`, `gatl_t_cpro_preuves`, `gatl_t_historique_2026`, `gatl_t_grades` | S | ✅ refusé (HTTP 401, permission denied) |
| Faux jeton → `gatl_s_portfolio_historique` | S | ✅ refusé (`SESSION_INVALIDE`) |
| Schémas `gatl_sync`, `gatl_platform`, `gatl_private` (historique nominatif, corrigés) | S | ✅ aucun accès accordé aux rôles anon et authenticated |
| Fonctions professeur : contrôle de la classe (`gatl__own_class` / `cel__require_teacher`) | A+S | ✅ toutes contrôlées |
| Élève B ne voit pas le portfolio de l'élève A | N+S | ✅ |
| Élève GATL → exercice CAP R (`CAP-BUS-27`) | S | ✅ refusé (`MISSION_NON_AFFECTEE`) |
| Attributions CAP R / GATL mélangées | S | ✅ aucune ; résultats CAP R dans une table à part (`gatl_platform.capr_runs`) |
| Analyse de sécurité Supabase | S | ⚠ protection des mots de passe divulgués désactivée ; 4 fonctions sans `search_path` fixe (voir anomalies) |

### Horaires d'accès
| Test | Cat. | Résultat |
|---|---|---|
| Connexion élève un samedi à 3 h | S | ✅ refusée par le serveur (`ACCES_ELEVES_FERME`) |
| Ouverture exceptionnelle limitée à deux élèves fictifs | S | ✅ seuls ces deux élèves peuvent se connecter |
| Page entrepôt pendant les vacances | N | ✅ message « Vacances scolaires · réouverture le lundi 4 janvier 2027 à 08:30 » |

### Parcours élève, de la saisie à la note
| Test | Cat. | Résultat |
|---|---|---|
| Connexion par code individuel (page élève) | N+S | ✅ |
| Catalogue des activités autorisées | N+S | ✅ 26 éléments affichés |
| Sauvegarde d'une réponse partielle, puis reprise | S | ✅ |
| **Deux onglets ou appareils du même élève** | S | ❌ **perte de données** : l'onglet resté sur une ancienne version écrasait tout le brouillon → ✅ **corrigé** dans gatl-dev (migration 02), puis retesté : les deux réponses sont conservées |
| Remise de la copie | S | ✅ |
| Modification après remise / seconde remise | S | ✅ refusée (`COPIE_DEJA_REMISE`) / ✅ signalée « déjà remise » |
| Copie reçue côté professeur | S | ✅ statut « remis », élève identifié |
| Note 12/20, puis modifiée en 14/20 et publiée, puis relue | S | ✅ 14/20, deux versions dans l'historique |
| La note remonte dans les preuves CPro et dans l'historique (portfolio) | S | ✅ 2 preuves CPro, 1 trace |
| Aucune erreur JavaScript sur la page élève | N | ✅ |
| Pas de débordement horizontal en 1366×768 (Chromebook) | N | ✅ (rendu simulé, pas un vrai Chromebook) |

### Portfolio et CPro
| Test | Cat. | Résultat |
|---|---|---|
| Portfolio élève : ouverture, sauvegarde automatique, reprise après rechargement | N+S | ✅ |
| Portfolio élève : impression / PDF | N | ✅ |
| Portfolio élève : collage | N | ⚠ collage autorisé (portfolio non noté) : à décider |
| Portfolio professeur : activités, CPro par activité, bilan du trimestre, appréciation, impression / PDF | N (données réelles de gatl-dev) | ✅ PDF d'une page contrôlé visuellement |
| Portfolio professeur : portfolio rédigé par l'élève intégré | N+S | ✅ texte de TEST-ALPHA retrouvé |
| Compétences « évaluées » distinguées des niveaux « estimés d'après une note globale » | N | ✅ colonne « Nature des preuves » et pastilles en pointillés |
| Enregistrement de l'appréciation et des positionnements du trimestre | S | ✅ écriture puis relecture (transaction annulée) |
| **Session professeur réellement connectée dans le navigateur** | H | ⏳ **non testée** : la connexion demande votre mot de passe |
| Codes CPro des exercices / annexe III de l'arrêté du 8 janvier 2025 | A | ✅ les 50 codes utilisés existent et leurs libellés concordent ; 22 codes officiels ne sont travaillés par aucun exercice |

### Catalogue, liens, barèmes
| Test | Cat. | Résultat |
|---|---|---|
| Liens internes de la recette (539) | A | ✅ après correction de 3 liens cassés dans `test-inventaire-20261211/` |
| Corrigés : présents pour toutes les missions notées | A | ✅ 64 missions sur 64 |
| Questions sans corrigé / corrigés orphelins | A | ✅ aucune question sans corrigé ; les clés `e1`/`e2` de CMD150-03/06/07/09 sont des étapes 3D notées (pas une erreur) |
| Barème sur 20 | A | ✅ 52 missions sur 20 ; CMD150 (9 à 15 pts), ECO/RH/LOG-INV (8 pts), PORT-ATL (6 à 8 pts) : barèmes réduits à confirmer |
| Doublons | A | ⚠ « Deux colis écrasés à l'arrivée » existe deux fois (CEL-LOG-02 et PORT-CEL-LOG-02) |
| Réponses courtes limitées à 40 caractères | A+N | ✅ 5 questions courtes ; exception justifiée : CEL-LOG-57 « pourquoi » (100 car.) ; les rédactions longues sont conservées |

### Environnement 3D
| Test | Cat. | Résultat |
|---|---|---|
| Démarche : jambes croisées, torsion, glissement (magasin et entrepôt) | A (simulation à 60 images/s) | ✅ 0 image avec jambes croisées sur 7 scénarios (contre 95 dans le magasin et 170 dans l'entrepôt avant correction) |
| Jouabilité réelle, collisions, missions, chargement, performances sur Chromebook | H | ⏳ non traité dans ce lot |

## Non testé dans ce lot (à reprendre)
Plateforme professeur : planning, progression annuelle, suivi en direct, classement, correction des copies manuscrites, alertes anti-triche, exports CSV, gestion des classes. Fenêtres flottantes des documents. Carte interactive des tournées. Durée, scénarios et jeux de rôle des modules CAP R. Tout le chapitre 3D, hors démarche.
