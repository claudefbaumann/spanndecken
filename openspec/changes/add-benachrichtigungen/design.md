# Design

## Decisions
- **Versand aus der App über SMTP**: kein zusätzlicher Dienst, das Postfach besteht bereits.
- **Adressen der Admins bleiben geheim**: Benutzer dürfen sie nicht lesen. Der Server holt sie mit dem geheimen Supabase-Schlüssel über eine einzige Funktion, die nur dieser Schlüssel aufrufen darf. Sonst verwendet die App ihn nur, um den Versand an Kunden zu protokollieren.
- **Mengengrenze in der Datenbank**: pro Projekt höchstens eine Mail pro Stunde, pro Person 10 und insgesamt 100 in 24 Stunden. So kann niemand das Postfach durch wiederholtes Anfragen lahmlegen.
- **Ein Fehler beim Versand hält nichts auf**: Anfrage und Freigabe gelten trotzdem. Die Mail an den Kunden lässt sich auf der Prüfseite nachholen.
