# Powershot – die Vereinsanlage rund um den Platz bei kleinen Turnieren, gebaut mit Blender.
#
# Dieses Programm läuft IN Blender. Es stellt alles aus einfachen Formen zusammen (Vereinsheim mit Terrasse,
# kleine Tribünen, Nachbarplatz, Hecken, Bäume, Zaun), rechnet dann aus, wo es schattig ist
# ("Umgebungs-Verdeckung": in Ecken und unter Tischen ist es dunkler), und malt diesen Schatten in die Farben hinein.
# So sieht es im Spiel gemütlich aus, und das iPad muss dafür nichts rechnen.
#
# Zwei Wege:
#   1. ohne Fenster:  python vereinsanlage.py <ziel.glb>      (braucht "pip install bpy")
#   2. in Blender:    Reiter "Scripting" → Datei öffnen → ausführen. Es entsteht eine eigene Szene "Vereinsanlage".
#
# Maße wie im Spiel: x = seitlich, h = hoch, z = längs (z < 0 ist die ferne Seite, dort steht das Vereinsheim), alles in Metern.
import bpy, math, random, sys
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

RX, RZ = 10.5, 19.5            # so groß ist die Fläche des Platzes im Spiel (js/stadium.js: RUN_X, RUN_Z)
wuerfel = random.Random(7)     # immer derselbe Zufall: jedes Mal kommt dieselbe Anlage heraus

# Farben (so, wie man sie auf dem Bildschirm sieht)
F = dict(gras='5f8f3e', gras2='74a34a', weg='b9ab94', holz='a9794c', holz2='8a5e38', putz='efe6d3', sockel='9d958a',
         dach='a8503a', dach2='8f4231', rahmen='f7f5ee', tuer='3f6b52', alu='c3c8cc', alu2='8d949b', stamm='6d4d33',
         laub='4d8436', laub2='6b9e44', laub3='3b6d30', hecke='3f7034', hecke2='568a40', weiss='f4f2ea', dunkel='30343a',
         palme='6f9a44', rot='c8473a', gelb='e6b93c', blau='3f6fae', rosa='d9789b', tafel='26443a', sand='d8c39a', draht='6f7f78')

