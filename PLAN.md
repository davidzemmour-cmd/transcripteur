# Feuille de route du Transcripteur

Ce fichier est la référence commune pour tous les fils de travail. Le tenir à jour à chaque étape terminée.

## Règles

1. **Usage personnel uniquement.** L'appli n'est pas destinée à être diffusée ni utilisée par d'autres.
2. **La clé Groq n'est jamais dans le code.** Elle est saisie dans Réglages et reste sur l'appareil. Ne jamais l'écrire dans un fichier du dépôt, un commit, une pull request ou un message.
3. **Une étape à la fois, avec une pull request.** Chaque étape (ou correctif) a sa propre branche et sa propre pull request. On ne commence l'étape suivante qu'après la fusion de la précédente.

## Étapes faites

| Étape | Contenu |
|---|---|
| 1 | Première page `index.html` pour la mise en ligne |
| 2 | Squelette avec quatre écrans et navigation |
| 3 | Écran Réglages avec la clé API Groq stockée sur l'appareil |
| 4 | Enregistrement au micro avec chronomètre et réécoute |
| 5 | Transcription en direct (Web Speech API) |
| 5 bis | Durée du lecteur corrigée et erreurs du direct affichées |
| 5 ter | Direct désactivé, temps de chauffe et fin d'enregistrement prolongée |
| 6 | Transcription Whisper via Groq à l'arrêt de l'enregistrement |
| 7 | Import d'un fichier audio et fonction commune `transcrireAudio` |
| 8 | Découpage des longs fichiers en morceaux coupés dans les silences |
| 9 | Copier, partager et télécharger la transcription en .txt |
| 10 | Historique des transcriptions (IndexedDB) |
| 11 | Installation sur Android et iPhone, avec les icônes |
| 11 bis | Transcrire le son des vidéos (MP4, MOV) |
| 11 ter | « Partager vers Transcripteur » (Android) |
| 12 | Anti-veille pendant l'enregistrement et la transcription |
| 12 bis | Micro coupé par le téléphone, phrases inventées par Whisper, relance du micro |
| 12 ter | Pause et reprise dans le même enregistrement |
| — | Correctif : fausse alerte « micro coupé » au départ |
| 13 | Résumé libre des textes courts |
| 14 | Résumé des longues réunions et des conférences (testé sur un débat radio de 51 min : correctifs en 14 bis) |

## Étapes à venir

### 14 bis — Correctifs après le test sur un débat radio — **pull request en cours**
**Transcription.** Dans de courts passages, Whisper renvoie un texte abîmé : chaque mot est coupé à son premier accent, à son apostrophe ou à son trait d'union, et la ponctuation disparaît (« Je viens d famille juive fran r sioniste… »).
- Diagnostic : aucun traitement de l'appli ne modifie le texte gardé (les phrases de Whisper sont seulement nettoyées des espaces et mises bout à bout ; `normaliserPhrase` ne travaille que sur une copie servant à la comparaison). Le premier passage abîmé du test se trouvait dans le premier morceau, envoyé sans contexte, au milieu de texte sain : le défaut vient donc de la réponse de Groq/Whisper. La propagation par le contexte (les 200 derniers caractères envoyés comme `prompt` au morceau suivant) pouvait seulement l'aggraver.
- Encodage du `prompt` vérifié : FormData l'envoie en UTF-8 correct (« ç » = `c3 a7`, « ’ » = `e2 80 99`).
- Fait :
  - réponse brute de Groq gardée pour chaque appel (texte, segments, ce qui a été envoyé, y compris le `prompt`), dans un magasin à part de l'historique (base passée en version 2). Bloc replié « Données brutes de transcription » dans le détail de l'historique, et bouton « Exporter le diagnostic (.json) » ;
  - détection d'un passage abîmé, phrase par phrase : des « d », « j », « l », « qu »… isolés dans une phrase sans aucun accent ni apostrophe ;
  - morceau abîmé retranscrit une seule fois sans contexte ; la version la moins abîmée est gardée. Si le défaut persiste, alerte à l'écran avec les minutes concernées, étiquette « ⚠ passages abîmés » dans l'historique ;
  - un passage abîmé n'est jamais envoyé comme contexte : le contexte repart après le dernier passage abîmé et commence sur un mot entier ;
  - formes abîmées des génériques ajoutées au filtre (« Sous Soci Radio »…).
