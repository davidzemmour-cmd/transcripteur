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
| 15.1 | Liste de canevas au-dessus de « Refaire le résumé » ; plus de retour en haut à chaque tranche d'un résumé long ; écran, entrée et position rétablis si Android recharge la page |
| 15.2 | Champ « Intervenants », passe « tours de parole » (plages), réflexion moyenne pour le débat, citation exacte des chiffres, réponses jamais coupées en silence, appels du résumé dans l'export ; testée en réel : 3 intervenants, synthèse complète, Mossoul juste, mais étiquetage juste à 51 % seulement |
| 15.3 | Tours de parole : une étiquette par phrase (fenêtres de 80 phrases, réflexion haute), étiquettes et réponses brutes dans l'export |
| 15.4 | « Refaire le résumé » relance toujours ; délai de 3 min par appel ; essai gardé et signalé ; « Reprendre le résumé interrompu » ; `resumeNonTermine` dans l'export |
| 15.4 bis | Passe « tours de parole » désactivée ; intervenants pour l'orthographe et le rôle de l'animateur, attribution seulement si le nom est annoncé |
| 15.5a | Sonde Gladia : clé, reconnaissance des voix (piste son seule, suppression chez Gladia), minutage des phrases Whisper, export |
| 15.5b | Association des voix aux noms (proposition automatique, validation), résumé Débat / émission sur le texte attribué, transcription par intervenant ; 96,0 % de phrases justes sur le débat |
| 15.6 | Résumé ancré : citations vérifiées en code (existence, voix, question, propos rapporté), « Points retirés » |
| 15.6b | Vérification resserrée (nombres, mots intercalés), relecture du sens, « Points non vérifiés », modèle principal seul pour la fin du résumé d'un débat |
| 15.6c | Débat : notes vérifiées par tranche (JSON), résumé assemblé par l'appli, 5 positions par personne, réattribution d'après la voix |
| 122 | Lisibilité : menu du bas toujours visible, onglets Transcription / Résumé, texte plus grand et réglable |
| 15.6d | Débat : positions croisées par thème (sans camps), plus d'« À retenir », descriptions vérifiées mot à mot, citations en plusieurs morceaux rétablies, tranches en réflexion basse |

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

### Étape 15.2 — Qui parle : intervenants et tours de parole
**Constat** (test réel du canevas Débat / émission, export v17) : la forme est bonne, mais le fond est faux, car le modèle ne sait pas qui parle.
- 10 intervenants au lieu de 3, avec des variantes d'orthographe.
- L'animateur est classé « sans prise de parole ».
- Deux invités sont fusionnés, et des chiffres dits par l'animateur sont attribués à un invité.
- Mossoul est encore rattaché aux attentats de Paris.
- La synthèse s'arrête au milieu d'un chiffre.

