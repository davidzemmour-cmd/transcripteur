#!/usr/bin/env python3
"""Voix pendant les mots cités (prototype de l'étape 15.6) : la citation est cherchée dans les mots de Gladia, et l'on
compte, pour chaque nom, les mots cités prononcés par sa voix. Plus fiable que la vérification phrase par phrase quand
une phrase de Whisper couvre deux orateurs (« …guerre asymétrique en milieu urbain J'ajoute que… »).

Usage : python3 -I outils/verif_mots.py export.json "citation 1" ["citation 2" …]
Rien n'est envoyé nulle part.
"""
import difflib, importlib.util, json, os, sys

ici = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('mv', os.path.join(ici, 'mesure_voix.py'))
mv = importlib.util.module_from_spec(spec); spec.loader.exec_module(mv)


def main():
    e = json.load(open(sys.argv[1], encoding='utf-8'))
    asso = (e.get('associationVoix') or {}).get('voix') or {}
    gl, _ = mv.mots_gladia(e['voixGladia']['reponseBrute'])  # (mot, début, fin, voix)
    seq = [g[0] for g in gl]
    for citation in sys.argv[2:]:
        c = mv.norm_mots(citation); n = len(c); cible = ' '.join(c); best = (0, None)
        for j in range(len(seq) - n + 1):
            if difflib.SequenceMatcher(None, seq[j:j + n], c, autojunk=False).ratio() < 0.5: continue
            for k in (n - 1, n, n + 1):
                if k <= 0 or j + k > len(seq): continue
                s = difflib.SequenceMatcher(None, ' '.join(seq[j:j + k]), cible, autojunk=False).ratio()
                if s > best[0]: best = (s, (j, j + k))
        if best[0] < 0.85:
            print(f'« {citation} » → non trouvée chez Gladia ({best[0]:.2f})'); continue
        a, b = best[1]
        voix = {}
        for g in gl[a:b]:
            nom = asso.get(str(g[3]), f'voix {g[3]}')
            voix[nom] = voix.get(nom, 0) + 1
        print(f'« {citation} » → {best[0]:.2f}, minute {int(gl[a][1] // 60)}, voix pendant les mots cités : {voix}')


if __name__ == '__main__':
    main()
