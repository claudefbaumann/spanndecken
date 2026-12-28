# Design

## Context
Neubau auf leerem, öffentlichem Repository. Vorlage ist ein Excel-Formular ohne Preise und ohne Raumform.

## Goals / Non-Goals
Ziele: ein schlanker, sicherer Ablauf vom Raum bis zur Richtofferte. Nicht-Ziele stehen im Proposal.

## Decisions
- **Next.js App Router mit Server Actions**: Seiten und Schreibzugriffe laufen über den Server; eine Codebasis, einfacher Betrieb auf Vercel.
- **Supabase in Zürich**: Postgres, Anmeldung und Dateispeicher aus einer Hand. Row Level Security ist die eigentliche Zugriffsgrenze; die App verwendet nur den öffentlichen Schlüssel und keinen Service-Schlüssel.
- **Konfiguration als validiertes JSON pro Projekt**: Räume werden immer zusammen gelesen und gespeichert. Eine Versionsnummer verhindert gegenseitiges Überschreiben.
- **Ein Katalog für alles Bepreiste**: Oberflächen, Höhen, Farben, Licht, Extras und Zuschläge sind Einträge derselben Tabelle. Die Einheit bestimmt die Menge, so sind Preisregeln ohne Programmierung änderbar. Einträge werden deaktiviert statt gelöscht.
- **Preise nie vom Browser übernehmen**: Totale werden nicht gespeichert, sondern aus Konfiguration und Katalog berechnet. Beim Anfragen und bei der Freigabe legt ein Datenbank-Trigger Katalog und Einstellungen im Projekt ab.
- **3D mit react-three-fiber**: Wände werden nur von innen gezeichnet, dadurch ist der Raum aus jeder Richtung einsehbar. Keine fremden Server zur Laufzeit.
- **Erster Admin**: wird einmalig in der Datenbank gesetzt, nicht automatisch an die erste Registrierung vergeben.

## Risks / Trade-offs
- Viele Lichtquellen belasten schwache Geräte → Leuchtflächen sind selbstleuchtend, echte Lichtquellen sind begrenzt.
- Der mitgelieferte Mailversand von Supabase ist stark limitiert → vor dem Start mit echten Benutzern eigenen Mail-Dienst hinterlegen.
- Platzhalterpreise könnten für echt gehalten werden → Der Auftraggeber hat den Hinweis in App und Offerte am 28.12.2026 bewusst entfernen lassen.
