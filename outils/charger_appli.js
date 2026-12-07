// Charge les fonctions de index.html dans un contexte Node (sans navigateur ni réseau), pour les outils de rejeu.
const fs = require('fs'), vm = require('vm');
module.exports = function chargerAppli(fichierHtml) {
  const lignes = fs.readFileSync(fichierHtml, 'utf8').split('\n');
  const ctx = vm.createContext({ console });
  for (let i = 0; i < lignes.length; i++) {
    const l = lignes[i];
    if (!/^    (function \w+\(|var [A-Z_]+ = )/.test(l)) continue;
    let prof = 0, j = i; const txt = [];
    for (; j < lignes.length; j++) {
      txt.push(lignes[j]);
      for (const c of lignes[j].replace(/'(?:\\.|[^'\\])*'|\/\/.*$/g, '')) { if ('{(['.includes(c)) prof++; else if ('})]'.includes(c)) prof--; }
      if (prof <= 0 && (/[;}]\s*$/.test(lignes[j]) || /^    function/.test(l) && prof === 0)) break;
    }
    try { vm.runInContext(txt.join('\n'), ctx); } catch (e) { }
    i = j;
  }
  return ctx;
};
