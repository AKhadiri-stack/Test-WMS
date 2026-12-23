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