- Limite : un morceau déjà envoyé sans contexte est retranscrit avec exactement la même requête. Le nouvel essai ne peut aider que si Groq ne répond pas toujours pareil. Les données brutes diront si c'est le cas.

**Résumé : consignes corrigées.**
- Attribution : un propos n'est attribué que si le nom est dit juste avant (« X, à vous ») et que personne d'autre n'a parlé entre-temps ; sinon « un intervenant ». Jamais deux personnes sous un même nom, ni à la fusion des morceaux.
- Affirmations et chiffres rapportés « selon X » (ou « selon un intervenant »), jamais comme des faits. Rubrique intermédiaire « Faits et chiffres cités (avec qui les cite) ».
- Propositions : rubrique finale « Recommandations et propositions ». Une décision ou une action doit venir des participants eux-mêmes ; « il faut que l'État fasse… » est une proposition. La réponse d'un intervenant n'est pas une décision.
- « Responsable non précisé » réservé aux actions.
- Questions restées ouvertes : seulement les vraies questions sans réponse, pas les questions rhétoriques, 5 au maximum.

### 15 — Canevas de résumé « Réunion », « Conférence » et « Débat / émission »
Canevas de résumé modifiables dans Réglages. Ne touche pas à l'enregistrement.
- Troisième canevas par défaut, « Débat / émission » : Sujet ; Intervenants (s'ils sont nommés) ; Position de chaque intervenant ; Points d'accord ; Points de désaccord ; Faits et chiffres cités (avec qui les cite) ; À retenir.
- Attribution seulement si le nom est dit, par exemple quand l'animateur donne la parole. Sinon, « un intervenant ».
- Ce canevas ne contient ni « Décisions et actions » ni « responsable » ; chaque affirmation ou chiffre est rapporté « selon X ».

### 15 ter — Noms et mots à reconnaître
Champ « Noms et mots à reconnaître » dans Réglages (noms propres, sigles, termes techniques), envoyé à Whisper comme indice dans le `prompt`.
- Placé juste après 14 bis et 15 : 14 bis revoit le `prompt` envoyé à Whisper, et 15 ajoute déjà des champs dans Réglages.
- Le `prompt` de Whisper est limité (environ 224 jetons). Il faut le partager entre la liste de mots (en premier, courte) et la fin du morceau précédent.
- Risque : sur un silence, Whisper peut « recracher » les mots de la liste. Le filtre des phrases inventées doit retirer une phrase qui ne contient que ces mots.
- Option : transmettre aussi la liste au résumé, pour corriger l'orthographe des noms.

### 15 bis — Enregistrer le son de l'ordinateur
Sur PC (Chrome ou Edge sous Windows), enregistrer le son d'un onglet ou de tout l'ordinateur au lieu du micro, pour transcrire une émission écoutée sur l'ordinateur.
- Choix « Micro » (par défaut) ou « Son de l'ordinateur » dans l'écran Enregistrer.
- Fenêtre de partage du navigateur : onglet présélectionné, onglet du Transcripteur exclu. L'utilisateur doit cocher « Partager l'audio » (souvent décochée pour l'écran entier). Le partage d'une fenêtre ne donne pas de son.
- Seul le son est gardé, la vidéo est coupée tout de suite.
- Si aucun son n'est partagé : message clair invitant à recommencer en cochant la case.
- « Arrêter le partage » dans le bandeau du navigateur termine l'enregistrement proprement, comme le bouton Arrêter.
- Messages de silence et de « micro coupé » adaptés à ce mode.
- Sur téléphone, l'option est cachée : l'écran Enregistrer ne change pas.
- Hors périmètre : mélange micro + son de l'ordinateur (à évaluer plus tard).

### 16 — Traduction FR/EN

### 17 — Langue parlée dans la réunion

### 18 — Interface en anglais

### 19 — Optimisation
