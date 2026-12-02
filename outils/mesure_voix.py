#!/usr/bin/env python3
"""Mesure de l'attribution des orateurs d'après un export de diagnostic et la référence établie à la lecture.

Usage : python3 -I outils/mesure_voix.py export.json outils/reference_tours_debat_repliques.txt

Mesure, phrase par phrase (mêmes phrases que l'appli : decouperPhrases sur le texte envoyé au résumé) :
- « tours de parole » : les étiquettes de l'ancienne passe (étapes 15.2 à 15.4), si l'export en contient ;
- variante (a) : voix de Gladia d'après son propre texte (les mots de Gladia sont alignés sur ceux de Whisper,
  chaque phrase prend la voix de la majorité de ses mots) ;
- variante (b) : voix de Gladia d'après les minutages (chaque phrase Whisper va à la voix qui parle le plus
  longtemps pendant la phrase). Minutage des phrases : celui de l'export (v22 et après), sinon estimé par
  l'alignement des mots de Gladia (signalé).
Pour (a) et (b), chaque voix est associée au nom qui lui donne le plus de phrases justes (meilleure association
possible, comme le fera l'écran d'association de la 15.5b) ; l'association est affichée.
Rien n'est envoyé nulle part : ni clé, ni réseau.
"""
import collections, difflib, json, re, sys, unicodedata


def norm_mots(texte):
    t = unicodedata.normalize('NFD', (texte or '').lower())
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', ' ', t).split()


def texte_envoye(texte):  # comme texteEnvoyeAuResume
    return re.sub(r'\[…[^\]]*…\]', '[...]', texte or '')


def decouper_phrases(texte):  # comme decouperPhrases
    phrases = []
    for bout in re.split(r'(\[\.\.\.\])', texte):
        if bout == '[...]':
            phrases.append('[...]'); continue
        for p in re.findall(r'[^.!?…]+(?:[.!?…]+[»"”)]*|$)', bout):
            p = p.strip()
            if p: phrases.append(p)
    return phrases


def lire_reference(chemin, phrases):
    mots, idx = [], []
    for i, p in enumerate(phrases):
        for w in norm_mots(p): mots.append(w); idx.append(i)
    repliques = []
    for ligne in open(chemin, encoding='utf-8'):
        m = re.match(r'^([A-Z]) \| (.*)$', ligne.strip())
        if not m: continue
        debut = re.search(r'"([^"]+)"', m.group(2)).group(1).replace('...', ' ')
        repliques.append((m.group(1), '(?)' in m.group(2), norm_mots(debut)[:14]))
    # Début de chaque réplique : le passage le plus ressemblant (jusqu'à 14 mots) parmi les 1 500 mots qui suivent
    # la réplique précédente ; à égalité, le premier. Un début de phrase : bonus (« On peut parler… » plutôt que
    # « Est-ce qu'on peut parler… »).
    debut_phrase = {0} | {k for k in range(1, len(idx)) if idx[k] != idx[k - 1]}
    pos, debuts = 0, []
    for code, incertain, d8 in repliques:
        meilleur, score = pos, -1
        for j in range(pos, min(len(mots) - len(d8) + 1, pos + 1500)):
            s = difflib.SequenceMatcher(None, mots[j:j + len(d8)], d8).ratio() + (0.05 if j in debut_phrase else 0)
            if s > score: score, meilleur = s, j
        debuts.append((idx[meilleur], code, incertain, min(score, 1))); pos = meilleur + 1
    ref, incertains = [None] * len(phrases), [False] * len(phrases)
    for k, (s, code, inc, _) in enumerate(debuts):
        fin = debuts[k + 1][0] if k + 1 < len(debuts) else len(phrases)
        for i in range(s, fin): ref[i], incertains[i] = code, inc
    faibles = [k + 1 for k, d in enumerate(debuts) if d[3] < 0.5]  # ressemblance partielle normale : la référence abrège (« ... »)
    return ref, incertains, debuts, faibles


def mesurer(nom, pred, ref, incertains, debuts):
    tot = [i for i, r in enumerate(ref) if r]
    sur = [i for i in tot if not incertains[i]]
    juste = sum(pred[i] == ref[i] for i in tot)
    juste_sur = sum(pred[i] == ref[i] for i in sur)
    chang = sum(1 for s, code, _, _ in debuts[1:]
                if any(0 < t < len(pred) and pred[t] == code and pred[t - 1] != code for t in (s - 1, s, s + 1)))
    print(f'\n== {nom}')
    print(f'phrases justes : {juste} / {len(tot)} = {100 * juste / len(tot):.1f} %  ; hors passages incertains : {juste_sur} / {len(sur)} = {100 * juste_sur / len(sur):.1f} %')
    print(f'changements d\'orateur retrouvés (à une phrase près) : {chang} / {len(debuts) - 1}')
    repl = 1 + sum(1 for i in range(1, len(pred)) if pred[i] != pred[i - 1])
    print(f'répliques : {repl} (référence : {len(debuts)})')
    conf = collections.Counter((ref[i], pred[i]) for i in tot)
    codes = sorted({r for r in ref if r}) + ['?']
    for r in codes[:-1]:
        print(f'  référence {r} -> ' + ', '.join(f'{p}: {conf[(r, p)]}' for p in codes))


