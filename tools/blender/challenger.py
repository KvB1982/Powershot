# Powershot – die Anlage für Challenger-Turniere, gebaut mit Blender.
#
# Challenger-Turniere finden in echt oft bei einem Tennisclub statt. Für eine Woche werden dort Tribünen aus Stahlrohr
# aufgebaut, dazu weiße Zelte, Imbisswagen, Fahnen und eine Kabine für den Fernseh-Reporter. Genau das steht hier.
# Der Ort ist erfunden, er zeigt kein bestimmtes Turnier.
#
#   1. ohne Fenster:  python challenger.py <ziel.glb>      (braucht "pip install bpy" und bausteine.py im selben Ordner)
#   2. in Blender:    Reiter "Scripting" → Datei öffnen → ausführen. Es entsteht eine eigene Szene "Challenger".
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bausteine import *

F.update(blech='dfe3e6', rost='aeb4b9', rohr='8a9299', stufe='c2c6c9', zelt='fbfaf6', zelt2='e9e7df', kabine='e8ecef', orange='e8893a')

# ---------- Boden: rund um den Platz Kies und Platten, weiter außen Wiese ----------
WEIT = 44
def boden(p):
    x, z = abs(p.x), p.z
    if x < 22 and -39 < z < 28: return 'weg'
    if p.x < 0 and -34 < z < 22 and 27.5 < x < 33: return 'weg'                 # Gasse zwischen den Zelten
    if p.x < 0 and abs(z - 1) < 1.8 and x < 40: return 'weg'
    w = math.sin(p.x * .21 + z * .13) + math.sin(z * .33 - p.x * .08)
    return 'gras2' if w > .35 else 'gras'
for s in (-1, 1): a, b = (-22, -RX) if s < 0 else (RX, 22); wiese(a, b, -28, 28, 1.0, boden)
wiese(-RX, RX, -28, -RZ, 1.0, boden); wiese(-RX, RX, RZ, 28, 1.2, boden); wiese(-22, 22, -42, -28, 1.4, boden)
for s in (-1, 1): a, b = (-WEIT, -22) if s < 0 else (22, WEIT); wiese(a, b, -42, 34, 1.9, boden)
wiese(-22, 22, 28, 34, 2.4, boden); wiese(-WEIT, WEIT, -52, -42, 2.6, boden)

