#!/usr/bin/env python3
"""Vérification des citations d'un résumé de débat, phrase par phrase (prototype de l'étape 15.6).

Usage : python3 -I outils/verif.py export.json [citations.json]

- export.json : export de diagnostic d'une entrée avec voix associées (v23 et après : voixGladia, minutageWhisper,
  associationVoix).
- citations.json (facultatif) : liste [[personne, citation, nature], ...] (nature : position, accord, desaccord,
  question). Sans ce fichier : les citations « … » du résumé de l'export, puis les exemples de l'étape 15.6.

Chaque phrase de Whisper reçoit le nom de la voix qui parle le plus longtemps pendant la phrase (comme l'appli).
Une citation est cherchée avec une tolérance sur les lettres ; elle est « vérifiée » si elle est dans une réplique de
la personne (ou en limite de réplique), et signalée si sa phrase d'origine est une question ou si elle suit une
formule de propos rapporté. Limite : une phrase de Whisper peut couvrir deux orateurs ; voir verif_mots.py.
Rien n'est envoyé nulle part.
"""
import collections, difflib, importlib.util, json, os, re, sys

ici = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('mv', os.path.join(ici, 'mesure_voix.py'))
mv = importlib.util.module_from_spec(spec); spec.loader.exec_module(mv)

REPORT = re.compile(r'\b(disent|disait|il dit|elle dit|on dit|comme dit|ecrit|ecrivait|selon|je cite|cette idee qu|cette idee que|l idee qu|l idee que|pretend|pretendent|affirment|soutiennent|on entend|cette phrase|ce slogan)\b')


def noms_par_phrase(export, phrases):
    """Comme l'appli (voixParPhrase) : voix qui parle le plus longtemps, voisines identiques pour les phrases sans minutage."""
    asso = (export.get('associationVoix') or {}).get('voix') or {}
    utt = ((export['voixGladia']['reponseBrute'].get('result') or {}).get('transcription') or {}).get('utterances') or []
    minut = export['minutageWhisper']['phrases']
    voix = []
    for p in minut:
        if p['phrase'] == '[...]' or p['debut'] is None or p['fin'] is None or p['fin'] <= p['debut']:
            voix.append(None); continue
        d = collections.Counter()
        for u in utt:
            ch = min(p['fin'], u['end']) - max(p['debut'], u['start'])
            if ch > 0: d[str(u['speaker'])] += ch
        voix.append(d.most_common(1)[0][0] if d else None)
    for i, v in enumerate(list(voix)):
        if v is None and phrases[i] != '[...]':
            avant = next((voix[a] for a in range(i - 1, -1, -1) if voix[a] is not None), None)
            apres = next((voix[b] for b in range(i + 1, len(voix)) if voix[b] is not None), None)
            voix[i] = avant if avant is not None and avant == apres else None
    return [asso.get(v, '') if v is not None else '' for v in voix], [p['debut'] for p in minut]


def main():
    e = json.load(open(sys.argv[1], encoding='utf-8'))
    phrases = mv.decouper_phrases(mv.texte_envoye(e['texteFinal']))
    noms, minutes = noms_par_phrase(e, phrases)
    mots = [(m, i) for i, p in enumerate(phrases) for m in mv.norm_mots(p)]
    seq = [m for m, _ in mots]

    def chercher(citation):
        c = mv.norm_mots(citation); n = len(c); cible = ' '.join(c); best = (0, None, None, None)
        for j in range(0, len(seq) - n + 1):
            if difflib.SequenceMatcher(None, seq[j:j + n], c, autojunk=False).ratio() < 0.5: continue
            for k in (n - 1, n, n + 1):
                if k <= 0 or j + k > len(seq): continue
                s = difflib.SequenceMatcher(None, ' '.join(seq[j:j + k]), cible, autojunk=False).ratio()
                if s > best[0]: best = (s, mots[j][1], mots[j + k - 1][1], j)
        return best

    def verifier(personne, citation, usage='position'):
        if len(mv.norm_mots(citation)) < 3: return 'trop courte (moins de 3 mots)'
        s, i0, i1, j = chercher(citation)
        if s < 0.85: return f'NON TROUVÉE (meilleure ressemblance {s:.2f})'
        orateurs = {noms[k] for k in range(i0, i1 + 1)}
        minute = int(minutes[i0] // 60) if minutes[i0] is not None else '?'
        limite = ''
        if personne not in orateurs:
            if personne in {noms[k] for k in (i0 - 1, i1 + 1) if 0 <= k < len(noms)}: limite = ' (en limite de réplique)'
            else: return f'trouvée à {minute} min mais dite par {", ".join(orateurs)} → mauvaise personne'
        contexte = ' '.join(m for m, _ in mots[max(0, j - 15):j])
        notes = []
        if phrases[i1].rstrip().endswith('?') and usage != 'question': notes.append('QUESTION, pas une opinion')
        if REPORT.search(contexte) and usage == 'position': notes.append('propos RAPPORTÉ (« …' + ' '.join(contexte.split()[-10:]) + ' »)')
        return f'vérifiée ({s:.2f}), {personne}, minute {minute}{limite}' + (' ; ⚠ ' + ' ; '.join(notes) if notes else '')

    if len(sys.argv) > 2:
        for p, c, u in json.load(open(sys.argv[2], encoding='utf-8')): print(f'- [{u}] {p} : « {c} » → {verifier(p, c, u)}')
        return
    personnes = {}
    for n in set(noms) - {''}:
        for m in mv.norm_mots(n): personnes[m] = n
    print('=== Citations « … » du résumé de l\'export (rattachées au dernier nom qui les précède dans la ligne) ===')
    for ligne in ((e.get('resume') or {}).get('texte') or '').split('\n'):
        for c in re.findall(r'«\s*([^»]+?)\s*»', ligne):
            pers = None
            for m in mv.norm_mots(ligne[:ligne.find(c)]):
                if m in personnes: pers = personnes[m]
            if pers and len(mv.norm_mots(c)) >= 3: print(f'- {pers} : « {c} » → {verifier(pers, c)}')


if __name__ == '__main__':
    main()
