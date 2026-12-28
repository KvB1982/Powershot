# Powershot – die Vereinsanlage rund um den Platz bei ganz kleinen Turnieren (ITF, Liga), gebaut mit Blender.
#
# Dieses Programm läuft IN Blender und braucht die Datei bausteine.py im selben Ordner.
# Es gibt drei Vereinsheime: ziegel (rotes Ziegeldach), sued (weißes Haus mit Bögen am Mittelmeer), holz (Berghütte mit Balkon).
#   1. ohne Fenster:  python vereinsanlage.py <ziel.glb> [ziegel|sued|holz]      (braucht "pip install bpy")
#   2. in Blender:    Reiter "Scripting" → Datei öffnen → ausführen. Es entsteht eine eigene Szene "Vereinsanlage".
#
# x = seitlich, h = hoch, z = längs (z < 0 ist die ferne Seite, dort steht das Vereinsheim), alles in Metern.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bausteine import *

ART = next((a for a in sys.argv[1:] if a in ('ziegel', 'sued', 'holz')), 'ziegel')

# ---------- Wiese und Wege (mit Loch, wo der Platz liegt) ----------
def boden(p):
    x, z = p.x, p.z
    if -31.5 < z < -RZ and abs(x) < 14: return 'weg'                             # Terrasse und Weg vor dem Vereinsheim
    if RX < abs(x) < RX + 1.9 and abs(z) < 21.5: return 'weg'                     # Wege neben dem Platz
    if 13.5 < abs(x) < 15.2 and z < -19: return 'weg'
    w = math.sin(x * .21 + z * .13) + math.sin(z * .33 - x * .08)
    return 'gras2' if w > .35 else 'gras'
wiese(-RX - 1.9, -RX, -21, 21, .95, boden); wiese(RX, RX + 1.9, -21, 21, .95, boden)
wiese(-14, 14, -33, -21, 1.0, boden); wiese(-RX, RX, -21, -RZ, 1.05, boden)
wiese(-RX - 1.9, RX + 1.9, 21, 33, 1.6, boden); wiese(-RX, RX, RZ, 21, 1.5, boden)
for s in (-1, 1):
    a, b = (-34, -RX - 1.9) if s < 0 else (RX + 1.9, 34)
    wiese(a, b, -21, 33, 1.7, boden)
    a, b = (-34, -14) if s < 0 else (14, 34)
    wiese(a, b, -33, -21, 1.7, boden)
wiese(-34, 34, -46, -33, 2.2, boden)

