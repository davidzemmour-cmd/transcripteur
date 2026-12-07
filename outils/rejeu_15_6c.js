// Rejeu de la 15.6c sur un export de diagnostic, sans réseau : notes RÉELLES des tranches (resume.tranches de l'export),
// vérifiées et assemblées par le code de index.html ; les trois appels qui suivent (désaccords par thème, relecture du sens,
// sujet et « À retenir ») sont SIMULÉS par les fichiers de outils/simulation_15_6c/.
// Usage : node outils/rejeu_15_6c.js index.html export.json
// Affiche le résumé, les blocs repliés, la taille des appels (pour l'estimation du coût) et les contrôles de l'objectif.
const fs = require('fs'), vm = require('vm'), path = require('path');
const chargerAppli = require('./charger_appli.js');
const SIM = path.join(__dirname, 'simulation_15_6c');
const lire = (f) => JSON.parse(fs.readFileSync(path.join(SIM, f), 'utf8'));
const ctx = chargerAppli(process.argv[2]);
ctx.EXP = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
vm.runInContext(`var D = { fiche: EXP.voixGladia, minutage: EXP.minutageWhisper.elements, association: EXP.associationVoix };
  var VR = textesParVoix(EXP.texteFinal, D);
  var C = contexteVerification(EXP.texteFinal, D, VR, lireListeIntervenants(EXP.intervenantsSaisis));
  var TRANCHES = EXP.resume.tranches;`, ctx);
const assembler = (reponses) => { ctx.REP = reponses; return vm.runInContext('assemblerDebat(C, TRANCHES, REP)', ctx); };

// Expressions de la simulation → identifiants, cherchés dans les lignes réellement envoyées au modèle.
const ids = (lignes, cherche) => {
  const trouves = [];
  cherche.forEach(x => {
    const re = new RegExp(x, 'i');
    const l = lignes.find(l => re.test(l));
    if (!l) console.log('  (simulation : rien ne correspond à « ' + x + ' »)');
    else trouves.push(l.split(' · ')[0]);
  });
  return trouves;
};

// Phase 1 : notes vérifiées, liste envoyée pour les thèmes.
let a = assembler({});
const jetons = (t) => Math.ceil(t.length / 3.5);
const tailles = { themes: jetons(vm.runInContext('consignesThemes(C.intervenants)', ctx) + a.contenuThemes) };
const lignesThemes = a.contenuThemes.split('\n').filter(l => /^[PF]\d+ · /.test(l));
const simThemes = lire('themes_simules.json');
const reponseThemes = JSON.stringify({
  desaccords: simThemes.desaccords.map(d => ({ theme: d.theme, principal: d.principal, camps: d.camps.map(c => ({ position: c.position, ids: ids(lignesThemes, c.cherche) })) })),
  accords: simThemes.accords.map(x => ({ theme: x.theme, ids: ids(lignesThemes, x.cherche) })),
  essentielles: ids(lignesThemes, simThemes.essentielles),
  faits: ids(lignesThemes, simThemes.faits)
});
// Phase 2 : relecture (simulée).
a = assembler({ themes: reponseThemes });
const regles = lire('relecture_simulee.json').regles;
const relecture = {};
a.aRelire.forEach(it => {
  const r = regles.find(x => new RegExp(x.si, 'i').test(it.enonce));
  relecture[it.id] = r ? { verdict: r.verdict, raison: r.raison } : { verdict: 'soutient', raison: '(simulé)' };
});
tailles.relecture = a.aRelire.reduce((s, it) => s + jetons(it.enonce + it.passage) + 12, 0) + jetons(vm.runInContext('CONSIGNES_RELECTURE', ctx));
tailles.pointsRelus = a.aRelire.length;
// Phase 3 : sujet et « À retenir » (simulés).
a = assembler({ themes: reponseThemes, relecture });
tailles.sujet = jetons(vm.runInContext('consignesSujetRetenir(C.intervenants)', ctx) + a.contenuSujet);
const lignesSujet = a.contenuSujet.split('\n');
const simSujet = lire('sujet_simule.json');
const reponseSujet = JSON.stringify({ sujet: simSujet.sujet, a_retenir: simSujet.a_retenir.map(x => ({ texte: x.texte, appuis: ids(lignesSujet, x.cherche) })) });
const fin = assembler({ themes: reponseThemes, relecture, sujet: reponseSujet });
const v = fin.verification;

console.log('=== RÉSUMÉ AFFICHÉ (notes réelles des tranches ; thèmes, relecture, sujet et À retenir SIMULÉS) ===\n');
console.log(fin.texte);
console.log('\n--- Points retirés par la vérification (' + v.retires.length + ') ---');
v.retires.forEach(x => console.log('- [' + x.rubrique + '] ' + x.texte + '\n    → ' + x.raison));
console.log('\n--- Points non vérifiés (' + v.nonVerifies.length + ') ---');
v.nonVerifies.forEach(x => console.log('- [' + x.rubrique + '] ' + x.texte + '\n    → ' + x.raison.slice(0, 220)));
console.log('\n--- Autres points vérifiés (' + v.autresPositions.length + ') ---');
v.autresPositions.forEach(x => console.log('- ' + x.texte + ' [tranche ' + x.tranche + ']'));
console.log('\n--- Entrée estimée des appels qui suivent les tranches (jetons, consignes comprises) ---');
console.log(tailles);