# ---------- Tribünen aus Stahlrohr ----------
# "laengs": an den langen Seiten (die Reihen laufen in z-Richtung), sonst hinter den Grundlinien. s = welche Seite (-1 / 1)
REIHE, STEIG, UNTEN = .82, .4, .95                                    # Tiefe einer Reihe, Stufe nach oben, Höhe der ersten Reihe
def tribuene(laengs, s, halb, reihen):
    vorn = (RX if laengs else RZ) + 1.25
    def k(u, h, d, bu, ho, bd, farbe, teil=A, **w):                   # Kiste: u = entlang der Reihe, d = Abstand nach hinten
        if laengs: teil.kiste(s * (vorn + d), h, u, bd, ho, bu, farbe, **w)
        else: teil.kiste(u, h, s * (vorn + d), bu, ho, bd, farbe, **w)
    def st(u0, h0, d0, u1, h1, d1, dick, farbe):
        if laengs: A.stab((s * (vorn + d0), h0, u0), (s * (vorn + d1), h1, u1), dick, farbe)
        else: A.stab((u0, h0, s * (vorn + d0)), (u1, h1, s * (vorn + d1)), dick, farbe)
    tief = reihen * REIHE; oben = UNTEN + (reihen - 1) * STEIG
    gaenge = [0] if halb < 11 else [-halb * .5, halb * .5]; breit = 1.15
    for r in range(reihen):
        h, d = UNTEN + r * STEIG, (r + .5) * REIHE
        k(0, h - .07, d, 2 * halb, .07, REIHE, 'stufe', m=1.3, unten=True)
        if r: k(0, h - STEIG, r * REIHE, 2 * halb, STEIG - .07, .03, 'rost', m=2.2)
        for g in gaenge:                                              # Treppe: eine halbe Stufe und eine gelbe Kante
            k(g, h - .07 + .075, d - REIHE / 2 + .06, breit, .02, .07, 'gelb')
            if r < reihen - 1: k(g, h, d + REIHE * .28, breit, STEIG / 2, REIHE * .42, 'stufe')
        n = round(2 * halb / .56)
        for i in range(n):
            u = -halb + (i + .5) * 2 * halb / n
            if min(abs(u - g) for g in gaenge) < breit / 2 + .22: continue
            x, z, nx, nz = (s * (vorn + d), u, -s, 0) if laengs else (u, s * (vorn + d), 0, -s)
            plaetze.append([round(x, 2), round(h + .14, 2), round(z, 2), nx, nz])
    # Vorderwand mit Stoff in der Turnierfarbe und Geländer
    k(0, .12, -.05, 2 * halb, UNTEN - .2, .05, 'ffffff', T, m=1.4)
    for h in (UNTEN + .42, UNTEN + .8): st(-halb, h, -.03, halb, h, -.03, .045, 'blech')
    n = round(halb)                                                   # alle zwei Meter ein Rahmen aus Rohren
    for i in range(n + 1):
        u = -halb + i * 2 * halb / n
        st(u, UNTEN - .1, -.03, u, UNTEN + .8, -.03, .045, 'blech')
        for r in range(0, reihen + 1, 2): st(u, 0, r * REIHE, u, UNTEN - .1 + max(0, r - 1) * STEIG, r * REIHE, .06, 'rohr')
        st(u, 0, tief, u, oben + 1.15, tief, .06, 'rohr')
        st(u, .15, .1, u, oben - .15, tief - .05, .045, 'rohr'); st(u, .15, tief, u, UNTEN - .15, .4, .045, 'rohr')
        if i < n and i % 2 == 0: st(u, .1, tief, u + 2 * halb / n, oben - .1, tief, .045, 'rohr')
    for h in (.12, oben * .5): st(-halb, h, tief, halb, h, tief, .045, 'rohr')
    # Rückwand: Stoffbahnen, dazwischen kann man hindurchschauen
    for h in (oben + .55, oben + 1.12): st(-halb, h, tief, halb, h, tief, .045, 'blech')
    m = round(2 * halb / 2.6)
    for i in range(m):
        if i % 3 != 1: k(-halb + (i + .5) * 2 * halb / m, oben - .05, tief + .04, 2 * halb / m - .12, 1.1, .03, 'ffffff', T, m=1.4)
    for e in (-1, 1):                                                 # Geländer an den Enden, folgt den Stufen
        for ho in (.5, 1.0): st(e * halb, UNTEN + ho - .05, 0, e * halb, oben + ho, tief, .045, 'blech')
        for r in range(reihen): st(e * halb, UNTEN + r * STEIG - .1, (r + .5) * REIHE, e * halb, UNTEN + r * STEIG + 1.05, (r + .5) * REIHE, .04, 'blech')
for s in (-1, 1): tribuene(True, s, 16, 8)
tribuene(False, -1, 9, 5); tribuene(False, 1, 9, 5)
SCHALEN = len(plaetze)                                                # bis hierher bekommt jeder Platz im Spiel eine Sitzschale

# ---------- Weiße Zelte mit spitzem Dach ----------
def zelt(x, z, b=5, offen=1, farbe=True):
    B = b / 2; tr, sp = 2.45, 5.1
    for i in (-1, 1):
        for j in (-1, 1): A.kiste(x + i * (B - .08), 0, z + j * (B - .08), .11, tr, .11, 'blech')
    ecken = [(x - B - .1, z + B + .1), (x + B + .1, z + B + .1), (x + B + .1, z - B - .1), (x - B - .1, z - B - .1)]
    n = 6                                                             # das Tuch hängt durch: unten flach, oben steil
    p = lambda q, r, h: (x + (q[0] - x) * (1 - r), h, z + (q[1] - z) * (1 - r))
    for e in range(4):
        (ax, az), (bx, bz) = ecken[e], ecken[(e + 1) % 4]
        for i in range(n):
            u, w = i / n, (i + 1) / n
            hu, hw = tr + (sp - tr) * u ** 1.6, tr + (sp - tr) * w ** 1.6
            q = [p((ax, az), u, hu), p((bx, bz), u, hu), p((bx, bz), w, hw), p((ax, az), w, hw)] if i < n - 1 else [p((ax, az), u, hu), p((bx, bz), u, hu), (x, sp, z)]
            fa = 'zelt' if e % 2 == 0 else 'zelt2'
            A.flaeche(q, fa, .01); A.flaeche(q[::-1], 'zelt2', .01)
        t = T if farbe else A; f = 'ffffff' if farbe else 'zelt'      # Blende unten am Dach
        q = [(ax, tr - .32, az), (bx, tr - .32, bz), (bx, tr, bz), (ax, tr, az)]; t.flaeche(q, f, 0); t.flaeche(q[::-1], f, 0)
    A.rolle(x, sp - .15, z, .05, .03, .7, 'blech', 6)
    if offen != 0:                                                    # Rückwand; offen = 1: offen nach +x, -1: nach -x, 2: nach +z
        if offen == 2: A.kiste(x, 0, z - B + .06, b - .2, tr, .03, 'zelt2', m=1.3)
        else: A.kiste(x - offen * (B - .06), 0, z, .03, tr, b - .2, 'zelt2', m=1.3)
