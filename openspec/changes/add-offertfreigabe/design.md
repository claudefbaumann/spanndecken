# Design

## Decisions
- **Freigabe in der Datenbank**: Ein Trigger prüft die erlaubten Statuswechsel und legt Katalog, Einstellungen und Anpassungen in derselben Transaktion ab. Auch Admins können eine freigegebene Offerte nicht an der App vorbei ändern.
- **Anpassungen als Code und Preis am Projekt**: Der Katalog bleibt unberührt. Bei der Freigabe gehen sie in den abgelegten Katalog ein, die Kalkulation braucht keine Sonderfälle.
- **Freigabe nur für das gesehene Total**: Der Server rechnet nach. Hat sich seit dem Öffnen ein Preis geändert, wird nicht freigegeben, sondern neu geprüft.
- **Korrektur nach der Freigabe**: Die Freigabe wird zurückgenommen, danach gelten wieder aktuelle Preise.

## Risks / Trade-offs
- Eine Offerte mit Platzhalterpreisen kann freigegeben werden → Auf Wunsch des Auftraggebers ohne Hinweis. Die Datenbank kennzeichnet solche Ansätze weiterhin.
