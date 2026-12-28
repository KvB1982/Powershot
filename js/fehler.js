// Powershot – Fehler verstehen: Woran lag es, dass ein Punkt weg war?
// Das Match merkt sich bei jedem Schlag, was es schwer gemacht hat (Match.schlagInfo). Geht der Punkt verloren,
// sucht ursache() den wichtigsten Grund heraus. Es sind dieselben Zahlen, mit denen das Spiel die Streuung ausrechnet –
// der Grund ist also nicht geraten. Gab es keinen, steht da ehrlich „Pech“ oder „starker Gegner“.
// Ohne three.js und ohne andere Dateien (tools/fehler.mjs prüft es).

// Zahlen zum Einstellen (alle geschätzt)
export const LINIE_NAH = 1.2;         // so nah (Meter) an der Seitenlinie gezielt ist „sehr nah“
export const GRUND_NAH = 1.6;         // … und so nah an der Grundlinie
export const HART_AB = 0.75;          // ab dieser Kraft (0 bis 1) ist ein Schlag „mit voller Kraft“
export const STRECK_AB = 0.3;         // ab hier war der Ball weit weg vom Körper (0 = bequem, 1 = gerade noch erreicht)
export const DRUCK_AB = 0.3;          // so sehr muss dich ein Spielzug des Gegners stören
export const NERVEN_AB = 0.1;         // … und so viel ungenauer müssen dich die Nerven bei Breakball, Satzball oder Matchball machen
export const MUEDE_AB = 0.5;          // ab hier machen müde Beine den Schlag ungenau

// kurz = steht im Match unter „Aus!“ · name = steht in der Liste im Ergebnis · tipp = was du ändern kannst (im Ergebnis)
// eigen = daran kannst du selbst etwas ändern
export const URSACHEN = {
  hart: { eigen: true, bild: '💥', kurz: 'Mit voller Kraft geschlagen. Etwas lockerer trifft genauer.', name: 'zu hart geschlagen', tipp: 'Schlag mit weniger Kraft. Volle Kraft lohnt sich nur, wenn du bequem zum Ball stehst.' },
  linie: { eigen: true, bild: '📏', kurz: 'Sehr nah an die Seitenlinie gezielt.', name: 'zu nah an die Seitenlinie gezielt', tipp: 'Ziel einen Meter weiter ins Feld. Das reicht oft, und der Ball bleibt drin.' },
  lang: { eigen: true, bild: '↕️', kurz: 'Sehr nah an die Grundlinie gezielt.', name: 'zu lang gezielt', tipp: 'Ziel ein Stück kürzer oder nimm Topspin, der holt den Ball früher herunter.' },
  gestreckt: { eigen: true, bild: '🤸', kurz: 'Du kamst nur gestreckt an den Ball.', name: 'gestreckt oder in Not getroffen', tipp: 'Wenn du nur gerade so hinkommst: hoch und sicher in die Mitte zurück, nicht angreifen.' },
  stellung: { eigen: true, bild: '👣', kurz: 'Schlecht zum Ball gestanden.', name: 'schlecht zum Ball gestanden', tipp: 'Lauf früher los und stell dich seitlich neben den Ball. Der grüne Kreis zeigt dir eine gute Stelle.' },
  muede: { eigen: true, bild: '🥵', kurz: 'Müde Beine machen ungenau.', name: 'müde geworden', tipp: 'Lange Wege machen müde. Spiel öfter in die Ecken, dann muss der andere laufen.' },
  nerven: { eigen: true, bild: '😬', kurz: 'Wichtiger Punkt, da zittert die Hand.', name: 'nervös bei einem wichtigen Punkt', tipp: 'Bei Breakball, Satzball und Matchball lieber sicher spielen. Die Fähigkeit „Mental“ hilft gegen das Zittern.' },
  druck: { eigen: false, bild: '♟️', kurz: 'Der Gegner hat dich mit einem Spielzug überrascht.', name: 'vom Spielzug überrascht', tipp: '' },
  zu_frueh: { eigen: true, bild: '⏩', kurz: 'Zu früh! Warte noch einen Moment auf den Ball.', name: 'zu früh geschlagen', tipp: 'Schlag erst, wenn der Ball vor dir aufspringt. Üben kannst du das mit der Ballmaschine im Training.' },
  zu_spaet: { eigen: true, bild: '⏰', kurz: 'Zu spät! Fang ein bisschen früher an.', name: 'zu spät geschlagen', tipp: 'Schlag schon, wenn der Ball vor dir aufspringt. Üben kannst du das mit der Ballmaschine im Training.' },
  kein_schlag: { eigen: true, bild: '💤', kurz: 'Der Ball war da, aber es kam kein Schlag.', name: 'nicht geschlagen', tipp: 'Schau, wann der Ball vor dir aufspringt. Genau dann schlagen.' },
  hilfe: { eigen: true, bild: '🤝', kurz: 'Das Spiel hat für dich geschlagen. Schlag lieber selbst!', name: 'das Spiel hat für dich geschlagen', tipp: 'Schlag selbst, sobald der Ball auf dich zukommt. Dein eigener Schlag ist viel besser.' },
  chance: { eigen: true, bild: '🎁', kurz: 'Dein Ball kam langsam in die Mitte. Das war seine Chance.', name: 'dem Gegner einen leichten Ball gegeben', tipp: 'Spiel nicht langsam in die Mitte. Lang oder in eine Ecke, dann kann er nicht angreifen.' },
  doppel: { eigen: true, bild: '2️⃣', kurz: 'Zwei Aufschläge daneben. Den zweiten lieber sicher.', name: 'Doppelfehler', tipp: 'Schlag den zweiten Aufschlag mit weniger Kraft und nicht ganz an die Linie.' },
  weg: { eigen: false, bild: '🏃', kurz: 'Zu weit weg, den Ball konntest du kaum erreichen.', name: 'Ball zu weit weg', tipp: '' },
  stark: { eigen: false, bild: '👏', kurz: 'Stark gespielt vom Gegner. Das kommt vor.', name: 'starker Ball vom Gegner', tipp: '' },
  pech: { eigen: false, bild: '🍀', kurz: 'Pech! Der Schlag war richtig gedacht.', name: 'einfach Pech', tipp: '' },
};

