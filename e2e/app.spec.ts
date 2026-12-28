import { expect, test } from "@playwright/test";
import { createPerson, mailLink, mailText, newProject, password, rowTotal, service, signIn, step, total } from "./helpers";

test("Registrierung mit Bestätigung per E-Mail", async ({ page }) => {
  const email = `neu-${crypto.randomUUID()}@example.test`;
  await page.goto("/projekte");
  await expect(page).toHaveURL(/\/anmelden\?weiter=/);
  await page.getByRole("link", { name: "Neues Konto erstellen" }).click();
  await page.getByLabel("Vor- und Nachname").fill("Neue Person");
  await page.getByLabel("E-Mail").fill(email);
  await page.getByLabel("Passwort").fill("kurz");
  await page.getByRole("button", { name: "Konto erstellen" }).click();
  await expect(page.getByLabel("Passwort")).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Passwort").fill(password);
  await page.getByRole("button", { name: "Konto erstellen" }).click();
  await expect(page.getByText("Bestätige deine Adresse")).toBeVisible();
  await page.goto(await mailLink(email));
  await expect(page).toHaveURL(/\/projekte$/);
  await expect(page.getByRole("heading", { name: "Deine erste Spanndecke" })).toBeVisible();
});

test("Verbrauchter Bestätigungslink führt weiter", async ({ page, browser }) => {
  const email = `neu-${crypto.randomUUID()}@example.test`;
  await page.goto("/registrieren");
  await page.getByLabel("Vor- und Nachname").fill("Nora Neu");
  await page.getByLabel("E-Mail").fill(email);
  await page.getByLabel("Passwort").fill(password);
  await page.getByRole("button", { name: "Konto erstellen" }).click();
  const link = await mailLink(email);

  // Ein Mailprogramm ruft den Link vorab auf, danach klickt die Person.
  await fetch(link, { redirect: "manual" });
  const context = await browser.newContext();
  const second = await context.newPage();
  await second.goto(link);
  await expect(second.getByText("Oft ist deine Adresse bereits bestätigt")).toBeVisible();
  await second.getByRole("link", { name: "fordere einen neuen Link an" }).click();
  await expect(second.getByRole("heading", { name: "Neuer Bestätigungslink" })).toBeVisible();
  await second.getByLabel("E-Mail").fill(email);
  await second.getByRole("button", { name: "Link anfordern" }).click();
  await expect(second.getByText("schicken wir dir einen neuen Link")).toBeVisible();
  await signIn(second, email);
  await context.close();
});

test("Passwort zurücksetzen", async ({ page }) => {
  const email = await createPerson();
  await page.goto("/passwort-vergessen");
  await page.getByLabel("E-Mail").fill(email);
  await page.getByRole("button", { name: "Link anfordern" }).click();
  await expect(page.getByText("Falls ein Konto")).toBeVisible();
  await page.goto(await mailLink(email));
  await expect(page).toHaveURL(/\/passwort-neu$/);
  await page.getByLabel("Neues Passwort").fill("ganz-anderer-satz-9");
  await page.getByRole("button", { name: "Passwort speichern" }).click();
  await expect(page).toHaveURL(/\/projekte$/);
});