# ---------- Vereinsheim (hinter der fernen Grundlinie) ----------
def heim(x, z, b, t):
    v = z + t / 2                                                   # Vorderwand
    A.kiste(x, 0, z, b + .3, .35, t + .3, 'sockel', m=1.1)
    A.kiste(x, .35, z, b, 2.75, t, 'putz', m=.8)
    A.kiste(x, 2.1, v + .03, b + .02, 1.0, .06, 'holz', m=.8)       # Holzverschalung oben
    for i in range(int(b / .5)): A.kiste(x - b / 2 + .25 + i * .5, 2.1, v + .07, .03, 1.0, .03, 'holz2')
    ueber, hoch = .9, 2.3                                           # Satteldach mit Ziegelreihen
    n = 9
    for s in (-1, 1):
        T2 = t / 2 + ueber
        for i in range(n):
            y0, y1 = 3.0 + hoch * i / n, 3.0 + hoch * (i + 1) / n
            z0, z1 = z + s * T2 * (1 - i / n), z + s * T2 * (1 - (i + 1) / n)
            m = max(1, round(b / 1.6)); d = (b + 1.4) / m
            for k in range(m):
                xa = x - (b + 1.4) / 2 + k * d
                q = [(xa, y0 + .07, z0), (xa + d, y0 + .07, z0), (xa + d, y1 + .02, z1), (xa, y1 + .02, z1)]
                A.flaeche(q if s > 0 else q[::-1], 'dach' if (i + k) % 3 else 'dach2', .08)
            r = [(x - (b + 1.4) / 2, y0, z0), (x + (b + 1.4) / 2, y0, z0), (x + (b + 1.4) / 2, y0 + .07, z0), (x - (b + 1.4) / 2, y0 + .07, z0)]
            A.flaeche(r if s > 0 else r[::-1], 'dach2')
        # Unterseite vom Dach
        q = [(x - b / 2 - .7, 2.98, z + s * T2), (x - b / 2 - .7, 3.02 + hoch, z), (x + b / 2 + .7, 3.02 + hoch, z), (x + b / 2 + .7, 2.98, z + s * T2)]
        A.flaeche(q if s > 0 else q[::-1], 'holz2')
        g = x + s * b / 2                                           # Giebel
        q = [(g, 3.0, z + t / 2), (g, 3.0, z - t / 2), (g, 3.0 + hoch * t / (t + 2 * ueber), z)]
        A.flaeche(q if s > 0 else q[::-1], 'putz')
    A.kiste(x, 3.0 + hoch - .02, z, b + 1.45, .13, .3, 'dach2')
    A.kiste(x + b * .3, 4.3, z - .8, .7, 1.7, .7, 'sockel', oben='dunkel')       # Schornstein
    # Fenster und Türen: Rahmen, Glas, Sprossen
    for fx, br, tu in ((-7.6, 1.5, 0), (-5.0, 1.5, 0), (-2.0, 2.2, 1), (1.6, 2.2, 1), (4.7, 1.5, 0), (7.4, 1.5, 0)):
        loch(v, x + fx, .4 if tu else 1.15, br, 1.65 if tu else .95, tu)
    # Schild über der Terrasse und Markise in der Turnierfarbe
    for k in range(12):
        xa = x - 3.6 + k * .6 - .4; g = T if k % 2 == 0 else A
        q = [(xa, 2.35, v + 2.0), (xa + .6, 2.35, v + 2.0), (xa + .6, 2.85, v + .1), (xa, 2.85, v + .1)]
        g.flaeche(q, 'ffffff' if g is T else 'weiss', 0); g.flaeche(q[::-1], 'ffffff' if g is T else 'weiss', 0)
        q = [(xa, 2.12, v + 2.0), (xa + .6, 2.12, v + 2.0), (xa + .6, 2.35, v + 2.0), (xa, 2.35, v + 2.0)]
        g.flaeche(q, 'ffffff' if g is T else 'weiss', 0)

# Satteldach: First quer zum Platz ("x") mit Ziegelreihen. h0 = Höhe der Traufe, hoch = so viel höher ist der First
def ziegeldach(x, z, b, t, h0, hoch, ueber, f1, f2, n=8):
    for s in (-1, 1):
        T2 = t / 2 + ueber; m = max(1, round(b / 1.1)); d = (b + 1.2) / m
        for i in range(n):
            y0, y1 = h0 + hoch * i / n, h0 + hoch * (i + 1) / n; z0, z1 = z + s * T2 * (1 - i / n), z + s * T2 * (1 - (i + 1) / n)
            for k in range(m):
                xa = x - (b + 1.2) / 2 + k * d
                q = [(xa, y0 + .08, z0), (xa + d, y0 + .08, z0), (xa + d, y1 + .02, z1), (xa, y1 + .02, z1)]
                A.flaeche(q if s > 0 else q[::-1], f1 if (i * 3 + k) % 4 else f2, .1)
            r = [(x - (b + 1.2) / 2, y0, z0), (x + (b + 1.2) / 2, y0, z0), (x + (b + 1.2) / 2, y0 + .08, z0), (x - (b + 1.2) / 2, y0 + .08, z0)]
            A.flaeche(r if s > 0 else r[::-1], f2)
        q = [(x - b / 2 - .6, h0 - .02, z + s * T2), (x - b / 2 - .6, h0 + hoch, z), (x + b / 2 + .6, h0 + hoch, z), (x + b / 2 + .6, h0 - .02, z + s * T2)]
        A.flaeche(q if s > 0 else q[::-1], 'holz2')
        g = x + s * b / 2; q = [(g, h0, z + t / 2), (g, h0, z - t / 2), (g, h0 + hoch * t / (t + 2 * ueber), z)]
        A.flaeche(q if s > 0 else q[::-1], 'kalk')
    A.kiste(x, h0 + hoch - .02, z, b + 1.25, .14, .32, f2)

