# Powershot – Schläge und Bereitschaft als Bewegung, gebaut mit Blender.
#
#   python tools/blender/bewegungen.py            schreibt assets/schlag.json (braucht: pip install bpy)
#   python tools/blender/bewegungen.py x.blend    legt dazu eine Blender-Datei ab: dort sieht man das Skelett und kann jede Kurve anfassen
#
# So geht es: In Blender steht ein Skelett. Hüfte, Oberkörper, beide Füße, beide Hände und der Schläger haben je einen „Griff“,
# und für ein paar wichtige Augenblicke (Zeit 0 = der Ball wird getroffen) steht in den Listen unten, wo jeder Griff ist.
# Blender zieht weiche Kurven dazwischen und rechnet Knie und Ellbogen aus (das heißt IK). Danach wird 60-mal pro Sekunde
# aufgeschrieben, wo jedes Gelenk ist. Das Spiel spielt diese Datei ab wie eine echte Aufnahme (js/mocap.js).
#
# Worauf es bei einem guten Schlag ankommt – und was man in den Listen wiederfindet:
#   · Zuerst drehen sich die Schultern weg, die Knie beugen sich (hz wird kleiner), das Gewicht geht auf das hintere Bein.
#   · Nach vorn beginnt die HÜFTE (hy), dann kommen die Schultern (tw), dann der Arm und ganz zuletzt der Schläger. Wie eine Peitsche.
#   · Die Beine drücken nach oben, die hintere Ferse hebt ab und der Fuß dreht mit.
#   · Der Blick bleibt beim Treffen am Ball.
#
# Alle Orte sind [vor, seite, hoch] in Metern, seite + = Schlaghand (Rechtshänder: rechts).
import bpy, sys, json, math, os
from mathutils import Vector, Matrix, Quaternion

HIER = os.path.dirname(os.path.abspath(__file__))
ZIEL = os.path.join(HIER, '..', '..', 'assets', 'schlag.json')
FPS = 60
# Maße der Spielfigur (wie DIM_REAL in js/avatar.js)
OBERARM, UNTERARM, OBERBEIN, UNTERBEIN, SCHULTER, HUEFTE, BRUST, HALS = 0.275, 0.347, 0.42, 0.425, 0.192, 0.09, 0.48, 0.145
KNOECHEL = Vector((-0.13, 0, 0.066))      # vom Fußballen zum Knöchel
BALLEN = 0.024                            # so hoch liegt der Fußballen über dem Boden

b3 = lambda p: Vector((p[0], -p[1], p[2]))         # Spiel → Blender (dort zeigt y nach links)
s3 = lambda v: [round(v.x, 3), round(-v.y, 3), round(v.z, 3)]

# ---------------------------------------------------------------------------------------------------------------
# Die Bewegungen. Jede Zeile: (Zeit, { … }). Was in einer Zeile fehlt, wird einfach nicht festgehalten (die Kurve läuft weiter).
#   h = Hüfte [vor, seite, hoch]   hy = Drehung der Hüfte   tw = Drehung der Schultern (− = Schlagschulter hinten)
#   ln = Vorlage [vor, seite]      sR = Schlagschulter hochziehen
#   r = Schlaghand, d = wohin der Schläger zeigt, n = wohin die Bespannung schaut (nur beim Treffen nötig), rl = Extra-Drehung um den Griff
#   l = andere Hand: Ort, 'g' = mit am Griff, 't' = stützt den Schläger am Hals
#   R / L = Fußballen [vor, seite, hoch, Zehen nach außen, Ferse hoch]
#   b = wohin der Kopf schaut (Ort)
# ---------------------------------------------------------------------------------------------------------------
FERN = [8, 0, 1.2]
BEREIT = dict(h=[0, 0, .82], hy=0, tw=0, ln=[.20, 0], r=[.36, .10, 1.00], d=[.35, -.75, .55], l='t', R=[.10, .31, 0, .25, .12], L=[.10, -.31, 0, -.25, .12], b=FERN, sR=0)
def von(**k): return {**BEREIT, **k}

VH_TREFF = [.45, 1.05, .98]
RH_TREFF = [.45, -.90, .98]

