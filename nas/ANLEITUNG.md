# Finanzen auf dem eigenen NAS

Handy und PC arbeiten auf demselben Stand. Auf dem NAS liegen die Daten nur verschlüsselt. Von aussen ist nichts offen: Der Zugang geht nur über dein privates Tailscale-Netz.

## Einmal einrichten

1. **NAS vorbereiten:** DSM aktualisieren (7.2 oder neuer), Festplatten im Speicher-Manager prüfen, im Paketzentrum «Container Manager» installieren.
2. **Tailscale-Konto** auf tailscale.com anlegen (kostenloser persönlicher Tarif). In der Verwaltung unter **DNS** «MagicDNS» und «HTTPS Certificates» einschalten.
3. **Tailscale-App** auf Handy und PC installieren und mit demselben Konto anmelden.
4. **Ordner anlegen:** In der File Station `docker/finanzen` anlegen und den Inhalt des ZIP hineinkopieren (`compose.yml`, `server.js`, `serve`). Dazu zwei leere Ordner: `daten` und `tailscale`.
5. **Firewall:** Ist die Firewall des NAS eingeschaltet, braucht es eine Regel für die Container: Systemsteuerung › Sicherheit › Firewall › Regeln bearbeiten › Erstellen, Ports «Alle», Quell-IP Subnetz `172.16.0.0` mit Maske `255.240.0.0`, «Zulassen». Sie muss über der Regel «Verweigern» stehen. Die Firewall bleibt eingeschaltet, nach aussen öffnet die Regel nichts.
6. **Schlüssel und Start:** In der Tailscale-Verwaltung unter Settings › Keys einen «Auth key» erzeugen (einmalig, 1 Tag). Container Manager › Projekt › Erstellen, Pfad `docker/finanzen`, vorhandene `compose.yml` verwenden. In der Zeile `TS_AUTHKEY=` alles nach dem `=` durch den kopierten Schlüssel ersetzen. Kein Webportal. Fertig.
7. **Adresse ablesen:** In der Tailscale-Verwaltung erscheint das Gerät `finanzen`. Seine Adresse hat die Form `finanzen.DEIN-NETZ.ts.net`. Dort beim Gerät «Disable key expiry» wählen, sonst läuft die Anmeldung nach einigen Monaten ab.
8. **Handy verbinden:** Finanzen › Einstellungen › Daten & Sicherheit › Gemeinsamer Speicher › «Erstes Gerät verbinden». Der Einrichtcode steht im Protokoll des Containers `finanzen-speicher`.
9. **PC verbinden:** Am PC die Finanzen-Seite öffnen, «Mit QR-Code verbinden» wählen, mit dem Handy scannen (Einstellungen › PC verbinden) und die Prüfzeichen vergleichen. Am PC ein Passwort ab 12 Zeichen wählen. Ab dann öffnet der PC nur mit diesem Passwort, ohne Handy. Fragt der Browser nach Zugriff auf Geräte im lokalen Netz: erlauben. Ohne Kamera geht es mit dem Code unter «Gerät hinzufügen».
10. Der Schlüssel aus Schritt 6 ist danach verbraucht.

Am Adressnamen `ts.net` ist für andere höchstens der Name sichtbar, nie der Inhalt. Tailscale «Funnel» nie einschalten: Damit wäre der Speicher öffentlich erreichbar.

## Gut zu wissen

- **NAS aus:** Beide Geräte arbeiten weiter und gleichen ab, sobald es wieder läuft.
- **Nach Stromausfall:** Der Speicher startet von selbst wieder. Stand `finanzen-netz` länger still oder wurde von Hand gestoppt, das ganze Projekt im Container Manager neu starten.
- **Passwort am PC vergessen:** Am Sperrbildschirm den QR-Code zeigen, mit dem Handy scannen und ein neues Passwort wählen.
- **Gerät verloren:** Am anderen Gerät «Geräte ansehen» › «Sperren», dazu das Gerät in der Tailscale-Verwaltung entfernen.
- **Beide Geräte verloren:** Die Daten auf dem NAS lassen sich ohne ein verbundenes Gerät nicht öffnen. Darum weiterhin eine Sicherungsdatei ausserhalb aufbewahren.
- **Neuer Einrichtcode:** nur nötig, wenn kein Gerät mehr verbunden ist. Erscheint dann beim nächsten Start von selbst.
- Unter `daten/belege` liegen die Fotos und PDF aus der App (ab 2.11.0), jedes mit eigenem Schlüssel verschlüsselt. Ohne die App sind sie unlesbar.
- Unter `daten/verlauf` liegen die letzten 20 Stände und je einer pro Woche für ein Jahr, ebenfalls verschlüsselt. Danach ersetzt der neue den ältesten.