def lin(h):                    # Bildschirm-Farbe in die Zahlen umrechnen, mit denen die Grafikkarte rechnet
    if isinstance(h, str):
        c = [int(F.get(h, h)[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    else: c = h
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]

class Teil:                    # sammelt Flächen; am Ende wird daraus EINE Form (das malt die Grafikkarte in einem Schritt)
    def __init__(s, name): s.name, s.p, s.f, s.c = name, [], [], []
    def flaeche(s, punkte, farbe, streu=.03):
        i = len(s.p); s.p += [Vector(q) for q in punkte]; s.f.append(tuple(range(i, i + len(punkte))))
        k = 1 + wuerfel.uniform(-streu, streu); s.c.append([min(1, x * k) for x in lin(farbe)])
    # Viereck mit Raster: a = Ecke, u und v = Kanten; viele kleine Stücke = weicher Schatten
    def tuch(s, a, u, v, farbe, m=1.2, streu=.03):
        a, u, v = Vector(a), Vector(u), Vector(v)
        nu, nv = max(1, round(u.length / m)), max(1, round(v.length / m))
        for i in range(nu):
            for j in range(nv):
                p = a + u * (i / nu) + v * (j / nv)
                s.flaeche([p, p + u / nu, p + u / nu + v / nv, p + v / nv], farbe(p + (u / nu + v / nv) / 2) if callable(farbe) else farbe, streu)
    # Kiste: Mitte x, Unterkante h, Mitte z, Breite, Höhe, Tiefe; dreh = um die Hochachse. unten=False lässt den Boden weg
    def kiste(s, x, h, z, b, ho, t, farbe, dreh=0, m=9, unten=False, oben=None):
        c, si = math.cos(dreh), math.sin(dreh)
        def w(dx, dy, dz): return Vector((x + dx * c + dz * si, h + dy, z - dx * si + dz * c))
        def r(dx, dy, dz): return w(dx, dy, dz) - w(0, 0, 0)
        B, T = b / 2, t / 2
        s.tuch(w(-B, 0, T), r(b, 0, 0), r(0, ho, 0), farbe, m); s.tuch(w(B, 0, -T), r(-b, 0, 0), r(0, ho, 0), farbe, m)
        s.tuch(w(B, 0, T), r(0, 0, -t), r(0, ho, 0), farbe, m); s.tuch(w(-B, 0, -T), r(0, 0, t), r(0, ho, 0), farbe, m)
        s.tuch(w(-B, ho, T), r(b, 0, 0), r(0, 0, -t), oben or farbe, m)
        if unten: s.tuch(w(-B, 0, -T), r(b, 0, 0), r(0, 0, t), farbe, m)
    def rolle(s, x, h, z, r1, r2, ho, farbe, n=8, deckel=True):
        ring = lambda r, y: [Vector((x + r * math.cos(a * 2 * math.pi / n), y, z - r * math.sin(a * 2 * math.pi / n))) for a in range(n)]
        u, o = ring(r1, h), ring(r2, h + ho)
        for i in range(n):
            j = (i + 1) % n
            s.flaeche([u[i], u[j], o[j], o[i]] if r2 > .001 else [u[i], u[j], o[i]], farbe)
        if deckel and r2 > .001: s.flaeche(o, farbe)
    def stab(s, a, b, d, farbe):                    # dünner Stab von Punkt a nach Punkt b
        a, b = Vector(a), Vector(b); r = (b - a).normalized()
        q = r.cross(Vector((0, 1, 0)) if abs(r.y) < .9 else Vector((1, 0, 0))).normalized() * d / 2; w = r.cross(q)
        e = [q + w, q - w, -q - w, -q + w]
        for i in range(4):
            j = (i + 1) % 4; s.flaeche([a + e[j], a + e[i], b + e[i], b + e[j]], farbe)
    # Knubbel: verbeulte Kugel (Busch, Baumkrone). flach = zusammengedrückt
    def knubbel(s, x, h, z, r, farben, stufe=2, flach=.8, beule=.16):
        import bmesh
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=stufe, radius=1)
        ph = [wuerfel.uniform(0, 9) for _ in range(3)]
        for v in bm.verts:
            q = v.co.copy(); k = 1 + beule * (math.sin(q.x * 4.1 + ph[0]) + math.sin(q.y * 4.7 + ph[1]) + math.sin(q.z * 5.3 + ph[2])) * .6
            v.co = q * k
        for f in bm.faces:
            m = f.calc_center_median()
            fa = farben[1] if m.y + wuerfel.uniform(-.35, .35) > .35 else farben[2 if len(farben) > 2 and m.y < -.25 else 0]
            s.flaeche([(x + v.co.x * r, h + v.co.y * r * flach, z + v.co.z * r) for v in f.verts], fa, .09)
        bm.free()
    # Dasselbe, aber mit gemeinsamen Ecken: Dann malt das Spiel die Rundung weich statt mit Kanten (für Hecken und Büsche)
    def weich(s, x, h, z, r, farben, stufe=2, flach=.8, beule=.16):
        import bmesh
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=stufe, radius=1); i0 = len(s.p)
        for v in bm.verts:
            k = 1 + wuerfel.uniform(-beule, beule); s.p.append(Vector((x + v.co.x * r * k, h + v.co.y * r * flach * k, z + v.co.z * r * k)))
        for f in bm.faces:
            y = f.calc_center_median().y; s.f.append(tuple(i0 + v.index for v in f.verts))
            fa = farben[1] if y > .45 else farben[2] if y < -.25 else farben[0]; s.c.append(lin(fa))
        bm.free()

A = Teil('anlage')      # alles mit fester Farbe
T = Teil('turnier')     # bekommt im Spiel die Farbe des Turniers (Sonnenschirme, Sichtschutz, Wimpel, Markise)
P = Teil('platz')       # der Nachbarplatz: bekommt die Farbe des Belags
L = Teil('fenster')     # leuchten abends
G = Teil('gras')        # Wiese, Wege und Hecken bekommen im Spiel echte Bodenbilder (Gras, Pflaster) aufgelegt
W = Teil('weg')
H = Teil('hecke')
plaetze = []            # hier sitzen Zuschauer: [x, Höhe, z, schaut nach x, schaut nach z]

# ---------- Wiese und Wege (mit Loch, wo der Platz liegt) ----------
def boden(p):
    x, z = p.x, p.z
    if -31.5 < z < -RZ and abs(x) < 14: return 'weg'                             # Terrasse und Weg vor dem Vereinsheim
    if RX < abs(x) < RX + 1.9 and abs(z) < 21.5: return 'weg'                     # Wege neben dem Platz
    if 13.5 < abs(x) < 15.2 and z < -19: return 'weg'
    w = math.sin(x * .21 + z * .13) + math.sin(z * .33 - x * .08)
    return 'gras2' if w > .35 else 'gras'
