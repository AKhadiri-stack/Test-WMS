# Proposition : preuves des questions manuelles

**Travail de recette, non installé et non validé.** Ne pas exécuter les définitions comme migration avant revue, vérification de l'état courant et tests transactionnels ; ne pas intervenir sur gatl-pilote ou la production.

Le 24 décembre 2026, `gatl_t_cpro_preuves(uuid,timestamptz)` sur gatl-dev était unique, `SECURITY DEFINER`, avec `search_path` vide et des droits `postgres`, `authenticated`, `service_role`, sans droit `PUBLIC` ou `anon`. Empreinte MD5 de la définition renvoyée par `pg_get_functiondef` : `e78d3e73f6566352851b6fff6c89da77`. Les fichiers `.sql.txt` sont des définitions de référence et de proposition, pas une migration prête à lancer.

## Constat

Le test existant exclut une question manuelle si `g.item_points` est nul. Or cette colonne vaut généralement `{}` après une note globale ; l'item absent est alors traité comme 0. Sur deux copies fictives CMD150-09 v2, la preuve C3.4.1 contient 0/17, dont 8 points de rédaction non détaillés. Il ne faut pas conclure de cette observation que toutes les copies ou les classes réelles sont affectées.

## Proposition

- Une question manuelle ne produit une preuve chiffrée que si ses points détaillés sont présents comme nombre ; un zéro explicite est donc accepté.
- En présence d'une rédaction en attente, une note globale seule ne sert pas de preuve de remplacement pour toute la mission.
- Une trace « à évaluer » est ajoutée pour une question manuelle en attente lorsqu'un rattachement CPro précis est défini. Les questions sans rattachement restent à étudier pédagogiquement : aucun code n'est inventé.
- Pour les exercices à banque, seuls les items présents dans le détail de la copie sont considérés comme tirés. Si le détail est absent et que la banque contient des rédactions, la note globale n'est pas promue en preuve : une question précise ne peut pas être identifiée avec certitude.
- L'attente est comptée par copie et compétence, et non par nombre de questions rattachées à cette même compétence.
- La signature, les contrôles d'appartenance, les autres sources de preuve et les niveaux validés ne sont pas volontairement modifiés.

## Contrôles effectués sans écriture

La requête `verification-lecture.sql` exécute le SELECT complet proposé et n'affiche qu'un agrégat sur la classe fictive. Résultat : deux preuves sur 9 points et deux traces en attente pour la version 2 ; la version 1 reste sur 9. Deux variantes de la requête simulent en mémoire des points détaillés de 0 et de 4 : les deux copies de version 2 produisent respectivement 0/17 et 4/17, sans trace en attente. Aucun score n'a été changé en base.

La comparaison de toutes les preuves de la classe fictive ne montre que des différences liées aux questions manuelles sur CMD150-09, CEL-LOG-69 et PORT-CEL-LOG-02 ; aucune trace de niveau professeur n'a changé dans cet essai. Les sept cas de filtrage (automatique, absence, objet vide, null, zéro, quatre, texte) ont été contrôlés par SELECT. Les 82 questions manuelles des versions publiées possèdent une valeur numérique dans le champ points au moment de ce contrôle.

Deux autres simulations en lecture seule ont été faites sur CEL-LOG-69 : ajouter virtuellement à la banque une question manuelle non tirée ne modifie pas les preuves ; effacer virtuellement le détail de la copie fait apparaître « à évaluer » au lieu de promouvoir la note globale. Rien n'est écrit dans les copies ou les questions.

## Avant toute installation

Vérifier l'empreinte actuelle et les droits ; relire la correspondance des questions sans code explicite ; tester le remplacement dans une transaction annulée avec une classe fictive, les droits et les refus d'accès ; vérifier les copies avec rédaction seule, les groupes, les anciennes versions et les notes détaillées ; vérifier la concurrence, les interfaces professeur et élève et l'absence de régression dans les autres sources. Réaliser aussi la revue de sécurité. L'essai de SELECT ne remplace pas ces contrôles.
