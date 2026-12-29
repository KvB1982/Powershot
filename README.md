# Powershot Tennis

Ein 3D-Tennisspiel für den Browser (PC, Mac, iPad). Entstanden als Vater-Sohn-Projekt:
angefangen mit einem kleinen Python-Spiel (siehe Ordner `python/`), jetzt als HTML-Version mit
Stadion, 3D-Spielern, Turnieren und Karriere.

## Spielen

Das Spiel besteht nur aus HTML, CSS und JavaScript. Es gibt keinen Build-Schritt.
Es braucht aber einen kleinen Webserver (ein Doppelklick auf `index.html` reicht nicht,
weil der Browser JavaScript-Module nur über `http` lädt) und beim Start eine Internetverbindung
(die 3D-Bibliothek three.js wird von jsDelivr geladen; für „Laufen mit der Kamera“ zusätzlich die Körpererkennung MediaPipe von Google, Lizenz Apache 2.0, das Modell liegt in `assets/koerper_lite.task`).

```bash
python tools/server.py
```

Dann im Browser `http://localhost:8765` öffnen.

Für das iPad am einfachsten: GitHub Pages für dieses Repository einschalten
(Settings → Pages → Branch `main`, Ordner `/`). Dann läuft das Spiel unter
`https://kvb1982.github.io/Powershot/`. In Safari über „Teilen → Zum Home-Bildschirm“
bekommt man es als Vollbild-App.

## Spielmodi

| Modus | Was |
|---|---|
| **Freies Spiel** | Einen der Top 200 der Weltrangliste wählen (Stand 16. November 2026), Gegner und Stadion aussuchen. |
| **Turnier** | Ein einzelnes Turnier mit einem Profi durchspielen. |
| **Saison** | Einen echten Profi aussuchen und mit ihm das Jahr spielen. Für jedes Ergebnis gibt es Punkte im ATP Race (echte ATP-Punkte je Runde). Die besten 8 fahren zu den ATP Finals. Mit Zeitleiste, Race-Tabelle und Turnierbaum. |
| **Herausforderung des Tages** | Jeden Tag eine kleine Aufgabe (Zielübung, Aufholjagd, Matchball abwehren, Tiebreak, Mini-Spiel, Quiz), für alle dieselbe. Bis zu 3 Sterne, eine Serie mit Joker und Abzeichen. |
| **Karriere** | Eigenen Spieler erstellen und ungefähr auf Platz 2000 mit 4.000 $ starten. 52 Wochen nach dem echten ATP-Kalender: kleine ITF-Turniere, Challenger, ATP 250/500, Masters, Grand Slams. Weltrangliste nach ATP-Regeln, Geld, Reisen, Ausrüstung, Team, Turniertage auf dem Gelände. Dazu eine Geschichte in sieben Kapiteln mit deinem Vereinstrainer Kalle (oder Trainerin Clara) und einem Rivalen, der mit dir aufsteigt. |
| **Erste Schritte** | Vier kurze Lektionen für den Anfang: Ball treffen, Zielen, Aufschlag, erstes Match. Wird beim ersten Start angeboten. |
| **Training** | Ballmaschine (Zielfelder treffen) und Aufschlagtraining. In der Karriere bringt Training Erfahrung. |

Dazu im Hauptmenü: **Schlagarten** (Schlagbuch), **Tennis-Wissen** (Lernen und Quiz), **Turniergelände** (herumlaufen; seit Ende Dezember 2026 mit Teilen aus Blender neu gebaut),
**Mini-Spiele und Quiz**, **Was ist was?** (jeder Menüpunkt in einem Satz) und **Wer spielt?** – Profile für mehrere Leute an
einem Gerät, jeder mit eigenen Spielständen und eigener Steuerung, dazu Spielstand als Datei sichern und laden.

Außerdem (Stand 28. Dezember 2026):

- **Geschichte im Saison-Modus:** ein Tennisjahr in sechs Kapiteln mit Sternen, Match-Aufgaben von Betreuer Bruno und einer Wette
  gegen Reporter Rudi Feder.
- **Fehler verstehen:** Nach einem verlorenen Punkt steht kurz da, woran es lag, im Ergebnis die häufigsten Gründe mit einem Tipp
  (Einstellungen → Match → „Fehler erklären“).
- **Spannung im Match:** Meldungen bei Serien und Aufholjagden, ein Streifen mit den letzten acht Punkten, in der Karriere eine
  Match-Aufgabe zum Aussuchen, danach der „Punkt des Matches“ als Wiederholung (Einstellungen → Match → „Spannung im Match“).