def meilleure_association(voix_par_phrase, ref):
    """Chaque voix reçoit le nom de la référence le plus fréquent parmi ses phrases (voix -> code)."""
    compte = collections.defaultdict(collections.Counter)
    for v, r in zip(voix_par_phrase, ref):
        if v is not None and r: compte[v][r] += 1
    return {v: c.most_common(1)[0][0] for v, c in compte.items()}


def mots_gladia(reponse):
    trans = (reponse.get('result') or {}).get('transcription') or {}
    mots = []
    for u in trans.get('utterances') or []:
        liste = u.get('words') or []
        if liste:
            for w in liste:
                for m in norm_mots(w.get('word')):
                    mots.append((m, w.get('start', u.get('start')), w.get('end', u.get('end')), u.get('speaker')))
        else:  # pas de mots détaillés : interpolation dans la réplique
            ms = norm_mots(u.get('text'))
            d, f = u.get('start', 0), u.get('end', 0)
            for k, m in enumerate(ms):
                mots.append((m, d + (f - d) * k / len(ms), d + (f - d) * (k + 1) / len(ms), u.get('speaker')))
    return mots, trans.get('utterances') or []


def main():
    export = json.load(open(sys.argv[1], encoding='utf-8'))
    texte = export.get('texteFinal') or ''
    phrases = decouper_phrases(texte_envoye(texte))
    ref, incertains, debuts, faibles = lire_reference(sys.argv[2], phrases)
    print(f'export {export.get("versionAppli")} du {export.get("exporteLe")} ; {len(phrases)} phrases ; {len(debuts)} répliques de référence'
          + (f' ; débuts mal retrouvés : {faibles}' if faibles else ''))

    tours = export.get('toursDeParole') or {}
    if tours.get('etiquettes'):
        mesurer('tours de parole (méthode %s)' % tours.get('methode'), [e['code'] for e in tours['etiquettes']], ref, incertains, debuts)

    voix = export.get('voixGladia') or {}
    if not voix.get('reponseBrute'):
        print('\n(pas de réponse de Gladia dans l\'export : variantes (a) et (b) non mesurables)')
        return
    gl, repliques = mots_gladia(voix['reponseBrute'])
    # Alignement des mots de Whisper (par phrase) sur les mots de Gladia
    w_mots, w_phrase = [], []
    for i, p in enumerate(phrases):
        for m in norm_mots(p): w_mots.append(m); w_phrase.append(i)
    sm = difflib.SequenceMatcher(None, w_mots, [g[0] for g in gl], autojunk=False)
    lien = {}
    for a, b, n in sm.get_matching_blocks():
        for k in range(n): lien[a + k] = b + k
    print(f'\nmots Whisper : {len(w_mots)} ; mots Gladia : {len(gl)} ; mots identiques alignés : {len(lien)} ({100 * len(lien) / max(1, len(w_mots)):.0f} % des mots Whisper)')
    print(f'répliques Gladia : {len(repliques)} ; voix : {sorted({u.get("speaker") for u in repliques}, key=str)}')

    # (a) voix d'après le texte de Gladia : majorité des mots alignés de la phrase
    votes = [collections.Counter() for _ in phrases]
    for a, b in lien.items(): votes[w_phrase[a]][gl[b][3]] += 1
    voix_a = [v.most_common(1)[0][0] if v else None for v in votes]

    # (b) voix d'après les minutages : temps de parole de chaque voix pendant la phrase Whisper
    minut = export.get('minutageWhisper') or {}
    bornes = None
    if minut.get('phrases') and len(minut['phrases']) == len(phrases):
        bornes = [(p['debut'], p['fin']) for p in minut['phrases']]
        print('minutage des phrases : celui de l\'export (Whisper, après réparations)')
    else:
        bornes = [(None, None)] * len(phrases)
        for i in range(len(phrases)):
            t = [gl[lien[a]] for a in range(len(w_mots)) if w_phrase[a] == i and a in lien]
            if t: bornes[i] = (t[0][1], t[-1][2])
        print('⚠ minutage des phrases absent de l\'export (transcription d\'avant la v22) : estimé par l\'alignement des mots de Gladia')
    voix_b = []
    for d, f in bornes:
        if d is None or f is None or f <= d:
            voix_b.append(None); continue
        duree = collections.Counter()
        for u in repliques:
            chev = min(f, u.get('end', 0)) - max(d, u.get('start', 0))
            if chev > 0: duree[u.get('speaker')] += chev
        voix_b.append(duree.most_common(1)[0][0] if duree else None)

    for nom, liste in (('variante (a) : texte et voix de Gladia', voix_a), ('variante (b) : texte de Whisper + voix de Gladia par minutage', voix_b)):
        asso = meilleure_association(liste, ref)
        print(f'\nassociation voix -> nom ({nom[:12]}) : {asso}')
        mesurer(nom, [asso.get(v, '?') if v is not None else '?' for v in liste], ref, incertains, debuts)


if __name__ == '__main__':
    main()
