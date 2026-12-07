// Test de bout en bout de la 15.6d (Chromium) : tes données (export v26) injectées dans l'historique, fausse API Groq.
// Réponses SIMULÉES : tranches = vraies notes JSON de l'export v26 renvoyées telles quelles ; thèmes du débat =
// outils/simulation_15_6d/themes_simules.json ; relecture = « soutient » partout, sauf « Ma sœur vit en Israël » (deforme).
// Usage : node outils/e2e_15_6d.js export_v26.json dossier_de_sortie
const { chromium } = require('playwright'); const fs = require('fs'); const http = require('http'); const path = require('path');
const DEPOT = path.join(__dirname, '..'), EXP = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const THEMES = JSON.parse(fs.readFileSync(path.join(__dirname, 'simulation_15_6d', 'themes_simules.json'), 'utf8'));
const SUJET = 'Débat sur la signification du 7 octobre 2023, le vocabulaire du génocide et la nature du régime israélien.';
const serveur = http.createServer((q, r) => { const f = path.join(DEPOT, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.json') ? 'application/json' : 'text/javascript' }); r.end(d); } }); });
const journal = []; let quotaRelecture = false;
const ids = (contenu, cherche, prefixe) => cherche.map(x => { const re = new RegExp(x, 'i'); const l = contenu.split('\n').find(l => new RegExp('^' + prefixe + '\\d+ · ').test(l) && re.test(l)); return l ? l.split(' · ')[0] : null; }).filter(Boolean);
function reponse(corps) {
  const consignes = corps.messages[0].content, contenu = corps.messages[1].content; let texte, role;
  if (/^Tu prends, en français, les notes vérifiables/.test(consignes)) {
    const n = Number(contenu.match(/Morceau (\d+) sur/)[1]); role = 'tranche ' + n;
    texte = EXP.resume.tranches[n - 1].texte;
  } else if (/^Tu prépares, en français, le résumé intermédiaire/.test(consignes)) { role = 'tranche (ancienne chaîne)'; texte = 'Sujets abordés :\n- [~min 1] Notes de test.'; }
  else if (/^Tu fusionnes/.test(consignes)) { role = 'regroupement'; texte = 'Sujets abordés :\n- [~min 1] Notes fusionnées.'; }
  else if (/^Tu écris, en français, le résumé final/.test(consignes)) { role = 'synthèse'; texte = 'Résumé de réunion (test).'; }
  else if (/^Tu organises/.test(consignes)) {
    role = 'thèmes du débat';
    texte = JSON.stringify({ sujet: SUJET, themes: THEMES.themes.map(t => ({ titre: t.titre, ids: ids(contenu, t.cherche.map(c => c.replace(/^P\\d\+ \.\*/, '')), 'P') })),
      essentielles: [], faits: [] });
  } else if (/^Tu relis/.test(consignes)) {
    role = 'relecture'; if (quotaRelecture) return { statut: 429, role, corps: { error: { message: 'Rate limit reached for model openai/gpt-oss-120b in organization on tokens per day (TPD). Please try again in 3h20m.' } }, entetes: { 'retry-after': '12000' } };
    const verdicts = [...contenu.matchAll(/### (\S+)\nPoint du résumé : ([^\n]*)/g)].map(m => /Ma sœur vit en Israël/.test(m[2]) && /porte sur la question/.test(m[2])
      ? { id: m[1], verdict: 'deforme', raison: '(simulé) le propos ne porte pas sur cette question.' }
      : { id: m[1], verdict: 'soutient', raison: 'Le passage le dit.' });
    texte = JSON.stringify({ verdicts });
  } else if (/^Tu écris, en français, le sujet/.test(consignes)) { role = 'sujet et À retenir'; texte = '{}';
  } else { role = 'inconnu'; texte = '{}'; }
  return { statut: 200, role, modele: corps.model, corps: { choices: [{ message: { content: texte }, finish_reason: 'stop' }], usage: { prompt_tokens: 100, completion_tokens: 100, total_tokens: 200 } } };
}
(async () => {
  await new Promise(r => serveur.listen(8766, r));
  const b = await chromium.launch(); const ctxt = await b.newContext({ viewport: { width: 430, height: 1100 }, serviceWorkers: 'block' }); const p = await ctxt.newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreurs.push(m.text()); });
  await p.addInitScript(() => { localStorage.setItem('transcripteur_cle_groq', 'gsk_test'); localStorage.setItem('transcripteur_canevas_choisi', 'debat'); });
  await ctxt.route('https://api.groq.com/**', async route => {
    const corps = JSON.parse(route.request().postData() || '{}'); const x = reponse(corps);
    journal.push({ role: x.role, statut: x.statut, modele: corps.model, effort: corps.reasoning_effort, max: corps.max_completion_tokens });
    await route.fulfill({ status: x.statut, contentType: 'application/json', headers: x.entetes || {}, body: JSON.stringify(x.corps) });
  });
  await p.goto('http://localhost:8766/'); await p.waitForTimeout(800);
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

  // --- Scénario 1 : débat avec voix, la relecture tombe sur un quota du jour épuisé
  quotaRelecture = true;
  await p.click(zone + ' [data-action="resumer"]'); await p.waitForTimeout(1500); await attendre(120000);
  const msg1 = await p.textContent('#message-resume-historique');
  console.log('\nMessage après quota :', msg1.trim().slice(0, 300));
  const avant = journal.map(j => j.role);
  test('6 tranches en réflexion basse, puis thèmes du débat, avant l\'arrêt', avant.filter(r => /^tranche \d/.test(r)).length === 6 && avant.includes('thèmes du débat') &&
    journal.filter(j => /^tranche \d/.test(j.role) && j.statut === 200).every(j => j.effort === 'low'), journal.filter(j => /^tranche \d/.test(j.role)).map(j => j.effort).join(','));
  test('ni regroupement, ni synthèse, ni appel « sujet » pour le débat', !avant.some(r => /regroupement|synthèse|sujet/.test(r)));
  test('arrêt clair sur le quota (relecture), sans modèle de secours', /relecture/.test(msg1) && /secours/.test(msg1) && journal.filter(j => !/tranche/.test(j.role)).every(j => j.modele === 'openai/gpt-oss-120b'));
  test('onglet Résumé ouvert tout seul au démarrage du résumé (étape 122)', await p.evaluate(() => document.querySelector('#zone-resume-historique').closest('.zone-transcription').classList.contains('onglet-resume')));
  test('bouton « Reprendre le résumé interrompu » visible', await p.evaluate(() => [...document.querySelectorAll('#zone-resume-historique button')].some(b => /Reprendre le résumé interrompu/.test(b.textContent) && !b.hidden)));
  // --- Scénario 2 : reprise, quota revenu
  quotaRelecture = false; const n1 = journal.length;
  await p.evaluate(() => { [...document.querySelectorAll('#zone-resume-historique button')].find(b => /Reprendre le résumé interrompu/.test(b.textContent)).click(); });
  await p.waitForTimeout(1500); await attendre(120000);
  const apres = journal.slice(n1).map(j => j.role);
  console.log('Appels après « Reprendre » :', apres.join(', '));
  test('« Reprendre » ne refait ni les tranches ni les thèmes : relecture seulement', apres.length >= 1 && apres.every(r => r === 'relecture'), apres.join(','));
  const texte = await p.textContent('#texte-resume-historique');
  fs.writeFileSync(path.join(process.argv[3], 'resume.txt'), texte);
  test('résumé affiché, rubriques dans l\'ordre', /Sujet :[\s\S]*Positions croisées par thème :[\s\S]*Autres positions de chaque intervenant :[\s\S]*Faits et chiffres cités :[\s\S]*Thèmes du débat :/.test(texte));
  test('aucun « À retenir »', !/À retenir/.test(texte));
  const fascisme = (texte.split('- Israël devient-il fasciste ?\n')[1] || '').split(/\n- \S/)[0];
  test('thème fascisme : Askolovitch, Prazan et Finkielkraut', ['Askolovitch', 'Prazan', 'Finkielkraut'].every(n => new RegExp('  - [^\n]*' + n + ' :').test(fascisme)));
  test('« Ma sœur vit en Israël » écarté du thème par la relecture (simulée)', !/Ma sœur vit en Israël/.test(fascisme));
  test('« rien ne dédouane » absent du résumé', !/d[ée]douane/i.test(texte));
  test('passage complet rétabli (P40, 34:24) : « … c\'est la manière dont le gouvernement israélien a fait cette guerre … »', /c'est la manière dont le gouvernement israélien a fait cette guerre[^\n]*\(passage complet rétabli/.test(texte));
  const blocs = await p.evaluate(() => [...document.querySelectorAll('#zone-resume-historique details')].filter(d => !d.hidden).map(d => d.querySelector('summary').textContent));
  console.log('Blocs repliés :', blocs.join(' | '));
  test('blocs repliés : non vérifiés et autres points vérifiés', blocs.some(x => /Points non vérifiés \(\d+\)/.test(x)) && blocs.some(x => /Autres points vérifiés \(\d+\)/.test(x)));
  await p.evaluate(() => { document.querySelectorAll('#zone-resume-historique details').forEach(d => { if (/Points (non vérifiés|retirés)|Autres points/.test(d.querySelector('summary').textContent)) d.open = true; }); });
  const nonVerifies = await p.evaluate(() => [...document.querySelectorAll('#zone-resume-historique details')].find(d => /Points non vérifiés/.test(d.querySelector('summary').textContent)).textContent);
  test('descriptions écartées comptées, pas listées dans « Points non vérifiés »', !/description écartée|dédouane/.test(nonVerifies) && /\d+ descriptions du modèle écartées/.test(texte));
  test('thème « Y a-t-il des innocents à Gaza ? » affiché avec la seule position de Prazan (43:01)', /- Y a-t-il des innocents à Gaza \?\n  - Michaël Prazan :\n    - [^\n]*est un innocent[^\n]*\(43:01\)/.test(texte));
  const infos = await p.textContent('#infos-resume-historique'); console.log('Infos :', infos);
  await p.locator('#zone-resume-historique').scrollIntoViewIfNeeded();
  await p.locator('#zone-resume-historique').screenshot({ path: path.join(process.argv[3], 'zone_resume.png') });
  // --- Scénario 3 : canevas Réunion sur la même transcription : chaîne d'avant (tranches, synthèse), réflexion inchangée.
  const n2 = journal.length;
  // Étape 122 : le choix du canevas et « Résumer » sont dans l'onglet Transcription.
  await p.click('#zone-resume-historique >> xpath=ancestor::div[contains(@class,"zone-transcription")] >> .onglets [data-onglet="transcription"]');
  await p.selectOption(zone + ' [data-choix-canevas]', 'reunion');
  await p.click(zone + ' [data-action="resumer"]'); await p.waitForTimeout(1500); await attendre(120000);
  const reunion = journal.slice(n2).map(j => j.role);
  console.log('Appels du canevas Réunion :', reunion.join(', '));
  test('Réunion : chaîne inchangée (tranches de l\'ancienne forme, puis synthèse ; aucun appel de la 15.6d)',
    reunion.filter(r => r === 'tranche (ancienne chaîne)').length >= 2 && reunion[reunion.length - 1] === 'synthèse' &&
    !reunion.some(r => /thème|relecture|sujet|^tranche \d/.test(r)));
  fs.writeFileSync(path.join(process.argv[3], 'journal_appels.json'), JSON.stringify(journal, null, 1));
  test('aucune erreur JavaScript', erreurs.length === 0, erreurs.join(' | '));
  console.log('\n' + resultats.filter(Boolean).length + '/' + resultats.length + ' vérifications');
  await b.close(); serveur.close();
})().catch(e => { console.error(e); process.exit(1); });
