// Rejoue la vérification ancrée d'un résumé de débat (étapes 15.6 et 15.6b) sur un export de diagnostic, sans réseau.
// Usage : node outils/rejeu_verif.js index.html export.json [reponse.json] [--desaccords d.json] [--relecture r.json]
// --desaccords : oppositions entre tranches (réponse de l'appel « désaccords », réelle ou simulée) ; --relecture : règles
// {si: regex sur le point, verdict, raison} qui simulent la relecture du sens (les autres points sont « soutient »).
// Les fonctions sont lues dans index.html ; la réponse du modèle est celle de l'export (resume.verification.reponseBrute),
// ou celle du fichier donné. Rien n'est envoyé nulle part.
const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync(process.argv[2], 'utf8');
const args = process.argv.slice(4), drapeau = (n) => { const k = args.indexOf(n); return k < 0 ? null : args.splice(k, 2)[1]; };
const fDes = drapeau('--desaccords'), fRel = drapeau('--relecture');
const exp = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const lignes = html.split('\n');
const morceaux = [];
for (let i = 0; i < lignes.length; i++) {
  const l = lignes[i];
  if (/^    (function \w+\(|var [A-Z_]+ = )/.test(l)) {
    let prof = 0, j = i, txt = [];
    for (; j < lignes.length; j++) {
      txt.push(lignes[j]);
      for (const c of lignes[j].replace(/'(?:\\.|[^'\\])*'|\/\/.*$/g, '')) { if (c === '{' || c === '(' || c === '[') prof++; else if (c === '}' || c === ')' || c === ']') prof--; }
      if (prof <= 0 && (/[;}]\s*$/.test(lignes[j]) || /^    function/.test(l) && prof === 0)) break;
    }
    morceaux.push(txt.join('\n')); i = j;
  }
}
const ctx = vm.createContext({ console });
for (const m of morceaux) { try { vm.runInContext(m, ctx); } catch (e) { } }
const run = (code) => vm.runInContext(code, ctx);
ctx.EXP = exp;
ctx.REPONSE = args[0] ? fs.readFileSync(args[0], 'utf8') : exp.resume.verification.reponseBrute;
ctx.DES = fDes ? JSON.parse(fs.readFileSync(fDes, 'utf8')).desaccords : [];
const phase = (relecture) => { ctx.REL = relecture; return run(`(function(){
  var texte = EXP.texteFinal;
  var donnees = { fiche: EXP.voixGladia, minutage: EXP.minutageWhisper.elements, association: EXP.associationVoix };
  var vr = textesParVoix(texte, donnees);
  var intervenants = lireListeIntervenants(EXP.intervenantsSaisis);
  return verifierResumeAncre(REPONSE, contexteVerification(texte, donnees, vr, intervenants), { desaccords: DES, relecture: REL });
})()`); };
let r = phase(null);
if (fRel) {
  const regles = JSON.parse(fs.readFileSync(fRel, 'utf8')).regles;
  const verdicts = {};
  r.verification.aRelire.forEach(it => {
    const regle = regles.find(x => new RegExp(x.si, 'i').test(it.enonce));
    verdicts[it.id] = regle ? { verdict: regle.verdict, raison: regle.raison } : { verdict: 'soutient', raison: '(simulé)' };
  });
  r = phase(verdicts);
}
console.log(r.texte);
console.log('\n--- Points retirés ---');
r.verification.retires.forEach(x => console.log('- [' + x.rubrique + '] ' + x.texte + '\n    → ' + x.raison));
console.log('\n--- Points non vérifiés ---');
r.verification.nonVerifies.forEach(x => console.log('- [' + x.rubrique + '] ' + x.texte + '\n    → ' + x.raison));
console.log('\n--- Points à relire : ' + r.verification.aRelire.length + ' ---');