// Was hat den Schlag s schwer gemacht? Der größte Grund gewinnt.
// s = { x, d: Ziel (Meter zur Seite, Meter hinter dem Netz), kraft, streck, muede, q: Stellung im Stellungsspiel oder null, grund }
// fehl = 'netz' | 'breit' | 'lang' · feld = { W: halbe Breite, L: Länge einer Seite }
export function schlagGrund(s, fehl, feld) {
  if (s.q != null && s.grund) return 'stellung';
  // Kraft und Strecken zählen in der Rechnung zusammen: 0,7 mal Kraft und 2 mal Strecken (buildShot in match.js)
  if (s.streck >= STRECK_AB && 2 * s.streck >= 0.7 * s.kraft) return 'gestreckt';
  if (fehl === 'breit' && feld.W - Math.abs(s.x) < LINIE_NAH) return 'linie';
  if (fehl === 'lang' && feld.L - s.d < GRUND_NAH) return s.kraft >= HART_AB ? 'hart' : 'lang';
  if (s.kraft >= HART_AB) return 'hart';
  if (s.druck >= DRUCK_AB) return 'druck';
  if (s.nerven >= NERVEN_AB) return 'nerven';
  return s.muede >= MUEDE_AB ? 'muede' : 'pech';
}

// Ein Punkt ging verloren. f = { reason: 'aus' | 'netz' | 'winner' | 'ass' | 'doppelfehler', fehl, schlag, verpasst: Grund oder null, hilfe, chance, fehlte (Meter), feld }
export function ursache(f) {
  if (f.reason === 'doppelfehler') return 'doppel';
  if (f.hilfe) return 'hilfe';
  if (f.reason === 'aus' || f.reason === 'netz') return f.schlag ? schlagGrund(f.schlag, f.fehl, f.feld) : 'pech';
  if (f.verpasst) return { zu_frueh: 'zu_frueh', zu_spaet: 'zu_spaet', weg: 'weg' }[f.verpasst] || 'kein_schlag';
  if (f.reason === 'ass') return 'stark';
  return f.chance ? 'chance' : f.fehlte > 0.5 ? 'weg' : 'stark';
}

// Für das Ergebnis: liste = alle Gründe der verlorenen Punkte. Gibt { zeilen: [{ id, n, … }] (häufigste zuerst), tipp: Eintrag oder null } zurück.
// Einen Tipp gibt es erst, wenn dir dasselbe mindestens zweimal passiert ist.
export function auswerten(liste) {
  const n = {};
  for (const id of liste) if (URSACHEN[id]) n[id] = (n[id] || 0) + 1;
  const zeilen = Object.keys(n).map((id) => ({ id, n: n[id], ...URSACHEN[id] })).sort((a, b) => b.n - a.n || b.eigen - a.eigen);
  return { zeilen, tipp: zeilen.find((z) => z.eigen && z.n >= 2) || null };
}
