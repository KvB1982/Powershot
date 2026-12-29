# Powershot – der Bausatz für die Turniergelände (Einlass, Häuser, Stadion-Wände, Bäume, Platz-Ausstattung …).
#
# Anders als bei vereinsanlage.py entsteht hier kein ganzer Ort, sondern eine Kiste voller Einzelteile – wie Klemmbausteine:
# ein Stück Hauswand mit Fenster, ein Stück Dach, ein Baum, ein Sonnenschirm. Das Spiel (js/gelaendebausatz.js) setzt daraus
# jedes Haus und jedes Stadion in genau der Größe zusammen, die im Lageplan steht. So ist nichts mehr verbeult oder gestreckt.
#
# Bauen:  python tools/blender/gelaendebausatz.py /tmp/bausatz.glb
#         node tools/blender/packen.mjs /tmp/bausatz.glb assets/gelaende/bausatz.glb
# Zum Ansehen: tools/gelaende.html?teile
#
# Jede Farbe hat eine Art (s.art): fest = bleibt so · bunt = wird im Spiel umgefärbt (Hauswand, Schirm, Dach) · glas = Fenster oder Lampe, leuchtet nachts
# Ein neues Teil ist eine Funktion mit @teil('name') davor. Vorn ist +z, die Füße stehen auf 0, die Mitte liegt bei x = 0.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bausteine import *
import bausteine as BS
import bmesh

FEST, BUNT, GLAS = 1.0, .66, 0.0
F.update(stein='d9cfbb', stein2='c4b8a0', beton='c9cac8', beton2='a9acad', stahl='8f979e', stahl2='5d666e', schwarz='22262b', glas='6f8ca3',
         ziegel='a65a43', ziegel2='8f4a37', ziegel3='b86c50', fuge='cfc2b2', holzhell='c79a63', holzdunkel='6d4a2f', blatt='4f8f3a', blatt2='75ad4b', blatt3='2f6328',
         nadel='2f5f3a', nadel2='4a7f4c', nadel3='1f4429', pinie='4c7a3c', pinie2='6f9a4c', pinie3='335a2b', rinde='7a5a40', palmstamm='9a7f5e',
         lila='8a5cc0', lila2='a884d6', matte='3c7d55', putzweiss='f3efe6', erde='6b5140')

class Stein(Teil):
    def __init__(s, name): super().__init__(name); s.art, s.a, s.weichsein, s.boden, s.um = FEST, [], False, True, None; s.n = {}
    def flaeche(s, punkte, farbe, streu=.03):
        super().flaeche(punkte, farbe, streu); s.a.append(s.art)
    def weich(s, *a, **k):
        super().weich(*a, **k); s.a += [s.art] * (len(s.f) - len(s.a))
    def bunt(s): s.art = BUNT; return s
    def fest(s): s.art = FEST; return s
    def glas(s): s.art = GLAS; return s
    # Viereck in einer Wand, die nach vorn schaut (z = Tiefe)
    def platte(s, x0, h0, x1, h1, z, farbe, m=9): s.tuch((x0, h0, z), (x1 - x0, 0, 0), (0, h1 - h0, 0), farbe, m)
    # Eine Linie im Kreis herumdrehen (Säule, Lampe, Topf): punkte = [(Radius, Höhe), …] von unten nach oben
    def dreh(s, x, z, punkte, farbe, n=8):
        for (r1, h1), (r2, h2) in zip(punkte, punkte[1:]):
            for i in range(n):
                a, b = i * 2 * math.pi / n, (i + 1) * 2 * math.pi / n
                P = lambda r, w, h: (x + r * math.cos(w), h, z - r * math.sin(w))
                q = [P(r1, a, h1), P(r1, b, h1), P(r2, b, h2), P(r2, a, h2)]
                if r1 < .001: q = [q[0], q[2], q[3]]
                elif r2 < .001: q = q[:3]
                s.flaeche(q, farbe)

teile, bau = [], []
def teil(name, boden=True):
    def d(f): bau.append((name, f, boden)); return f
    return d

# ============================== Tennisplatz ==============================
@teil('netz')
def _(s):                                          # Netz mit Pfosten, weißem Band und Mittelgurt (für die kleinen Plätze auf dem Gelände: 5,9 m breit)
    for x in (-2.95, 2.95): s.rolle(x, 0, 0, .05, .05, .72, 'matte', 8)
    hoch = lambda x: .60 + .08 * (abs(x) / 2.95)
    n = 28
    for i in range(n):
        a, b = -2.92 + i * 5.84 / n, -2.92 + (i + 1) * 5.84 / n
        s.flaeche([(a, hoch(a) - .06, .012), (b, hoch(b) - .06, .012), (b, hoch(b), .012), (a, hoch(a), .012)], 'ffffff', 0)
        s.flaeche([(b, hoch(b) - .06, -.012), (a, hoch(a) - .06, -.012), (a, hoch(a), -.012), (b, hoch(b), -.012)], 'ffffff', 0)
        for z, d in ((.004, 1), (-.004, -1)):
            q = [(a - .008, .04, z), (a + .008, .04, z), (a + .008, hoch(a) - .05, z), (a - .008, hoch(a) - .05, z)]; s.flaeche(q if d > 0 else q[::-1], 'schwarz', 0)
    for k in range(6):
        y = .05 + k * .095
        for z, d in ((.005, 1), (-.005, -1)):
            q = [(-2.92, y, z), (2.92, y, z), (2.92, y + .014, z), (-2.92, y + .014, z)]; s.flaeche(q if d > 0 else q[::-1], 'schwarz', 0)
    s.kiste(0, .01, 0, .05, .58, .03, 'ffffff')
@teil('stuhl')
def _(s):                                          # Schiedsrichterstuhl: schaut nach vorn (+z) auf den Platz
    for x in (-.32, .32):
        s.stab((x * 1.25, 0, .42), (x * .8, 1.3, .16), .05, 'matte'); s.stab((x * 1.25, 0, -.5), (x * .8, 1.3, -.2), .05, 'matte')
        s.stab((x * 1.1, .55, .3), (x * 1.1, .55, -.4), .035, 'matte')
        s.stab((x * .95, 1.55, .2), (x * .95, 1.55, -.22), .05, 'weiss')
    for i in range(4): y = .25 + i * .27; k = 1.2 - y * .33; s.stab((-.32 * k, y, .42 - y * .2), (.32 * k, y, .42 - y * .2), .035, 'matte')
    s.kiste(0, 1.28, -.02, .62, .06, .46, 'weiss')
    s.bunt().kiste(0, 1.34, -.02, .52, .06, .38, 'ffffff'); s.kiste(0, 1.45, -.25, .56, .5, .05, 'ffffff'); s.fest()
@teil('spielerbank')
def _(s):                                          # Bank für die Spieler, mit Handtuch und Kühlbox
    for x in (-.6, .6): s.kiste(x, 0, 0, .06, .4, .4, 'alu2')
    for i in range(3): s.kiste(0, .4, -.15 + i * .15, 1.5, .04, .12, 'holzhell')
    for i in range(2): s.kiste(0, .58 + i * .16, -.24, 1.5, .11, .03, 'holzhell')
    for x in (-.6, .6): s.kiste(x, .4, -.27, .05, .48, .04, 'alu2')
    s.bunt().kiste(.35, .445, .02, .34, .02, .5, 'ffffff'); s.fest()
    s.kiste(1.05, 0, 0, .4, .32, .3, 'blau'); s.kiste(1.05, .32, 0, .42, .06, .32, 'weiss')
@teil('zaunfeld')
def _(s):                                          # 2,4 m Platz-Zaun: unten Sichtschutz aus Stoff, oben Drahtgeflecht
    s.rolle(-1.2, 0, 0, .035, .035, 2.45, 'matte', 6); s.rolle(1.2, 0, 0, .035, .035, 2.45, 'matte', 6)
    for h in (.06, 1.25, 2.4): s.stab((-1.2, h, 0), (1.2, h, 0), .035, 'matte')
    s.bunt()
    for z, d in ((.02, 1), (-.02, -1)):
        q = [(-1.17, .1, z), (1.17, .1, z), (1.17, 1.22, z), (-1.17, 1.22, z)]; s.flaeche(q if d > 0 else q[::-1], 'ffffff', 0)
    s.fest()
    for i in range(1, 12):
        x = -1.2 + i * .2
        for z, d in ((.003, 1), (-.003, -1)):
            q = [(x - .006, 1.25, z), (x + .006, 1.25, z), (x + .006, 2.4, z), (x - .006, 2.4, z)]; s.flaeche(q if d > 0 else q[::-1], 'draht', 0)
    for i in range(1, 6):
        y = 1.25 + i * .19
        for z, d in ((.003, 1), (-.003, -1)):
            q = [(-1.2, y - .006, z), (1.2, y - .006, z), (1.2, y + .006, z), (-1.2, y + .006, z)]; s.flaeche(q if d > 0 else q[::-1], 'draht', 0)
@teil('mast')
def _(s):                                          # Flutlicht, 10 m hoch; die Lampen schauen nach +z
    s.dreh(0, 0, [(.28, 0), (.28, .25), (.12, .3), (.07, 9.2)], 'stahl', 8)
    s.kiste(0, 9.1, 0, 1.9, .08, .1, 'stahl2'); s.kiste(0, 9.6, 0, 1.9, .08, .1, 'stahl2'); s.kiste(0, 9.0, 0, .1, .9, .1, 'stahl2')
    for x in (-.72, -.24, .24, .72):
        for y in (9.0, 9.5):
            s.kiste(x, y, .16, .38, .34, .2, 'schwarz')
            s.glas().platte(x - .16, y + .04, x + .16, y + .3, .265, 'fff6dc'); s.fest()

