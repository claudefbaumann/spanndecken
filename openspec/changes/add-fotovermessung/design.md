## Context
Ein Foto enthält keinen Massstab. Ohne bekanntes Mass im Bild wäre jede Länge geraten.

## Decisions
- **Ein Aufruf mit festem Antwortschema** statt eines Agenten: Die Aufgabe ist eine einmalige Auswertung. Die Antwort wird
  zusätzlich auf die Grenzen der App geprüft.
- **Modell `claude-opus-5-6`:** Räumliche Schätzung ist anspruchsvoll. Lehnt es eine Anfrage ab, springt das vom Anbieter
  vorgesehene Ersatzmodell ein.
- **Eigene Route statt Server Action:** Server Actions laufen nacheinander. Eine Auswertung würde sonst das automatische
  Speichern blockieren.
- **Fotos im Browser verkleinern:** Höchstens 1600 Pixel, neu als JPEG gespeichert. Das spart Kosten und entfernt Angaben wie
  den Aufnahmeort.
- **Kontingent in der Datenbank:** Jede Auswertung wird vor dem Aufruf verbucht, auch wenn sie danach scheitert. Benutzer
  können die Einträge weder ändern noch löschen.
- **Kennzeichen `estimated` am Raum:** Es bleibt auch nach späteren Änderungen, bis die Person die Masse als geprüft markiert.

## Risks
- Schätzungen können deutlich danebenliegen. Darum zeigt die App Unsicherheit und Begründung und übernimmt nichts von selbst.
- Text auf Fotos könnte die KI beeinflussen. Sie hat keine Werkzeuge, und ihre Antwort besteht nur aus geprüften Werten.
