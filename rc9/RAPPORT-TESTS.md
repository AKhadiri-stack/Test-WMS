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

---

# Lot 2 · 19/12/2026 (après `3f39b35`)

| Test | Cat. | Résultat |
|---|---|---|
| Notation partielle : 16 cas (ordre parfait, une inversion, ordre inversé, ordre « strict » ; choix multiples avec cases en trop ou tout coché ; calcul exact, à 1,5 %, à 10 %, « strict » ; choix ; tableau) | S | ✅ 16 sur 16 conformes |
| Notes automatiques déjà enregistrées | S | ✅ inchangées (la règle s'applique aux nouvelles corrections) |
| Documents flottants (Économie-droit, TP expédition) : ouverture à côté, déplacement, redimensionnement, plein écran | N | ✅ |
| Documents flottants (TP stock disponible, documents commerciaux) | N | ❌ non détectés → ✅ corrigé (classe `trade-doc` + nouvelle analyse quand une section cachée s'affiche) |
| Carte des tournées : ordre de passage, distance, temps de conduite, pause réglementaire, retour, chargement, validation et conseils | N | ✅ (module d'entraînement : résultats dans le navigateur, puis export par la page Bilan) |
| Magasin 3D : collision avec les collègues | A | ✅ bloqués au centre et à 30 cm |
| Magasin 3D : obstacles plus fins qu'un pas, à la vitesse maximale | A | ✅ aucun ; durée d'une image plafonnée à 0,05 s (pas de traversée, même à faible cadence) |
| Charge graphique du magasin 3D | A | ✅ 91 appels de dessin, 252 000 triangles, ombres coupées |
| Charge graphique de l'entrepôt 3D | A | ⚠ 528 à 836 appels de dessin selon la direction du regard → ✅ distance d'affichage de 150 m sur petit matériel : environ 30 % d'appels en moins, brouillard ajusté (y compris par la météo) ; affichage vérifié en mode Chromebook, sans erreur |
| Référentiel CPro complet (72 codes officiels, intitulés de l'annexe III) | A | ✅ |
| Dates des trimestres sur le serveur : écriture, relecture, refus anonyme | S | ✅ |
| Copies papier : note 13,5/20 + C1.4.1 niveau 3 + C1.4.2 niveau 2 enregistrées | S | ✅ note avec l'origine « copie papier » ; compétences présentes dans le Bilan CPro comme « évaluation du professeur » |
| Copies papier : interface (copie affichée, attendus lisibles, proposition de points, ½ point, total sur 20, compétences) | N | ✅ ; seules les questions corrigées comptent pour les compétences |
| Évaluations du professeur reconnues comme « validées » dans le Bilan CPro | S | ❌ jamais reconnues (source `teacher` ≠ `prof`) → ✅ corrigé |
| Planning hebdomadaire (emploi du temps en base) et progression annuelle (36 semaines, statuts, préparation des séances) | S | ☑ présents ; affichage non testé (connexion professeur requise) |
| Portfolio professeur après ces changements | N | ✅ aucune régression |
| Tutoriel et guidage de l'entrepôt 3D (prise de poste en 6 étapes, consigne permanente, Aide, Bloqué ?) | N | ☑ présents à l'écran ; jouabilité non évaluée |
| CAP R · nouveau module « Jeux de rôle au volant » : visible pour la classe CAP-DEV, 8 situations, carte voyageur cachée, 2 situations jouées, bilan remis | N+S | ✅ note reçue côté professeur dans Résultats CAP R (18/20, séparée des résultats GATL) |
| CAP R · contenu des 4 modules existants (durées, situations, enregistrement sur le serveur) | A | ☑ ligne 95 : 12 situations ; les 4 modules enregistrent sur le serveur |

---

# Lot 3 · 19/12/2026 (après `cc9ce3c`)

| Test | Cat. | Résultat |
|---|---|---|
| Modules d'entraînement → serveur : « Temps de conduite » 14/20 et « Plan de tournée » joué jusqu'à la validation (16/16 → 20/20), avec une vraie session élève (TEST-ALPHA) | N+S | ✅ reçus en base ; double envoi en moins de 20 s ignoré |
| Remontée côté professeur : historique (portfolio) et preuves CPro (C2.4.1, C2.4.2, C2.4.3) | S | ✅ |
| Portfolio élève : modules remis visibles (titre, date, sans note) | S | ✅ |
| Contrôles du serveur : module inconnu, note hors bornes, faux jeton | S | ✅ refusés (`MODULE_INCONNU`, `NOTE_INVALIDE`, `SESSION_INVALIDE`) |
| Module sans session élève | N | ✅ le résultat reste dans le navigateur, avec un message pour l'élève |
| Copies papier : deux photos, navigation entre les pages | N | ✅ |
| Copies papier : PDF de plusieurs pages | N | ⚠ découpage en pages par pdf.js non testé ici (site cdnjs bloqué dans l'environnement de test) ; le repli « PDF affiché tel quel » fonctionne. À vérifier dans votre navigateur |
| Copies papier : justification automatique (calcul à 1,75 % → moitié ; choix multiple avec une case en trop), statut « illisible », commentaire détaillé enregistré | N | ✅ |
| Copies papier : lecture automatique de l'écriture (Tesseract.js, dans le navigateur) | H | ⏳ non testable ici (jsdelivr bloqué) ; expérimental, voir `ETUDE-CORRECTION-MANUSCRITE.md` |
| Enrichissement RH-ACCUEIL-01, LOG-INV-01, ECO-CONTRAT-01 : objectifs, indices par étape, aides, explications de correction | S | ✅ en base ; format identique aux missions qui affichent déjà leurs indices ; affichage élève à confirmer |
| Entrepôt 3D : collisions (lecture du code) | A | ☑ test sur le segment parcouru (aucune traversée), durée d'une image ≤ 0,05 s, personnes (rayon 0,5 m, glissement), chariots et palettes visibles. Jouabilité réelle : H |
| Non-régression du parcours élève (connexion, catalogue, portfolio, sauvegarde, reprise, isolation) | N+S | ✅ identique au lot 1 |

## Lot 4 · File d'attente des résultats de modules (19/12/2026, navigateur réel, élève fictif TEST-ALPHA, base gatl-dev)

| Cas testé | Résultat |
|---|---|
| Résultat obtenu hors connexion (12,5/20) | gardé dans le navigateur, message « Pas de réseau : ton résultat est gardé… » ✅ |
| Page rouverte une fois le réseau revenu | envoyé automatiquement, accusé « ✓ Résultat reçu par le serveur : 12,5 / 20 » ✅ |
| Même résultat écrit deux fois de suite (16/20) | une seule ligne en base ✅ |
| Envoi refusé comme « trop rapproché » par le serveur actuel (sans migration 11) | gardé puis renvoyé 25 s plus tard ✅ |
| 2e coupure puis retour du réseau (9/20) | renvoyé automatiquement ✅ |
| Bilan en base | 3 lignes (12,5 · 16 · 9), aucun doublon, file vide au bout de 60 s ✅ |

Rattachement à l'élève : un résultat en attente n'est renvoyé avec un nouveau jeton que si `cel_student_me` confirme le même élève (code relu, non testé avec deux élèves sur le même poste).
Migration 11 (identifiant unique par envoi) : écrite, **non appliquée** — le client fonctionne avec ou sans elle.

## Lot 4 · Indices et aides côté élève (navigateur réel, élève fictif TEST-ALPHA)

- RH-ACCUEIL-01, LOG-INV-01, ECO-CONTRAT-01 : indices affichés (deux par étape, dépliables), aides des questions et objectifs visibles. ✅
- Anomalie trouvée et corrigée : la fiche de présentation d'ECO-CONTRAT-01 plantait (n° 20).
- Balayage de tout le catalogue de l'élève fictif (22 exercices hors 3D) : fiche de présentation présente partout, aucune erreur JavaScript. ✅
- Migration 12 (10 missions avec indices, 4 avec objectifs) : PORT-ATL-01, PORT-INV-EXPEDITION-03 et CMD150-09 vérifiés côté élève. ✅ Les 7 autres (CEL-LOG-66/67/72/75/77/82, CAP-BUS-27) ne sont pas affectées à la classe de test : **vérifiées en base seulement**.
- Chaque indice a été relu contre le corrigé pour qu'il ne donne pas la réponse ; deux indices ont été réécrits pour cette raison.

## Lot 4 · Collisions 3D au clavier réel (Chrome, rendu logiciel, sans compte élève)

| Scène | Obstacles | Essais (touche maintenue) | Arrivés au contact | Traversées | Processeur ralenti ×6 |
|---|---|---|---|---|---|
| Magasin (plateau technique) | 22 | 32 | 18 | **0** | 16 au contact, **0** traversée, images jusqu'à 340 ms |
| Entrepôt (racks, palettes, murs) | 311 | 48 | 12 | **0** | 12 au contact, **0** traversée |

Limites : navigateur sans carte graphique (images lentes) ; à refaire sur un Chromebook de la classe. Personnages et engins en mouvement non inclus.

## Lot 4 · Audit de publication du 19/12/2026 (avant la mise en ligne de `dbea6f8`)

- Secrets (clé de service, clés secrètes, jetons, chaînes de connexion) : **aucun** dans les fichiers publiés ni dans l'historique Git (seule occurrence : le nom du rôle `service_role` dans une liste de droits).
- Corrigés : aucun fichier de corrigé publié ni dans l'historique ; le module 3D de démonstration cherche `private/answer-keys.json`, absent du dépôt, de l'historique et du paquet intégré. Les fichiers SQL publiés ne contiennent que du code.
- Données personnelles : 89 élèves de gatl-dev comparés à tout le contenu publié, **aucun nom complet** (une fausse alerte : « Place 12 » rencontré dans un énoncé). Aucun code de connexion réel.
- Archives publiées : seulement le modèle de langue public de Tesseract.

## Lot 4 · CEL-LOG-66 et notation à plusieurs réponses (migration 13, gatl-dev)

- 124 questions à choix existantes : aucune n'utilise de liste de réponses → notation inchangée pour toutes.
- Cas unitaires : liste a/b → a = 2, b = 2, c = 0, vide = 0 ; réponse unique inchangée (b = 4, a = 0).
- Copies complètes simulées : sens long 20/20, sens travers 20/20, « deuxième camion » 12/20. Énoncé et corrigé : 20 points chacun.
- Outil copies papier : accepte aussi les questions à plusieurs réponses (relu, non testé dans le navigateur).

## Lot 4 · Migration 11

- Contrôles faits : sauvegarde de la fonction et des 6 résultats existants (élève fictif), aucun doublon, index unique sans conflit possible (colonne nouvelle), aucune suppression de ligne.
- Renforcement : envois simultanés du même résultat traités sans erreur (insertion qui ignore le conflit puis relit).
- **Non appliquée** : Supabase a demandé une confirmation restée sans réponse. Aucun changement en base (vérifié). Retour arrière écrit, à tester après application.

## Lot 4 · 3D, étape 1 (23/12/2026) · Chrome réel, rendu logiciel, élève de démonstration DEMO-0001 (données fictives locales)

Captures comparatives : `rc9/captures-3d/` (mêmes vues, avant à gauche, après à droite).

**Entrepôt · marchandises des racks** (développé et testé)
- Avant : 1 170 + 1 218 cartons identiques (un seul carton brun) et un film opaque beige.
- Après : 3 familles par palette (kraft en 5 nuances, cartons blancs étiquetés, packs de produits en 8 teintes sobres), ~18 % de palettes bleues type CHEP (98 sur 491), film étirable transparent laissant voir une pile de colis (173 palettes filmées).
- Coût : 108 → 111 appels de dessin, triangles inchangés (233 k). Aucune erreur JavaScript. Les fonctions qui vident et remettent un emplacement pendant les exercices sont inchangées (même interface).

**Chargement d'un camion au quai** (testé au clavier réel)
- Lancement depuis le menu d'entraînement : « 🤖 Entraînement : assistance libre, sans pénalité » affiché. ✅
- Scan (E) → prise assistée (Entrée) : les 4 gestes s'enchaînent seuls jusqu'à « Palette prise » (≈ 30 s ici, temps de jeu ralenti par le rendu logiciel). ✅
- Conduite manuelle complète : prise, transport, dépose en abaissant les fourches, recul → étape « retrait ». ✅
- **Non vérifié** : dépose assistée jusqu'au bout, déchargement, notation finale affichée (rendu logiciel trop lent pour finir dans le temps du test). À refaire sur Chromebook.

**Défaut corrigé** : le panneau « Mon parcours » restait ouvert pendant la mission et masquait un tiers de l'écran ; il se replie maintenant au démarrage (touche O pour le rouvrir). Vérifié dans le navigateur. ✅

## Lot 4 · Diffusion des corrections après remise (23/12/2026, gatl-dev, élèves fictifs)

Constat préalable : un mécanisme existait déjà en base (`cel_corrige_access`, 4 modes) sans réglage ni interface professeur. Un seul mécanisme est conservé ; les doublons créés par la migration 14 sont retirés par la migration 15.

| Cas (API réelle, comme le navigateur) | Résultat |
|---|---|
| Professeur anonyme : régler ou lister | refusé (401) ✅ |
| Utilisateur connecté non professeur : régler | refusé (`ACCES_PROFESSEUR_REQUIS`) ✅ |
| Lecture directe de la table des réglages | refusée ✅ |
| Faux jeton élève | refusé (`SESSION_INVALIDE`) ✅ |
| Aucun réglage (par défaut) | rien de visible, ni corrigé brut ni correction détaillée ✅ |
| Mode « ouverte maintenant » · élève dont la copie est remise | correction visible (7 questions : sa réponse, l'attendu, les points, l'explication) ✅ |
| Mode « ouverte maintenant » · élève de la même classe sans copie remise | rien (avant la migration 15, le corrigé brut lui aurait été envoyé) ✅ |
| Élève d'une autre classe | rien ✅ |
| Mode « à une date » future | rien jusqu'à la date ✅ |
| Fermeture après ouverture | plus rien de visible ✅ |

Navigateur réel (portail élèves, TEST-BRAVO) : « Ma correction » affichée sous la copie remise quand la correction est ouverte, message « pas encore ouverte » sinon ; intitulés des tableaux repris de l'énoncé. ✅ (La capture correspondante montre un corrigé : elle est conservée hors dépôt.)
Onglet professeur « ✅ Corrections » : **testé sur serveur simulé seulement** (la connexion Google du professeur est bloquée dans cet environnement) : affichage, mise en garde devoir sur table, confirmation, appel envoyé, largeurs 1366 et 1280 px sans débordement. À valider avec ta vraie session professeur.
Corrigés : aucun dans `corrections.js` ni dans les fichiers publics ; ils ne sortent de la base que par le serveur, après remise et ouverture.

## Lot 4 · 3D, étape 2 (23/12/2026) · Équipements de protection du stagiaire

- Avant : polo bleu dans la cour et aux quais (aucun équipement), équipement complet seulement dans l'entrepôt.
- Après : dans la cour (circulation des camions), gilet haute visibilité et chaussures de sécurité, sans casque ; dans l'entrepôt, casque, gilet et chaussures (inchangé) ; dans les bureaux, aucun équipement. Cohérent avec la règle enseignée dans le parcours (« casque, gilet haute visibilité et chaussures de sécurité » dans l'entrepôt).
- Vérifié dans le navigateur : cour ✅, entrepôt ✅ (`rc9/captures-3d/comparaison-perso.jpg`). Bureaux : **logique relue, non photographiée**. Aperçu « avec / sans EPI » de la fiche avatar : inchangé (il force toujours l'un ou l'autre).

## Lot 4 · Enrichissement de CEL-LOG-67, 68, 75 et 77 (23/12/2026, gatl-dev, élève fictif TEST-ALPHA)

| Mission | Ajouts | Vérifié côté élève |
|---|---|---|
| CEL-LOG-67 Pictogrammes | planche des 5 pictogrammes ISO 780 sur les cartons (dessin de la plateforme), 5e colis « crochet barré » | schéma affiché, nouvelle question, 8 indices ✅ |
| CEL-LOG-68 Rupture de stock | schéma « dents de scie » (notion de point de commande, sans valeur), cas « délai porté à 8 jours », indices créés (il n'y en avait aucun) | schéma, nouvelle question, 8 indices ✅ |
| CEL-LOG-75 Lettre de voiture | DR4 « Écrire des réserves à la livraison » (Code de commerce art. L133-3, vérifié le 23/12/2026), cas des réserves à Caen | document et question ✅ |
| CEL-LOG-77 Qualité de service | cas « objectif sur 210 commandes la semaine suivante » | question ✅ |

- Points rééquilibrés : 20 points par mission dans l'énoncé et dans le corrigé (aucune copie existante). Une explication pour chaque question (29 au total), stockée dans le corrigé uniquement.
- Les quatre missions ont été affectées à la classe fictive 2GATL-DEV (base de test) pour le test ; aucune copie créée. **Le retrait de ces 4 affectations est en attente** : Supabase a demandé une confirmation qui n'a pas pu être affichée et l'a annulée, rien n'a été supprimé. Décision d'Alix (23/12) : les conserver jusqu'à la fin de la recette complète, puis nettoyer.
- Aucune erreur JavaScript, aucun débordement à 1366 px. Captures des schémas : `rc9/captures/schema-CEL-LOG-67.png`, `schema-CEL-LOG-68.png` (elles ne montrent que des documents, aucun corrigé).
- **Non fait** : vidéo descriptive (NotebookLM non disponible ici), vérification Chromebook réelle, impression PDF des nouveaux schémas.

## Lot 4 · Intégration des travaux de Nova et recette (23/12/2026)

Trois branches fusionnées dans `dev/rc9` sans conflit, après sauvegarde de l'état précédent dans `sauvegarde/rc9-avant-fusion-nova-6c9e6dc` :
`audit/rc9-missions-suite-20261223` (PR 10), `audit/rc9-vues-personnage-3d` (PR 9), `audit/rc9-fiabilisation-20261223` (PR 8).
Les migrations de Nova ont été renumérotées 17 (notation) et 18 (missions) : la 16 était déjà prise. Contenu inchangé.

### Déjà appliqué sur gatl-dev par Nova, vérifié en lecture seule

| Vérification | Résultat |
|---|---|
| Migration 11 (identifiant unique d'envoi) | appliquée : `p_client_id` dans la signature, colonne et index d'unicité présents, les 6 résultats existants conservés ✅ |
| Migration 17 (notation) | appliquée (`rc9_fiabiliser_notation`) ✅ |
| Migration 18 (5 missions) | appliquée : indices = nombre d'étapes, 20 points par mission, corrigé et énoncé au même nombre de questions ✅ |
| Les 4 affectations de test de CEL-LOG-67, 68, 75, 77 | toujours en place, conformément à ta décision ✅ |

### Notation : trois défauts corrigés par Nova, vérifiés par des cas unitaires

| Cas | Avant | Après |
|---|---|---|
| Choix multiple, même case cochée 3 fois (`["a","a","a"]`, attendu `a` et `b`) | comptée 3 fois | 2/4 ✅ |
| Mise en ordre incomplète (2 éléments sur 4) | crédit partiel **maximal** | 0/4 ✅ |
| Mise en ordre avec doublons | crédit partiel | 0/4 ✅ |
| Mise en ordre juste / inversée | — | 4/4 et 0/4 ✅ |
| Note finale hors barème | possible | bornée entre 0 et le barème ✅ |

- Non-régression : la liste de réponses acceptées de CEL-LOG-66 (migration 13) fonctionne toujours — copie « sens long » 20/20, copie « sens travers » 20/20, « deuxième camion » 12/20. ✅
- **Aucune des 12 copies enregistrées ne change de note** (toutes fictives). ✅

### Côté élève (navigateur réel, élève fictif TEST-ALPHA)

- CEL-LOG-78, 79 et 81 affectées à la classe fictive 2GATL-DEV et ouvertes : indices par étape (4, 5 et 5), documents complets, champs de saisie, aucune erreur JavaScript, aucun débordement à 1366 px. ✅
- CEL-LOG-86 et 87 : **vérifiées en base seulement**, pas ouvertes dans le navigateur.
- Intérêt pédagogique des ajouts de Nova : les précisions d'énoncé corrigent de vraies ambiguïtés (délai de rétractation distinct de l'envoi du colis dans CEL-LOG-78 ; déchargement qui ne vaut pas pause et limite de conduite présentée comme une hypothèse dans CEL-LOG-81). Les « situations complémentaires » sont des entraînements sans point, clairement annoncés.

### Défauts trouvés pendant cette recette

1. **Régression que j'avais introduite le 23/12 (commit `d1c7984`)** : un commentaire placé en fin de ligne avait neutralisé `$('#where').textContent = where`. L'indicateur de lieu de l'entrepôt 3D restait bloqué sur « Extérieur ». Corrigé par la branche 3D de Nova, vérifié : « Entrepôt logistique » s'affiche de nouveau à l'intérieur. ✅ (Deuxième fois que ce type d'erreur passe : voir aussi l'anomalie du 19/12 sur `fenetres-docs.js`.)
2. **Documents secondaires affichés avant l'exercice** : un document qu'aucune étape ne cite était placé en tête de mission. Les cinq « situations complémentaires » de Nova ouvraient donc la mission avant les documents de travail. Corrigé : quand des documents sont déjà rattachés aux étapes, les autres passent après les étapes sous le titre « Autres documents de la mission ». Vérifié sur les trois missions ouvertes : l'ordre est maintenant DR1 → DR5. ✅

### 3D après fusion (Chrome réel, rendu logiciel)

| Vérification | Résultat |
|---|---|
| Tests de logique de Nova (`rc9/tests/*.cjs`) | 3 assertions passent : virages, priorité des vues, repère clavier stable, profil de marche ✅ |
| Collisions de l'entrepôt au clavier, processeur normal | 48 essais, 13 au contact, **0 traversée** sur 311 obstacles ✅ |
| Collisions avec processeur ralenti ×6 | **non testé cette fois** : le rendu logiciel était trop lent pour charger la scène (une image a demandé 44 s). Passait le 19/12 avant ces changements. |
| Mission « Charger un camion » | démarre, panneau « Mon parcours » replié, aucune erreur ✅ |
| Indicateur de lieu | corrigé, voir ci-dessus ✅ |
| Tenue dans les bureaux | **non vérifiée** : le point de test choisi est à l'extérieur du bâtiment. |

## Lot 4 · 3D, étape 3 · Éclairage intérieur de l'entrepôt (23/12/2026)

Les projecteurs de toiture n'éclairaient que par le haut : les faces tournées vers le bas (dessous des palettes, lisses de rack, étiquettes d'adresse, bas des engins) restaient très sombres.
Ajout d'une lumière d'ambiance intérieure (ciel froid des néons, rebond chaud du sol béton), allumée et éteinte avec les autres lumières intérieures.

| Vue intérieure (mêmes positions, mêmes réglages) | Luminance moyenne | Surface très sombre |
|---|---|---|
| Allée de racks | 116,2 → **121,5** | 11,5 % → **10,1 %** |
| Bas de rack et quai | 114,3 → **124,2** | 16,3 % → **12,1 %** |

Une lumière d'ambiance ne coûte aucun appel de dessin supplémentaire. Captures : `rc9/captures-3d/comparaison-eclairage-allee.jpg` et `comparaison-eclairage-bas-de-rack.jpg`.

### Signalétique et engins : déjà en place, rien à ajouter

En inspectant le code avant d'intervenir : les chariots ont déjà un gyrophare qui clignote (le joueur comme les chariots automatiques), des événements de bip de recul et de klaxon, et la scène a déjà des panneaux d'allée à hauteur d'yeux, des étiquettes d'adresse sur les lisses, des marquages au sol, un passage piéton, des bandes de danger et un panneau « ENTRÉE PIÉTONS · BADGE OBLIGATOIRE ». Je n'ai donc rien ajouté de ce côté plutôt que de dupliquer l'existant.

**Limite de cet environnement** : le rendu se fait sans carte graphique (jusqu'à 44 s par image ce jour-là). Les mesures ci-dessus sont fiables, mais l'appréciation de fluidité et de confort visuel demande un vrai Chromebook de la classe. **Aucun test n'a été fait sur un Chromebook réel.**

---

## Recette du 23/12/2026 (après-midi) — 3D du quai, missions 86/87, remontée des notes

Base : **gatl-dev** uniquement. Comptes **fictifs** (TEST-ALPHA, DEMO-0001). Aucune écriture sur gatl-pilote, aucune donnée d'élève réelle.

### A. Missions CEL-LOG-86 et CEL-LOG-87 — testé en navigateur réel (Chromium 1366 px)

| Point vérifié | CEL-LOG-86 | CEL-LOG-87 |
|---|---|---|
| Ouverture avec un élève fictif | OK | OK |
| Indices | 5 | 5 |
| Documents DR1/DR2/DR3 | présents | présents |
| Étapes AC1 → AC4, ordre | conforme | conforme |
| Champs de réponse | 12 | 13 |
| Situations complémentaires **après** les étapes | OK (« Autres documents de la mission ») | OK |
| Mention « non noté » | présente | présente |
| Erreurs JavaScript | aucune | aucune |
| Débordement de mise en page | aucun | aucun |

Correction apportée pendant la recette : les documents non cités par une étape s'affichaient **avant** les étapes, si bien que les cinq situations complémentaires de Nova ouvraient la mission. Elles passent désormais après la dernière étape. Vérifié aussi sur CEL-LOG-78, 79 et 81 (ordre DR1 → DR5 conservé).

Enrichissement : migration 19 ajoute à CEL-LOG-87 le schéma « stock en dents de scie » (point de commande, délai, stock de sécurité), déjà utilisé par CEL-LOG-68. Barème inchangé : 20/20 énoncé et corrigé. Affichage vérifié en navigateur (schéma présent sur 87, absent sur 86).

### B. Entrepôt 3D — testé en navigateur réel, rendu logiciel

**Changements de vue** : les cinq vues commutent correctement (1 globale, 2 piéton, 3 conducteur, 4 proche, 5 fourches), bouton du bandeau surligné en conséquence, cadrages distincts et cohérents, aucune erreur JavaScript. Planche : `captures-3d/planche-vues.jpg`.

**Démarche du personnage** : demi-tour brusque joué au clavier (Z maintenu, relâché, S maintenu). Sur les six images de la planche `captures-3d/planche-demarche-jambes.jpg`, **aucune jambe croisée, aucune posture anormale**.
*Limite à connaître* : ce sont des images fixes espacées d'environ 0,6 s. Elles ne permettent pas de certifier l'absence de glissement continu des pieds. La capture vidéo est impossible dans cet environnement (rendu logiciel, jusqu'à 44 s par image).

**Chargement et déchargement du camion — joué jusqu'au bilan noté** :

| Étape | Charger un camion | Décharger un camion |
|---|---|---|
| Scan de l'étiquette (E) | OK → étape « pick » | OK |
| Prise assistée (Entrée) | OK → étape « transport », palette portée | OK |
| Dépose assistée (Entrée) | OK → étape « retrait » | OK |
| Dégagement des fourches | « ✔ Fourches dégagées. Tu peux terminer. » | idem |
| Bouton « Terminer la mission » | présent et actif | présent et actif |
| Bilan | **17/20** | **17/20** |

Détail du bilan, identique dans les deux sens : identification 4/4, prise sans choc 4/4 (0 choc), transport en sécurité 4/4 (0 choc, 0 excès, 0 fourches hautes), bonne adresse 4/4 (REMORQUE attendu REMORQUE / QUAI attendu QUAI), précision de la dépose 4/4 (décalage 0,00 m, angle 0°), manœuvres assistées −3 pour 2 utilisations. Le barème et la pénalité progressive de l'assistance fonctionnent donc de bout en bout. Captures : `captures-3d/quai2-load-*.jpg`, `captures-3d/quai2-unload-*.jpg`.

*Précision importante sur la méthode* : le trajet entre la prise et la zone de dépose n'a **pas** pu être parcouru au clavier dans cet environnement. Le moteur borne le pas de temps à 0,05 s par image (`monde3d.js`, `Math.min(clock.getDelta(), 0.05)`, garde-fou utile contre la traversée des obstacles). Avec le rendu logiciel, à une ou deux images par seconde, l'engin n'avance donc que d'environ 0,13 m par seconde réelle : il aurait fallu plus d'une minute de touche maintenue pour 9 m. L'engin a été rapproché de la zone par l'outil de test, puis la dépose et la fin de mission ont été jouées normalement. **Sur une machine qui affiche 30 images par seconde ou plus, ce ralentissement n'existe pas** — mais la conduite longue reste à confirmer sur un vrai Chromebook.

**Luminosité de la scène** (question ouverte de la matinée) : vérifiée dans le code, **ce n'est pas un problème**. Hors mode stage, l'horloge interne est figée (`startDayless` : 9 h, repli 10 h) ; la course du soleil ne suit pas l'heure réelle. Une séance de fin d'après-midi aura donc exactement la même lumière qu'une séance du matin. L'obscurité constatée sur les planches vient du rendu logiciel des captures. La lumière d'ambiance intérieure ajoutée le matin reste acquise (allée : moyenne 116,2 → 121,5 ; zone très sombre 11,5 % → 10,1 %).

### C. Remontée des notes et des compétences CPro — testé en base, données fictives

| Fonction | Résultat |
|---|---|
| `gatl_t_trimestres_set` / `gatl_t_trimestres` | écriture et relecture OK (dates **provisoires** T1/T2/T3, à confirmer par le professeur) |
| `gatl_t_portfolio_appreciation_set` / `..._appreciations` | appréciation + niveaux CPro écrits et relus (période au format `T2-2026`) |
| `gatl_t_grade_set` | note 17/20 enregistrée ; `based_on` normalisé à une liste blanche ; aiguillage correct vers `cel_grades` (activité avec copie, avec historique) ou `gatl_grades` (sans copie) |
| Niveaux CPro associés | `cel_evaluations` : C1.5.1 = 4 et C4.2.2 = 3, source `teacher`, non périmés ; les niveaux antérieurs sont marqués `superseded` lors d'une nouvelle notation |
| `gatl_t_cpro_preuves` | renvoie les élèves, les preuves (code, date, mission, source exercice / module / 3d / évaluation auto, score) et la table de correspondance référence → codes pour missions, jeux, quiz et modules |
| Étanchéité | `gatl_grades` **non lisible** par le rôle `authenticated` : l'accès passe uniquement par les fonctions `security definer`. Contrôle de cohérence correct (codes `C1–C4`, niveaux 1 à 4, note comprise dans le barème) |

Données fictives laissées en base de test : une note `RECETTE-RC9-FICTIF` et une appréciation `T2-2026` sur TEST-ALPHA, visibles dans l'interface professeur pour contrôle visuel. À supprimer avec les autres jeux d'essai après la recette.

### D. Ce qui reste à faire par le professeur, ou sur un vrai Chromebook

- **Onglet « Corrections »** : n'a jamais été essayé contre le vrai serveur, la connexion Google étant bloquée depuis cet environnement. À vérifier en séance : les quatre modes (fermé, ouvert, à une date, après remise), le fait qu'un élève qui n'a pas remis ne voit rien, et l'affichage côté élève du bloc « Ma correction ».
- **Conduite longue de l'engin au clavier** sur un vrai Chromebook (voir la limite expliquée en B).
- **Fluidité générale** de l'entrepôt 3D sur Chromebook (images par seconde, chaleur, autonomie).
- **Dates de trimestres** à confirmer ou corriger dans l'interface.

---

## Lot 5 — 23/12/2026 (soirée) · intégration PR 12, parcours élèves, Chromebook, bilan annuel

Base **gatl-dev** et site de test uniquement. Comptes **fictifs** (TEST-ALPHA, DEMO-0001). gatl-pilote et la production n'ont pas été touchés. Sauvegarde du point de départ : branche `sauvegarde/rc9-depart-lot5-acd8765`.

### A. PR 12 — camion du quai, vue fourches, consignes (intégrée)

La branche était fondée directement sur `acd8765` : aucun conflit, aucun travail antérieur écrasé.

| Vérification | Résultat |
|---|---|
| Cinq tests logiques du dossier `rc9/tests` | passent avant et après la fusion |
| Vue fourches | **lisible**, plus grise : palette, fourches, flèches au sol et quai visibles |
| Consignes distinctes | chargement « Avance vers la remorque… », déchargement « Recule… » |
| Aide à l'alignement | repères verts sur les fourches, mention « Aide à l'alignement : OUI » |
| Avertissement charge trop haute | prévu par le code et couvert par le test de géométrie |
| Camions de décor | le câblage est contrôlé dans le paquet : `dockExercise: !!game.banc?.quai?.()` masque `deliveries[].trl/trc` et suspend `deliveryTick`. Non observable en situation, puisque la circulation est justement suspendue : vérifié par test logique et lecture du code, pas à l'œil |
| Géométrie du camion | cabine à −8,6 orientée à π, six roues, deux portes arrière dégagées des parois, trois parois de remorque, adresse cible QUAI ou REMORQUE selon le sens — **vérifié par test unitaire**, pas par une vue extérieure : les vues élèves ne cadrent pas le camion de l'extérieur |

Missions du quai rejouées après fusion, dans les deux sens, jusqu'au bilan noté : **17/20** chacune, barème détaillé identique au lot 4g. Aucune régression.

### B. Parcours élèves — quatre thèmes joués avec un élève fictif (1366×768)

| Thème | Mission | Étapes | Indices | Champs | Erreurs JS | Débordement |
|---|---|---|---|---|---|---|
| Réception | CEL-LOG-02 | 4 (AC1→AC4) | 8 | 21 | aucune | aucun |
| Stock | CEL-LOG-01 | 4 (AC1→AC4) | 8 | 26 | aucune | aucun |
| Préparation | CMD150-06 | 3 | 0 | 6 | aucune | aucun |
| Expédition | CEL-LOG-75 | 4 (AC1→AC4) | 8 | 23 | aucune | aucun |

**Tableaux** : les 25 tableaux rencontrés ont tous un cadre de défilement ; aucun ne déborde. Lisibilité correcte.

**Accès aux documents pendant la réponse** : une pile flottante « Documents (n) · Détacher une zone · Plein écran » reste visible en permanence, et chaque document porte un bouton « Ouvrir à côté ». Les quatre manipulations demandées ont été exercées :

| Manipulation | Résultat mesuré |
|---|---|
| Ouverture | fenêtre à [782, 70, 560, 553] — moitié droite, la saisie reste à gauche |
| Déplacement | glissée de [782, 70] à [622, 160] |
| Réduction / rétablissement | hauteur 553 → 44 → 553 |
| Plein écran | `document.fullscreenElement` passe à vrai |
| Fermeture | fenêtre retirée, document remis à sa place dans la page |

**Enregistrement, reprise et remise**, joués jusqu'au bout sur LOG-INV-01 :
saisie → « Brouillon enregistré en ligne. » → la carte passe à « Reprendre » → après rechargement complet de la page, la réponse est restituée → remise avec confirmation unique (« Tu ne peux la remettre qu'une seule fois ») → « Copie reçue par M. Khadiri à 18:37. » → la carte passe à « Voir ma copie ». Une 13ᵉ copie fictive a donc été créée en base de test.

**Longueur des consignes** (caractères, par mission) : CEL-LOG-75 moyenne 26 / maximum 37 · CEL-LOG-01 moyenne 92 / maximum 165 · CEL-LOG-02 moyenne 128 / **maximum 202**. La consigne AC3 de CEL-LOG-02 enchaîne deux conditions imbriquées ; c'est la seule qui paraît longue pour une seconde. À raccourcir si vous le souhaitez — c'est un choix de rédaction, pas un défaut technique.

### C. Rendu global et Chromebook

Deux défauts **préexistants** trouvés et corrigés, tous deux invisibles en 1920×1080 et bloquants en 1366×768 (voir ANOMALIES #32 et #33) :
- le bandeau de consigne de la 3D rendait le bouton « Replier » de la fiche de mission **incliquable** ;
- la pile de documents rendait le bouton **« Rendre mon travail » incliquable en son centre**.

Également corrigés : trois numéros de version contradictoires affichés aux utilisateurs (RC7.9, RC8, V44 alors que la livraison est la RC9) et le message anglais du navigateur sur un champ de code vide (ANOMALIES #35 et #36).

Place occupée par la fiche de mission 3D en 1366×768 : 390×552 px, soit 20,5 % de l'écran. Elle se replie en un clic — ce qui, désormais, fonctionne réellement. J'avais essayé de la faire démarrer en mode compact sur petit écran ; le résultat passait à trois pixels du bandeau et le titre se brisait mot à mot : **changement retiré**, seule la correction du bandeau a été conservée.

### D. « Mon bilan annuel » (travail de Nova, commit acd8765)

Testé en navigateur avec un programme **fictif** (deux classes, deux disciplines, une séquence sans aucune déclaration) :

| Point demandé | Résultat |
|---|---|
| Distinguer le prévu du déclaré | oui : les séances au statut « prévue » ne sont pas comptées ; une séquence sans déclaration affiche « Réalisation non renseignée » ; le compteur sépare « avec au moins une séance réalisée ou partielle » et « sans réalisation déclarée » |
| Filtres classe et discipline | construits à partir des données, testés : 2CAPR → 1 séquence, GRC → 1 séquence |
| Séquences, compétences, modules | affichés, avec mention explicite « non renseigné dans le programme chargé » quand l'information manque |
| Limites indiquées | oui, y compris « Les compétences associées sont prévues, non attestées comme acquises » |
| Saisies locales au navigateur | la phrase existait mais restait implicite : **complétée** — « elles ne sont pas encore synchronisées entre vos appareils, et un collègue ou un autre ordinateur ne verra pas ces déclarations » |

Dates passées au format français (01/09/2026 au lieu de 2026-09-01) ; les valeurs stockées restent en AAAA-MM-JJ pour le tri. Test unitaire de Nova toujours vert.

### E. Choix assumé sur les graphismes 3D

Aucun élément décoratif n'a été ajouté. L'inspection du code montre que l'entrepôt dispose déjà d'un gyrophare pulsant sur les chariots, de bips de recul, de panneaux d'allée, d'étiquettes de rack, de marquages au sol, d'un passage piéton et de bandes de danger. Ajouter davantage aurait chargé le simulateur sans aider à comprendre la situation.

### F. Reste à vérifier sur un vrai Chromebook

- Les deux corrections de recouvrement (#32 et #33) à cette résolution réelle.
- La fluidité de l'entrepôt 3D et la conduite longue de l'engin.
- Le message de champ vide dans la langue réelle de la machine.

---

## Lot 6 — 23/12/2026 (soir) · CMD150, consigne AC3, couverture du référentiel

Base **gatl-dev** et site de test uniquement. Compte fictif TEST-ALPHA. gatl-pilote et la production intacts. Migrations 20 et 21 appliquées sur gatl-dev, retours arrière écrits. Une sauvegarde du contenu CMD150 d'avant migration a été conservée hors du dépôt.

### A. CMD150 : la série est cohérente et scénarisée

Vérifié avant toute modification. La méthode : suivre la quantité d'un bout à l'autre de la chaîne, mission après mission — commande client, stock disponible au départ, besoin net, conditionnement du fournisseur, écart constaté à la réception, quantité réellement mise en stock, quantité expédiée, reliquat, base de facturation, montant de l'avoir.

**Résultat : la chaîne est juste de bout en bout.** Chaque étape reprend exactement ce que la précédente a produit, le conditionnement du fournisseur tombe sur un nombre entier de cartons, l'écart constaté au quai se répercute correctement sur le stock, et l'expédition plus le reliquat redonnent la commande initiale. La facturation s'appuie sur le document signé et non sur la commande, et l'avoir porte sur le bon écart. Les missions se transmettent même leurs valeurs par des variables de simulation, avec une valeur de repli si la mission précédente n'a pas été jouée.

Neuf services différents, neuf durées de 55 à 80 min. **La scénarisation n'appelait aucune correction.** Le détail chiffré du contrôle n'est pas reproduit ici : ce sont les réponses attendues des missions, et ce rapport est publié dans le dépôt.

### B. CMD150 : repères harmonisés, format conservé

Ce que l'élève voyait, comparé à une mission CEL-LOG :

| Repère | CEL-LOG | CMD150 avant | CMD150 après |
|---|---|---|---|
| Marque en tête | oui | **non** | oui |
| Service · classe · durée | oui | **non** | oui |
| Compétences visées | oui | **non** | oui |
| Position dans la suite | sans objet | **non** | « Étape 8 sur 9 du scénario » |
| Aides | 8 indices dépliables | 6 aides sur 56 questions | **50 aides sur 56** |

Trois causes trouvées et corrigées, toutes côté affichage :
- l'en-tête n'était posé que si la mission portait `bank` ou le module « Atelier logistique V4 » : la condition inclut désormais les missions de scénario ;
- trois services du scénario (`clientele`, `administratif`, `comptabilite`) manquaient à la table des repères, si bien que cinq missions sur neuf retombaient sur le repère générique « logistique » ;
- les compétences d'un scénario sont notées `{ref, evaluated}` et non comme du texte : elles étaient écartées à l'affichage.

**Le format n'a pas été uniformisé** : les étapes de CMD150 gardent leurs titres libres, ses trois temps, ses documents et son mécanisme d'aide en ligne. Aucun AC1→AC4 n'a été imposé, aucun indice dépliable ajouté.

Les 44 aides ajoutées (migration 20) rappellent une méthode, jamais un résultat. Les six questions laissées sans aide sont celles où la moindre indication donnerait la réponse. Barèmes, énoncés, documents et corrigés inchangés — vérifié après migration.

### C. CEL-LOG-02 : consigne AC3 raccourcie

De 202 à 163 caractères. Les deux conditions sont conservées, les exemples d'action aussi ; les subordonnées imbriquées disparaissent. Relu en navigateur. Quatre étapes et six documents inchangés.

### D. Couverture du référentiel : liste vérifiée

La liste des dix compétences sans activité a été recoupée avec les compétences portées par les **corrigés** (28 codes, sur des missions non examinées la veille : DST-01 à 04, PORT-INV-*, PORT-CEL-LOG-02). Aucun des dix codes n'y figure : la liste tient après recoupement de trois sources. La proposition « Un carton de 24, des commandes de 5 » est détaillée dans `rc9/COUVERTURE-COMPETENCES.md`. **Rien n'a été créé.**

### E. Deux défauts trouvés en chemin

- **#39, corrigé** : des boutons « Ouvrir à côté » se glissaient dans le catalogue. Comme la fenêtre déplace le bloc au lieu de le copier, un clic retirait une carte du catalogue. C'est arrivé pendant la recette : CMD150-08 a disparu et le compteur affichait « Étape 9 sur 8 ».
- **#37 et #38, non corrigés, décision pédagogique** : le barème réellement appliqué diffère de celui annoncé sur neuf missions, et la série CMD150 affiche des codes de compétences d'un référentiel interne alors que ses corrigés portent les codes officiels qui alimentent le portfolio.

### F. Données fictives

Conservées, comme convenu : neuf affectations d'essai en 2GATL-DEV, treize copies fictives, la note `RECETTE-RC9-FICTIF` et l'appréciation `T2-2026` sur TEST-ALPHA.

---

# Lot 9 — essais du 23/12 au soir

Base **gatl-dev** uniquement. Aucune publication sur `main`, aucune intervention sur gatl-pilote.

## Réellement exécuté dans un navigateur, avec un élève fictif

| Essai | Résultat observé |
|---|---|
| Copie d'une version antérieure, après bascule de l'affectation | bloc « Ma copie précédente · Version 1 · copie remise le 23/12 19:32 · Note publiée 3/20 », bouton « Voir cette copie » ; à l'ouverture : « Copie remise. », réponses restituées, correction au barème **de la version 1** |
| Brouillon d'une version antérieure | « Version 1 · brouillon enregistré le 23/12 19:57 », bouton « Reprendre cette copie » → « Brouillon récupéré. » avec le texte exact |
| Cohabitation de deux versions | brouillon de la version 2 (« Reprendre ») **et** copie de la version 1 listée en dessous, simultanément |
| Note publiée, vue élève | « ✅ Note finale de ton professeur : 12 / 17 · &lt;commentaire&gt; · C'est cette note qui compte » |
| Note non encore publiée | « ⏳ Ton professeur n'a pas encore publié de note finale pour cette copie. » |
| Barème corrigé, parcours complet sur une version 2 | ouverture, brouillon en ligne, remise (« Copie reçue par M. Khadiri à 20:26 »), correction par le professeur, publication, relecture élève |
| Distinction du provisoire | « Résultat automatique provisoire : 0 / 9 sur les réponses corrigées par la machine. S'y ajoutent 8 points pour les réponses rédigées… Barème total : 17 points. » |

## Vérifié par appel direct au serveur, sans passer par l'interface

| Contrôle | Résultat |
|---|---|
| Élève **sans** copie en version 1 demandant cette version | **refusé**, 401 MISSION_NON_AFFECTEE |
| Élève **avec** une copie en version 1 | les deux versions acceptées |
| Barème appliqué, CMD150-09 | version 1 : 9 · version 2 d'essai : **17**, égal aux points annoncés |
| Compétence portée par une rédaction notée | reste « à évaluer par le professeur » : une rédaction ne produit jamais de preuve |

## Effet de la courbe d'adoucissement, sur un barème de 17 points

| Score brut | Après courbe | Écart |
|---|---|---|
| 0 | 0 | — |
| 3 | 5 | +2 |
| 6 | 8 | +2 |
| 8,5 | 10,5 | +2 |
| 12 | 13,5 | +1,5 |
| 15 | 15,5 | +0,5 |
| 17 | 17 | — |

La courbe relève surtout le milieu de tableau, s'efface en haut et ne crée rien à partir de zéro. Le score brut reste conservé à côté de la note adoucie.

## Ce qui n'a pas été testé, et doit l'être par vous

- L'onglet « Corrections » du portail professeur avec **votre** session, et non une impersonation SQL.
- Les corrections d'affichage des lots 5 et 9 sur un **vrai Chromebook**. Ici, seules des fenêtres de 1366×768 et 1280×800 ont été mesurées dans un navigateur de bureau : c'est une simulation de résolution, pas un essai sur la machine des élèves.
- L'ouverture de la visibilité du portfolio pour une classe réelle : elle reste fermée sur la classe d'essai, donc l'affichage élève du portefeuille de compétences n'a jamais été vu.

---

# Lot 9, deuxième série — 23/12, 20 h 30 à 21 h

## Le cas demandé : un même élève a remis les versions 1 et 2

Construit sur CMD150-09 avec TEST-ALPHA, qui n'y avait aucune copie — **aucun brouillon existant n'a été touché**. Déroulé réel : affectation ramenée en version 1, remise, note 7/9 publiée, bascule en version 2, nouvelle remise, note 14/17 publiée.

| Ce qui est ouvert | Réponses affichées | Note affichée | Barème du corrigé |
|---|---|---|---|
| Copie de la version 2 (version affectée) | « Reponse fictive v2 » | 14 / 17 | 0/9 machine **+ 8 points rédigés**, total 17 |
| Copie de la version 1 (copie précédente) | « Reponse fictive version 1 » | 7 / 9 | 0/9 machine, **aucun point rédigé** |

Chacune ouvre bien la sienne. En base, les deux copies portent effectivement ces réponses et ces notes.

Captures : `rc9/captures/deux-versions-principale.png` et `deux-versions-anterieure.png`.

## Droits d'accès par version

Vérifiés par appel direct au serveur, sans passer par l'interface.

| Élève | Version 1 | Version 2 |
|---|---|---|
| TEST-ALPHA (copies sur les deux versions) | ouverture OK, corrigé de la version 1 | ouverture OK, corrigé de la version 2 |
| TEST-BRAVO (copie sur la version 2 seulement) | ouverture **refusée** (MISSION_NON_AFFECTEE), corrigé **refusé** (COPIE_NON_REMISE) | OK |

Un élève ne peut donc pas lire le corrigé d'une version où il n'a pas composé.

## Pages existantes rejouées

| Page | Résultat |
|---|---|
| `plateforme-eleves.html` (RC9) | connexion, catalogue et copies : **fonctionne** |
| `activites-gatl.html` | la page s'affiche ; son appel d'ouverture d'exercice **échoue (HTTP 300)** |
| `cap-bus-ligne-27.html` | la page s'affiche ; même échec sur l'ouverture |
| « Mon portfolio » | **échoue dans l'interface** : « Ton portfolio ne peut pas être chargé pour le moment. » (`cel_load_attempt` 300) |
| Monde 3D | même appel, même échec mesuré sur la forme de requête |

Cause unique : anomalie #43, les surcharges ambiguës laissées par mes migrations 24 et 25. Le correctif attend votre accord car il contient deux `drop function`. À noter : le portfolio échoue proprement, avec un message rassurant pour l'élève, sans page blanche.

**La production n'est pas concernée** : les pages publiées à la racine interrogent gatl-pilote, qui n'a reçu aucune de ces migrations. Je n'ai pas inspecté gatl-pilote.

## Limite de cette série

Les pages `activites-gatl.html` et `cap-bus-ligne-27.html` n'ont pas pu être parcourues jusqu'à l'ouverture d'un exercice dans l'interface : mes clics n'ont pas atteint les bons boutons, et le calendrier de vacances ferme l'accès. Pour elles, l'échec est établi sur **la forme exacte de la requête envoyée**, pas sur un parcours complet. Le portfolio, lui, a bien été vu en échec à l'écran.

---

# Migration 26 appliquée sur gatl-dev — 23/12, 22 h 15

Suppression des deux anciennes surcharges, après quatre tentatives dont la fenêtre de confirmation ne s'affichait pas. Vérifications complètes ci-dessous.

## Fonctions restantes

Il ne reste que les deux fonctions à paramètre de version facultatif, aucune autre.

| Fonction | Signature | search_path | ACL | Droit PUBLIC |
|---|---|---|---|---|
| `cel_load_attempt` | `p_token text, p_mission text, p_team uuid, p_version integer` | `public` | postgres, anon, authenticated, service_role | **0** |
| `gatl_s_correction` | `p_token text, p_mission text, p_version integer` | `''` | postgres, anon, authenticated, service_role | **0** |

Chacune porte le `search_path` et les ACL de l'ancienne qu'elle remplace.

## Appels, avec et sans version

Les sept formes d'appel réellement émises par le code passent désormais. Avant la migration, les cinq premières lignes renvoyaient HTTP 300.

| Appelant | Appel | Avant | Après |
|---|---|---|---|
| activites-gatl.html | sans version | HTTP 300 | **OK** |
| cap-bus-ligne-27.html | sans version | HTTP 300 | **OK** |
| pedagogie/portfolio.js | sans version | HTTP 300 | **OK** |
| monde 3D (entrepot.html) | sans version | HTTP 300 | **OK** |
| corrections.js (forme ancienne) | sans version | HTTP 300 | **OK** |
| plateforme-eleves.html (RC9) | avec version | OK | OK |
| corrections.js (RC9) | avec version | OK | OK |

## Accès autorisés et refusés

Inchangés, donc toujours étanches.

| Élève | Version 1 | Version 2 |
|---|---|---|
| TEST-ALPHA (copies sur les deux) | ouverture OK · corrigé de la version 1 | ouverture OK · corrigé de la version 2 |
| TEST-BRAVO (copie sur la version 2) | **MISSION_NON_AFFECTEE** · **COPIE_NON_REMISE** | OK |

## Les deux copies d'un même élève

| Copie ouverte | Réponses | Note | Barème du corrigé |
|---|---|---|---|
| Version 2 | « Reponse fictive v2 » | 14 / 17 | 0/9 machine + 8 points rédigés, total 17 |
| Version 1 | « Reponse fictive version 1 » | 7 / 9 | 0/9 machine, aucun point rédigé |

## Les cinq parcours

| Parcours | Résultat |
|---|---|
| Portail élève | 35 cartes au catalogue, aucune erreur JS |
| **Mon portfolio** | **réparé** : affiche « Mon portfolio de compétences » ; le message « ne peut pas être chargé » a disparu |
| Activités GATL | la page se charge, aucun appel en échec |
| CAP Bus ligne 27 | la page se charge, aucun appel en échec |
| Monde 3D | rendu obtenu (canvas), élève placé à l'étape 1 |

Deux codes résiduels, qualifiés et **non imputables à la migration** : `cel_get_mission` 401 `MISSION_NON_AFFECTEE` sur le portail (sondage d'une mission non affectée à la classe) et `cel_game_start` 400 `ACTIVITE_VERROUILLEE` en 3D (prérequis non validés pour l'élève fictif, déjà visible au catalogue sous « Prérequis à valider »). Aucune de ces deux fonctions n'a été touchée par les migrations 24 à 26.

## Conservation des données

| Compteur | Valeur |
|---|---|
| Copies | 20, dont 13 brouillons et 7 remises |
| Notes | 5, toutes publiées |
| Classe d'essai | 12 copies, dont 5 brouillons |
| Instantanés | 41 |
| Évaluations de compétences | 19 |

Aucun brouillon supprimé, y compris celui de TEST-BRAVO en version 1.

## Ce qui a été joué dans l'interface, et ce qui a été appelé directement

Distinction demandée, et elle compte : un appel direct prouve qu'un droit ou un barème est correct, il ne prouve pas qu'un élève voit la bonne chose.

**Réellement parcouru dans le navigateur, avec un élève fictif :**

| Parcours | Ce qui a été vu à l'écran |
|---|---|
| Portail élève | connexion, 35 cartes au catalogue, aucune erreur JS |
| Copie de la version 2 | « Reponse fictive v2 », note 14/17, « 0/9 machine + 8 points rédigés, total 17 » |
| Copie de la version 1 | « Reponse fictive version 1 », note 7/9, « 0/9 machine », aucun point rédigé mentionné |
| Mon portfolio | avant la migration 26 : « Ton portfolio ne peut pas être chargé » ; après : « Mon portfolio de compétences » |
| Activités GATL | page chargée, aucun appel en échec |
| CAP Bus ligne 27 | page chargée, aucun appel en échec |
| Monde 3D | canvas rendu, élève placé à l'étape 1 |

**Vérifié par appel direct au serveur, sans interface :**

| Objet | Résultat |
|---|---|
| Les 7 formes d'appel du code, avec et sans version | toutes OK après la migration 26 ; 5 d'entre elles renvoyaient HTTP 300 avant |
| Accès d'un élève à une version où il n'a pas composé | refusé : MISSION_NON_AFFECTEE à l'ouverture, COPIE_NON_REMISE au corrigé |
| Accès d'un élève à une version où il a composé | accordé, avec le corrigé de cette version-là |
| Barème appliqué par version de CMD150-09 | version 1 : 9 · version 2 : 17 |
| Courbe d'adoucissement sur 17 points | relevée pour 7 valeurs de score brut |
| Migration 27 réécrite | exécutée dans une transaction annulée : 9 versions créées en brouillon, CMD150-09 ignorée avec motif, rien conservé |
| Retour arrière de la migration 26 | exécuté dans une transaction annulée, ACL contrôlées, rien conservé |

**Les deux pages Activités GATL et CAP Bus n'ont pas été parcourues jusqu'à l'ouverture d'un exercice** dans l'interface : mes clics n'ont pas atteint les bons boutons et le calendrier de vacances ferme l'accès. Pour elles, c'est la forme exacte de la requête qui a été vérifiée, pas le parcours complet.

## Ce qui reste à tester par vous, et que je ne peux pas faire ici

| À vérifier | Pourquoi je ne peux pas |
|---|---|
| L'onglet « Corrections » du portail professeur | tous mes essais côté professeur passent par une impersonation SQL, jamais par votre vraie session authentifiée |
| La saisie et la publication d'une note depuis votre interface | idem : j'ai appelé `cel_t_grade` directement, pas cliqué dans votre écran |
| Les corrections d'affichage des lots 5 et 9 sur un **vrai Chromebook** | je n'ai mesuré que des fenêtres de 1366×768 et 1280×800 dans un navigateur de bureau. C'est une simulation de résolution, pas un essai sur la machine des élèves : polices, barre d'outils, échelle d'affichage et pavé tactile peuvent différer |
| L'ouverture de la visibilité du portfolio pour une classe réelle | elle est fermée sur la classe d'essai, donc l'affichage élève du portefeuille de compétences n'a jamais été vu |
| L'ouverture d'un exercice depuis Activités GATL et CAP Bus | voir ci-dessus : parcours non joué jusqu'au bout |