test("Konfigurieren, speichern, anfragen, offerieren", async ({ page, browser }) => {
  const problems: string[] = [];
  page.on("console", (message) => { if (message.type() === "error") problems.push(message.text()); });
  page.on("pageerror", (error) => problems.push(error.message));

  const customer = await createPerson();
  const adminEmail = await createPerson("admin");
  await signIn(page, customer);
  await newProject(page);
  const start = await total(page);
  expect(start).toBeGreaterThan(0);

  await page.getByLabel("Projektname").fill("Praxis Muster");
  await page.getByLabel("Länge").fill("6,5");
  await expect(page.getByRole("definition").filter({ hasText: /^26 m²$/ })).toBeVisible();
  await step(page, "Decke");
  await page.getByText("Hochglanz").click();
  await step(page, "Licht");
  await page.getByRole("button", { name: "Einbauspot Standard erhöhen" }).click({ clickCount: 4 });
  await expect(page.getByLabel("Einbauspot Standard", { exact: true })).toHaveValue("4");
  await page.getByRole("button", { name: "Raum hinzufügen" }).click();
  await expect(page.getByRole("button", { name: "Raum 2", exact: true })).toHaveAttribute("aria-pressed", "true");
  const configured = await total(page);
  expect(configured).toBeGreaterThan(start * 1.8);
  await expect(page.getByText("Gespeichert")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Projektname")).toHaveValue("Praxis Muster");
  expect(await total(page)).toBe(configured);

  await page.getByRole("button", { name: "Offerte anfragen" }).click();
  await expect(page.getByText("Für die Anfrage fehlt noch:")).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill("Muster");
  await page.getByRole("textbox", { name: "Telefon" }).fill("031 000 00 00");
  await page.getByRole("button", { name: "Vierstellige PLZ angeben" }).click();
  await page.getByLabel("PLZ").fill("3000");
  await page.getByRole("button", { name: "Offerte anfragen" }).click();
  await expect(page.getByText("Angefragt", { exact: true })).toBeVisible();
  await step(page, "Raum");
  await expect(page.getByLabel("Länge")).toBeDisabled();

  const id = page.url().split("/").pop();
  await page.goto(`/projekte/${id}/offerte`);
  await expect(page.getByRole("heading", { name: "Richtofferte" })).toBeVisible();

  // Fremde sehen das Projekt nicht, Admins können es offerieren.
  const other = await browser.newPage();
  await signIn(other, await createPerson());
  await other.goto(`/projekte/${id}`);
  await expect(other.getByRole("heading", { name: "Nicht gefunden" })).toBeVisible();
  await other.goto("/admin");
  await expect(other.getByRole("heading", { name: "Nicht gefunden" })).toBeVisible();
  await other.close();

  const context = await browser.newContext();
  const admin = await context.newPage();
  expect(await mailText(adminEmail, "Neue Offertanfrage")).toContain(`/admin/anfragen/${id}`);
  await signIn(admin, adminEmail);
  await admin.goto(`/projekte/${id}`);
  await admin.getByRole("link", { name: "Prüfen und freigeben" }).click();
  await expect(admin).toHaveURL(new RegExp(`/admin/anfragen/${id}$`));
  await admin.setViewportSize({ width: 360, height: 740 });
  expect(await admin.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await admin.setViewportSize({ width: 1440, height: 900 });
  const before = await rowTotal(admin);
  await admin.getByRole("button", { name: "Ansatz Hochglanz erhöhen" }).first().click();
  await expect(admin.getByText("Der Kunde sieht zurzeit")).toBeVisible();
  await admin.getByRole("button", { name: "Anpassungen speichern" }).click();
  await expect(admin.getByRole("button", { name: "Anpassungen speichern" })).toBeHidden();
  const adjusted = await rowTotal(admin);
  expect(adjusted).toBeGreaterThan(before);

  // Ändert sich der Katalog während der Prüfung, wird nicht blind freigegeben.
  const travel = service().from("catalog_items");
  await travel.update({ price: 130 }).eq("code", "anfahrt");
  try {
    await admin.getByRole("button", { name: "Offerte freigeben" }).click();
    await admin.getByRole("button", { name: "Freigeben", exact: true }).click();
    await expect(admin.getByText("Im Katalog hat sich ein Preis geändert")).toBeVisible();
    await admin.reload();
    expect(await rowTotal(admin)).toBeGreaterThan(adjusted);
    await admin.getByLabel("Rabatt auf eine Position").selectOption({ label: "Anfahrt und Installation" });
    await admin.getByLabel("Rabatt Anfahrt und Installation", { exact: true }).fill("100");
    await admin.getByLabel("Skonto").fill("2");
    await expect(admin.getByText("Skonto 2 %")).toBeVisible();
    const approved = await rowTotal(admin);
    await admin.getByRole("button", { name: "Offerte freigeben" }).click();
    await admin.getByRole("button", { name: "Freigeben", exact: true }).click();
    await expect(admin.getByText("Die Preise sind mit der Offerte abgelegt")).toBeVisible();
    await expect(admin.getByText(/Der Kunde wurde am .* per E-Mail informiert/)).toBeVisible();
    expect(await mailText(customer, "Deine Offerte ist bereit")).toContain(`/projekte/${id}/offerte`);
    await service().from("catalog_items").update({ price: 100 }).eq("code", "anfahrt");
    await page.goto(`/projekte/${id}/offerte`);
    await expect(page.getByRole("heading", { name: /^Offerte \d{2}_\d{3,}$/ })).toBeVisible();
    expect(await rowTotal(page)).toBe(approved);
    await expect(page.getByText("Skonto 2%")).toBeVisible();
    await expect(page.getByRole("row", { name: /Anfahrt und Installation.*130\.00 100% 0\.00/ })).toBeVisible();
  } finally {
    await service().from("catalog_items").update({ price: 100 }).eq("code", "anfahrt");
  }
  await context.close();
  await page.goto(`/projekte/${id}`);
  await expect(page.getByText("Offeriert", { exact: true })).toBeVisible();

  expect(problems).toEqual([]);
});

test("Gleichzeitige Bearbeitung überschreibt nichts", async ({ page, context }) => {
  await signIn(page, await createPerson());
  await newProject(page);
  const second = await context.newPage();
  await second.goto(page.url());
  await second.getByLabel("Projektname").fill("Zweites Fenster");
  await expect(second.getByText("Speichert …")).toBeVisible();
  await expect(second.getByText("Gespeichert")).toBeVisible();
  await page.getByLabel("Projektname").fill("Erstes Fenster");
  await expect(page.getByText("an anderer Stelle geändert")).toBeVisible();
  const { data } = await service().from("projects").select("title").eq("id", page.url().split("/").pop());
  expect(data).toEqual([{ title: "Zweites Fenster" }]);
});

test("Dateien und Freiform", async ({ page }) => {
  await signIn(page, await createPerson());
  await newProject(page);
  await page.getByText("Freiform").click();
  const corner = page.getByRole("button", { name: /^Ecke 2,/ });
  await corner.focus();
  await corner.press("Shift+ArrowRight");
  await expect(page.getByRole("definition").filter({ hasText: /^21 m²$/ })).toBeVisible();
  await page.getByRole("button", { name: "Wand 1 teilen" }).press("Enter");
  await expect(page.getByRole("button", { name: /^Ecke 5,/ })).toBeVisible();

  await step(page, "Dateien");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  const input = page.getByLabel("Grundriss: Dateien wählen");
  await input.setInputFiles({ name: "böse.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg/>") });
  await expect(page.getByText("Nur Bilder")).toBeVisible();
  await input.setInputFiles({ name: "plan.png", mimeType: "image/png", buffer: png });
  await expect(page.getByText("plan.png", { exact: true })).toBeVisible();
  await page.reload();
  await step(page, "Dateien");
  await expect(page.getByText("plan.png", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "plan.png löschen" }).click();
  await page.getByRole("button", { name: "Löschen", exact: true }).click();
  await expect(page.getByText("plan.png", { exact: true })).toBeHidden();
});

test("Raum aus Fotos schätzen, korrigieren und übernehmen", async ({ page }) => {
  await signIn(page, await createPerson());
  await newProject(page);
  const start = await total(page);
  await page.getByRole("button", { name: "Masse aus Plan oder Fotos" }).click();
  const dialog = page.getByRole("dialog", { name: /Masse aus Plan|Vorschlag/ });
  await dialog.getByText("Fotos", { exact: true }).click();

  await dialog.getByRole("button", { name: "Fotos auswerten" }).click();
  await expect(dialog.getByText("Es fehlt noch: mindestens ein Foto")).toBeVisible();

  const photo = await page.screenshot({ type: "png" });
  await dialog.getByLabel("Fotos vom Raum: Dateien wählen").setInputFiles([
    { name: "ecke-1.png", mimeType: "image/png", buffer: photo }, { name: "ecke-2.png", mimeType: "image/png", buffer: photo },
  ]);
  await expect(dialog.getByText("ecke-2.jpg", { exact: true })).toBeVisible();
  await dialog.getByLabel("Was ist es?").fill("Fehlt");
  await dialog.getByLabel("Mass", { exact: true }).fill("80");
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Fotos auswerten" }).click();
  await expect(dialog.getByText("auf keinem Foto zu sehen")).toBeVisible();

  await dialog.getByLabel("Was ist es?").fill("Breite der Tür");
  await dialog.getByRole("button", { name: "Fotos auswerten" }).click();
  await expect(dialog.getByText("± 12 %")).toBeVisible();
  expect(await total(page)).toBe(start);

  await dialog.getByLabel("Länge", { exact: true }).fill("6,0");
  await expect(dialog.getByLabel("Lampenstelle bis 150 mm Durchmesser", { exact: true })).toHaveValue("3");
  await dialog.getByRole("button", { name: "Masse übernehmen" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("definition").filter({ hasText: /^25.2 m²$/ })).toBeVisible();
  await expect(page.getByLabel("Raumhöhe roh")).toHaveValue("262");
  await expect(page.getByText("Gespeichert")).toBeVisible();
  const id = page.url().split("/").pop();
  await page.goto(`/projekte/${id}/offerte`);
  await expect(page.getByText("Masse geschätzt, vor der Bestellung vor Ort zu messen")).toBeVisible();

  await page.goto(`/projekte/${id}`);
  await page.getByRole("button", { name: "Masse sind nachgemessen" }).click();
  await expect(page.getByText("Die Masse stammen aus einem Plan")).toBeHidden();
});

test("Raum aus einem Plan ablesen", async ({ page }) => {
  await signIn(page, await createPerson());
  await newProject(page);
  await page.getByRole("button", { name: "Masse aus Plan oder Fotos" }).click();
  const dialog = page.getByRole("dialog", { name: /Masse aus Plan|Vorschlag/ });
  const evaluate = dialog.getByRole("button", { name: "Plan auswerten" });
  const upload = dialog.getByLabel("Grundriss: Dateien wählen");

  await evaluate.click();
  await expect(dialog.getByText("Es fehlt noch: ein Plan als PDF, JPG oder PNG, deine Zustimmung.")).toBeVisible();

  await upload.setInputFiles({ name: "plansatz.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(9_000, "%PDF-1.4 ") });
  await expect(dialog.getByRole("link", { name: "plansatz.pdf" })).toBeVisible();
  await dialog.getByRole("checkbox").check();
  await evaluate.click();
  await expect(dialog.getByText("Dieses PDF ist zu umfangreich.")).toBeVisible();

  await upload.setInputFiles({ name: "eg.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
  await expect(dialog.getByRole("radio", { name: "eg.pdf" })).toBeChecked();
  await evaluate.click();
  await expect(dialog.getByText("mehrere Räume: Wohnen und Küche")).toBeVisible();

  await upload.setInputFiles({ name: "eg.png", mimeType: "image/png", buffer: await page.screenshot({ type: "png" }) });
  await expect(dialog.getByRole("radio", { name: "eg.png" })).toBeChecked();
  await dialog.getByLabel("Welcher Raum?").fill("Wohnen");
  await evaluate.click();
  await expect(dialog.getByText("Aus dem Plan gelesen, Seitenlängen auf etwa ± 1 % genau")).toBeVisible();
  await dialog.getByRole("button", { name: "Masse übernehmen" }).click();
  await expect(page.getByRole("definition").filter({ hasText: /^20.52 m²$/ })).toBeVisible();
  await expect(page.getByText("Die Masse stammen aus einem Plan")).toBeVisible();
});

test("Admin pflegt Katalog", async ({ page }) => {
  await signIn(page, await createPerson("admin"));
  await page.goto("/admin/katalog");
  const label = `Testleuchte ${crypto.randomUUID().slice(0, 6)}`;
  const light = page.locator("section", { has: page.getByRole("heading", { name: "Licht", exact: true }) });
  await light.getByRole("button", { name: "Eintrag hinzufügen" }).click();
  const form = page.getByRole("form", { name: "neuer Eintrag" });
  await form.getByLabel("Bezeichnung").fill(label);
  await form.getByRole("textbox", { name: "Ansatz neuer Eintrag" }).fill("122.45");
  await form.getByRole("button", { name: "Ansatz neuer Eintrag erhöhen" }).click();
  await expect(form.getByRole("textbox", { name: "Ansatz neuer Eintrag" })).toHaveValue("123.45");
  await form.getByRole("button", { name: "neuer Eintrag speichern" }).click();
  const row = page.getByRole("form", { name: label });
  await expect(row).toBeVisible();
  await row.getByLabel("Aktiv").uncheck();
  await row.getByRole("button", { name: `${label} speichern` }).click();
  await expect(page.getByText("Gespeichert", { exact: true })).toBeVisible();

  // Ein Beispielpreis bleibt einer, bis sich der Ansatz ändert.
  const isExample = async () => (await service().from("catalog_items").select("placeholder").eq("label", label).single()).data?.placeholder;
  const marked = await service().from("catalog_items").update({ placeholder: true }).eq("label", label);
  expect(marked.error).toBeNull();
  await row.getByLabel("Aktiv").check();
  await row.getByRole("button", { name: `${label} speichern` }).click();
  await expect(row.getByRole("button", { name: `${label} speichern` })).toBeDisabled();
  await expect(page.getByText("Gespeichert", { exact: true })).toBeVisible();
  expect(await isExample()).toBe(true);
  await row.getByRole("button", { name: `Ansatz ${label} erhöhen` }).click();
  await row.getByLabel("Aktiv").uncheck();
  await row.getByRole("button", { name: `${label} speichern` }).click();
  await expect.poll(isExample).toBe(false);
  await expect(page.getByText("Gespeichert", { exact: true })).toBeVisible();

  // Sortieren mit Pfeil, Maus und Tastatur. Der Testeintrag ist inaktiv und steht nur in dieser Gruppe.
  const names = () => light.getByRole("listitem").getByLabel("Bezeichnung").evaluateAll((fields) => fields.map((field) => (field as HTMLInputElement).value));
  const saved = async (steps: number) => {
    await expect(light.getByText("Reihenfolge gespeichert.")).toBeVisible();
    expect((await names()).toReversed().indexOf(label)).toBe(steps);
  };
  await light.getByRole("button", { name: `${label} nach oben schieben` }).click();
  await saved(1);
  const grip = light.getByRole("button", { name: `${label} verschieben` });
  await grip.scrollIntoViewIfNeeded();
  const from = (await grip.boundingBox())!;
  const above = (await light.getByRole("listitem").nth(-3).boundingBox())!;
  await page.mouse.move(from.x + 10, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(from.x + 10, from.y - 20, { steps: 4 });
  await page.mouse.move(from.x + 10, above.y + 20, { steps: 8 });
  await page.mouse.up();
  await saved(2);
  await page.reload();
  expect((await names()).toReversed().indexOf(label)).toBe(2);
  const count = (await names()).length;
  await grip.focus();
  await page.keyboard.press("Space");
  await expect(page.getByText(`${label} über Position ${count - 2} `)).toBeAttached();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByText(`${label} über Position ${count - 1} `)).toBeAttached();
  await page.keyboard.press("Space");
  await saved(1);

  await page.goto("/projekte");
  await newProject(page);
  await step(page, "Licht");
  await expect(page.getByLabel("Einbauspot DALI", { exact: true })).toBeVisible();
  await expect(page.getByLabel(label, { exact: true })).toBeHidden();
});

test("Nur Admins bestimmen neue Admins aus den Registrierten", async ({ page }) => {
  const person = await createPerson();
  await signIn(page, await createPerson("admin"));
  await page.goto("/admin/benutzer");
  const registered = page.getByRole("region", { name: "Registrierte" });
  await registered.getByRole("searchbox").fill(person);
  await expect(registered.getByRole("listitem")).toHaveCount(1);
  await registered.getByRole("button", { name: "Zum Admin machen" }).click();
  await registered.getByRole("dialog").getByRole("button", { name: "Zum Admin machen" }).click();
  await expect(page.getByRole("region", { name: "Administratoren" }).getByText(person)).toBeVisible();
  await expect(registered.getByText("Niemand gefunden.")).toBeVisible();
});

test("Logo einfügen, hochladen und zurücksetzen", async ({ page, browser }) => {
  await signIn(page, await createPerson("admin"));
  await page.goto("/admin/einstellungen");
  const current = page.getByAltText("Aktuelles Logo");
  const standard = await current.getAttribute("src");
  const saved = page.getByText("Neues Logo gespeichert");
  const svg = (color: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#fff"/><rect x="50" y="50" width="300" height="60" fill="${color}"/></svg>`;
  try {
    // Einfügen aus der Zwischenablage
    await page.evaluate((text) => {
      const data = new DataTransfer();
      data.items.add(new File([text], "logo.svg", { type: "image/svg+xml" }));
      document.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    }, svg("#123456"));
    await expect(saved).toBeVisible();
    await expect(current).toHaveAttribute("src", /\/firma\/logo-/);
    const pasted = (await current.getAttribute("src"))!;
    // Der weisse Rand ist weg.
    await expect.poll(() => current.evaluate((image: HTMLImageElement) => image.naturalWidth / image.naturalHeight)).toBeCloseTo(5, 1);

    const guest = await browser.newPage({ viewport: { width: 360, height: 740 } });
    await guest.goto("/anmelden");
    await expect(guest.locator("header img")).toHaveAttribute("src", pasted);
    await guest.close();

    // Hochladen; die bisherige Datei verschwindet.
    await page.getByLabel("Logo: Datei wählen").setInputFiles({ name: "neu.svg", mimeType: "image/svg+xml", buffer: Buffer.from(svg("#aa0000")) });
    await expect(current).not.toHaveAttribute("src", pasted);
    const name = pasted.split("/").pop()!;
    expect((await service().storage.from("firma").list("", { search: name })).data).toEqual([]);

    await page.getByLabel("Logo: Datei wählen").setInputFiles({ name: "falsch.png", mimeType: "image/png", buffer: Buffer.from("kein Bild") });
    await expect(page.getByText("kein lesbares Bild")).toBeVisible();
  } finally {
    await page.getByRole("button", { name: "Standardlogo verwenden" }).click();
    await expect(current).toHaveAttribute("src", standard!);
  }
});

test("Hilfe zeigt nur, was zur Rolle gehört", async ({ page, browser }) => {
  await signIn(page, await createPerson());
  await page.getByRole("link", { name: "Hilfe" }).click();
  await expect(page.getByRole("heading", { name: "Hilfe", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Masse aus Plan oder Fotos" })).toBeVisible();
  await expect(page.getByText("Verwaltung")).toHaveCount(0);
  await expect(page.locator('a[href^="/admin"]')).toHaveCount(0);
  const context = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const admin = await context.newPage();
  await signIn(admin, await createPerson("admin"));
  await admin.goto("/hilfe");
  await expect(admin.getByRole("heading", { name: "Preise anpassen" })).toBeVisible();
  expect(await admin.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await context.close();
});

test("Smartphone ohne waagrechtes Scrollen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  for (const path of ["/", "/anmelden", "/registrieren", "/bestaetigung"]) {
    await page.goto(path);
    expect(await wide(), path).toBeLessThanOrEqual(0);
  }
  await signIn(page, await createPerson("admin"));
  await newProject(page);
  const project = new URL(page.url()).pathname;
  for (const name of ["Raum", "Decke", "Licht", "Extras", "Standort", "Dateien", "Kontakt"]) {
    await step(page, name);
    expect(await wide(), name).toBeLessThanOrEqual(0);
  }
  await expect(page.getByTestId("total")).toBeInViewport();
  for (const path of [`${project}/offerte`, "/projekte", "/hilfe", "/konto", "/admin", "/admin/anfragen", "/admin/katalog", "/admin/einstellungen", "/admin/benutzer"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await wide(), path).toBeLessThanOrEqual(0);
  }
  await expect(page.getByRole("link", { name: "Benutzer", exact: true })).toBeInViewport({ ratio: 0.9 });
});
