// Rejeu de la 15.6d sur l'export de diagnostic v26, sans réseau.
// Réel : notes des tranches (resume.tranches), vérifiées et assemblées par le code de index.html ; verdicts de relecture
// de la v26 pour les points relus à l'identique ; sujet de la v26.
// Simulé (signalé) : la réponse de l'appel « thèmes du débat » au format 15.6d (scénario B) et tout verdict de
// relecture qui n'existait pas dans la v26 (lien position–thème, points nouveaux).
// Scénario A : la vraie réponse « thèmes » de la v26 (format camps), lue par le nouveau code.
// Usage : node outils/rejeu_15_6d.js index.html ancien_index.html export_v26.json
// (ancien_index.html = index.html de la v26, pour retrouver les identifiants des verdicts réels.)
const fs = require('fs'), vm = require('vm'), path = require('path');
const chargerAppli = require('./charger_appli.js');
const [, , fichierNouveau, fichierAncien, fichierExport] = process.argv;
const E = JSON.parse(fs.readFileSync(fichierExport, 'utf8'));
const SIM = JSON.parse(fs.readFileSync(path.join(__dirname, 'simulation_15_6d', 'themes_simules.json'), 'utf8'));
const preparer = (f) => {
  const ctx = chargerAppli(f);
  ctx.EXP = E;
  vm.runInContext(`var D = { fiche: EXP.voixGladia, minutage: EXP.minutageWhisper.elements, association: EXP.associationVoix };
    var C = contexteVerification(EXP.texteFinal, D, textesParVoix(EXP.texteFinal, D), lireListeIntervenants(EXP.intervenantsSaisis));
    var TRANCHES = EXP.resume.tranches;`, ctx);
  return ctx;
};
const nouveau = preparer(fichierNouveau), ancien = preparer(fichierAncien);
const vNouveau = vm.runInContext('verifierNotesTranches(TRANCHES, C)', nouveau);
const vAncien = vm.runInContext('verifierNotesTranches(TRANCHES, C)', ancien);
const cle = (p) => p.sorte + '|' + p.tranche + '|' + p.nom + '|' + p.citationNotes;
const versNouveau = {}, versAncien = {};
const tousNouveaux = vNouveau.positions.concat(vNouveau.faits);
vAncien.positions.concat(vAncien.faits).forEach((p) => {
  const q = tousNouveaux.find((x) => cle(x) === cle(p));
  if (q) { versNouveau[p.id] = q.id; versAncien[q.id] = p; }
});
const parId = {};
tousNouveaux.forEach((p) => { parId[p.id] = p; });
const appelReel = (role) => E.resume.appels.filter((a) => a.role.startsWith(role) && a.reponseBrute).map((a) => a.reponseBrute)[0];
const themesV26 = JSON.parse(appelReel('désaccords par thème'));
const sujetV26 = JSON.parse(appelReel('sujet')).sujet;
const relectureV26 = E.resume.verification.relecture;
const remap = (ids) => (ids || []).map((id) => versNouveau[id]).filter(Boolean);

const assembler = (reponses) => { nouveau.REP = reponses; return vm.runInContext('assemblerDebat(C, TRANCHES, REP)', nouveau); };
const contenu = assembler({}).contenuThemes;
const lignes = contenu.split('\n').filter((l) => /^[PF]\d+ · /.test(l));
const chercher = (motifs) => motifs.map((m) => {
  const l = lignes.find((x) => new RegExp(m, 'i').test(x));
  if (!l) console.log('  (simulation : rien ne correspond à « ' + m + ' »)');
  return l ? l.split(' · ')[0] : null;
}).filter(Boolean);

