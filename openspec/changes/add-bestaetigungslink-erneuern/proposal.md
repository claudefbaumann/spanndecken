# Bestätigungslink erneuern

## Why
Links in E-Mails gelten nur einmal. Mailprogramme rufen sie teilweise vorab auf, sodass der Klick der Person mit «ungültig
oder abgelaufen» endet, obwohl die Adresse bestätigt ist. Der Auftraggeber ist beim ersten Ausprobieren darauf gestossen.

## What Changes
- Der Hinweis erklärt, dass die Adresse vielleicht schon bestätigt ist, und nennt den nächsten Schritt.
- Neue Seite, auf der man einen neuen Bestätigungslink anfordert.

## Capabilities
### New Capabilities
Keine.

### Modified Capabilities
- `benutzerkonten`: Umgang mit verbrauchten Links

## Impact
Anmeldeseite, Callback-Route und neue Seite `/bestaetigung`.