def wiese(x0, x1, z0, z1, m):
    nx, nz = max(1, round((x1 - x0) / m)), max(1, round((z1 - z0) / m)); a, b = (x1 - x0) / nx, (z1 - z0) / nz
    for i in range(nx):
        for j in range(nz):
            x, z = x0 + i * a, z0 + j * b; art = boden(Vector((x + a / 2, 0, z + b / 2)))
            (W if art == 'weg' else G).flaeche([(x, 0, z + b), (x + a, 0, z + b), (x + a, 0, z), (x, 0, z)], 'e8e8e8' if art == 'gras2' else 'ffffff', 0)
wiese(-RX - 1.9, -RX, -21, 21, .95); wiese(RX, RX + 1.9, -21, 21, .95)
wiese(-14, 14, -33, -21, 1.0); wiese(-RX, RX, -21, -RZ, 1.05)
wiese(-RX - 1.9, RX + 1.9, 21, 33, 1.6); wiese(-RX, RX, RZ, 21, 1.5)
for s in (-1, 1):
    a, b = (-34, -RX - 1.9) if s < 0 else (RX + 1.9, 34)
    wiese(a, b, -21, 33, 1.7)
    a, b = (-34, -14) if s < 0 else (14, 34)
    wiese(a, b, -33, -21, 1.7)
wiese(-34, 34, -46, -33, 2.2)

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
    def loch(fx, h, br, ho, tuer=False):
        A.kiste(fx, h - .08, v + .07, br + .2, ho + .16, .08, 'rahmen')
        z1 = v + .125
        L.flaeche([(fx - br / 2, h, z1), (fx + br / 2, h, z1), (fx + br / 2, h + ho, z1), (fx - br / 2, h + ho, z1)], 'ffffff', 0)
        A.kiste(fx, h, v + .13, .07, ho, .04, 'rahmen')
        if tuer: A.kiste(fx, h, v + .13, br, .75, .05, 'tuer')
        else:
            A.kiste(fx, h + ho / 2 - .03, v + .13, br, .06, .04, 'rahmen')
            A.kiste(fx, h - .2, v + .22, br + .1, .2, .28, 'holz2')               # Blumenkasten
            for i in range(int(br / .22)):
                A.knubbel(fx - br / 2 + .12 + i * .22, h + .07, v + .24, .13, [wuerfel.choice(['rot', 'rosa', 'gelb', 'weiss']), 'laub2'], 1)
    for fx, br, tu in ((-7.6, 1.5, 0), (-5.0, 1.5, 0), (-2.0, 2.2, 1), (1.6, 2.2, 1), (4.7, 1.5, 0), (7.4, 1.5, 0)):
        loch(x + fx, .4 if tu else 1.15, br, 1.65 if tu else .95, tu)
    # Schild über der Terrasse und Markise in der Turnierfarbe
    for k in range(12):
        xa = x - 3.6 + k * .6 - .4; g = T if k % 2 == 0 else A
        q = [(xa, 2.35, v + 2.0), (xa + .6, 2.35, v + 2.0), (xa + .6, 2.85, v + .1), (xa, 2.85, v + .1)]
        g.flaeche(q, 'ffffff' if g is T else 'weiss', 0); g.flaeche(q[::-1], 'ffffff' if g is T else 'weiss', 0)
        q = [(xa, 2.12, v + 2.0), (xa + .6, 2.12, v + 2.0), (xa + .6, 2.35, v + 2.0), (xa, 2.35, v + 2.0)]
        g.flaeche(q, 'ffffff' if g is T else 'weiss', 0)
heim(0, -34.2, 18.5, 6.2)

# ---------- Terrasse: Holzdeck, Tische mit Stühlen und Sonnenschirmen ----------
for i in range(20): A.kiste(0, 0, -30.9 + i * .26 + .13, 17, .16, .24, 'holz' if i % 3 else 'holz2', m=1.4)
def stuhl(x, z, dreh, belegt):
    c, s = math.cos(dreh), math.sin(dreh); w = lambda dx, dz: (x + dx * c + dz * s, z - dx * s + dz * c)
    A.kiste(x, .56, z, .44, .05, .44, 'weiss', dreh)
    q = w(0, -.2); A.kiste(q[0], .6, q[1], .44, .42, .04, 'weiss', dreh)
    for dx in (-.18, .18):
        for dz in (-.18, .18): q = w(dx, dz); A.kiste(q[0], .16, q[1], .04, .4, .04, 'alu2', dreh)
    if belegt: plaetze.append([round(x, 2), .3, round(z, 2), round(s, 2), round(c, 2)])