# ============================== Bäume ==============================
# Eine Krone aus vielen kleinen Blättern über dunklen Knubbeln. blatt(…) legt ein Blatt (kleine Raute) an die Oberfläche einer Kugel.
def krone(s, kugeln, farben, dichte, gross, licht=(-.35, .8, .35)):
    alle = [(Vector(c), r) for *c, r in kugeln]; mitte = sum((c * r for c, r in alle), Vector()) / sum(r for _, r in alle); L = Vector(licht).normalized()
    for c, r in alle:                              # innen dunkel, damit man nicht hindurchsieht
        i0 = len(s.f); s.weich(c.x, c.y, c.z, r * .84, [farben[2], farben[0], farben[2]], 1, .92, .06)
    for c, r in alle:
        n = int(dichte * r * r)
        for i in range(n):
            y = 1 - 2 * (i + .5) / n; w = i * 2.39996 + wuerfel.uniform(-.3, .3); q = math.sqrt(max(0, 1 - y * y))
            nn = Vector((q * math.cos(w), y, q * math.sin(w))); p = c + Vector((nn.x, nn.y * .93, nn.z)) * r * wuerfel.uniform(.84, 1.07)
            if any(o is not c and (p - o).length < rr * .84 for o, rr in alle): continue     # steckt in einer anderen Kugel: nicht zu sehen
            t = (nn + Vector([wuerfel.uniform(-.55, .55) for _ in range(3)])).normalized()
            a = t.cross(Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((1, 0, 0))).normalized(); b = t.cross(a)
            dreh = wuerfel.uniform(0, 3.14); u = (a * math.cos(dreh) + b * math.sin(dreh)); v = t.cross(u); g = gross * wuerfel.uniform(.7, 1.25)
            aussen = (p - mitte).normalized(); hell = .5 + .5 * aussen.dot(L) + wuerfel.uniform(-.2, .2)
            fa = farben[1] if hell > .72 else farben[0] if hell > .3 else farben[2]
            j = len(s.p); s.flaeche([p - u * g, p - v * g * .55 - t * g * .1, p + u * g, p + v * g * .55 - t * g * .1], fa, .14)
            for k in range(4): s.n[j + k] = (nn * .6 + aussen * .6 + t * .25).normalized()      # Licht wie auf einer runden Krone, nicht wie auf tausend Splittern
def ast(s, a, b, d1, d2, farbe, n=6):
    a, b = Vector(a), Vector(b); r = (b - a).normalized(); q = r.cross(Vector((0, 0, 1)) if abs(r.z) < .9 else Vector((1, 0, 0))).normalized(); w = r.cross(q)
    ring = lambda p, d: [p + (q * math.cos(i * 2 * math.pi / n) + w * math.sin(i * 2 * math.pi / n)) * d for i in range(n)]
    u, o = ring(a, d1), ring(b, d2)
    for i in range(n): j = (i + 1) % n; s.flaeche([u[i], u[j], o[j], o[i]], farbe, .1)
LAUB, NADEL, PINIE = ['blatt', 'blatt2', 'blatt3'], ['nadel', 'nadel2', 'nadel3'], ['pinie', 'pinie2', 'pinie3']
@teil('baum_laub')
def _(s):
    ast(s, (0, 0, 0), (.05, 1.9, .02), .24, .15, 'rinde', 7); ast(s, (.05, 1.8, 0), (.9, 3.5, .3), .11, .05, 'rinde'); ast(s, (.05, 1.7, 0), (-.8, 3.4, -.3), .11, .05, 'rinde'); ast(s, (.05, 1.9, 0), (.1, 4, -.2), .12, .05, 'rinde')
    krone(s, [(0, 4.6, 0, 1.55), (1.15, 3.75, .35, 1.15), (-1.1, 3.8, -.3, 1.2), (.2, 3.6, -1.15, 1.05), (-.15, 3.55, 1.15, 1.05), (.45, 5.55, .1, .95), (-.6, 5.2, .5, .9)], LAUB, 150, .23)
@teil('baum_laub2')
def _(s):                                          # schlanker und höher, zwei Stämme
    ast(s, (0, 0, 0), (-.25, 2.4, .1), .2, .12, 'rinde', 7); ast(s, (.05, .5, 0), (.55, 3, -.15), .14, .07, 'rinde')
    krone(s, [(-.35, 3.5, .1, 1.15), (.65, 3.7, -.2, 1.05), (.1, 4.8, .1, 1.25), (.05, 5.9, -.1, .9), (-.75, 4.6, -.35, .8), (.2, 3.2, .75, .8)], ['5f9a3c', '8bbb52', '3a6f2a'], 160, .21)
@teil('baum_zypresse')
def _(s):
    s.rolle(0, 0, 0, .13, .1, .7, 'rinde', 6, False)
    krone(s, [(0, .55 + i * .5, 0, r) for i, r in enumerate((.42, .6, .7, .74, .74, .72, .68, .62, .55, .46, .36, .26, .15))], ['35633a', '4f8246', '234a2b'], 330, .17)
@teil('baum_fichte')
def _(s):
    s.rolle(0, 0, 0, .2, .12, 1.2, 'rinde', 7, False)
    for i in range(9):                             # Stockwerke aus hängenden Zweigen
        y, r = 1.0 + i * .78, 2.0 * (1 - i / 9.6); n = 15 - i
        for j in range(n):
            w = (j + (i % 2) * .5) * 2 * math.pi / n + wuerfel.uniform(-.12, .12); R = r * wuerfel.uniform(.86, 1.1); c, si = math.cos(w), math.sin(w); br = .16 + r * .2
            m, sp, li, re = Vector((0, y + .75, 0)), Vector((c * R, y - .1 - r * .14, si * R)), Vector((c * R * .62 - si * br, y + .2, si * R * .62 + c * br)), Vector((c * R * .62 + si * br, y + .2, si * R * .62 - c * br))
            fa = 'nadel2' if wuerfel.random() < .35 else 'nadel'
            for q in ([m, li, sp], [m, sp, re]):
                nn = (Vector(q[1]) - Vector(q[0])).cross(Vector(q[2]) - Vector(q[0])); q = q if nn.y > 0 else q[::-1]
                k = len(s.p); s.flaeche(q, fa, .12)
                for z in range(3): s.n[k + z] = Vector((c * .8, .75, si * .8)).normalized()
            s.flaeche([li, sp, re] if (sp - li).cross(re - li).y < 0 else [re, sp, li], 'nadel3', .05)
    s.rolle(0, 7.6, 0, .16, 0, .6, 'nadel2', 6)
@teil('baum_pinie')
def _(s):                                          # Schirmpinie: hoher Stamm, flacher Schirm
    ast(s, (0, 0, 0), (.15, 3.2, .05), .24, .17, 'rinde', 7); ast(s, (.15, 3.2, .05), (0, 5.6, 0), .17, .1, 'rinde', 7)
    for x, z in ((1.4, .5), (-1.3, .7), (.3, -1.5), (-.9, -.9), (.9, 1.3)): ast(s, (.1, 4.2, 0), (x, 5.9, z), .09, .04, 'rinde', 5)
    krone(s, [(0, 6.6, 0, 1.05), (1.5, 6.3, .5, .95), (-1.4, 6.3, .7, .95), (.3, 6.35, -1.55, .95), (-1, 6.4, -1, .85), (.9, 6.35, 1.45, .9), (-.3, 6.4, 1.5, .8), (1.5, 6.35, -.8, .8)], PINIE, 170, .19)
@teil('baum_palme')
def _(s):
    p = [Vector((.04 * i * i * .14, i * .62, .01 * i)) for i in range(11)]
    for i in range(10): ast(s, p[i], p[i + 1], .2 - i * .008, .165 - i * .008, 'palmstamm' if i % 2 else '87704f', 8)
    k = p[-1]; s.knubbel(k.x, k.y, k.z, .3, ['8a7a4a', '9a8a54'], 1)
    for i in range(22):                            # Wedel: gebogene Blätter mit Mittelrippe, links und rechts herabhängend
        w = i * 2.39996; hoch = .95 - (i / 22) * 1.35; lang = wuerfel.uniform(2.3, 2.9); c, si = math.cos(w), math.sin(w); q = Vector((-si, 0, c)); alt = i > 17
        pk = []
        for j in range(7):
            t = j / 6; pk.append(k + Vector((c * lang * t * (1 - .12 * t), .15 + math.sin(hoch) * lang * t * .75 - 1.55 * t * t * (1.1 - hoch * .35), si * lang * t * (1 - .12 * t))))
        fein = [pk[0].lerp(pk[1], 0)] + [pk[j].lerp(pk[j + 1], k / 2) for j in range(6) for k in (1, 2)]      # 12 Stücke: an jedem links und rechts ein spitzes Blatt
        for j in range(12):
            br = .16 + .62 * math.sin(math.pi * min(1, .1 + j / 12 * .86))
            a, b = fein[j], fein[j + 1]
            for sg in (1, -1):
                sp = b + (b - a) * 1.1 + q * sg * br - Vector((0, br * .5, 0)); f = [a, b, sp]; nn = (b - a).cross(sp - a); f = f if nn.y > 0 else f[::-1]
                fa = 'c0a868' if alt else ('6f9f45' if (i + j) % 3 else '8bb858'); s.flaeche(f, fa, .1); s.flaeche(f[::-1], 'a08a50' if alt else '4f7a36', .08)
# Dieselben Bäume für weit hinten: viel weniger Flächen
def fern(name, kugeln, farben, stamm, flach=.92):
    @teil(name + '_fern')
    def _(s):
        s.rolle(0, 0, 0, *stamm, 'rinde', 5, False)
        for i, (x, y, z, r) in enumerate(kugeln): s.weich(x, y, z, r, farben, 2 if i == 0 else 1, flach, .1 if i else .07)
fern('baum_laub', [(0, 4.5, 0, 1.75), (1, 3.7, .4, 1.25), (-1, 3.7, -.3, 1.3)], ['47803a', '6fa34a', '2f5f2a'], (.24, .15, 2.6))
fern('baum_zypresse', [(0, 3.7, 0, .8)], ['35633a', '467840', '234a2b'], (.13, .1, .9), 4.1)
fern('baum_pinie', [(0, 6.5, 0, 1.5), (1.3, 6.3, .6, 1.2), (-1.2, 6.3, -.5, 1.3)], PINIE, (.24, .1, 5.8), .5)
@teil('baum_fichte_fern')
def _(s):
    s.rolle(0, 0, 0, .2, .15, 1.3, 'rinde', 5, False)
    for i, (y, r, h) in enumerate(((.9, 2.0, 2.6), (2.6, 1.6, 2.5), (4.3, 1.15, 2.4), (5.8, .75, 2.4))):
        s.rolle(0, y, 0, r, .001, h, 'nadel2' if i % 2 else 'nadel', 9)
