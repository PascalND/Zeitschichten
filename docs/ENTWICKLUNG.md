# Entwicklung und Übergabe

## Aufbau

| Datei | Aufgabe |
|---|---|
| src/map.ts | Grundrisse, Flussufer, natürliche Ressourcen, Kurven und geometrische Prüfungen |
| src/sim.ts | Tagesbilanz, Bauen, Arbeit, Erträge, Zuzug, Kapitel und Speicherformat |
| src/world.ts | Kamera, Projektion, Landschaft, Laufbewegung, Vorschau und Jahreszeiten |
| src/art.ts und src/models.ts | Eigene Zeichenfunktionen und gedrehte Gebäudemodelle |
| src/main.ts | Eingaben, Auswahl, Untermenüs, Zeit, lokale Speicherung und Rücknahme |
| src/audio.ts | Web Audio mit eigenem Zeitgeber, saisonaler Harmonie, Instrumenten und Geräuschen |
| src/index.html und src/style.css | Deutsche Bedienoberfläche |
| tools/build.mjs und tools/serve.mjs | Eigenständige HTML-Datei und Entwicklungsserver |

Die Simulation rechnet mit kontinuierlichen Koordinaten. Die Kamera verkürzt nur die sichtbare Tiefe. Die gedrehten Rechtecke zweier Gebäude werden mit dem Separating-Axis-Test verglichen. Am Ufer wird die gesamte Umrandung in kleinen Schritten abgetastet. Quadratische Bézierkurven werden als Polylinien gespeichert. Kreuzungen, Grundstücksanschlüsse und der Transport einzelner Güter sind noch offen.

Der Zufall der Musik verändert den Spielstand nicht. Die Musik arrangiert im Browser kurze Stimmen nach Kapitel, Nutzgebäuden und Jahreszeit. Das erste Eingabeereignis öffnet den Audiokontext. Nach einem Tabwechsel pausieren die Simulation und der Ton. Beim Zurückkehren bleibt die Spieluhr bis zur Eingabe stehen.

Die Kampagne verwendet `zeitschichten.valley.v2`, der Kreativmodus `zeitschichten.valley.v2.creative`, der Mixer separat `zeitschichten.audio.1`. Die Rücknahme merkt bis zu 20 frühere Zustände und endet beim Moduswechsel. Versionswechsel mit inkompatiblen Daten brauchen eine Migration oder einen eigenen Schlüssel.

## Startauftrag für Antigravity

> Lies AGENTS.md und die Projektdokumentation. Bearbeite das erste Arbeitspaket aus docs/SPIELDESIGN.md. Lege zuerst einen Test für zwei Gebäude und eine Brücke an. Implementiere danach die Wegsuche unabhängig von der Grafik. Prüfe anschließend die sichtbare Route und den Brückenrückbau. Halte den Offline-Build funktionsfähig.

Codex kann im selben Projekt die Simulation mit Randfällen prüfen. Claude Code kann Änderungen anhand der Arbeitsregeln und Tests überprüfen. Separate Arbeitsverzeichnisse verhindern überschriebene Änderungen bei paralleler Entwicklung.

## Manuelle Prüfung vor einer Version

- Offline-Datei öffnen. Die Karte sollte ohne Netzwerk laden. Nach der ersten Eingabe Tonregler einzeln und gemeinsam prüfen.
- Unterstand auf 37 Grad drehen. Mit einer Ecke am Ufer oder in einem anderen Gebäude muss die Vorschau warnen. Nach dem Versetzen sollten Stufe und Belegung gleich bleiben.
- Einen Kurvenweg über den Fluss legen. Brückenplanken und der Zuschlag von vier Holz müssen sichtbar sein. Den Weg anklicken und wieder entfernen.
- Bei laufender Uhr den Ton öffnen und die Musik regeln. Die Simulation pausiert im Dialog. Bei 4× soll die Musik ihr eigenes Tempo beibehalten.
- Ein Lager durch den Winter bringen, ins Dorf wechseln, neu laden und weiterbauen. Einen Neubeginn abbrechen. Die bisherige Siedlung muss bestehen bleiben.

Die automatischen Audiotests verwenden ein Testobjekt für die Web-Audio-Schnittstelle. Für die Beurteilung von Klangfarbe und Lautstärke ist ein Hörtest hilfreich.