def tisch(x, z, schirm):
    A.rolle(x, .16, z, .25, .2, .05, 'alu2'); A.rolle(x, .2, z, .035, .035, .62, 'alu2', 6, False); A.rolle(x, .82, z, .5, .5, .04, 'weiss', 12)
    for dx, dz, f in ((.15, .1, 'gelb'), (-.18, -.05, 'rot'), (.05, -.22, 'weiss')): A.rolle(x + dx, .86, z + dz, .035, .04, .12, f, 6)
    # zwei Stühle hinten (schauen zum Platz, dort sitzt jemand) und zwei an der Seite
    stuhl(x - .42, z - .72, .1, True); stuhl(x + .42, z - .72, -.1, True)
    stuhl(x - .95, z + .05, math.pi / 2, wuerfel.random() < .5); stuhl(x + .95, z + .05, -math.pi / 2, wuerfel.random() < .5)
    if schirm:
        A.rolle(x, .85, z, .03, .03, 1.75, 'weiss', 6, False); n = 8
        for i in range(n):
            a, b = i * 2 * math.pi / n, (i + 1) * 2 * math.pi / n; r = 1.45
            q = [(x + r * math.cos(a), 2.15, z - r * math.sin(a)), (x + r * math.cos(b), 2.15, z - r * math.sin(b)), (x, 2.65, z)]
            g = T if i % 2 else A; f = 'ffffff' if i % 2 else 'weiss'
            g.flaeche(q, f, 0); g.flaeche(q[::-1], f, 0)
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
def hecke(x0, z0, x1, z1, ho=1.5, d=.9):
    l = math.hypot(x1 - x0, z1 - z0); n = max(2, round(l / (.8 if d < 1 else 1.1)))
    for i in range(n):
        k = (i + .5) / n
        H.weich(x0 + (x1 - x0) * k + wuerfel.uniform(-.08, .08), ho * .46, z0 + (z1 - z0) * k + wuerfel.uniform(-.08, .08), d * wuerfel.uniform(.72, .84), ['f0f0f0', 'ffffff', '909090'], 2 if d < 1 else 1, ho / d * .72, .07)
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
P.tuch((nx - 7.4, .012, 17), (14.8, 0, 0), (0, 0, -34), 'ffffff', 1.9, .015)
def linie(x0, z0, x1, z1, d=.07):
    b, t = abs(x1 - x0) + d, abs(z1 - z0) + d; x, z = nx + (x0 + x1) / 2, (z0 + z1) / 2
    A.tuch((x - b / 2, .03, z + t / 2), (b, 0, 0), (0, 0, -t), 'weiss', 4, 0)
for s in (-1, 1):
    linie(s * 5.485, -11.885, s * 5.485, 11.885); linie(s * 4.115, -11.885, s * 4.115, 11.885)
    linie(-5.485, s * 11.885, 5.485, s * 11.885, .1); linie(-4.115, s * 6.4, 4.115, s * 6.4)
    A.rolle(nx + s * 6.4, 0, 0, .06, .06, 1.07, 'tuer')
linie(0, -6.4, 0, 6.4)
A.kiste(nx, .9, 0, 12.8, .07, .04, 'weiss')
for i in range(65): A.kiste(nx - 6.4 + i * .2, .06, 0, .012, .85, .012, 'dunkel')
for i in range(5): A.kiste(nx, .1 + i * .18, 0, 12.8, .012, .012, 'dunkel')
def zaun(x0, z0, x1, z1, ho=2.6):
    l = math.hypot(x1 - x0, z1 - z0); n = max(1, round(l / 3)); w = math.atan2(-(z1 - z0), x1 - x0)
    for i in range(n + 1):
        k = i / n; A.rolle(x0 + (x1 - x0) * k, 0, z0 + (z1 - z0) * k, .04, .04, ho, 'draht', 6)
    for h in (.05, ho - .05): A.stab((x0, h, z0), (x1, h, z1), .04, 'draht')
    for i in range(n):                                            # Sichtschutz aus Stoff in der Turnierfarbe
        k = (i + .5) / n
        if i % 4 != 3: T.kiste(x0 + (x1 - x0) * k, .25, z0 + (z1 - z0) * k, l / n - .25, 1.7, .03, 'ffffff', w, 1.5)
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
def rad(x, z, f):
    for dz in (-.5, .5):
        n = 10
        for i in range(n):
            a, b = i * 2 * math.pi / n, (i + 1) * 2 * math.pi / n
            A.stab((x, .34 + .33 * math.sin(a), z + dz + .33 * math.cos(a)), (x, .34 + .33 * math.sin(b), z + dz + .33 * math.cos(b)), .035, 'dunkel')
    for a, b in (((.34, -.5), (.75, -.15)), ((.34, -.5), (.32, -.05)), ((.32, -.05), (.75, -.15)), ((.75, -.15), (.78, .35)), ((.32, -.05), (.78, .35)), ((.34, .5), (.95, .33))):
        A.stab((x, a[0], z + a[1]), (x, b[0], z + b[1]), .04, f)
    A.kiste(x, .82, z - .18, .12, .05, .24, 'dunkel'); A.kiste(x, .95, z + .33, .5, .03, .03, 'dunkel')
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

