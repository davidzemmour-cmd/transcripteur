// Test de l'étape 122 « lisibilité » (Chromium), sans réseau : appli installée sur Android simulée (affichage
// « standalone », 360 × 688 : écran de 760 moins la barre d'état et la barre de navigation Android), tactile.
// Données : un export de diagnostic (transcription longue, intervenants, voix) injecté dans l'historique ; fausse API Groq
// (résumé de réunion simple) ; aucune clé réelle.
// Usage : node outils/e2e_122.js export.json dossier_de_sortie
const { chromium } = require('playwright'); const fs = require('fs'); const http = require('http'); const path = require('path');
const DEPOT = path.join(__dirname, '..'), EXP = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), SORTIE = process.argv[3];
const serveur = http.createServer((q, r) => { const f = path.join(DEPOT, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.json') ? 'application/json' : 'text/javascript' }); r.end(d); } }); });
const resultats = []; const test = (n, c, i) => { resultats.push(c); console.log((c ? 'OK   ' : 'ÉCHEC') + ' ' + n + (i ? ' — ' + i : '')); };
(async () => {
  await new Promise(r => serveur.listen(8767, r));
  const b = await chromium.launch();
  const ctxt = await b.newContext({ viewport: { width: 360, height: 688 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block',
    userAgent: 'Mozilla/5.0 (Linux; Android 10; SM-A505F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' });
  const p = await ctxt.newPage();
  const cdp = await ctxt.newCDPSession(p);
  // Ce Chromium sans écran n'émule pas « display-mode » : l'appli est déclarée installée en remplaçant la réponse de
  // matchMedia pour cette seule requête (SIMULÉ). La hauteur sans barre d'adresse est celle de la fenêtre (688).
  await p.addInitScript(() => { const mm = window.matchMedia.bind(window);
    window.matchMedia = (q) => /display-mode:\s*standalone/.test(q) ? ({ matches: true, media: q, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } }) : mm(q); });
  const erreurs = []; p.on('pageerror', e => erreurs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreurs.push(m.text()); });
  await p.addInitScript(() => { localStorage.setItem('transcripteur_cle_groq', 'gsk_test'); localStorage.setItem('transcripteur_cle_gladia', 'test'); });
  await ctxt.route('https://api.groq.com/**', route => route.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify({ choices: [{ message: { content: 'Résumé de test.\n\nDécisions :\n- Aucune.' }, finish_reason: 'stop' }], usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 } }) }));
  await p.goto('http://localhost:8767/'); await p.waitForTimeout(600);
  test('appli vue comme installée (affichage « standalone » simulé)', await p.evaluate(() => matchMedia('(display-mode: standalone)').matches));
  await p.evaluate(async (e) => {
    const base = await new Promise((ok, ko) => { const d = indexedDB.open('transcripteur', 2); d.onupgradeneeded = () => { const b = d.result; b.createObjectStore('transcriptions', { keyPath: 'id', autoIncrement: true }); b.createObjectStore('audios', { keyPath: 'id' }); b.createObjectStore('diagnostics', { keyPath: 'id' }); }; d.onsuccess = () => ok(d.result); d.onerror = () => ko(d.error); });
    await new Promise((ok, ko) => { const t = base.transaction(['transcriptions', 'diagnostics'], 'readwrite');
      t.objectStore('transcriptions').put({ id: 1, date: Date.parse('2026-12-02T06:14:00Z'), source: 'import', nomFichierAudio: 'repliques.mp3', dureeSecondes: 3060, texte: e.texteFinal, statut: 'transcrit', aAudio: false,
        intervenants: e.intervenantsSaisis, associationVoix: e.associationVoix, passagesSignales: [], passagesRecuperes: [] });
      t.objectStore('diagnostics').put({ id: 1, appels: [], minutage: e.minutageWhisper.elements, texteMinute: e.texteFinal, voixGladia: e.voixGladia });
      t.oncomplete = ok; t.onerror = () => ko(t.error); });
  }, EXP);
  await p.reload(); await p.waitForTimeout(600);
  await p.tap('nav [data-ecran="historique"]'); await p.waitForTimeout(400);
  await p.tap('.carte-historique'); await p.waitForTimeout(1200);
  const zone = '#actions-transcription-historique';
  await p.selectOption(zone + ' [data-choix-canevas]', 'debat'); await p.waitForTimeout(300);

  // --- a. Menu du bas : défilement au doigt sur l'écran Canevas / Intervenants / voix, jusqu'en bas.
  const etatMenu = () => p.evaluate(() => {
    const n = document.querySelector('nav').getBoundingClientRect(), main = document.querySelector('main');
    const touche = document.elementFromPoint(n.left + n.width / 2, n.top + n.height / 2);
    return { haut: Math.round(n.top), bas: Math.round(n.bottom), hauteur: innerHeight, dansLeMenu: !!(touche && touche.closest('nav')),
      defilementPage: Math.round(document.scrollingElement.scrollTop), defilementZone: Math.round(main.scrollTop), maxZone: main.scrollHeight - main.clientHeight };
  });
  test('champ « Intervenants » et bloc des voix visibles (écran du défaut signalé)', await p.evaluate(() => { const c = document.querySelector('#actions-transcription-historique .champ-intervenants'); return !!c && c.offsetParent !== null; }));
  const avant = await etatMenu();
  // Glissements du doigt (vrais événements tactiles) jusqu'à ce que la zone ne défile plus.
  const glisser = async () => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 180, y: 560 }] });
    for (let y = 540; y >= 60; y -= 40) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 180, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  let precedent = -1;
  for (let k = 0; k < 400; k++) { await glisser(); const d = await p.evaluate(() => document.querySelector('main').scrollTop); if (d === precedent) break; precedent = d; }
  await p.waitForTimeout(400);
  const apres = await etatMenu();
  console.log('Menu avant / après défilement :', JSON.stringify(avant), JSON.stringify(apres));
  test('a. la zone des écrans a défilé jusqu\'en bas (au doigt), la page elle-même non', apres.defilementZone > 2000 && apres.defilementZone >= apres.maxZone - 2 && apres.defilementPage === 0, apres.defilementZone + ' / ' + apres.maxZone);
  test('a. menu du bas toujours visible et touchable, collé au bas de l\'écran', apres.bas === apres.hauteur && apres.haut === avant.haut && apres.dansLeMenu);
  await p.screenshot({ path: path.join(SORTIE, '1_bas_de_page_menu.png') });
  // Bandeau « Nouvelle version » : au-dessus du menu, sans le cacher.
  await p.evaluate(() => { document.getElementById('bandeau-mise-a-jour').hidden = false; });
  const bandeau = await p.evaluate(() => { const a = document.getElementById('bandeau-mise-a-jour').getBoundingClientRect(), n = document.querySelector('nav').getBoundingClientRect(); return { basBandeau: Math.round(a.bottom), hautMenu: Math.round(n.top), basMenu: Math.round(n.bottom) }; });
  test('a. bandeau « Nouvelle version » juste au-dessus du menu, menu intact', bandeau.basBandeau === bandeau.hautMenu && bandeau.basMenu === 688, JSON.stringify(bandeau));
  await p.evaluate(() => { document.getElementById('bandeau-mise-a-jour').hidden = true; });

  // --- b. Onglets.
  const onglets = () => p.evaluate(() => { const z = document.querySelector('#zone-resume-historique').closest('.zone-transcription');
    const b = [...z.querySelectorAll('.onglets button')]; return { actif: b.find(x => x.classList.contains('actif')).dataset.onglet, resumeGrise: b[1].disabled }; });
  let o = await onglets();
  test('b. sans résumé : onglet Transcription actif, Résumé grisé', o.actif === 'transcription' && o.resumeGrise);
  await p.selectOption(zone + ' [data-choix-canevas]', 'reunion');
  await p.tap(zone + ' [data-action="resumer"]');
  await p.waitForTimeout(400);
  o = await onglets();
  test('b. l\'onglet Résumé s\'ouvre tout seul quand le résumé démarre', o.actif === 'resume' && !o.resumeGrise);
  const t0 = Date.now(); while (Date.now() - t0 < 60000 && !(await p.textContent('#texte-resume-historique')).trim()) await p.waitForTimeout(300);
  const visibles = await p.evaluate(() => { const vis = s => { const e = document.querySelector(s); return !!e && e.offsetParent !== null; };
    return { texteResume: vis('#texte-resume-historique'), boutonsResume: vis('#actions-resume-historique [data-action="copier"]'), refaire: vis('#bouton-refaire-resume-historique'),
      texteTranscription: vis('#texte-transcription-historique'), resumer: vis('#actions-transcription-historique [data-action="resumer"]'), donneesBrutes: vis('#donnees-brutes-historique') }; });
  test('b. onglet Résumé : texte, Copier/Partager/Télécharger et « Refaire » ; transcription et ses boutons cachés',
    visibles.texteResume && visibles.boutonsResume && visibles.refaire && !visibles.texteTranscription && !visibles.resumer, JSON.stringify(visibles));
  await p.screenshot({ path: path.join(SORTIE, '2_onglet_resume.png') });
  await p.tap('#zone-resume-historique >> xpath=ancestor::div[contains(@class,"zone-transcription")] >> .onglets [data-onglet="transcription"]');
  await p.waitForTimeout(200);
  const vis2 = await p.evaluate(() => { const vis = s => { const e = document.querySelector(s); return !!e && e.offsetParent !== null; };
    return { texteTranscription: vis('#texte-transcription-historique'), resumer: vis('#actions-transcription-historique [data-action="resumer"]'), canevas: vis('#actions-transcription-historique [data-choix-canevas]'), texteResume: vis('#texte-resume-historique') }; });
  test('b. onglet Transcription : texte, Résumer, Canevas ; résumé caché', vis2.texteTranscription && vis2.resumer && vis2.canevas && !vis2.texteResume, JSON.stringify(vis2));
  // Onglet retenu après rechargement (le résumé existe dans l'historique).
  await p.tap('#zone-resume-historique >> xpath=ancestor::div[contains(@class,"zone-transcription")] >> .onglets [data-onglet="resume"]');
  const voulu = await p.evaluate(() => { const m = document.querySelector('main'); m.scrollTop = 300; return m.scrollTop; });
  await p.waitForTimeout(500);
  await p.reload(); await p.waitForTimeout(1500);
  o = await onglets();
  const defil = await p.evaluate(() => document.querySelector('main').scrollTop);
  test('b. après rechargement : même entrée, onglet Résumé retenu, position de défilement rétablie', o.actif === 'resume' && Math.abs(defil - voulu) <= 2, 'défilement ' + defil + ' (avant : ' + voulu + ')');
  await p.screenshot({ path: path.join(SORTIE, '3_apres_rechargement.png') });

  // --- c. Lecture et « Taille du texte ».
  const tailles = () => p.evaluate(() => { const c = getComputedStyle(document.getElementById('texte-transcription-historique')); return { taille: c.fontSize, interligne: c.lineHeight }; });
  let t = await tailles();
  test('c. texte de lecture 17 px, interligne 1,7', t.taille === '17px' && Math.abs(parseFloat(t.interligne) - 28.9) < 0.2, JSON.stringify(t));
  await p.tap('nav [data-ecran="reglages"]'); await p.waitForTimeout(300);
  await p.locator('#bouton-texte-plus').scrollIntoViewIfNeeded();
  await p.tap('#bouton-texte-plus'); await p.tap('#bouton-texte-plus');
  test('c. A+ deux fois : 120 %', (await p.textContent('#valeur-taille-texte')) === '120 %');
  await p.screenshot({ path: path.join(SORTIE, '4_reglages_taille.png') });
  await p.reload(); await p.waitForTimeout(800);
  t = await tailles();
  test('c. 120 % gardé après rechargement (20,4 px)', t.taille === '20.4px', JSON.stringify(t));
  const debordement = await p.evaluate(() => [...document.querySelectorAll('main *')].filter(e => e.offsetParent !== null && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.tagName + '.' + e.className).slice(0, 5));
  test('c. à 120 %, rien ne déborde en largeur', debordement.length === 0, debordement.join(', '));
  await p.tap('nav [data-ecran="historique"]'); await p.waitForTimeout(400);
  await p.tap('.carte-historique'); await p.waitForTimeout(1200);
  await p.screenshot({ path: path.join(SORTIE, '5_transcription_120.png') });
  for (let k = 0; k < 2; k++) await p.evaluate(() => document.getElementById('bouton-texte-plus').click());
  await p.waitForTimeout(200);
  const deb140 = await p.evaluate(() => [...document.querySelectorAll('main *')].filter(e => e.offsetParent !== null && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.tagName + '.' + e.className).slice(0, 5));
  test('c. à 140 % (maximum), rien ne déborde en largeur dans le détail de l\'historique', (await p.textContent('#valeur-taille-texte')) === '140 %' && deb140.length === 0, deb140.join(', '));
  const ongletsEcrans = await p.evaluate(() => ['zone-transcription', 'zone-transcription-import', 'zone-resume-historique'].map(id => {
    const z = document.getElementById(id).closest('.zone-transcription'); const b = z.querySelectorAll('.onglets button'); return b.length === 2 && b[1].textContent === 'Résumé'; }));
  test('b. onglets présents sur Enregistrer, Importer et le détail de l\'Historique', ongletsEcrans.every(Boolean), JSON.stringify(ongletsEcrans));
  for (let k = 0; k < 6; k++) { await p.evaluate(() => { const b = document.getElementById('bouton-texte-moins'); if (!b.disabled) b.click(); }); }
  test('c. A− jusqu\'à 90 % au plus bas', (await p.textContent('#valeur-taille-texte')) === '90 %');
  test('aucune erreur JavaScript', erreurs.length === 0, erreurs.join(' | '));
  console.log('\n' + resultats.filter(Boolean).length + '/' + resultats.length + ' vérifications');
  await b.close(); serveur.close();
})().catch(e => { console.error(e); process.exit(1); });
