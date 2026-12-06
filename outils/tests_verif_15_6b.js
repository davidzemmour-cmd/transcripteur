// Vérifications ciblées de la 15.6b sur l'export (sans réseau).
const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync(process.argv[2], 'utf8');
const exp = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const lignes = html.split('\n'); const ctx = vm.createContext({});
for (let i = 0; i < lignes.length; i++) {
  if (!/^    (function \w+\(|var [A-Z_]+ = )/.test(lignes[i])) continue;
  let prof = 0, j = i, t = [];
  for (; j < lignes.length; j++) { t.push(lignes[j]); for (const c of lignes[j].replace(/'(?:\\.|[^'\\])*'|\/\/.*$/g, '')) { if ('{(['.includes(c)) prof++; else if ('})]'.includes(c)) prof--; } if (prof <= 0 && /[;}]\s*$/.test(lignes[j])) break; }
  try { vm.runInContext(t.join('\n'), ctx); } catch (e) {} i = j;
}
ctx.EXP = exp;
vm.runInContext(`var texte = EXP.texteFinal; var donnees = { fiche: EXP.voixGladia, minutage: EXP.minutageWhisper.elements, association: EXP.associationVoix };
  var vr = textesParVoix(texte, donnees); var C = contexteVerification(texte, donnees, vr, lireListeIntervenants(EXP.intervenantsSaisis));`, ctx);
let ok = 0, ko = 0;
const verif = (nom, cond, info) => { if (cond) ok++; else ko++; console.log((cond ? 'OK   ' : 'ÉCHEC') + ' ' + nom + (info ? ' — ' + info : '')); };
const v = (nom, cit, nat) => vm.runInContext(`verifierCitation(C, ${JSON.stringify(nom)}, ${JSON.stringify(cit)}, ${JSON.stringify(nat)})`, ctx);
const m = (t) => vm.runInContext(`motsDeCitation(${JSON.stringify(t)}).join(' ')`, ctx);
verif('10 000 = 10000', m('10 000 morts') === m('10000 morts'), m('10 000 morts'));
verif('20% = 20 % = 20 pour cent', m('20%') === m('20 %') && m('20 %') === m('vingt pour cent'), m('20 pour cent'));
verif('dix-neuf = 19, quatre-vingt-dix = 90, deux mille vingt-cinq = 2025', m('dix-neuf') === '19' && m('quatre-vingt-dix') === '90' && m('deux mille vingt-cinq') === '2025');
let r = v('Michaël Prazan', 'pas moins de 10 000 morts civiles', 'affirme');
verif('1. 10 000 morts civiles (Prazan) gardé, pas « question »', r.etat === 'verifiee', r.etat + ' ' + r.detail);
r = v('Michaël Prazan', 'Il y avait pas moins de 10 000 morts civiles', 'affirme');
verif('1. phrase entière gardée', r.etat === 'verifiee', r.etat);
r = v('Michaël Prazan', 'Avez-vous vu qui que ce soit descendre dans la rue pour crier au génocide', 'affirme');
verif('1. la vraie question reste retirée', r.etat === 'question', r.etat);
r = v('Alain Finkielkraut', '19 députés', 'fait');
verif('2. « 19 députés » (Finkielkraut) vérifié', r.etat === 'verifiee', r.etat + ' ' + r.detail);
r = v('Claude Askolovitch', '20 % des citoyens sont des Arabes palestiniens', 'fait');
verif('2. « 20 % des citoyens… » (Askolovitch), mots intercalés', r.etat === 'verifiee', r.etat + ' ' + r.detail);
r = v('Claude Askolovitch', 'Je me fous du mot génocide', 'affirme');
verif('nom sans accent = avec accent (Michael/Michaël)', v('Michael Prazan', 'pas moins de 10 000 morts civiles', 'affirme').etat === 'verifiee');
r = v('Alain Finkielkraut', '19 députés', 'fait'); r = v('Claude Askolovitch', '19 députés', 'fait');
verif('2. « 19 députés » au nom d\'Askolovitch → mauvaise personne', r.etat === 'mauvaise personne', r.etat);
r = v('Michaël Prazan', 'le mot génocide est abject et sert à souiller', 'affirme');
verif('3. citation inexacte rétablie par la phrase réelle', !!r.retablie && r.etat === 'verifiee', r.retablie);
r = v('Claude Askolovitch', 'le mot génocide est abject et sert à souiller', 'affirme');
verif('3. pas de rétablissement au nom d\'une autre personne', !r.retablie && r.etat !== 'verifiee', r.etat);
r = v('Michaël Prazan', 'les ministres arabes sont une chance unique pour la paix', 'affirme');
verif('3. citation inventée → introuvable', r.etat === 'introuvable', r.etat);
const T = (t) => vm.runInContext(`EXPRESSION_TOUS.test(${JSON.stringify(t)})`, ctx);
verif('6. « par les trois intervenants » détecté', T('Le terme génocide est vu comme politiquement chargé par les trois intervenants.'));
verif('6. « les deux invités », « chacun des invités », « tous » détectés', T('les deux invités jugent') && T('chacun des invités pense') && T('Tous reconnaissent'));
verif('6. « chacun » isolé non détecté', !T('Il estime que chacun doit regarder les choses en face.'));
// À retenir ancré
const rep = JSON.stringify({ sujet: 's', positions: [
  { id: 'P1', nom: 'Michael Prazan', idee: 'Bilan de Mossoul', nature: 'affirme', citation: 'pas moins de 10 000 morts civiles' },
  { id: 'P2', nom: 'Claude Askolovitch', idee: 'Le mot lui importe peu', nature: 'affirme', citation: 'Je me fous du mot génocide' },
  { id: 'P3', nom: 'Claude Askolovitch', idee: 'Inventé', nature: 'affirme', citation: 'les ministres arabes sont une chance unique pour la paix' }],
  accords: [], desaccords: [], faits: [{ id: 'F1', nom: 'Alain Finkielkraut', fait: '19 députés arabes', citation: '19 députés' }],
  a_retenir: [{ texte: 'Prazan rappelle le bilan de Mossoul.', appuis: ['P1'] },
    { texte: 'Askolovitch et Finkielkraut parlent des élections.', appuis: ['F1'] },
    { texte: 'Askolovitch espère des ministres arabes.', appuis: ['P3'] },
    { texte: 'Point libre.' },
    { texte: 'Les deux invités se rejoignent.', appuis: ['P1', 'P2'] }] });
ctx.REP = rep;
const res = vm.runInContext('verifierResumeAncre(REP, C)', ctx);
const aff = res.texte.split('À retenir :')[1] || '';
verif('6. point appuyé sur un point vérifié affiché', /bilan de Mossoul/.test(aff));
verif('6. point qui nomme quelqu\'un hors de ses appuis mis de côté', !/élections/.test(aff) && res.verification.nonVerifies.some(x => /nomme Claude Askolovitch/.test(x.raison)));
verif('6. point appuyé sur un point introuvable mis de côté', !/ministres/.test(aff) && res.verification.nonVerifies.some(x => /appui non vérifié/.test(x.raison)));
verif('6. point sans appui mis de côté', !/Point libre/.test(aff));
verif('6. « les deux invités » retiré', res.verification.retires.some(x => /deux invités/.test(x.texte)));
verif('3. position introuvable absente du corps, dans « non vérifié »', !/Inventé/.test(res.texte.split('À retenir')[0]) && res.verification.nonVerifies.some(x => /Inventé/.test(x.texte)));
verif('noms ramenés à l\'orthographe de la liste', /- Michaël Prazan :/.test(res.texte));
ctx.REP2 = JSON.stringify({ sujet: 's', positions: [], accords: [], desaccords: [], a_retenir: [], faits: [
  { nom: 'Claude Askolovitch', fait: 'Il mentionne 20 % des citoyens palestiniens à Gaza.', citation: '20 % des citoyens sont des Arabes palestiniens' },
  { nom: 'Michaël Prazan', fait: '12 plans de paix depuis 1947 acceptés par Israël.', citation: '12 plans de paix depuis 1947' }] });
const res2 = vm.runInContext('verifierResumeAncre(REP2, C)', ctx);
verif('4. « à Gaza » : description écartée du résumé, extrait réel affiché, note dans « non vérifiés »', !/Gaza/.test(res2.texte) && /20% des citoyens, un peu plus/.test(res2.texte) && res2.verification.nonVerifies.some(x => /« Gaza » absent du passage réel/.test(x.raison)), res2.texte.split('\n').filter(l => /20/.test(l))[0]);
verif('4. fait fidèle gardé tel quel', /12 plans de paix depuis 1947 acceptés/.test(res2.texte), res2.texte.split('\n').filter(l => /1947/.test(l))[0]);
console.log(`\n${ok} OK, ${ko} échec(s)`);