BEWEGUNG = {
  # ---------------- Vorhand Topspin: offene Stellung, Schleife hinten, Ausschwung über die andere Schulter ----------------
  'fh_ts': dict(hitY=.98, keys=[
    (-.95, BEREIT),
    (-.74, dict(h=[-.02, .05, .84], hy=-.30, tw=-.50, ln=[.12, .03], r=[.18, .32, 1.14], d=[.05, .05, 1], l='t', R=[.02, .40, .05, .75, .1], L=[.10, -.30, 0, .05, .25], b=FERN)),
    (-.46, dict(h=[-.06, .13, .79], hy=-.80, tw=-1.30, ln=[.05, .10], r=[-.16, .50, 1.36], d=[-.35, .10, .93], l=[.42, .44, 1.22], R=[-.08, .44, 0, 1.05, 0], L=[.16, -.24, 0, .45, .45], b=[6, 1, 1])),
    (-.26, dict(h=[-.05, .14, .76], hy=-.72, tw=-1.34, ln=[.05, .10], r=[-.38, .52, 1.18], d=[-.86, .12, .36], l=[.44, .40, 1.20], R=[-.08, .44, 0, 1.05, 0], L=[.18, -.22, 0, .45, .40], b=[3, 1.2, 1])),
    (-.12, dict(h=[-.01, .10, .77], hy=-.20, tw=-.90, ln=[.08, .06], r=[-.26, .58, .80], d=[-.84, .28, -.46], l=[.40, .10, 1.18], R=[-.08, .44, 0, .85, .25], L=[.18, -.22, 0, .30, .15], b=VH_TREFF)),
    (-.045, dict(tw=-.32, hy=.12, r=[.12, .62, .80], d=[-.40, .88, -.26], b=VH_TREFF)),
    (0, dict(h=[.06, .04, .84], hy=.30, tw=.12, ln=[.12, .02], r=[.43, .56, .97], d=[.10, .98, .10], n=[1, -.10, -.06], l=[.24, -.24, 1.16], R=[-.05, .42, .0, .50, .65], L=[.18, -.22, 0, .15, 0], b=VH_TREFF)),
    (.055, dict(tw=.48, r=[.62, .36, 1.22], d=[.62, .52, .58], b=VH_TREFF)),
    (.13, dict(h=[.09, .0, .89], hy=.55, tw=.85, ln=[.12, -.03], r=[.52, -.02, 1.47], d=[.10, -.55, .83], l=[.20, -.32, 1.20], R=[-.02, .38, .03, .25, .95], L=[.18, -.22, 0, .05, .05], b=[3, .5, 1])),
    (.24, dict(h=[.10, -.03, .90], hy=.70, tw=1.12, ln=[.10, -.05], r=[.17, -.27, 1.50], d=[-.78, -.52, .06], l=[.20, -.30, 1.28], R=[.10, .32, .06, .10, .80], b=FERN)),
    (.42, dict(h=[.08, 0, .86], hy=.40, tw=.70, ln=[.14, -.02], r=[.24, -.20, 1.28], d=[-.35, -.78, .40], l=[.28, -.30, 1.20], R=[.20, .30, 0, .15, .20], L=[.14, -.27, .02, -.10, .2], b=FERN)),
    (.68, von()), (1.02, von())]),

  # ---------------- Vorhand auf einen hohen Ball: abspringen, hinteres Bein schwingt mit ----------------
  'fh_at': dict(hitY=1.32, keys=[
    (-.95, BEREIT),
    (-.74, dict(h=[-.02, .05, .84], hy=-.30, tw=-.50, ln=[.12, .03], r=[.18, .32, 1.18], d=[.05, .05, 1], l='t', R=[.0, .40, .05, .75, .1], L=[.10, -.30, 0, .05, .25], b=FERN)),
    (-.44, dict(h=[-.08, .13, .76], hy=-.85, tw=-1.38, ln=[.03, .10], r=[-.18, .48, 1.50], d=[-.30, .08, .95], l=[.44, .44, 1.36], R=[-.12, .42, 0, 1.05, 0], L=[.20, -.20, 0, .45, .40], b=[6, 1, 2])),
    (-.24, dict(h=[-.04, .12, .77], hy=-.72, tw=-1.36, ln=[.03, .08], r=[-.38, .50, 1.36], d=[-.88, .12, .34], l=[.46, .36, 1.36], R=[-.12, .42, 0, 1.0, .2], L=[.20, -.20, 0, .40, .20], b=[2.5, 1.2, 1.5])),
    (-.11, dict(h=[.02, .08, .90], hy=-.15, tw=-.88, ln=[.08, .04], r=[-.26, .58, 1.12], d=[-.88, .32, -.30], l=[.40, .06, 1.30], R=[-.10, .42, .06, .80, .95], L=[.20, -.20, .02, .30, .65], b=[.5, 1.05, 1.35])),
    (-.04, dict(tw=-.28, hy=.18, r=[.14, .62, 1.16], d=[-.38, .90, -.16], b=[.5, 1.05, 1.35])),
    (0, dict(h=[.08, .03, 1.02], hy=.36, tw=.14, ln=[.14, .0], r=[.44, .55, 1.30], d=[.10, .98, .06], n=[1, -.10, -.10], l=[.24, -.24, 1.30], R=[-.16, .38, .18, .50, .95], L=[.22, -.20, .13, .20, .7], b=[.5, 1.05, 1.35])),
    (.06, dict(tw=.52, r=[.63, .30, 1.42], d=[.66, .46, .48], b=[1, 1, 1.3])),
    (.14, dict(h=[.14, -.01, 1.00], hy=.65, tw=.92, ln=[.16, -.04], r=[.48, -.08, 1.40], d=[.0, -.80, .40], l=[.20, -.34, 1.24], R=[-.28, .28, .30, .20, 1.15], L=[.26, -.18, .10, .05, .5], b=[3, .5, 1])),
    (.26, dict(h=[.16, -.04, .84], hy=.75, tw=1.15, ln=[.18, -.05], r=[.14, -.30, 1.26], d=[-.80, -.55, -.10], l=[.20, -.32, 1.16], R=[-.16, .26, .22, .10, 1.05], L=[.26, -.18, 0, 0, .05], b=FERN)),
    (.46, dict(h=[.12, 0, .82], hy=.40, tw=.65, ln=[.18, -.02], r=[.24, -.20, 1.16], d=[-.30, -.80, .40], l=[.28, -.30, 1.12], R=[.24, .30, .02, .15, .20], L=[.18, -.26, 0, -.10, .2], b=FERN)),
    (.72, von()), (1.05, von())]),

  # ---------------- Vorhand Slice: von oben nach vorn unten durch den Ball ----------------
  'fh_sl': dict(hitY=.95, keys=[
    (-.85, BEREIT),
    (-.60, dict(h=[-.02, .06, .84], hy=-.40, tw=-.65, ln=[.10, .04], r=[.12, .38, 1.30], d=[-.05, .10, 1], l='t', R=[-.02, .40, .03, .80, .1], L=[.14, -.26, 0, .1, .2], b=FERN)),
    (-.28, dict(h=[-.04, .10, .80], hy=-.75, tw=-1.10, ln=[.08, .06], r=[-.16, .46, 1.52], d=[-.40, .18, .90], l=[.40, .30, 1.26], R=[-.06, .42, 0, 1.0, 0], L=[.24, -.10, .04, .40, .1], b=[3, 1, 1.1])),
    (-.12, dict(h=[.02, .08, .77], hy=-.60, tw=-.80, ln=[.14, .06], r=[.02, .52, 1.32], d=[-.28, .62, .74], l=[.36, .0, 1.22], R=[-.06, .42, 0, .95, .15], L=[.34, -.02, 0, .35, 0], b=[.45, 1, .95])),
    (0, dict(h=[.08, .06, .75], hy=-.40, tw=-.30, ln=[.20, .06], r=[.40, .53, .98], d=[.10, .95, .28], n=[1, -.08, .22], l=[.14, -.26, 1.14], R=[-.06, .42, 0, .85, .40], L=[.34, -.02, 0, .30, 0], b=[.45, 1, .95])),
    (.12, dict(h=[.11, .04, .75], hy=-.25, tw=.02, ln=[.24, .04], r=[.62, .34, .82], d=[.62, .66, .28], l=[.0, -.36, 1.10], R=[-.06, .42, 0, .80, .55], b=[1.5, .8, .8])),
    (.26, dict(h=[.12, .03, .77], hy=-.15, tw=.20, ln=[.22, .02], r=[.66, .12, .94], d=[.84, .05, .48], l=[-.02, -.38, 1.10], R=[-.04, .40, .02, .7, .6], b=FERN)),
    (.62, von()), (.95, von())]),

  # ---------------- Rückhand beidhändig ----------------
  'bh_ts': dict(hitY=.97, two=1, keys=[
    (-.95, BEREIT),
    (-.74, dict(h=[-.02, -.05, .84], hy=.32, tw=.50, ln=[.12, -.03], r=[.22, -.10, 1.04], d=[-.02, -.42, .90], l='g', R=[.10, .28, 0, .0, .25], L=[.0, -.40, .05, -.80, .1], b=FERN)),
    (-.46, dict(h=[-.05, -.11, .79], hy=.88, tw=1.30, ln=[.10, -.06], r=[-.02, -.36, 1.10], d=[-.55, -.20, .82], l='g', R=[.30, .02, .04, -.55, .15], L=[-.08, -.40, 0, -1.1, 0], b=[6, -1, 1])),
    (-.26, dict(h=[-.03, -.11, .76], hy=.86, tw=1.42, ln=[.12, -.06], r=[-.16, -.40, .98], d=[-.90, -.16, .30], l='g', R=[.36, -.02, 0, -.55, 0], L=[-.08, -.40, 0, -1.1, 0], b=[3, -1.1, 1])),
    (-.12, dict(h=[.02, -.09, .76], hy=.45, tw=1.12, ln=[.14, -.04], r=[-.10, -.46, .76], d=[-.84, -.32, -.42], l='g', R=[.36, -.02, 0, -.50, 0], L=[-.08, -.40, 0, -.95, .25], b=RH_TREFF)),
    (-.045, dict(tw=.68, hy=.18, r=[.16, -.46, .80], d=[-.42, -.88, -.22], l='g', b=RH_TREFF)),
    (0, dict(h=[.09, -.04, .82], hy=-.02, tw=.24, ln=[.15, -.02], r=[.41, -.38, .97], d=[.08, -.98, .10], n=[1, .08, -.05], l='g', R=[.36, -.02, 0, -.40, 0], L=[-.06, -.38, 0, -.60, .65], b=RH_TREFF)),
    (.06, dict(tw=-.12, r=[.58, -.18, 1.20], d=[.58, -.58, .58], l='g', b=RH_TREFF)),
    (.14, dict(h=[.12, .01, .87], hy=-.42, tw=-.55, ln=[.12, .02], r=[.50, .14, 1.42], d=[.05, .45, .88], l='g', L=[-.02, -.34, .03, -.30, .95], b=[3, -.5, 1])),
    (.26, dict(h=[.12, .03, .88], hy=-.62, tw=-.92, ln=[.10, .04], r=[.18, .34, 1.46], d=[-.76, .50, .22], l='g', R=[.34, .02, 0, -.15, 0], L=[.08, -.30, .05, -.15, .75], b=FERN)),
    (.44, dict(h=[.08, .02, .85], hy=-.35, tw=-.52, ln=[.14, .02], r=[.28, .24, 1.22], d=[-.20, .50, .80], l='g', R=[.24, .20, .03, .05, .2], L=[.14, -.30, 0, -.20, .2], b=FERN)),
    (.70, von()), (1.02, von())]),

  # ---------------- Rückhand einhändig (Topspin): der andere Arm geht nach hinten, der Schlagarm wird ganz lang ----------------
  'bh_eh': dict(hitY=1.0, keys=[
    (-.95, BEREIT),
    (-.72, dict(h=[-.02, -.05, .84], hy=.35, tw=.60, ln=[.10, -.03], r=[.18, -.12, 1.14], d=[-.05, -.35, .94], l='t', R=[.12, .26, .03, -.1, .2], L=[.0, -.38, 0, -.80, .1], b=FERN)),
    (-.44, dict(h=[-.05, -.10, .79], hy=1.0, tw=1.50, ln=[.10, -.05], r=[-.10, -.30, 1.28], d=[-.55, .02, .84], l='t', R=[.36, -.10, .04, -.75, .15], L=[-.10, -.36, 0, -1.2, 0], b=[6, -1, 1])),
    (-.25, dict(h=[-.01, -.10, .76], hy=1.0, tw=1.62, ln=[.13, -.05], r=[-.20, -.34, 1.02], d=[-.92, -.05, .20], l='t', R=[.42, -.12, 0, -.75, 0], L=[-.10, -.36, 0, -1.2, 0], b=[3, -1.1, 1])),
    (-.12, dict(h=[.05, -.09, .76], hy=.85, tw=1.42, ln=[.16, -.05], r=[-.04, -.46, .74], d=[-.80, -.34, -.48], l=[-.26, -.36, .95], R=[.42, -.12, 0, -.70, 0], L=[-.10, -.36, 0, -1.1, .2], b=RH_TREFF)),
    (-.045, dict(tw=1.18, hy=.75, r=[.24, -.52, .78], d=[-.34, -.88, -.32], l=[-.40, -.34, .92], b=RH_TREFF)),
    (0, dict(h=[.12, -.07, .81], hy=.68, tw=.98, ln=[.16, -.04], r=[.55, -.46, .99], d=[.14, -.98, .10], n=[1, .12, -.05], l=[-.52, -.28, .96], R=[.42, -.12, 0, -.65, 0], L=[-.10, -.36, 0, -.95, .60], b=RH_TREFF)),
    (.07, dict(tw=.82, r=[.76, -.14, 1.32], d=[.55, -.45, .70], l=[-.58, -.24, 1.02], b=[1, -.9, 1])),
    (.17, dict(h=[.14, -.05, .87], hy=.50, tw=.58, ln=[.10, -.02], r=[.56, .34, 1.72], d=[-.10, .45, .88], l=[-.55, -.36, 1.08], L=[-.10, -.36, .02, -.80, .85], b=[3, -.5, 1])),
    (.30, dict(h=[.14, -.04, .88], hy=.35, tw=.35, ln=[.08, 0], r=[.26, .56, 1.68], d=[-.60, .50, .62], l=[-.40, -.46, 1.08], b=FERN)),
    (.50, dict(h=[.10, 0, .85], hy=.12, tw=.12, ln=[.14, 0], r=[.32, .30, 1.26], d=[.0, .0, 1], l=[.10, -.36, 1.10], R=[.26, .16, .03, -.10, .2], L=[.08, -.30, .03, -.30, .3], b=FERN)),
    (.76, von()), (1.08, von())]),

  # ---------------- Rückhand Slice ----------------
  'bh_sl': dict(hitY=.95, keys=[
    (-.88, BEREIT),
    (-.64, dict(h=[-.02, -.05, .84], hy=.40, tw=.68, ln=[.10, -.03], r=[.14, -.12, 1.24], d=[-.08, -.30, .95], l='t', R=[.14, .24, .03, -.15, .2], L=[.0, -.38, 0, -.80, .1], b=FERN)),
    (-.32, dict(h=[-.03, -.10, .80], hy=1.0, tw=1.52, ln=[.10, -.05], r=[-.10, -.18, 1.50], d=[-.55, -.10, .82], l='t', R=[.36, -.10, .04, -.70, .1], L=[-.10, -.36, 0, -1.2, 0], b=[3, -1, 1.1])),
    (-.13, dict(h=[.05, -.10, .76], hy=.95, tw=1.42, ln=[.18, -.06], r=[.04, -.36, 1.30], d=[-.42, -.60, .68], l=[-.18, -.28, 1.20], R=[.44, -.12, 0, -.70, 0], L=[-.10, -.36, 0, -1.15, .15], b=[.5, -1, .95])),
    (0, dict(h=[.12, -.09, .74], hy=.85, tw=1.16, ln=[.24, -.06], r=[.47, -.46, .97], d=[.10, -.95, .28], n=[1, .08, .24], l=[-.42, -.30, 1.08], R=[.44, -.12, 0, -.65, 0], L=[-.10, -.36, 0, -1.05, .45], b=[.5, -1, .95])),
    (.12, dict(h=[.14, -.08, .74], hy=.80, tw=1.02, ln=[.26, -.05], r=[.76, -.20, .84], d=[.62, -.66, .30], l=[-.56, -.30, 1.02], b=[1.5, -.8, .8])),
    (.28, dict(h=[.14, -.06, .77], hy=.65, tw=.82, ln=[.20, -.03], r=[.74, .10, 1.06], d=[.72, .05, .68], l=[-.56, -.32, 1.04], L=[-.10, -.36, .02, -.95, .7], b=FERN)),
    (.66, von()), (1.0, von())]),

  # ---------------- Volleys: kurz, fest, ein Schritt in den Ball ----------------
  'fh_vo': dict(hitY=1.05, keys=[
    (-.55, BEREIT),
    (-.30, dict(h=[.0, .06, .80], hy=-.28, tw=-.48, ln=[.16, .04], r=[.28, .42, 1.24], d=[.02, .40, .90], l=[.36, -.02, 1.16], R=[.04, .38, 0, .55, .1], L=[.12, -.26, .04, .05, .3], b=[4, 1, 1.2])),
    (-.12, dict(h=[.06, .08, .78], hy=-.28, tw=-.45, ln=[.20, .05], r=[.32, .46, 1.24], d=[.0, .48, .88], l=[.38, -.06, 1.16], R=[.04, .38, 0, .60, .2], L=[.34, -.02, .06, .25, .1], b=[1, .9, 1.1])),
    (0, dict(h=[.12, .08, .76], hy=-.18, tw=-.20, ln=[.24, .05], r=[.52, .47, 1.06], d=[.14, .74, .66], n=[1, -.06, .14], l=[.28, -.22, 1.12], R=[.02, .38, 0, .60, .50], L=[.44, .0, 0, .25, 0], b=[.7, .8, 1.1])),
    (.10, dict(h=[.14, .07, .76], tw=-.08, hy=-.12, ln=[.26, .04], r=[.66, .38, .98], d=[.36, .70, .62], l=[.22, -.28, 1.10], b=[1.5, .6, 1])),
    (.22, dict(h=[.13, .05, .78], tw=0, hy=-.05, ln=[.24, .02], r=[.58, .28, 1.02], d=[.36, .30, .88], l=[.30, -.24, 1.12], L=[.40, -.06, 0, .15, .05], b=FERN)),
    (.50, von()), (.82, von())]),
  'bh_vo': dict(hitY=1.05, keys=[
    (-.55, BEREIT),
    (-.30, dict(h=[.0, -.05, .80], hy=.38, tw=.70, ln=[.16, -.04], r=[.24, -.22, 1.24], d=[-.05, -.45, .89], l='t', R=[.14, .24, .04, -.05, .3], L=[.04, -.38, 0, -.55, .1], b=[4, -1, 1.2])),
    (-.12, dict(h=[.06, -.07, .78], hy=.45, tw=.78, ln=[.20, -.05], r=[.26, -.28, 1.24], d=[-.08, -.50, .86], l='t', R=[.36, .0, .06, -.30, .1], L=[.04, -.38, 0, -.65, .2], b=[1, -.9, 1.1])),
    (0, dict(h=[.12, -.07, .76], hy=.40, tw=.60, ln=[.24, -.05], r=[.54, -.38, 1.06], d=[.14, -.74, .66], n=[1, .06, .14], l=[-.02, -.36, 1.12], R=[.46, -.04, 0, -.30, 0], L=[.02, -.38, 0, -.65, .50], b=[.7, -.8, 1.1])),
    (.10, dict(h=[.14, -.06, .76], tw=.52, hy=.36, ln=[.26, -.04], r=[.68, -.28, .98], d=[.36, -.70, .62], l=[-.14, -.36, 1.08], b=[1.5, -.6, 1])),
    (.22, dict(h=[.13, -.04, .78], tw=.35, hy=.22, ln=[.24, -.02], r=[.58, -.12, 1.02], d=[.42, -.40, .82], l=[.06, -.34, 1.10], R=[.40, .06, 0, -.15, .05], b=FERN)),
    (.50, von()), (.82, von())]),

  # ---------------- Aufschlag: seitlich stehen, Ball hochwerfen, tief in die Knie, abspringen, auf dem vorderen Fuß landen ----------------
  'sv': dict(hitY=2.6, keys=[
    (-1.42, dict(h=[.02, .02, .88], hy=-1.15, tw=-1.10, ln=[.10, .02], r=[.32, .12, 1.02], d=[.86, -.18, .46], l=[.44, .02, 1.08], R=[-.24, .10, 0, 1.45, 0], L=[.24, -.02, 0, .80, 0], b=FERN, sR=0)),
    (-1.12, dict(h=[-.06, .02, .88], hy=-1.20, tw=-1.20, ln=[.06, .04], r=[.02, .40, .74], d=[.20, .30, -.93], l=[.46, .06, .82], L=[.24, -.02, 0, .80, .0], R=[-.24, .10, 0, 1.45, 0], b=FERN)),
    (-.86, dict(h=[-.02, .02, .86], hy=-1.25, tw=-1.32, ln=[.02, .03], r=[-.40, .40, .92], d=[-.70, .22, -.55], l=[.56, .06, 1.42], b=[4, .2, 4])),
    (-.62, dict(h=[.05, .01, .81], hy=-1.28, tw=-1.42, ln=[-.10, .03], r=[-.46, .30, 1.36], d=[-.45, .10, .88], l=[.40, .0, 1.94], R=[-.18, .10, 0, 1.45, .35], b=[1.2, .1, 4])),
    (-.38, dict(h=[.12, .0, .74], hy=-1.20, tw=-1.42, ln=[-.16, .03], r=[-.40, .28, 1.50], d=[.10, -.10, .98], l=[.34, -.04, 1.93], R=[.02, .10, 0, 1.35, .55], L=[.24, -.02, 0, .80, .35], b=[.8, .1, 4], sR=0)),
    (-.22, dict(h=[.15, .0, .83], hy=-.80, tw=-1.20, ln=[-.12, .0], r=[-.32, .28, 1.58], d=[-.50, .12, .20], l=[.38, -.10, 1.66], R=[.02, .10, 0, 1.2, .85], L=[.24, -.02, 0, .70, .65], b=[.6, .2, 3.4])),
    (-.11, dict(h=[.18, -.01, .97], hy=-.42, tw=-.72, ln=[-.02, -.10], r=[-.16, .30, 1.74], d=[-.20, .22, -.95], l=[.34, -.16, 1.36], R=[-.02, .12, .08, .9, 1.15], L=[.25, -.03, .06, .55, 1.05], b=[.5, .2, 3], sR=.02)),
    (-.045, dict(tw=-.32, hy=-.10, r=[.02, .30, 2.0], d=[-.42, .42, -.42], b=[.5, .2, 2.9], sR=.06)),
    (0, dict(h=[.22, -.02, 1.03], hy=.10, tw=.02, ln=[.10, -.24], r=[.33, .05, 2.20], d=[.14, -.06, .99], n=[.99, -.05, -.12], l=[.24, -.20, 1.24], R=[-.12, .14, .20, .7, 1.3], L=[.28, -.04, .15, .40, 1.05], b=[.5, .2, 2.8], sR=.08)),
    (.06, dict(tw=.34, hy=.28, r=[.60, .10, 1.98], d=[.84, .02, .30], b=[2, .2, 2.4], sR=.06)),
    (.14, dict(h=[.28, -.03, .97], hy=.45, tw=.66, ln=[.36, -.18], r=[.72, -.08, 1.46], d=[.62, -.12, -.78], l=[.22, -.26, 1.14], R=[-.26, .16, .34, .5, 1.35], L=[.34, -.06, .07, .25, .5], b=[6, .2, 1.4], sR=.02)),
    (.26, dict(h=[.32, -.04, .80], hy=.55, tw=.95, ln=[.52, -.10], r=[.52, -.38, .94], d=[-.10, -.48, -.87], l=[.24, -.30, 1.06], R=[-.30, .20, .52, .4, 1.5], L=[.36, -.06, 0, .15, .05], b=FERN, sR=0)),
    (.44, dict(h=[.26, -.02, .78], hy=.40, tw=.70, ln=[.40, -.04], r=[.40, -.28, .90], d=[.20, -.75, -.40], l=[.32, -.32, 1.02], R=[.10, .26, .16, .25, .7], L=[.36, -.08, 0, .10, .05], b=FERN)),
    (.66, dict(h=[.20, .02, .80], hy=.12, tw=.20, ln=[.26, 0], r=[.42, .0, .96], d=[.35, -.80, .30], l='t', R=[.34, .30, 0, .20, .10], L=[.28, -.24, .03, -.05, .1], b=FERN)),
    (.92, von(h=[.08, 0, .82], R=[.18, .31, 0, .25, .12], L=[.18, -.31, 0, -.25, .12], r=[.44, .10, 1.0])), (1.2, von())]),

  # ---------------- Schmetterball ----------------
  'sm': dict(hitY=2.55, keys=[
    (-.90, BEREIT),
    (-.66, dict(h=[-.04, .03, .86], hy=-.75, tw=-.85, ln=[.02, .02], r=[-.06, .38, 1.36], d=[-.30, .10, .95], l=[.40, .05, 1.50], R=[-.14, .26, .03, 1.1, .1], L=[.18, -.10, 0, .5, .2], b=[2, .2, 4], sR=0)),
    (-.36, dict(h=[-.02, .02, .80], hy=-1.10, tw=-1.35, ln=[-.10, .03], r=[-.36, .30, 1.56], d=[-.10, -.05, .99], l=[.34, .0, 1.94], R=[-.24, .16, 0, 1.4, .1], L=[.20, -.04, 0, .7, .15], b=[1, .2, 4])),
    (-.20, dict(h=[.02, .02, .84], hy=-.75, tw=-1.10, ln=[-.08, .0], r=[-.30, .30, 1.60], d=[-.60, .15, .05], l=[.36, -.08, 1.70], R=[-.24, .16, 0, 1.2, .55], L=[.20, -.04, 0, .6, .25], b=[.6, .2, 3.4])),
    (-.10, dict(h=[.06, .0, .94], hy=-.38, tw=-.66, ln=[.0, -.08], r=[-.14, .30, 1.76], d=[-.20, .25, -.94], l=[.32, -.16, 1.40], R=[-.22, .16, .04, 1.0, .95], L=[.22, -.05, .02, .5, .7], b=[.5, .2, 3], sR=.03)),
    (-.04, dict(tw=-.28, hy=-.08, r=[.04, .29, 2.0], d=[-.40, .40, -.36], b=[.5, .2, 2.9], sR=.06)),
    (0, dict(h=[.10, -.01, .99], hy=.12, tw=.05, ln=[.10, -.20], r=[.30, .17, 2.13], d=[.24, .02, .97], n=[.97, -.05, -.24], l=[.24, -.20, 1.24], R=[-.20, .16, .16, .8, 1.2], L=[.24, -.06, .10, .35, .9], b=[.5, .2, 2.8], sR=.07)),
    (.06, dict(tw=.36, hy=.28, r=[.58, .08, 1.90], d=[.84, .0, .10], b=[2, .2, 2], sR=.05)),
    (.14, dict(h=[.14, -.02, .92], hy=.42, tw=.66, ln=[.30, -.12], r=[.62, -.10, 1.38], d=[.50, -.15, -.84], l=[.22, -.26, 1.14], R=[.02, .22, .12, .5, .8], L=[.22, -.08, .02, .2, .4], b=FERN, sR=0)),
    (.27, dict(h=[.16, -.02, .80], hy=.45, tw=.86, ln=[.36, -.06], r=[.44, -.34, .94], d=[-.05, -.55, -.82], l=[.24, -.30, 1.08], R=[.24, .26, 0, .3, .1], L=[.14, -.16, 0, .05, .3], b=FERN)),
    (.62, von()), (.95, von())]),
}

