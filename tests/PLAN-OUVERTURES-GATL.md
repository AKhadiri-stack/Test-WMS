# GATL — Tests de non-régression des ouvertures

## Objectif
Une affectation professeur déverrouillée et non expirée doit apparaître dans le catalogue de l'élève de la classe concernée, puis s'ouvrir, enregistrer les réponses et permettre la remise de la copie.

## Prérequis
- Environnement de préproduction isolé, sans élèves réels.
- Deux comptes élèves fictifs, un compte professeur de test et trois missions fictives : une mission individuelle, une mission en binôme et une mission à plusieurs étapes.
- Ne jamais utiliser un code d'accès d'élève réel dans les scripts ou dans les journaux.

## Cas de test obligatoires
| ID | Action | Résultat attendu |
|---|---|---|
| OUV-01 | Professeur ouvre une mission à la classe | Mission visible par chaque élève de cette classe |
| OUV-02 | Professeur ferme la mission | Mission non lançable après rafraîchissement |
| OUV-03 | Professeur ouvre une mission à un élève | Accessible seulement à l'élève autorisé |
| OUV-04 | Élève clique « Ouvrir l'exercice » | Page d'exercice affichée, sans erreur JavaScript |
| OUV-05 | Élève saisit une réponse | Sauvegarde confirmée par le serveur |
| OUV-06 | Élève ferme et rouvre l'onglet | Réponses précédentes restaurées |
| OUV-07 | Élève remet la copie | Accusé de réception et copie verrouillée |
| OUV-08 | Professeur consulte la copie | Copie et statut remis visibles |
| OUV-09 | Élève sans affectation tente d'ouvrir la mission | Accès refusé par le serveur |
| OUV-10 | Mission avec date limite passée | Fermeture conforme à la date |
| OUV-11 | Mission avec documents et fenêtres flottantes | Documents consultables sans bloquer la réponse |
| OUV-12 | Réseau interrompu pendant une saisie | Brouillon conservé, reprise sans perte |

## Contrôles de base en lecture seule
- Les affectations actives doivent pointer vers une version de mission publiée ou archivée autorisée.
- Les missions ouvrables doivent posséder un tableau `steps` non vide.
- Les erreurs des services annexes (progression, présentation) ne doivent pas empêcher l'ouverture.
- Aucun verrou de progression implicite ne doit annuler une ouverture explicite du professeur.

## Critères de publication
Aucun échec sur OUV-01, OUV-02, OUV-04, OUV-05, OUV-06, OUV-07, OUV-08 et OUV-09. Tester au moins Chrome et Chromebook. Conserver un rapport daté avec résultats, captures anonymisées et numéro de commit.

## Situation au 14 décembre 2026
- Corrections du catalogue et du bouton d'ouverture déjà appliquées sur le dépôt principal.
- Audit Supabase en lecture seule : 121 affectations actives et non expirées.
- Tests avec navigateur et comptes fictifs : **non exécutés**.
- Aucune conclusion de réussite de bout en bout tant que les tests n'ont pas été exécutés.
