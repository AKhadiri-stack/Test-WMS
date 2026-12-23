# -*- coding: utf-8 -*-
"""Essai des grilles PORT-ATL sur plusieurs copies fictives.

Deux modes de notation coexistent, comme dans la grille proposee :
  - « elements »  : les criteres d'exactitude, notes element par element, 1 point par element ;
  - « paliers »   : les autres criteres, notes atteint / partiellement atteint / non atteint.
Aucun plafond automatique n'est applique : l'ajustement reste a la main du professeur.
Donnees entierement fictives.
"""

PALIERS = {3: (3, 2, 0), 2: (2, 1, 0), 1: (1, 1, 0)}

def points_palier(pts, verdict):
    atteint, partiel, nul = PALIERS[pts]
    return {'A': atteint, 'P': partiel, 'N': nul}[verdict]

def points_elements(elements, verdicts):
    """1 point par element exact ; un element faux ou absent ne coute que sa part."""
    return sum(1 for v in verdicts if v == 'A')

GRILLES = {
    'PORT-ATL-01 reserve': {
        'bareme': 7,
        'criteres': [
            ('faits exacts [ESSENTIEL]', 3, 'elements', ['faits de la reserve 1', 'faits de la reserve 2', 'aucun element visible omis']),
            ('deux reserves distinctes', 2, 'paliers', None),
            ('formulation professionnelle utilisable', 2, 'paliers', None),
        ]},
    'PORT-ATL-01 v4_cloture': {
        'bareme': 7,
        'criteres': [
            ('operations restituees', 3, 'paliers', None),
            ('anomalies signalees [ESSENTIEL]', 2, 'elements', ['premiere anomalie constatee', 'seconde anomalie constatee']),
            ('lisible et utile au destinataire', 2, 'paliers', None),
        ]},
    'PORT-ATL-02 message': {
        'bareme': 6,
        'criteres': [
            ('information complete [ESSENTIEL]', 2, 'elements', ['faits necessaires', 'date ou delai']),
            ('demande explicite', 2, 'paliers', None),
            ('ton professionnel et concision', 2, 'paliers', None),
        ]},
    'PORT-ATL-02 v4_avis': {
        'bareme': 6,
        'criteres': [
            ('elements exacts [ESSENTIEL]', 3, 'elements', ['reference', 'quantite', 'date']),
            ('conditions reprises', 2, 'elements', ['delai ou date de livraison', 'lieu ou conditions convenues']),
            ('forme de confirmation', 1, 'paliers', None),
        ]},
}

COPIES = {
    'Copie A — erreur mineure': {
        'PORT-ATL-01 reserve':    [['A','A','A'], 'A', 'P'],
        'PORT-ATL-01 v4_cloture': ['A', ['A','A'], 'P'],
        'PORT-ATL-02 message':    [['A','A'], 'A', 'P'],
        'PORT-ATL-02 v4_avis':    [['A','A','A'], ['A','A'], 'P'],
    },
    'Copie B — donnee essentielle fausse': {
        'PORT-ATL-01 reserve':    [['N','A','A'], 'A', 'A'],
        'PORT-ATL-01 v4_cloture': ['A', ['N','N'], 'A'],
        'PORT-ATL-02 message':    [['N','A'], 'A', 'A'],
        'PORT-ATL-02 v4_avis':    [['A','N','A'], ['A','A'], 'A'],
    },
    'Copie C — reponse partiellement complete': {
        'PORT-ATL-01 reserve':    [['A','N','N'], 'P', 'P'],
        'PORT-ATL-01 v4_cloture': ['P', ['A','N'], 'A'],
        'PORT-ATL-02 message':    [['A','N'], 'P', 'A'],
        'PORT-ATL-02 v4_avis':    [['A','A','N'], ['A','N'], 'A'],
    },
}

COPIES['Copie D — toutes les donnees essentielles fausses'] = {
    'PORT-ATL-01 reserve':    [['N','N','N'], 'A', 'A'],
    'PORT-ATL-01 v4_cloture': ['A', ['N','N'], 'A'],
    'PORT-ATL-02 message':    [['N','N'], 'A', 'A'],
    'PORT-ATL-02 v4_avis':    [['N','N','N'], ['A','A'], 'A'],
}
COPIES['Copie E — fond juste, forme negligee'] = {
    'PORT-ATL-01 reserve':    [['A','A','A'], 'P', 'N'],
    'PORT-ATL-01 v4_cloture': ['A', ['A','A'], 'N'],
    'PORT-ATL-02 message':    [['A','A'], 'P', 'N'],
    'PORT-ATL-02 v4_avis':    [['A','A','A'], ['A','A'], 'N'],
}

AUTO = {'PORT-ATL-01': 6, 'PORT-ATL-02': 8}
REDIGE_MAX = {'PORT-ATL-01': 14, 'PORT-ATL-02': 12}

def noter(cle, reponses, signalements):
    grille = GRILLES[cle]; total = 0; detail = []
    for (nom, pts, mode, elements), rep in zip(grille['criteres'], reponses):
        if mode == 'elements':
            obtenu = points_elements(elements, rep)
            vus = ', '.join(f"{e}:{'ok' if v=='A' else 'faux/absent'}" for e, v in zip(elements, rep))
            detail.append(f"{nom} : {obtenu}/{pts}  ({vus})")
        else:
            obtenu = points_palier(pts, rep)
            detail.append(f"{nom} : {obtenu}/{pts}  ({ {'A':'atteint','P':'partiel','N':'non atteint'}[rep] })")
        total += obtenu
        if '[ESSENTIEL]' in nom and mode == 'elements':
            for e, v in zip(elements, rep):
                if v != 'A':
                    signalements.append(f"{cle} · {e}")
                    detail.append(f"    >>> SIGNALEMENT : « {e} » fausse ou absente — a nommer dans le commentaire")
    return total, detail

print("=== Controles de coherence des grilles ===")
for cle, g in GRILLES.items():
    somme = sum(p for _, p, _, _ in g['criteres'])
    maxi = sum((len(e) if m == 'elements' else PALIERS[p][0]) for _, p, m, e in g['criteres'])
    assert somme == g['bareme'], f"{cle} : criteres totalisent {somme}, bareme annonce {g['bareme']}"
    assert maxi == g['bareme'], f"{cle} : maximum atteignable {maxi}, bareme {g['bareme']}"
    print(f"  {cle:26s} criteres {somme} = bareme {g['bareme']} = maximum atteignable {maxi}  OK")

for nom_copie, copie in COPIES.items():
    print(f"\n=== {nom_copie} ===")
    cumul = {'PORT-ATL-01': 0, 'PORT-ATL-02': 0}; signalements = []
    for cle, reponses in copie.items():
        total, detail = noter(cle, reponses, signalements)
        print(f"\n  {cle}  ->  {total}/{GRILLES[cle]['bareme']}")
        for d in detail: print("     ", d)
        cumul[cle.split()[0]] += total
    print()
    for m in ('PORT-ATL-01', 'PORT-ATL-02'):
        r = cumul[m]
        print(f"  {m} : redige {r}/{REDIGE_MAX[m]} + automatique suppose juste {AUTO[m]}/{AUTO[m]} = {r + AUTO[m]}/20")
    print(f"  Donnees essentielles a nommer dans le commentaire : {len(signalements)}")
    for sg in signalements: print(f"     - {sg}")