# Bereitschaft: auf den Fußballen wippen, das Gewicht wandert von einem Bein aufs andere. Die Schleife passt genau zusammen.
def bereit_schleife():
  keys, n, dauer = [], 8, 2.4
  for i in range(n + 1):
    t = i / n * dauer; links = 1 if (i // 2) % 2 else -1; oben = i % 2
    keys.append((t, von(h=[.0, .035 * links * (0.4 if oben else 1), .855 if oben else .81], hy=.05 * links * (1 - oben), tw=-.06 * links * (1 - oben), ln=[.20 if oben else .24, .02 * links],
      r=[.37, .10 + .015 * links, 1.01 if oben else .965], R=[.10, .31, 0, .25, .38 if oben else .14], L=[.10, -.31, 0, -.25, .38 if oben else .14])))
  return keys
BEWEGUNG['ready'] = dict(hitY=0, loop=1, keys=bereit_schleife())

# ---------------------------------------------------------------------------------------------------------------
# Das Skelett in Blender
# ---------------------------------------------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
szene = bpy.context.scene; szene.render.fps = FPS
arm = bpy.data.armatures.new('Spieler'); rig = bpy.data.objects.new('Spieler', arm); szene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
def knochen(name, a, b, eltern=None, erben=True):
  k = arm.edit_bones.new(name); k.head, k.tail = b3(a), b3(b); k.roll = 0
  if eltern: k.parent = arm.edit_bones[eltern]
  if not erben: k.inherit_scale = 'NONE'; k.use_inherit_rotation = False
  return k
H0, S0 = .90, .90 + BRUST
knochen('becken', [0, 0, H0], [0, 0, H0 + .1])
knochen('brust', [0, 0, H0], [0, 0, S0], 'becken', False)
knochen('kopf', [0, 0, S0 + HALS], [0, 0, S0 + HALS + .16], 'brust', False)
for s, v in (('R', 1), ('L', -1)):
  knochen('oberarm' + s, [0, v * SCHULTER, S0], [-.02, v * SCHULTER, S0 - OBERARM], 'brust')
  knochen('unterarm' + s, [-.02, v * SCHULTER, S0 - OBERARM], [.02, v * SCHULTER, S0 - OBERARM - UNTERARM], 'oberarm' + s).use_connect = True
  knochen('oberbein' + s, [0, v * HUEFTE, H0], [.02, v * HUEFTE, H0 - OBERBEIN], 'becken')
  knochen('unterbein' + s, [.02, v * HUEFTE, H0 - OBERBEIN], [0, v * HUEFTE, H0 - OBERBEIN - UNTERBEIN], 'oberbein' + s).use_connect = True
bpy.ops.object.mode_set(mode='OBJECT')
def griff(name, eltern=None, ort=(0, 0, 0), art='SPHERE', gross=.05):
  o = bpy.data.objects.new(name, None); o.empty_display_type = art; o.empty_display_size = gross; o.location = ort; o.parent = eltern; o.rotation_mode = 'QUATERNION'
  szene.collection.objects.link(o); return o
G = {'schlaeger': griff('schlaeger', art='ARROWS', gross=.12), 'handL': griff('handL'), 'ellR': griff('ellR'), 'ellL': griff('ellL'),
     'fussR': griff('fussR', art='CUBE'), 'fussL': griff('fussL', art='CUBE'), 'knieR': griff('knieR'), 'knieL': griff('knieL'), 'blick': griff('blick')}
G['griff2'] = griff('griff2', G['schlaeger'], (0, .11, 0)); G['hals'] = griff('hals', G['schlaeger'], (0, .30, 0))
for s in 'RL': G['knoechel' + s] = griff('knoechel' + s, G['fuss' + s], KNOECHEL)
folgt = {}
for name in ('griff2', 'hals'):
  c = G['handL'].constraints.new('COPY_LOCATION'); c.name = name; c.target = G[name]; c.influence = 0; folgt[name] = c
# Ein Schläger zum Anschauen (y = Richtung des Griffs, z = Bespannung)
def schlaeger_bauen():
  import bmesh
  me = bpy.data.meshes.new('Schlaeger'); bm = bmesh.new()
  bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((0, .10, 0)) @ Matrix.Diagonal((.03, .30, .03, 1)))
  n = 20; ring = [bm.verts.new((.13 * math.sin(i / n * 2 * math.pi), .41 + .17 * math.cos(i / n * 2 * math.pi), 0)) for i in range(n)]; bm.faces.new(ring)
  bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('Schlaeger', me); szene.collection.objects.link(o); o.parent = G['schlaeger']