- **Vereinsanlage:** ITF-Turniere und die Liga spielt man vor einem Vereinsheim mit Terrasse, im Süden weiß mit Bögen,
  in den Bergen aus Holz. Challenger-Turniere haben eine eigene Anlage mit Stahlrohr-Tribünen, Zelten und Imbisswagen.
  Alles gebaut mit Blender (`tools/blender/`).
- **Einlaufszene vor dem Match:** Die Spieler kommen herein, schlagen sich ein, dann zeigt das Spiel zwei Steckbriefe. Die lange Szene
  kommt nur, wenn das Stadion neu ist; sonst nur die Steckbriefe (Einstellungen → Match → „Einlaufen vor dem Match“).
- **Physik-Labor** (ganz unten im Hauptmenü): Schieberegler für Ball, Beine, Gegner und Hilfen, gleich ausprobieren, als eigene
  Schwierigkeitsstufe speichern (gilt im Freien Spiel und im Training), als Datei sichern und wieder laden.
- **Match-Rekorder** (Einstellungen, zuerst aus): schreibt auf, was im Match passiert, wertet es aus und spielt es wieder ab.
  Jedes Profil sieht zuerst nur seine eigenen Aufnahmen.
- **Handy als Schläger:** Einstellungen → Steuerung → „Handy als Schläger verbinden“ (QR-Code, braucht Internet auf beiden Geräten).
- **Einstellungen** sind in sechs Gruppen zum Auf- und Zuklappen sortiert: Steuerung, Match, Ton und Stimmen, Bild und Kamera,
  Turniergelände, Match-Rekorder.

Turnierfelder wie in echt (Grand Slam 128, Masters 96 oder 56, ATP 500 32, ATP 250 28); Grand Slams gehen nur über zwei Gewinnsätze.
Die ATP Finals laufen wie in echt: zwei Vierergruppen, Halbfinale, Finale.

Alle 200 Spieler tragen die echten Namen, Plätze und Punkte der Weltrangliste vom 16. November 2026.
Die Fähigkeitswerte und das Aussehen sind frei geschätzt (Platz 1 bis 20 von Hand, der Rest nach Platz und Spielertyp berechnet).

## Die Spielerfiguren

Sechs Figuren (`assets/spieler_a.glb` bis `spieler_f.glb`) wurden mit 3D AI Studio erzeugt: neutrale, erfundene
Gesichter mit verschiedenen Frisuren und Kleidungsschnitten (T-Shirt, Polo, ärmellos, Kappe, Stirnband, Bart, Haarknoten),
je rund 9.000 Dreiecke. Der Generator liefert nur starre Modelle in T-Pose, ohne Skelett und ohne Animationen.
Das Skelett kommt deshalb aus dem Spiel selbst:

- `js/figur.js` lädt die Modelle, verteilt die Oberfläche auf 13 Knochen und färbt Hemd, Hose, Haut und Haare je Spieler um.
  Dazu gibt es fünf Kleidungsmuster (einfarbig, Bruststreifen, farbige Ärmel, Seitenstreifen, Schulterpartie). Linkshänder werden gespiegelt.
- `js/posen.js` enthält alle Posen und Schlagbewegungen als Zahlen: Vorhand und Rückhand jeweils als Topspin (mit Schleife:
  ausholen, Schläger fallen lassen, treffen, durchschwingen) und als Slice (von oben nach unten), Volley, Aufschlag
  (Ball hochwerfen, Pokal-Pose, Schläger hinter den Rücken, strecken, durchschwingen) und Schmetterball.
  Wer eine Bewegung ändern will, ändert dort die Zahlen.
- `js/avatar.js` rechnet daraus das Skelett aus (Ellbogen, Knie, Drehung von Schultern und Hüfte, Schrittstellung, Sprung).
  Der Schwung beginnt schon bevor der Ball da ist, damit der Schläger genau im Treffpunkt ankommt.

Unter „Einstellungen → Spielerfiguren“ kann man auf die einfache Figur zurückschalten.

## Aufgezeichnete Bewegungen (Motion Capture)

Für einige Schläge kann das Spiel echte, aufgezeichnete Bewegungen benutzen. Die Aufnahmen sind gekauft
(„Tennis Animation Pack“ von Ailive auf fab.com, FBX mit Unreal-Skelett) und dürfen nicht weitergegeben werden.
Sie liegen deshalb nur lokal im Ordner `mocap/`, der nicht in dieses Repository hochgeladen wird.
Ohne den Ordner spielt das Spiel die Schläge, die wir selbst in Blender gebaut haben (`tools/blender/bewegungen.py` → `assets/schlag.json`).