// Objectif chiffré de la 15.6c.
const t = fin.texte;
const sections = {};
t.split(/\n\n(?=[A-ZÀ-Ý][^\n]*:\n)/).forEach(b => { const titre = b.split(':')[0].trim(); sections[titre] = b; });
const positions = sections['Position de chaque intervenant'] || '';
const parPersonne = {};
let courant = '';
positions.split('\n').slice(1).forEach(l => { const m = /^- ([^:]+) :$/.exec(l); if (m) courant = m[1]; else if (/^  - /.test(l)) (parPersonne[courant] = parPersonne[courant] || []).push(l); });
const desaccords = (sections['Points de désaccord'] || '').split(/\n(?=- )/).slice(1);
const fascisme = desaccords.find(d => /fascis/i.test(d.split('\n')[0])) || '';
const camps = fascisme.split('\n').slice(1);
const campDe = (nom) => camps.findIndex(c => c.split(' : ')[0].includes(nom));
const lignesInnocent = t.split('\n').filter(l => /commis un crime est un innocent/.test(l));
ctx.KISH = 'Notamment celui de Kishinev en 1903 qui a bouleversé toute l\'Europe';
const kishinev = vm.runInContext('verifierCitation(C, "Alain Finkielkraut", KISH, "code")', ctx);
const lignes19 = t.split('\n').filter(l => /19 députés/.test(l));
const retenir = (sections['À retenir'] || '').split('\n').slice(1);
const test = (nom, cond, info) => { console.log((cond ? 'OK   ' : 'ÉCHEC') + ' ' + nom + (info ? '\n        ' + info : '')); return cond; };
console.log('\n=== Objectif 15.6c ===');
const r = [
  test('1. Askolovitch a au moins 2 positions dans le résumé', (parPersonne['Claude Askolovitch'] || []).length >= 2, (parPersonne['Claude Askolovitch'] || []).length + ' positions'),
  test('2. dont « pré-fasciste, néo-fasciste… » (tranche 2)', (parPersonne['Claude Askolovitch'] || []).some(l => /pré.fasciste/.test(l))),
  test('3. désaccord « fascisme » : Askolovitch et Finkielkraut dans deux camps opposés', campDe('Askolovitch') >= 0 && campDe('Finkielkraut') >= 0 && campDe('Askolovitch') !== campDe('Finkielkraut'), fascisme.replace(/\n/g, ' / ')),
  test('4. désaccord « fascisme » : Prazan dans le camp opposé à Askolovitch (vers 23:36)', campDe('Prazan') >= 0 && campDe('Prazan') !== campDe('Askolovitch')),
  test('5. « toute personne qui n\'a pas commis un crime est un innocent » attribué à Prazan (43:0x), réattribution signalée',
    lignesInnocent.length > 0 && lignesInnocent.every(l => /Prazan|^  - /.test(l)) && /attribué à Michaël Prazan d'après la voix/.test(lignesInnocent.join(' ')) &&
    /43:0\d/.test(lignesInnocent.join(' ')) && !(parPersonne['Claude Askolovitch'] || []).some(l => /commis un crime/.test(l)), lignesInnocent.join(' | ')),
  test('6. Kishinev (11:51) : pas une question ; rien de retiré pour « question » à ce sujet',
    kishinev.estQuestion === false && !v.retires.some(x => /Kishinev/i.test(x.texte) && /question/.test(x.raison)) && !/Question —[^\n]*Kishinev/.test(t), 'estQuestion = ' + kishinev.estQuestion),
  test('7. « 19 députés » : attribué à Finkielkraut partout, jamais à « Michael »',
    lignes19.length > 0 && lignes19.every(l => /Finkielkraut|^  - /.test(l) && !/Michael|Michaël|Prazan/.test(l)) && !retenir.some(l => /Michael/.test(l)), lignes19.join(' | ')),
  test('8. Mossoul / « 10 000 morts civiles » (Prazan) sans l\'étiquette « idée citée pour la discuter »',
    /10 000 morts civiles/.test(t) && !t.split('\n').some(l => /10 000 morts civiles/.test(l) && /Idée citée pour la discuter/.test(l)))
];
console.log('\n' + (r.every(Boolean) ? 'OBJECTIF ATTEINT' : 'OBJECTIF NON ATTEINT (' + r.filter(x => !x).length + ' contrôle(s) en échec)'));
fs.writeFileSync(process.env.SORTIE || '/dev/null', fin.texte + '\n--- Points retirés ---\n');
