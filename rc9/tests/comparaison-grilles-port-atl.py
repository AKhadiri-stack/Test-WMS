# -*- coding: utf-8 -*-
"""Comparaison grille actuelle / grille proposee, a REPONSES IDENTIQUES.
Donnees fictives. Rien n'est applique : ce script sert a decider."""

# Paliers : atteint / partiellement atteint / non atteint.
# Un critere a 1 point est tout ou rien : a ce poids, « partiellement atteint » ne peut pas
# valoir le point entier, sans quoi un defaut leger ne couterait rien (defaut mesure sur la copie A).
PALIERS_ACTUELS  = {3:(3,2,0), 2:(2,1,0), 1:(1,1,0)}
# Critere de forme a 1 point : trois niveaux, avec un demi-point intermediaire.
#   utilisable = 1  ·  comprehensible mais a ameliorer = 0,5  ·  inutilisable = 0
PALIERS_PROPOSES = {3:(3,2,0), 2:(2,1,0), 1:(1,0.5,0)}
PALIERS = PALIERS_ACTUELS

ACTUELLE = {
 'reserve':    {'bareme':7, 'criteres':[
    ('Faits exacts','fond',3,'elements',['faits R1','faits R2','aucun element omis']),
    ('Deux reserves distinctes','fond',2,'palier',None),
    ('Formulation professionnelle','forme',2,'palier',None)]},
 'v4_cloture': {'bareme':7, 'criteres':[
    ('Operations restituees','fond',3,'palier',None),
    ('Anomalies signalees','fond',2,'elements',['anomalie 1','anomalie 2']),
    ('Lisible et utile','forme',2,'palier',None)]},
 'message':    {'bareme':6, 'criteres':[
    ('Information complete','fond',2,'elements',['faits necessaires','date ou delai']),
    ('Demande explicite','fond',2,'palier',None),
    ('Ton et concision','forme',2,'palier',None)]},
 'v4_avis':    {'bareme':6, 'criteres':[
    ('Elements exacts','fond',3,'elements',['reference','quantite','date']),
    ('Conditions reprises','fond',2,'elements',['delai ou date','lieu ou conditions']),
    ('Forme de confirmation','forme',1,'palier',None)]},
}

PROPOSEE = {
 'reserve':    {'bareme':7, 'criteres':[
    ('Faits exacts','fond',4,'elements',['faits R1','faits R2','aucun element omis','livraison correctement designee']),
    ('Deux reserves distinctes','fond',2,'palier',None),
    ('Formulation professionnelle','forme',1,'palier',None)]},
 'v4_cloture': {'bareme':7, 'criteres':[
    ('Operations restituees','fond',3,'palier',None),
    ('Anomalies signalees','fond',3,'elements',['anomalie 1','anomalie 2','anomalie 3']),
    ('Lisible et utile','forme',1,'palier',None)]},
 'message':    {'bareme':6, 'criteres':[
    ('Information complete','fond',3,'elements',['faits necessaires','date ou delai','consequence pour le responsable']),
    ('Demande explicite','fond',2,'palier',None),
    ('Ton et concision','forme',1,'palier',None)]},
 'v4_avis':    {'bareme':6, 'criteres':[
    ('Elements exacts','fond',3,'elements',['reference','quantite','date']),
    ('Conditions reprises','fond',2,'elements',['delai ou date','lieu ou conditions']),
    ('Forme de confirmation','forme',1,'palier',None)]},
}

ESSENTIELS = {'Faits exacts','Anomalies signalees','Information complete','Elements exacts'}

