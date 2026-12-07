// Test de bout en bout de la 15.6c (Chromium) : tes données (export) injectées dans l'historique, fausse API Groq.
// Réponses SIMULÉES : tranches 1, 2, 4, 5, 6 = vraies notes de l'export (texte libre, v25) ; tranche 3 = notes JSON écrites
// à la main ; désaccords par thème, relecture et sujet = simulations de outils/simulation_15_6c/.
// Usage : node outils/e2e_15_6c.js export.json dossier_de_sortie
const { chromium } = require('playwright'); const fs = require('fs'); const http = require('http'); const path = require('path');
const DEPOT = path.join(__dirname, '..'), EXP = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), SIM = path.join(__dirname, 'simulation_15_6c');
const lire = (f) => JSON.parse(fs.readFileSync(path.join(SIM, f), 'utf8'));
const THEMES = lire('themes_simules.json'), SUJET = lire('sujet_simule.json'), TRANCHE3 = lire('tranche3_json_simulee.json');
const serveur = http.createServer((q, r) => { const f = path.join(DEPOT, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.json') ? 'application/json' : 'text/javascript' }); r.end(d); } }); });
const journal = []; let quotaRelecture = false;
const ids = (contenu, cherche, prefixe) => cherche.map(x => { const re = new RegExp(x, 'i'); const l = contenu.split('\n').find(l => new RegExp('^' + prefixe + '\\d+ · ').test(l) && re.test(l)); return l ? l.split(' · ')[0] : null; }).filter(Boolean);
function reponse(corps) {
  const consignes = corps.messages[0].content, contenu = corps.messages[1].content; let texte, role;
  if (/^Tu prends, en français, les notes vérifiables/.test(consignes)) {
    const n = Number(contenu.match(/Morceau (\d+) sur/)[1]); role = 'tranche ' + n;
    texte = n === 3 ? JSON.stringify(TRANCHE3) : EXP.resume.tranches[n - 1].texte;
  } else if (/^Tu prépares, en français, le résumé intermédiaire/.test(consignes)) { role = 'tranche (ancienne chaîne)'; texte = 'Sujets abordés :\n- [~min 1] Notes de test.'; }
  else if (/^Tu fusionnes/.test(consignes)) { role = 'regroupement'; texte = 'Sujets abordés :\n- [~min 1] Notes fusionnées.'; }
  else if (/^Tu écris, en français, le résumé final/.test(consignes)) { role = 'synthèse'; texte = 'Résumé de réunion (test).'; }
  else if (/^Tu regroupes/.test(consignes)) {
    role = 'désaccords par thème';
    texte = JSON.stringify({ desaccords: THEMES.desaccords.map(d => ({ theme: d.theme, principal: d.principal, camps: d.camps.map(c => ({ position: c.position, ids: ids(contenu, c.cherche, '[PF]') })) })),
      accords: THEMES.accords.map(a => ({ theme: a.theme, ids: ids(contenu, a.cherche, '[PF]') })), essentielles: ids(contenu, THEMES.essentielles, 'P'), faits: ids(contenu, THEMES.faits, 'F') });
  } else if (/^Tu relis/.test(consignes)) {
    role = 'relecture'; if (quotaRelecture) return { statut: 429, role, corps: { error: { message: 'Rate limit reached for model openai/gpt-oss-120b in organization on tokens per day (TPD). Please try again in 3h20m.' } }, entetes: { 'retry-after': '12000' } };
    const verdicts = [...contenu.matchAll(/### (\S+)\nPoint du résumé : ([^\n]*)/g)].map(m => /vitrifié Mossoul/.test(m[2])
      ? { id: m[1], verdict: 'deforme', raison: 'Prazan rapporte une phrase prononcée en France, pas un fait qu\'il établit.' }
      : { id: m[1], verdict: 'soutient', raison: 'Le passage le dit.' });
    texte = JSON.stringify({ verdicts });
  } else if (/^Tu écris, en français, le sujet/.test(consignes)) {
    role = 'sujet et À retenir';
    texte = JSON.stringify({ sujet: SUJET.sujet, a_retenir: SUJET.a_retenir.map(x => ({ texte: x.texte, appuis: x.cherche.map(c => { const l = contenu.split('\n').find(l => new RegExp(c, 'i').test(l)); return l ? l.split(' · ')[0] : 'X'; }) })) });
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
  test('6 tranches puis désaccords par thème, avant l\'arrêt', avant.filter(r => /^tranche \d/.test(r)).length === 6 && avant.includes('désaccords par thème'), avant.join(', '));
  test('ni regroupement ni synthèse pour le débat', !avant.some(r => /regroupement|synthèse/.test(r)));
  test('arrêt clair sur le quota (relecture), sans modèle de secours', /relecture/.test(msg1) && /secours/.test(msg1) && journal.filter(j => !/tranche/.test(j.role)).every(j => j.modele === 'openai/gpt-oss-120b'));
  test('bouton « Reprendre le résumé interrompu » visible', await p.evaluate(() => [...document.querySelectorAll('#zone-resume-historique button')].some(b => /Reprendre le résumé interrompu/.test(b.textContent) && !b.hidden)));
  // --- Scénario 2 : reprise, quota revenu
  quotaRelecture = false; const n1 = journal.length;
  await p.evaluate(() => { [...document.querySelectorAll('#zone-resume-historique button')].find(b => /Reprendre le résumé interrompu/.test(b.textContent)).click(); });
  await p.waitForTimeout(1500); await attendre(120000);
  const apres = journal.slice(n1).map(j => j.role);
  console.log('Appels après « Reprendre » :', apres.join(', '));
  test('« Reprendre » ne refait ni les tranches ni les thèmes : relecture puis sujet seulement', apres.length >= 2 && apres.every(r => r === 'relecture' || r === 'sujet et À retenir') && apres[apres.length - 1] === 'sujet et À retenir', apres.join(','));
  const texte = await p.textContent('#texte-resume-historique');
  test('résumé affiché, rubriques dans l\'ordre', /Sujet :[\s\S]*Position de chaque intervenant :[\s\S]*Points de désaccord :[\s\S]*Faits et chiffres cités :[\s\S]*À retenir :/.test(texte));
  const askolo = (texte.split('- Claude Askolovitch :\n')[1] || '').split('\n- ')[0];
  test('Askolovitch : au moins 2 positions, dont « pré-fasciste »', (askolo.match(/\n  - /g) || []).length + 1 >= 2 && /pré.fasciste/.test(askolo));
  test('tranche 3 en JSON lue : « fascisme … excessif » (Prazan, 23:34) dans le désaccord fascisme, camp opposé à Askolovitch',
    /fasciste \?[^\n]*:\n  - Claude Askolovitch[^\n]*\n  - [^\n]*Michaël Prazan[^\n]*fascisme me semble/.test(texte) || /fasciste \?[^\n]*:\n  - [^\n]*Prazan[^\n]*fascisme me semble[^\n]*\n  - Claude Askolovitch/.test(texte));
  test('réattribution signalée (« toute personne … innocent » → Prazan)', /commis un crime est un innocent » \(43:0\d\) \(attribué à Michaël Prazan d'après la voix/.test(texte));
  test('« 19 députés » dans À retenir avec Finkielkraut ; le point « Michael rappelle… » absent', /19 députés[^\n]*\(Alain Finkielkraut, 43:5\d\)/.test(texte) && !/Michael rappelle/.test(texte));
  test('relecture : « Nous avons vitrifié Mossoul » écarté du résumé', !/vitrifié Mossoul/.test(texte));
  const blocs = await p.evaluate(() => [...document.querySelectorAll('#zone-resume-historique details')].filter(d => !d.hidden).map(d => d.querySelector('summary').textContent));
  console.log('Blocs repliés :', blocs.join(' | '));
  test('blocs repliés : retirés ou non vérifiés, et autres points vérifiés', blocs.some(x => /Points non vérifiés \(\d+\)/.test(x)) && blocs.some(x => /Autres points vérifiés \(\d+\)/.test(x)));
  await p.evaluate(() => { document.querySelectorAll('#zone-resume-historique details').forEach(d => { if (/Points (non vérifiés|retirés)|Autres points/.test(d.querySelector('summary').textContent)) d.open = true; }); });
  const nonVerifies = await p.evaluate(() => [...document.querySelectorAll('#zone-resume-historique details')].find(d => /Points non vérifiés/.test(d.querySelector('summary').textContent)).textContent);
  test('« Points non vérifiés » : Mossoul (relecture) et « Michael rappelle » (nom dans À retenir) avec leur raison', /vitrifié Mossoul[\s\S]*relecture du sens/.test(nonVerifies) && /Michael rappelle[\s\S]*nomme une personne/.test(nonVerifies));
  const infos = await p.textContent('#infos-resume-historique'); console.log('Infos :', infos);
  test('infos : réattributions comptées', /réattribuées d'après la voix/.test(infos));
  const tranchesLisibles = await p.evaluate(() => { const d = [...document.querySelectorAll('#zone-resume-historique details')].find(x => /tranche/i.test(x.querySelector('summary').textContent)); return d ? d.textContent : ''; });
  test('notes JSON de la tranche 3 affichées lisiblement (pas de JSON brut)', /Positions :\n- Claude Askolovitch : le Hamas est une abomination/.test(tranchesLisibles) && !/"positions"/.test(tranchesLisibles));
  await p.locator('#zone-resume-historique').scrollIntoViewIfNeeded();
  await p.locator('#zone-resume-historique').screenshot({ path: path.join(process.argv[3], 'zone_resume.png') });
  // --- Scénario 3 : canevas Réunion sur la même transcription : chaîne d'avant (tranches, regroupements, synthèse).
  const n2 = journal.length;
  // Étape 122 : le choix du canevas et « Résumer » sont dans l'onglet Transcription.
  await p.click('#zone-resume-historique >> xpath=ancestor::div[contains(@class,"zone-transcription")] >> .onglets [data-onglet="transcription"]');
  await p.selectOption(zone + ' [data-choix-canevas]', 'reunion');
  await p.click(zone + ' [data-action="resumer"]'); await p.waitForTimeout(1500); await attendre(120000);
  const reunion = journal.slice(n2).map(j => j.role);
  console.log('Appels du canevas Réunion :', reunion.join(', '));
  // (fausses notes très courtes : la synthèse se fait sans regroupement, comme avant la 15.6c)
  test('Réunion : chaîne inchangée (tranches de l\'ancienne forme, puis synthèse ; aucun appel de la 15.6c)',
    reunion.filter(r => r === 'tranche (ancienne chaîne)').length >= 2 && reunion[reunion.length - 1] === 'synthèse' &&
    !reunion.some(r => /thème|relecture|sujet|^tranche \d/.test(r)));
  fs.writeFileSync(path.join(process.argv[3], 'journal_appels.json'), JSON.stringify(journal, null, 1));
  test('aucune erreur JavaScript', erreurs.length === 0, erreurs.join(' | '));
  console.log('\n' + resultats.filter(Boolean).length + '/' + resultats.length + ' vérifications');
  await b.close(); serveur.close();
})().catch(e => { console.error(e); process.exit(1); });