@teil('baum_palme_fern')
def _(s):
    ast(s, (0, 0, 0), (.4, 6.2, .1), .2, .13, 'palmstamm', 5)
    for i in range(9):
        w = i * 2 * math.pi / 9; c, si = math.cos(w), math.sin(w); q = Vector((-si, 0, c)) * .42; k = Vector((.4, 6.3, .1)); m = k + Vector((c * 1.3, .35 - (i % 3) * .3, si * 1.3)); e = k + Vector((c * 2.4, -.7 - (i % 3) * .4, si * 2.4))
        for f in ([k, m + q, m - q], [m - q, m + q, e]):
            f = f if (Vector(f[1]) - f[0]).cross(Vector(f[2]) - f[0]).y > 0 else f[::-1]; s.flaeche(f, '6f9f45', .1); s.flaeche(f[::-1], '4a7432', .1)

# ============================== Pflanzen ==============================
@teil('hecke')
def _(s):                                          # 2 m geschnittene Hecke: dunkler Kern, außen Blätter
    s.kiste(0, 0, 0, 2.02, 1.12, .72, '2f5a2a')
    for i in range(330):
        seite = i % 5
        if seite < 2: p, t = Vector((wuerfel.uniform(-1, 1), wuerfel.uniform(.05, 1.18), .4 if seite else -.4)), Vector((0, .15, 1 if seite else -1))
        elif seite < 4: p, t = Vector((wuerfel.uniform(-1, 1), 1.16, wuerfel.uniform(-.4, .4))), Vector((0, 1, 0))
        else: q = wuerfel.choice((-1, 1)); p, t = Vector((q * 1.0, wuerfel.uniform(.05, 1.15), wuerfel.uniform(-.38, .38))), Vector((q, .1, 0))
        t2 = (t + Vector([wuerfel.uniform(-.4, .4) for _ in range(3)])).normalized(); a = t2.cross(Vector((.3, .5, .8))).normalized(); b = t2.cross(a); g = wuerfel.uniform(.08, .14)
        j = len(s.p); s.flaeche([p - a * g, p - b * g * .7, p + a * g, p + b * g * .7], 'blatt2' if p.y > 1 and i % 3 else 'blatt' if i % 4 else 'blatt3', .14)
        for k in range(4): s.n[j + k] = (t + Vector((0, .25, 0))).normalized()
@teil('hecke_fern')
def _(s):                                          # dieselbe Hecke für den langen Rand des Geländes: 2 m, unregelmäßig geschnitten, wenige Dreiecke
    n = 5; H = [[(wuerfel.uniform(1.08, 1.24), wuerfel.uniform(.36, .46)) for _ in range(2)] for _ in range(n + 1)]; H[n] = H[0]
    for i in range(n):
        a, b = -1 + i * 2 / n, -1 + (i + 1) * 2 / n
        for sg, j in ((1, 0), (-1, 1)):
            (h1, t1), (h2, t2) = H[i][j], H[i + 1][j]
            for y1, y2, k1, k2, f in ((0, .55, .92, 1.1, 'blatt3'), (.55, .96, 1.1, .94, 'blatt3' if i % 2 else 'blatt')):
                q = [(a, y1 * h1, sg * t1 * k1), (b, y1 * h2, sg * t2 * k1), (b, y2 * h2, sg * t2 * k2), (a, y2 * h1, sg * t1 * k2)]; s.flaeche(q if sg > 0 else q[::-1], f, .1)
        (h1, t1), (h2, t2), (g1, u1), (g2, u2) = H[i][0], H[i + 1][0], H[i][1], H[i + 1][1]
        s.flaeche([(a, .96 * h1, t1 * .94), (b, .96 * h2, t2 * .94), (b, 1.02 * h2, 0), (a, 1.02 * h1, 0)], 'blatt2' if i % 2 else 'blatt', .1)
        s.flaeche([(a, 1.02 * h1, 0), (b, 1.02 * h2, 0), (b, .96 * g2, -u2 * .94), (a, .96 * g1, -u1 * .94)], 'blatt' if i % 2 else 'blatt2', .1)
@teil('busch')
def _(s): krone(s, [(0, .5, 0, .55), (.45, .38, .15, .4), (-.42, .4, -.1, .42)], LAUB, 150, .12)
def beet(name, farben):
    @teil(name)
    def _(s):                                      # 2 × 1,1 m Blumenbeet mit niedriger Einfassung
        s.kiste(0, 0, 0, 2, .1, 1.1, 'erde')
        for x, z, b, t in ((0, .56, 2.04, .06), (0, -.56, 2.04, .06), (-1, 0, .06, 1.1), (1, 0, .06, 1.1)): s.kiste(x, 0, z, b, .15, t, 'stein2')
        for i in range(9):
            for j in range(5):
                x, z = -.88 + i * .22 + wuerfel.uniform(-.04, .04), -.41 + j * .205 + wuerfel.uniform(-.04, .04); h = wuerfel.uniform(.2, .36)
                for k in range(3):
                    w = k * 2.1 + i; q = Vector((math.cos(w) * .09, 0, math.sin(w) * .09)); m = Vector((x, .08, z)); o = m + q + Vector((0, h * .75, 0)); e = Vector((-q.z, 0, q.x)) * .45
                    s.flaeche([m, o - e, o + e], 'blatt' if k else 'blatt2', .12); s.flaeche([m, o + e, o - e], 'blatt', .12)
                s.dreh(x, z, [(.0005, h - .03), (.075, h + .02), (.05, h + .07), (0, h + .075)], farben[(i * 3 + j * 5) % len(farben)], 5)
beet('beet', ['rot', 'gelb', 'weiss', 'rosa', 'ef8a3a']); beet('beet_lila', ['lila', 'lila2', 'weiss', '6d43a8']); 
@teil('kuebel')
def _(s):                                          # Blumenkübel neben den Türen
    s.dreh(0, 0, [(.24, 0), (.36, .5), (.4, .5), (.4, .58), (.33, .58), (.3, .5), (0, .5)], 'c98a62', 10)
    krone(s, [(0, .78, 0, .32), (.14, 1.02, 0, .2)], LAUB, 260, .09)
    for i in range(16): w = i * 2.4; s.knubbel(.3 * math.cos(w), .72 + (i % 4) * .08, .3 * math.sin(w), .055, [('rosa', 'weiss', 'rot')[i % 3]] * 2, 1)

# ============================== Möbel im Freien ==============================
def schirm(s, x, z, r, h, n=8):
    s.rolle(x, 0, z, .035, .03, h + .12, 'weiss', 6)
    for i in range(n):
        a, b = i * 2 * math.pi / n, (i + 1) * 2 * math.pi / n; P = lambda w, rr, y: Vector((x + rr * math.cos(w), y, z - rr * math.sin(w)))
        s.bunt() if i % 2 == 0 else s.fest()
        for (r1, y1), (r2, y2) in (((r, h - .42), (r * .5, h - .1)), ((r * .5, h - .1), (.05, h + .05))):
            q = [P(a, r1, y1), P(b, r1, y1), P(b, r2, y2), P(a, r2, y2)]; s.flaeche(q, 'ffffff' if i % 2 == 0 else 'weiss', 0); s.flaeche(q[::-1], 'd8d8d4', 0)
        q = [P(a, r, h - .56), P(b, r, h - .56), P(b, r, h - .42), P(a, r, h - .42)]; s.flaeche(q, 'ffffff' if i % 2 == 0 else 'weiss', 0); s.flaeche(q[::-1], 'd8d8d4', 0)
    s.fest()
def stuehlchen(s, x, z, w, f='weiss'):
    c, si = math.cos(w), math.sin(w); q = lambda dx, dz: (x + dx * c + dz * si, z - dx * si + dz * c)
    s.kiste(x, .43, z, .42, .04, .42, f, w); a = q(0, -.2); s.kiste(a[0], .52, a[1], .42, .36, .035, f, w)
    for dx in (-.18, .18):
        for dz in (-.18, .18): a = q(dx, dz); s.kiste(a[0], 0, a[1], .03, .43 if dz > 0 else .56, .03, 'alu2', w)
@teil('schirmtisch')
def _(s):                                          # runder Tisch mit Sonnenschirm und vier Stühlen
    schirm(s, 0, 0, 1.45, 2.55)
    s.dreh(0, 0, [(.28, 0), (.28, .05), (.05, .08), (.05, .7), (.55, .71), (.55, .75), (0, .75)], 'weiss', 12)
    for w in (.4, 1.97, 3.54, 5.11): stuehlchen(s, .85 * math.sin(w), .85 * math.cos(w), w + math.pi)
    for x, z, f in ((.2, .15, 'gelb'), (-.22, .1, 'rot'), (.05, -.25, 'weiss')): s.rolle(x, .75, z, .035, .04, .13, f, 6)
@teil('sonnenschirm')
def _(s): schirm(s, 0, 0, 1.2, 2.3)
@teil('parkbank')
def _(s):
    for x in (-.75, .75): s.kiste(x, 0, 0, .07, .42, .45, 'schwarz'); s.stab((x, .4, -.2), (x, .92, -.34), .06, 'schwarz')
    for i in range(4): s.kiste(0, .42, -.18 + i * .125, 1.8, .035, .1, 'holzhell')
    for i in range(3): s.kiste(0, .53 + i * .135, -.25 - i * .035, 1.8, .1, .03, 'holzhell')
@teil('laterne')
def _(s):                                          # schlichte Laterne, 4,2 m
    s.dreh(0, 0, [(.16, 0), (.16, .12), (.07, .2), (.045, 3.7), (.12, 3.75)], 'schwarz', 8)
    s.glas().dreh(0, 0, [(.12, 3.75), (.17, 3.85), (.17, 4.05)], 'fff1cf', 8); s.fest().dreh(0, 0, [(.17, 4.05), (.24, 4.07), (.06, 4.2), (0, 4.22)], 'schwarz', 8)
