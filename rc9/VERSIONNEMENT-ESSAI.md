# Versionnement des missions — étude et essai réel sur gatl-dev

Essai mené le 23/12/2026 au soir sur CEL-LOG-69, mission qui portait déjà deux copies remises, dont une notée et publiée. Aucune copie n'a été modifiée ni recalculée.

## Le mécanisme, tel qu'il existe

| Élément | Comportement vérifié |
|---|---|
| `cel_missions` | une ligne par `(id, version)`, chacune avec son statut `draft` / `published` / `archived` |
| `cel_attempts` | une copie est rattachée à une version précise ; la clé d'unicité porte sur `(propriétaire, mission, version)` — un même élève peut donc avoir une copie par version |
| `cel__resolve_version` | si l'affectation de la classe **épingle** une version, c'est elle qui est servie ; sinon la plus haute version publiée |
| `cel_t_set_mission_status` | refuse de repasser en brouillon une version à laquelle des copies sont rattachées |
| `gatl_s_correction` | relit le corrigé **de la version de la copie**, pas de la version courante |
| `cel_submit_attempt` | seul point où le score est calculé ; aucune autre fonction ne le recalcule |

Jusque-là, tout va dans le bon sens.

## L'essai

1. Création d'une version 2 de CEL-LOG-69, énoncé identique, barème de la question rédigée porté de 4 à 6 points (donnée fictive). Barème total : 20 → 22.
2. Publication de la version 2. **L'affectation de la classe restait épinglée sur la version 1** : rien n'a changé pour les élèves, et `cel__resolve_version` continuait de renvoyer 1. Publier une version ne bascule donc pas une classe.
3. Bascule volontaire de l'affectation sur la version 2.
4. Un deuxième élève fictif ouvre la mission : sa nouvelle copie est bien créée **sur la version 2**, tandis que les deux copies existantes restent **sur la version 1** avec leur barème enregistré de 20.

## Le défaut que l'essai révèle

**Après la bascule, l'élève qui avait déjà remis ne voit plus sa copie ni sa note.**

| Avant la bascule | Après la bascule |
|---|---|
| bouton « Voir ma copie » | bouton « Ouvrir l'exercice » |
| « Note publiée · 3/20 · <commentaire> » | plus aucune note affichée |
| bloc « Ma correction » présent | absent |
| — | l'élève peut repartir sur une copie vierge |

En base, rien n'est perdu : les deux copies, leurs scores et la note publiée sont intacts. C'est l'affichage qui décroche, et la cause est précise — le catalogue apparie la copie sur la version servie :

```js
const work = attempts.find(a => a.mission_id === item.id && a.mission_version === item.version && ...);
```

Dès que la classe passe à la version 2, la copie de version 1 ne correspond plus. Le bouton redevient « Ouvrir l'exercice », la note disparaît, et la correction n'est plus atteignable.

**Conclusion : créer une version 2 ne suffit pas.** Sur la base de production, où 27 copies remises attendent d'être notées, une bascule ferait disparaître leur travail de la vue des élèves.

## Retour arrière : vérifié

Ré-épinglage de l'affectation sur la version 1, suppression du brouillon d'essai, archivage de la version 2. Contrôle immédiat côté élève : « Note publiée · 3/20 », bouton « Voir ma copie », bloc de correction de nouveau présent, mention « Copie remise ». **Le retour arrière est complet et instantané**, puisqu'il ne touche qu'une ligne d'affectation.

## Ce qu'il faudrait corriger avant d'envisager une bascule

Trois pistes, par ordre de simplicité :

1. **Apparier la copie sur la mission, pas sur la version** : rechercher la copie la plus récente quelle que soit sa version, et indiquer le cas échéant qu'elle porte sur une version antérieure. C'est la correction la plus directe ; elle demande de décider ce qui s'affiche quand l'élève a une copie sur chaque version.
2. **Lister les copies par version** dans la vue élève, ce qui est plus juste mais plus lourd.
3. **Ne pas basculer les classes qui ont des copies remises** : réserver la nouvelle version aux classes qui n'ont pas encore travaillé la mission. C'est une règle d'exploitation, sans développement, mais elle ne règle rien pour une classe en cours d'année.

Aucune de ces pistes n'est engagée : le choix dépend de ce que vous voulez que l'élève voie.

## État laissé sur gatl-dev

Version 2 de CEL-LOG-69 **archivée**, affectation **ré-épinglée sur la version 1**, brouillon d'essai supprimé, copies et notes existantes intactes. Une exception horaire a été ouverte pour l'élève fictif TEST-BRAVO jusqu'au 23/12 à 21 h 10, heure de Paris.