def theke(x, z, dreh, farbe, waren):                                  # Verkaufstisch mit bunten Sachen
    A.kiste(x, 0, z, 3.4, .95, .7, 'ffffff', dreh, m=1.2) if farbe is None else T.kiste(x, 0, z, 3.4, .95, .7, 'ffffff', dreh, m=1.2)
    c, s = math.cos(dreh), math.sin(dreh)
    A.kiste(x, .95, z, 3.55, .05, .85, 'holz', dreh)
    for i in range(9):
        d = -1.5 + i * .375; e = wuerfel.uniform(-.18, .18); A.kiste(x + d * c + e * s, 1.0, z - d * s + e * c, .24, wuerfel.uniform(.1, .34), .2, wuerfel.choice(waren), dreh + wuerfel.uniform(-.3, .3))

# hinter der fernen Tribüne: das Zelt für Ehrengäste, eine Reihe Zelte
for i in range(5): zelt((i - 2) * 6.2, -34.2, 5.4, 2)
for i in range(5):
    if i != 2: theke((i - 2) * 6.2, -33, 0, 1 if i % 2 else None, ['rot', 'blau', 'gelb', 'weiss', 'orange'])
# links: Fan-Dorf mit zwei Zeltreihen und Tischen dazwischen
for i in range(5):
    if i == 2: continue
    zelt(-25.6, -16 + i * 8.4, 4.8, -1); zelt(-36.0, -16 + i * 8.4, 4.8, 1, i % 2 == 0)
    theke(-26.8, -16 + i * 8.4, math.pi / 2, None if i % 2 else 1, ['gelb', 'rot', 'weiss', 'blau']); theke(-34.8, -16 + i * 8.4, -math.pi / 2, 1 if i % 2 else None, ['orange', 'gelb', 'laub2', 'weiss'])
for z in (-9.5, -4.5, 6, 11): tisch(-30.6, z, True, -.16)
# kleiner Kinderplatz am Ende der Gasse
P.tuch((-34.6, .015, 29.5), (8, 0, 0), (0, 0, -5.5), 'ffffff', 1.4, .01)
for x0, z0, b, t in ((-30.6, 29.3, 8, .07), (-30.6, 24.2, 8, .07), (-34.5, 26.75, .07, 5.2), (-26.7, 26.75, .07, 5.2)): A.kiste(x0, 0, z0, b, .03, t, 'weiss')
A.kiste(-30.6, .55, 26.75, .04, .07, 5.6, 'weiss')
for i in range(28): A.kiste(-30.6, .06, 24.05 + i * .2, .012, .5, .012, 'dunkel')
for z in (24, 29.5): A.rolle(-30.6, 0, z, .05, .05, .62, 'gelb')

