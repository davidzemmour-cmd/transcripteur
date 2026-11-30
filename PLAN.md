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
| 14 quinquies | Passages perdus par Groq retranscrits par extraits de 30 à 60 s (trou, phrase encore abîmée, phrase pauvre en jetons) ; repère « [… passage non transcrit …] » ; testée en réel sur le débat radio : réponse de Prasant et minute sur le Hamas récupérées, transcription complète en 35 s environ. Détails ci-dessous |
| 14 sexies | Doublons aux jointures retirés (mots de l'extrait qui répètent les phrases voisines), génériques retirés avant la mesure, critère « peu de texte » revu (fausse alerte de 9:32 supprimée) ; testée en réel (export de 20 h 37) |
| 14 septies | Phrase d'extrait à cheval sur la fin du trou gardée (chevauchement et continuité), répétitions retirées sans tenir compte des élisions, phrases insérées groupées à la place du trou ; transcription validée sur le débat radio |
| 15 | Canevas de résumé (Réunion, Conférence, Débat / émission, et canevas créés) dans Réglages ; choix au moment du résumé ; appliqués au résumé long ; repères remplacés par « [...] » ; résumé et canevas dans l'export de diagnostic |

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

## Passages perdus par Groq (étape 14 quinquies)
Constat (débat radio, exports de diagnostic de 16 h 50, 17 h 13 et 18 h 09) : la reconstitution (14 ter) répare presque tous les passages abîmés, mais Groq perd parfois du texte, et pas seulement des accents :
- **trou** : après « Et vous, Mickaël Prasant ? » (22 min 59 à 23 min 27), Groq ne renvoie aucune phrase pendant 28 s. Lors d'un passage précédent, la réponse avait pourtant été bien transcrite ;
- **reconstitution partielle puis « ... »** : de 31 min 10 à 32 min 20, une phrase de 40 s a 32 mots absents de ses jetons, puis 30 s sont réduites à « ... ». C'est la minute sur la stratégie du Hamas.

Une parole normale produit environ 5 jetons par seconde, et deux phrases se suivent à moins de 2 s. Groq ne répond pas toujours pareil à une même requête.

**Fait :**
- **Passages suspects** d'un morceau, d'après les minutages des phrases (les passages voisins sont réunis) :
  - trou d'au moins 5 s sans texte : aucune phrase, ou seulement « ... » ou des génériques inventés, y compris au début ou à la fin d'un morceau ;
  - phrase encore signalée après reconstitution (plus de 2 mots absents des jetons) ;
  - phrase d'au moins 10 s avec moins de 2 jetons par seconde (critère revu en 14 sexies).

  Les passages sans son déjà connus (micro coupé, pause) ne sont jamais pris pour des pertes.
- **Extrait** : le passage plus 3 s de marge de chaque côté, au moins 30 s, sans sortir du morceau. Au-delà de 60 s, le passage est coupé en parties égales, et non dans un silence : c'est plus simple, les marges couvrent les coupures. Le son est pris dans les échantillons décodés, dans les trames MP4/M4A, ou, pour un son envoyé en entier, dans le fichier décodé au premier extrait demandé.
- **Envoi** : sans contexte, une seule fois par extrait, avec la même reconstitution par les jetons. En cas de quota atteint, même attente automatique que pour un morceau, puis un seul nouvel envoi. Toute autre erreur : on garde le texte d'origine.
- **« L'extrait fait mieux »** :
  - pour un passage qui était un trou (aucun texte au départ) : plus de jetons par seconde suffit. Avec au plus 2 mots absents, le passage compte comme récupéré. Avec plus de 2, le texte de l'extrait est gardé quand même, mais le passage reste signalé ;
  - pour une phrase abîmée ou pauvre en jetons (règle stricte) : plus de jetons par seconde (phrases utiles seulement) **et** pas plus de mots absents qu'avant.

  Les phrases dont le milieu tombe dans le passage sont alors remplacées par celles de l'extrait. Sinon on garde l'original.
- **Repère** : ce qui reste sans aucun texte dans un passage signalé (trou, « ... ») ne disparaît plus en silence. Chaque intervalle vide d'au moins 5 s reçoit le repère « [… passage non transcrit, 22:59 à 23:27 …] ». La consigne de résumé sur les marques techniques le mentionne.
- **Alerte** : nombre de passages récupérés, et nombre de passages restés signalés avec leurs minutes. Mêmes informations dans le détail de l'historique (étiquette « ⚠ passages signalés ») et dans l'export de diagnostic : `passagesSignales`, `passagesRecuperes`, et un appel par extrait avec ses mesures avant et après et la décision (gardé ou non).
- Version 14 quinquies (v13).

**Tests**, en rejouant les vraies réponses de Groq des exports. Les extraits sont fabriqués à partir des phrases d'un autre passage du même débat, recalées sur l'extrait :
- **Prasant** (réponse de 18 h 09, extrait tiré de 17 h 13) : trou détecté, extrait gardé (0 → 6,2 jetons/s), la réponse sur le rabbin au bulldozer est réinsérée au bon endroit ;
- **Hamas** (extrait tiré de 17 h 13, qui avait le même défaut) : extrait pas gardé, original conservé, repère sur les 30 s de « ... », passage signalé dans l'alerte ;
- **appels téléphoniques** (de 2 min 45 à 5 min 14, morceau 1) : rien de récupéré, original conservé, repères, passages signalés. C'est le comportement voulu : cette interruption est réelle, pas une perte de Groq ;
- **parcours complet** avec un petit WAV envoyé en entier, un gros WAV découpé et une vidéo MP4 découpée par trames : les extraits envoyés ont la bonne durée (vérifiée avec ffprobe ; les extraits M4A sont valides) ;
- **historique, diagnostic lisible et export** vérifiés.

**Coût en quota** (calculé en rejouant la détection sur les 6 morceaux de l'export de 18 h 09, débat de 51 min) : 9 extraits, 5 min 48 de son, soit **+11,4 % du quota du débat** et 9 requêtes de plus. Dont 3 min 52 pour le morceau 1 (appels téléphoniques, début de l'émission, une phrase lente à 9 min 32), qui ne récupère rien mais n'a coûté que ses secondes de quota. À comparer avec le nouvel essai de 14 bis, qui coûtait jusqu'à +100 %.

- **Trou, cas assouplis** (réponse de Prasant rendue abîmée exprès dans l'extrait) : 0 et 2 mots absents, extrait gardé et passage récupéré ; 11 mots absents, extrait gardé mais passage resté signalé.

**Limites :**
- un passage récupéré seulement en partie reste signalé ;
- les réponses des extraits ont été fabriquées à partir d'autres passages du même débat : le comportement réel de Groq sur un extrait de 30 à 60 s reste à confirmer au premier vrai test.

**Test réel** (export de 20 h 00, v13) : réponse de Prasant récupérée (extrait de 34 s, 0 mot absent), passage du Hamas récupéré (2 extraits, de 32 mots absents à 0). Trois défauts, corrigés en 14 sexies.

### Correctifs de l'étape 14 sexies
- **Doublons aux jointures** (« Réplique le 7 octobre… Réplique le 7 octobre », « elle aussi décédée. Elle aussi décédé. », « ça donne victimes ça ne donne pas des droits ») :
  - cause : les phrases des marges n'étaient déjà pas insérées, mais une phrase de l'extrait dont le milieu tombe dans le trou peut **déborder** sur la phrase d'origine voisine (« Réplique le 7 octobre… Mickaël Prasant » de 0:26 à 0:42, pour un trou qui finit à 0:35,6) ;
  - correctif : les premiers et derniers mots de l'extrait qui répètent la fin de la phrase d'avant ou le début de la phrase d'après sont retirés de l'extrait. La comparaison se fait sans accents ni ponctuation, avec des mots « pareils » s'ils ont les 4 mêmes premières lettres (décédée / décédé, Prasant / Prasent), et 3 mots sur 4 retrouvés dans l'ordre suffisent. On garde la répétition la plus courte qui retrouve le plus de mots, pour ne pas retirer un mot vraiment dit deux fois (« … de victimes. Victimes, ça ne donne pas des droits »). Le diagnostic indique le nombre de mots retirés.
- **Génériques inventés** : ils sont retirés des phrases de l'extrait (avec les « ... ») avant de mesurer les jetons par seconde. Ils étaient déjà exclus du calcul : à 4:25, les 0,44 jeton/s venaient d'une vraie phrase après les appels téléphoniques (« Une réalité qui nous incombait de victimes… »). Cette phrase était en partie en doublon avec la suivante ; elle est maintenant gardée sans le doublon.
- **Fausse alerte « peu de texte »** à 9:32 (phrase saine dite lentement, 1,9 jeton/s sur 12 s). Nouveau critère : moins de 1,5 jeton/s sur au moins 10 s, ou moins de 2 jetons/s pour une phrase qui couvre toute une fenêtre de 30 s de Whisper (signe que Whisper a sauté une partie de la fenêtre). Sur les 4 exports du débat, la phrase de 9:32 n'est plus signalée. Toutes les vraies pertes le restent : réponse de Prasant, minute sur le Hamas, phrase abîmée de 21:36, et la perte de 19:56 des exports de 16 h 50 et 17 h 13 (1,7 jeton/s sur 30 s ; il y manquait « Tout à l'heure, Michael… Lévinas… Nous n'existerons pas sans l'autre »).
- **Test** : en rejouant l'export de 20 h 00 (vraies réponses de Groq, morceaux et extraits), « Réplique le 7 octobre », « aussi décédé », « des droits » et « Et vous, Mickaël » n'apparaissent plus qu'une fois. Prasant et le Hamas sont toujours récupérés. Les tests de 14 quinquies (parcours complet WAV, gros WAV, vidéo MP4 ; règle des trous) passent toujours.
- Reste : un mot répété par Groq à l'intérieur même d'un extrait (« par le Hamas. On / On n'en parle jamais ») n'est pas traité ; ce n'est pas une jointure.
- Version 14 sexies (v14).

### Correctifs de l'étape 14 septies
Régression vue au test réel de la 14 sexies (export de 20 h 37) : « …croyait mon père, de ce en quoi croyait mon épouse Valérie, militante sioniste et socialiste, elle aussi décédée. » avait disparu. L'extrait de 2:45 l'avait bien rendue, mais il avait été compté à 0 jeton/s et refusé.
- **Cause** : le trou finissait à 3:06,1, où Groq place « Le livre que j'ai fait… » dans la réponse du morceau. Dans l'extrait, la phrase va de 3:04,7 à 3:09,2 : son milieu (3:07) tombait après le trou, et elle était écartée. La fin, « socialiste, elle aussi décédée. » (3:09,2 à 3:10,7), ne touchait même plus le trou. Les minutages de l'extrait et du morceau diffèrent ici d'environ 4 s.
- **Correctif** :
  - une phrase de l'extrait qui **chevauche** la partie est comptée et gardée, même si elle déborde. Les phrases qui la prolongent sans interruption (moins de 1 s d'écart, jusqu'à 6 s au-delà de la partie) sont gardées aussi ;
  - on retire ensuite seulement les mots qui répètent les phrases voisines. La comparaison ignore maintenant les élisions : « qu'Israël » correspond à « que Israël », « l'enfant » à « enfant » ;
  - les phrases insérées sont ramenées dans la partie, dans leur ordre, juste avant la phrase d'origine suivante : elles restent groupées à la place du trou.
- **Test** : en rejouant les exports de 20 h 00 et de 20 h 37 (vraies réponses de Groq, morceaux et extraits), la phrase revient dans les deux, à sa place, une seule fois. Aucune répétition aux jointures : « Réplique le 7 octobre », « aussi décédé(e) », « des droits », « Et vous, Mickaël » une seule fois chacun. Prasant et le Hamas sont toujours récupérés. La détection sur les 5 exports et les tests de 14 quinquies (parcours complet, règle des trous) sont inchangés.
- Version 14 septies (v15).

## Canevas de résumé (étape 15)
**Écrans :**
- **Réglages → « Canevas de résumé »** : liste des canevas, « Créer un canevas », « Modifier ». « Supprimer » pour un canevas créé ; « Revenir à la version d'origine » pour un canevas fourni modifié. Un canevas = un nom, des rubriques (une par ligne, « Titre : ce qu'elle contient ») et des consignes particulières. Tout est gardé sur le téléphone.
- **Au moment du résumé** (Enregistrer, Importer, détail de l'Historique) : liste « Laisser l'IA résumer librement » ou un canevas, juste au-dessus de « 📝 Résumer ». Le dernier choix est mémorisé et repris dans les trois écrans. Si le résumé affiché a été fait avec un autre canevas, le bouton devient « 📝 Résumer avec ce canevas ». La ligne d'informations du résumé indique « Canevas : … » ou « Résumé libre ».
- **Export de diagnostic** : résumé, tranches, canevas utilisé (copie complète et version).

**Canevas fournis** (modifiables) :
- **Réunion** : Objet ; Participants ; Points abordés ; Décisions ; Actions ; Recommandations et propositions ; Points en suspens.
- **Conférence** : Sujet ; Orateur ; Thèses principales ; Arguments et exemples ; Faits et chiffres cités ; Recommandations ; Questions du public (réellement posées) ; À retenir.
- **Débat / émission** : Sujet ; Intervenants (s'ils sont nommés, animateur compris) ; Position de chaque intervenant, animateur compris (ses opinions, distinguées de ses questions) ; Points d'accord ; Points de désaccord ; Faits et chiffres cités (qui les cite, à quoi ils se rapportent) ; À retenir. Pas de « Décisions et actions » ni de « responsable » ; tout est rapporté « selon X ».

**Résumé long** : le canevas s'applique aux notes de chaque tranche (rubriques du canevas, chaque point avec sa minute et son auteur) et à la synthèse finale (structure du canevas). La reprise après interruption n'est possible qu'avec le même canevas dans la même version ; sinon tout est refait. « Laisser l'IA résumer librement » garde la structure générale d'avant (vue d'ensemble, points clés…).

**Repères techniques** : chacun (« [… pause …] », « [… sans son …] », « [… passage non transcrit …] ») est remplacé par « [...] » dans le texte envoyé au modèle, avec la consigne : « [...] marque un passage manquant ; n'en rien déduire, et après [...], ne pas prolonger l'attribution du propos précédent sans nouveau nom annoncé. »

**Consignes communes à tous les canevas** (et au résumé libre) :
- **Chiffres** (consigne pour tous les canevas) : un chiffre n'est jamais séparé de ce à quoi il se rapporte (lieu, événement, date, source). Il est rapporté dans la même phrase que son objet et n'est jamais rattaché à un autre sujet, en particulier lors de la fusion des résumés intermédiaires. Erreur constatée sur le débat radio : « 10 000 morts civils » attribués aux attentats de Paris au lieu de Mossoul.
- **Attribution** : ne jamais attribuer à quelqu'un une phrase où il est seulement nommé, interpellé ou cité par un autre. « Claude a raison, il faut… » est dit par l'animateur (ou un autre intervenant), pas par Claude.
- **Conditions** : ne jamais inverser une condition ni un lien logique. « Je juge bon si X » ne veut pas dire « X dépend de mon jugement ».
- **Noms mal orthographiés** : une variante d'orthographe d'un intervenant (« Prasant » / « Prasent », « Ascolovitch » / « Askolovitch » / « Escolovitch ») désigne la même personne, jamais une personne nouvelle. En cas de doute, garder l'orthographe la plus fréquente.
- **Questions ouvertes** : seulement des questions réellement posées dans le débat, et restées sans réponse. Jamais une question reformulée ou déduite par le résumé.
- **Nom annoncé par l'animateur** : quand l'animateur annonce qui parle (« Michael Prasant, votre réaction ? »), le résumé attribue le propos à cette personne, jusqu'au prochain changement d'orateur annoncé. Consigne à écrire de façon explicite et positive, et à garder dans les résumés intermédiaires (« selon Michael Prasant… ») pour qu'elle survive à la fusion.
- **Réplique qui contredit** : une réplique qui contredit clairement la phrase précédente (« Non, non… ») vient probablement d'un autre intervenant : écrire « un intervenant » plutôt que prolonger l'attribution.

**Coût** : environ 32 000 jetons du modèle de résumé pour le débat de 51 min (5 tranches et 1 synthèse), soit environ 8 % de plus qu'avant. Changer de canevas oblige à refaire tout le résumé.

**Tests automatiques** (Chromium, fausse API de résumé, texte du débat de 51 min tel que le donne la v15, avec en plus un repère « pause » et un repère « sans son ») : 42 vérifications.
- Réglages : création, modification, suppression, retour à la version d'origine.
- Choix mémorisé et repris dans les trois écrans.
- 5 tranches et 1 synthèse avec les rubriques du canevas ; les 6 repères remplacés par « [...] », aucun repère d'origine envoyé.
- Toutes les consignes présentes.
- Résumé libre inchangé dans sa structure.
- Reprise : avec le même canevas, les tranches sont gardées ; avec un autre canevas, tout est refait.
- Résumé simple ; export de diagnostic.

**Test réel** : sur le téléphone, débat de 51 min, canevas « Débat / émission », puis export de diagnostic.

## Étapes à venir

### 15.1 — Correctifs après le test de l'étape 15 sur le téléphone — **pull request en cours**
- **Pas de choix de canevas pour refaire un résumé** : la liste n'était qu'au-dessus de « 📝 Résumer », tout en haut, après la transcription. Pour une entrée qui a déjà un résumé, seul « Refaire le résumé » était à portée.
  - La même liste apparaît maintenant au-dessus de « Refaire le résumé », dans les trois écrans. Elle est synchronisée avec les autres et mémorisée.
  - « Refaire le résumé » utilise le canevas choisi. Si ce n'est pas celui du résumé affiché, le bouton devient « Refaire le résumé avec ce canevas ».
- **Retour en haut de l'écran au retour dans l'appli** :
  - **Cause trouvée** : pendant un résumé long, l'avancement est enregistré après chaque tranche, puis le résumé final. Chaque enregistrement rafraîchissait l'entrée ouverte, et ce rafraîchissement remontait la page en haut (`window.scrollTo(0, 0)`), même quand l'appli était en arrière-plan.
  - **Correctifs** :
    - la page ne remonte en haut qu'à l'ouverture d'une autre entrée ;
    - l'entrée ouverte n'est plus rafraîchie pendant un résumé en cours. Cela corrige aussi une course rare qui pouvait effacer de l'écran un résumé qui venait d'être fini ;
    - la liste de l'historique garde sa position quand elle est redessinée.
  - **Si Android ferme la page en arrière-plan** (elle se recharge au retour) : l'écran, l'entrée ouverte et la position de défilement sont notés à chaque changement, puis rétablis au rechargement (s'ils datent de moins de 24 h ; pas lors d'un partage de fichier).
- **Tests** (Chromium, écran de téléphone, débat de 51 min) :
  - le même scénario échoue sur la v16 (pas de liste au-dessus de « Refaire », page remontée de 6 000 à 0 pendant le résumé, retour sur Enregistrer après rechargement) et réussit sur la v17 ;
  - les 42 vérifications de l'étape 15 passent toujours (8 essais sur 8).
- Version 15.1 (v17).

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
