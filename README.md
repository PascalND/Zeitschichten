# Zeitschichten

**Eine friedliche Städtebausimulation im Wandel der Zeit.** Du gestaltest ein Flusstal, das in unterschiedlichen Epochen besiedelt wird. Aus den ersten Feuerstellen sollen eines Tages dicht bebaute Viertel, Verkehrsknoten und Städte der Zukunft entstehen.

**0.2.0 · Spielbarer Prototyp · Einzelspieler · Deutsch**

Im ersten Kapitel versorgst du ein Lager von sechs Neandertalern. Zum Winter sollten Vorräte und Brennholz bereitliegen. Nach einem Zeitsprung besiedelt eine neue Gemeinschaft das Tal. Im zweiten Kapitel wachsen Äcker und Obstgärten zwischen den Häusern. Das Dorfziel liegt bei zwölf Menschen, 48 Rationen, 40 Erfahrung und einer Anbaufläche. Anschließend kannst du das Tal frei gestalten.

## Start

Das Projekt braucht für Start, Build und Tests nur Node.js ab Version 24. Zum Spielen einer fertig gebauten HTML-Datei genügt ein aktueller Desktopbrowser.

```powershell
git clone https://github.com/PascalND/Zeitschichten.git
Set-Location Zeitschichten
npm.cmd start
```

[Spiel lokal öffnen](http://127.0.0.1:4173). Nach einer Quelltextänderung die Seite neu laden. Unter macOS und Linux funktioniert `npm` anstelle von `npm.cmd`.

| Aufgabe | Befehl |
|---|---|
| Offline-Version erzeugen | `npm.cmd run build` |
| Tests ausführen | `npm.cmd test` |
| TypeScript für die Typprüfung installieren | `npm.cmd install` |
| Typen prüfen | `npm.cmd run check` |

Den Offline-Build findest du anschließend in `dist/Zeitschichten.html`. Öffne die Datei per Doppelklick. Spielstände werden lokal im Browser gespeichert. Eine andere Dateikopie oder der lokale Server kann einen eigenen Speicherbereich haben. Version 0.2 verwendet einen eigenen Speicherplatz und lässt die älteren Feld-Spielstände unangetastet.

## Sofort frei bauen

Drücke **F** oder wähle **Freies Bauen** unter den Kapitelzielen. Alle Werkzeuge sind freigeschaltet. Die Kosten für Material und Arbeit entfallen. Die Feuerstelle lässt sich versetzen. Wähle **Beispieldorf laden**, um eine fertige Siedlung mit Obstgarten, Fischfang, Ofen und Brücke umzugestalten. Die Kampagne bleibt separat gespeichert. Drücke erneut **F** für die Rückkehr.

## In den ersten Minuten der Kampagne

1. Setze einen Sammelplatz am Waldrand oder in Ufernähe. Beim ersten Bau läuft die Uhr an. Musik und Geräusche starten mit deiner ersten Eingabe.
2. Platziere einen Holzplatz im Wald. Ein zweiter Unterstand schafft Wohnraum. Bei vier gut versorgten Tagen kann jemand zuziehen.
3. Ein Werkplatz auf felsigem Boden bringt täglich zwei Erfahrung. Bei zehn Erfahrung kannst du für sechs Holz ein Gebäude ausbauen.
4. Eine Grube erweitert das Lager. Wege verbessern die Produktion in ihrer Nähe. Am besten führst du einen Weg an mehreren Arbeitsstätten vorbei.
5. Sind alle sechs Lagerziele erreicht, wählst du den Zeitsprung. Unter **Versorgung** werden weitere Bauwerke verfügbar.

| Eingabe | Funktion |
|---|---|
| Linksklick | Platzieren oder Bauwerk verwalten |
| Q / R oder Winkelregler | Drehen, mit Umschalt in Einzelschritten |
| Umschalt + Klick | Weiterbauen oder Weg fortsetzen |
| Wege | Gerade mit zwei Punkten, Kurve mit Start, Biegung und Ende |
| Über den Fluss zeichnen | Brücke für vier zusätzliche Einheiten Holz in der Kampagne, beide Enden auf Land |
| Ziehen / Rad / Pos1 | Karte verschieben, am Mauszeiger zoomen, zentrieren |
| 1–5 / X / Esc | Werkzeug im geöffneten Bereich, Rückbau, Abbruch |
| Leertaste / M / ? | Pause, Tonregler, Spielhilfe |
| Strg + Z | Zum Zeitpunkt vor dem letzten Bauschritt zurückkehren |

## Gemeinsam weiterentwickeln

Öffne in Antigravity den gesamten Repository-Ordner. Codex und Claude Code können denselben Checkout verwenden. Für parallele Änderungen bietet sich pro Aufgabe ein separater Git-Worktree an. Der private GitHub-Zugriff setzt für jedes verwendete Werkzeug eine autorisierte Anmeldung voraus.

- [Arbeitsregeln für die drei Werkzeuge](AGENTS.md)
- [Spielidee, Epochen und nächste Aufgaben](docs/SPIELDESIGN.md)
- [Architektur und Prüfschritte](docs/ENTWICKLUNG.md)

Derzeit sind die ersten beiden Kapitel spielbar. Die Karte hat feste natürliche Grenzen. Bewohner und Wildtiere dienen der Darstellung. Das Wegenetz gewährt einen lokalen Bonus, eine vollständige Verkehrs- und Warensimulation ist geplant.
