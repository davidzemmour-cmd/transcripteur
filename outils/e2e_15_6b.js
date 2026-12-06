// Test de bout en bout (Chromium) : tes données injectées dans l'historique, fausse API Groq (réponses SIMULÉES : tranches,
// regroupements et synthèse = vraies réponses de l'export ; désaccords et relecture = simulations du dépôt).
const { chromium } = require('playwright'); const fs = require('fs'); const http = require('http'); const path = require('path');
const DEPOT = '/home/user/transcripteur', EXP = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), SIM = DEPOT + '/outils/simulation_15_6b/';
const DES = JSON.parse(fs.readFileSync(SIM + 'desaccords_simules.json', 'utf8')), REL = JSON.parse(fs.readFileSync(SIM + 'relecture_simulee.json', 'utf8')).regles;
const appels = EXP.resume.appels; const brut = (pref, essai) => appels.filter(a => a.role.startsWith(pref) && (essai === undefined || a.nouvelEssai === essai));
const serveur = http.createServer((q, r) => { const f = path.join(DEPOT, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.json') ? 'application/json' : 'text/javascript' }); r.end(d); } }); });
const journal = []; let quotaRelecture = false;
function reponse(corps) {
  const consignes = corps.messages[0].content, contenu = corps.messages[1].content; let texte, role;
  if (/^Tu prépares, en français, le résumé intermédiaire/.test(consignes)) { const n = Number(contenu.match(/Morceau (\d+) sur/)[1]); role = 'tranche ' + n; texte = brut('morceau ' + n)[0].reponseBrute; }
  else if (/^Tu fusionnes/.test(consignes)) { const n = Number(contenu.match(/partie (\d+) sur/)[1]); role = 'regroupement ' + n; texte = brut('regroupement ' + n, true)[0].reponseBrute; }
  else if (/^Tu écris, en français, le résumé final/.test(consignes)) { role = 'synthèse'; texte = brut('synthèse', true)[0].reponseBrute; }
  else if (/^Tu cherches, en français, les oppositions/.test(consignes)) { role = 'désaccords'; texte = JSON.stringify({ desaccords: DES.desaccords }); }
  else if (/^Tu relis/.test(consignes)) {
    role = 'relecture'; if (quotaRelecture) return { statut: 429, role, corps: { error: { message: 'Rate limit reached for model openai/gpt-oss-120b in organization on tokens per day (TPD). Please try again in 3h20m.' } }, entetes: { 'retry-after': '12000' } };
    const verdicts = [...contenu.matchAll(/### (\S+)\nPoint du résumé : ([^\n]*)/g)].map(m => { const r = REL.find(x => new RegExp(x.si, 'i').test(m[2])); return { id: m[1], verdict: r ? r.verdict : 'soutient', raison: r ? r.raison : 'Le passage le dit.' }; });
    texte = JSON.stringify({ verdicts });
  } else { role = 'inconnu'; texte = '{}'; }
  return { statut: 200, role, modele: corps.model, corps: { choices: [{ message: { content: texte }, finish_reason: 'stop' }], usage: { prompt_tokens: 100, completion_tokens: 100, total_tokens: 200 } } };
}
(async () => {
  await new Promise(r => serveur.listen(8765, r));
  const b = await chromium.launch(); const ctxt = await b.newContext({ viewport: { width: 430, height: 1100 }, serviceWorkers: 'block' }); const p = await ctxt.newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreurs.push(m.text()); });
  await p.addInitScript(() => { localStorage.setItem('transcripteur_cle_groq', 'gsk_test'); localStorage.setItem('transcripteur_canevas_choisi', 'debat'); });
  await ctxt.route('https://api.groq.com/**', async route => {
    const corps = JSON.parse(route.request().postData() || '{}'); const x = reponse(corps);
    journal.push({ role: x.role, statut: x.statut, modele: corps.model, effort: corps.reasoning_effort, max: corps.max_completion_tokens });
    await route.fulfill({ status: x.statut, contentType: 'application/json', headers: x.entetes || {}, body: JSON.stringify(x.corps) });
  });
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(800);
  await p.evaluate(async (e) => {
    const base = await new Promise((ok, ko) => { const d = indexedDB.open('transcripteur', 2); d.onupgradeneeded = () => { const b = d.result; b.createObjectStore('transcriptions', { keyPath: 'id', autoIncrement: true }); b.createObjectStore('audios', { keyPath: 'id' }); b.createObjectStore('diagnostics', { keyPath: 'id' }); }; d.onsuccess = () => ok(d.result); d.onerror = () => ko(d.error); });
    await new Promise((ok, ko) => { const t = base.transaction(['transcriptions', 'diagnostics'], 'readwrite');
      t.objectStore('transcriptions').put({ id: 1, date: Date.parse('2026-12-02T06:14:00Z'), source: 'import', nomFichierAudio: 'repliques.mp3', dureeSecondes: 3060, texte: e.texteFinal, statut: 'transcrit', aAudio: false,
        intervenants: e.intervenantsSaisis, associationVoix: e.associationVoix, passagesSignales: [], passagesRecuperes: [] });
      t.objectStore('diagnostics').put({ id: 1, appels: [], minutage: e.minutageWhisper.elements, texteMinute: e.texteFinal, voixGladia: e.voixGladia });
      t.oncomplete = ok; t.onerror = () => ko(t.error); });
  }, EXP);
  await p.reload(); await p.waitForTimeout(800);
  await p.click('nav [data-ecran="historique"]'); await p.waitForTimeout(500);
  await p.click('.carte-historique'); await p.waitForTimeout(1200);
  const zone = '#actions-transcription-historique';
  await p.selectOption(zone + ' [data-choix-canevas]', 'debat');
  const resultats = []; const test = (n, c, i) => { resultats.push(c); console.log((c ? 'OK   ' : 'ÉCHEC') + ' ' + n + (i ? ' — ' + i : '')); };
  const attendre = async (ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const occupe = await p.evaluate(() => { const m = document.getElementById('message-resume-historique'); return /en cours|Résumé :/.test(m.textContent) && !m.classList.contains('erreur'); }); if (!occupe) break; await p.waitForTimeout(300); } };

  // --- Scénario 1 : la relecture tombe sur un quota du jour épuisé
  quotaRelecture = true;
  await p.click(zone + ' [data-action="resumer"]'); await p.waitForTimeout(1500); await attendre(120000);
  const msg1 = await p.textContent('#message-resume-historique');
  console.log('\nMessage après quota :', msg1.trim().slice(0, 420));
  const avant = journal.map(j => j.role).join(', ');
  test('tranches, regroupements, synthèse et désaccords faits avant l\'arrêt', /tranche 6/.test(avant) && /regroupement 2/.test(avant) && /synthèse/.test(avant) && /désaccords/.test(avant), avant);
  test('arrêt clair sur le quota (relecture), sans modèle de secours', /relecture/.test(msg1) && /secours/.test(msg1) && journal.every(j => j.modele === 'openai/gpt-oss-120b' || /tranche/.test(j.role)), '');
  test('aucun appel au modèle de secours pour regroupements, synthèse, désaccords, relecture', journal.filter(j => !/tranche/.test(j.role)).every(j => j.modele === 'openai/gpt-oss-120b'));
  test('bouton « Reprendre le résumé interrompu » visible', await p.evaluate(() => [...document.querySelectorAll('#zone-resume-historique button')].some(b => /Reprendre le résumé interrompu/.test(b.textContent) && !b.hidden)));
  // --- Scénario 2 : reprise, quota revenu
  quotaRelecture = false; const n1 = journal.length;
  await p.evaluate(() => { [...document.querySelectorAll('#zone-resume-historique button')].find(b => /Reprendre le résumé interrompu/.test(b.textContent)).click(); });
  await p.waitForTimeout(1500); await attendre(120000);
  const apres = journal.slice(n1).map(j => j.role);
  console.log('Appels après « Reprendre » :', apres.join(', '));
  test('« Reprendre » ne refait ni tranche, ni regroupement, ni synthèse, ni désaccords', apres.length >= 1 && apres.every(r => r === 'relecture'), apres.join(','));
  const texte = await p.textContent('#texte-resume-historique');
  test('résumé affiché', /Position de chaque intervenant/.test(texte));
  const objectif = [['10 000 morts', /10[\s  ]000 morts civiles/.test(texte)], ['19 députés', /19 députés/.test(texte)], ['20% des citoyens', /20% des citoyens/.test(texte)],
    ['absent : Prazan utilise', !/Prazan[^\n]*utilis/i.test(texte)], ['absent : Askolovitch refuse', !/refuse d.utiliser le mot/i.test(texte) && !/\(refuse\)/.test(texte)],
    ['absent : 20 % à Gaza', !/citoyens palestiniens à Gaza/.test(texte)], ['absent : par les trois', !/trois intervenants/.test(texte)]];
  objectif.forEach(([n, c]) => test('objectif — ' + n, c));
  const titre = await p.textContent('#zone-resume-historique details:has(summary:text-matches("Points non vérifiés"))>summary').catch(() => null);
  test('bloc « Points non vérifiés (n) » présent dans l\'écran Historique', !!titre, titre);
  await p.evaluate(() => { document.querySelectorAll('#zone-resume-historique details').forEach(d => { if (/Points (non vérifiés|retirés)/.test(d.querySelector('summary').textContent)) d.open = true; }); });
  const infos = await p.textContent('#infos-resume-historique'); console.log('Infos :', infos);
  await p.locator('#zone-resume-historique').scrollIntoViewIfNeeded();
  await p.screenshot({ path: process.argv[3] + '/ecran_resume.png', fullPage: false });
  await p.locator('#zone-resume-historique').screenshot({ path: process.argv[3] + '/zone_resume.png' });
  fs.writeFileSync(process.argv[3] + '/journal_appels.json', JSON.stringify(journal, null, 1));
  test('aucune erreur JavaScript', erreurs.length === 0, erreurs.join(' | '));
  console.log('\n' + resultats.filter(Boolean).length + '/' + resultats.length + ' vérifications');
  await b.close(); serveur.close();
})().catch(e => { console.error(e); process.exit(1); });
