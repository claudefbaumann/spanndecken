## Context
Pläne liegen schon als Dateiart `grundriss` beim Projekt. Die Auswertung aus Fotos ist gebaut.

## Decisions
- **Gleiche Route und gleiches Antwortschema** wie bei Fotos, mit eigener Anleitung für die KI. So gelten Prüfung,
  Kontingent und Rechte für beide Wege.
- **Vorhandene Grundrisse verwenden:** Ein Plan muss nur einmal hochgeladen werden und dient allen Räumen des Projekts.
- **Referenzmass freiwillig:** Auf einem bemassten Plan steht der Massstab schon. Eine Angabe wie 1:50 allein genügt
  nicht, weil die Druckgrösse unbekannt ist.
- **Bilder auf dem Server verkleinern** (höchstens 2576 Pixel): Das Original bleibt für die Offerte erhalten, und kleine
  Zahlen bleiben lesbar.
- **Umfang von PDF begrenzen:** Vor der Auswertung zählt der Dienst die Tokens. Über 60 000 bricht die App ab, damit ein
  Plansatz mit vielen Seiten keine hohen Kosten auslöst.

## Risks
- Masse können auf Achsen oder Rohbau bezogen sein. Darum bleibt auch ein Planmass als nicht nachgemessen gekennzeichnet.