@teil('laterne_alt')
def _(s):                                          # alte Gusseisen-Laterne
    s.dreh(0, 0, [(.22, 0), (.22, .15), (.13, .3), (.15, .7), (.07, .8), (.05, 2.9), (.09, 2.95), (.05, 3.05), (.13, 3.15)], '26352c', 8)
    s.stab((-.35, 2.8, 0), (.35, 2.8, 0), .045, '26352c')
    s.glas().dreh(0, 0, [(.12, 3.15), (.2, 3.6)], 'ffe9b8', 6); s.fest().dreh(0, 0, [(.25, 3.6), (.08, 3.8), (.04, 3.95), (0, 3.97)], '26352c', 6)
    for i in range(6): w = i * math.pi / 3; s.stab((.12 * math.cos(w), 3.15, .12 * math.sin(w)), (.2 * math.cos(w), 3.6, .2 * math.sin(w)), .025, '26352c')
@teil('eimer')
def _(s): s.dreh(0, 0, [(.2, 0), (.24, .75), (.26, .75), (.26, .82), (.2, .82), (.18, .7), (0, .7)], '3c5a48', 9)
@teil('fahne')
def _(s):                                          # Fahnenmast mit wehender Fahne
    s.dreh(0, 0, [(.14, 0), (.14, .12), (.055, .16), (.04, 6.6), (.075, 6.65), (0, 6.75)], 'weiss', 7); s.bunt()
    p = lambda i, y: (i * .15 + .04, y - i * .012, .13 * math.sin(i * .85) * min(1, i / 3))
    for i in range(10):
        for y in (5.55, 6.0):
            q = [p(i, y), p(i + 1, y), p(i + 1, y + .45), p(i, y + .45)]; s.flaeche(q, 'ffffff', 0); s.flaeche(q[::-1], 'e6e6e6', 0)
    s.fest()
@teil('gitter')
def _(s):                                          # Absperrgitter, 2 m
    for a, b in (((-.98, .1, 0), (-.98, 1.05, 0)), ((.98, .1, 0), (.98, 1.05, 0)), ((-.98, 1.05, 0), (.98, 1.05, 0)), ((-.98, .2, 0), (.98, .2, 0))): s.stab(a, b, .045, 'alu')
    for i in range(1, 14): s.stab((-.98 + i * .14, .2, 0), (-.98 + i * .14, 1.05, 0), .018, 'alu')
    for x in (-.7, .7): s.stab((x, .02, -.28), (x, .02, .28), .05, 'alu2'); s.stab((x, .02, 0), (x, .2, 0), .04, 'alu2')

# ============================== Zelte und Stände ==============================
@teil('pavillon')
def _(s):                                          # Pagoden-Zelt 3,9 m: geschwungenes Dach, bunter Rand, Seitenwände hinten
    R, n = 1.95, 6
    for x in (-1.85, 1.85):
        for z in (-1.85, 1.85): s.kiste(x, 0, z, .09, 2.35, .09, 'alu')
    for k in range(4):
        c, si = math.cos(k * math.pi / 2), math.sin(k * math.pi / 2); w = lambda x, y, z: (x * c + z * si, y, -x * si + z * c)
        prof = [(1.0, 2.35), (.72, 2.62), (.45, 3.0), (.22, 3.5), (.02, 4.1)]
        for (a, h1), (b, h2) in zip(prof, prof[1:]):
            q = [w(-R * a, h1, R * a), w(R * a, h1, R * a), w(R * b, h2, R * b), w(-R * b, h2, R * b)]; s.flaeche(q, 'putzweiss', .01); s.flaeche(q[::-1], 'd9d6cc', .01)
        s.bunt()
        for i in range(8):                         # der Rand mit Zacken
            a = -R + i * R / 4; q = [w(a + R / 8, 2.02, R + .01), w(a + R / 4, 2.12, R + .01), w(a + R / 4, 2.36, R + .01), w(a, 2.36, R + .01), w(a, 2.12, R + .01)]; s.flaeche(q, 'ffffff', 0); s.flaeche(q[::-1], 'dddddd', 0)
        s.fest()
    s.dreh(0, 0, [(.05, 4.05), (.05, 4.3), (.09, 4.36), (0, 4.45)], 'alu', 6)
    s.kiste(0, 0, -1.85, 3.65, 2.3, .03, 'efece2', m=1.2)
    s.kiste(0, 0, 1.2, 3.2, .95, .55, 'holzhell', m=1.2); s.kiste(0, .95, 1.2, 3.35, .06, .7, 'weiss')          # Theke
def stand(name, waren):
    @teil(name)
    def _(s):                                      # Verkaufswagen mit gestreifter Markise; waren(s) stellt etwas auf die Theke
        s.bunt().kiste(0, .35, -.2, 3.4, .75, 1.9, 'ffffff', m=1.2); s.fest()
        s.kiste(0, .3, -.2, 3.46, .08, 1.96, 'schwarz')
        s.kiste(0, 1.1, -1.1, 3.4, 1.4, .1, 'weiss', m=1.2)
        for x in (-1.65, 1.65): s.kiste(x, 1.1, -.2, .1, 1.4, 1.9, 'weiss', m=1.2)
        s.kiste(0, 2.5, -.2, 3.6, .14, 2.1, 'weiss'); s.kiste(0, 1.08, .82, 3.5, .06, .5, 'holzhell')
        s.kiste(0, 1.75, -1.02, 3, .04, .3, 'holzhell')
        for i in range(9): s.rolle(-1.3 + i * .32, 1.79, -1.0, .06, .05, .24, ('rot', 'gelb', 'blau', 'weiss')[i % 4], 6)
        for i in range(10):                        # Markise
            a, b = -1.75 + i * .35, -1.4 + i * .35; s.bunt() if i % 2 else s.fest()
            q = [(a, 2.12, 1.6), (b, 2.12, 1.6), (b, 2.55, .8), (a, 2.55, .8)]; s.flaeche(q, 'ffffff', 0); s.flaeche(q[::-1], 'd8d8d4', 0)
            q = [(a, 1.98, 1.61), (b, 1.98, 1.61), (b, 2.12, 1.61), (a, 2.12, 1.61)]; s.flaeche(q, 'ffffff', 0); s.flaeche(q[::-1], 'd8d8d4', 0)
        s.fest()
        s.glas()
        for x in (-1, 0, 1): s.kiste(x, 2.4, .2, .3, .06, .3, 'fff1cf', unten=True)
        s.fest()
        for x in (-1, 1): s.stab((x - .12, .3, -.2), (x + .12, .3, -.2), .5, 'schwarz')
        waren(s)
def eis(s):
    for i, f in enumerate(('rosa', 'f2e2b0', '7a4a30', '9fd0a0', 'gelb')): s.knubbel(-1 + i * .32, 1.2, .8, .13, [f, f], 1)
    s.rolle(1.2, 1.14, .8, .001, .2, .5, 'holzhell', 8, False)
    for y, r in ((1.75, .24), (1.98, .19), (2.14, .11)): s.knubbel(1.2, y, .8, r, ['rosa', 'f6c4d4'], 1)
def imbiss(s):
    for i in range(4): s.kiste(-1.1 + i * .3, 1.14, .8, .2, .05, .16, 'weiss'); s.kiste(-1.1 + i * .3, 1.19, .8, .07, .06, .2, 'b5653a')
    for i in range(3): s.rolle(.4 + i * .2, 1.14, .75, .05, .035, .22, ('rot', 'gelb', 'weiss')[i], 6)
    s.kiste(1.3, 1.14, .75, .4, .3, .3, 'alu')
def fanartikel(s):
    for i in range(5): s.kiste(-1.3 + i * .36, 1.14, .8, .3, .1, .3, ('rot', 'blau', 'gelb', 'matte', 'rosa')[i])
    for i in range(3):
        x = .75 + i * .3
        for k in range(10): a, b = k * .628, (k + 1) * .628; s.stab((x + .1 * math.cos(a), 1.52 + .13 * math.sin(a), .85), (x + .1 * math.cos(b), 1.52 + .13 * math.sin(b), .85), .02, ('rot', 'blau', 'gelb')[i])
        s.stab((x, 1.16, .85), (x, 1.4, .85), .03, 'schwarz')
stand('stand_eis', eis); stand('stand_imbiss', imbiss); stand('stand_fan', fanartikel)
@teil('leinwand')
def _(s):                                          # Rahmen für die Großleinwand: Bildfläche 1 × 1 (zieht das Spiel auf die echte Größe), auf Stahl-Gerüst
    s.kiste(0, 0, -.12, 1, 1, .2, 'schwarz', unten=True)
    for y in (0, 1): s.kiste(0, y - .02, .0, 1.03, .04, .3, 'stahl2', unten=True)
    for x in (-.5, .5): s.kiste(x, -.02, .0, .025, 1.04, .3, 'stahl2', unten=True)
@teil('geruest')
def _(s):                                          # ein Gerüst-Bein 0,6 × 1 (hoch) × 0,6, wird gestapelt
    for x in (-.28, .28):
        for z in (-.28, .28): s.stab((x, 0, z), (x, 1, z), .05, 'alu')
    for a, b in (((-.28, -.28), (.28, -.28)), ((.28, -.28), (.28, .28)), ((.28, .28), (-.28, .28)), ((-.28, .28), (-.28, -.28))): s.stab((a[0], .98, a[1]), (b[0], .98, b[1]), .035, 'alu'); s.stab((a[0], 0, a[1]), (b[0], .98, b[1]), .025, 'alu2')

