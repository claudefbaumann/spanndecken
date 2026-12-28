import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import { StatusBadge } from "@/components/ui/status";
import { requireUser } from "@/lib/data";
import { mailConfig, photoMeasurementEnabled } from "@/lib/env";
import type { ProjectStatus } from "@/lib/domain/types";

export const metadata: Metadata = { title: "Hilfe" };

type Topic = { id: string; title: string; content: ReactNode };

// Beschreibt immer den veröffentlichten Stand. Bei jeder Änderung an Spezifikation oder Bedienung mitziehen, siehe AGENTS.md.
export default async function Page() {
  const { user } = await requireUser();
  const mail = mailConfig() !== null;
  const parts = [{ title: "Projekte und Offerten", topics: userTopics(photoMeasurementEnabled(), mail) }];
  if (user.isAdmin) parts.push({ title: "Verwaltung", topics: adminTopics(mail) });
  return (
    <>
      <AppHeader isAdmin={user.isAdmin} />
      <main id="inhalt" className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Hilfe</h1>
          <nav aria-label="Inhalt der Hilfe" className="mt-5 text-[0.95rem] lg:sticky lg:top-6">
            {parts.map((part) => (
              <div key={part.title} className="mb-5">
                <p className="font-semibold">{part.title}</p>
                <ul className="mt-1">
                  {part.topics.map((topic) => <li key={topic.id}><a href={`#${topic.id}`} className="inline-block py-1 text-muted underline-offset-4 hover:text-ink hover:underline">{topic.title}</a></li>)}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-6 space-y-12 lg:mt-0">
          {parts.map((part) => (
            <section key={part.title} aria-label={part.title}>
              <h2 className="text-2xl font-semibold tracking-tight">{part.title}</h2>
              {part.topics.map((topic) => (
                <section key={topic.id} id={topic.id} className="mt-7 scroll-mt-6">
                  <h3 className="text-lg font-semibold">{topic.title}</h3>
                  <div className="mt-2 max-w-prose space-y-3 leading-relaxed [&_a]:underline [&_a]:underline-offset-4 [&_ol]:list-decimal [&_ul]:list-disc [&_:is(ol,ul)]:space-y-1.5 [&_:is(ol,ul)]:pl-5">{topic.content}</div>
                </section>
              ))}
            </section>
          ))}
        </div>
      </main>
    </>
  );
}

const statuses = (texts: [ProjectStatus, string][]) => (
  <dl className="space-y-2.5">
    {texts.map(([status, text]) => <div key={status} className="sm:flex sm:gap-4"><dt className="shrink-0 sm:w-28"><StatusBadge status={status} /></dt><dd>{text}</dd></div>)}
  </dl>
);

function userTopics(measurement: boolean, mail: boolean): Topic[] {
  return [
    { id: "start", title: "In fünf Schritten zur Offerte", content: (
      <ol>
        <li>Wähle unter <Link href="/projekte">Meine Projekte</Link> «Neues Projekt» und gib ihm einen Namen.</li>
        <li>Erfasse Form und Masse des Raums.</li>
        <li>Wähle Oberfläche, Farbe, Licht und Extras. Preis und 3D-Modell passen sich sofort an. Wo es passt, übernimmst du Fläche, Umfang oder Anzahl Einbauspots mit einem Klick als Menge.</li>
        <li>Ergänze Standort, Dateien und Kontakt. Strasse und Ort erscheinen als Adresse auf der Offerte.</li>
        <li>Klicke auf «Offerte anfragen». Fehlt noch etwas, zeigt dir die App, was.</li>
      </ol>
    ) },
    { id: "raum", title: "Raum erfassen", content: (
      <>
        <p>Wähle Rechteck, L-Form, U-Form oder Freiform und gib die Masse in Metern ein. Bei der Freiform ziehst du die Ecken an die richtige Stelle. Mit «Raum hinzufügen» erfasst du weitere Räume im selben Projekt.</p>
        <p>Alles wird laufend gespeichert. Oben steht «Gespeichert», sobald der letzte Stand gesichert ist.</p>
      </>
    ) },
    ...(measurement ? [{ id: "vermessung", title: "Masse aus Plan oder Fotos", content: (
      <>
        <p>Im Schritt «Raum» liest eine KI die Masse für dich aus:</p>
        <ul>
          <li><strong>Plan:</strong> Lade einen Grundriss als PDF, JPG oder PNG hoch. Zeigt er mehrere Räume, gib den Raumnamen an.</li>
          <li><strong>Fotos:</strong> Fotografiere den Raum aus mehreren Ecken und gib mindestens ein bekanntes Mass an, zum Beispiel die Breite der Tür.</li>
        </ul>
        <p>Du erhältst einen Vorschlag, den du prüfst und korrigierst. Erst mit der Übernahme ändern sich Preis und 3D-Modell. Die Masse sind geschätzt und müssen vor der Bestellung vor Ort gemessen werden.</p>
      </>
    ) }] : []),
    { id: "ansicht", title: "3D-Modell", content: <p>Ziehe das Modell mit der Maus oder dem Finger, um den Raum von allen Seiten anzusehen. Mit dem Mausrad oder zwei Fingern zoomst du. Leuchten und Einbauten verteilt die App automatisch, ihre genaue Lage wird später festgelegt.</p> },
    { id: "preis", title: "Richtpreis", content: <p>Der Richtpreis steht immer unten und enthält die Mehrwertsteuer. «Aufschlüsselung» zeigt alle Positionen. Von dort öffnest du die Richtofferte, die du drucken oder als PDF sichern kannst. Sie ist unverbindlich, bis wir sie geprüft und freigegeben haben. Dann erhält sie eine Offertnummer.</p> },
    { id: "ablauf", title: "Was nach der Anfrage passiert", content: (
      <>
        {statuses([
          ["entwurf", "Du bearbeitest das Projekt frei. Es gelten die aktuellen Preise."],
          ["angefragt", "Wir prüfen deine Anfrage. Das Projekt ist so lange gesperrt. Mit «Anfrage zurückziehen» kannst du es wieder ändern."],
          ["offeriert", "Deine Offerte ist geprüft. Ihr Preis bleibt, auch wenn sich unsere Ansätze später ändern."],
          ["angenommen", "Wir haben deine Zusage erfasst."],
          ["abgelehnt", "Die Anfrage oder Offerte kommt nicht zustande."],
        ])}
        <p>{mail && "Sobald die Offerte bereit ist, erhältst du eine E-Mail. "}Annehmen oder ablehnen kannst du sie nicht in der App. Melde dich dafür direkt bei uns.</p>
      </>
    ) },
    { id: "verwalten", title: "Projekte kopieren und löschen", content: <p>Unter <Link href="/projekte">Meine Projekte</Link> kopierst du ein Projekt samt Räumen, zum Beispiel für eine Variante. Dateien werden nicht kopiert. Löschen kannst du nur Entwürfe, und zwar endgültig.</p> },
    { id: "konto", title: "Konto und Passwort", content: <p>Unter <Link href="/konto">Konto</Link> änderst du deinen Namen und dein Passwort und meldest dich auf dem Smartphone ab. Andere Benutzer sehen deine Projekte nicht, nur wir als Anbieter.</p> },
  ];
}

function adminTopics(mail: boolean): Topic[] {
  return [
    { id: "anfragen", title: "Offertanfragen prüfen und freigeben", content: (
      <>
        <p>Unter <Link href="/admin/anfragen">Offertanfragen</Link> stehen alle offenen Anfragen, die älteste zuerst.{mail && " Bei jeder neuen Anfrage erhalten alle Admins eine E-Mail."}</p>
        <ol>
          <li>Öffne die Anfrage und kontrolliere Kontakt, Räume, Dateien und Positionen.</li>
          <li>Über «Konfiguration anpassen» änderst du Räume, Mengen oder Ausführung. Im Schritt «Standort» legst du die Anzahl Anfahrten fest.</li>
          <li>In der Tabelle passt du einzelne Ansätze an. Sie gelten in allen Räumen, aber nur für diese Offerte.</li>
          <li>Unter «Rabatt und Skonto» gewährst du Rabatt auf einzelne Positionen oder Skonto auf alles. Mit 100 % ist eine Position geschenkt und bleibt auf der Offerte sichtbar.</li>
          <li>Mit «Offerte freigeben» werden alle heutigen Preise und Texte mit der Offerte abgelegt, und sie erhält ihre Nummer.{mail && " Der Kunde erhält eine E-Mail."}</li>
        </ol>
        <p>Statt freizugeben, kannst du die Anfrage dem Kunden zur Bearbeitung zurückgeben oder ablehnen.</p>
      </>
    ) },
    { id: "freigegeben", title: "Nach der Freigabe", content: (
      <>
        <p>Eine freigegebene Offerte ist gesperrt, auch für Admins. Änderungen im Katalog haben keinen Einfluss mehr. Für eine Korrektur nimmst du die Freigabe zurück, passt an und gibst neu frei. Dabei gelten wieder die aktuellen Preise.</p>
        <p>Sagt der Kunde zu oder ab, erfasst du «Angenommen» oder «Abgelehnt». Nur Admins können das.</p>
      </>
    ) },
    { id: "preise", title: "Preise anpassen", content: (
      <>
        <p>Unter <Link href="/admin/katalog">Katalog und Preise</Link> überschreibst du einen Ansatz oder änderst ihn mit den Pfeilen um einen Franken. Mit «Speichern» gilt er sofort für alle Entwürfe und offenen Anfragen.</p>
        <ul>
          <li><strong>pro:</strong> Die Einheit bestimmt die Menge, zum Beispiel m² nach Fläche und m nach Umfang.</li>
          <li><strong>Reihenfolge:</strong> Ziehe einen Eintrag am Griff links an die gewünschte Stelle oder schiebe ihn mit den Pfeilen darüber und darunter. Das wird sofort gespeichert. Bei Oberflächen, Farben und Abhängehöhen ist der oberste aktive Eintrag bei neuen Räumen vorausgewählt.</li>
          <li><strong>Menge vorschlagen:</strong> Bei Licht und Extras bietet der Konfigurator Fläche, Umfang oder Anzahl Einbauspots als Menge an.</li>
          <li><strong>Text auf der Offerte:</strong> Hier hinterlegst du die ausführliche Bezeichnung, den Produktcode und eine Beschreibung.</li>
          <li><strong>Aktiv:</strong> Ohne Häkchen ist der Eintrag nicht mehr wählbar. Bestehende Projekte behalten ihn.</li>
        </ul>
      </>
    ) },
    { id: "alle-projekte", title: "Alle Projekte", content: <p>In der Verwaltung unter <Link href="/admin">Projekte</Link> findest du die Projekte aller Benutzer und filterst sie nach Status. Hier stehen auch angenommene und abgelehnte Offerten. Admins können Projekte in jedem Status löschen.</p> },
    { id: "einstellungen", title: "Einstellungen", content: (
      <>
        <p>Unter <Link href="/admin/einstellungen">Einstellungen</Link> pflegst du:</p>
        <ul>
          <li><strong>Logo:</strong> Lade ein Bild hoch, ziehe es hinein oder kopiere es und drücke Ctrl+V oder Cmd+V. Ein weisser Hintergrund wird entfernt. Das neue Logo gilt sofort überall, auch auf früheren Offerten.</li>
          <li><strong>Firma:</strong> Name, Zusatz, Adresse, MWST-Nummer, Telefon und E-Mail für die Offerte.</li>
          <li><strong>Kalkulation:</strong> Mehrwertsteuersatz, Mindestbetrag und die Raumhöhe, ab der ein Zuschlag gilt.</li>
          <li><strong>Texte der Offerte:</strong> Einleitung, Schlusstext, Unterschrift, Gültigkeit in Tagen und Fusszeile. Freigegebene Offerten behalten ihre Texte.</li>
        </ul>
      </>
    ) },
    { id: "admins", title: "Administratoren bestimmen", content: <p>Neue Admins müssen sich zuerst selbst registrieren. Danach suchst du sie unter <Link href="/admin/benutzer">Benutzer</Link> in der Liste der Registrierten und wählst «Zum Admin machen». Mindestens ein Admin bleibt immer bestehen.</p> },
  ];
}