# Haus am Mittelmeer: weiß gekalkt, blaue Fensterläden, davor ein Gang mit Bögen
def heim_sued(x, z, b, t):
    v = z + t / 2; F.update(kalk='f6efe2', laden='3f78a8', terra='c9764a', terra2='b3623a')
    A.kiste(x, 0, z, b + .2, .3, t + .2, 'sockel', m=1.1); A.kiste(x, .3, z, b, 4.7, t, 'kalk', m=.8)
    ziegeldach(x, z, b, t, 4.8, 1.25, .55, 'terra', 'terra2')
    for i in range(5):                                              # oben kleine Fenster mit Läden
        fx = x + (i - 2) * 3.3; loch(v, fx, 3.62, .8, .85)
        for s in (-1, 1): A.kiste(fx + s * .72, 3.58, v + .06, .42, .95, .06, 'laden')
    for i in range(5):                                              # unten Glastüren
        loch(v, x + (i - 2) * 3.3, .3, 1.7, 2.0, True)
    # Bogengang: Zwischen den Pfeilern spannt sich ein Halbkreis
    w = v + 1.65; hs, r, breit, oben, dick = 1.75, 1.35, 3.3, 3.42, .34
    for i in range(6): A.kiste(x + (i - 2.5) * breit, 0, w, .6, hs, dick + .06, 'kalk', m=.5); A.kiste(x + (i - 2.5) * breit, hs - .1, w, .7, .1, dick + .14, 'terra')
    n = 10
    for i in range(5):
        m = x + (i - 2) * breit
        for k in range(n):
            a, c = math.pi * k / n, math.pi * (k + 1) / n
            p, q = (m - r * math.cos(a), hs + r * math.sin(a)), (m - r * math.cos(c), hs + r * math.sin(c))
            for s in (-1, 1):
                e = [(p[0], p[1], w + s * dick / 2), (q[0], q[1], w + s * dick / 2), (q[0], oben, w + s * dick / 2), (p[0], oben, w + s * dick / 2)]
                A.flaeche(e if s > 0 else e[::-1], 'kalk', 0)
            A.flaeche([(p[0], p[1], w - dick / 2), (q[0], q[1], w - dick / 2), (q[0], q[1], w + dick / 2), (p[0], p[1], w + dick / 2)], 'kalk', 0)
    for i in range(6): A.kiste(x + (i - 2.5) * breit, hs, w, .6, oben - hs, dick, 'kalk', m=.6)
    l = 5 * breit + .6
    for k in range(4):                                              # kleines Ziegeldach über dem Gang
        y0, y1, z0, z1 = oben + k * .06, oben + (k + 1) * .06, w + .4 - k * .56, w + .4 - (k + 1) * .56
        for j in range(16):
            xa = x - l / 2 + j * l / 16; A.flaeche([(xa, y0 + .07, z0), (xa + l / 16, y0 + .07, z0), (xa + l / 16, y1 + .02, z1), (xa, y1 + .02, z1)], 'terra' if (k + j) % 3 else 'terra2', .1)
        A.flaeche([(x - l / 2, y0 - .02, z0), (x + l / 2, y0 - .02, z0), (x + l / 2, y0 + .07, z0), (x - l / 2, y0 + .07, z0)], 'terra2')
    A.flaeche([(x - l / 2, oben, w + .4), (x - l / 2, oben, v), (x + l / 2, oben, v), (x + l / 2, oben, w + .4)], 'holz2')
    for s in (-1, 1):                                               # Kletterpflanze mit rosa Blüten an den Ecken
        for i in range(110):
            h = wuerfel.uniform(.2, 3.9); A.knubbel(x + s * (8.35 + wuerfel.uniform(-.35, .5)) - s * max(0, h - 2.9) * wuerfel.uniform(0, 2.2), h, w + .22 + wuerfel.uniform(-.05, .2), wuerfel.uniform(.1, .2), ['d0569a', 'e58abf', 'laub'] if wuerfel.random() < .62 else ['laub2', 'laub2', 'laub'], 1)
    for i in (0, 1, 4, 5):                                          # Tontöpfe
        px = x + (i - 2.5) * breit; A.rolle(px, .16, w + .5, .17, .25, .42, 'terra', 10); A.knubbel(px, .82, w + .5, .32, ['laub', 'laub2', 'laub3'], 2)

