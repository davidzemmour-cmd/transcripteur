# Feuille de route du Transcripteur

Ce fichier est la référence commune pour tous les fils de travail. Le tenir à jour à chaque étape terminée.

## Règles

1. **Usage personnel uniquement.** L'appli n'est pas destinée à être diffusée ni utilisée par d'autres.
2. **La clé Groq n'est jamais dans le code.** Elle est saisie dans Réglages et reste sur l'appareil. Ne jamais l'écrire dans un fichier du dépôt, un commit, une pull request ou un message.
3. **Une étape à la fois, avec une pull request.** Chaque étape (ou correctif) a sa propre branche et sa propre pull request. On ne commence l'étape suivante qu'après la fusion de la précédente.
4. **Un numéro de version par étape.** À chaque étape, changer `VERSION_APPLI` dans `index.html` et `VERSION_CACHE` dans `service-worker.js`, avec le même numéro « vNN ». Le numéro s'affiche en bas de Réglages et figure dans les exports de diagnostic. Changer `VERSION_CACHE` est aussi ce qui déclenche le bandeau « Nouvelle version disponible ».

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
| 14 | Résumé des longues réunions et des conférences (testé sur un débat radio de 51 min) |
| 14 bis | Données brutes de Groq gardées et exportables (diagnostic), détection et alerte des passages abîmés, contexte jamais abîmé, génériques abîmés filtrés ; consignes de résumé corrigées (attribution, « selon X », propositions, « responsable non précisé » réservé aux actions, 5 questions ouvertes au plus) |
| 14 ter | Phrases abîmées par Groq reconstituées à partir de leurs jetons (dictionnaire de Whisper dans le dépôt), nouvel essai supprimé ; voir « Défaut de Groq » ci-dessous |
| 14 quater | Numéro de version en bas de Réglages et dans l'export de diagnostic ; bandeau « Nouvelle version disponible : toucher pour recharger » (confirmation si un travail est en cours) |

## Défaut de Groq : phrases abîmées (étape 14 ter)

**Cause prouvée** grâce à l'export de diagnostic du débat radio (51 min, 6 morceaux) :
- Pour chaque phrase, Groq renvoie son texte (`text`) et les jetons que Whisper a produits (`tokens`). Décodés avec le dictionnaire de Whisper, les jetons des phrases abîmées donnent le bon texte, accents et ponctuation compris : « Je viens d'une famille juive, française, républicaine, sioniste et de gauche. Et j'ai eu une enfance innocente… ». Whisper a donc bien reconnu le texte ; c'est Groq qui l'abîme en fabriquant le champ `text`.
- Sur 1 171 phrases, 1 138 ont un texte identique à leurs jetons. Les phrases abîmées sont celles où Groq a fusionné plusieurs phrases : elles contiennent des jetons de minutage au milieu, ce qui n'arrive dans aucune phrase saine.
- Le défaut tombe toujours aux mêmes endroits de chaque morceau de 10 min (vers 2 min 18, 4 min 42, 7 min 06) : Groq découpe le son de son côté, à intervalles qui dépendent de la longueur du fichier (environ 2 min 24 ici), et la première phrase après chaque coupure est abîmée. Le texte complet (`text` global) est abîmé de la même façon.
- Ni l'appli ni le contexte n'y sont pour rien : le premier passage abîmé est dans le premier morceau, envoyé sans contexte, et le contexte part en UTF-8 correct. Le nouvel essai sans contexte de l'étape 14 bis redonnait le défaut aux mêmes endroits : il ne servait à rien et consommait du quota.

