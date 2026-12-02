// Service worker du Transcripteur : garde une copie de l'appli sur le téléphone
// pour qu'elle s'ouvre même sans réseau.
// Stratégie « réseau d'abord » : on prend la version en ligne si possible (les mises à jour
// arrivent donc toutes seules), et la copie sur le téléphone seulement si le réseau ne répond pas.
// Les appels à Groq (autre site) ne passent jamais par ici.
// Il reçoit aussi les fichiers partagés depuis une autre appli (« Partager vers Transcripteur », Android).

var VERSION_CACHE = 'transcripteur-v23'; // même numéro que VERSION_APPLI dans index.html
var CACHE_PARTAGE = 'transcripteur-partage';                  // le fichier partagé en attente (jamais effacé par une mise à jour)
var CACHE_DICTIONNAIRE_WHISPER = 'transcripteur-dictionnaire-whisper'; // géré par l'appli elle-même (jamais effacé par une mise à jour)
var ADRESSE_FICHIER_PARTAGE = './fichier-partage-en-attente';
var DELAI_MAX_RESEAU = 4000; // ms : au-delà, on utilise la copie sur le téléphone
var FICHIERS_APPLI = [
  './',
  './index.html',
  './manifest.json',
  './icones/favicon.svg',
  './icones/icone-32.png',
  './icones/icone-180.png',
  './icones/icone-192.png',
  './icones/icone-512.png'
];

self.addEventListener('install', function (evenement) {
  evenement.waitUntil(
    caches.open(VERSION_CACHE).then(function (cache) { return cache.addAll(FICHIERS_APPLI); })
      .then(function () { return self.skipWaiting(); })
  );
});

// Supprime les copies des anciennes versions.
self.addEventListener('activate', function (evenement) {
  evenement.waitUntil(
    caches.keys().then(function (noms) {
      return Promise.all(noms.filter(function (nom) { return nom !== VERSION_CACHE && nom !== CACHE_PARTAGE && nom !== CACHE_DICTIONNAIRE_WHISPER; })
        .map(function (nom) { return caches.delete(nom); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function chercherSurLeReseau(requete) {
  return new Promise(function (resoudre, rejeter) {
    var minuteur = setTimeout(function () { rejeter(new Error('Réseau trop lent')); }, DELAI_MAX_RESEAU);
    fetch(requete).then(function (reponse) {
      clearTimeout(minuteur);
      if (reponse && reponse.ok) {
        var copie = reponse.clone();
        caches.open(VERSION_CACHE).then(function (cache) { cache.put(requete, copie); });
      }
      resoudre(reponse);
    }, function (erreur) {
      clearTimeout(minuteur);
      rejeter(erreur);
    });
  });
}

// Reçoit un fichier partagé : le range sur le téléphone, puis ouvre l'appli sur l'écran Importer.
// (GitHub Pages n'a pas de serveur : c'est le service worker qui joue ce rôle.)
function recevoirPartage(requete) {
  var adresseAppli = function (etat) { return new URL('./?partage=' + etat, self.registration.scope).href; };
  return requete.formData().then(function (formulaire) {
    var fichiers = formulaire.getAll('fichiers').filter(function (f) { return f && typeof f !== 'string' && f.size > 0; });
    if (!fichiers.length) return Response.redirect(adresseAppli('vide'), 303);
    var fichier = fichiers[0];
    return caches.open(CACHE_PARTAGE).then(function (cache) {
      return cache.put(ADRESSE_FICHIER_PARTAGE, new Response(fichier, {
        headers: {
          'Content-Type': fichier.type || 'application/octet-stream',
          'X-Nom-Fichier': encodeURIComponent(fichier.name || 'fichier-partage'),
          'X-Nombre-Fichiers': String(fichiers.length)
        }
      }));
    }).then(function () { return Response.redirect(adresseAppli('1'), 303); });
  }).catch(function () {
    return Response.redirect(adresseAppli('erreur'), 303);
  });
}

self.addEventListener('fetch', function (evenement) {
  var requete = evenement.request;
  if (requete.method === 'POST' && /\/partage-recu$/.test(new URL(requete.url).pathname)) {
    evenement.respondWith(recevoirPartage(requete));
    return;
  }
  if (requete.method !== 'GET') return;
  if (new URL(requete.url).origin !== self.location.origin) return;
  // Le dictionnaire de Whisper (environ 800 Ko) : l'appli le télécharge et le garde elle-même, sans le délai
  // de 4 s du « réseau d'abord », qui couperait le téléchargement sur un réseau lent.
  if (/\/whisper\/multilingual\.tiktoken$/.test(new URL(requete.url).pathname)) return;

  evenement.respondWith(
    chercherSurLeReseau(requete).catch(function () {
      return caches.match(requete, { ignoreSearch: true }).then(function (reponse) {
        if (reponse) return reponse;
        if (requete.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});

// Toucher la notification « Enregistrement en cours » ramène sur l'appli.
self.addEventListener('notificationclick', function (evenement) {
  evenement.notification.close();
  evenement.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (fenetres) {
    for (var i = 0; i < fenetres.length; i++) {
      if ('focus' in fenetres[i]) return fenetres[i].focus();
    }
    return self.clients.openWindow(self.registration.scope);
  }));
});

// La page demande une notification (écran éteint pendant un enregistrement, ou test depuis Réglages).
// C'est le service worker qui l'affiche : il continue de tourner quand Android met la page en pause.
self.addEventListener('message', function (evenement) {
  var demande = evenement.data || {};
  if (demande.type !== 'montrer-notification') return;
  evenement.waitUntil(self.registration.showNotification(demande.titre, {
    body: demande.corps,
    tag: demande.etiquette,
    renotify: true,
    requireInteraction: true,
    vibrate: [300, 150, 300],
    icon: 'icones/icone-192.png'
  }));
});
