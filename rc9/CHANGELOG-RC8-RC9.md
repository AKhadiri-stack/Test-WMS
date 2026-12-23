# Journal des modifications depuis la RC8

## RC8 finale · 19/12/2026
- `1816261` · Portfolio professeur par élève : appréciation CPro par activité, bilan et appréciation du trimestre (dates modifiables), impression ; traces historiques dans le portfolio élève. Base de test : table `gatl_portfolio_appreciations` et deux fonctions professeur.
- `d8cb331` · Démarche des personnages (magasin et entrepôt 3D) : pieds toujours de leur côté, pas déclenché avant croisement, bassin qui ne devance plus les pieds, rotation adoucie, pied levé lors des pivots.

## RC9 · lot 1 · 19/12/2026 (branche `dev/rc9`)
- `b99ed07` · Portfolio professeur : portfolio rédigé par l'élève intégré (profil, autoévaluation, missions, stages) ; colonne « Nature des preuves » (évaluée / estimée / positionnée) ; légende des pastilles. Portfolio élève : référentiel 2025 vérifié, avertissement retiré.
- Interface des exercices (`plateforme-eleves.html`, `logistique/atelier.js`) : réponses de type « short » limitées à 40 caractères par défaut (réglable par question avec `maxLength`), avec indication dans le champ.
- `recette-rc8/test-inventaire-20261211/` : 3 liens cassés réparés.
- Base de test gatl-dev :
  - migration `rc9_fusion_brouillons_meme_eleve` (correctif de perte de données) ;
  - CEL-LOG-57 / pourquoi limité à 100 caractères ;
  - ouvertures exceptionnelles n° 28 et 29 (TEST-ALPHA et TEST-BRAVO, jusqu'au 19/12 vers 9 h 15) ;
  - codes de TEST-ALPHA et TEST-BRAVO remplacés ;
  - copies et notes de recette sur PORT-CEL-LOG-02 et PORTFOLIO (élèves fictifs).
- Documents : `rc9/` (rapport de tests, anomalies, inventaires, migrations, procédures).

## Production · 19/12/2026, 03 h 31 (accord explicite d'Alix)
- gatl-pilote : migration `rc9_fusion_brouillons_meme_eleve` (fonction `cel_save_attempt` uniquement, droits inchangés). Ancienne définition conservée dans `rc9/migrations/retour-arriere-cel_save_attempt-gatl-pilote-20261219.sql`. Aucune page de production modifiée.

## RC9 · lot 2 · 19/12/2026 (branche `dev/rc9`, base gatl-dev)
- `17ccaa1` · Notation partielle (`cel__score_item`) : mise en ordre (crédit selon les paires bien placées), choix multiples (−0,5 par case en trop, tout cocher = 0), calculs (50 % si l'écart est de 2 % au plus) ; option `"strict": true` par question. Migration 04.
- `b86a8b4` · Documents flottants : documents commerciaux des TP reconnus ; nouvelle analyse quand une section cachée s'affiche.
- `b23507c` · Entrepôt 3D sur Chromebook : distance d'affichage de 150 m et brouillard ajusté (y compris par la météo).
- `316bf3b` · Référentiel CPro complet (72 codes officiels) ; dates des trimestres sur le serveur (migration 05) ; scripts de retour arrière pour toutes les migrations.
- `952ff7e` · Onglet professeur « 📝 Copies papier » (correction assistée, note et CPro) ; Bilan CPro : évaluations sans copie en ligne et évaluations du professeur reconnues (migrations 06 et 07).
- Documents : `AUDIT-PEDAGOGIQUE.md` (64 missions), compléments du rapport de tests, des anomalies et de l'inventaire.
- CAP R : module « 🎭 Jeux de rôle au volant » (`modules-capr/jeux-de-role.html`) : 8 situations professionnelles jouées en trio, cartes de rôle, minuteur de 3 min, grille d'observation sur 20, retour du conducteur, impression des cartes ; inscrit dans l'accueil CAP R, l'espace professeur et la base (migration 08).
- Base de test : élève fictif TEST-ECHO (CAP-DEV) avec nouveau code et ouverture exceptionnelle n° 30 ; CAPR-ROLES ouvert pour CAP-DEV.

## RC9 · lot 3 · 19/12/2026
- `5afc580` · Résultats des 20 modules d'entraînement envoyés au serveur (`modules-entrepot/resultats-modules.js`, `gatl_module_submit`, table `gatl_platform.module_runs`) ; historique, preuves CPro (correspondances proposées, modifiables) et portfolios. Migration 09.
- `32e5f3c` · Copies papier : photos multiples et PDF multipages, lecture automatique expérimentale dans le navigateur, statut de lecture et justification par question. Étude technique, coûts et confidentialité : `ETUDE-CORRECTION-MANUSCRITE.md`.
- `72b6387` · Enrichissement de RH-ACCUEIL-01, LOG-INV-01 et ECO-CONTRAT-01 : objectifs, indices progressifs, aides et explications de correction. Migration 10, publique, sans corrigés.

### Lot 4 (en cours)
- Copies papier : pdf.js et tesseract.js hébergés localement (plus de CDN), PDF multipage vérifié, mesures OCR sur copies fictives (non fiable pour noter), option Ollama locale, pré-remplissage prudent.
- Modules d'entraînement : file d'attente hors connexion, nouvelles tentatives automatiques (chargement, retour réseau, chaque minute), anti-doublon, accusé de réception, rattachement strict à l'élève.
- Indices progressifs pour 10 missions prioritaires et objectifs pour 4 (migration 12, gatl-dev). Les devoirs sur table n'ont pas d'indices.
- Correction : la fiche de présentation ne plante plus quand les compétences sont décrites par des objets (`schemas.js`).
- Entrepôt 3D : la liste des obstacles est exposée sur l'accès de débogage (`?debug=1`) pour les tests de collision automatiques.
- CEL-LOG-66 : réponses défendables acceptées et justification notée (décision d'Alix, `JOURNAL-PEDAGOGIQUE.md`).
- Notation : une question à choix peut accepter plusieurs réponses (migration 13, gatl-dev) ; outil copies papier adapté.
- Migration 11 renforcée (envois simultanés), prête mais pas encore appliquée.
- Intégration des deux commits du 19/12 au soir (progression GATL et exercices 3D, avancement prévu et déclaré) dans `dev/rc9`.
- Entrepôt 3D : marchandises variées (3 familles de cartons par référence, palettes CHEP, film étirable transparent).
- Entrepôt 3D : le panneau « Mon parcours » se replie pendant les missions.
- Diffusion des corrections après remise (migrations 14 et 15, gatl-dev) : un seul mécanisme (`cel_corrige_access`), corrigé envoyé uniquement aux copies remises dans tous les modes, correction détaillée pour l'élève (`gatl_s_correction`), onglet professeur « ✅ Corrections » (`pedagogie/corrections.js`).
- Entrepôt 3D : tenue « cour » du stagiaire (gilet haute visibilité sans casque à l'extérieur).
- Rapport `DUREES-MISSIONS.md` : charge estimée de 69 missions comparée à la durée annoncée (estimation, pas une mesure en classe).
- Enrichissement de CEL-LOG-67, 68, 75 et 77 (migration 16 : énoncés ; corrigés et explications à part) ; schémas documentaires dessinés par la plateforme (`illustrations.js`, documents `{illustration: …}`).
- Intégration des trois branches de Nova (missions 78/79/81/86/87, vues et marche 3D, fiabilisation) ; migrations renumérotées 17 et 18.
- Correction : l'indicateur de lieu de l'entrepôt 3D fonctionne de nouveau (régression du 23/12).
- Les documents qu'aucune étape ne cite s'affichent désormais après les étapes, sous « Autres documents de la mission ».
- Entrepôt 3D : lumière d'ambiance intérieure (dessous des palettes, lisses et étiquettes lisibles), sans appel de dessin supplémentaire.

## 23/12/2026 — fin de recette lot 4g

- Documents non cités par une étape : affichés après la dernière étape (`plateforme-eleves.html`). Les situations complémentaires n'ouvrent plus la mission.
- Migration 19 : schéma « stock en dents de scie » ajouté au document DR2 de CEL-LOG-87. Barème inchangé.
- Lumière d'ambiance intérieure de l'entrepôt (`entrepot-v34-portail.html`).
- Recette du quai jouée jusqu'au bilan noté dans les deux sens, chargement et déchargement : 17/20 avec le détail du barème.
- Remontée des notes et des compétences CPro vérifiée en base avec des données fictives.

## 23/12/2026 — lot 5

- Intégration de la PR 12 (branche `audit/rc9-quai-vue-fourches`) : camion d'exercice lisible, vue fourches utilisable, consignes distinctes entre chargement et déchargement, camions de décor masqués pendant l'exercice.
- Correction du bandeau de consigne 3D qui rendait le bouton « Replier » incliquable en 1366×768.
- Correction de la pile de documents qui masquait le bouton « Rendre mon travail » en 1366×768 et 1280×800.
- Titres des portails harmonisés, numéros de version internes retirés de l'affichage.
- Message en français lorsque le champ de code est laissé vide.
- Bilan annuel : non-synchronisation entre appareils dite explicitement, dates au format français.
- Analyse de couverture du référentiel et trois exercices proposés (`rc9/COUVERTURE-COMPETENCES.md`).

## 23/12/2026 — lot 6

- CMD150 : chaîne des neuf missions vérifiée d'un bout à l'autre, aucune incohérence de scénario.
- CMD150 : en-tête, service, compétences et position dans la suite désormais affichés ; format des étapes inchangé.
- Migration 20 : 44 aides méthodologiques sur la série CMD150 (50 questions sur 56 en portent une).
- Migration 21 : consigne AC3 de CEL-LOG-02 raccourcie de 202 à 163 caractères, deux conditions conservées.
- Correction des boutons « Ouvrir à côté » parasites dans le catalogue, qui pouvaient en retirer une carte.
- Libellés de service accentués (Clientèle, Comptabilité).
- Barème annoncé contre barème réel et double vocabulaire de compétences : documentés, laissés à l'arbitrage du professeur.