# Reponses par DONNEE NOMMEE : identiques dans les deux grilles.
# Les donnees que seule la grille proposee contient heritent du profil de la copie,
# ce qui est indique explicitement dans le compte rendu.
COPIES = {
 'A — erreur mineure de forme': {
   'reserve':    {'Faits exacts':{'faits R1':'A','faits R2':'A','aucun element omis':'A','livraison correctement designee':'A'},
                  'Deux reserves distinctes':'A','Formulation professionnelle':'P'},
   'v4_cloture': {'Operations restituees':'A',
                  'Anomalies signalees':{'anomalie 1':'A','anomalie 2':'A','anomalie 3':'A'},
                  'Lisible et utile':'P'},
   'message':    {'Information complete':{'faits necessaires':'A','date ou delai':'A','consequence pour le responsable':'A'},
                  'Demande explicite':'A','Ton et concision':'P'},
   'v4_avis':    {'Elements exacts':{'reference':'A','quantite':'A','date':'A'},
                  'Conditions reprises':{'delai ou date':'A','lieu ou conditions':'A'},
                  'Forme de confirmation':'P'}},
 'B — une donnee essentielle fausse par redaction': {
   'reserve':    {'Faits exacts':{'faits R1':'N','faits R2':'A','aucun element omis':'A','livraison correctement designee':'A'},
                  'Deux reserves distinctes':'A','Formulation professionnelle':'A'},
   'v4_cloture': {'Operations restituees':'A',
                  'Anomalies signalees':{'anomalie 1':'N','anomalie 2':'N','anomalie 3':'N'},
                  'Lisible et utile':'A'},
   'message':    {'Information complete':{'faits necessaires':'N','date ou delai':'A','consequence pour le responsable':'A'},
                  'Demande explicite':'A','Ton et concision':'A'},
   'v4_avis':    {'Elements exacts':{'reference':'A','quantite':'N','date':'A'},
                  'Conditions reprises':{'delai ou date':'A','lieu ou conditions':'A'},
                  'Forme de confirmation':'A'}},
 'C — reponse partiellement complete': {
   'reserve':    {'Faits exacts':{'faits R1':'A','faits R2':'N','aucun element omis':'N','livraison correctement designee':'A'},
                  'Deux reserves distinctes':'P','Formulation professionnelle':'P'},
   'v4_cloture': {'Operations restituees':'P',
                  'Anomalies signalees':{'anomalie 1':'A','anomalie 2':'N','anomalie 3':'N'},
                  'Lisible et utile':'A'},
   'message':    {'Information complete':{'faits necessaires':'A','date ou delai':'N','consequence pour le responsable':'N'},
                  'Demande explicite':'P','Ton et concision':'A'},
   'v4_avis':    {'Elements exacts':{'reference':'A','quantite':'A','date':'N'},
                  'Conditions reprises':{'delai ou date':'A','lieu ou conditions':'N'},
                  'Forme de confirmation':'A'}},
 'D — donnees essentielles fausses, reste juste': {
   'reserve':    {'Faits exacts':{'faits R1':'N','faits R2':'N','aucun element omis':'N','livraison correctement designee':'N'},
                  'Deux reserves distinctes':'A','Formulation professionnelle':'A'},
   'v4_cloture': {'Operations restituees':'A',
                  'Anomalies signalees':{'anomalie 1':'N','anomalie 2':'N','anomalie 3':'N'},
                  'Lisible et utile':'A'},
   'message':    {'Information complete':{'faits necessaires':'N','date ou delai':'N','consequence pour le responsable':'N'},
                  'Demande explicite':'A','Ton et concision':'A'},
   'v4_avis':    {'Elements exacts':{'reference':'N','quantite':'N','date':'N'},
                  'Conditions reprises':{'delai ou date':'A','lieu ou conditions':'A'},
                  'Forme de confirmation':'A'}},
 'E — fond juste, forme negligee': {
   'reserve':    {'Faits exacts':{'faits R1':'A','faits R2':'A','aucun element omis':'A','livraison correctement designee':'A'},
                  'Deux reserves distinctes':'P','Formulation professionnelle':'N'},
   'v4_cloture': {'Operations restituees':'A',
                  'Anomalies signalees':{'anomalie 1':'A','anomalie 2':'A','anomalie 3':'A'},
                  'Lisible et utile':'N'},
   'message':    {'Information complete':{'faits necessaires':'A','date ou delai':'A','consequence pour le responsable':'A'},
                  'Demande explicite':'P','Ton et concision':'N'},
   'v4_avis':    {'Elements exacts':{'reference':'A','quantite':'A','date':'A'},
                  'Conditions reprises':{'delai ou date':'A','lieu ou conditions':'A'},
                  'Forme de confirmation':'N'}},
}