**Correctif :**
- Les seules phrases détectées comme abîmées sont reconstituées à partir de leurs jetons ; le texte des phrases saines est gardé tel quel. La réponse brute de Groq reste intacte dans le diagnostic, qui note chaque reconstitution (avant / après).
- Les jetons spéciaux (début, langue, minutage « <|2.40|> »…, numéros 50257 et au-delà) sont exclus du texte reconstitué.
- Dans quelques phrases fusionnées, la liste de jetons est elle-même incomplète. La phrase abîmée et le texte des jetons sont donc alignés mot à mot : les mots retrouvés reprennent leur forme complète, les mots absents des jetons sont gardés tels quels. Au-delà de 2 mots non retrouvés, la phrase reste signalée comme abîmée. Sur le débat radio : 16 phrases reconstituées, 2 restent signalées (7 et 32 mots absents des jetons).
- Nouvel essai sans contexte supprimé.
- Détection et alerte gardées, pour le cas où la reconstitution échoue (dictionnaire impossible à charger, jetons incomplets).
- Le dictionnaire de Whisper est rangé dans le dépôt (`whisper/multilingual.tiktoken`, environ 800 Ko), sans téléchargement depuis un site extérieur. Il n'est chargé que si une phrase abîmée apparaît, puis gardé dans un cache à part (`transcripteur-dictionnaire-whisper`) qui survit aux mises à jour. Le service worker ne l'intercepte pas.
- **Licence** : le dictionnaire vient du projet openai/whisper, sous licence MIT (Copyright (c) 2022 OpenAI) ; le texte de la licence est dans `whisper/LICENSE`.
- À faire à part : signaler le bug à Groq (l'export de diagnostic contient l'identifiant de chaque requête, champ `x_groq`).

## Étapes à venir

### 14 quinquies — Retranscrire les passages perdus — **proposée, non commencée**
Constat (débat radio retranscrit en 14 quater, export de diagnostic de 18 h 09) : la reconstitution répare presque tous les passages abîmés, mais Groq perd parfois du texte, et pas seulement des accents. Trois formes, toutes visibles dans les minutages des phrases :
- **trou** : après « Et vous, Mickaël Prasant ? » (morceau 3, de 22 min 59 à 23 min 27 de l'enregistrement), Groq ne renvoie aucune phrase pendant 28 s. La réponse sur le rabbin au bulldozer avait pourtant été bien transcrite lors d'un passage précédent ;
- **reconstitution partielle** : de 31 min 10 à 31 min 50 (morceau 4), une phrase de 40 s n'a que 45 jetons et 32 mots absents de ses jetons ;
- **« ... »** : de 31 min 50 à 32 min 20, 30 s réduites à « ... » (3 jetons). Avec le cas précédent, c'est la minute sur la stratégie du Hamas. Ces « ... » sont aujourd'hui retirés sans rien dire.

Une parole normale produit environ 5 jetons par seconde (95 % des phrases dépassent 2,7), et deux phrases se suivent normalement à moins de 2 s. Groq ne répond pas toujours pareil à une même requête : le défaut ne tombe pas toujours sur les mêmes phrases.

Proposition : retranscrire seulement un extrait autour de chaque passage suspect, assez court pour que Groq ne le coupe pas de son côté (ses coupures tombent toutes les 2 min 24 environ sur un morceau de 10 min).
- **Passages suspects**, d'après les minutages des phrases :
  - trou d'au moins 5 s sans phrase (entre deux phrases, au début ou à la fin d'un morceau) ;
  - phrase encore signalée après reconstitution (plus de 2 mots absents des jetons) ;
  - phrase d'au moins 10 s avec moins de 2 jetons par seconde (« ... » et génériques inventés compris).
- **Extrait** : du début à la fin du passage suspect, plus 3 s de marge de chaque côté, et au moins 30 s. Les passages suspects voisins sont réunis. Au-delà de 60 s, l'extrait est coupé en plusieurs, si possible dans un silence (comme le découpage actuel). Le son est pris dans le morceau déjà préparé : échantillons décodés, ou trames MP4/M4A ; un petit fichier envoyé en entier doit d'abord être décodé.
- **Envoi** : sans contexte, une seule fois par extrait, avec la même reconstitution par les jetons que pour un morceau.
- **Remplacement** : les phrases du morceau dont le milieu tombe dans le passage suspect sont remplacées par les phrases de l'extrait, recalées dans le temps, dont le milieu tombe aussi dans le passage suspect ; pour un trou, les phrases de l'extrait sont insérées. Les marges ne servent qu'au contexte sonore. Si l'extrait ne donne rien de mieux (moins de texte, ou encore abîmé), le passage d'origine est gardé et signalé par l'alerte.
- **Diagnostic** : chaque extrait est un appel à part dans l'export (début, fin, raison, réponse brute).