# Berghütte: unten Stein, oben Holz, breites Dach mit dem Giebel zum Platz, Balkon mit Blumen
def heim_holz(x, z, b, t):
    v = z + t / 2; F.update(stein='b3aca0', stein2='9a9388', bohle='8f5f38', bohle2='7a4e2c', schindel='6a5344', schindel2='58443a')
    nb, h1, h2, stei = 15, 2.75, 5.0, .42
    for i in range(nb):                                             # Mauer aus einzelnen Steinen
        for k in range(6): A.kiste(x - b / 2 + (i + .5) * b / nb + (.12 if k % 2 else -.12) * (0 < i < nb - 1), k * h1 / 6, v - .15, b / nb - .03, h1 / 6 - .03, .34, wuerfel.choice(['stein', 'stein2', 'stein']), m=2)
    A.kiste(x, 0, z - .15, b - .06, h1, t - .3, 'stein2', m=1)
    A.kiste(x, h1, z, b - .06, 2.25, t - .06, 'bohle2')                 # innen dicht, davor die Bretter
    for k in range(9): A.kiste(x, h1 + k * .25, z, b, .235, t, 'bohle' if k % 2 else 'bohle2', m=1.2)
    f = h2 + b / 2 * stei                                           # Firsthöhe
    n = 11
    for k in range(n):                                              # Giebel aus Brettern
        y0, y1 = h2 + (f - h2) * k / n, h2 + (f - h2) * (k + 1) / n; b0, b1 = b / 2 * (1 - k / n), b / 2 * (1 - (k + 1) / n)
        for s in (-1, 1):
            q = [(x - b0, y0, z + s * t / 2), (x + b0, y0, z + s * t / 2), (x + b1, y1, z + s * t / 2), (x - b1, y1, z + s * t / 2)]
            A.flaeche(q if s > 0 else q[::-1], 'bohle' if k % 2 else 'bohle2')
    ue, vo, hi = 1.35, v + 1.75, z - t / 2 - .7                     # Dachüberstand
    zi = 9; zl = 8
    for s in (-1, 1):
        for i in range(zi):
            x0, x1 = (b / 2 + ue) * (1 - i / zi), (b / 2 + ue) * (1 - (i + 1) / zi); y0, y1 = f - x0 * stei + .12, f - x1 * stei + .12
            for k in range(zl):
                za, zb = hi + (vo - hi) * k / zl, hi + (vo - hi) * (k + 1) / zl
                q = [(x + s * x0, y0 + .06, zb), (x + s * x0, y0 + .06, za), (x + s * x1, y1, za), (x + s * x1, y1, zb)]
                A.flaeche(q if s > 0 else q[::-1], 'schindel' if (i + k) % 3 else 'schindel2', .1)
            q = [(x + s * x0, y0 - .02, zb), (x + s * x0, y0 - .02, hi), (x + s * x0, y0 + .06, hi), (x + s * x0, y0 + .06, zb)]
            A.flaeche(q if s > 0 else q[::-1], 'schindel2')
            for zz, um in ((vo, 1), (hi, -1)):                      # Ortgang: heller Rand am Giebel
                q = [(x + s * x0, y0 - .2, zz), (x + s * x1, y1 - .2, zz), (x + s * x1, y1 + .06, zz), (x + s * x0, y0 + .06, zz)]
                A.flaeche(q[::-1] if s * um > 0 else q, 'holz', 0)
            q = [(x + s * x0, y0 - .06, vo), (x + s * x0, y0 - .06, hi), (x + s * x1, y1 - .06, hi), (x + s * x1, y1 - .06, vo)]
            A.flaeche(q[::-1] if s > 0 else q, 'bohle2')
        for px in (b / 2, b / 4): A.kiste(x + s * px, f - px * stei - .16, (v + vo) / 2, .2, .22, vo - v, 'bohle2')     # Balken unter dem Dach
    A.kiste(x, f - .1, (v + vo) / 2, .22, .24, vo - v, 'bohle2')
    A.kiste(x - b * .28, f - 1.6, z - 1, .8, 2.3, .8, 'stein')
    for i in range(4): loch(v, x + (i - 1.5) * 3.2, .35 if i in (1, 2) else 1.0, 1.7 if i in (1, 2) else 1.4, 1.95 if i in (1, 2) else 1.15, i in (1, 2))
    for i in range(4):
        fx = x + (i - 1.5) * 3.1; loch(v, fx, 3.55, 1.1, 1.05)
        for s in (-1, 1): A.kiste(fx + s * .9, 3.5, v + .06, .5, 1.15, .07, 'tuer')
    loch(v, x, 5.75, .9, .8)
    # Balkon über die ganze Breite
    bz = v + .75; A.kiste(x, h1 - .02, bz, b + .3, .14, 1.5, 'bohle2', m=1, unten=True)
    for i in range(int(b / .24)): A.kiste(x - b / 2 + .12 + i * .24, h1 + .16, v + 1.42, .19, .72, .05, 'bohle' if i % 2 else 'holz')
    A.kiste(x, h1 + .88, v + 1.42, b + .3, .1, .16, 'bohle2'); A.kiste(x, h1 + .62, v + 1.6, b - .2, .2, .26, 'bohle2')
    for i in range(int(b / .24)): A.knubbel(x - b / 2 + .2 + i * .24, h1 + .92 + wuerfel.uniform(-.05, .05), v + 1.62, wuerfel.uniform(.15, .21), [wuerfel.choice(['rot', 'rot', 'rosa', 'weiss']), 'laub2', 'laub'], 1)
    for s in (-1, 1): A.kiste(x + s * b / 2, h1 + .16, bz, .06, .8, 1.4, 'bohle')
    for i in range(5): A.kiste(x + (i - 2) * (b / 4 - .05), 0, v + 1.4, .2, h1, .2, 'bohle2')
    # Holzstapel an der Wand
    for i in range(9):
        for k in range(5): A.stab((x + b / 2 + .15, .12 + k * .22, v - .4 - i * .22), (x + b / 2 + .95, .12 + k * .22, v - .4 - i * .22), .19, wuerfel.choice(['holz', 'bohle', 'sand']))

