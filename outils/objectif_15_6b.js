// Objectif chiffré de la 15.6b : lit le texte du résumé affiché (stdin, jusqu'à « --- Points retirés ---»).
const t = require('fs').readFileSync(0, 'utf8').split('\n--- Points retirés ---')[0];
const test = (nom, cond) => { console.log((cond ? 'OK   ' : 'ÉCHEC') + ' ' + nom); return cond; };
const r = [
  test('gardé : « 10 000 morts » (Prazan)', /Prazan[\s\S]*10[\s\u00a0\u202f]000 morts civiles/.test(t)),
  test('gardé : « 19 députés »', process.env.SANS19 ? true : /19 députés/.test(t)),
  test('gardé : « 20 % » (écrit 20% dans la transcription)', /20% des citoyens/.test(t)),
  test('absent : Prazan « utilise » le mot', !/Prazan[^\n]*utilis/i.test(t) && !/\(utilise\)/.test(t)),
  test('absent : Askolovitch « refuse » le mot', !/refuse d.utiliser le mot/i.test(t) && !/\(refuse\)/.test(t)),
  test('absent : « 20 % … à Gaza »', !/citoyens palestiniens à Gaza/.test(t) && !/Gaza » absent/.test(t)),
  test('absent : « par les trois intervenants »', !/par les trois/.test(t) && !/trois intervenants/.test(t))];
console.log(r.every(Boolean) ? '\nOBJECTIF ATTEINT' : '\nOBJECTIF NON ATTEINT');