So kommen neue Aufnahmen ins Spiel:

1. Die FBX-Dateien in den Ordner `mocap/` legen.
2. Einmal `npm install` ausführen (holt three.js für das Werkzeug).
3. In `tools/mocap.mjs` oben eintragen, welche Datei welcher Schlag ist, dann:

```bash
node tools/mocap.mjs
```

Das Werkzeug liest 60-mal pro Sekunde die Gelenkpositionen aus, findet den Treffpunkt (schnellste Schlägerspitze),
dreht die Bewegung zum Netz und schreibt `mocap/bewegungen.json`. Mit `--info` zeigt es nur, was in den Dateien steckt.
`js/mocap.js` lädt diese Datei, `js/avatar.js` setzt die Gelenke auf das Skelett der Figur.

Im Moment eingebaut (zwei „Tennis Animation Packs“, elf Aufnahmen):

| Bewegung | Aufnahme | Wann |
|---|---|---|
| Aufschlag | Serving_in_Tennis | immer |
| Schmetterball | Jumping_Smash_to_the_Right | Ball über 2 m |
| Vorhand Topspin | Swinging_Upward_from_Bottom_Left | Standard |
| Vorhand Angriff | Big_One_Handed_Swing_to_the_Right | hoher Ball oder Spieler steht im Feld (meist), sonst selten |
| Vorhand Slice | One_Handed_Swing_to_the_Right | Slice und Stoppball |
| Rückhand beidhändig | Two_Handed_Upswing_2 | Standard |
| Rückhand Abwehr (tief, aus den Knien) | Two_Handed_Upswing | tiefer Ball oder in Bedrängnis (meist), sonst selten |
| Rückhand Angriff | Swinging_Two_Handed_to_the_Left | hoher Ball oder Spieler steht im Feld (meist), sonst selten |
| Rückhand Slice (einhändig) | Swinging_a_Backhand_to_the_Right | Slice und Stoppball; einhändige Spieler schlagen so jede Rückhand |
| Rückhand-Volley | Defending_a_Right_Side_Attack_in_Tennis | Volley |
| Vorhand-Volley | dieselbe Aufnahme gespiegelt | Volley |
| Warten auf den Ball (Schleife) | Getting_Ready_in_Place_for_Tennis | solange die Figur steht |

Die Auswahl steht in `js/avatar.js` (`pickStroke`), die Zuordnung der Dateien in `tools/mocap.mjs`.
Ob ein Spieler die Rückhand ein- oder beidhändig spielt, steht in `js/data.js` (Liste `EINHAND`).
Wechselt der Schlag mitten in der Bewegung (Topspin ausgeholt, dann doch Slice), wird weich übergeblendet.

**Schläger:** In den Aufnahmen hält der Spieler keinen echten Schläger. Die Richtung des Schlägers wird deshalb aus der Hand berechnet
(der Griff liegt schräg in der Hand, `GRIFF_SCHRAEG` in `tools/mocap.mjs`), und die Schlagfläche wird im Treffpunkt je nach Schlagart
ausgerichtet (`NEIGUNG`): Topspin leicht geschlossen, Slice und Volley offen, Aufschlag und Schmetterball leicht nach unten.
Davor und danach dreht sie sich mit der Hand mit.

**Laufen:** Bewegt sich der Spieler, kommen die Beine aus der Laufbewegung des Spiels (Schrittlänge und Takt passen zum Tempo),
Oberkörper, Arme und Schläger aus der Aufnahme. Beim Seitenwechsel gehen die Spieler aufrecht und drehen sich in Laufrichtung.

Übernommen werden die Positionen aller großen Gelenke, die Richtung von Kopf, Füßen und Schläger. Nicht übernommen werden
die Finger (die Figuren haben keine beweglichen Finger) und – außer beim Aufschlag – das Laufen während des Schlags:
das gibt das Spiel vor.

## Sound

Alle Geräusche sind kleine Aufnahmen im Ordner `sounds/`: Schläge je Schlagart, Aufprall je Belag, Netz, quietschende Schuhe,
Publikum, Stadion im Hintergrund, Vögel, Schritte und der Fahrdienst auf dem Turniergelände, Klänge für Menü und Mini-Spiele.