if ART == 'sued': heim_sued(0, -34.4, 17.2, 6.4)
elif ART == 'holz': heim_holz(0, -34.6, 13, 6.4)
else: heim(0, -34.2, 18.5, 6.2)

# ---------- Terrasse: Holzdeck, Tische mit Stühlen und Sonnenschirmen ----------
DIELE = ('d29a72', 'c58b62') if ART == 'sued' else ('holz', 'holz2')      # im Süden Tonfliesen, sonst Holz
for i in range(20): A.kiste(0, 0, -30.9 + i * .26 + .13, 17, .16, .24, DIELE[0 if i % 3 else 1], m=1.4)
for x, z, s in ((-6.6, -28.4, 1), (-3.3, -27.9, 0), (0, -28.4, 1), (3.3, -27.9, 0), (6.6, -28.4, 1)): tisch(x, z, s)
# niedriges Geländer vor dem Deck, mit Lücke für die Stufe
for s in (-1, 1):
    for i in range(7): A.kiste(s * (1.6 + i * 1.12), .16, -25.75, .08, .75, .08, 'holz2')
    A.kiste(s * 4.96, .9, -25.75, 6.85, .07, .14, 'holz'); A.kiste(s * 4.96, .5, -25.75, 6.8, .05, .05, 'holz')
# Lichterkette mit Wimpeln über der Terrasse
for a, b in (((-8.4, -25.8), (0, -25.8)), ((0, -25.8), (8.4, -25.8))):
    vor = None
    for i in range(13):
        k = i / 12; p = Vector((a[0] + (b[0] - a[0]) * k, 3.05 - .55 * (1 - (2 * k - 1) ** 2), a[1]))
        if vor:
            A.stab(vor, p, .02, 'dunkel'); m = (vor + p) / 2; d = (p - vor) * .32; g = [T, A, T, A][i % 4]
            q = [m - d, m + Vector((0, -.32, 0)), m + d]; fa = 'ffffff' if g is T else ['gelb', 'weiss'][i % 2]
            g.flaeche(q, fa, 0); g.flaeche(q[::-1], fa, 0)
        vor = p