# ---------- Schatten in den Ecken ausrechnen ----------
# Von jeder Ecke jeder Fläche schauen wir in viele Richtungen: Wie oft ist der Himmel verdeckt? Oft verdeckt = dunkel.
def schattieren(teile, strahlen=40, weit=5.0):
    v, f = [], []
    for t in teile:
        i = len(v); v += t.p; f += [tuple(i + k for k in q) for q in t.f]
    baum = BVHTree.FromPolygons(v, f)
    richt = []
    for i in range(strahlen):                                      # gleichmäßig über die Halbkugel verteilt, zur Mitte dichter
        r = math.sqrt((i + .5) / strahlen); a = i * 2.39996
        richt.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - r * r)))
    ergebnis = []
    for t in teile:
        merk, hell = {}, []
        for q in t.f:
            e = [t.p[k] for k in q]; n = (e[1] - e[0]).cross(e[-1] - e[0]).normalized(); mitte = sum(e, Vector()) / len(e); reihe = []
            for p in e:
                key = (round(p.x, 2), round(p.y, 2), round(p.z, 2), round(n.x, 1), round(n.y, 1), round(n.z, 1))
                if key not in merk:
                    a = n.cross(Vector((0, 1, 0)) if abs(n.y) < .9 else Vector((1, 0, 0))).normalized(); b = n.cross(a)
                    start = p + (mitte - p) * .06 + n * .015; zu = 0
                    for x, y, z in richt:
                        _, _, _, d = baum.ray_cast(start, a * x + b * y + n * z, weit)
                        if d is not None: zu += 1 - .55 * d / weit
                    merk[key] = 1 - .82 * (zu / strahlen) ** .85
                reihe.append(merk[key])
            hell.append(reihe)
        ergebnis.append(hell)
    return ergebnis

def bauen(szene):
    alle = [A, T, P, L, G, W, H]
    werte = dict(zip([t.name for t in alle], schattieren(alle)))
    kreis = [(x, z, 1.9 * g) for x, z, g in STELLEN]               # unter jeder Baumkrone ein weicher dunkler Fleck auf dem Boden
    objekte = []
    for t in alle:
        me = bpy.data.meshes.new('PS_' + t.name)
        me.from_pydata([(p.x, -p.z, p.y) for p in t.p], [], t.f)   # Blender: z ist oben
        ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); i = 0
        for q, c, h in zip(t.f, t.c, werte[t.name]):
            for k, s in zip(q, h):
                p = t.p[k]
                if t in (P, G, W) and p.y < .05:
                    for bx, bz, r in kreis:
                        d = math.hypot(p.x - bx, p.z - bz) / r
                        if d < 1: s *= .62 + .38 * d * d
                if t in (G, W): s = max(s, .3)
                ca.data[i].color = (c[0] * s, c[1] * s, c[2] * s, 1); i += 1
        mat = bpy.data.materials.new('PS_' + t.name); mat.use_nodes = True
        bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); bsdf.inputs['Roughness'].default_value = .9
        vc = mat.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; mat.node_tree.links.new(vc.outputs[0], bsdf.inputs['Base Color'])
        if t is H: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        me.materials.append(mat); o = bpy.data.objects.new('PS_' + t.name, me); szene.collection.objects.link(o); objekte.append(o)
    return objekte

if __name__ == '__main__':
    ziel = next((a for a in sys.argv[1:] if a.endswith('.glb')), None)
    if bpy.app.background and ziel:
        bpy.ops.wm.read_factory_settings(use_empty=True)
    szene = bpy.context.scene if ziel else bpy.data.scenes.new('Vereinsanlage')
    objekte = bauen(szene)
    print('Flächen:', {o.name: len(o.data.polygons) for o in objekte}, 'Plätze:', len(plaetze))
    if ziel:
        import json
        bpy.ops.export_scene.gltf(filepath=ziel, export_format='GLB', export_vertex_color='ACTIVE', export_yup=True)
        json.dump(dict(plaetze=plaetze, baeume=STELLEN), open(ziel.replace('.glb', '_plaetze.json'), 'w'), separators=(',', ':'))