- **Schläge, Schuhe, Gelände, Menü:** echte Aufnahmen mit Lizenz CC0 von [Freesound](https://freesound.org) und
  [Kenney](https://kenney.nl/assets). Wer was aufgenommen hat, steht in [`sounds/QUELLEN.md`](sounds/QUELLEN.md).
- **Publikum:** selbst erzeugte Aufnahmen (Dateien `ki_…`, erzeugt mit 3D AI Studio), ohne Stimmen echter Matches. Das Publikum
  reagiert je nach Spielsituation: enttäuschtes „Ohhh“ beim Fehler, Applaus nach langen Ballwechseln, Gemurmel vor dem Matchball,
  Ovation am Ende. In kleinen Stadien klatscht nur eine Handvoll Leute.
- **Schiedsrichter und Linienrichter:** 315 kleine Aufnahmen in `sounds/stimme/` (erzeugte Stimmen, kein echter Schiedsrichter):
  Spielstand auf Englisch wie im Fernsehen, „Out!“ und „Fault!“ von den Linienrichtern, die Nachnamen aller 200 Profis.
  Der Schiedsrichter klingt wie über Stadion-Lautsprecher (abschaltbar). Deutsch spricht die Sprachausgabe des Geräts.
- Anhören: `python tools/server.py`, dann http://localhost:8765/tools/sounds.html und http://localhost:8765/tools/stimmen.html ·
  Prüfen: `node tools/sounds.mjs` und `node tools/stimme.mjs`
- Welche Datei wofür benutzt wird und wie laut, steht oben in `js/audio.js` (Tabelle `KLAENGE`).
- Einstellungen → „Ton und Stimmen“: Ton an/aus, Lautstärke, Publikum und Umgebung (normal, leise, aus), Schiedsrichter und
  Linienrichter (Englisch, Deutsch, aus), Schiedsrichter über Lautsprecher.
- Lädt eine Aufnahme noch (oder fehlt sie), erzeugt der Browser ein einfaches Ersatz-Geräusch.
- iPad und iPhone: Der Ton startet erst nach dem ersten Tippen, und mit dem Schalter „Stumm“ bleibt alles still.

## Steuerung

Einstellbar unter „Einstellungen“. Auf Geräten mit Touchscreen ist „Touch“ voreingestellt.

### Touch (iPad / Handy) – erster Entwurf zum Testen

- **Linke Bildschirmhälfte:** Finger auflegen und ziehen = laufen (Joystick erscheint unter dem Finger).
  Ohne Finger läuft der Spieler von allein zum Ball (Laufhilfe „Voll“).
- **Rechte Hälfte, nach oben wischen:** Schlag. Richtung des Wischs = Richtung des Balls,
  Länge des Wischs = Härte und Tiefe. Sehr lange Wischer gehen ins Aus.
- **Nach unten wischen:** Stoppball. **Zur Seite wischen:** Slice. **Doppelt tippen:** Lob. **Einmal tippen:** sicherer Ball.
- **Aufschlag:** nach oben wischen.
- Solange der Finger noch auf dem Bildschirm ist, zeigt ein Ring auf dem Platz, wo der Ball hingehen würde.
- Gewischt wird, sobald der Gegner geschlagen hat. Der Schlag passiert, wenn der Ball da ist.

### Wischen (iPad / Handy) – neu, zum Ausprobieren

Geschlagen wird nur mit einem Wisch. Drei Dinge zählen:

- **Wann** du wischst = Richtung, wie bei der Uhr-Steuerung: früh = cross (quer über den Platz), spät = longline (die Linie entlang). Die Ziellinie auf dem Platz wandert mit: bei der Vorhand von links nach rechts, bei der Rückhand von rechts nach links.
- **Wohin** du wischst = Schlagart (links oder rechts herum ist egal):
  ↑ hoher Topspin · ↗ normaler Topspin · → gerader, flacher Schlag · ↘ langer Slice · ↓ kurzer Slice (ganz langsam gewischt = Stoppball).
- **Wie schnell** du wischst = Härte.
- **Zwei Finger nach oben:** Lob. **Doppelt tippen:** ans Netz und wieder zurück.
- **Aufschlag:** ↑ gerade · ↓ Slice · zwei Finger ↑ Kick · zwei Finger ↓ von unten. Schräg gewischt = Richtung im Aufschlagfeld.
- Mit Laufhilfe „Voll“ wischst du überall auf dem Bildschirm. Bei „Nur seitlich“ oder „Aus“ läufst du wie bei „Touch“ mit dem Finger links (auflegen und ziehen); ein schneller Wisch zählt auch dort als Schlag.
- Zahlen zum Einstellen: `WISCH_…` oben in `js/controls.js`. Prüfen ohne Gerät: `node tools/wisch.mjs`.

### Stellungsspiel (iPad, neu)

- **Auf den Platz tippen** = dorthin rennt deine Figur. Ohne Knopf schlägt sie von allein einen sicheren Ball.
- **Runden Knopf halten bis zum Treffen** = richtiger Schlag. Früh drücken = cross, spät = longline. Knopf ziehen = andere Schlagart.
- **Je besser du zum Ball stehst**, desto genauer und härter wird der Schlag. Ball und Beine sind hier so schnell wie im echten Tennis.

### Klassik (Maus) – wie in der Python-Version

- Mausrad oder ← → zielen, linke Maustaste halten = Kraft (roter Bereich = Aus), Doppelklick oder rechte Taste = Lob,
  ↑ ↓ = ans Netz / zurück.

### Profi (Tastatur)

- WASD oder Pfeile laufen, Leertaste/J Topspin, K Slice, L Lob, I Stoppball (halten = mehr Kraft).
- Die Richtungstasten, die man beim Treffen hält, bestimmen das Ziel.

### Schwierigkeit

| Stufe | Hilfe für dich |
|---|---|
| Leicht | Deine Bälle bleiben immer im Feld. Schlägst du einmal nicht, kommt ein schwacher Hilfs-Schlag – dann greift der Gegner aber an |
| Mittel | Seitlich bleiben deine Bälle drin, kaum Netzfehler. Wer nur in die Mitte spielt, wird angegriffen |
| Schwer | Volle Streuung, Aus und Netz möglich, der Gegner greift oft an. Die Schwung-Hilfen (Uhr, Handy) helfen nur halb |
| Profi | Wie Schwer, stärkster Gegner, kein Landepunkt-Ring, Schwung-Hilfen nur zu einem Viertel |

Nachmessen: `node tools/kind.mjs` lässt vier künstliche Spieler (macht nichts / drückt nur / zielt / schwingt wie mit der Uhr) auf jeder Stufe antreten.
Eigene Stufen baut man im Physik-Labor.

## Aufbau des Codes

| Datei | Inhalt |
|---|---|
| `js/data.js` | Spieler (Top 20 + erfundene), Turnierkalender, Ausrüstung, Schwierigkeitsstufen |
| `js/physics.js` | Ballflug in Metern: Schwerkraft, Luftwiderstand, Spin, Aufprall je Belag, Netz |
| `js/schlaege.js` | Alle Schlagarten und Aufschlagarten (gerade, Slice, Kick, von unten) mit Tempo und Drall – hier kann man Zahlen ändern und ausprobieren |
| `js/rules.js` | Zählweise: Punkte, Spiele, Sätze, Tiebreak, Aufschlagwechsel |
| `js/match.js` | Das laufende Match: Aufschlag, Ballwechsel, Regeln, Computergegner, Training |
| `js/controls.js` | Die drei Steuerungsarten |
| `js/avatar.js` | Skelett der Spielerfigur |
| `js/posen.js` | Posen und Schlagbewegungen |
| `js/mocap.js` | Lädt aufgezeichnete Bewegungen, falls vorhanden |
| `js/figur.js` | Lädt das realistische Spielermodell, verbindet es mit dem Skelett, färbt es um |
| `js/stadium.js` | Stadion: Platz, Netz, Tribünen, Zuschauer, Licht |
| `js/game3d.js` | Kamera, Ball, Markierungen, Verbindung von Match, Figuren und Sound |
| `js/audio.js` | Sound (Aufnahmen aus `sounds/`, Rest wird im Browser erzeugt) |
| `js/tournament.js` | Turnierbaum und ATP-Finals-Format |
| `js/season.js` | Saison mit einem Profi: ATP Race, Qualifikation für die ATP Finals, Speichern |
| `js/saisonansicht.js` | Turnierbaum, Zeitleiste der Saison und Race-Tabelle als HTML |
| `js/career.js` | Karriere: Rangliste, Geld, Ausrüstung, Fähigkeiten, Speichern |
| `js/app.js` | Menüs und Abläufe |
| `tools/` | Testläufe ohne Grafik (`node tools/sim.mjs`, `node tools/logic.mjs`) |
| `python/` | Die ursprünglichen Python-Versionen (Pygame Zero) |

Die Karriere und die Einstellungen werden im Browser gespeichert (localStorage), also pro Gerät.

## Ideen für später

- Seitenwechsel, Zeitlupe, Challenge (Hawk-Eye)
- Aufschlag mit Timing, Ermüdung, Doppel
- Kleinere Turniere (ATP 250/500), Qualifikation
- Zweiter Spieler am selben Gerät oder online