APPART = {'reserve':'PORT-ATL-01','v4_cloture':'PORT-ATL-01','message':'PORT-ATL-02','v4_avis':'PORT-ATL-02'}
REDIGE_MAX = {'PORT-ATL-01':14, 'PORT-ATL-02':12}

def fmt(x):
    return str(int(x)) if float(x).is_integer() else f"{x:.1f}".replace('.', ',')

def noter(grille, red, reponses):
    g = grille[red]; total = 0; lignes = []; signalements = []
    for nom, nature, pts, mode, elements in g['criteres']:
        rep = reponses[nom]
        if mode == 'elements':
            obtenu = sum(1 for e in elements if rep.get(e) == 'A')
            manquants = [e for e in elements if rep.get(e) != 'A']
            lignes.append((nom, nature, obtenu, pts, ', '.join(manquants) or '—'))
            if nom in ESSENTIELS:
                signalements += [f"{red} · {e}" for e in manquants]
        else:
            table = PALIERS_PROPOSES if grille is PROPOSEE else PALIERS_ACTUELS
            obtenu = {'A':table[pts][0], 'P':table[pts][1], 'N':0}[rep]
            lignes.append((nom, nature, obtenu, pts, {'A':'atteint','P':'partiel','N':'non atteint'}[rep]))
        total += obtenu
    return total, lignes, signalements

for nom_copie, copie in COPIES.items():
    print(f"\n{'='*78}\nCOPIE {nom_copie}\n{'='*78}")
    for red in ('reserve','v4_cloture','message','v4_avis'):
        ta, la, sa = noter(ACTUELLE, red, copie[red])
        tp, lp, sp = noter(PROPOSEE, red, copie[red])
        print(f"\n  {APPART[red]} · {red}   actuelle {fmt(ta)}/{ACTUELLE[red]['bareme']}   proposee {fmt(tp)}/{PROPOSEE[red]['bareme']}")
        print(f"    {'Critere':30s} {'nature':6s} {'actuelle':>9s} {'proposee':>9s}   observation")
        for (n,na,oa,pa,obs), (_,_,op,pp,_) in zip(la, lp):
            marque = '  <-- poids modifie' if pa != pp else ''
            print(f"    {n:30s} {na:6s} {fmt(oa):>5}/{pa:<3} {fmt(op):>5}/{pp:<3}   {obs}{marque}")
    print("\n  --- Totaux ---")
    for m in ('PORT-ATL-01','PORT-ATL-02'):
        ra = sum(noter(ACTUELLE, r, copie[r])[0] for r in APPART if APPART[r]==m)
        rp = sum(noter(PROPOSEE, r, copie[r])[0] for r in APPART if APPART[r]==m)
        auto = 6 if m=='PORT-ATL-01' else 8
        print(f"    {m} : redige actuelle {fmt(ra)}/{REDIGE_MAX[m]} -> {fmt(ra+auto)}/20   |   proposee {fmt(rp)}/{REDIGE_MAX[m]} -> {fmt(rp+auto)}/20")
    sig_a = sum(len(noter(ACTUELLE, r, copie[r])[2]) for r in APPART)
    sig_p = sum(len(noter(PROPOSEE, r, copie[r])[2]) for r in APPART)
    print(f"    Signalements : actuelle {sig_a}  ·  proposee {sig_p}   (le signalement ne modifie aucune note)")

print(f"\n{'='*78}\nPART DU FOND DANS CHAQUE BAREME\n{'='*78}")
for red in ('reserve','v4_cloture','message','v4_avis'):
    for etiq, g in (('actuelle', ACTUELLE), ('proposee', PROPOSEE)):
        fond = sum(p for _,na,p,_,_ in g[red]['criteres'] if na=='fond')
        forme = sum(p for _,na,p,_,_ in g[red]['criteres'] if na=='forme')
        t = g[red]['bareme']
        print(f"  {red:12s} {etiq:9s} fond {fond}/{t} = {100*fond//t:3d}%   forme {forme}/{t} = {100*forme//t:2d}%")