# ============================== Stadion-Wände ==============================
# Jedes Stück ist 4 m breit. _e = Erdgeschoss (4 m hoch), _o = Obergeschoss (3,5 m hoch), _k = Kante ganz oben (0,8 m). z = 0 ist die Wandfläche.
def bogen(s, x, h0, r, hoch, z, farbe, tief, n=10, innen='schwarz', glas=False, wand=None, b=4, H=4):
    # Wand mit Rundbogen-Loch: links, rechts, oben herum
    pk = [(x + r * math.cos(math.pi * i / n), h0 + hoch + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
    aus = [(x + b / 2, h0 + hoch)] + [(x + b / 2 if i < n / 2 else x - b / 2, H) if i not in (0, n) else (x + (b / 2 if i == 0 else -b / 2), H) for i in range(n + 1)] 
    s.platte(x + r, h0, x + b / 2, h0 + hoch, z, farbe, 1.4); s.platte(x - b / 2, h0, x - r, h0 + hoch, z, farbe, 1.4)
    if h0 > 0: s.platte(x - r, 0, x + r, h0, z, farbe); s.platte(x + r, 0, x + b / 2, h0, z, farbe); s.platte(x - b / 2, 0, x - r, h0, z, farbe)
    oben = lambda i: (x + (b / 2) * (1 - 2 * i / n), H)
    s.flaeche([(x + r, h0 + hoch, z), (x + b / 2, h0 + hoch, z), (x + b / 2, H, z)], farbe, .02); s.flaeche([(x - b / 2, h0 + hoch, z), (x - r, h0 + hoch, z), (x - b / 2, H, z)], farbe, .02)
    for i in range(n):
        a, c = pk[i], pk[i + 1]; s.flaeche([(a[0], a[1], z), (*oben(i), z), (*oben(i + 1), z), (c[0], c[1], z)], farbe, .02)
        s.flaeche([(a[0], a[1], z), (c[0], c[1], z), (c[0], c[1], z - tief), (a[0], a[1], z - tief)], farbe, .02)       # Laibung
    s.flaeche([(x + r, h0, z), (x + r, h0 + hoch, z), (x + r, h0 + hoch, z - tief), (x + r, h0, z - tief)], farbe, .02); s.flaeche([(x - r, h0 + hoch, z), (x - r, h0, z), (x - r, h0, z - tief), (x - r, h0 + hoch, z - tief)], farbe, .02)
    if h0 > 0: s.flaeche([(x - r, h0, z), (x + r, h0, z), (x + r, h0, z - tief), (x - r, h0, z - tief)], farbe, .02)
    alt = s.art; s.art = GLAS if glas else FEST
    s.platte(x - r, h0, x + r, h0 + hoch, z - tief, innen)
    s.flaeche([(p[0], p[1], z - tief) for p in pk], innen, 0); s.art = alt
@teil('st_bogen_e')
def _(s):                                          # Stein mit Rundbögen (Rom, Monte-Carlo, alte Stadien)
    s.bunt(); bogen(s, 0, 0, 1.25, 1.75, 0, 'ffffff', .55, innen='3a3630')
    for x in (-2, 2): s.kiste(x, 0, .06, .5, 3.7, .16, 'f4f4f4'); s.kiste(x, 3.55, .08, .62, .2, .24, 'ffffff')
    s.kiste(0, 3.78, .1, 4, .24, .26, 'ffffff', unten=True)
    s.kiste(0, 3.0, .03, .32, .42, .12, 'ffffff', unten=True); s.fest()
@teil('st_bogen_o', False)
def _(s):
    s.bunt()
    for x in (-1, 1): bogen(s, x, .8, .55, 1.1, 0, 'ffffff', .35, 6, 'glas', True, b=2, H=3.5)
    for x in (-2, 2): s.kiste(x, 0, .05, .42, 3.3, .14, 'f4f4f4')
    s.kiste(0, 3.28, .1, 4, .22, .26, 'ffffff', unten=True); s.kiste(0, .72, .06, 3.4, .1, .18, 'ffffff', unten=True); s.fest()
@teil('st_bogen_k', False)
def _(s):
    s.bunt(); s.kiste(0, 0, .02, 4, .18, .5, 'ffffff', unten=True); s.kiste(0, .68, 0, 4, .12, .3, 'ffffff', unten=True)
    for i in range(10): s.kiste(-1.8 + i * .4, .18, 0, .14, .5, .14, 'f4f4f4')
    s.fest()
@teil('st_modern_e')
def _(s):                                          # helle Pfeiler, dazwischen Glas
    s.glas().platte(-1.8, .35, 1.8, 3.3, -.35, 'glas'); s.fest()
    s.platte(-1.8, 0, 1.8, .35, -.3, 'beton2')
    for x in (-.9, 0, .9): s.kiste(x, .35, -.33, .07, 2.95, .08, 'weiss')
    s.kiste(0, 2.4, -.33, 3.6, .07, .08, 'weiss')
    s.bunt()
    for x in (-2, 2): s.kiste(x, 0, -.1, .46, 4, .6, 'ffffff', m=1.4)
    s.kiste(0, 3.3, -.12, 3.6, .7, .5, 'f6f6f6', unten=True, m=1.4); s.fest()
@teil('st_modern_o', False)
def _(s):
    s.glas().platte(-1.8, .5, 1.8, 2.6, -.32, 'glas'); s.fest()
    for i in range(6): s.kiste(0, .55 + i * .36, .02, 3.6, .05, .3, 'weiss', unten=True)          # Sonnenschutz-Lamellen
    s.bunt()
    for x in (-2, 2): s.kiste(x, 0, -.1, .46, 3.5, .6, 'ffffff', m=1.4)
    s.kiste(0, 0, -.12, 3.6, .5, .5, 'f6f6f6', m=1.4); s.kiste(0, 2.6, -.12, 3.6, .9, .5, 'f6f6f6', unten=True, m=1.4); s.fest()
@teil('st_modern_k', False)
def _(s):
    s.bunt().kiste(0, 0, .06, 4, .3, .7, 'ffffff', unten=True); s.glas().kiste(0, .3, .2, 4, .46, .03, '9fc0d0'); s.fest(); s.kiste(0, .74, .2, 4, .06, .07, 'alu', unten=True)
    for x in (-2, 0): s.kiste(x, .3, .2, .05, .46, .06, 'alu')
@teil('st_stahl_e')
def _(s):                                          # sichtbare Stahlträger, dahinter Umgang (US Open, Miami, Cincinnati)
    s.platte(-2, 0, 2, 4, -1.0, 'beton2', 1.4)
    s.glas().platte(-1.5, .9, 1.5, 2.5, -.97, 'glas'); s.fest()
    for x in (-.75, .75): s.kiste(x, .9, -.95, .06, 1.6, .05, 'weiss')
    s.bunt()
    for x in (-2, 2):
        s.kiste(x, 0, .02, .3, 4, .3, 'ffffff', m=1.4); s.kiste(x, 3.1, -.45, .16, .16, .9, 'ffffff', unten=True); s.stab((x, 2.4, -.02), (x, 3.75, -.9), .13, 'ffffff')
    s.kiste(0, 3.72, -.45, 4, .28, 1.15, 'f4f4f4', unten=True); s.fest()
@teil('st_stahl_o', False)
def _(s):
    s.platte(-2, 0, 2, 3.5, -1.0, 'beton2', 1.4)
    s.bunt()
    for x in (-2, 2): s.kiste(x, 0, .02, .26, 3.5, .26, 'ffffff', m=1.4)
    s.stab((-1.9, .1, 0), (1.9, 3.2, 0), .12, 'ffffff'); s.stab((1.9, .1, -.02), (-1.9, 3.2, -.02), .12, 'ffffff')
    s.kiste(0, 3.24, -.45, 4, .26, 1.15, 'f4f4f4', unten=True); s.fest()
    for i in range(3): s.kiste(0, .35 + i * .33, -.08, 3.8, .045, .045, 'alu')                     # Geländer am Umgang
@teil('st_stahl_k', False)
def _(s):
    s.bunt().kiste(0, 0, .04, 4, .34, .5, 'ffffff', unten=True); s.fest()
    for i in range(2): s.kiste(0, .5 + i * .24, .1, 4, .05, .05, 'alu', unten=True)
    for x in (-2, 0): s.kiste(x, .3, .1, .06, .5, .06, 'alu')
def mauer(s, x0, h0, x1, h1, z, b=.42, h=.17):      # Ziegelmauer: jeder Stein eine kleine Fläche
    n = max(1, round((h1 - h0) / h))
    for j in range(n):
        y0, y1 = h0 + (h1 - h0) * j / n, h0 + (h1 - h0) * (j + 1) / n; k = max(1, round((x1 - x0) / b)); v = (j % 2) * .5
        ka = [x0] + [x0 + (x1 - x0) * (i + v) / k for i in range(1 if v == 0 else 0, k)] + [x1]
        for a, c in zip(ka, ka[1:]): s.flaeche([(a, y0, z), (c, y0, z), (c, y1, z), (a, y1, z)], wuerfel.choice(['ffffff', 'e9e9e9', 'f4f4f4', 'dcdcdc']), .04)
@teil('st_ziegel_e')
def _(s):                                          # Backstein mit hellen Bändern
    s.bunt(); mauer(s, -2, 0, -1.05, 3.6, 0, .6, .3); mauer(s, 1.05, 0, 2, 3.6, 0, .6, .3); mauer(s, -1.05, 2.9, 1.05, 3.6, 0, .6, .3); s.fest()
    s.glas().platte(-1.05, .5, 1.05, 2.9, -.25, 'glas'); s.fest(); s.platte(-1.05, 0, 1.05, .5, -.05, 'stein2')
    for x in (-1.05, 0, 1.05): s.kiste(x, .5, -.16, .1, 2.4, .2, 'weiss')
    s.kiste(0, 1.9, -.16, 2.1, .08, .2, 'weiss', unten=True); s.kiste(0, 2.86, .02, 2.4, .22, .12, 'weiss', unten=True); s.kiste(0, 3.6, .04, 4, .4, .24, 'weiss', unten=True); s.kiste(0, 0, .03, 4, .3, .12, 'stein2')
@teil('st_ziegel_o', False)
def _(s):
    s.bunt()
    mauer(s, -2, 0, 2, .8, 0, .6, .3); mauer(s, -2, 2.5, 2, 3.2, 0, .6, .3)
    for a, b in ((-2, -1.5), (-.4, .4), (1.5, 2)): mauer(s, a, .8, b, 2.5, 0, .5, .3)
    s.fest()
    for x in (-.95, .95):
        s.glas().platte(x - .55, .8, x + .55, 2.5, -.2, 'glas'); s.fest()
        for dx in (-.55, 0, .55): s.kiste(x + dx, .8, -.12, .07, 1.7, .16, 'weiss')
        s.kiste(x, 1.62, -.12, 1.1, .06, .14, 'weiss', unten=True); s.kiste(x, .7, .04, 1.3, .1, .18, 'weiss', unten=True); s.kiste(x, 2.5, .02, 1.3, .14, .1, 'weiss', unten=True)
    s.kiste(0, 3.2, .04, 4, .3, .24, 'weiss', unten=True)
@teil('st_efeu_e')
def _(s):                                          # Wimbledon: dunkelgrün gestrichen, weiße Fenster, Blumenkästen
    s.kiste(0, 0, -.1, 4, 4, .2, '2c4a38', m=1.4)
    for x in (-1, 1):
        s.kiste(x, .75, .0, 1.35, 2.15, .1, 'weiss', unten=True); s.glas().platte(x - .6, .83, x + .6, 2.82, .06, 'glas'); s.fest()
        for dx in (-.2, .2): s.kiste(x + dx, .83, .07, .045, 2, .03, 'weiss')
        for y in (1.5, 2.15): s.kiste(x, y, .07, 1.2, .045, .03, 'weiss')
        s.kiste(x, .5, .2, 1.45, .26, .34, '1f3628', unten=True)
        for i in range(12): s.knubbel(x - .62 + i * .113, .84 + (i % 2) * .07, .24 + (i % 3) * .05, .1, [('lila', 'weiss', 'lila2', 'blatt')[i % 4], 'blatt2'], 1)
    s.kiste(0, 3.75, .06, 4, .25, .3, 'weiss', unten=True)
def efeu(s, x0, x1, h0, h1, z, n, loecher=()):
    for i in range(n):
        p = Vector((wuerfel.uniform(x0, x1), wuerfel.uniform(h0, h1), z + wuerfel.uniform(.03, .16)))
        if any(a < p.x < c and b < p.y < d for a, b, c, d in loecher): continue
        t = Vector((wuerfel.uniform(-.5, .5), wuerfel.uniform(-.1, .7), 1)).normalized(); a = t.cross(Vector((.2, .9, .3))).normalized(); b = t.cross(a); g = wuerfel.uniform(.12, .2)
        j = len(s.p); s.flaeche([p - a * g, p - b * g * .8, p + a * g, p + b * g * .8], ('blatt', 'blatt3', 'blatt', '5f9a3c')[i % 4], .16)
        for k in range(4): s.n[j + k] = (Vector((0, .35, 1)) + t * .3).normalized()
@teil('st_efeu_o', False)
def _(s):
    s.kiste(0, 0, -.1, 4, 3.5, .2, '27432f', m=1.4); L_ = [(-1.5, .85, -.5, 2.55), (.5, .85, 1.5, 2.55)]
    for x in (-1, 1):
        s.kiste(x, .85, .06, 1, 1.7, .1, 'weiss', unten=True); s.glas().platte(x - .43, .92, x + .43, 2.48, .12, 'glas'); s.fest(); s.kiste(x, .92, .13, .045, 1.56, .03, 'weiss'); s.kiste(x, 1.68, .13, .86, .045, .03, 'weiss')
    efeu(s, -2, 2, 0, 3.5, 0, 420, L_)
@teil('st_efeu_k', False)
def _(s): s.kiste(0, 0, .05, 4, .3, .4, 'weiss', unten=True); s.kiste(0, .3, 0, 4, .4, .1, '2c4a38'); s.kiste(0, .7, 0, 4, .1, .2, 'weiss', unten=True)
def gitterwand(name, h, unten):
    @teil(name, unten)
    def _(s):                                      # senkrechte Metall-Lamellen vor einer dunklen Wand (Madrid, Turin, moderne Hallen)
        a = .9 if unten else 0
        s.platte(-2, 0, 2, h, -.3, '4a525a', 1.4)
        if unten: s.glas().platte(-2, 0, 2, 2.6, -.26, 'glas'); s.fest(); [s.kiste(x, 0, -.22, .07, 2.6, .08, 'stahl2') for x in (-2, -1, 0, 1)]
        s.bunt()
        for i in range(16): s.kiste(-1.875 + i * .25, 2.6 if unten else 0, -.02, .1, h - (2.6 if unten else 0), .3, 'ffffff' if i % 4 else 'e4e4e4', unten=unten)
        s.kiste(0, h - .14, .02, 4, .14, .36, 'f4f4f4', unten=True); s.fest()
gitterwand('st_lamellen_e', 4, True); gitterwand('st_lamellen_o', 3.5, False)
@teil('st_rohr')
def _(s):                                          # Rückseite einer Stahlrohr-Tribüne: Gerüst, darüber ein buntes Banner (4 m × 4 m)
    for x in (-2, 0): s.stab((x, 0, .02), (x, 4, .02), .09, 'alu'); s.stab((x, 0, -.8), (x, 4, -.8), .07, 'alu2')
    for y in (.1, 1.4, 2.7): s.stab((-2, y, .02), (2, y, .02), .07, 'alu'); s.stab((-2, y, -.8), (2, y, -.8), .06, 'alu2')
    for x in (-2, 0): s.stab((x, .1, .02), (x + 2, 1.4, .02), .055, 'alu2'); s.stab((x + 2, 1.4, .02), (x, 2.7, .02), .055, 'alu2')
    s.platte(-2, 0, 2, 4, -1.1, '4a5058')
    s.bunt().kiste(0, 2.75, .06, 4, 1.25, .05, 'ffffff', unten=True); s.fest(); s.kiste(0, 3.95, .02, 4, .08, .12, 'alu', unten=True)
@teil('portal')
def _(s):                                          # Eingang ins Stadion: Rahmen, zwei Glastüren, Vordach, zwei Pflanzkübel
    s.kiste(0, 0, -.1, 3.5, 3.35, .5, 'putzweiss', m=1.4)
    s.kiste(0, 0, .16, 2.6, 2.75, .04, 'stahl2')
    for x in (-.62, .62):
        s.glas().platte(x - .56, .1, x + .56, 2.35, .2, 'glas'); s.fest()
        for dx in (-.59, .59): s.kiste(x + dx, 0, .2, .07, 2.42, .06, 'alu')
        s.kiste(x, 2.36, .2, 1.24, .08, .06, 'alu', unten=True); s.kiste(x, 0, .2, 1.24, .12, .06, 'alu')
        s.stab((x - .42 * (1 if x > 0 else -1), .95, .27), (x - .42 * (1 if x > 0 else -1), 1.4, .27), .04, 'weiss')
    s.bunt().kiste(0, 2.8, .75, 3.9, .22, 1.7, 'ffffff', unten=True, m=1.2); s.fest()
    s.glas(); [s.kiste(x, 2.78, .7, .22, .03, .22, 'fff1cf', unten=True) for x in (-1.2, 0, 1.2)]; s.fest()
    for x in (-1.8, 1.8): s.kiste(x, 0, 1.45, .12, 2.8, .12, 'stahl2')
    s.kiste(0, 0, .75, 3.0, .03, 1.3, '5a4a42')

# ============================== Häuser ==============================
# Wandstücke: 3 m breit, 3 m hoch, z = 0 ist die Wandfläche. Die Wandfarbe ist bunt (= kommt aus dem Lageplan).
def fenster(s, x, h, b, ho, rahmen='weiss', kreuz=(1, 1), tief=.12, bank=True, wand='ffffff', W=3, H=3):
    # Wand mit einem Loch, darin Rahmen und Glas
    s.bunt(); s.platte(-W / 2, 0, x - b / 2, H, 0, wand, 1); s.platte(x + b / 2, 0, W / 2, H, 0, wand, 1); s.platte(x - b / 2, 0, x + b / 2, h, 0, wand, 1); s.platte(x - b / 2, h + ho, x + b / 2, H, 0, wand, 1)
    a, c, u, o = x - b / 2, x + b / 2, h, h + ho
    for q in ([(a, u, 0), (a, o, 0), (a, o, -tief), (a, u, -tief)][::-1], [(c, u, 0), (c, o, 0), (c, o, -tief), (c, u, -tief)], [(a, o, 0), (c, o, 0), (c, o, -tief), (a, o, -tief)][::-1], [(a, u, 0), (c, u, 0), (c, u, -tief), (a, u, -tief)]): s.flaeche(q, wand, 0)
    s.glas().platte(a, u, c, o, -tief, 'glas'); s.fest()
    for q in (a + .04, c - .04): s.kiste(q, u, -tief + .03, .08, ho, .06, rahmen)
    for q in (u, o - .08): s.kiste(x, q, -tief + .03, b, .08, .06, rahmen, unten=True)
    for i in range(1, kreuz[0] + 1): s.kiste(a + b * i / (kreuz[0] + 1), u, -tief + .025, .045, ho, .05, rahmen)
    for i in range(1, kreuz[1] + 1): s.kiste(x, u + ho * i / (kreuz[1] + 1), -tief + .025, b, .045, .05, rahmen, unten=True)
    if bank: s.kiste(x, h - .07, .06, b + .2, .07, .16, 'stein')
def laeden(s, x, h, b, ho, farbe):                 # offene Fensterläden mit Lamellen
    for sg in (-1, 1):
        c = x + sg * (b / 2 + .27); s.kiste(c, h - .02, .035, .48, ho + .04, .05, farbe)
        for i in range(int(ho / .16)): s.kiste(c, h + .06 + i * .16, .07, .38, .07, .02, farbe)
@teil('w_europa', False)
def _(s): fenster(s, 0, .95, 1.1, 1.45, kreuz=(1, 1)); laeden(s, 0, .95, 1.1, 1.45, '5f7f6b')
@teil('w_mittelmeer', False)
def _(s): fenster(s, 0, .85, 1.0, 1.6, 'holzdunkel', (1, 2)); laeden(s, 0, .85, 1.0, 1.6, '3f7f7a'); s.bunt().kiste(0, 2.55, .03, 1.35, .12, .1, 'ffffff', unten=True); s.fest()
@teil('w_england', False)
def _(s):                                          # Backstein, weiße Schiebefenster
    s.bunt(); mauer(s, -1.5, 0, 1.5, .9, 0, .5, .15); mauer(s, -1.5, 2.45, 1.5, 3, 0, .5, .15); mauer(s, -1.5, .9, -.6, 2.45, 0, .45, .155); mauer(s, .6, .9, 1.5, 2.45, 0, .45, .155); s.fest()
    s.glas().platte(-.6, .9, .6, 2.45, -.1, 'glas'); s.fest()
    for x in (-.56, .56): s.kiste(x, .9, -.05, .09, 1.55, .1, 'weiss')
    for y in (.9, 1.63, 2.37): s.kiste(0, y, -.05, 1.2, .08, .1, 'weiss', unten=True)
    for x in (-.2, .2): s.kiste(x, .9, -.07, .04, 1.55, .05, 'weiss')
    s.kiste(0, .8, .07, 1.45, .1, .2, 'weiss', unten=True); s.kiste(0, 2.45, .02, 1.45, .2, .08, 'stein', unten=True)
@teil('w_usa', False)
def _(s):                                          # Holzbretter waagerecht
    s.glas().platte(-.6, .9, .6, 2.4, -.02, 'glas'); s.bunt()
    for i in range(12):
        y = i * .25
        for a, b in (((-1.5, 1.5),) if y < .74 or y >= 2.49 else ((-1.5, -.6), (.6, 1.5))): s.flaeche([(a, y, .05), (b, y, .05), (b, y + .25, .0), (a, y + .25, .0)], 'ffffff', .02); s.flaeche([(a, y, 0), (b, y, 0), (b, y, .05), (a, y, .05)], 'bbbbbb', 0)
    s.fest()
    for x in (-.66, .66): s.kiste(x, .8, .05, .14, 1.75, .08, 'weiss')
    for y in (.75, 2.4): s.kiste(0, y, .06, 1.6, .14, .1, 'weiss', unten=True)
    s.kiste(0, .9, .02, .05, 1.5, .05, 'weiss'); s.kiste(0, 1.62, .02, 1.2, .05, .05, 'weiss', unten=True)
@teil('w_alpen', False)
def _(s):                                          # Holzhaus: Balkenwand, Fensterläden, Blumenkasten
    s.glas().platte(-.5, 1, .5, 2.2, -.02, 'glas'); s.bunt()
    for i in range(12):
        y = i * .25
        for a, b in (((-1.5, 1.5),) if y < .99 or y >= 2.24 else ((-1.5, -.5), (.5, 1.5))): s.kiste((a + b) / 2, y + .015, 0, b - a, .22, .1, 'ffffff' if i % 2 else 'eeeeee')
    s.fest(); s.platte(-1.5, 0, 1.5, 3, -.03, 'holzdunkel') if False else None
    for x in (-.5, 0, .5): s.kiste(x, 1, .06, .08, 1.25, .06, 'weiss')
    for y in (.96, 2.2): s.kiste(0, y, .06, 1.1, .08, .08, 'weiss', unten=True)
    for x in (-.78, .78): s.kiste(x, 1, .08, .44, 1.25, .05, '4a6b46'); s.kiste(x, 1.55, .11, .16, .16, .02, 'weiss')
    s.kiste(0, .72, .2, 1.3, .22, .26, 'holzdunkel', unten=True)
    for i in range(11): s.knubbel(-.58 + i * .116, .98 + (i % 2) * .06, .22 + (i % 3) * .04, .09, [('rot', 'blatt', 'rosa')[i % 3], 'blatt2'], 1)
@teil('w_wueste', False)
def _(s):                                          # Lehmhaus: runde Kanten, tiefe Fenster, Holzbalken unter dem Dach
    fenster(s, 0, 1.0, .9, 1.25, 'holzdunkel', (1, 0), .28, False)
    for x in (-1, 0, 1): s.dreh(x, 0, [(0, 0)], 'holzdunkel') if False else s.stab((x, 2.72, -.05), (x, 2.72, .32), .15, 'holzdunkel')
    s.kiste(0, 2.26, .05, 1.3, .14, .14, 'holzhell', unten=True)
@teil('w_asien', False)
def _(s):                                          # weißer Putz, dunkles Fachwerk, Papierfenster
    s.bunt().platte(-1.5, 0, 1.5, 3, 0, 'ffffff', 1); s.fest()
    for x in (-1.5, -.8, .8): s.kiste(x, 0, .03, .14, 3, .1, '4a3226')
    for y in (.75, 2.3, 2.86): s.kiste(0, y, .03, 3, .13, .1, '4a3226', unten=True)
    s.glas().platte(-.72, .88, .72, 2.3, .015, 'f4ead2'); s.fest()
    for i in range(1, 6): s.kiste(-.72 + i * .24, .88, .03, .035, 1.42, .04, '4a3226')
    for i in range(1, 4): s.kiste(0, .88 + i * .355, .03, 1.44, .035, .04, '4a3226', unten=True)
@teil('w_modern', False)
def _(s):                                          # Glas von Decke bis Boden, schlanke Rahmen, ein Sonnenschutz
    s.glas().platte(-1.5, .28, 1.5, 2.6, -.1, 'glas'); s.bunt().kiste(0, 2.6, -.05, 3, .4, .3, 'ffffff', unten=True); s.kiste(0, 0, -.05, 3, .28, .3, 'ffffff'); s.fest()
    for x in (-1.5, -.5, .5): s.kiste(x, .28, -.07, .07, 2.32, .1, 'schwarz')
    s.kiste(0, 1.9, -.07, 3, .06, .08, 'schwarz', unten=True)
    for i in range(3): s.kiste(0, 2.62, .16 + i * .14, 3, .035, .09, 'holzhell', unten=True)
@teil('w_halle', False)
def _(s):                                          # Halle: Trapezblech mit Lichtband oben
    s.bunt()
    for i in range(12): x = -1.5 + i * .25; s.platte(x, 0, x + .13, 2.3, .05, 'ffffff', 1.2); s.platte(x + .17, 0, x + .21, 2.3, 0, 'e2e2e2', 1.2); s.flaeche([(x + .13, 0, .05), (x + .17, 0, 0), (x + .17, 2.3, 0), (x + .13, 2.3, .05)], 'dddddd', 0); s.flaeche([(x + .21, 0, 0), (x + .25, 0, .05), (x + .25, 2.3, .05), (x + .21, 2.3, 0)], 'f2f2f2', 0)
    s.fest(); s.glas().platte(-1.5, 2.3, 1.5, 2.85, .02, 'glas'); s.fest(); s.kiste(0, 2.85, .02, 3, .15, .12, 'weiss', unten=True)
    for x in (-1.5, -.5, .5): s.kiste(x, 2.3, .03, .06, .55, .06, 'weiss')
@teil('w_glas', False)
def _(s):                                          # Gewächshaus
    s.glas().platte(-1.5, .4, 1.5, 3, 0, 'b8d4d0'); s.fest(); s.kiste(0, 0, 0, 3, .4, .16, 'stein')
    for i in range(4): s.kiste(-1.5 + i, .4, .02, .06, 2.6, .07, 'weiss')
    for y in (1.3, 2.2, 2.92): s.kiste(0, y, .02, 3, .05, .06, 'weiss', unten=True)
@teil('w_hotel', False)
def _(s):                                          # Hotelzimmer mit Balkon
    s.bunt().platte(-1.5, 0, 1.5, 3, 0, 'ffffff', 1); s.kiste(0, 0, .45, 2.7, .12, .9, 'ffffff', unten=True); s.fest()
    s.glas().platte(-.95, .12, .95, 2.35, .02, 'glas'); s.fest()
    for x in (-.95, 0, .95): s.kiste(x, .12, .03, .07, 2.23, .06, 'weiss')
    s.kiste(0, 2.35, .03, 2, .08, .06, 'weiss', unten=True); s.kiste(0, 1.0, .87, 2.7, .05, .05, 'weiss', unten=True)
    for i in range(14): s.kiste(-1.3 + i * .2, .12, .87, .025, .88, .025, 'weiss')
@teil('w_turm', False)
def _(s):                                          # Hochhaus aus Glas (weit weg, wenige Flächen)
    s.glas().platte(-1.5, .7, 1.5, 3, 0, 'glas'); s.bunt().platte(-1.5, 0, 1.5, .7, .06, 'ffffff'); s.flaeche([(-1.5, .7, .06), (1.5, .7, .06), (1.5, .7, 0), (-1.5, .7, 0)], 'ffffff', 0); s.platte(-1.5, .7, -1.36, 3, .05, 'ffffff'); s.fest()
@teil('w_wohn', False)
def _(s):                                          # Wohnblock
    s.bunt().platte(-1.5, 0, 1.5, .9, 0, 'ffffff'); s.platte(-1.5, 2.4, 1.5, 3, 0, 'ffffff'); s.platte(-1.5, .9, -.95, 2.4, 0, 'ffffff'); s.platte(.95, .9, 1.5, 2.4, 0, 'ffffff'); s.platte(-.1, .9, .1, 2.4, 0, 'ffffff'); s.fest()
    for x in (-.525, .525): s.glas().platte(x - .425, .9, x + .425, 2.4, -.08, 'glas'); s.fest()
    s.kiste(0, .84, .05, 2.1, .07, .1, 'weiss')
def tuerblatt(s, x, b, h, farbe, z=.08, glas=True):
    s.kiste(x, .04, z, b, h, .07, farbe)
    if glas: s.glas().platte(x - b * .3, h * .42, x + b * .3, h * .9, z + .037, 'glas'); s.fest()
    else: [s.kiste(x, h * k, z + .03, b * .62, h * .36, .03, farbe) for k in (.1, .54)]
    s.kiste(x + b * .36, h * .45, z + .06, .04, .16, .05, 'gelb')
def tuer(name, rahmen, blatt, dach):
    @teil(name)
    def _(s):                                      # Doppeltür mit Rahmen, Stufe und kleinem Vordach (1,9 m breit)
        s.kiste(0, 0, .02, 1.9, 2.55, .1, rahmen); s.kiste(0, .0, .09, 1.5, 2.3, .03, 'schwarz')
        tuerblatt(s, -.37, .72, 2.2, blatt); tuerblatt(s, .37, .72, 2.2, blatt)
        s.kiste(0, 0, .4, 1.9, .05, .8, 'stein2')
        if dach == 'markise':
            for i in range(6):
                a, b = -1.2 + i * .4, -.8 + i * .4; s.bunt() if i % 2 == 0 else s.fest()
                q = [(a, 2.45, 1.1), (b, 2.45, 1.1), (b, 2.95, .05), (a, 2.95, .05)]; s.flaeche(q, 'ffffff', 0); s.flaeche(q[::-1], 'd8d8d4', 0)
                q = [(a, 2.3, 1.11), (b, 2.3, 1.11), (b, 2.45, 1.11), (a, 2.45, 1.11)]; s.flaeche(q, 'ffffff', 0); s.flaeche(q[::-1], 'd8d8d4', 0)
            s.fest()
        elif dach == 'giebel':
            for sg in (-1, 1):
                q = [(sg * 1.25, 2.6, .95), (0, 3.15, .95), (0, 3.15, 0), (sg * 1.25, 2.6, 0)]; q = q if sg < 0 else q[::-1]; q = q[::-1] if (Vector(q[1]) - Vector(q[0])).cross(Vector(q[2]) - Vector(q[0])).y < 0 else q
                s.bunt().flaeche(q, 'ffffff', .02); s.fest().flaeche(q[::-1], 'holzdunkel', .02); s.stab((sg * 1.05, 1.9, .05), (sg * 1.05, 2.65, .8), .09, 'holzdunkel')
            s.flaeche([(-1.15, 2.6, .9), (1.15, 2.6, .9), (0, 3.1, .9)], 'weiss', 0)
        else: s.bunt().kiste(0, 2.62, .5, 2.4, .12, 1.1, 'ffffff', unten=True); s.fest(); s.glas().kiste(0, 2.59, .5, .5, .03, .2, 'fff1cf', unten=True); s.fest()
tuer('tuer_holz', 'weiss', 'matte', 'giebel'); tuer('tuer_markise', 'weiss', 'holzhell', 'markise'); tuer('tuer_glas', 'stahl2', 'alu', 'platte')
# Dächer: ein 1 m langes Stück (entlang x). Die Spannweite ist 1 (z −0,5 … +0,5), die Höhe 1 – das Spiel zieht es auf die Maße des Hauses.
def dach(name, reihen, stufe, kurve=0, first=True, n=3, glas=False):
    @teil(name, False)
    def _(s):
        hoch = lambda t: (t ** (1 + kurve))          # t: 0 = Traufe, 1 = First
        for sg in (-1, 1):
            for j in range(reihen):
                t0, t1 = j / reihen, (j + 1) / reihen; P = lambda t, x, dy=0: Vector((x, hoch(t) + dy, sg * (.5 - .5 * t)))
                for i in range(n):
                    a, b = -.5 + i / n, -.5 + (i + 1) / n; q = [P(t0, a, stufe), P(t0, b, stufe), P(t1, b, 0), P(t1, a, 0)]
                    q = q if sg > 0 else q[::-1]; s.art = GLAS if glas else BUNT; s.flaeche(q, 'b8d4d0' if glas else 'ffffff', 0 if glas else .09)
                    if stufe: q = [P(t0, a), P(t0, b), P(t0, b, stufe), P(t0, a, stufe)]; s.flaeche(q if sg > 0 else q[::-1], '9a9a9a', 0)
                if glas: s.fest(); s.stab(P(t0, -.5, .01), P(t0, .5, .01), .02, 'weiss')
            if glas: s.fest(); s.stab(P(0, 0, .01) if False else Vector((0, .01, sg * .5)), Vector((0, 1.01, 0)), .03, 'weiss')
        if not glas:
            s.fest()
            s.flaeche([(-.5, 0, -.5), (.5, 0, -.5), (.5, 0, .5), (-.5, 0, .5)], 'holzdunkel', 0)                    # Unterseite
        if first: s.bunt().kiste(0, .985, 0, 1.0, .05, .035, 'd0d0d0'); s.fest()
dach('dach_ziegel', 9, .045); dach('dach_schiefer', 7, .025); dach('dach_asien', 8, .035, .45); dach('dach_blech', 1, 0, 0, True, 4); dach('dach_glas', 3, 0, 0, True, 1, True)
@teil('giebel', False)
def _(s):                                          # Dreieck an der Stirnseite (zeigt nach +z), 1 breit, 1 hoch
    s.bunt().flaeche([(-.5, 0, 0), (.5, 0, 0), (0, 1, 0)], 'ffffff', 0); s.fest()
    for sg in (-1, 1): s.stab((sg * .5, .0, .02), (0, 1.0, .02), .035, 'weiss')
@teil('giebel_rund', False)
def _(s):
    s.bunt().flaeche([(.5 * math.cos(math.pi * i / 16), math.sin(math.pi * i / 16), 0) for i in range(17)], 'ffffff', 0); s.fest()
    s.glas().flaeche([(.3 * math.cos(math.pi * i / 12), .1 + .6 * math.sin(math.pi * i / 12), .004) for i in range(13)], 'glas', 0); s.fest()
@teil('dach_tonne', False)
def _(s):                                          # gewölbtes Hallendach, 1 m lang, Spannweite 1, Höhe 1
    n = 14
    for i in range(n):
        a, b = math.pi * i / n, math.pi * (i + 1) / n; q = [(-.5, math.sin(a), .5 * math.cos(a)), (.5, math.sin(a), .5 * math.cos(a)), (.5, math.sin(b), .5 * math.cos(b)), (-.5, math.sin(b), .5 * math.cos(b))]
        mitte = i in (6, 7); s.art = GLAS if mitte else BUNT; s.flaeche(q, 'c4d8dc' if mitte else 'ffffff', 0 if mitte else .03)
    s.bunt().kiste(-.5, 0, 0, .04, .01, 1, 'cccccc'); s.fest()
    for i in range(n): a, b = math.pi * i / n, math.pi * (i + 1) / n; s.stab((-.5, math.sin(a) * 1.01, .505 * math.cos(a)), (-.5, math.sin(b) * 1.01, .505 * math.cos(b)), .02, 'alu')
@teil('attika', False)
def _(s): s.bunt().kiste(0, 0, 0, 1, .45, .22, 'ffffff', unten=True); s.fest(); s.kiste(0, .45, 0, 1, .06, .3, 'weiss', unten=True)          # Mauerkante um ein Flachdach (1 m)
@teil('dachkram', False)
def _(s):                                          # Technik auf dem Flachdach: Lüftung, Rohr, Solarplatten
    s.kiste(-1.2, 0, 0, 1.2, .75, 1, 'alu'); s.dreh(-1.2, 0, [(.35, .75), (.35, .85), (0, .85)], 'stahl2', 10); s.kiste(-.2, 0, .5, .3, 1, .3, 'beton')
    for i in range(2):
        x = .6 + i * 1.05; q = [(x - .48, .15, .6), (x + .48, .15, .6), (x + .48, .7, -.3), (x - .48, .7, -.3)]; s.flaeche(q, '24406a', 0); s.flaeche(q[::-1], 'alu2', 0)
        for dx in (-.45, .45): s.stab((x + dx, 0, -.28), (x + dx, .7, -.28), .04, 'alu2')
@teil('schornstein', False)
def _(s): s.kiste(0, -.8, 0, .6, 1.9, .5, 'ziegel', m=.5); s.kiste(0, 1.1, 0, .72, .1, .62, 'stein2', unten=True); s.dreh(0, 0, [(.1, 1.2), (.09, 1.5), (0, 1.5)], 'ziegel3', 8)
@teil('balkon', False)
def _(s):                                          # Holzbalkon mit Blumen (Alpen), 3 m breit
    s.kiste(0, 0, .5, 3, .12, 1.0, 'holzhell', unten=True); s.kiste(0, .95, .97, 3, .08, .08, 'holzdunkel', unten=True)
    for i in range(15): s.kiste(-1.4 + i * .2, .12, .97, .11, .83, .03, 'holzhell')
    for i in range(22): s.knubbel(-1.42 + i * .135, 1.1 + (i % 2) * .05, 1.02, .1, [('rot', 'blatt', 'rosa', 'blatt2')[i % 4], 'blatt2'], 1)
    for x in (-1.45, 1.45): s.stab((x, -.55, .05), (x, 0, .85), .1, 'holzdunkel')

# ============================== Fertig machen ==============================
def exportieren(ziel):
    bpy.ops.wm.read_factory_settings(use_empty=True); szene = bpy.context.scene; gesamt = 0
    nur = [a[4:] for a in sys.argv if a.startswith('nur=')]
    for name, f, boden in bau:
        if nur and not any(name.startswith(n) for n in nur): continue
        s = Stein(name); wuerfel.seed(name); f(s)
        grund = Stein('grund'); grund.flaeche([(-9, -.004, 9), (9, -.004, 9), (9, -.004, -9), (-9, -.004, -9)], 'ffffff')
        hell = schattieren([s] + ([grund] if boden else []), 28, 1.6 if name.startswith(('w_', 'st_', 'tuer', 'portal')) else 3.0)[0]
        me = bpy.data.meshes.new(name); me.from_pydata([(p.x, -p.z, p.y) for p in s.p], [], s.f)
        ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); i = 0
        for q, c, a, h in zip(s.f, s.c, s.a, hell):
            for k, w in zip(q, h):
                if a == GLAS: w = 1
                elif k in s.n: w = .45 + .55 * w                         # Blätter liegen dicht aufeinander: nicht zu dunkel werden lassen
                ca.data[i].color = (c[0] * w, c[1] * w, c[2] * w, a); i += 1
        if s.n:                                                       # eigene Licht-Richtungen für Blätter
            me.update(); no = []
            fl = {j: Vector(p.normal) for p in me.polygons for j in p.vertices}
            for v in range(len(s.p)): n = s.n.get(v); no.append((n.x, -n.z, n.y) if n else tuple(fl.get(v, (0, 0, 1))))
            me.normals_split_custom_set_from_vertices(no)
        elif name.endswith('_fern') and 'fichte' not in name and 'palme' not in name: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        mat = bpy.data.materials.get('BS') or bpy.data.materials.new('BS'); mat.use_nodes = True
        if not mat.node_tree.nodes.get('Farbe'):
            b = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); vc = mat.node_tree.nodes.new('ShaderNodeVertexColor'); vc.name = 'Farbe'; vc.layer_name = 'Col'
            mat.node_tree.links.new(vc.outputs[0], b.inputs['Base Color']); mat.node_tree.links.new(vc.outputs[1], b.inputs['Alpha'])
        me.materials.append(mat); szene.collection.objects.link(bpy.data.objects.new(name, me))
        n = sum(len(q) - 2 for q in s.f); gesamt += n; print(f'{name:18s}{n:6d} Dreiecke', flush=True)
    print('zusammen', gesamt); bpy.ops.export_scene.gltf(filepath=ziel, export_format='GLB', export_vertex_color='ACTIVE', export_yup=True)
if __name__ == '__main__': exportieren(next(a for a in sys.argv[1:] if a.endswith('.glb')))
