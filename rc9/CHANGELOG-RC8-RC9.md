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
