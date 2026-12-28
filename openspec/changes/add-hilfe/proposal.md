# Hilfe in der App

## Why
Vorgabe des Auftraggebers vom 28.12.2026: eine einfache Anleitung, oben im Menü sichtbar, mit den Teilen, die eine
Person einsehen kann. Sie soll bei Änderungen an der Spezifikation laufend nachgeführt werden, ohne Aufforderung.

## What Changes
- Menüpunkt «Hilfe» für alle angemeldeten Personen.
- Anleitung für Benutzer, für Admins zusätzlich ein Teil zur Verwaltung.
- Projektregel: Jede Änderung an der Spezifikation prüft und aktualisiert die Hilfe.

## Capabilities
### New Capabilities
- `hilfe`: Anleitung je nach Rolle

## Impact
Neue Seite `/hilfe`, Regel in `AGENTS.md` und `openspec/config.yaml`.
