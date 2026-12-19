# Étude · Correction automatique des copies manuscrites (RC9, 19/12/2026)

## Ce que fait l'outil « 📝 Copies papier » après le lot 3
| Besoin | État |
|---|---|
| Importer des photos (plusieurs fichiers) et des PDF de plusieurs pages | ✅ navigation page par page, rotation et zoom |
| Reconnaître les réponses manuscrites | ⚠ **expérimental** : lecture dans le navigateur (Tesseract.js, modèle français). Fiable sur une écriture appliquée en capitales, faible sur l'écriture cursive des élèves |
| Comparer au corrigé et proposer des points question par question | ✅ à partir de la réponse lue (saisie ou copiée depuis la lecture automatique), avec les mêmes règles de réussite partielle que la correction en ligne |
| Justifier les points proposés | ✅ justification générée (« attendu 57 ; lu 56 ; écart de 1,8 % : moitié des points »), modifiable |
| Signaler les réponses illisibles ou incertaines | ✅ statut par question (lisible / incertaine / illisible), alerte avant l'enregistrement |
| Modifier et valider chaque proposition | ✅ le professeur ajuste les points ; rien n'est enregistré sans son clic |
| Transmettre aux notes, au CPro et au portfolio | ✅ note sur 20, origine « copie papier », compétences visibles dans le Bilan CPro et le portfolio |

**Aucune copie ne quitte l'ordinateur du professeur.** Depuis le lot 4, pdf.js, Tesseract et le modèle français sont **hébergés dans la plateforme** (`pedagogie/vendor/`, 16 Mo) : aucun CDN extérieur n'est appelé.

## Pourquoi la reconnaissance reste partielle
Les moteurs gratuits qui tournent sur l'ordinateur (Tesseract, TrOCR) sont entraînés surtout sur du texte imprimé, ou sur de l'écriture anglaise. Sur des copies de lycéens (cursive, ratures, accents), ils se trompent souvent sur les mots. Ils sont un peu plus fiables sur les nombres et les cases cochées bien lisibles.

## Options pour aller plus loin
| Option | Qualité attendue sur l'écriture d'élèves | Coût | Confidentialité |
|---|---|---|---|
| A. Lecture locale améliorée : modèle TrOCR « handwritten » dans le navigateur (transformers.js) + zones de réponse prédéfinies sur des copies imprimées depuis la plateforme | Moyenne pour les nombres et les mots courts ; faible pour les phrases | Gratuit ; téléchargement d'environ 250 Mo par poste ; lent sur Chromebook | ✅ rien n'est envoyé |
| B. Copies papier à cases (QR code de l'élève, cases à cocher, chiffres dans des cases) lues par la plateforme | Bonne pour les QCM, nombres et tableaux | Gratuit ; nouveaux sujets imprimables à générer | ✅ rien n'est envoyé |
| C. Service d'IA de vision (par exemple l'API Claude d'Anthropic ou un service de reconnaissance d'écriture d'un grand fournisseur) appelé depuis une fonction serveur | Bonne à très bonne, y compris pour les phrases, avec un indice de confiance | Environ 0,01 à 0,04 € par page selon le service, soit quelques euros par devoir pour une classe | ❌ **données personnelles d'élèves mineurs** : accord de l'établissement, avis du délégué à la protection des données (DPO) de l'académie, contrat de sous-traitance (RGPD art. 28), hébergement et non-réutilisation des données à vérifier, information des familles. Clé d'API à stocker côté serveur (Supabase), jamais dans une page |

## Recommandation
1. Utiliser dès maintenant l'outil tel qu'il est : copie affichée, lecture locale expérimentale, propositions justifiées et validation par le professeur.
2. Développer ensuite l'option B pour les devoirs sur table : un sujet imprimé avec zones et cases rend la lecture fiable sans service extérieur.
3. N'envisager l'option C qu'après accord écrit de l'établissement et avis du DPO. Elle exigerait aussi une fonction serveur dédiée et un budget. **Rien n'a été envoyé à un service extérieur.**


## Lot 4 · Mesures sur des copies FICTIVES (19/12/2026)
Copies générées avec des polices manuscrites de synthèse (Kalam, Caveat, Indie Flower), sur papier à carreaux, au propre ou en « photo » (légère rotation et flou). **Ces polices sont plus régulières qu'une vraie écriture d'élève : les chiffres ci-dessous surestiment la fiabilité réelle.**

| Copie | Erreurs de caractères | Confiance annoncée | « 57 » bien lu |
|---|---|---|---|
| Imprimée, propre | 1 % | 92 % | oui |
| Imprimée, photo | 0 % | 93 % | oui |
| Kalam, propre | 2 % | 90 % | **non** (« S7 ») |
| Kalam, photo | 2 % | 91 % | **non** (« S7 ») |
| Indie Flower, propre | 6 % | 79 % | **non** (« 54 ») |
| Caveat, propre | 2 % | 85 % | oui |
| Caveat, photo | 3 % | 83 % | **non** (« 5? ») |
| Copie courte « Q3 : 57 / Q6 : b » (Kalam) | numéros des questions mal lus (« Qa. », « Q :h ») | 58 % | — |

**Conclusion : la lecture locale n'est pas fiable pour noter.** Elle se trompe justement sur les chiffres, là où une erreur change la note. Elle peut aider à relire, jamais remplacer la lecture du professeur. Le pré-remplissage reste volontairement prudent : il n'écrit une réponse que s'il reconnaît « Qn : ». Il corrige les confusions typiques (S → 5, O → 0, I → 1) et marque la réponse « incertaine ». Sur la copie courte, il n'a rien rempli, et c'est le comportement attendu.

## Piste locale sur Windows avec une carte RTX 4070 (12 Go)
| Solution | Mise en place | Intérêt | Limites |
|---|---|---|---|
| **Ollama + modèle de vision** (par exemple `qwen2.5vl:7b`, environ 6 Go en mémoire vidéo, ou `llama3.2-vision:11b`, environ 8 Go) | Installer Ollama pour Windows, `ollama pull qwen2.5vl:7b`, définir la variable `OLLAMA_ORIGINS=https://akhadiri-stack.github.io`, relancer Ollama | Bien meilleure lecture de l'écriture manuscrite que Tesseract ; tout reste sur le PC. **Bouton « 🧠 Lecture IA locale (Ollama) » déjà ajouté à l'outil** | Non testé ici (pas de carte graphique dans l'environnement de test) ; quelques secondes par page ; à valider sur des copies anonymisées. Il peut « deviner » un mot : il faut lui demander d'écrire [illisible] |
| TrOCR (Microsoft) ou PaddleOCR en Python avec CUDA | Python, PyTorch et CUDA ; petit serveur local | Rapide sur une RTX 4070 | Modèles entraînés surtout sur l'anglais ; installation plus technique |
| Tesseract local (actuel) | Aucune | Fonctionne sur tous les postes, y compris les Chromebook | Peu fiable sur les chiffres manuscrits |

Un dossier `.ollama` existe dans votre dossier personnel : Ollama est peut-être déjà installé sur votre PC. Pour l'essayer : installez un modèle de vision, autorisez la plateforme avec `OLLAMA_ORIGINS`, puis testez sur 3 à 5 copies **anonymisées**. Je pourrai ensuite mesurer la fiabilité réelle de la même façon que ci-dessus.