for x in (-8.4, 0, 8.4): A.kiste(x, 0, -25.8, .1, 3.1, .1, 'holz2')

# ---------- Zaun und Hecken ----------
hecke(-RX, -20.6, -5.2, -20.6, .95, .75); hecke(5.2, -20.6, RX, -20.6, .95, .75)      # niedrig, damit man die Terrasse sieht
hecke(-33, -39, -10.5, -39, 2.2, 1.3); hecke(10.5, -39, 33, -39, 2.2, 1.3)
hecke(-33, 31, 33, 31, 2.2, 1.3); hecke(-32.5, -38, -32.5, 30, 2.1, 1.3); hecke(32.5, -38, 32.5, 30, 2.1, 1.3)
# Blumenbeete links und rechts vom Durchgang zur Terrasse
for s in (-1, 1):
    A.kiste(s * 3.4, 0, -21.1, 3, .22, .8, 'holz2', oben='stamm')
    for i in range(16): A.knubbel(s * 3.4 + wuerfel.uniform(-1.35, 1.35), .34, -21.1 + wuerfel.uniform(-.28, .28), wuerfel.uniform(.12, .2), [wuerfel.choice(['rot', 'rosa', 'gelb', 'weiss']), wuerfel.choice(['rosa', 'gelb', 'laub2']), 'laub'], 1)

# ---------- Kleine Aluminium-Tribünen an den Längsseiten: drei Reihen Bänke ----------
def tribuene(s, z0, z1):
    x0 = RX + 2.2; mz, lz = (z0 + z1) / 2, z1 - z0
    for r in range(3):
        x, h = x0 + r * .85, .45 + r * .42
        A.kiste(s * x, h, mz, .32, .06, lz, 'alu', m=1.5)                       # Sitzbank
        A.kiste(s * (x + .42), h - .36, mz, .36, .04, lz, 'alu2', m=1.5)         # Trittbrett
        n = round(lz / .62)
        for i in range(n):
            if i % 9 != 4: plaetze.append([round(s * x, 2), round(h - .28, 2), round(z0 + (i + .5) * lz / n, 2), -s, 0])
    k = 0
    while z0 + .2 + k * 2 <= z1:
        z = z0 + .2 + k * 2; k += 1
        A.stab((s * (x0 - .1), 0, z), (s * (x0 + 1.9), 1.3, z), .07, 'alu2'); A.stab((s * (x0 + 1.9), 0, z), (s * (x0 + 2.1), 2.3, z), .07, 'alu2')
        A.stab((s * (x0 + .1), 0, z), (s * (x0 + 1.9), 0.02, z), .06, 'alu2')
    for h in (1.75, 2.25): A.stab((s * (x0 + 2.07), h, z0), (s * (x0 + 2.07), h, z1), .05, 'alu')
for s in (-1, 1):
    tribuene(s, -11.5, -3.2); tribuene(s, 3.2, 11.5)
    # Bank unter dem Baum und Papierkorb zwischen den Tribünen
    A.kiste(s * 13.4, .4, 0, .4, .06, 1.8, 'holz'); A.kiste(s * 13.62, .55, 0, .05, .4, 1.8, 'holz')
    for z in (-.7, .7): A.kiste(s * 13.45, 0, z, .4, .4, .07, 'dunkel')
    A.rolle(s * 13.3, 0, 1.5, .2, .24, .7, 'tuer', 10)

# ---------- Der Nachbarplatz rechts: Belag, Linien, Netz, Zaun mit Sichtschutz ----------
nx = 24.2
nebenplatz(nx)
zaun(nx - 7.4, -17, nx + 7.4, -17); zaun(nx - 7.4, 17, nx + 7.4, 17); zaun(nx + 7.4, -17, nx + 7.4, 17)

