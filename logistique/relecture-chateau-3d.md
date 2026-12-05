# Relecture de Château d’Épluches Log 3D

Cette version relie l’entreprise 3D à l’Atelier GATL. Le code personnel existant passe par `gatl_portal_login`. La session opaque est partagée avec l’Atelier sur la même origine et dans le même onglet. Le serveur conserve ses contrôles d’affectation, de version, de propriété et d’accès professeur.

- La mission des trois palettes est accessible depuis le personnage Mehdi si elle est affectée et débloquée. Elle ouvre la copie normale de l’Atelier dans le monde 3D. Les missions qui ont déjà un lecteur 3D gardent leur fonctionnement et leurs barèmes.
- L’espace professeur filtre les copies par classe et mission. Il interroge le serveur toutes les 15 secondes sur l’écran de suivi. Les copies natives déclenchent déjà des sauvegardes après les changements et disposent désormais d’un rappel toutes les 30 secondes.
- Le tableau de compétences indique la provenance des niveaux. Les résultats automatiques sont à confirmer. Les exports CPRO préparent un report manuel. La correspondance avec la grille réellement utilisée par les 2GATL1 doit être validée à partir d’une grille vierge ou anonymisée.

## Recette à demander à Claude

Utilise des données fictives. Ouvre l’Atelier et le monde 3D dans le même onglet avec un code de test. Vérifie le chargement d’une mission affectée, le refus d’une mission verrouillée, la reprise de la même copie après retour à l’Atelier et la mise à jour du suivi. Essaie le barème sur une mission native et la correction manuelle d’une mission de la banque. Vérifie que le tableau CPRO distingue propositions automatiques et niveaux saisis par le professeur.

Vérifie sur Chromebook les contrôles clavier et souris ainsi que le chargement du décor. Le mode de démonstration local utilise le code fictif `DEMO-0001`. Il ne permet pas de confirmer une connexion réelle ni une écriture dans la base. Pour la validation de bout en bout, utilise un élève fictif affecté à la mission dans un environnement de recette.

L’HTML 3D est autonome. Ses modules lisibles sont regroupés dans l’objet JSON `cel-package`, sous `modules`. Les changements concernent `session.js`, `config.js`, `monde3d.js`, `mission.js`, `save.js`, `eleve.js` et `prof.js`. L’entrée de recette prévue après validation est `logistique/chateau-epluches-log-3d.html#!monde3d.html`.
