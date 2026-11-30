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
| 14 | Résumé des longues réunions et des conférences — testé sur un débat radio de 51 min (3 intervenants) : correctifs en 14 bis |

## Étapes à venir

### 14 bis — Correctifs après le test sur un débat radio
**Transcription (prioritaire).** Dans certains passages, Whisper renvoie un texte abîmé : chaque mot est coupé à son premier accent ou à son apostrophe, et la ponctuation disparaît (« Je viens d famille juive fran r sioniste… »).
- Diagnostic : aucun traitement de l'appli ne modifie le texte gardé. Les phrases de Whisper sont seulement nettoyées des espaces (`trim`) et mises bout à bout. `normaliserPhrase` retire bien les accents et la ponctuation, mais seulement sur une copie qui sert à la comparaison avec les phrases inventées. Le texte arrive donc déjà abîmé de Groq/Whisper.
- Ce que fait l'appli : pour un long fichier découpé en morceaux de 10 min, les 200 derniers caractères du texte déjà transcrit sont envoyés à Whisper comme `prompt`. Whisper imite le style de ce `prompt`. Si un morceau revient abîmé, le morceau suivant reçoit un `prompt` abîmé et risque de l'être aussi : l'erreur peut se propager jusqu'à la fin.
- Conséquence : le filtre des phrases inventées compare des phrases entières. « Sous Soci Radio » ne correspond plus à « sous titrage societe radio canada » et n'est donc plus retiré.
- À faire : repérer un texte abîmé (aucun accent ni apostrophe et presque aucune ponctuation sur un passage assez long, ou beaucoup de mots d'une ou deux lettres). Dans ce cas, retranscrire le morceau sans `prompt`, et ne jamais envoyer un texte abîmé comme `prompt` au morceau suivant. Si le texte reste abîmé, le garder mais prévenir l'utilisateur. Ajouter au filtre les formes abîmées des génériques (« sous soci radio »).

**Résumé : consignes non respectées.**
- Mauvaise attribution : un argument d'un intervenant est attribué à un autre. Causes probables : la règle 3 est écrite pour une réunion. Dans un débat, le nom n'est dit qu'au moment où l'animateur donne la parole. Un morceau de résumé (11 000 caractères) peut commencer au milieu d'une intervention dont le nom est resté dans le morceau précédent, et la fusion des points (règle B) peut réunir deux arguments sous un seul nom. Correctif : un propos n'est attribué que si le nom est dit juste avant (« X, à vous ») et qu'aucun autre intervenant n'a pris la parole entre-temps. Au début d'un morceau, ou en cas de doute, écrire « un intervenant ». Ne jamais fusionner les arguments de deux personnes.
- Propositions classées dans « Décisions et actions » : les résumés intermédiaires ont une rubrique « Recommandations et propositions », mais la structure finale n'a que « Recommandations ». Le modèle range donc les propositions ailleurs. Dans un débat, « il faut que l'État fasse X » ressemble aussi à une action. Correctif : renommer la rubrique finale en « Recommandations et propositions ». Une décision ou une action doit être actée par les participants eux-mêmes ; dans un débat, il n'y en a en général aucune. Restreindre la règle D aux réunions : la réponse d'un intervenant n'est pas une décision.
- Affirmations présentées comme des faits : la rubrique « Faits et chiffres » et la règle 2 poussent à recopier les chiffres sans dire qui les cite. Nouvelle consigne : dans un débat, une affirmation ou un chiffre est rapporté comme « selon X » (ou « selon un intervenant »), jamais comme un fait. Rubrique intermédiaire renommée « Faits et chiffres cités (avec qui les cite) ».
- « Responsable non précisé » : réservé aux actions (règle 3 et règle E). Jamais sur une recommandation, une proposition ou un propos.
- Questions ouvertes : seulement les vraies questions laissées sans réponse, pas les questions rhétoriques ni celles auxquelles un intervenant a répondu. 5 au maximum.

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