const scenarios = {
  A: { nom: 'A — vraie réponse « thèmes » de la v26 (format camps), sujet v26', themes: JSON.stringify({
    sujet: sujetV26,
    desaccords: themesV26.desaccords.map((d) => ({ theme: d.theme, camps: d.camps.map((c) => ({ position: c.position, ids: remap(c.ids) })) })),
    essentielles: remap(themesV26.essentielles), faits: remap(themesV26.faits) }) },
  B: { nom: 'B — réponse « thèmes » SIMULÉE au format 15.6d (titres en question), essentielles, faits et sujet de la v26', themes: JSON.stringify({
    sujet: sujetV26,
    themes: SIM.themes.map((t) => ({ titre: t.titre, ids: chercher(t.cherche) })),
    essentielles: remap(themesV26.essentielles), faits: remap(themesV26.faits) }) }
};

// Verdict d'un élément à relire : réel si la v26 a relu le même point (même identifiant d'origine, même énoncé de
// position) ; le lien au thème n'a jamais été relu : simulé « soutient », sauf la règle écrite ci-dessous.
const REGLES_SIMULEES = [
  { si: /Ma sœur vit en Israël/, theme: /pogrome/i, verdict: 'deforme', raison: '(simulé) le propos ne porte pas sur la qualification du 7 octobre' }
];
const relire = (items) => {
  const relecture = {}, compte = { reel: 0, simule: 0, lienSimule: 0 };
  items.forEach((it) => {
    const m = /^(T\d+)\.(.+)$/.exec(it.id);
    const idPoint = m ? m[2] : it.id;
    const origine = versAncien[idPoint];
    const reel = origine && relectureV26[origine.id];
    const regle = m && REGLES_SIMULEES.find((r) => r.si.test(it.enonce) && r.theme.test(it.enonce.split('porte sur la question')[1] || ''));
    if (regle) { relecture[it.id] = { verdict: regle.verdict, raison: regle.raison }; compte.simule++; return; }
    if (reel) {
      relecture[it.id] = { verdict: reel.verdict, raison: reel.raison + (m ? ' (verdict réel de la v26 sur la position ; lien au thème simulé : soutient)' : '') };
      compte.reel++; if (m) compte.lienSimule++;
      return;
    }
    relecture[it.id] = { verdict: 'soutient', raison: '(simulé)' }; compte.simule++;
  });
  return { relecture, compte };
};

const CAR = vm.runInContext('typeof CARACTERES_PAR_JETON === "number" ? CARACTERES_PAR_JETON : 3.5', nouveau);
const jetons = (t) => Math.ceil(t.length / CAR);
const resultats = {};
Object.keys(scenarios).forEach((k) => {
  const s = scenarios[k];
  const avant = assembler({ themes: s.themes });
  const { relecture, compte } = relire(avant.aRelire);
  const fin = assembler({ themes: s.themes, relecture });
  // Lots de relecture, comme relirePoints.
  const ENTREE = vm.runInContext('typeof ENTREE_MAX_RELECTURE === "number" ? ENTREE_MAX_RELECTURE : 3600', nouveau);
  let lots = 0, taille = 0, entreeRelecture = 0;
  avant.aRelire.forEach((it) => {
    const t = Math.ceil((it.enonce.length + it.passage.length + 40) / CAR);
    if (lots === 0 || taille + t > ENTREE) { lots++; taille = 0; }
    taille += t; entreeRelecture += t;
  });
  entreeRelecture += lots * jetons(vm.runInContext('CONSIGNES_RELECTURE', nouveau));
  resultats[k] = { s, fin, compte, aRelire: avant.aRelire.length, lots, entreeRelecture };
});