schlaeger_bauen()
def ik(knochen, ziel, pol):
  c = rig.pose.bones[knochen].constraints.new('IK'); c.target = G[ziel]; c.pole_target = G[pol]; c.chain_count = 2; c.use_stretch = False; return c
IK = {'armR': ik('unterarmR', 'schlaeger', 'ellR'), 'armL': ik('unterarmL', 'handL', 'ellL'), 'beinR': ik('unterbeinR', 'knoechelR', 'knieR'), 'beinL': ik('unterbeinL', 'knoechelL', 'knieL')}
for b in rig.pose.bones: b.rotation_mode = 'QUATERNION'
Hm = bpy.context.view_layer
# Pol-Winkel ausprobieren: Das Gelenk soll zum Pol zeigen (das hängt davon ab, wie Blender den Knochen gerollt hat)
G['schlaeger'].location = b3([.35, .2, 1.1]); G['handL'].location = b3([.35, -.2, 1.1]); G['ellR'].location = b3([-.3, 1.2, .3]); G['ellL'].location = b3([-.3, -1.2, .3])
for s, v in (('R', 1), ('L', -1)): G['fuss' + s].location = b3([.15, v * .2, .2]); G['knie' + s].location = b3([2, v * .3, .6])
for name, c in IK.items():
  best = None; kn = rig.pose.bones[{'a': 'oberarm', 'b': 'oberbein'}[name[0]] + name[-1]]
  for grad in range(-180, 180, 15):
    c.pole_angle = math.radians(grad); Hm.update(); w = (kn.tail - c.pole_target.location).length
    if best is None or w < best[0]: best = (w, grad)
  c.pole_angle = math.radians(best[1])

