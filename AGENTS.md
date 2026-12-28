# Zeitschichten | Projektregeln

Öffne zuerst README.md und docs/SPIELDESIGN.md. Für technische Änderungen lies docs/ENTWICKLUNG.md und prüfe git status. Antigravity ist der bevorzugte Editor. Dieselben Regeln gelten für Codex und Claude Code.

## Spielgefühl

- Friedlicher Städtebau in eigenständiger Gestaltung. Eine Partie soll ohne Kampf vollständig spielbar sein.
- Freie Positionen in Weltkoordinaten, frei drehbare Gebäude, natürliche Landschaft und gezeichnete Wege. Kein Bauraster und keine an Felder gebundene Gebietserweiterung.
- Beim Platzieren Nutzen, Kosten und mögliche Fehler erklären. Bei Engpässen einen Weg zur Erholung lassen.
- Deutscher Spieltext, englische Codebezeichner. Unterscheide historische Anhaltspunkte, spielerische Vereinfachungen und Zukunftsspekulation.
- Erhalte dynamische, lokal ausgeführte Web-Audio-Musik und getrennte Regler. Der Browser soll vor der ersten Interaktion stumm bleiben.

## Umsetzung

- TypeScript mit löschbaren Typen. Die Spiellogik bleibt deterministisch und ohne DOM, Audiogeräte oder Uhrzeit testbar. Die Darstellung liest den Spielstand.
- Ändere die Quellen unter src und die passenden Tests. dist entsteht aus dem Build. Bei Änderungen am Speicherformat alte Daten schützen und den Versionswechsel dokumentieren.
- Pro Aufgabe die geänderten Dateien und Akzeptanzkriterien festhalten. Vorhandene Änderungen anderer Werkzeuge bewahren. Für parallele Arbeit getrennte Branches und Arbeitsverzeichnisse verwenden.
- Führe npm test und npm run build aus. Prüfe bei installiertem TypeScript npm run check. Bei Bedienänderungen den betroffenen Weg im Spiel prüfen und offene Prüfpunkte nennen.
- Halte README und die beiden Dokumente bei geänderten Regeln aktuell. Am Ende knapp festhalten, was funktioniert, was geprüft wurde und welche Aufgabe als Nächstes sinnvoll ist.