# ---------- Imbisswagen an den fernen Ecken ----------
def imbiss(x, z, farbe):
    for dx in (-1.2, 1.2): A.rolle(x + dx, .0, z + .95, .32, .32, .02, 'dunkel'); A.kiste(x + dx, 0, z, .62, .62, 1.9, 'dunkel')
    A.kiste(x, .5, z, 4.2, .75, 2.1, farbe, m=.9, unten=True); A.kiste(x, 1.25, z - .1, 4.2, 1.45, 1.9, 'zelt', m=.9, oben='blech')
    A.kiste(x - .3, 1.4, z + .87, 2.9, .95, .04, 'dunkel')              # offene Klappe, dahinter dunkel
    L.flaeche([(x - 1.7, 2.12, z + .9), (x + 1.1, 2.12, z + .9), (x + 1.1, 2.28, z + .9), (x - 1.7, 2.28, z + .9)], 'ffffff', 0)
    A.kiste(x - .3, 1.3, z + 1.1, 3.0, .06, .5, 'holz')
    for i in range(6): A.kiste(x - 1.5 + i * .45, 1.36, z + 1.1, .13, .2, .13, wuerfel.choice(['rot', 'gelb', 'weiss', 'orange']))
    for i in range(7):                                                # gestreiftes Vordach
        a = x - 1.9 + i * .46; t = T if i % 2 == 0 else A
        q = [(a, 2.32, z + 2.0), (a + .46, 2.32, z + 2.0), (a + .46, 2.72, z + .85), (a, 2.72, z + .85)]
        t.flaeche(q, 'ffffff' if i % 2 == 0 else 'zelt', 0); t.flaeche(q[::-1], 'ffffff' if i % 2 == 0 else 'zelt', 0)
    A.rolle(x + 1.6, 2.7, z - .3, .14, .14, .5, 'alu2', 8); A.kiste(x + 1.65, 1.5, z + .87, .55, .8, .05, 'tafel')
imbiss(-15.6, -25, 'rot'); imbiss(15.6, -25, 'blau')
for s in (-1, 1): tisch(s * 14.2, -21.9, False, -.16); tisch(s * 17.4, -21.7, False, -.16)

# ---------- Kabine für Reporter: zwei Container übereinander, oben große Fenster zum Platz ----------
def kabine(x, z):
    v = z + 1.2
    for h, f in ((0, 'rost'), (2.6, 'kabine')):
        A.kiste(x, h, z, 6.4, 2.5, 2.4, f, m=.8, unten=True)
        for i in range(14): A.kiste(x - 3.05 + i * .47, h + .12, z - 1.22, .1, 2.2, .05, 'alu2')
        for s in (-1, 1): A.kiste(x + s * 3.18, h, v, .1, 2.5, .08, 'alu2')
    L.flaeche([(x - 2.9, 3.4, v + .03), (x + 2.9, 3.4, v + .03), (x + 2.9, 4.65, v + .03), (x - 2.9, 4.65, v + .03)], 'ffffff', 0)
    for i in range(5): A.kiste(x - 2.9 + i * 1.45, 3.4, v + .05, .07, 1.25, .05, 'rahmen')
    T.kiste(x, 2.62, v + .04, 6.2, .68, .04, 'ffffff', m=1.2)
    A.kiste(x, 5.1, z, 6.7, .1, 2.7, 'blech')
    for dx in (-3.2, 0, 3.2): A.stab((x + dx, 5.2, v), (x + dx, 6.1, v), .04, 'blech'); A.stab((x + dx, 5.2, z - 1.2), (x + dx, 6.1, z - 1.2), .04, 'blech')
    for zz in (v, z - 1.2): A.stab((x - 3.2, 6.08, zz), (x + 3.2, 6.08, zz), .045, 'blech')
    # Fernsehkamera auf dem Dach, unter einem Schirm
    A.stab((x - 1.4, 5.2, z + .5), (x - 1.4, 6.5, z + .5), .09, 'dunkel'); A.kiste(x - 1.4, 6.5, z + .45, .3, .32, .7, 'dunkel')
    for i in range(12): A.kiste(x + 3.55 + .04, .2 + i * .22, z + 1.4 - i * .24, .7, .05, .24, 'stufe', unten=True)     # Treppe an der Seite
kabine(-5.2, -28.0)

# ---------- Fahnen ----------
def fahne(x, z, h, art, wind):
    A.rolle(x, 0, z, .05, .035, h, 'blech', 6); n = 6; vor = None
    for i in range(n + 1):
        k = i / n; p = (x + .04 + k * 1.7 * wind, h - .15 - k * .12, z + math.sin(k * 6 + x) * .17 * k)
        if vor:
            t, f = (T, 'ffffff') if art == 'T' else (A, art)
            q = [(vor[0], vor[1] - 1.05, vor[2]), (p[0], p[1] - 1.05, p[2]), p, vor]; t.flaeche(q, f, .02); t.flaeche(q[::-1], f, .02)
        vor = p