# ---------- Links: Spielplatz, Gerätehaus, Fahrräder ----------
def huette(x, z):
    A.kiste(x, 0, z, 3.2, 2.1, 2.6, 'holz', m=.9)
    for i in range(10): A.kiste(x + 1.61, 0, z - 1.17 + i * .26, .03, 2.1, .03, 'holz2')
    A.kiste(x + 1.63, 0, z + .3, .05, 1.8, 1.1, 'tuer')
    for s in (-1, 1):
        q = [(x + 1.9, 2.05, z + s * 1.65), (x + 1.9, 2.95, z), (x - 1.9, 2.95, z), (x - 1.9, 2.05, z + s * 1.65)]
        A.flaeche(q if s > 0 else q[::-1], 'dach2'); A.flaeche(q[::-1] if s > 0 else q, 'holz2')
    for s in (-1, 1):
        q = [(x + s * 1.6, 2.1, z + 1.3), (x + s * 1.6, 2.1, z - 1.3), (x + s * 1.6, 2.85, z)]
        A.flaeche(q if s > 0 else q[::-1], 'holz')
huette(-24, -14)
A.kiste(-22, 0, 4, 5, .12, 5, 'holz2', oben='sand')                                 # Sandkasten
for z in (10, 14): A.stab((-21.2, 0, z), (-22, 2.5, z), .1, 'rot'); A.stab((-22.8, 0, z), (-22, 2.5, z), .1, 'rot')
A.stab((-22, 2.45, 10), (-22, 2.45, 14), .1, 'rot')                                 # Schaukel
for z in (11.2, 12.8):
    for d in (-.2, .2): A.stab((-22, 2.4, z + d), (-22, .55, z + d), .02, 'dunkel')
    A.kiste(-22, .5, z, .22, .05, .5, 'gelb')
for i, f in enumerate(('rot', 'blau', 'gelb', 'tuer', 'rosa')): rad(12.4 + i * .7, -23.5, f)
A.stab((12.0, .45, -23.0), (15.6, .45, -23.0), .05, 'alu2')

# ---------- Platzpflege: Besen, Schlauch, Ballkorb am Zaun ----------
A.stab((-9.6, .05, -20.0), (-9.3, 1.7, -20.25), .04, 'holz'); A.kiste(-9.6, 0, -19.95, 1.6, .12, .1, 'holz2')
A.kiste(9.3, .5, -20.0, .5, .35, .5, 'alu2', oben='gelb')
for dx in (-.2, .2):
    for dz in (-.2, .2): A.kiste(9.3 + dx, 0, -20.0 + dz, .03, .5, .03, 'alu2')

# ---------- Bäume: Hier stehen nur die Stellen [x, z, Größe]. Das Spiel stellt dort seine eigenen Bäume auf
# (Laubbaum, Palme, Pinie … je nach Gegend). Wir malen nur ihren Schatten auf den Boden. ----------
STELLEN = [(-12.6, -24.5, 1.0), (13.9, -27.5, 1.1), (-15.5, -31, 1.25), (17.5, -33, 1.2), (-22, -36, 1.3), (25, -36.5, 1.25), (-6, -42.5, 1.4), (5.5, -43, 1.3), (14, -42, 1.45), (-15, -42.5, 1.4),
           (-28, -26, 1.2), (30, -25, 1.1), (-17.5, -6.5, 1.0), (-18, 7.5, 1.1), (-29, -4, 1.2), (-28.5, 9, 1.0), (-29, 20, 1.2), (-17, 19, 1.1), (-9, 27, 1.2), (4, 28, 1.1), (15.5, 24, 1.2), (27, 25, 1.1), (-13.4, -19, .75)]
# kleine Büsche am Rand
for x, z in ((-11.6, -31.5), (11.4, -31.6), (-10.4, -30.6), (10.5, -30.4), (-26, -12), (-25.8, -16), (-19.3, 1), (-19.4, 6.6), (12.9, 21), (-13, 21.4), (15.6, -18.2), (16.1, 18.4)):
    H.weich(x, .45, z, wuerfel.uniform(.6, .85), ['f0f0f0', 'ffffff', '909090'], 2, .85, .09)

fertig('Vereinsanlage', STELLEN)