**Essai à blanc sur l'export de 18 h 09** (détection seulement : l'appli ne sait pas encore découper ni renvoyer d'extrait) :
- les deux passages perdus sont repérés : le trou de 28 s après la question à Prasant, et la minute sur le Hamas (31 min 10 à 32 min 20) ;
- le début du morceau 1 est repéré aussi, avec des trous de 7 et 17 s, des « ... » et des génériques inventés (« Sous-titrage Société Radio-Canada ») de 2 min 45 à 5 min 14. Les mêmes trous figuraient déjà dans l'export de 16 h 50. C'est soit de la musique de générique, soit de la parole perdue (la phrase reprend ensuite au milieu : « … une responsabilité qui nous incombait de victimes ») : à vérifier à l'écoute ;
- en tout, 9 passages suspects. Une fois réunis et découpés, cela fait 7 extraits, environ 5 min 30 de son.

**Coût en quota** (compte gratuit de Groq ; limites à revérifier dans la console Groq : environ 7 200 s de son par heure et 28 800 s par jour, 20 requêtes par minute, au moins 10 s facturées par requête) :
- sur ce débat de 51 min : environ 5 min 30 de son en plus, soit **+11 % du quota du débat**, et 7 requêtes de plus ;
- à comparer avec le nouvel essai de 14 bis, qui coûtait jusqu'à +100 % ;
- la limite horaire est déjà atteinte quand on retranscrit le débat plusieurs fois dans l'heure : 4 morceaux sur 6 ont été refusés une première fois à 18 h 09, avec environ 4 min 30 d'attente automatique chacun. Les extraits passent par la même attente automatique ;
- un seul essai par extrait, jamais de boucle. Si le quota est épuisé pour la journée, on garde le texte d'origine et on signale le passage.

**À vérifier au premier test réel** : un extrait de 30 à 60 s est-il bien rendu sans trou ni phrase fusionnée par Groq ? La réponse de Prasant et le passage du Hamas réapparaissent-ils ? Les passages qui sont vraiment de la musique ne coûtent que leurs secondes de quota, pour rien.

### 15 — Canevas de résumé « Réunion », « Conférence » et « Débat / émission »
Canevas de résumé modifiables dans Réglages. Ne touche pas à l'enregistrement.
- Troisième canevas par défaut, « Débat / émission » : Sujet ; Intervenants (s'ils sont nommés) ; Position de chaque intervenant ; Points d'accord ; Points de désaccord ; Faits et chiffres cités (avec qui les cite) ; À retenir.
- Attribution seulement si le nom est dit, par exemple quand l'animateur donne la parole. Sinon, « un intervenant ».
- Ce canevas ne contient ni « Décisions et actions » ni « responsable » ; chaque affirmation ou chiffre est rapporté « selon X ».
- **Chiffres** (consigne pour tous les canevas) : un chiffre n'est jamais séparé de ce à quoi il se rapporte (lieu, événement, date, source). Il est rapporté dans la même phrase que son objet et n'est jamais rattaché à un autre sujet, en particulier lors de la fusion des résumés intermédiaires. Erreur constatée sur le débat radio : « 10 000 morts civils » attribués aux attentats de Paris au lieu de Mossoul.
- **Attribution** : ne jamais attribuer à quelqu'un une phrase où il est seulement nommé, interpellé ou cité par un autre. « Claude a raison, il faut… » est dit par l'animateur (ou un autre intervenant), pas par Claude.
- **Conditions** : ne jamais inverser une condition ni un lien logique. « Je juge bon si X » ne veut pas dire « X dépend de mon jugement ».
- **Noms mal orthographiés** : une variante d'orthographe d'un intervenant (« Prasant » / « Prasent », « Ascolovitch » / « Askolovitch » / « Escolovitch ») désigne la même personne, jamais une personne nouvelle. En cas de doute, garder l'orthographe la plus fréquente.
- **Questions ouvertes** : seulement des questions réellement posées dans le débat, et restées sans réponse. Jamais une question reformulée ou déduite par le résumé.
- **Nom annoncé par l'animateur** : quand l'animateur annonce qui parle (« Michael Prasant, votre réaction ? »), le résumé attribue le propos à cette personne, jusqu'au prochain changement d'orateur annoncé. Consigne à écrire de façon explicite et positive, et à garder dans les résumés intermédiaires (« selon Michael Prasant… ») pour qu'elle survive à la fusion.

### 15 ter — Noms et mots à reconnaître
Champ « Noms et mots à reconnaître » dans Réglages (noms propres, sigles, termes techniques), envoyé à Whisper comme indice dans le `prompt`.
- Placé juste après 15 : le `prompt` envoyé à Whisper vient d'être revu (14 bis), et 15 ajoute déjà des champs dans Réglages.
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