def dreh_zu(hoch, tw):
  return (Vector((0, 0, 1)).rotation_difference(hoch.normalized()) @ Quaternion((0, 0, 1), tw))
RUHE = {n: arm.bones[n].matrix_local.to_quaternion() for n in ('becken', 'brust', 'kopf', 'oberarmR')}
def schluessel(o, pfad, wert, bild, letzter={}):
  if pfad == 'rotation_quaternion':
    k = (o.as_pointer() if hasattr(o, 'as_pointer') else id(o)); q = letzter.get(k)
    if q is not None and q.dot(wert) < 0: wert = -wert
    letzter[k] = wert.copy()
  setattr(o, pfad, wert); o.keyframe_insert(pfad, frame=bild)
def kurven(ob):
  a = ob.animation_data.action if ob.animation_data else None
  if not a: return []
  for lay in a.layers:
    for st in lay.strips:
      for bag in st.channelbags: yield from bag.fcurves

SCHLAGFREI = {'R': [-.4, .6, -1], 'L': [-.4, -.6, -1]}
def bauen(name, B):
  for o in [rig, *G.values()]: o.animation_data_clear()
  schluessel.__defaults__[0].clear()
  t0 = B['keys'][0][0]; bild = lambda t: 1 + (t - t0) * FPS
  # Bespannung: beim Treffen vorgegeben, davor und danach dreht der Schläger nur so weit mit wie nötig
  dk = [(t, k) for t, k in B['keys'] if 'd' in k]; i0 = next((i for i, (t, k) in enumerate(dk) if 'n' in k), 0)
  ns = [None] * len(dk); d = [b3(k['d']).normalized() for t, k in dk]
  start = b3(dk[i0][1].get('n', [.7, .3, .2])); ns[i0] = (start - d[i0] * start.dot(d[i0])).normalized()
  for i in range(i0 + 1, len(dk)): ns[i] = d[i - 1].rotation_difference(d[i]) @ ns[i - 1]
  for i in range(i0 - 1, -1, -1): ns[i] = d[i + 1].rotation_difference(d[i]) @ ns[i + 1]
  for i, (t, k) in enumerate(dk):
    y = d[i]; z = ns[i]; z = (z - y * z.dot(y)).normalized()
    if 'rl' in k: z = Quaternion(y, k['rl']) @ z
    m = Matrix((y.cross(z), y, z)).transposed(); schluessel(G['schlaeger'], 'rotation_quaternion', m.to_quaternion(), bild(t))
  hy = 0
  for t, k in B['keys']:
    f = bild(t)
    if 'h' in k: schluessel(rig.pose.bones['becken'], 'location', RUHE['becken'].inverted() @ (b3(k['h']) - Vector((0, 0, H0))), f)
    if 'hy' in k: hy = k['hy']; schluessel(rig.pose.bones['becken'], 'rotation_quaternion', RUHE['becken'].inverted() @ Quaternion((0, 0, 1), hy) @ RUHE['becken'], f)
    if 'tw' in k or 'ln' in k: B['_ln'] = k.get('ln', B.get('_ln'))
    if 'r' in k: schluessel(G['schlaeger'], 'location', b3(k['r']), f)
    if 'l' in k:
      l = k['l']
      for n, kurz in (('griff2', 'g'), ('hals', 't')): folgt[n].influence = 1 if l == kurz else 0; folgt[n].keyframe_insert('influence', frame=f)
      if not isinstance(l, str): schluessel(G['handL'], 'location', b3(l), f)
    for s in 'RL':
      if s in k:
        v, se, ho, yaw, ferse = k[s]; o = G['fuss' + s]
        schluessel(o, 'location', b3([v, se, ho + BALLEN]), f)
        schluessel(o, 'rotation_quaternion', Quaternion((0, 0, 1), -yaw) @ Quaternion((0, 1, 0), ferse), f)
    if 'b' in k: schluessel(G['blick'], 'location', b3([max(-2.5, min(2.5, x)) if i < 2 else x for i, x in enumerate(k['b'])] if max(map(abs, k['b'])) < 7 else [2.5, k['b'][1], 1.55]), f)
    if 'sR' in k: schluessel(rig.pose.bones['oberarmR'], 'location', RUHE['oberarmR'].inverted() @ Vector((0, 0, k['sR'])), f)
  # Oberkörper: Drehung und Neigung gehören zusammen in eine Drehung. Fehlt in einer Zeile die Neigung, wird sie dazwischen ausgerechnet.
  mit = [(t, k['ln']) for t, k in B['keys'] if 'ln' in k]
  for t, k in B['keys']:
    if 'tw' not in k: continue
    for (a, x), (c, y) in zip(mit, mit[1:]):
      if a <= t <= c: u = (t - a) / (c - a); ln = [x[0] + (y[0] - x[0]) * u, x[1] + (y[1] - x[1]) * u]; break
    schluessel(rig.pose.bones['brust'], 'rotation_quaternion', RUHE['brust'].inverted() @ dreh_zu(b3([ln[0], ln[1], 1]), k['tw']) @ RUHE['brust'], bild(t))
  # Weiche Kurven. Füße am Boden dürfen nicht über ihr Ziel hinausschießen, der Schwung soll fließen.
  for ob in [rig, *G.values()]:
    for fc in kurven(ob):
      weich = ob is G['schlaeger']
      for kp in fc.keyframe_points: kp.interpolation = 'BEZIER'; kp.handle_left_type = kp.handle_right_type = 'AUTO' if weich else 'AUTO_CLAMPED'
      if B.get('loop'): fc.modifiers.new('CYCLES')
      fc.update()
  ende = B['keys'][-1][0]; n = int(round((ende - t0) * FPS)) + 1
  szene.frame_start, szene.frame_end = 1, n
  frames, luecke, schleif = [], [0, 0], 0
  for i in range(n):
    szene.frame_set(1 + i)
    # Pole für Knie und Ellbogen: Knie zeigen zwischen Hüfte und Fußspitze, Ellbogen nach außen unten
    P = rig.pose.bones; Hm.update()
    by = P['becken'].matrix.to_quaternion() @ RUHE['becken'].inverted()
    vor = by @ Vector((1, 0, 0)); br = P['brust'].matrix.to_quaternion() @ RUHE['brust'].inverted()
    for s, v in (('R', 1), ('L', -1)):
      fu = G['fuss' + s].matrix_world.to_quaternion() @ Vector((1, 0, 0)); fu.z = 0
      G['knie' + s].location = P['oberbein' + s].head + (vor + fu.normalized() * 1.3).normalized() * 2 + Vector((0, 0, -.3))
      G['ell' + s].location = P['oberarm' + s].head + br @ b3(B.get('ell' + s, SCHLAGFREI[s])) * 2
    if name in ('sv', 'sm'):      # beim Überkopf-Schlag zeigt der Ellbogen zur Seite und nach vorn oben
      G['ellR'].location = P['oberarmR'].head + br @ b3([.1, 1.0, -.25]) * 2
    if name == 'bh_ts': G['ellL'].location = P['oberarmL'].head + br @ b3([-.35, -.5, -1]) * 2
    Hm.update(); dg = bpy.context.evaluated_depsgraph_get()
    r = rig.evaluated_get(dg); P = r.pose.bones; ev = lambda k: G[k].evaluated_get(dg).matrix_world
    q = ev('schlaeger').to_quaternion(); kopf = P['kopf'].head
    bl = (ev('blick').translation - kopf - Vector((0, 0, .1))).normalized()
    if bl.z > .75: bl = Vector((bl.x, bl.y, 0)).normalized() * .66 + Vector((0, 0, .75))      # so weit kann man den Kopf in den Nacken legen
    # Der Kopf kann nicht beliebig weit von den Schultern weg gedreht werden
    schau = (br @ Vector((1, 0, 0))); w = schau.angle(bl); grenze = 1.25
    if w > grenze: bl = schau.lerp(bl, 1).normalized() if w < .01 else (schau.rotation_difference(bl).slerp(Quaternion(), 1 - grenze / w) @ schau)
    ob = Vector((0, 0, 1)); ob = (ob - bl * ob.dot(bl)).normalized()
    J = [P['becken'].head, P['kopf'].head, P['kopf'].head + ob * .08, P['oberarmR'].head, P['oberarmL'].head, P['oberarmR'].tail, P['oberarmL'].tail, P['unterarmR'].tail, P['unterarmL'].tail,
         P['oberbeinR'].head, P['oberbeinL'].head, P['oberbeinR'].tail, P['oberbeinL'].tail, P['unterbeinR'].tail, P['unterbeinL'].tail, ev('fussR').translation, ev('fussL').translation,
         q @ Vector((0, 1, 0)), q @ Vector((0, 0, 1)), bl, ob]
    luecke[0] = max(luecke[0], (P['unterarmR'].tail - ev('schlaeger').translation).length)
    for s in 'RL': schleif = max(schleif, (P['unterbein' + s].tail - ev('knoechel' + s).translation).length)
    if abs(t0 + i / FPS) < .008: treff = (P['unterarmR'].tail - ev('schlaeger').translation).length
    frames.append([x for v in J for x in s3(v)])
  print(f'{name:6} {n} Bilder, Hand am Griff: höchstens {luecke[0] * 100:.0f} cm daneben (beim Treffen {locals().get("treff", 0) * 100:.0f}), Fuß höchstens {schleif * 100:.0f} cm')
  return dict(t0=t0, fps=FPS, hitY=B['hitY'], two=B.get('two', 0), fest=0, loop=B.get('loop', 0), ik=0, blender=1, frames=frames)

nur = [a for a in sys.argv[1:] if a in BEWEGUNG]
clips = {n: bauen(n, B) for n, B in BEWEGUNG.items() if not nur or n in nur}
if not nur:
  keys = ['hip', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'handR', 'handL', 'hipR', 'hipL', 'kneeR', 'kneeL', 'footR', 'footL', 'toeR', 'toeL', 'd', 'n', 'hf', 'hu']
  json.dump(dict(keys=keys, clips=clips), open(ZIEL, 'w'), separators=(',', ':'))
  print('geschrieben:', os.path.normpath(ZIEL), os.path.getsize(ZIEL) // 1024, 'KB')
blend = [a for a in sys.argv[1:] if a.endswith('.blend')]
if blend: bauen('fh_ts', BEWEGUNG['fh_ts']); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(blend[0]))