**Cause de la synthèse coupée** (confirmée avec l'export) : 6 819 caractères, environ 1 950 jetons de texte, pour une limite de réponse de 2 000 jetons, réflexion comprise. Le modèle a aussi ignoré les longueurs demandées : 1 106 mots pour la synthèse, 384 à 521 par tranche. De plus, Groq compte le texte envoyé plus la limite de réponse demandée dans ses 8 000 jetons par minute : relever la limite ne suffisait donc pas.

**Fait :**
- **Champ « Intervenants »** (facultatif, « Nom : rôle », un par ligne), sous chaque liste de canevas (au-dessus de « Résumer » et de « Refaire le résumé »). Il est gardé avec l'entrée. Le résumé n'utilise que ces noms ; tout autre nom est une personne citée. Rappel si « Débat / émission » est choisi avec une liste vide : « Pour un débat, indique les intervenants : le résumé sera bien plus fiable. »
- **Passe « tours de parole »**, seulement si la liste est remplie :
  - le texte est découpé en phrases numérotées ; le modèle ne renvoie que les plages « début-fin : Nom » ;
  - un appel par partie d'environ 11 000 caractères, chaque partie recevant le dernier orateur de la précédente ;
  - indices : « X, votre réaction ? » = X va parler ; « vous avez raison, Alain » = ce n'est pas Alain ; un nom cité dans un argument n'est pas l'orateur ; « Non, non… » = changement probable ; après « [...] », pas de prolongation ;
  - une phrase à cheval va à celui qui en dit la plus grande partie, sans perdre le changement d'orateur suivant ;
  - tout nom hors liste devient « inconnu » ; une variante d'un nom de la liste y est ramenée ; une phrase oubliée par le modèle garde l'orateur d'avant (comptée dans le diagnostic) ;
  - le texte est réécrit en répliques étiquetées (« Nom (rôle) : … », « Inconnu : … »), et les tranches sont coupées entre deux répliques ;
  - les tours sont gardés avec l'entrée et réutilisés pour un autre canevas, tant que le texte et la liste ne changent pas ;
  - bloc « Voir les tours de parole ».
- **Réflexion « moyenne »** pour les tours de parole et, avec le canevas Débat / émission, pour les tranches, les regroupements et la synthèse.
- **Citation exacte des chiffres** : dans les notes, chaque chiffre est accompagné du passage exact entre guillemets (15 mots au plus), qui le suit jusqu'au résumé final.
- **Synthèse jamais tronquée en silence** :
  - limites de réponse portées à 3 000 jetons (tranches, tours) et 5 000 (résumé, synthèse), réduites pour que texte envoyé + limite restent sous 7 600 jetons par requête ;
  - si l'entrée de la synthèse dépasse environ 4 600 jetons, les notes sont d'abord fusionnées en deux parties ;
  - si Groq signale une réponse coupée (« length ») : un seul nouvel essai, réflexion basse et consigne plus courte ; encore coupée, avertissement « ⚠ Résumé incomplet » en tête du résumé.
- **Export de diagnostic** : intervenants, statistiques des tours de parole, texte étiqueté, et pour chaque appel le rôle, le modèle, la réflexion, la limite, la raison de fin, les jetons utilisés, la réponse brute et la durée.
- Version 15.2 (v18).

**Coût et durée sur le débat de 51 min**, avec les limites du compte (relevé du 29/11 pour gpt-oss-120b : 30 requêtes/min, 1 000/jour, 8 000 jetons/min, 200 000 jetons/jour). Mesures sur le texte : 454 phrases, 5 parties de tours de parole, 6 tranches.

| Étape | Appels | Jetons estimés |
|---|---|---|
| Tours de parole (environ 3 900 en entrée et 1 500 en sortie, réflexion comprise, par appel) | 5 | environ 27 000 |
| Tranches (environ 4 200 en entrée et 1 500 en sortie, par appel) | 6 | environ 34 000 |
| Deux regroupements et la synthèse | 3 | environ 15 000 |
| **Premier résumé** | **14** | **environ 76 000** |
| Résumé avec un autre canevas (tours réutilisés) | 9 | environ 49 000 |

- **Durée** : chaque appel prend 5 000 à 7 000 jetons, soit à peu près un appel par minute avec la limite de 8 000 jetons/min. Il faut compter **13 à 15 min** pour un premier résumé, 9 à 10 min pour un suivant.
- **Quota du jour** : 2 premiers résumés de débat (ou 4 résumés avec tours réutilisés).
- Les requêtes par minute et par jour ne sont pas un frein.

**Tests automatiques** (Chromium, fausse API, débat de 51 min) : 33 vérifications, plus les 42 de l'étape 15 et les 8 de l'étape 15.1.
- Champ et rappel ; liste gardée et retrouvée après rechargement.
- 5 parties de tours de parole avec la liste et le dernier orateur précédent.
- Nom hors liste → « Inconnu » ; variante ramenée au nom de la liste ; phrases oubliées comptées.
- Tranches coupées entre deux répliques ; aucune requête au-delà de 7 600 jetons.
- Tours réutilisés avec un autre canevas, refaits si la liste change.
- Synthèse coupée : nouvel essai réussi, ou avertissement.
- Notes trop longues fusionnées en deux parties.
- Liste vide : comportement d'avant.
- Export complet.

**Test réel** : sur le téléphone, avec la liste « Alain Finkielkraut : animateur / Claude Askolovitch : invité / Michaël Prazan : invité ».

## Étapes à venir

### 15.6d — Positions croisées par thème, plus d’« À retenir » — **en cours (v28), pull request ouverte**
**Test réel de la 15.6c** (export v26) : faux désaccord « fascisme » (Prazan et Finkielkraut d'accord, Askolovitch absent) ; « rien ne dédouane Israël » ajouté par le modèle ; « … est un innocent » (Prazan) replié ; 77 084 jetons, 4 tranches coupées en réflexion moyenne (environ 27 000 jetons perdus).

**Fait (canevas Débat / émission avec voix validées seulement ; Réunion, Conférence et canevas personnels inchangés) :**
- **Positions croisées par thème** : le modèle donne 4 à 6 titres neutres en forme de question (avec les questions des intervenants) et des identifiants ; l'appli affiche toutes les positions vérifiées du thème, groupées par personne, sans dire qui s'oppose ou s'accorde. Titre partisan (accord, désaccord, opposition, camps, « tous »…) → thème mis de côté. Complément par l'appli : positions dont la citation partage un mot de 6 lettres ou plus avec le titre, hors noms des intervenants et mots présents dans plus d'un tiers des positions. La relecture vérifie chaque lien position–thème. Thème avec moins de deux personnes → non affiché (« Points non vérifiés »).
- **Plus d'« À retenir »** ni d'appel « sujet » : le sujet vient de l'appel des thèmes ; rubrique finale « Thèmes du débat » (titres + personnes).
- **Autres positions de chaque intervenant** : 5 au plus, hors thèmes ; le reste replié.
- **Description vérifiée mot à mot** : affichée seulement si ses mots importants (5 premières lettres, sans accents), nombres et négation sont dans la citation ; sinon citation seule et description dans « Points non vérifiés » (remplace la règle des faits de la 15.6b).
- **Citation en plusieurs morceaux** (« … ») : chaque morceau vérifié, même personne, phrases consécutives (6 au plus) → passage réel complet affiché, « (passage complet rétabli d'après la transcription) » ; sinon mis de côté.
- **Tranches du débat en réflexion basse** (limite de réponse 3 000 inchangée).
- Version 15.6d (v27).

**Rejeu sur l'export v26** (`outils/rejeu_15_6d.js`, sans réseau) : notes réelles des 6 tranches ; verdicts de relecture réels de la v26 quand le point est le même ; **simulés** : le lien position–thème (jamais relu en v26 : « soutient », sauf « Ma sœur vit en Israël » → deforme) et les points nouveaux. Scénario A : vraie réponse « thèmes » de la v26 ; scénario B : réponse 15.6d **simulée** (`outils/simulation_15_6d/`). Les 8 contrôles passent dans les deux scénarios (thème fascisme avec les trois ; pas d'« À retenir » ; « dédouane » absent du résumé ; contrôles 15.6c). **Limites constatées, non corrigées** : « israel » (11 positions sur 57, sous le tiers) fait entrer 10 à 18 positions sans rapport dans les thèmes qui contiennent « Israël » (« mon père… octobre 1973 », « ma sœur vit en Israël ») — seule la relecture réelle peut les écarter ; 65 descriptions sur environ 75 écartées (paraphrases), « Points non vérifiés » passe à 72-73 entrées ; « innocent » non affiché (thème à une seule personne : la citation de Finkielkraut sur les « civils innocents » est en morceaux dans le désordre) ; une position peut figurer dans 3 thèmes.

**Test de bout en bout** (`outils/e2e_15_6d.js`, Chromium, fausse API) : 15 vérifications (6 tranches en réflexion basse, thèmes, pas d'appel sujet ; arrêt sur quota à la relecture, « Reprendre » ne refait que la relecture ; rubriques ; thème fascisme ; passage complet rétabli ; Réunion inchangée ; aucune erreur JavaScript). `outils/tests_verif_15_6b.js` : 25 sur 25. `outils/e2e_15_6c.js`, `outils/rejeu_15_6c.js` et `outils/simulation_15_6c/` retirés (ils testaient l'appel « sujet et À retenir », supprimé).

**Coût estimé** (débat de 51 min) : 11 appels, environ 51 000 jetons (46 000 à 57 000) contre 77 084 en v26 : tranches environ 30 000 (6 × 5 000 en réflexion basse, d'après les reprises réelles de la v26), thèmes environ 5 000 (entrée 3 300), relecture environ 16 000 en 4 appels (57 éléments, entrée 12 100 : chaque position est relue pour chaque thème). **Durée** : 8 à 10 min (environ 69 000 jetons réservés à 8 000 par minute).

**Choix après le premier rejeu (sans autre réglage)** : (1) le complément n'utilise que les mots du titre présents dans 6 positions au plus ; (2) une position ajoutée par l'appli n'entre que dans un seul thème, celui dont le titre partage le plus de mots avec sa citation (à égalité le premier), et seulement si le modèle ne l'a mise dans aucun thème ; celles que le modèle a mises dans plusieurs thèmes y restent ; (3) un thème est affiché même avec une seule personne (aucune opposition n'est affirmée) ; (4) une description écartée n'est plus listée dans « Points non vérifiés » : simple compteur dans le bilan (gardée dans l'export, avec les mots absents). Au rebase sur la 122 (v28), la consigne de l'appel des thèmes est mise en accord : « une ou plusieurs personnes » (une seule suffit).

**Second rejeu (export v26)** : 8 contrôles OK dans les scénarios A et B ; « israel » n'ajoute plus rien ; « innocent » affiché (scénario B, thème « Y a-t-il des innocents à Gaza ? », Prazan 43:01) ; « Points non vérifiés » : 5 ou 6 entrées (contre 72-73) ; 65 descriptions écartées comptées. Reste : « octobre » fait entrer « mon père… octobre 1973 » dans le thème pogrome (seule la relecture réelle peut l'écarter ; simulé « soutient »). Relecture : 32 à 35 éléments, 2 appels, entrée environ 6 900. **Coût estimé** : 9 appels, environ 45 000 jetons (42 000 à 51 000) ; **durée** 7 à 8 min. Test de bout en bout : 17 sur 17 (onglet Résumé ouvert au démarrage, onglet Transcription rouvert avant le canevas Réunion).

### 122 — Lisibilité — **fusionnée (v27)**
Fusionnée avant la 15.6d (qui passe en v28). Ne touche ni à l'enregistrement, ni aux voix, ni à la chaîne de résumé.
- **Menu du bas toujours visible.** Défaut signalé sur Android 10, Chrome, appli installée : le menu disparaissait en faisant défiler l'écran Canevas / Intervenants / voix (Importer, détail de l'Historique) ; non reproduit en simulation. Correctif : la page ne défile plus ; seule la zone des écrans défile, entre le bandeau du haut et le menu, qui fait partie de la mise en page (hauteur de l'écran, 100dvh) au lieu d'être posé par-dessus. Le bandeau « Nouvelle version » se place juste au-dessus du menu. Position de défilement notée et rétablie sur la zone des écrans.
- **Onglets Transcription | Résumé** sur Enregistrer, Importer et le détail de l'Historique. Transcription : texte, Copier / Partager / Télécharger, canevas, intervenants, voix, Résumer (et, dans l'Historique, les données brutes). Résumé : informations, texte, ses boutons, Refaire / Reprendre, blocs repliés. Résumé grisé tant qu'il n'y en a pas ; il s'ouvre tout seul quand un résumé démarre ; l'onglet choisi est retenu pour chaque écran. Si le résumé attend la validation des voix, l'onglet Transcription s'ouvre avec le rappel au-dessus de l'association.
- **Lecture** : texte à lire en 17 px, interligne 1,7, largeur limitée à 68 caractères (sans effet sur un téléphone), boutons plus espacés (44 px de haut au moins). **Réglages > Taille du texte** : A− / A+, de 90 % à 140 %, gardé sur le téléphone ; agit sur la transcription, le résumé et les textes à lire (pas sur les boutons).
- Version 122 (v27).

**Test** (`outils/e2e_122.js`, Chromium, Android simulé 360 × 688 — écran sans barre d'adresse ni barre de navigation —, tactile, appli déclarée installée en **simulant** la réponse « standalone » de matchMedia, que ce Chromium n'émule pas ; ton export v26 injecté, fausse API) : 18 vérifications. Défilement au doigt jusqu'en bas de l'écran Canevas / Intervenants / voix : la zone défile, pas la page, menu collé au bas et touchable ; bandeau au-dessus du menu ; onglets (grisé, ouverture au démarrage, contenu de chaque onglet, onglet et position retenus après rechargement) ; 17 px / 1,7 ; A+ / A− gardés ; rien ne déborde à 120 % ni à 140 %. `outils/e2e_15_6c.js` adapté (choisir l'onglet Transcription avant le canevas) : 17 sur 17 ; `outils/tests_verif_15_6b.js` : 25 sur 25.

**Limites** : le défaut du menu n'ayant pas été reproduit, seule l'essai sur ton téléphone confirmera la correction. Clavier ouvert : le menu reste au-dessus du clavier (la hauteur de l'écran diminue). Le « tirer pour actualiser » de Chrome ne se déclenche plus (la page ne défile plus).

### 15.6c — Notes vérifiées par tranche, résumé assemblé par l'appli — **fusionnée (v26)**
**Test réel de la 15.6b** (export v25, 120b, 76 103 jetons) : plus d'erreur affirmée, mais résumé trop pauvre. Les notes de tranche étaient riches (Askolovitch « pré-fasciste, néo-fasciste », « fascisation accélérée ») ; regroupements et synthèse ont perdu la matière : aucune position d'Askolovitch dans le résumé, désaccords tous retirés (dont Israël fasciste ou non), « toute personne qui n'a pas commis un crime est un innocent » retiré au lieu d'être rendu à Prazan, Kishinev (11:51) pris pour une question, « Michael rappelle … 19 députés », Mossoul étiqueté « idée citée pour la discuter ».

**Seulement pour le canevas Débat / émission avec voix validées.** Réunion, Conférence et canevas personnels gardent la chaîne d'avant (tranches, regroupements, synthèse), sans changement.

**Fait :**
- **Tranches en JSON** (positions, accords, désaccords, faits, sujet ; citations de 5 à 20 mots d'un seul tenant ; qualifications, mots contestés et responsabilités en priorité). Les notes en texte libre (v24, v25, ou réponse non JSON) sont lues aussi : chaque « citation » devient un point au nom de l'intervenant nommé juste avant.
- **Vérification par tranche, en code** : existence, voix, question, propos rapporté, faits (chiffres et noms propres du passage), doublons (même personne, même phrase). Aucun appel.
- **Réattribution au lieu du retrait** : si la voix pendant les mots cités est nettement celle d'un autre intervenant de la liste, le point lui est rendu, avec « (attribué à X d'après la voix ; une note de la tranche disait Y) ». Voix inconnue ou hors liste : retiré, comme avant.
- **Nature décidée par le code** : « Question — » seulement si la phrase de Whisper finit par « ? » **et** que Gladia, quand il a les mots cités, finit aussi sa phrase par « ? » (Kishinev : « ? » chez Whisper, « . » chez Gladia) ; « Idée citée pour la discuter — » seulement si une formule de propos rapporté précède la citation **dans la même phrase** (plus d'étiquette pour Mossoul, ni pour « le camp Netanyahou diabolise… » après « comme disait Netanyahou. »).
- **Plus de regroupements ni de synthèse.** Trois appels après les tranches, modèle principal seul, chacun gardé pour « Reprendre » :
  1. **Désaccords par thème et points essentiels** (réflexion basse) : le modèle reçoit les positions et faits vérifiés (identifiant, personne, minute, idée, citation) et ne rend que des identifiants : thèmes (4 au plus) avec deux camps ou plus, accords, positions essentielles par personne, 8 faits au plus. Le code construit chaque désaccord à partir des points vérifiés : aucune citation recopiée par le modèle. Thème refusé si un camp n'a pas de point vérifié ou si une personne est dans deux camps.
  2. **Relecture du sens** des seuls points affichés (positions, faits, étiquette de chaque camp, opposition elle-même, accords).
  3. **Sujet et « À retenir »** à partir des points gardés ; « À retenir » sans aucun nom de personne : l'appli ajoute les auteurs et la minute d'après les appuis ; un point qui nomme quelqu'un, sans appui, avec un appui écarté, ou avec un chiffre absent des citations de ses appuis va dans « Points non vérifiés ».
- **5 positions par personne au plus** : d'abord celles d'un désaccord ou d'un accord, puis les essentielles (à défaut, une par tranche à tour de rôle). Le reste, et les faits non retenus, dans le bloc replié **« Autres points vérifiés (n) »**. « Points retirés » et « Points non vérifiés » restent.
- Corrigés au passage : « 10 000 » lu « 10 » et « 000 » dans les faits ; premier mot d'une description pris pour un nom propre (« Environ »).
- Désaccords entre tranches de la 15.6b supprimés (remplacés par les thèmes). Notes JSON affichées lisiblement dans « Voir les résumés par tranche ».
- Version 15.6c (v26).

**Rejeu sur l'export v25** (`outils/rejeu_15_6c.js`, sans réseau) : notes **réelles** des 6 tranches (texte libre v25), vérifiées et assemblées par le code de l'appli ; thèmes, relecture et sujet **simulés** (`outils/simulation_15_6c/`, écrits à la main, identifiants pris dans la liste réelle). Résultat : 47 positions vérifiées dans les notes (13 d'Askolovitch), 2 réattribuées (« guerre asymétrique » et « … est un innocent » rendues à Prazan). Contrôles : 7 sur 8.
- OK : Askolovitch 5 positions dont « pré-fasciste » ; désaccord fascisme Askolovitch contre Finkielkraut (43:54) ; « innocent » à Prazan (43:01) avec la réattribution affichée ; Kishinev n'est pas une question ; « 19 députés » à Finkielkraut partout, « Michael rappelle… » mis de côté ; Mossoul sans étiquette.
- **ÉCHEC : Prazan absent du désaccord fascisme.** Sa phrase de 23:34 (« même le fascisme me semble être un peu excessif ») n'est pas dans les notes v25 de la tranche 3 : rien en aval ne peut la faire revenir. La consigne des tranches JSON la demande en priorité ; seul un vrai résumé dira si le modèle la relève.
- Limites vues : « fascisation accélérée », « horreur », « bouleversement total » (1 ou 2 mots) restent « non vérifiés » (citation trop courte) dans les notes v25 ; « les ennemis doivent être anéantis » (Finkielkraut, 39:28) est une lecture du livre de Lurçat que le code ne voit pas (gardée parmi les autres points ; à surveiller à la relecture).
- Non-régression 15.6b : 25 vérifications sur 25 ; `objectif_15_6b.js` 6 sur 7 (il attend l'extrait « 20% des citoyens », la citation des notes « 20 % des citoyens, un peu plus… » est retrouvée telle quelle).

**Test de bout en bout** (`outils/e2e_15_6c.js`, Chromium, fausse API Groq, tes données injectées ; tranche 3 en JSON écrite à la main) : 17 vérifications. 6 tranches puis thèmes, ni regroupement ni synthèse ; arrêt clair sur quota à la relecture, sans secours ; « Reprendre » ne refait que relecture et sujet ; tranche JSON lue (Prazan 23:34 dans le camp opposé à Askolovitch) ; réattribution affichée et comptée ; « 19 députés » avec Finkielkraut dans « À retenir » ; point écarté par la relecture dans « Points non vérifiés » ; blocs repliés ; canevas Réunion sur la même transcription : chaîne d'avant, aucun appel de la 15.6c ; aucune erreur JavaScript. `outils/e2e_15_6b.js` retiré (il testait la chaîne regroupements + synthèse du débat).

**Coût estimé** (débat de 51 min, jetons réels v25 de l'export) : 10 appels, environ 51 000 jetons (48 000 à 58 000 ; 44 000 de tranches si une réponse est coupée et refaite), soit environ 25 % du quota du jour, contre 76 103 en v25. Détail : tranches 35 000 à 37 000 ; thèmes et points essentiels 3 800 (entrée mesurée au rejeu : 2 500) ; relecture 7 900 en 2 appels (33 points, entrée 5 900) ; sujet et « À retenir » 2 400 (entrée 1 460). **Durée** : 8 à 10 min (Groq compte entrée + réponse maximale demandée : environ 60 000 jetons réservés à 8 000 par minute).

### 15.6b — Vérification resserrée, relecture du sens, désaccords — **fusionnée (v25)**
**Test réel de la 15.6** (export du 6 décembre, 09 h 42, v24) : Lurçat, accords inventés et question prise pour opinion ont disparu. Restent :
- faux retrait « question » : « pas moins de 10 000 morts civiles » (Prazan, 32:36) retiré à cause de la phrase suivante, une question rhétorique ;
- fausses « citations non retrouvées » : « 19 députés » (Finkielkraut, 43:55, 2 mots), « 20 % des citoyens… » (Askolovitch, 44:53, « un peu plus » intercalé) ;
- points « citation non retrouvée » affichés dans le résumé ;
- contenu faux non attrapé : Prazan « utilise » le mot génocide (il le dit abject), Askolovitch « refuse » le mot (« je me fous du mot génocide »), « 20 % des citoyens palestiniens à Gaza » (citoyens d'Israël) ;
- regroupements et synthèse faits par gpt-oss-20b (passage au secours au regroupement 1, cause non notée) : 3 réponses coupées (« length », réflexion 2 400 à 3 200 jetons), nouvel essai en réflexion basse maigre ; 22 408 jetons perdus ;
- « À retenir » : « par les trois intervenants » non détecté ; désaccord central (Israël fasciste ou non, responsabilités) absent.
- Coût réel : 12 appels, 75 090 jetons (tranches 35 713, 120b ; regroupements et synthèse 39 377, 20b).

**Fait (code seul) :**
- **Question** : seule compte la phrase qui contient le plus de mots réellement retrouvés de la citation (plus la phrase suivante).
- **Recherche des citations** : nombres sous une seule forme (« 10 000 » = « 10000 », « 20% » = « 20 % » = « 20 pour cent », « dix-neuf » = 19), mots communs dans l'ordre avec 3 mots intercalés au plus (en plus de la ressemblance des lettres), 2 mots suffisent avec un chiffre, noms comparés sans accents (« Michael » = « Michaël », orthographe de la liste à l'affichage).
- **Citation inexacte** : si une phrase réelle de la même personne en est proche (0,6 à 0,85), elle la remplace, « (citation rétablie d'après la transcription) ». Sinon, le point quitte le résumé pour le bloc replié **« Points non vérifiés »** (avec le passage le plus proche). Accord ou désaccord dont une citation est inexacte : mis de côté aussi.
- **Faits** : chaque chiffre et chaque nom propre de la description doit être dans le passage cité (ou ses phrases voisines) ; sinon la description est écartée et la phrase réelle affichée (« Gaza » absent du passage : « 20 % des citoyens, un peu plus, sont des arabes palestiniens »).
- **À retenir ancré** : chaque point cite les identifiants (P1, A1, D1, F1…) des points qui le fondent ; affiché seulement si tous ont été gardés et s'il ne nomme personne d'autre que leurs auteurs ; sans appui → « non vérifié ». « Tous » couvre aussi « les deux / trois intervenants », « les invités », « chacun des invités »…
- **Modèle** : regroupements et synthèse du résumé ancré jamais avec gpt-oss-20b ; 120b indisponible → arrêt reprenable avec message. Regroupements en réflexion basse. Chaque refus de Groq noté dans le journal des appels (cause d'un passage au secours).
- Outil `outils/rejeu_verif.js` : rejoue la vérification sur un export, sans réseau.
- Version 15.6b (v25).

**Rejeu sur l'export du 6 décembre** (même réponse du modèle, nouvelle vérification) : 10 000 morts gardé (32:35) ; 19 députés et 20 % vérifiés (43:55, 44:53), descriptions fausses (« à Gaza », « à l'Assemblée ») écartées pour la phrase réelle ; position de Prazan sur le mot génocide (« le mot génocide est abject », citation inexacte) et désaccord qui la reprend mis de côté ; « par les trois intervenants » retiré ; deux « À retenir » sans appui mis de côté (ancienne forme de réponse). 25 vérifications automatiques (vrai export) et chargement de la page sans erreur.

**Fait aussi (deux appels au modèle, jamais au modèle de secours) :**
- **Relecture du sens** : après la vérification en code, chaque point gardé est relu par gpt-oss-120b (réflexion basse) avec son énoncé et le passage réel (phrase des mots cités et ses deux voisines, chacune avec son orateur). Verdict « soutient », « deforme » ou « contredit », avec une raison. Un point « deforme » ou « contredit » va dans **« Points non vérifiés »**, avec la raison et le passage réel ; un accord ou un désaccord y va en entier si l'une des personnes échoue ; un « À retenir » qui s'appuie dessus suit. Un point sans verdict utilisable est gardé et compté « non relu » (avertissement). Lots de 3 600 jetons au plus ; les verdicts sont gardés pour « Reprendre ».
- **Désaccords entre tranches** : un appel (120b, réflexion basse) sur les rubriques « Position » et « Points de désaccord » de toutes les tranches ; il cherche deux types d'opposition (une qualification contestée, une responsabilité renvoyée), 3 au plus, une citation de chaque camp. Elles passent par la même vérification et la même relecture que les désaccords de la synthèse. Consigne ajoutée aux notes de chaque tranche : noter les qualifications et attributions de responsabilité avec leur citation, même hors du sujet principal. Les oppositions trouvées sont gardées pour « Reprendre » ; réponse illisible = avertissement.
- **Description d'un fait écartée** : seuls les mots cités et 10 mots de contexte au plus (5 de chaque côté) sont affichés ; la description du modèle et la raison sont dans « Points non vérifiés ».
- **Regroupements, synthèse, désaccords et relecture : modèle principal uniquement.** S'il manque (quota, indisponible), arrêt clair (« l'étape … ne se fait pas avec le modèle de secours », délai de reprise) ; tranches, regroupements et synthèse déjà faits sont gardés, « Reprendre le résumé interrompu » continue à l'étape qui a échoué.
- Bloc **« Points non vérifiés (n) »** replié, sous « Points retirés par la vérification », dans le cadre Résumé des trois écrans (Enregistrer, Importer, détail de l'Historique) ; exporté dans `resume.verification` (`nonVerifies`, `aRelire`, `relecture`, `desaccordsAjoutes`, `avertissements`).

**Mesure sur l'export du 6 décembre** (relecture et désaccords **simulés** : `outils/simulation_15_6b/`, vraies phrases de la transcription, verdicts écrits à la main) : « 10 000 morts », « 19 députés », « 20 % » gardés ; « Prazan utilise le mot », « Askolovitch refuse le mot », « 20 % à Gaza », « par les trois intervenants » absents du résumé affiché (`outils/rejeu_verif.js`, `outils/objectif_15_6b.js`). Ce test prouve le câblage, pas le jugement du modèle : seul un vrai résumé le mesurera. Les deux oppositions simulées (Israël fasciste ou non ; responsabilité du Hamas et d'Israël) apparaissent avec leurs citations vérifiées. Test de bout en bout dans Chromium (`outils/e2e_15_6b.js`, fausse API Groq, ton débat injecté dans l'historique) : arrêt sur quota à la relecture, « Reprendre » ne refait que la relecture, bloc visible dans l'Historique, aucune erreur JavaScript : 15 vérifications ; 25 vérifications de la vérification (`outils/tests_verif_15_6b.js`).

**Coût estimé** (débat de 51 min, d'après les jetons réels de l'export) : 11 à 12 appels, environ 64 000 jetons (58 000 à 72 000), soit environ 32 % du quota du jour de gpt-oss-120b (v24 : 75 090, dont 22 408 perdus en réponses coupées). Détail : tranches 36 500 ; regroupements 11 800 ; synthèse 6 800 ; désaccords 3 800 ; relecture 5 000. **Durée** : environ 9 à 11 min (plancher de 8 min : 64 000 jetons à 8 000 par minute) ; le temps de génération des appels ne pèse presque rien (4 à 5 s chacun).

### 15.6 — Résumé ancré — **fusionnée (v24)**
**Test réel de la 15.5b** (export du 2 décembre, 07 h 53) : attribution par les voix excellente ; erreurs restantes dans le résumé lui-même : « Alain affirme qu'il n'y a pas de civils innocents à Gaza » (il cite Pierre Lurçat pour le dénoncer), une question de l'animateur présentée comme son opinion, accords inventés (« Askolovitch et Prazan estiment… », « Tous jugent… », « Tous reconnaissent… »), désaccord central absent. Coût réel : 10 appels, 61 324 jetons.

**Fait :**
- **Notes ancrées** (Débat / émission avec voix associées) : chaque position, accord, désaccord et chiffre s'appuie sur une citation exacte de 15 mots au plus, avec sa nature [affirme], [rapporte] ou [question] ; un accord ou un désaccord cite les deux personnes.
- **Synthèse structurée** (JSON : sujet, positions, accords, désaccords, faits, à retenir), mise en forme par l'appli dans l'ordre du canevas. Entrée de la synthèse limitée à 3 800 jetons (regroupement plus tôt) pour laisser la place à la réponse.
- **Vérification en code**, sans appel au modèle :
  - la citation doit exister (tolérance sur la ponctuation, les accents et les lettres : « géonocidaire » ≈ « génocidaire ») ;
  - **la voix pendant les mots cités** (mots de Gladia) doit être celle de la personne nommée ; à défaut de mots Gladia, la réplique Whisper ;
  - phrase d'origine terminée par « ? » → question, jamais une opinion ;
  - citation précédée d'une formule de propos rapporté (« disent », « selon », « cette idée que »…) et présentée comme une opinion → retirée ;
  - « tous », « unanimement », « l'ensemble » : seulement si chaque personne de la liste est nommée avec sa citation ;
  - accord ou désaccord : au moins deux personnes, toutes vérifiées.
- **Rien ne disparaît en silence** : bloc replié « Points retirés par la vérification » avec la raison (introuvable, mauvaise personne, question, propos rapporté, « tous »…). Citation non retrouvée dans une position : guillemets retirés, « (citation non retrouvée) ». Changement de voix tout près : « (non vérifié : limite de réplique) ». Bilan à la fin du résumé, dans ses informations et dans l'export (`resume.verification` : bilan, chaque point, retirés, réponse brute).
- **Désaccord principal entre les invités en tête** (marqué par le modèle, sinon le premier qui oppose deux invités). Sans rôles dans la liste, l'animateur est celui qui donne le plus souvent la parole.
- **Vérification légère pour les autres canevas** (et sans voix) : toute citation entre guillemets (3 mots ou plus) doit exister dans le texte ; sinon guillemets retirés et « (citation non retrouvée) » ; bilan.
- Réponse illisible (pas de JSON) : vérification légère et avertissement.
- Prototypes rangés : `outils/verif.py` (phrase par phrase) et `outils/verif_mots.py` (voix pendant les mots cités).
- Version 15.6 (v24).

**Tests** (Chromium, vrai export du débat, fausse API Groq dont la synthèse contient les erreurs signalées) : 20 vérifications. Retirés avec la bonne raison : Lurçat présenté comme opinion (propos rapporté), question présentée comme opinion, accord inventé (introuvable), « Tous jugent », « Tous reconnaissent », chiffre de Mossoul au nom d'Askolovitch (mauvaise personne), « guerre asymétrique » au nom de Finkielkraut (dite par Prazan). Gardés : Lurçat comme idée dénoncée, la question comme question, les citations justes avec leur minute (« sioniste génocidaire est un pléonasme… » 24:47). Citation inventée (« vecteur d'un messianisme fasciste ») : guillemets retirés. Désaccord Askolovitch / Prazan sur le mot génocide en tête. Les 29 vérifications des 15.5a et 15.5b passent toujours.

**Limite** : le code vérifie qui a dit les mots, pas dans quel esprit ; une citation lue pour la dénoncer sans formule de propos rapporté n'est pas détectée (la consigne reste indispensable).

**Coût estimé sur le débat** : environ 75 000 jetons (70 000 à 80 000) au lieu de 61 000, environ 37 % du quota quotidien ; 9 à 10 min ; aucun appel en plus pour la vérification ; Gladia : rien.


### 15.4 bis — Passe « tours de parole » désactivée — **fusionnée (v21)**
**Test réel de la v20** (export du 2 décembre, 05 h 11, débat de 51 min, 452 phrases) : le résumé va au bout, mais la passe tours de parole échoue.
- 32 appels, 200 255 jetons (tout le quota du jour) : 6 fenêtres sur 6 coupées en réflexion haute (4 000 jetons), puis nouvel essai en moyenne, puis partage en deux ; 3 demi-fenêtres encore coupées.
- 80 phrases sans étiquette, 85 « ? » en tout. Répartition : Prazan 242 phrases (54 %), Askolovitch 79, Finkielkraut 46. 50 répliques au lieu de 37.
- Grosses erreurs relevées : réponse d'Askolovitch sur le mot « génocide » et passage sur les ministres arabes donnés à Prazan, fausses répliques de l'animateur.
- Taux de phrases justes : 45,7 % (voir la mesure en 15.5a).

**Décision** : on ne devine plus les orateurs à partir du texte.
- Passe désactivée (`PASSE_TOURS_ACTIVE = false`, code gardé pour la 15.5).
- Champ « Intervenants » gardé : orthographe des noms et rôle de l'animateur. Un propos n'est attribué que si le nom est annoncé juste avant (ou si la personne se nomme) ; sinon « un intervenant ».
- Version 15.4 bis (v21).

### 15.5 — Reconnaissance des voix par Gladia (option du canevas Débat / émission)
Variante retenue : **(b) texte de Whisper (Groq, avec toutes nos réparations) + voix de Gladia**, recoupés par les minutages (une phrase va à la voix qui parle le plus longtemps pendant la phrase). En deux temps.

#### 15.5a — Sonde — **fusionnée (v22)**
- Clé Gladia dans Réglages (facultative), gardée sur le téléphone comme la clé Groq ; « Tester la clé » dit aussi si Gladia accepte l'appel direct depuis le navigateur.
- Bouton « 🎙 Reconnaître les voix (Gladia) » sous la liste des intervenants, pour le canevas Débat / émission, avec l'avertissement : « À réserver aux contenus publics (émissions, conférences) : avec l'offre gratuite, Gladia peut utiliser l'audio pour améliorer ses modèles. » Sur les trois écrans ; si l'audio n'est pas gardé (vidéo importée), l'appli demande le fichier d'origine.
- **Seule la piste son part chez Gladia, jamais une vidéo entière** (comme pour Whisper, étape 11 bis) : MP4 / MOV → piste son recopiée dans un .m4a sans décodage ; autre vidéo → décodage puis .wav mono 16 kHz ; un fichier audio part tel quel. Vérifié : vidéo de 47 Mo → .m4a de 245 Ko, une seule piste son AAC de 20 s.
- Appels conformes à la doc officielle de Gladia : `POST /v2/upload` (multipart, champ `audio`, en-tête `x-gladia-key`) → `audio_url` ; `POST /v2/pre-recorded` avec `audio_url`, `model: "solaria-3"`, `language_config: { languages: ["fr"] }` (une seule langue, pas de code switching avec solaria-3), `diarization: true`, `diarization_config: { number_of_speakers: N }` (N = nombre d'intervenants de la liste ; omis si la liste est vide) → `id`, `result_url` ; `GET /v2/pre-recorded/:id` répété jusqu'à `status: "done"`. Avancement de l'envoi en %.
- **Suppression chez Gladia dès réception** (`DELETE /v2/pre-recorded/:id`, non décrit sur la page de la doc lue : gardé, et l'erreur s'affiche s'il échoue), même après un échec. Limites vérifiées avant l'envoi : 1 000 Mo, 2 h 15.
- Réponse brute de Gladia (texte, voix, minutages), `number_of_speakers`, paramètres envoyés, fichier envoyé (nom, taille, méthode d'extraction), étapes et suppression gardés avec les données brutes de l'entrée et dans l'export de diagnostic (`voixGladia`). Un essai raté n'efface pas un résultat obtenu avant.
- Message clair si l'appel direct est refusé par le navigateur.
- **Minutage de chaque phrase Whisper gardé à travers les réparations** (phrases d'extraits comprises) : `minutageWhisper` dans l'export (éléments et phrases). Absent pour les transcriptions d'avant la v22.
- Pas encore d'écran d'association ; le résumé n'utilise pas encore les voix.
- Outil de mesure `outils/mesure_voix.py` (sans clé ni réseau) et référence `outils/reference_tours_debat_repliques.txt`.
- Version 15.5a (v22).

**Tests automatiques** (Chromium, fausses API Groq et Gladia) : 17 vérifications (dont paramètres conformes à la doc et piste son seule pour une vidéo) (minutage gardé et phrases minutées, bouton seulement en Débat / émission, paramètres envoyés, fichier joint entier, suppression, résultat gardé et exporté, gardé après une nouvelle transcription, appel direct refusé, test de la clé, essai raté sans effacer le résultat). Outil de mesure vérifié sur un faux résultat Gladia.

**Mesure de la v20 avec l'outil** (référence de 37 répliques) : 45,7 % de phrases justes (203 sur 444), 50,5 % hors passages incertains, 10 changements d'orateur retrouvés sur 36 (la 15.2 : 51 % et 18 sur 36). L'animateur est le plus mal reconnu (34 phrases justes sur 103) ; 115 phrases d'Askolovitch données à Prazan.

**Sonde réelle** (export du 2 décembre, 07 h 14, débat de 51 min, 455 phrases) :
- Appel direct accepté depuis le téléphone. Envoyé : la piste son seule (.m4a de 74 Mo, au lieu de la vidéo de 696 Mo). Gladia : 1 252 répliques, 3 voix, réponse en moins d'une minute, suppression faite. Temps facturé : 51 min (0,85 h).
- Mesure (`outils/mesure_voix.py`, débuts des répliques de la référence repérés plus strictement, vérifiés à la main) :

| | Phrases justes | Hors passages incertains | Changements retrouvés (sur 36) | Répliques (réf. 37) |
|---|---|---|---|---|
| v20, tours de parole devinés | 45,9 % | 50,7 % | 10 | 50 |
| (a) texte et voix de Gladia | 95,1 % | 96,3 % | 32 | 61 |
| (b) texte de Whisper + voix de Gladia | **95,3 %** | **96,3 %** | **32** | **58** |

- Association des voix : voix 1 = Finkielkraut, voix 0 = Askolovitch, voix 2 = Prazan (sans ambiguïté). Tous les pièges de la référence sont justes (Levinas, Lurçat, Bruteau et Courtois, 19 députés arabes, « un habitant sur cinq », réponse d'Askolovitch sur le mot « génocide », ministres arabes, Mucem).
- Les 21 phrases fausses de (b) : 5 sans minutage (repères « [...] », « Voilà. ») ; des phrases courtes en limite de réplique (« Claude Ascolovitch. », « C'est vrai. », « C'est bien pire que ça. ») ; 5 phrases du milieu d'une réplique d'Askolovitch données à l'animateur (relances possibles, absentes de la référence) ; la fin incertaine (431-435).
- Textes : 95 % de mots identiques. Gladia a ses propres fautes (« tarote », « Tom Seggeweke », « ouinuad naïrhan », « cette inquiétude » pour « cet incipit »). Les 4 passages non transcrits par Whisper sont vides chez Gladia aussi (générique, musique).
- **Décision** : variante (b) confirmée (aussi juste que (a), moins de répliques, garde le texte validé et ses réparations).

#### 15.5b — Écran d'association et résumé sur le texte attribué — **fusionnée (v23)**
- **Recoupement** : chaque phrase de Whisper va à la voix qui parle le plus longtemps pendant la phrase (minutage gardé depuis la 15.5a). Une phrase sans minutage prend la voix de ses voisines si elles ont la même, sinon « Un intervenant ».
- **Écran d'association** (sous la liste des intervenants, canevas Débat / émission) : pour chaque voix, temps de parole, nombre de phrases, 3 phrases typiques réparties dans le temps, menu des noms de la liste (ou « Un intervenant »). Deux voix peuvent recevoir le même nom (une personne coupée en deux voix).
- **Proposition automatique** d'après les indices : « X, votre réaction ? » (ou une phrase faite surtout du nom) puis changement de voix → la nouvelle voix est X ; la voix qui prononce un nom n'est probablement pas cette personne ; la voix qui donne la parole est probablement l'animateur. L'indice principal est affiché sous chaque voix. Sur le débat : proposition juste pour les 3 voix.
- **Validation obligatoire** avant le résumé Débat / émission ; l'association est gardée avec l'entrée (`associationVoix`, liée au résultat Gladia). Un résultat Gladia refait demande une nouvelle association.
- **Résumé sur le texte attribué** : répliques « Nom : … » ; les règles 3 et 8 (« qui parle ») sont remplacées : l'étiquette fait foi, même sans nom annoncé, y compris après [...]. Les autres règles restent (citer pour dénoncer, conditions, chiffres rattachés, questions réellement posées). Le résumé note l'attribution (`resume.attribution`), affichée dans ses informations.
- **Affichage** : bloc replié « Voir la transcription par intervenant » sous la transcription (repères d'origine remis) ; le téléchargement .txt de la transcription donne cette version.
- **Réutilisation** : résultat Gladia et association gardés avec l'entrée ; « Refaire le résumé » ne renvoie rien à Gladia.
- Version 15.5b (v23).

**Mesure sur le débat** (noms produits par l'appli, après association) : **96,0 % de phrases justes** (429 sur 447), 97,0 % hors passages incertains, 32 changements d'orateur sur 36, 54 répliques (référence : 37).

**Coût estimé du résumé du débat** (d'après le résumé réel de la v20 sur le même texte étiqueté) : environ 9 appels (6 tranches, 2 regroupements, synthèse), environ 54 000 jetons Groq (36 000 envoyés, 19 000 reçus), soit un peu plus d'un quart du quota quotidien de 200 000 jetons, et environ 7 à 9 min avec la limite de 8 000 jetons par minute. Gladia : rien (résultat réutilisé).

**Tests automatiques** (Chromium, vrai export du débat, fausse API Groq ; Gladia bloquée pour prouver qu'elle n'est pas appelée) : 12 vérifications (panneau, proposition juste, résumé refusé avant validation, association gardée, bloc par intervenant, consigne voix sans l'ancienne règle 3, rien envoyé à Gladia, Refaire sans Gladia, téléchargement .txt) ; les 17 vérifications de la 15.5a passent toujours.

### 15.4 — « Refaire le résumé » relance toujours, et toute erreur s'affiche — **fusionnée (v20)**
**Constat** (export de 17 h 59, v19) : après « Refaire le résumé » sur le débat, le résumé gardé était toujours celui de la v18 (03:01 UTC), les tours de parole ceux de la v18 (méthode 1, sans date ni appels), et rien dans l'export ne montrait qu'une relance avait été tentée.

**Causes trouvées dans le code** (le cas normal, rejoué avec une fausse API, fonctionnait) :
- un appel à Groq sans délai maximal : s'il ne revenait jamais (téléphone en veille, réseau changé), le résumé restait « en cours » indéfiniment, boutons grisés ;
- rien n'était gardé avant la fin complète (tours de parole + résumé, 14 à 16 min pour le débat) : une appli mise en arrière-plan ou rechargée perdait toute trace de la relance, et à la réouverture rien ne le disait ;
- l'avancement d'un résumé interrompu (`resumeEnCours`) n'était pas dans l'export ;
- plusieurs cas sortaient sans message (résumé déjà en cours, transcription en cours, texte vide, erreur au démarrage) ;
- après un échec, « Refaire le résumé » devenait « Reprendre le résumé ».

**Fait :**
- « Refaire le résumé » relance toujours un résumé complet. Les tours de parole déjà calculés avec la méthode actuelle et la même liste d'intervenants sont réutilisés (c'est indiqué : « tours de parole repris du … ») ; avec une liste modifiée, ils sont refaits.
- Bouton à part « Reprendre le résumé interrompu » quand un essai a laissé des phrases étiquetées ou des tranches.
- Délai maximal de 3 min par appel ; un nouvel essai, puis erreur affichée.
- Aucun refus ni erreur en silence : message pour chaque cas, filet pour les erreurs inattendues.
- L'essai est gardé avec l'entrée dès son lancement (date, version, mode, appels faits, erreur éventuelle) ; à la réouverture, un essai échoué ou non terminé est signalé.
- Export : `resumeNonTermine` (lancé le, version, erreur, phrases étiquetées, tranches faites, appels) et version de l'appli qui a fait le résumé.
- Version 15.4 (v20).

**Tests automatiques** (Chromium, fausse API) : 14 vérifications (échec d'une fenêtre, reprise des seules fenêtres manquantes, Refaire après réussite, Groq muet, clic pendant un résumé, appli fermée, erreur au démarrage, clé absente).

### 15.3 — Tours de parole : une étiquette par phrase — **fusionnée (v19)**
**Mesure de la 15.2** (export 20 h 37, comparé à la référence des tours de parole établie à la lecture : A = Alain Finkielkraut, C = Claude Askolovitch, M = Michaël Prazan) :
- **51 % de phrases justes** (225 sur 442 ; 54 % hors passages incertains) ;
- 18 changements d'orateur retrouvés sur 36 ;
- 33 répliques au lieu de 37.

Les changements posés étaient presque toujours au bon endroit, mais la moitié manquait : des blocs entiers passaient à l'orateur voisin (« Nous n'existerons pas sans l'autre » à Prazan ; « C'est bien pire que ça » à Askolovitch ; Bruteau et Courtois, le Mucem à Askolovitch). Le format en plages (« début-fin : Nom ») laissait le modèle glisser sur de longs blocs.

**Fait :**
- **Une étiquette par phrase** : une ligne « n CODE » pour chaque phrase, avec des codes d'une lettre (A, C, M… d'après les noms ; « ? » = inconnu). Une phrase sans ligne devient « ? », sans hériter de la précédente, et elle est comptée.
- **Fenêtres de 80 phrases** :
  - les 10 phrases d'avant sont fournies avec leurs étiquettes déjà décidées ;
  - les 5 phrases d'après sont fournies sans étiquette (contexte seulement) ;
  - le début et la fin de l'enregistrement sont signalés.
- **Réflexion haute** pour la seule passe des tours de parole. Si la réponse est coupée, un nouvel essai en réflexion moyenne ; si elle l'est encore, la fenêtre est partagée en deux (une fois).
- **Rôles enrichis** (« Claude Askolovitch : invité, auteur de « Mes mains pleines de sang » ») transmis tels quels à la passe. Les répliques sont étiquetées par le nom seul, les rôles restant dans les consignes.
- **Consigne de la passe** : une citation lue à voix haute reste dans la réplique de celui qui la lit. Elle rappelle aussi de vérifier chaque phrase sans prolonger un orateur par habitude.
- **Consigne de résumé** : citer, rapporter, lire ou résumer une idée pour la critiquer, la réfuter ou s'en indigner n'est pas la soutenir ; écrire « X cite l'idée que … pour la dénoncer ».
- **Export de diagnostic** : l'étiquette de chaque phrase, les codes, et les réponses brutes de la passe (gardées avec l'entrée, donc présentes même quand les tours sont réutilisés).
- Les tours de parole de la v18 (plages) ne sont pas réutilisés : ils sont refaits avec la nouvelle méthode.
- Version 15.3 (v19).

**Coût et durée de la nouvelle passe sur le débat** (452 phrases, 6 fenêtres) :
- entrée mesurée : 2 700 à 3 900 jetons par fenêtre ;
- sortie estimée : environ 350 jetons d'étiquettes, plus 2 000 à 3 500 jetons de réflexion haute ;
- soit **6 appels, environ 35 000 à 44 000 jetons, environ 6 à 7 min** (un appel par minute environ, avec la limite de 8 000 jetons/min) ;
- avec le résumé Débat / émission ensuite (45 000 à 49 000 jetons, 7 à 9 min), un premier résumé complet coûte **environ 80 000 à 93 000 jetons, environ 14 à 16 min**, soit 2 par jour avec 200 000 jetons/jour ;
- un nouvel essai ou un partage de fenêtre ajoute 1 ou 2 appels.

**Objectif à mesurer sur le prochain export** (même script de mesure) : au moins 85 % de phrases justes et au moins 30 changements d'orateur retrouvés sur 36.

**Tests automatiques** (Chromium, fausse API, texte réel du débat) : 21 vérifications.
- Même découpage en 452 phrases que la mesure.
- Fenêtres 1-80, …, 401-452, avec 10 phrases étiquetées avant et 5 après.
- Codes et rôles enrichis transmis.
- Réflexion haute, nouvel essai en moyenne, partage en deux (81-120 et 121-160).
- Aucune requête au-delà de 7 600 jetons.
- Ligne oubliée → « ? » comptée.
- Export complet, y compris quand les tours sont réutilisés.
- La fausse API répondant avec la référence, la mesure sur l'export retrouve 441 phrases justes sur 442 (la ligne volontairement oubliée) et 36 changements sur 36 : la chaîne restitue fidèlement les étiquettes du modèle.
- Non-régression : 15.2 (32 vérifications adaptées au nouveau format), 15 (42) et 15.1 (8).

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