for i, f in enumerate(('T', 'weiss', 'gelb', 'T', 'weiss', 'orange', 'T')): fahne(-12.6 + i * 1.0 + (17 if i > 2 else 0), -30.2, 7.6, f, 1)
for z in (-20, 20): fahne(-23.4, z, 7, 'T', -1); fahne(23.4, z, 7, 'gelb' if z < 0 else 'weiss', 1)

# ---------- Eingänge an den nahen Ecken: Bogen mit Stoff, Kasse, Absperrgitter ----------
for s in (-1, 1):
    x = s * 15.8
    for dx in (-2, 2): A.kiste(x + dx, 0, 23.5, .3, 3.2, .3, 'alu2')
    T.kiste(x, 2.7, 23.5, 4.5, .8, .24, 'ffffff', m=1.2, unten=True)
    for i in range(3):
        gx, gz = x + (i - 1) * 2.3, 26.2
        for h in (.12, 1.05): A.stab((gx - 1.05, h, gz), (gx + 1.05, h, gz), .04, 'blech')
        for j in range(10): A.stab((gx - 1.05 + j * .2333, .12, gz), (gx - 1.05 + j * .2333, 1.05, gz), .02, 'blech')

# ---------- Rechts: Trainingsplatz mit Zaun ----------
nx = 32.2
nebenplatz(nx)
for z in (-17, 17): zaun(nx - 7.4, z, nx + 7.4, z)
zaun(nx + 7.4, -17, nx + 7.4, 17); zaun(nx - 7.4, -17, nx - 7.4, -3); zaun(nx - 7.4, 3, nx - 7.4, 17)
for z in (-2, 2): A.kiste(nx - 6.6, .42, z, .42, .06, 1.6, 'holz'); A.kiste(nx - 6.6, 0, z, .3, .42, 1.3, 'dunkel')
A.kiste(nx - 5.8, .62, -9, .5, .35, .5, 'alu2', oben='gelb')
for dx in (-.2, .2):
    for dz in (-.2, .2): A.kiste(nx - 5.8 + dx, 0, -9 + dz, .03, .62, .03, 'alu2')

# ---------- Hecke ringsum, Pflanzkübel, Papierkörbe ----------
hecke(-42, -41.5, 42, -41.5, 2.3, 1.4); hecke(-42.5, -41, -42.5, 33, 2.2, 1.4); hecke(42.5, -41, 42.5, 33, 2.2, 1.4); hecke(-42, 33.2, 42, 33.2, 2.2, 1.4)
for s in (-1, 1):
    for z in (-18.6, 18.6):
        A.kiste(s * 12.1, 0, z, .9, .5, .9, 'zelt2', oben='stamm'); H.weich(s * 12.1, .85, z, .5, ['f0f0f0', 'ffffff', '909090'], 2, .95, .09)
    for z in (-12, 0, 12): A.rolle(s * 20.6, 0, z, .22, .26, .8, 'tuer', 10)

# ---------- Bäume: nur die Stellen [x, z, Größe], die Bäume selbst stellt das Spiel auf ----------
STELLEN = [(-19.5, -31.5, 1.15), (19.8, -31, 1.2), (-9, -46, 1.5), (3, -46.5, 1.4), (13, -45.5, 1.5), (-21, -45.5, 1.5), (24, -46, 1.45), (-33, -45, 1.4), (35, -45, 1.5),
           (-23.2, -26.5, 1.0), (24, -26, 1.05), (-39.5, -28, 1.3), (39.5, -26, 1.3), (-40, -8, 1.2), (-40, 8.5, 1.15), (-39.8, 24, 1.3), (23, 27, 1.2), (34, 27.5, 1.3), (-23.4, 26.5, 1.15), (0, 31, 1.2), (-11, 30.8, 1.1), (12, 30.8, 1.15), (-30.6, -27, 1.2), (31, -28, 1.25)]

fertig('Challenger', STELLEN, dict(schalen=SCHALEN))
