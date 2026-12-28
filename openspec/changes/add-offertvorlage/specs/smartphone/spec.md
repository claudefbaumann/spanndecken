## ADDED Requirements

### Requirement: Alle Seiten auf dem Smartphone
Jede Seite, auch Verwaltung, 3D-Modell, Offerte und Hilfe, MUST ab 320 Pixel Breite ohne waagrechtes Scrollen der Seite vollständig bedienbar sein.

#### Scenario: Schmaler Bildschirm
- **WHEN** eine Seite auf einem 320 Pixel breiten Bildschirm geöffnet wird
- **THEN** sind alle Inhalte lesbar und keine Schaltfläche liegt ausserhalb der Seite

#### Scenario: Quer gehalten
- **WHEN** der Konfigurator auf einem quer gehaltenen Smartphone geöffnet ist
- **THEN** scrollen 3D-Modell und Preisleiste mit, damit Platz für die Eingaben bleibt

#### Scenario: Gewählter Bereich der Verwaltung
- **WHEN** ein Admin auf dem Smartphone einen Bereich der Verwaltung öffnet
- **THEN** ist dieser Bereich in der Leiste sichtbar