const v = (k) => resultats[k].fin.verification;
const afficher = process.argv.includes('--resume');
Object.keys(resultats).forEach((k) => {
  const r = resultats[k];
  console.log('\n==================== Scénario ' + r.s.nom + ' ====================\n');
  if (afficher) {
    console.log(r.fin.texte);
    console.log('\n--- Points non vérifiés (' + v(k).nonVerifies.length + ') : rubriques ---');
    const parRaison = {};
    v(k).nonVerifies.forEach((x) => { const c = x.raison.split(/[:(]/)[0].trim(); parRaison[c] = (parRaison[c] || 0) + 1; });
    console.log(parRaison);
    v(k).nonVerifies.filter((x) => !/^description écartée/.test(x.raison)).forEach((x) => console.log('- [' + x.rubrique + '] ' + x.texte.slice(0, 160) + '\n    → ' + x.raison.slice(0, 240)));
    console.log('\n--- Autres points vérifiés repliés : ' + v(k).autresPositions.length + ' ---');
  }
  console.log('Thèmes affichés :');
  v(k).themes.forEach((t) => console.log('  ' + t.id + ' ' + t.titre + ' : ' + t.ids.length + ' positions (' + t.ajoutesParLeCode.length + ' ajoutées par l\'appli, mots « ' + t.motsComplement.join(', ') + ' »)'));
  console.log('Relecture : ' + r.aRelire + ' éléments en ' + r.lots + ' appel(s) ; verdicts réels v26 : ' + r.compte.reel + ' (dont lien au thème simulé : ' + r.compte.lienSimule + ') ; SIMULÉS : ' + r.compte.simule);
});

// Contrôles demandés (sur le texte affiché du résumé ; les blocs repliés ne comptent pas).
const sections = (t) => {
  const s = {};
  t.split(/\n\n(?=[A-ZÀ-Ý][^\n]*:\n)/).forEach((b) => { s[b.split(':')[0].trim()] = b; });
  return s;
};
const themesDuTexte = (t) => (sections(t)['Positions croisées par thème'] || '').split(/\n(?=- )/).slice(1).map((b) => {
  const noms = []; b.split('\n').forEach((l) => { const m = /^  - ([^:]+) :$/.exec(l); if (m) noms.push(m[1]); });
  return { titre: b.split('\n')[0].slice(2), noms, texte: b };
});
const lignesParPersonne = (t) => {
  const par = {}; let courant = '';
  t.split('\n').forEach((l) => {
    const m = /^ {0,2}- ([A-ZÉ][^:]+) :$/.exec(l);
    if (m) courant = m[1]; else if (/^ {2,4}- /.test(l) && courant) (par[courant] = par[courant] || []).push(l.trim());
  });
  return par;
};
nouveau.KISH = 'Notamment celui de Kishinev en 1903 qui a bouleversé toute l\'Europe';
const kishinev = vm.runInContext('verifierCitation(C, "Alain Finkielkraut", KISH, "code")', nouveau);
const test = (nom, cond, info) => { console.log((cond ? 'OK   ' : 'ÉCHEC') + ' ' + nom + (info ? '\n        ' + info : '')); return cond; };
Object.keys(resultats).forEach((k) => {
  const t = resultats[k].fin.texte, vv = v(k);
  const resume = t.split('\nVérification par tranche')[0];
  const th = themesDuTexte(t);
  const fascisme = th.find((x) => /fascis/i.test(x.titre));
  const par = lignesParPersonne(resume);
  const lignesInnocent = resume.split('\n').filter((l) => /est un innocent/.test(l));
  const pointInnocent = tousNouveaux.find((p) => /est un innocent/.test(p.citation));
  const lignes19 = resume.split('\n').filter((l) => /19 députés/.test(l));
  console.log('\n=== Contrôles — scénario ' + k + ' ===');
  const r = [
    test('1. thème « fascisme » avec Askolovitch, Prazan et Finkielkraut', !!fascisme && ['Askolovitch', 'Prazan', 'Finkielkraut'].every((n) => fascisme.noms.some((x) => x.includes(n))),
      fascisme ? fascisme.titre + ' : ' + fascisme.noms.join(', ') : 'aucun thème « fascisme » affiché'),
    test('2. aucun « À retenir » écrit par le modèle', !/À retenir/.test(t)),
    test('3. « rien ne dédouane Israël » absent du résumé', !/d[ée]douane/i.test(resume),
      vv.nonVerifies.some((x) => /d[ée]douane/i.test(x.texte)) ? 'présent seulement dans « Points non vérifiés » (description écartée)' : ''),
    test('4. (15.6c) Askolovitch a au moins 2 positions affichées', (par['Claude Askolovitch'] || []).length >= 2, (par['Claude Askolovitch'] || []).length + ' lignes'),
    test('5. (15.6c) « innocent » : s\'il est affiché, attribué à Prazan (43:0x), réattribution signalée si la note disait autre chose',
      lignesInnocent.every((l) => /43:0\d/.test(l)) && (!pointInnocent || pointInnocent.nom === 'Michaël Prazan') &&
      (!pointInnocent || !pointInnocent.reattribue || lignesInnocent.every((l) => /attribué à Michaël Prazan d'après la voix/.test(l))) &&
      !(par['Claude Askolovitch'] || []).some((l) => /est un innocent/.test(l)),
      'point vérifié : ' + (pointInnocent ? pointInnocent.nom + (pointInnocent.reattribue ? ' (note : ' + pointInnocent.reattribue + ')' : ' (note déjà juste)') : 'aucun')),
    test('6. (15.6c) Kishinev : pas une question, rien de retiré pour « question »',
      kishinev.estQuestion === false && !vv.retires.some((x) => /Kishinev/i.test(x.texte) && /question/.test(x.raison)) && !/Question —[^\n]*Kishinev/.test(t)),
    test('7. (15.6c) « 19 députés » : Finkielkraut, jamais « Michael »', lignes19.every((l) => !/Michael|Michaël|Prazan/.test(l)) &&
      tousNouveaux.filter((p) => /19 députés/.test(p.citation)).every((p) => p.nom === 'Alain Finkielkraut'), lignes19.join(' | ') || '(non affiché dans le résumé)'),
    test('8. (15.6c) Mossoul sans l\'étiquette « idée citée pour la discuter »', !t.split('\n').some((l) => /Mossoul/.test(l) && /Idée citée pour la discuter/.test(l)))
  ];
  console.log('Mesure (non exigée) : « innocent » affiché dans le résumé : ' + (lignesInnocent.length ? 'OUI — ' + lignesInnocent.join(' | ') : 'NON'));
  console.log('Mesure : positions ajoutées par l\'appli via « israel » : ' + vv.themes.reduce((n, x) => n + (x.motsComplement.includes('israel') ? x.ajoutesParLeCode.length : 0), 0));
  console.log(r.every(Boolean) ? 'OBJECTIF ATTEINT (scénario ' + k + ')' : 'OBJECTIF NON ATTEINT (scénario ' + k + ' : ' + r.filter((x) => !x).length + ' contrôle(s) en échec)');
});

// Taille des appels qui suivent les tranches.
const entreeThemes = jetons(vm.runInContext('consignesThemes(C.intervenants)', nouveau) + contenu);
console.log('\n=== Taille (jetons estimés, ' + CAR + ' caractères par jeton) ===');
console.log('Appel « thèmes du débat » : entrée ' + entreeThemes);
Object.keys(resultats).forEach((k) => console.log('Relecture, scénario ' + k + ' : ' + resultats[k].aRelire + ' éléments, ' + resultats[k].lots + ' appel(s), entrée ' + resultats[k].entreeRelecture));
const prisV26 = (role) => E.resume.appels.filter((a) => a.role.startsWith(role) && a.usage).reduce((s, a) => s + a.usage.total_tokens, 0);
console.log('Réel v26 : thèmes ' + prisV26('désaccords') + ', relecture ' + prisV26('relecture') + ', sujet ' + prisV26('sujet') + ' (jetons totaux, appels réussis et coupés)');
if (process.env.SORTIE) fs.writeFileSync(process.env.SORTIE, Object.keys(resultats).map((k) => '##### Scénario ' + resultats[k].s.nom + '\n\n' + resultats[k].fin.texte).join('\n\n'));
