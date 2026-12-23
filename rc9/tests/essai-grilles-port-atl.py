# Essai des grilles PORT-ATL sur une copie fictive : on applique la grille a la main
# et on verifie que le total tombe juste et que les paliers sont utilisables.
PALIERS = {3: (3, 2, 0), 2: (2, 1, 0), 1: (1, 1, 0)}
def note(criteres, verdicts):
    total = 0; detail = []
    for (nom, pts), v in zip(criteres, verdicts):
        atteint, partiel, _ = PALIERS[pts]
        obtenu = {'A': atteint, 'P': partiel, 'N': 0}[v]
        total += obtenu; detail.append(f"{nom} : {obtenu}/{pts}")
    return total, detail

GRILLES = {
 'PORT-ATL-01 reserve':     ([('faits exacts',3),('deux reserves distinctes',2),('formulation utilisable',1),('vocabulaire pro',1)], 7),
 'PORT-ATL-01 v4_cloture':  ([('operations restituees',3),('anomalies signalees',2),('destinataire et finalite',1),('lisibilite',1)], 7),
 'PORT-ATL-02 message':     ([('information complete',2),('demande explicite',2),('ton professionnel',1),('concision',1)], 6),
 'PORT-ATL-02 v4_avis':     ([('elements exacts',3),('conditions reprises',2),('forme de confirmation',1)], 6),
}
# Copie fictive : eleve correct sur le fond, incomplet par endroits, une info fausse
COPIE = {
 'PORT-ATL-01 reserve':    ['P','A','A','P'],   # une reserve imprecise, les deux presentes
 'PORT-ATL-01 v4_cloture': ['A','N','A','A'],   # incident resolu passe sous silence
 'PORT-ATL-02 message':    ['P','A','A','A'],   # il manque la date
 'PORT-ATL-02 v4_avis':    ['N','A','A'],       # une quantite fausse
}
print("=== Essai sur une copie fictive ===")
auto = {'PORT-ATL-01': 6, 'PORT-ATL-02': 8}
cumul = {'PORT-ATL-01': 0, 'PORT-ATL-02': 0}
for cle, (criteres, bareme) in GRILLES.items():
    total, detail = note(criteres, COPIE[cle])
    somme_bareme = sum(p for _, p in criteres)
    assert somme_bareme == bareme, f"{cle} : la grille totalise {somme_bareme}, annonce {bareme}"
    print(f"\n{cle}  →  {total}/{bareme}")
    for d in detail: print("   ", d)
    cumul[cle.split()[0]] += total
print("\n=== Totaux de mission ===")
for m in ('PORT-ATL-01','PORT-ATL-02'):
    redige = cumul[m]; redige_max = 14 if m=='PORT-ATL-01' else 12
    print(f"{m} : automatique {auto[m]}/{auto[m]} (hypothese tout juste) + redige {redige}/{redige_max} = {auto[m]+redige}/20")
print("\n=== Controles ===")
for cle,(criteres,bareme) in GRILLES.items():
    maxi,_ = note(criteres, ['A']*len(criteres)); mini,_ = note(criteres, ['N']*len(criteres))
    print(f"{cle:26s} min {mini}  max {maxi}  (barème {bareme})  entiers: {all(float(x).is_integer() for x in (maxi,mini))}")
print(f"\nSomme des parts rédigées : PORT-ATL-01 7+7=14 sur 20 avec 6 auto ; PORT-ATL-02 6+6=12 sur 20 avec 8 auto")
