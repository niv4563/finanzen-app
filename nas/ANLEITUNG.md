# Finanzen auf dem eigenen NAS

Handy und PC arbeiten auf demselben Stand. Auf dem NAS liegen die Daten nur verschlüsselt. Von aussen ist nichts offen: Der Zugang geht nur über dein privates Tailscale-Netz.

## Einmal einrichten

1. **NAS vorbereiten:** DSM aktualisieren (7.2 oder neuer), Festplatten im Speicher-Manager prüfen, im Paketzentrum «Container Manager» installieren.
2. **Tailscale-Konto** auf tailscale.com anlegen (kostenloser persönlicher Tarif). In der Verwaltung unter **DNS** «MagicDNS» und «HTTPS Certificates» einschalten.
3. **Tailscale-App** auf Handy und PC installieren und mit demselben Konto anmelden.
4. **Ordner anlegen:** In der File Station `docker/finanzen` anlegen und den Inhalt des ZIP hineinkopieren (`compose.yml`, `server.js`, `serve`). Dazu zwei leere Ordner: `daten` und `tailscale`.
5. **Schlüssel für das NAS:** In der Tailscale-Verwaltung unter Settings › Keys einen «Auth key» erzeugen (einmalig verwendbar). In `docker/finanzen` eine Textdatei `.env` mit einer Zeile anlegen: `TS_AUTHKEY=` und direkt dahinter der Schlüssel.
6. **Starten:** Container Manager › Projekt › Erstellen, Pfad `docker/finanzen` wählen, vorhandene `compose.yml` verwenden, starten.
7. **Adresse ablesen:** In der Tailscale-Verwaltung erscheint das Gerät `finanzen`. Seine Adresse hat die Form `finanzen.DEIN-NETZ.ts.net`. Dort beim Gerät «Disable key expiry» wählen, sonst läuft die Anmeldung nach einigen Monaten ab.
8. **Handy verbinden:** Finanzen › Einstellungen › Daten & Sicherheit › Gemeinsamer Speicher › «Erstes Gerät verbinden». Der Einrichtcode steht im Protokoll des Containers `finanzen-speicher`.
9. **PC verbinden:** Am Handy «Gerät hinzufügen», am PC «Mit Code verbinden». Fragt der Browser nach Zugriff auf Geräte im lokalen Netz: erlauben.
10. Danach die Datei `.env` löschen oder leeren. Der Schlüssel wird nicht mehr gebraucht.

Am Adressnamen `ts.net` ist für andere höchstens der Name sichtbar, nie der Inhalt. Tailscale «Funnel» nie einschalten: Damit wäre der Speicher öffentlich erreichbar.

## Gut zu wissen

- **NAS aus:** Beide Geräte arbeiten weiter und gleichen ab, sobald es wieder läuft.
- **Gerät verloren:** Am anderen Gerät «Geräte ansehen» › «Sperren», dazu das Gerät in der Tailscale-Verwaltung entfernen.
- **Beide Geräte verloren:** Die Daten auf dem NAS lassen sich ohne ein verbundenes Gerät nicht öffnen. Darum weiterhin eine Sicherungsdatei ausserhalb aufbewahren.
- **Neuer Einrichtcode:** nur nötig, wenn kein Gerät mehr verbunden ist. Erscheint dann beim nächsten Start von selbst.
- Unter `daten/verlauf` liegen die letzten 20 Stände und je einer pro Tag (30 Tage), ebenfalls verschlüsselt.
