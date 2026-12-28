# Änderungen

Neue Einträge immer oben anfügen. Der Abschnitt der Version erscheint in der App unter «Was ist neu?».

## 2.27.0

**Die App läuft deutlich flüssiger.**
- Entsperren, Seitenwechsel und Speichern rechnen nur noch, was nötig ist. Beim Speichern wird die Seite einmal statt zweimal gezeichnet.
- Ein Seitenwechsel verschlüsselt nicht mehr jedes Mal alle Daten. Die zuletzt offene Ansicht wird gesammelt gesichert, spätestens beim Verlassen oder Sperren.
- Längere Prüfungen (Kategorien, Glocke, Abgleich) laufen in kleinen Schritten, dazwischen reagiert die App.
- Ist der eigene Server nicht erreichbar, speichert die App nicht mehr bei jedem Versuch alles neu.

**Fehler behoben:** Ohne eingerichtetes Passwort brach der Start seit 2.23.0 ab, bevor alle Teile geladen waren. Mit Passwort oder Fingerabdruck war nichts betroffen.
- Neue Testreihe `tempo227` (erfundene Daten).

## 2.26.0

**Buchungen richtig filtern.**
- Mehrere Konten gleichzeitig wählen, dazu Kategorien, Etiketten, Eintragsart, Betragsbereich, Überträge, Status, Zahlungsart und Sortierung. Am PC steht der Filter links neben der Liste, am Handy öffnet er als Blatt.
- Aktive Filter stehen immer über der Liste und lassen sich einzeln entfernen. Filter kannst du unter einem Namen speichern.

**Konten nach Zeitraum.**
- Auf der Seite «Konten» Buchungen, Verlauf und Summen nach Monat, Jahr oder eigenem Zeitraum ansehen.
- Zwei Schalter direkt bei jedem Konto: Kachel auf der Startseite, in der Statistik einbeziehen (Verfügbar).

**Früher bezahlt.**
- Auch geplante und geschätzte Zahlungen lassen sich als bezahlt markieren, mit Betrag, Datum und Konto. Bis die Bank abbucht, bleibt der Betrag in der Voraussage genau einmal abgezogen; die echte Buchung schliesst ihn ab. «Doch offen» macht es rückgängig.
- Neue Testreihe `filter` (erfundene Daten).

## 2.25.0

**Kategorien & Regeln ist neu gestaltet.**
- **Kategorien:** Karten pro Gruppe mit Betrag pro Monat statt einer endlosen Liste, dazu Suche, Filter und eine Übersicht, wie viel Muss, Brauch und Will ist. Unbenutzte Kategorien sind eingeklappt.
- **Zuordnen, Angaben ergänzen, Regeln und Etiketten** haben denselben klaren Aufbau: das Wichtigste oben, eine Handlung pro Zeile, Suche bei langen Listen.
- **Vorschläge zur Einordnung** stehen ruhig auf der Seite. Es geht kein Fenster mehr ungefragt auf.
- **Fehler behoben:** Nach einem Neustart mit dem Wallet-Export landeten alle neuen Kategorien unter «Grundbedürfnisse». Neue werden jetzt passend eingeordnet; für bestehende sind die Vorschläge schon angehakt.

**Neuer Menüpunkt «Konten» am PC und am Handy.**
- Alle Konten auf einer Seite, auch jene ohne Kachel auf der Startseite. Daneben das gewählte Konto mit Verlauf, Buchungen und Kontostand nach jeder Buchung. Säule 3a und Anlagen bleiben bis zur Freigabe verdeckt.
- «Konten» unter Einstellungen heisst jetzt Konten › Stände & Reserven.
- PC-Startseite: Die doppelte Liste «Letzte Einträge» mit abgeschnittenen Beträgen ist weg.
- Neue Testreihe `seiten` (erfundene Daten).

## 2.24.0

**Das Geldfluss-Brett ist sauber geordnet.**
- **Aufbau bleibt:** Kästchen und Drähte wie bisher, alle Verbindungen unverändert.
- **Klare Spalten:** Einkommen, Konto, weitere Konten, Ausgaben. Kein Draht läuft hinter einem Kästchen, die Beträge überdecken sich nicht, die Schrift ist grösser, alles ist ohne Schieben sichtbar.
- **Dein Brett wird einmal geordnet**, mit Rückgängig. Was du danach von Hand verschiebst, bleibt liegen; «Anordnen» räumt wieder auf.
- **Das Brett steht zuoberst**, Hinweise und Auswertungen darunter, die Hilfe ist eingeklappt.
- **Auf dem Handy** steht derselbe Fluss als Liste von oben nach unten.

**Vom Monats- zum Jahresabo gewechselt?**
- Die App erkennt es und schlägt vor, den bisherigen Monatsbetrag weiter aufs Sparkonto zu legen. Ein Tipp richtet den geplanten Übertrag ein, senkt das Budget und merkt das nächste Jahresabo vor. Rückgängig ist möglich. Den Dauerauftrag erfasst du selbst bei der Bank.
- Neue Testreihe `flussbild` (erfundene Daten).

## 2.23.0

**Die App erkennt Schweizer Muster und deine wiederkehrenden Zahlungen.**
- **Neue Seite Analyse › Fixkosten & Muster:** Was jeden Monat, mehrmals oder einmal im Jahr kommt, mit Monaten und Betrag. Eine Grafik zeigt, wann es teuer wird. Stimmt etwas nicht, antippen und ändern.
- **Schweizer Rhythmen:** Steuern in Raten, Krankenkasse, Miete, Hypothek, Strom, Versicherungen, Serafe und Wehrpflichtabgabe werden auch bei wechselnden Beträgen und Texten erkannt.
- **Säule 3a einmal im Jahr:** Sie zählt als Sparen, nicht als Fixkosten, und steht nur noch gegen Jahresende im Lohnplan. Der Höchstbetrag 2027 (CHF 7373) ist eingetragen.
- **Fixkosten richtig gerechnet:** heutiger Betrag statt alter Durchschnitt, Beendetes zählt nicht. Analyse, «Im Griff» und Notgroschen zeigen dieselbe Zahl.
- **Kommende Zahlungen** enthalten auch, was nur aus früheren Jahren bekannt ist. Einkaufen und Essen gelten nicht mehr als Rechnung.
- Neue Testreihe `muster` (erfundene Daten).

## 2.22.0

**Einmal ändern, alle gleichen mit anpassen. Deutlich flüssiger. Kontonummern gekürzt.**
- **Rückwirkend anpassen:** Machst du aus einer Buchung einen Übertrag oder gibst ihr eine andere Kategorie, sucht die App alle gleichen von früher und fragt einmal. Du kannst die Liste ansehen, einzelne abwählen und alles rückgängig machen.
- **Übertrag sauber auf beiden Seiten:** Die passende Buchung auf dem anderen Konto wird mitgenommen und zählt dort nicht mehr als Einnahme. Künftige gleiche Buchungen erkennt die App selbst.
- **Flüssiger:** Buchung speichern rund 3,5-mal schneller, Buchungen, Budget und «Im Griff» rund 4-mal, Startseite doppelt so schnell. Aufwendige Prüfungen laufen erst, wenn du nichts antippst.
- **Kontonummern:** Auf Seiten, in Fenstern, Feldern, Meldungen und exportierten Listen stehen höchstens die letzten 8 Zeichen. Das gilt auch für Kartennummern und Referenzen.
- Neue Testreihe `rueckfrage` (erfundene Daten), mit Zeitgrenze für 7000 Buchungen.

## 2.21.0

**Der 13. Monatslohn ist berücksichtigt.**
- **Von selbst erkannt:** Die App sieht, ob er im November oder Dezember kommt, auch wenn er getrennt ausbezahlt wird. Ändern kannst du es unter Budget › Einkommen.
- **Behoben:** Nach dem doppelten Dezemberlohn erwartete die Voraussage im Januar wieder einen doppelten. Jetzt rechnet sie mit dem üblichen Lohn am üblichen Tag.
- **Behoben:** Ein geplanter Lohn galt im Dezember als nicht eingegangen, wenn er zusammen mit dem 13. kam.
- **Voraussage und 12-Monats-Prognose** zählen den 13. genau im richtigen Monat. Die Sparquote gilt neu über 12 Monate und enthält so immer genau einen.
- **Lohntag-Plan:** Der 13. steht als «zurücklegen» und nicht mehr unter «Frei zum Leben».
- **Budget:** Mit einem Tipp planst du ihn im richtigen Monat ein.
- Neue Testreihe `lohn13` (erfundene Daten).

## 2.20.0

**Geplantes als erledigt markieren, Voraussage zum Nachrechnen.**
- **Neuer Knopf «Erledigt»** bei jeder geplanten Zahlung. Sie verschwindet aus Liste, Kalender und Voraussage. Die nächste Fälligkeit kommt wieder, ausser du wählst «Nie mehr zeigen». Rückgängig unter «Erledigt».
- **«Konto fällt unter 0» stimmte oft nicht:** Alle geplanten Zahlungen gingen vom Hauptkonto weg, auch solche anderer Konten. Überträge zählten als Ausgabe, der Lohn gar nicht. Jetzt zählt alles auf dem richtigen Konto.
- **«So gerechnet»** zeigt jeden Posten mit Zwischenstand. Ungewöhnlich hohe Beträge werden genannt, ein Antippen öffnet die Zahlung zum Ändern.
- Neue Testreihe `erledigt` (erfundene Daten).

## 2.19.0

**Ein Übertrag passt immer beide Kontostände an.**
- **Behoben:** Fiel ein Übertrag in die Tage rund um den eingetragenen Stand, blieb das zweite Konto still stehen und der Verlauf der Vergangenheit verschob sich. Jetzt geht der heutige Stand mit, frühere Tage bleiben unverändert.
- **Wenn die App es nicht wissen kann, fragt sie** mit zwei Beträgen. Eine Antwort genügt meist für beide Konten.
- **Ausgeblendete Konten laufen immer weiter.** «Nur ausblenden» legt ein Konto nicht mehr still. Früher stillgelegte Konten holst du unter Einstellungen › Konten zurück.
- **Überweisung auf das eigene Konto** zählt als Übertrag, nicht mehr als Ausgabe ohne Kategorie.
- **Hinweis im Konto:** wenn die Kachel aus ist, der Betrag aber noch in «Verfügbar» steckt.
- Neue Testreihe `beidekonten` (erfundene Daten).

## 2.18.0

**Pro Konto wählen, ob die Kachel vorne steht.**
- **Neuer Schalter «Kachel auf der Startseite zeigen»** im Konto, direkt unter «Zählt zu Verfügbar». Beide sind unabhängig voneinander und gelten am PC und am Handy.
- **Nur die Anzeige ändert sich:** Kontostand, Verfügbar, Reserve und Buchungen bleiben gleich. Unter Einstellungen › Konten siehst du weiterhin alle Konten.

## 2.17.0

**Eigener Reiter für Rechnungen und Zahlungen, Notgroschen neu gerechnet.**
- **«Rechnungen & Zahlungen»:** alles Offene in einer Liste nach Fälligkeit: überfällig, nächste 7 Tage, nächste 30 Tage, später. Rechnung, Foto oder regelmässige Zahlung erfasst du direkt dort.
- **«Bezahlt» antippen:** Die Rechnung wartet dann auf die Bankdatei. Es entsteht keine zusätzliche Buchung.
- **Handy:** «Zahlungen» steht in der unteren Leiste, «Planen» findest du im Menü.
- **Notgroschen über alle Monate:** Bisher zählten nur die letzten 6 Monate. Einmalige grosse Beträge verfälschen den Durchschnitt nicht mehr.
- **Alle Fixkosten sind gedeckt:** Steuern, Miete, Versicherungen und Jahreskosten zählen anteilig pro Monat. Sind deine Fixkosten höher als der Durchschnitt, gelten sie.
- **Rechnung sichtbar:** Unter «Ziele & Reserve» siehst du jeden Posten, kannst ihn ausschalten oder auf «Nur Fixkosten» stellen.
- Neue Testreihen `zahlung` und `notgroschen` (erfundene Daten).

## 2.16.0

**Ein Konto, ein Fenster.**
- **Alles an einem Ort:** Konto antippen und Stand, Name, Art, Farbe und «Zählt zu Verfügbar» ändern. Die früheren Fenster und die doppelten Listen auf der Kontenseite sind weg.
- **Stand jederzeit ändern, ohne Passwort.** Auch bei verdeckten Konten auf der Startseite: Der Betrag bleibt verdeckt, der neue Stand lässt sich trotzdem eintragen.
- **Konto löschen:** mit oder ohne Buchungen, oder nur ausblenden. Die Stände der übrigen Konten bleiben gleich, sonst bricht die App ab. Rückgängig ist möglich.
- **Kacheln selbst anordnen:** «Anordnen» antippen und ziehen. Die Reihenfolge gilt überall.
- **Neues Konto:** nur noch Name, Art und heutiger Stand.
- Neue Testreihe `konto` (erfundene Daten).

## 2.15.0

**Kontostand überall gleich, kleine Kacheln, echte Grafik.**
- **Derselbe Stand an beiden Orten:** Startseite und Einstellungen › Konten zeigen den heutigen Kontostand mit Rappen. Der Planwert «Anfang Monat» ist aus den Kacheln verschwunden.
- **Kacheln etwa halb so hoch**, auf der Kontenseite ganz oben.
- **Echter Verlauf:** ein Punkt pro Tag aus deinen Buchungen, in der Kachel die letzten 30 Tage. Der Kontoverlauf hat jetzt ebenfalls Tagespunkte und einen passenden Massstab.
- **«Diesen Monat ausgegeben»:** Buchungen ohne Kategorie stehen getrennt, damit eine einzelne ungeklärte Zahlung die Summe nicht verfälscht.

## 2.14.1

**Die App läuft wieder flüssig.**
- **Startseite am Handy:** rund doppelt so schnell. Auswertungen über alle Buchungen werden gemerkt, bis sich etwas ändert.
- **Buchungsliste schneller:** Die App durchsuchte für jede Zeile zweimal alle Buchungen, jetzt nutzt sie ein Verzeichnis.
- An den Zahlen ändert sich nichts.

## 2.14.0

**Neue Oberfläche und Uhrzeit bei jeder Buchung.**
- **Startseite am PC neu:** oben «Verfügbar» und alle Konten auf einen Blick, darunter die letzten Buchungen, rechts was heute wichtig ist.
- **Besser lesbar:** grössere Schrift, dunklerer Text, mehr Abstand. In der Buchungsliste stehen Konto, Kontostand und Betrag in festen Spalten.
- **Handy:** ruhigere Kontokacheln, grössere Beträge, Schalter in den Einstellungen nicht mehr abgeschnitten.
- **Uhrzeit bei Buchungen:** von Hand erfasste Buchungen bekommen die aktuelle Uhrzeit, du kannst sie ändern. Kommt später die Bankzeile dazu, bleibt die Uhrzeit. Liefert die Bank nur den Tag, bleibt sie leer und lässt sich ergänzen.
- **Kontostand und Uhrzeit:** Am Tag des eingetragenen Stands entscheidet die Uhrzeit, ob eine Buchung schon enthalten ist.
- **Fehler aus 2.13.1 behoben:** Wurden zuerst eine ältere und dann eine neuere Datei desselben Kontos hochgeladen, zog die App Buchungen doppelt ab. Eine Datei beweist jetzt nur etwas für den Zeitraum, den sie abdeckt.
- **Keine unnötige Rückfrage:** Wurde die Datei vor dem Eintragen des Stands heruntergeladen, sind ihre Buchungen sicher schon enthalten.
- Neue Testreihe `ansicht` (28 Prüfungen, erfundene Daten).

## 2.13.1

**Belastet heisst belastet: Der Kontostand bleibt nicht mehr stehen.**
- **Fehler behoben:** Hast du den Kontostand eingetragen und am selben Tag danach etwas bezahlt, hielt die App die neue Buchung für «schon enthalten». Sie stand in der Liste, aber der Kontostand blieb gleich.
- **Neu von selbst erkannt:** Fehlte eine Buchung in der letzten hochgeladenen Datei, ist sie sicher neu und wird abgezogen, auch wenn die Bank sie mit älterem Datum nachreicht.
- **Unklar? Eine Frage mit zwei Beträgen:** Die App zeigt beide möglichen Kontostände, du tippst auf den, den dein E-Banking zeigt. Bis dahin bleibt der Hinweis stehen, statt still falsch zu rechnen.
- **Kontostand mit Datum und Uhrzeit:** beim Anpassen eines Kontos, bei der Abfrage aller Kontostände und beim Neustart. Buchungen mit Uhrzeit (Revolut und von Hand erfasste) ordnet die App genau davor oder danach ein. Liefert die Bank nur den Tag (PostFinance, UBS, Kreditkarte), fragt sie bei Buchungen vom selben Tag nach.
- Neue Testreihe `belastet` (erfundene Daten).

## 2.13.0

**Datei wählen, fertig. Die App erkennt selbst, wohin sie gehört.**
- **Konto von selbst:** erkannt an der Konto- oder Kartennummer vom letzten Mal, an gleichen Buchungen, am Lohneingang und an deinen üblichen Geschäften. Bisher entschied oft der Kontoname, und der konnte falsch sein. Nur wenn es wirklich unklar ist, fragt die App einmal und merkt es sich.
- **Kein Zwischenfenster mehr:** «Bankdatei hochladen» öffnet direkt die Dateiauswahl. Mehrere Dateien auf einmal gehen auch. Am Schluss stehen Konto, Zeitraum, Nachprüfung und «Rückgängig».
- **Kategorien von selbst:** zuerst aus deinen eigenen Buchungen gelernt, dann aus der Kategorie der Bank. Unbekanntes bleibt offen. Frühere falsche Zuordnungen der App berichtigt sie beim nächsten Hochladen, deine eigene Wahl bleibt.
- **Lohn aus der PostFinance-Datei** zählt jetzt als Einkommen statt als «Sonstiges».
- **Dasselbe Konto zweimal:** Liegen Bankdatei und Wallet-Einträge in zwei Konten, bietet die App an, sie zusammenzulegen (mit «Rückgängig»).
- Neue Testreihe `auto` (27 Prüfungen, erfundene Daten).

## 2.12.1

**Buchungsliste verschweigt nichts mehr.**
- **Fehler behoben:** Der Kontofilter der Liste blieb dauerhaft gespeichert. Hochgeladene Buchungen eines anderen Kontos waren da, aber unsichtbar, ohne Hinweis.
- **Deutlicher Hinweis:** «Du siehst nur «Kreditkarte». 18 Buchungen auf anderen Konten sind ausgeblendet» mit dem Knopf «Alle zeigen». Der Filter gilt nur noch bis zum nächsten Öffnen.
- **Nach dem Hochladen** steht der Zeitraum der Datei, und «Buchungen ansehen» führt direkt zu den Buchungen.

## 2.12.0

**Hochgeladenes geht nicht mehr verloren, Verbindung nur noch über den Server.**
- **Schwerer Fehler behoben:** War Finanzen in zwei Registerkarten oder Fenstern offen, überschrieb das ältere beim Speichern den Stand des anderen. Gerade hochgeladene Bankdaten waren dann wieder weg. Jetzt arbeitet immer nur ein Fenster, das andere pausiert. Beim Wechsel geht es ohne Passwort mit dem aktuellen Stand weiter, solange die App-Sperre nicht abgelaufen ist.
- **Fehler behoben:** Sperrte sich die App unmittelbar nach dem Speichern, ging die letzte Änderung verloren.
- **Fehler behoben:** War bei einer Bankdatei kein Konto zugeordnet, wurde sie still übersprungen. Jetzt fragt die App nach.
- **Hochladen mit Nachprüfung:** Am Schluss liest die App den Speicher zurück und zeigt «Gespeichert und nachgeprüft», mit Server auch «Auf dem Server». Klappt es nicht, sagt sie es deutlich.
- **Schneller hochladen:** Kennt die App die Datei schon, geht es direkt zur Vorschau. Kontoauszüge lassen sich am PC auch auf die Seite ziehen.
- **Verbindung nur über den Server (NAS):** Neue Seite Einstellungen › Server. Übertragen per QR-Code oder Datei, «Mit Handy anmelden» bis Mitternacht und «Aufs Handy übertragen» sind weg. Der QR-Code dient nur noch dazu, ein neues Gerät einmalig beim Server anzumelden.
- **PC «nur für heute»:** Er löschte seine Daten um Mitternacht. Die App warnt jetzt und bietet ein eigenes Passwort an.
- Neue Testreihe `fenster` (31 Prüfungen, erfundene Daten).

## 2.11.1

**LifePilot auf dem eigenen NAS, Einkäufe aus MenuPilot.**
- **LifePilot-Adresse eingebaut:** Die App kennt jetzt die Adressen von LifePilot auf deinem NAS (nur im privaten Tailscale-Netz). Eingeschaltet wird es erst unter Einstellungen › LifePilot, nachdem das Gerät in der Verwaltungsseite eingetragen ist.
- **Einkäufe aus MenuPilot per Datei einlesen:** Unter Einstellungen › «Einkäufe aus MenuPilot» den Finanzexport von MenuPilot (JSON) wählen. Einkäufe werden nur vorgemerkt; hat die Bank sie schon gebucht, werden sie abgeglichen, eine Barzahlung buchst du selbst mit «Als Ausgabe buchen». Dieselbe Datei zweimal einlesen hat keine Wirkung.
- **LifePilot nicht erreichbar** (NAS aus, kein Internet): «Finanzen» läuft normal weiter, nur der Austausch mit MenuPilot pausiert. Gesperrt wird nur bei einer bestätigten Sicherheitssperre oder einem gesperrten Gerät, diese gilt dann auch offline.
- **Fehler behoben:** Beim Öffnen mit vorhandenen Daten konnte auf der Startseite «balNow is not a function» erscheinen.
- 7 neue Kern-Tests (Fall Q).

## 2.11.0

**Belege: am Handy fotografieren, am PC gross ansehen.**
- **Bild bleibt erhalten:** Eine fotografierte Quittung, Rechnung oder ein Vertrag wurde bisher nur gelesen und dann verworfen. Jetzt hängt das Bild an der Buchung, Rechnung oder Zahlung. Meldet die Bank eine vorgemerkte Zahlung, wandert es zur echten Buchung.
- **Neue Seite «Belege»** unter Buchungen: Vorschau nach Jahr, Suche nach Geschäft, Betrag und Kategorie, grosse Ansicht mit Vergrössern, mehrere Seiten, am PC auch speichern.
- **PDF** lassen sich ebenfalls anhängen (bis 9 MB).
- **Von selbst auf beiden Geräten** mit dem gemeinsamen Speicher (NAS). Ohne Verbindung wird nachgeholt. Dafür auf dem NAS `server.js` ersetzen.
- **Verschlüsselt:** Jeder Beleg hat einen eigenen Schlüssel. Auf dem NAS liegen nur unlesbare Blöcke, ein vorhandener wird nie überschrieben.
- **Wochensicherung am PC** enthält die Belege im Unterordner «Belege» und holt fehlende von dort zurück.
- Neue Testreihe `belege` (29 Prüfungen, zwei Geräte und echter NAS-Dienst, erfundene Daten).

## 2.10.0

**Der PC ist ein vollständiges Gerät, auch ohne Handy.**
- **«Am PC beginnen»** auf der ersten Seite: Passwort wählen, Wallet-Export hochladen, Kontostände eintragen. Danach öffnet Finanzen am PC jeden Tag nur mit dem Passwort.
- **Wochensicherung in einen Ordner deiner Wahl** (Edge oder Chrome), zum Beispiel auf dem NAS-Laufwerk: verschlüsselt, ein Jahr lang, danach ersetzt die neue die älteste. Vor einem Neustart kommt eine zusätzliche dazu. Jede Datei wird nach dem Schreiben zurückgelesen.
- **Schutz für das einzige Exemplar:** Liegen die Daten nur auf diesem PC, sagen «Abmelden» und «Alle Daten löschen» das deutlich und verlangen das Passwort.
- **NAS vom PC aus einrichten:** Der PC kann das erste Gerät sein. Das Handy kommt später mit einem Code dazu.
- **Neustart auf leerem PC:** keine Löschwarnung, wo nichts zu löschen ist. Das Konto mit dem Lohn wird zum Hauptkonto.
- **Fehler behoben:** Die App-Sperre entfernte am PC Buchstaben aus dem Passwort, ohne es zu sagen (Regel der Handy-PIN).
- **Fehler behoben:** «Diesen PC abmelden» behauptete immer, die Daten seien noch auf dem Handy.
- Neue Testreihe `pcallein` (31 Prüfungen, erfundene Daten).

## 2.9.0

**Neustart: alles löschen, Wallet-Export einlesen, Kontostände eintragen.**
- **Knopf «Neustart»** auf der Startseite und unter Einstellungen › Daten & Sicherheit. Er löscht alle Buchungen und Kontostände in Finanzen und übernimmt den Wallet-Export (CSV) vollständig, mit Kategorien, Notizen, Labels und Fremdwährungen. Fehlende Kategorien werden angelegt. Danach gilt der Kontostand, den du einträgst. Vorher entsteht am Handy eine Sicherung, Rückgängig ist möglich. In Wallet wird nichts verändert.
- **Vergleich mit Wallet:** Solange du beides führst, neuen Export wählen. Die App zeigt, was nur in Wallet oder nur in Finanzen steht und wo der Betrag anders ist. Sie ändert dabei nichts.
- **Bankdateien in zwei Schritten:** zuerst fehlende Buchungen, dann fehlende Angaben. Neu sind Adresse und Bemerkung (Mitteilung oder Zahlungsgrund, getrennt abwählbar). Eigenes wird nie überschrieben.
- **Lücke erkennen:** Beginnt eine Bankdatei deutlich nach der letzten Buchung, sagt es die Vorschau.
- **Grobe Änderungen bestätigen:** Neustart, Neuaufbau, Wiederherstellen und 100 oder mehr neue Buchungen gelten erst nach Fingerabdruck am Handy oder Passwort am PC. Eine Bestätigung genügt.
- **Sicherung einmal pro Woche, ein Jahr lang:** Danach ersetzt die neue die älteste. Vor jedem Hochladen, Neuaufbau und Neustart kommt eine zusätzliche dazu. Auf dem NAS gilt dasselbe (`nas/server.js` ersetzen).
- **Zwei Geräte:** Nach einem Neustart gilt der neue Stand überall als Ganzes. Alte Buchungen kommen vom anderen Gerät nicht zurück.
- **Fehler behoben:** Eine Buchung, die genau beim Speichern nach einem Abgleich erfasst wurde, erschien auf dem anderen Gerät erst mit der nächsten Änderung.
- **Fehler behoben:** Der Banktext aus Wallet («KAUF/DIENSTLEISTUNG …») galt als Empfänger und verhinderte den richtigen Namen aus der Bankdatei. Beim Auszug camt.053 konnte bei Gutschriften die eigene Kontonummer als Gegenkonto stehen.
- Neue Testreihe `neustart` (41 Prüfungen, erfundene Daten).

## 2.8.0

**PC einmal per QR-Code mit dem NAS verbinden, danach genügt das Passwort.**
- **Erste Einrichtung per QR-Code:** Der PC zeigt den Code, das Handy scannt ihn und bestätigt mit dem Fingerabdruck. Am PC wählst du ein Passwort ab 12 Zeichen. Adresse und Code musst du nicht mehr abtippen.
- **Danach ohne Handy:** Der PC öffnet nur mit deinem Passwort und holt die Daten selbst vom NAS. Passwort vergessen? QR-Code neu scannen und ein neues wählen.
- **Sicher:** Beim Scannen geht nur eine einmalige, verschlüsselte Einladung an den PC, keine Finanzdaten. Sie gilt 10 Minuten.
- **Fehler behoben:** Ein PC, der nur für heute verbunden war und dann auf das NAS wechselte, verlangte beim nächsten Öffnen ein Passwort, das niemand kannte.
- **Fehler behoben:** Mit dem NAS verbunden, meldete der PC weiter «Änderungen nur auf diesem PC».
- **Speicher auf dem NAS (`nas/server.js`):** Startet der Netz-Container allein neu, etwa nach einem Stromausfall, kommt der Speicher jetzt von selbst zurück. Dafür die Datei auf dem NAS ersetzen und das Projekt neu starten.
- Testreihe `nas` auf 64 Prüfungen erweitert.

## 2.7.0

**Gemeinsamer Speicher auf dem eigenen NAS: Handy und PC auf demselben Stand.**
- **Neu unter Einstellungen › Daten & Sicherheit:** «Gemeinsamer Speicher (NAS)». Beide Geräte greifen auf denselben Stand zu. Änderungen erscheinen nach wenigen Sekunden auf dem anderen Gerät.
- **Sicher:** Verschlüsselt wird auf dem Gerät, das NAS kann nichts lesen. Jedes Gerät hat einen eigenen Zugang und lässt sich einzeln sperren. Nur mit App-Sperre, am PC mit einem Passwort ab 12 Zeichen. Der Zugang geht nur über HTTPS im privaten Tailscale-Netz.
- **Gerät hinzufügen ohne Scannen:** einmaliger Code, 10 Minuten gültig.
- **Ohne Verbindung weiterarbeiten:** Beide Geräte behalten ihre Kopie und gleichen später ab. Gleichzeitige Änderungen gehen nicht verloren. Ist derselbe Betrag auf beiden Geräten verschieden geändert, fragt die App.
- **Kontostände beim Abgleich:** werden immer als Ganzes übernommen. Dieselbe Bankdatei auf beiden Geräten ergibt keine doppelten Buchungen.
- Dienst, Vorlage und Anleitung liegen im Ordner `nas`. Wer das NAS nicht einrichtet, merkt keinen Unterschied.
- Neue Testreihe `nas` (45 Prüfungen mit zwei Browsern und dem echten Dienst, erfundene Daten).

## 2.6.1

**Kreditkarten-Auszüge aus Excel, pro Karte eine Datei.**
- Der Neuaufbau und «Bankdatei hochladen» lesen Excel-Dateien (.xlsx) genau gleich wie CSV-Dateien. Mehrere Dateien zusammen sind möglich.
- **Zwei Kreditkarten:** Jede Datei wird an der Kartennummer im Kopf erkannt und kommt auf ihre eigene Karte, auch wenn beide zum gleichen Kartenkonto gehören. Fehlt die Nummer, werden Dateien nie still zusammengelegt.
- **Fehler behoben:** Beim normalen Hochladen ging die Kartennummer aus Excel-Dateien verloren. Die Buchungen landeten im gewählten Konto.
- Altes Excel-Format (.xls): Die App sagt, was zu tun ist.
- Neue Testreihe `excel` (22 Prüfungen, erfundene Daten).

## 2.6.0

**Absicherung: geprüfte Monate, tägliche Sicherung, Kontoauszug als XML oder ZIP.**
- **Geprüfte Monate:** Stimmt der Kontostand am Monatsende mit der Bank überein, gilt der Monat für dieses Konto als geprüft. Ändert danach etwas eine Buchung in diesem Monat, meldet es die App sofort mit Konto, Betrag und Tag. War es ein Versehen, macht ein Tipp die Änderung rückgängig.
- **Kreditkarten im Monatsabschluss:** Der Vergleich mit dem Bankauszug umfasst jetzt alle Konten und jede Kreditkarte. Liefert die Bankdatei den Saldo, ist er schon ausgefüllt.
- **Tägliche Sicherung:** Die verschlüsselte Sicherung im Handy läuft jeden Tag statt jede Woche, dazu vor jedem Hochladen und vor dem Neuaufbau. Einmal im Monat erinnert die App an eine Kopie ausserhalb des Handys.
- **Kontoauszug als XML (camt.053) oder ZIP:** Diese Dateien enthalten auch bei Banken ohne Saldo in der CSV-Datei den Kontostand. CSV und XML desselben Kontos dürfen sich überschneiden.
- **Kontoverlauf:** Vor den ersten Bankdateien ist die Linie gestrichelt und mit «geschätzt» angeschrieben.
- **Fehler behoben – aufgeteilte Bankbuchungen:** Die Hauptkategorie zählte weiter den ganzen Betrag, die Teile kamen dazu. Aufteilen konnte ausserdem den Kontostand verschieben, und ein erneutes Hochladen kannte die Teile nicht. Bestehende Aufteilungen werden beim Start berichtigt.
- Neue Testreihe `absicherung` (44 Prüfungen, erfundene Daten).

## 2.5.0

**Sauber neu aufbauen: Alle Konten und beide Kreditkarten genau wie bei der Bank.**
- **Neu aufbauen (Startseite und Daten):** Alle Bankdateien auf einmal wählen, pro Datei das Konto bestätigen, heutigen Stand eintragen. Danach gilt im Zeitraum der Dateien genau die Bank: jede Zeile einmal, sonst nichts. Kategorien, Notizen und Belege bleiben. Doppeltes und Falsches kommt ins Archiv, ein Tippen macht alles rückgängig.
- **Einträge aus Wallet mitnehmen:** Den Wallet-Export (CSV) einfach mitwählen. Ältere Einträge kommen vollständig herein, mit Kategorie, Notiz, Empfänger und Labels. Im Zeitraum der Bankdateien ergänzt Wallet nur diese Angaben, damit nichts doppelt wird. Der Export lässt sich auch später allein nachladen; die Kontostände ändern sich dadurch nicht.
- **Prüfung am Schluss:** pro Konto «82 von 82 Bankzeilen», der heutige Stand und der Stand am letzten Monatsende zum Vergleichen mit dem E-Banking.
- **Zwei Kreditkarten:** Jede Karte hat ihr eigenes Konto. Zwei Karten im gleichen Konto lässt die App nicht mehr zu.
- **Fehler behoben – Ladung auf der falschen Karte:** Alle Kartenladungen tragen bei PostFinance dieselbe Zielnummer. Die App erkennt die Karte jetzt nur noch aus der Kartendatei und fragt sonst nach, statt zu raten.
- **Fehler behoben – zwei Dateien desselben Kontos gleichzeitig** mit gemeinsamem Zeitraum ergaben doppelte Buchungen.
- **Kontostand pro Buchung** wird nach dem Neuaufbau nur dort gezeigt, wo er durch Bankdateien belegt ist.
- Neue Testreihe `neuaufbau` (22 Prüfungen, erfundene Daten).

## 2.4.0

**Kontostand einmal eintragen, danach nie mehr. Bestehende Buchungen lassen sich richtig bearbeiten.**
- **Einmal fragen:** Beim Öffnen fragt die App nach den Kontoständen aller Konten auf einer Seite. Danach rechnet sie mit jeder Buchung selbst weiter und fragt nicht mehr, auch nicht beim Hochladen.
- **Fehler behoben – Kontostand nach dem Hochladen falsch:** Seit 2.1.3 wurden Buchungen von vor dem Eintrag nochmals abgezogen, obwohl der eingetragene Stand sie schon enthielt. Jetzt gilt: Der eingetragene Stand enthält alles bis zu diesem Zeitpunkt, jede spätere Buchung zählt. Bei der Kreditkarte zählt der Buchungstag.
- **Fehler behoben – Buchung antippen zeigte leere Felder:** Antippen öffnet jetzt immer die Buchung mit Art, Betrag, Konto, Kategorie, Datum und Text. Vorher landete man bei Buchungen ohne Kategorie auf einer anderen Seite, und Überträge aus der Bankdatei zeigten 0.00.
- **Anpassen wirkt überall:** Betrag, Konto, Datum, Kategorie und Art (Ausgabe, Einnahme, Übertrag) von Bankbuchungen lassen sich ändern. Die Datei nochmals hochladen ändert deine Anpassung nicht und erzeugt nichts Doppeltes.
- Neue Testreihe `einmal` (26 Prüfungen, erfundene Daten).

## 2.3.0

**Eingetragener Kontostand bleibt. Kontoüberträge: immer auf beiden Konten.**
- **Fehler behoben – Kontostand wurde überschrieben:** Der Abgleich mit Wallet lief alle 30 Sekunden und ersetzte jeden eingetragenen Kontostand durch den Stand aus Wallet. Jetzt gilt: Ein von dir eingetragener oder aus der Bankdatei übernommener Stand wird von Wallet nie mehr überschrieben. Zurück zu Wallet geht es nur bewusst im Kontostand-Dialog.
- **Verbindung zu Wallet trennen:** Die App bietet es beim Start einmal an (auch unter Daten). Ein Tipp löscht den Zugang; alle Buchungen, Konten und Kategorien aus Wallet bleiben, die Kontostände bleiben wie sie sind.
- **Wiederherstellen:** Hat Wallet einen deiner Stände in den letzten 30 Tagen ersetzt, meldet es die Startseite. Mit einem Tippen gilt wieder dein Stand.
- **Fehler behoben – Kreditkartenladung:** Stand eine Ladung nur in der Datei des Kontos, wurde das Konto belastet, die Karte aber nicht gutgeschrieben. Jetzt bucht die App jeden Übertrag sofort auch auf dem anderen Konto. Das gilt auch für andere eigene Konten, wenn deren IBAN im Text steht.
- **Rückwirkend:** Beim ersten Öffnen ergänzt die App fehlende Gegenbuchungen der letzten 60 Tage.
- **Nichts doppelt:** Kommt später die Datei des anderen Kontos, erkennt die App die Buchung wieder. Wird der Übertrag geändert oder gelöscht, geht die Gegenbuchung mit.
- **Unklares Konto:** Die App rät nicht. Sie fragt einmal «Welches Konto?» und merkt es sich.
- **Eingetragener Kontostand neuer als der Übertrag:** Die App ändert ihn nicht still, sondern bietet «dazurechnen» an.
- **Fehler behoben – falsche Überträge:** Ein Kauf auf der Karte und eine zufällig gleich hohe Gutschrift auf einem anderen Konto galten als Übertrag und fehlten in der Statistik.
- Neue Testreihe `standschutz` (21 Prüfungen).
- Neue Testreihe `uebertrag`: Konto und Karte über zufällige Monate, Dateien in beliebiger Reihenfolge (erfundene Daten).

## 2.2.2

**Der Kontostand steht jetzt bei jedem Eintrag.**
- Auch auf der Startseite, im Kontoverlauf, in der Suche und in der geöffneten Buchung. Bisher fehlte er dort.
- Klar beschriftet: «Kontostand 1'234.50» statt «Stand».
- Reserve-Konten: in allen Listen sichtbar, nur vorne auf der Startseite verdeckt. Säule 3a und Anlagen weiterhin nur nach Fingerabdruck.
- Buchungen mit Datum in der Zukunft zeigen den voraussichtlichen Kontostand («Kontostand dann»).

## 2.2.1

**Hinter jeder Buchung steht der Kontostand danach. Dazu ein Härtetest, der drei Fehler gefunden hat – alle behoben.**
- **Kontostand pro Buchung:** Unter jedem Betrag steht «Stand …», der Kontostand nach dieser Buchung. Jede Buchung zählt dazu oder ab, die oberste zeigt den heutigen Kontostand. Ein ✓ heisst: genau gleich wie der Saldo in der Bankdatei. Reserve und Säule 3a bleiben verdeckt.
- **Fehler behoben – gleicher Betrag an nahen Tagen:** Zweimal derselbe Betrag innerhalb von drei Tagen (z. B. Kaffee am Montag und Dienstag) wurde beim nächsten Hochladen als «schon da» weggelassen, und der Kontostand war falsch. Jede Bankzeile hat jetzt einen festen Ausweis aus Datum, Betrag und Text und zählt genau einmal.
- **Fehler behoben – Reihenfolge am selben Tag:** Buchungen desselben Tages stehen jetzt in der Reihenfolge der Bank.
- **Fehler behoben – unmögliche Daten:** Zeilen mit einem Datum wie 99.99.9999 wurden übernommen. Jetzt werden sie abgewiesen und gemeldet.
- Neue Testreihe `haerte`: zufällige Monate mit überlappenden, wiederholten und kaputten Dateien, Barbezügen, Löschen und Ändern, nach jedem Schritt auf den Rappen geprüft (erfundene Daten).

## 2.2.0

**Alles in dieser App: Kontostand auch rückwirkend richtig.**
- **Kontostand prüfen (einmalig pro Konto):** Bis 2.1.2 veränderten hochgeladene Buchungen vor dem eingetragenen Stand den Kontostand nicht. Die Startseite weist jetzt auf solche Konten hin. Unter «Prüfen» siehst du pro Konto beide Ergebnisse: «Mit den letzten Buchungen» und «Wie bisher». Du tippst an, was dein E-Banking zeigt, oder trägst den Stand selbst ein. Ohne deine Wahl ändert sich nichts.
- **Buchungen von Hand** mit einem Datum vor dem eingetragenen Stand verändern den Kontostand jetzt auch, ebenso Überträge auf beiden Konten. Ausnahme: Kommt der Stand aus der Bankdatei, enthält er sie schon.
- **Ändern und Löschen:** Wird eine so eingerechnete Buchung geändert, gelöscht oder durch die Bankbuchung ersetzt, geht der Kontostand mit.
- **Nicht doppelt von Hand:** Steht eine von Hand erfasste Zahlung schon in der Bankdatei (z. B. Bargeldbezug), fragt die App «Ist das dieselbe Zahlung?» und zählt sie auf Wunsch nur einmal.
- **Ohne Wallet arbeiten (Daten):** Zeigt, wie viele Konten bereit sind, und pro Konto den nächsten Schritt. Bargeld und Säule 3a brauchen keinen Kontoauszug mehr, um bereit zu sein.
- **Startseite:** Knöpfe «Bankdatei hochladen» und «Buchung erfassen».
- **Fremdwährung:** Früher datierte Buchungen werden in der Währung des Kontos dazugerechnet, nicht in Franken.
- Neue Testreihen `nachfuehren` und `umstieg`: Ein ganzer Monat ohne Wallet wird durchgespielt und jedes Konto nach jedem Schritt auf den Rappen geprüft (erfundene Daten).

## 2.1.3

**Nach dem Hochladen stimmt der Kontostand: jede neue Buchung zählt.**
- **Fehler behoben:** Ein eingetragener Kontostand (von Hand, aus Wallet, «Kontostand anpassen») galt bisher als «enthält alle Buchungen bis zu seinem Datum». Neu hochgeladene Buchungen bis zu diesem Tag veränderten den Kontostand darum nicht. Beispiel: Stand am 21.12. eingetragen, danach die Datei vom 6.–21.12. hochgeladen → Buchungen da, Kontostand gleich.
- **Jetzt:** Jede neu hochgeladene Buchung verändert den Kontostand um ihr Plus oder Minus. Ausnahme: Enthält die Datei den Kontostand (UBS, Revolut) oder trägst du beim Hochladen «Kontostand heute» ein, gilt dieser, denn das ist der Stand der Bank.
- **Abschluss des Imports:** Er zeigt pro Konto «vorher → nachher» und die Veränderung. Vorher stand dort der eingetragene statt der aktuelle Stand. Hat die App Buchungen vor dem eingetragenen Stand dazugerechnet, sagt sie das. Enthielt der Stand sie doch schon, macht «zurücknehmen» genau diese Anpassung rückgängig.
- Neue Testreihe `importsaldo` (9 Prüfungen, erfundene Daten).

**Bankdateien hochladen: robuster bei leeren Zeilen.**
- Leere Zeilen werden überall übersprungen: vor dem Kopf, zwischen den Buchungen, am Ende, auch Zeilen nur mit Trennzeichen oder Leerzeichen. Vorher brach das Einlesen ab, wenn eine Datei mit Komma als Trenner (z. B. Revolut) mit einer leeren Zeile begann, weil der Trenner nur an der ersten Zeile erkannt wurde.
- Den Trenner (Semikolon, Komma, Tabulator) erkennt die App jetzt aus den ersten 40 nicht leeren Zeilen. Eine Zeile «sep=;» am Anfang wird beachtet.
- Excel «Unicode-Text» (UTF-16) wird gelesen.
- Klare Meldung direkt nach der Dateiauswahl: wenn keine Datei angekommen ist, die Datei leer ist (z. B. noch in der Cloud) oder sich nicht lesen lässt. Vorher blieb es auf dem Handy still.
- Testreihe `importstand` auf 17 Prüfungen erweitert.

## 2.1.2

**Reserve vorne verdeckt – gegen spontane Käufe.**
- Startseite: In der ersten Zeile stehen «Verfügbar» und «Reserve», darunter die Konten.
- Die **Reserve ist vorne verdeckt** (•••••). Erst ein Tippen auf die Kachel und dein Fingerabdruck zeigen den Betrag (am PC Windows Hello, ohne Fingerabdruck auf dem Gerät die PIN der App-Sperre). Sichtbar bleibt sie, bis du das Handy sperrst.
- Damit die Reserve nicht über einzelne Konten durchscheint, sind auch Konten verdeckt, die nur zur Reserve gehören (z. B. Sparkonto), ebenso der Tachometer «Reserve». Am PC gilt das auch für die Kontenliste.
- Bewusst geöffnete Seiten (Statistik, Kontoverlauf, Stabilität) zeigen die Reserve weiterhin.
- Testreihe `summen` auf 27 Prüfungen erweitert.

## 2.1.1
- **Sicherheits- und Wartungsupdate (automatisch):** Bausteine der App auf den neusten Stand gebracht. Vor der Veröffentlichung geprüft: bekannte Sicherheitslücken, Verschlüsselung, alle Seiten und Knöpfe.
  - Gruppe capacitor (4 Bausteine)

## 2.1.0

**Stabilität: Finanzen Schritt für Schritt sicherer machen.**
- **Neue Seite Planen › Stabilität** mit fünf Prüfpunkten: Reserve für Notfälle, Rückstellungen für Jahreskosten, Lohn verteilt, Monatsabschluss, kein Konto im Minus. Zu jedem offenen Punkt stehen der nächste Schritt und ein Knopf dazu. Auf der Startseite zeigt eine kurze Karte den Stand (z. B. 3/5) und den nächsten Schritt.
- **Notgroschen-Ziel aus deinen echten Ausgaben:** Monate (Regeln, Standard 3) × Ø Ausgaben der letzten 6 Monate. Gilt jetzt überall gleich. Vorher rechnete «Ziele & Reserve» mit dem geplanten Bedarf und der Lohntag-Plan mit den echten Ausgaben.
- **Rückstellungen:** In deinen Buchungen erkannte Jahreskosten (Steuern, Versicherungen, Serafe usw.) werden zum Übernehmen vorgeschlagen. Die App prüft, ob das Rückstellungskonto die nächsten 12 Monate reicht.
- **Lohn-Aufteilung:** Der Lohntag-Plan enthält jetzt auch den Monatsbetrag für die Rückstellung Jahreskosten. Stehen die Steuern schon in den Jahreskosten, kommen sie nicht doppelt vor.
- **Monatsabschluss** mit zwei weiteren Schritten: doppelte Buchungen und gedeckte Rückstellungen.
- **Prognose:** zeigt «Reserve (Stufe 2) Ende». Nettovermögen und Langfrist-Prognose enthalten Säule 3a und Invest und erscheinen darum erst nach dem Fingerabdruck. Das gilt auch für den Nettovermögen-Verlauf.
- Neue Testreihe `stabil` (12 Prüfungen, nur erfundene Daten).

## 2.0.3

**Gesamtvermögen bleibt offen, bis du das Handy sperrst.**
- Säule 3a und Invest (Stufe 3) siehst du weiterhin nur nach dem Fingerabdruck unter Analyse › Gesamtvermögen. Einmal geöffnet, bleiben sie sichtbar, auch auf den übrigen Seiten (Kacheln, Vermögenskarte, Konten, Kontoverlauf), **bis du das Handy sperrst**. Keine 5-Minuten-Grenze mehr, und die Seite schliesst sich nicht mehr, wenn du sie verlässt.
- Das Handy meldet der App jetzt «Bildschirm aus». Nur der Zeitpunkt wird gemerkt, nichts gespeichert oder gesendet.
- Am PC bleibt es offen, bis du das Fenster schliesst oder es länger als 2 Minuten im Hintergrund ist (z. B. PC gesperrt).
- Knopf «Jetzt verdecken» auf der Seite Gesamtvermögen.
- Testreihe `summen` auf 24 Prüfungen erweitert.

## 2.0.2

**Drei Stufen für dein Geld.** Welche Konten zu welcher Stufe gehören, richtet sich nach dem Schalter und der Art des Kontos (Einstellungen › Konten).
- **Stufe 1 «Verfügbar»:** die Konten mit eingeschaltetem Schalter, z. B. normales Konto, Kreditkarte, Bargeld, also das Geld für normale Ausgaben. Steht immer sichtbar oben im Menü, auf der ersten Kachel und im Kontostandtrend.
- **Stufe 2 «Reserve»:** alle Konten ausser Säule 3a, Freizügigkeit, Pensionskasse und Invest. Gilt für langfristige Statistik und wichtige Zahlen: zweite Kachel, Tachometer «Reserve» (so viele Monate reicht das Geld), Statistik › Vermögen mit Tagesverlauf über 12 Monate, Kontoverlauf «Reserve».
- **Stufe 3 «Gesamtvermögen»:** alles. Erscheint nur im eigenen Menü **Analyse › Gesamtvermögen** und erst nach dem **Fingerabdruck**: auf dem Handy der Fingerabdruck der App-Sperre, am PC Windows Hello. Ohne Fingerabdruck auf dem Gerät gilt die PIN der App-Sperre. Säule 3a und Invest zeigen sonst nirgends einen Betrag: keine Kachel, keine Zeile in der Vermögenskarte, «Betrag nur unter Analyse › Gesamtvermögen» in den Einstellungen. Die Seite verdeckt sich wieder, sobald du sie oder die App verlässt, spätestens nach 5 Minuten. Dort trägst du auch den Stand der gebundenen Konten ein.
- **Fehler behoben:** Ein Konto, das nicht in der Statistik zählt, stand im Kontoverlauf immer auf 0. Jetzt zeigt der Verlauf seinen echten Stand.
- **Kontostandtrend** in Analyse › Rückblick ist ohne eingetragenen Kontostand nicht mehr leer, sondern zeigt den Tagesverlauf aus den Buchungen.
- Neue Testreihe `summen` (20 Prüfungen, nur erfundene Daten, Windows Hello mit einem virtuellen Gerät geprüft).

## 2.0.1

**Kontostand nach dem Import = Bank, und flüssig.** Geprüft mit echten Kontoauszügen (nur lokal, nichts davon im Repository).
- **Fehler behoben – falscher Schlussstand:** Stehen am letzten Tag einer Datei mehrere Buchungen (z. B. drei am 30.11.), nahm die App den Saldo der *ältesten* statt der neuesten Buchung des Tages – bei Dateien mit der neuesten Buchung zuoberst (UBS, PostFinance). Beispiel: 895.30 statt 245.30. Jetzt zählt der «Schlusssaldo» im Dateikopf, sonst die zeitlich letzte Buchung des Tages (aus der Saldo-Kette ermittelt). Behoben an allen drei Stellen (Import, ältere Importstrecke, Kontrolle in der Vorschau).
- **Kontostand beim Hochladen:** Dateien ohne Kontostand (PostFinance Konto und Kreditkarte) – die Vorschau fragt jetzt «Kontostand heute» (freiwillig). Eingetragen, stimmt das Konto sofort genau und bleibt bei jedem weiteren Import richtig.
- **Wallet-Konten:** Beim ersten Import werden Wallet-Konten dem Konto mit gleichem Namen zugeordnet; gibt es keins, ist «＋ Neues Konto» vorgewählt. Bisher landeten alle unbekannten Wallet-Konten im Hauptkonto, wenn man einfach bestätigte.
- **Kacheln vorne genau:** Beträge mit Rappen und in der Währung des Kontos (z. B. 245.30, EUR 12.40) statt auf Franken gerundet und umgerechnet.
- **Flüssiger:** Startseite mit mehreren tausend Buchungen von 0.84 s auf rund 0.1 s pro Aufbau. Datumsrechnung mit Zwischenspeicher; Vorausschau, kommende Zahlungen, Lohn-Rechnung, «Im Griff» und Kontostände werden nur neu gerechnet, wenn sich Daten wirklich ändern (Fingerabdruck über Buchungen, Konten, Stände, Pläne, Rechnungen, Einstellungen und Datum).
- Neue Testreihe `importstand` (14 Prüfungen, nur erfundene Daten): Schlussstand bei mehreren Buchungen am selben Tag, UBS-Datei zweimal hochladen, Standabfrage, Folgedatei mit Buchungen vom gleichen Tag, Wallet-Zuordnung, Kacheln, sofortige Aktualisierung, Geschwindigkeit.

## 2.0.0

**Neue, aufgeräumte Oberfläche.** Keine Funktion fällt weg, deine Daten und Einstellungen bleiben unverändert.
- **Menü mit 9 statt 18 Einträgen.** Bereiche mit Reitern: Buchungen (Liste, Kalender, Rechnungen, Bankdateien), Budget (Übersicht, Im Griff, Planen, Einkommen, Geldfluss, Ampel), Kommende Zahlungen (Alle, Geplant & Lohn, Abos, Jahreskosten, Vorausschau), Planen (Übersicht, Ziele & Reserve, Steuern, Tipps, Empfehlungen, Frag die App), Gönnen, Analyse, Kategorien & Regeln (inkl. Etiketten), Einstellungen (Konten, Daten & Sicherheit, Wallet).
- **Handy-Unterleiste:** Start, Buchungen, Budget, Planen, Analyse.
- **Startseite auf dem Handy rund 60 % kürzer:** Kacheln, «Im Griff», Schnellknöpfe und Überblick; alles Weitere unter «Mehr Übersicht».
- **Keine doppelten Karten mehr:** «Lohn ist da» nur noch im Budget und auf der Startseite; der Hinweis «Konten ohne Kontostand» nur noch auf der Startseite und kurz.
- **Ruhigere Seiten:** Überschriften, die den Titel der Kopfzeile wiederholen, sind weg; einleitende Erklärtexte sind auf eine Zeile gekürzt («Mehr erfahren» klappt sie auf); Titel immer gleich gross; Reiter in einer wischbaren Reihe ohne Abschneiden; Platz für den Plus-Knopf; grössere Tippflächen und keine Mini-Schrift auf dem Handy; leere Seiten zeigen die nächste Aktion.
- **Feinschliff Optik:** Kennzahlen mit drei Feldern stehen in drei gleichen Spalten, Karten in einer Reihe sind gleich hoch und bündig, eine einzelne letzte Karte nimmt die ganze Breite statt allein links zu stehen. Knöpfe in Hinweisen sind gleich breit, Monat und Zeitraumwahl stehen mittig. Grautext ist dunkler (mindestens 4.5:1 Kontrast), Warnungen haben dunklen Text auf getönter Fläche, Zahlen stehen in gleich breiten Ziffern untereinander. Die Liste «Das kommt in den nächsten 30 Tagen» ist sauber ausgerichtet und schneidet auf dem Handy keine Beträge mehr ab; sie steht im Budget unter den Reitern und auf der Startseite unten.
- **Kontostand anpassen:** Der Dialog zeigt, was die App heute rechnet, und die Differenz zum eingegebenen Stand. Beim Speichern wird der **Anfangsstand des Kontos um die Differenz angepasst**, damit Verlauf und Monatsrechnung ebenfalls stimmen. Jede Anpassung wird mit altem und neuem Wert gespeichert.
- **Fehler behoben:** Ein eingetragener Kontostand galt für den ganzen Tag. Buchungen, die du am selben Tag *nach* dem Eintragen erfasst oder importiert hast, wurden darum nicht abgezogen. Jetzt merkt sich der Stand, welche Buchungen schon enthalten sind; spätere Buchungen desselben Tages zählen dazu. Gilt auch für «Kontostände abgleichen».
- Neue Testreihen `ui2` (14 Prüfungen: Menü, jede Seite erreichbar, keine doppelten Karten/Titel) und `kontostand` (11 Prüfungen). Bestehende Tests an die neue Struktur angepasst.

## 1.99.16

- **Kontoverlauf.** Auf dem Handy sind die Kontokacheln kleiner (4 pro Reihe), vorne steht «Alle Konten». Eine Kachel antippen öffnet den Verlauf des Kontos (Kontostand ändern geht dort mit «Stand eintragen»).
  - **Standard ein Monat, Tag für Tag**, mit dem **Vormonat** (gestrichelt) und **demselben Monat im Vorjahr** (gepunktet) als Vergleich. Monate mit ‹ › blättern; weitere Zeiträume 3 Monate, 6 Monate, 1 Jahr, alles.
  - **Tag antippen → Verlauf nach Stunden** mit allen Buchungen und Uhrzeit (aus Bankdateien mit Zeit; ohne Zeit ab 0 Uhr).
  - **Ausgaben im Griff:** bis heute gegenüber dem gleichen Tag im Vormonat und Vorjahr, Ø pro Tag, erwartet bis Monatsende, Kategorien mit der grössten Veränderung, grösste Ausgaben.
  - **Monatsverlauf** über 12 Monate (Zu-/Abflüsse, Stand Monatsende) und letzte Buchungen. Bei «Alle Konten» zählen Umbuchungen zwischen eigenen Konten nicht.
- **Neu: «Im Griff».** Kurzkarte oben auf der Startseite, ganze Seite über «Alles ansehen»:
  - **Tagesbudget** bis zum Lohn (heute noch frei; fehlt Geld, wird der Fehlbetrag gezeigt).
  - **Tempo-Warnung** ab 15 % und CHF 50 mehr als im Vormonat am gleichen Tag, mit der Kategorie, die am meisten zulegt.
  - **Konto im Minus:** Zahlungskonten 35 Tage vorwärts mit Rechnungen, Daueraufträgen und erkannten Zahlungen (Lohn bewusst nicht eingerechnet).
  - **Fix oder beeinflussbar** (Ø 3 Monate) mit den grössten beeinflussbaren Posten.
  - **Abos und feste Zahlungen** mit Jahreskosten und **Preiserhöhungen**.
  - **Monatlich oder jährlich:** Jahrespreis eintragen (z. B. Streckenabo), die App zeigt die Ersparnis.
  - **Gespart** (Spar- und Vorsorgekonten) und **Sparziel pro Monat** mit Fortschritt.
- Neue Testreihe `griff` (24 Prüfungen, nur erfundene Daten): u. a. Tagesstände für jeden Tag gleich wie die Kontostandrechnung der App. Handy-Test an die neue Kachel-Funktion angepasst.

## 1.99.15

- **Kontostand Tag für Tag.** Der Kontostandtrend zeigt jetzt für jeden Tag den echten Stand (bis rund 3 Jahre), nicht mehr Wochen- oder Monatswerte. Der Stand ändert sich genau am Tag der Buchung.
- **Alle Konten zählen.** Konten, die Wallet als «nicht in Statistik» markiert hatte, wurden bisher still weggelassen (dann zählten z. B. nur Bargeld und Kreditkarte, und die Linie war flach). Jetzt zählen alle Konten mit, ausser du schliesst eines selbst aus (Konten → «Welche Konten zählen im Saldo?»). Deine bisherige Wahl bleibt.
- **Zeitraum frei wählen.** Im Zeitraum-Blatt der Analyse neu: **bestimmter Monat** und **bestimmtes Jahr**, zusätzlich zu Woche/Monat/Jahr, 7T–1J und «Von … bis …».
- Schneller: Tagesstände werden beim Zeichnen aus einer Tagesliste gerechnet (1 Jahr mit 9000 Buchungen deutlich unter 2 Sekunden), mit genau denselben Ergebnissen.
- Neue Testreihe `zeitraum` (14 Prüfungen, nur erfundene Daten).

## 1.99.14

- **Neu: KI-Schnittstelle, nur lesen.** Unter «Daten» speicherst du einen **verschlüsselten Auszug** (Passwort mind. 8 Zeichen). Ein kleiner **lokaler Dienst auf deinem PC** (`tools/mcp/finanzen-mcp.js`, Anleitung `tools/mcp/README.md`) liest ihn und beantwortet Fragen von Claude oder einer anderen KI: Übersicht, Konten, Buchungen suchen, Summen nach Kategorie, Monatsverlauf, Budget gegen Ausgaben, Top-Empfänger, offene Buchungen, Abos und Ziele. Der Dienst **kann nichts ändern**, hat kein Netzwerk, ist von aussen nicht erreichbar und schreibt keine Dateien. Das Passwort bleibt nur in der Umgebung des Dienstes.
- **Kontonummern geschützt.** IBAN, Kontonummern, Kartennummern und lange Referenzen zeigen nur die **letzten 8 Zeichen**, alles davor ist X. Das gilt in der App beim Export und noch einmal im Dienst. Token, Schlüssel und Geräte-Geheimnisse sind nie im Auszug.
- **Gleiche Zahlen wie die App.** Die Kontostände im Auszug kommen aus der App selbst, nicht aus einer zweiten Rechnung.
- Neue Testreihe `ki` (30 Prüfungen, nur erfundene Daten): Maskierung, Verschlüsselung, falsches/fehlendes Passwort, Beträge, Schreibschutz (auch am Quelltext).

## 1.99.13

- **Maximale Information pro Buchung.** Jede Buchung kennt jetzt **Empfänger/Zahler**, **Konto**, **Kategorie** und eine eigene **Bemerkung** («was wurde bezahlt»). Der Empfänger wird beim Import aus dem Buchungstext abgeleitet (ohne Datum und Bank-Zusätze wie «Kauf/Dienstleistung» oder «Twint»); im Buchungsdialog kannst du ihn und die Bemerkung jederzeit ändern. Allgemeine Texte wie «Lastschrift» ergeben bewusst keinen erfundenen Empfänger.
- **Neu: Kategorien & Regeln › Angaben ergänzen.** Zeigt, wie viele Buchungen vollständig sind und was bei den anderen fehlt (Empfänger/Zahler, Kategorie, Konto), mit einem Tipp zum Übernehmen. Vorschläge stammen nur aus Kategorien, die du selbst bestätigt hast; «Alle übernehmen» setzt nur sichere Vorschläge (gleicher Händler, mindestens zweimal, mindestens 80 % dieselbe Kategorie). Alles bleibt auf dem Gerät, es gibt keine Online-Suche nach Händlern.
- **Kontostand immer aktuell.** Neue Buchung von Hand: Der Betrag wird sofort vom Konto abgezogen (bzw. gutgeschrieben) und die Meldung nennt den neuen Stand. Geprüft für Konten mit Bankstand und mit Wallet-Stand. Konten ohne Stand werden in «Angaben ergänzen» genannt.
- Neue Testreihe `buchungsdetails` (15 Prüfungen, nur erfundene Daten).
- **Handy-Startseite wie eine App.** Auf dem Handy stehen oben jetzt die **Kontokacheln** (farbig, ein Tipp ändert den Stand; «Stand fehlt» ist markiert), darunter die Schnellknöpfe und «Mein Überblick» mit **Tachometern**: Reserve in Monaten, Cashflow, Ausgaben (mit Vergleich zum Vormonat), Sparquote, Ausblick nach geplanten Zahlungen und Schulden. Die langen Erklär-Karten («Heute», «Alltagsbudget», «Lohn ist da», Prognose) sind unten in «Mehr Übersicht» zusammengeklappt. Am PC bleibt die Startseite wie bisher. Eigenes Design, nur die Anordnung folgt dem Prinzip gängiger Finanz-Apps.
- **Budgets & Ziele auf dem Handy:** Neue Karte «Meine Budgets» mit Wechsel **Monatlich / Jährlich**, Monats-Pfeilen und Umschalter **Ausgegeben (%) / Verbleibend (CHF)**. Wöchentliche und einmalige Budgets gibt es im Modell nicht; der Plan bleibt monatlich. Lange Karten über den Reitern sind auch hier unter «Mehr Übersicht».
- **Statistik:** neue Reiter **Vermögen** (Konten, Schulden, Währungen) und **Berichte** (Vergleich, Tabellen).
- **Kontostände abgleichen (Ursache für «Beträge stimmen nicht»).** PostFinance-Dateien (Bewegungen und Kreditkarte) und der Wallet-Export enthalten **keinen Kontostand**, nur Buchungen; der Anfangsstand fehlt. Die App kann den Stand dort darum nicht kennen (die Summe der exportierten Buchungen weicht darum stark vom Stand in Wallet ab, weil der Anfangsstand nirgends exportiert wird). Neu: Solange bei einem Konto mit Buchungen der Stand fehlt, erscheint oben ein Hinweis mit **«Jetzt abgleichen»**. Ein Dialog nimmt die echten Stände **aller Konten auf einmal** (aus Bank-App oder Wallet); danach rechnet die App jede neue Buchung genau ein, auch bei erneutem Hochladen derselben Datei.
- **Beim Hochladen von Bankdaten auch Texte übernehmen.** Jede Buchung kann jetzt vier Texte tragen: **Empfänger/Zahler**, **Kontonummer** (IBAN oder Kontonummer der Gegenseite), **Buchungstext** und **weitere Information** (Mitteilungen, Zahlungsgrund, Referenz). Neue Buchungen speichern sie. Bei schon vorhandenen Buchungen (auch aus Wallet) werden sie **nur ergänzt, wenn sie fehlen**; von dir eingegebene Texte werden nie überschrieben, ein automatisch erkannter Empfänger darf durch einen genaueren aus der Datei ersetzt werden. Die Vorschau zeigt, bei wie vielen bestehenden Buchungen etwas fehlt, und lässt dich das mit einem Haken ausschalten. Im Buchungsdialog stehen die Angaben der Bank unter «Angaben der Bank» und sind änderbar. Beträge ändern sich dabei nie.
- Neue Testreihen `handy` (18 Prüfungen), `abgleich` (10) und `texte` (19).

## 1.99.12

- **Korrektur: Kontoauszüge werden wieder vollständig abgezogen.** Die Zeit-Regel aus 1.99.11 («gleicher Tag + Uhrzeit + Betrag = dieselbe Zahlung») hat gleiche Zeilen *innerhalb* eines Kontoauszugs zusammengelegt. Das war falsch: Ein Auszug nennt jede Zahlung so oft, wie sie stattgefunden hat (z. B. drei Kartenzahlungen zu CHF 1.64 in derselben Sekunde – der laufende Kontostand der Bank beweist es). Folge: Konto um CHF 3.28 zu hoch.
  - Jetzt gilt die Regel nur gegenüber **schon vorhandenen** Buchungen – jede vorhandene Buchung deckt genau *eine* Zeile der Datei ab – und innerhalb von Wallet-Dateien (die keinen laufenden Kontostand haben).
  - «Doppelte Buchungen prüfen» schlägt zwei Zeilen aus Bankauszügen nie als Doppelte vor.
  - Nachgeprüft mit den echten Dateien (lokal): wieder 7359 Buchungen wie ohne Regel, zweiter Upload 0 neue, Revolut CHF stimmt bis auf Wallet-eigene Korrekturbuchungen mit dem Auszug überein.
- Neue Tests Z6 (zwei gleiche Auszugszeilen bleiben beide) und Z11b (drei gleiche Zeilen, eine schon da: zwei neu, Summe wie die Bank).

## 1.99.11

- **Gleicher Tag + gleiche Uhrzeit + gleicher Betrag = dieselbe Zahlung – nie doppelt.** Die App liest jetzt die Uhrzeit aus den Dateien (Revolut, Wallet-Einträge mit echter Zeit) und übernimmt eine Zahlung im selben Konto mit gleichem Tag, gleicher Sekunde und gleichem Betrag nie ein zweites Mal – weder aus einer früheren Datei noch innerhalb derselben Datei, bei Wallet-Dateien, Kontoauszügen und der Sammeldatei.
  - Schon vorhandene Buchungen lernen beim nächsten Hochladen die Uhrzeit nach; unter Daten › «Doppelte Buchungen prüfen» werden Doppelte mit gleicher Zeit und gleichem Betrag auch bei verschiedenem Text gefunden.
  - Dateien ohne echte Uhrzeit (UBS, PostFinance, Wallet-Zeilen «01:00:00» = nur Datum) behalten die bisherigen Regeln: Zwei gleiche Beträge am selben Tag ohne Uhrzeit können zwei echte Zahlungen sein (zweimal derselbe Kaffee) und bleiben beide.
- **Alles ohne Internet:** QR-Code, PDF lesen und Texterkennung werden bei der Installation der PC-Version gleich mitgespeichert (vorher erst nach erstem Gebrauch). Neuer Test: Beim Arbeiten ohne Internet erscheint kein Fehlertext und es werden keine Daten verschickt. Die Übertragungsdatei PC ↔ Handy braucht kein Internet.
- Vorausschau zeigt dieselbe Zahlung (gleicher Tag und Betrag) nie doppelt.
- 15 neue Tests mit erfundenen Daten (`tests/zeit_test.py`).

## 1.99.10

- **Vorausschau – die App erkennt kommende Ausgaben, bevor du sie erfasst.** Sie sucht in deinen Buchungen nach Zahlungen mit Rhythmus (wöchentlich, alle 2 Wochen, monatlich, vierteljährlich, jährlich) und zeigt im Budget und auf der Startseite: «Das kommt in den nächsten 30 Tagen auf dich zu» mit Datum, Betrag («ca.», wenn der Betrag schwankt) und Sicherheit.
  - Bereits gebuchte Zahlungen und solche, die schon als Plan/Dauerauftrag hinterlegt sind, werden nicht doppelt gezählt; kleine Beträge unter CHF 5 und Einkäufe ohne Rhythmus werden ignoriert.
  - Es sind nur Schätzungen: Es wird nichts gebucht oder geplant. Alles rechnet auf dem Gerät, in Rappen.
  - 14 neue Tests mit erfundenen Daten (`tests/vorausschau_test.py`).
- **Verbindung PC ↔ Handy (Nachbesserung nach unabhängiger Prüfung):**
  - Der Rückweg per Datei funktionierte nur beim ersten Mal, wenn der PC der Neuere war – das Handy verlor dabei den Rückweg-Schlüssel. Behoben; neue Tests für zweite Datei und Wiederholung.
  - Die Rückweg-Schlüssel stehen nicht mehr in Sicherungen, Monatsarchiv, Zweit-Handy-Übertragung und QR-Übertragung.
  - Eine abgewiesene Datei beendet das Warten auf das Handy nicht mehr; dieselbe Datei kann nicht ein zweites Mal übernommen werden; beschädigte Daten ergeben eine verständliche Meldung.
- Kategorie-Lernen: Fehlzuordnungen aus Wörtern werden jetzt bei Korrekturen mitgezählt; Summe «ohne Kategorie» in Rappen gerechnet.

## 1.99.9

- **PC ↔ Handy verbinden funktioniert wieder.** Ursache gefunden: Der freie Übertragungsdienst (ntfy.sh) nimmt von deinem Netz aus keine Daten mehr an – Empfangen geht, Senden wird abgewiesen. Im Browser erschien nur «Failed to fetch».
  - Das Handy versucht es weiter zuerst über den Dienst. Klappt das nicht, erstellt es eine **Übertragungsdatei** (verschlüsselt nur für genau diesen PC) und öffnet «Teilen» – z. B. Quick Share, E-Mail an dich selbst oder Google Drive. Am PC im Fenster «Mit Handy anmelden»: **«Datei vom Handy öffnen»**.
  - Auch der Rückweg geht per Datei: am PC «Aufs Handy übertragen» › **«Als Datei ans Handy»**, am Handy unter «PC verbinden» › **«Datei vom PC öffnen»**. Änderungen auf dem Handy bleiben erhalten (Drei-Wege-Abgleich).
  - Kein neuer Dienst, keine Kosten, alles Ende-zu-Ende verschlüsselt.
  - Verständliche Meldungen statt «Failed to fetch» – überall in der App.
- **Darstellung:** Menü links ist wieder deckend weiss (im dunklen Modus dunkel) statt durchsichtig. Alle Texte in allen 29 Ansichten, im Menü und in Dialogen sind gut lesbar – hell und dunkel, PC und Handy (automatisch geprüft). Im dunklen Modus war weisse Schrift auf hellen Flächen teils unlesbar; farbige Marken (Muss/Brauch/Will, Mitteilungszahl) kräftiger; Hinweisleisten passen sich dem dunklen Modus an.
- **Handy:** grössere Tippflächen (Kästchen, kleine Knöpfe, Auswahlfelder); Bedienfelder für Bildschirmleser beschriftet.
- Keine unnötige Server-Abfrage mehr beim Start (Fehler 404).
- Neue Tests: Verbindung PC ↔ Handy (15, mit nachgebildetem Dienst – erreichbar und blockiert) und Sichtbarkeit (12). Alle bisherigen Tests bestanden; jede Schaltfläche in allen Ansichten (inkl. Dialoge) auf PC und Handy ohne Fehler angeklickt.

## 1.99.8

- **Kategorien lernen aus dem Buchungstext.** Die App lernt aus deinen bisherigen Zuordnungen, welche Wörter zu welcher Kategorie gehören (z. B. ein Händlername), und ordnet neue Buchungen danach zu:
  - Allerweltswörter wie «Karten Nr», «TWINT», «Lastschrift», «Zahlung» oder Nummern zählen nicht mehr – sie führten bisher dazu, dass fast nichts sicher erkannt wurde.
  - Ist die App sicher genug (≥ 75 %), wird automatisch zugeordnet – auch direkt beim Hochladen der Bankdateien. Sonst bleibt es ein Vorschlag in «Zuordnen».
  - Neuere Zuordnungen zählen mehr; Einnahmen und Ausgaben werden getrennt gelernt. Jede Korrektur von dir verbessert das Lernen.
  - Gelernt wird nur aus Kategorien, die du gesetzt oder bestätigt hast – nicht aus eigenen, unbestätigten Automatik-Zuordnungen. So kann sich ein Fehler nicht selbst verstärken.
  - Budget zeigt neu, wie viele Ausgaben im Monat noch ohne Kategorie sind, mit «Jetzt zuordnen».
  - Alles läuft nur auf dem Gerät, nichts wird an einen Dienst gesendet.
- 10 neue Kategorien-Tests; alle bisherigen Tests bestanden.

## 1.99.7

- **Kontostand: übernommene Buchungen werden jetzt eingerechnet.** Drei Fehler gefunden und behoben:
  - **Konto ohne bekannten Stand** (z. B. PostFinance – deren Dateien enthalten keinen Kontostand): Angezeigt wurde ein aus dem Budget-Plan hochgerechneter Wert; Buchungen veränderten ihn nicht. Jetzt: Startwert des Kontos + alle Buchungen. Solche Konten sind mit «⚠ Stand eintragen» markiert – einmal den Stand aus der Bank-App eintragen, dann stimmt er genau.
  - **Stand aus Wallet** (Wallet-Verbindung): Buchungen aus Bankdateien nach diesem Stand wurden übersprungen. Jetzt eingerechnet.
  - **Fremdwährungskonto** (z. B. Revolut EUR): Buchungen nach dem Stand wurden nie eingerechnet. Jetzt in EUR eingerechnet.
  - Zusätzlich zählen von Hand erfasste Buchungen nach dem Stichtag auch bei einem Stand aus der Bankdatei.
- 101 Kern-, 11 Budget-, 7 Einkommen-, 12 Geldfluss-, 21 Funktions-, 23 Bankabgleich-, 28 Doppelte-, 18 Rechen- und 21 Wallet-Tests, alle bestanden.

## 1.99.6

- **Doppelte aus allen Quellen erkennen.** Bisher wurden nur Paare «Bankdatei ↔ Wallet/von Hand» erkannt. Neu auch:
  - eine **bezahlte Rechnung, ein fotografierter Beleg oder ein von Hand erfasster Eintrag** und dieselbe Zahlung aus Wallet oder der Bankdatei – auch wenn sie mit der Kreditkarte bezahlt wurde (anderes Konto). Die Bank- bzw. Wallet-Buchung bleibt; Kategorie, Notiz, Labels, Beleg und Rechnungs-Verknüpfung gehen auf sie über.
  - dieselbe Bankzeile zweimal (früherer Import und Bankabgleich).
  - Zwei gleiche Zahlungen aus derselben Datei (z. B. zweimal derselbe Kaffee am selben Tag) bleiben – das sind echte Zahlungen. Bargeld-Einträge werden nie mit Kontozahlungen verwechselt.
- **Beim Hochladen ersetzt die Bankbuchung den eigenen Eintrag** (Rechnung bezahlt, Beleg, von Hand) statt ihn zu verdoppeln – in der Vorschau angezeigt, Rückgängig möglich.
- «Doppelte Buchungen prüfen»: Grund pro Paar sichtbar; Knopf **«Auch ältere als 2 Monate prüfen»**.
- Unter Daten zusätzlich: **Überträge ohne Gegenbuchung** und **Buchungen ohne Kategorie** der letzten 2 Monate.
- 101 Kern-, 11 Budget-, 7 Einkommen-, 12 Geldfluss-, 21 Funktions-, 23 Bankabgleich-, 28 Doppelte-, 13 Rechen- und 21 Wallet-Tests, alle bestanden.

## 1.99.5

- **Fremdwährungskonten richtig (z. B. Revolut EUR):** Beim Hochladen wurden EUR-Beträge bisher übernommen, als wären es CHF. Jetzt rechnet die App in CHF um – zum Kurs aus deinen eigenen, schon vorhandenen Buchungen (Wallet hat sie in CHF), sonst zum Tageskurs oder deinem eigenen Kurs. Der Originalbetrag bleibt sichtbar (z. B. «EUR 20.00»). Früher falsch übernommene EUR-Buchungen werden beim nächsten Hochladen umgerechnet (Teil von «alte Fehler beheben», Rückgängig möglich). Der Kontostand bleibt in EUR und wird für die Summen umgerechnet.
- **Abschied von Wallet:** Unter Daten › Ohne Wallet arbeiten «Wallet abschliessen» – danach fragt die App bei einem Wallet-Export nach (nur noch als Archiv). Deine Wallet-Buchungen bleiben unverändert.
- Statistiken wie in Wallet sind unter Analyse › Rückblick (Saldo, Ausblick, Cashflow, Ausgaben, Kredit) und Bericht vorhanden.
- 101 Kern-, 11 Budget-, 7 Einkommen-, 12 Geldfluss-, 21 Funktions-, 23 Bankabgleich-, 20 Doppelte-, 13 Rechen- und 21 Wallet-Tests, alle bestanden.

## 1.99.4

- **Wie Wallet – was bisher fehlte:**
  - **Rechner im Betragsfeld:** «12.50+8.20» oder «3*4.50» tippen – die App zeigt «= 20.70» und speichert das Ergebnis.
  - **Vorlagen:** Buchung öffnen → «Als Vorlage». Bei «Neue Buchung» stehen die Vorlagen oben – antippen, und Betrag, Kategorie, Konto, Notiz und Labels sind ausgefüllt. Verwalten (umbenennen, entfernen) unter «Vorlagen verwalten».
  - **Duplizieren:** eine Buchung als neue Buchung mit heutigem Datum übernehmen.
  - **Beleg an der Buchung:** Foto oder Bild anhängen (verkleinert, mit den Daten verschlüsselt auf dem Gerät); in der Liste mit 📎 markiert.
  - **Bestätigen:** Buchung als geprüft markieren (✓), z. B. nach dem Vergleich mit der Bank.
  - **Mehrere Buchungen auf einmal:** In Buchungen «Auswählen» → antippen → Kategorie, Konto oder Label für alle setzen, bestätigen oder ins Archiv legen (Rückgängig möglich).
  - **Garantien:** unter Kaufen erfassen (auch direkt aus der Kauf-Buchung), Erinnerung 30 Tage vor Ablauf und am Ablauftag.
- **Ohne Wallet arbeiten:** Unter Daten zeigt «Ohne Wallet arbeiten» pro Konto, ob Kontoauszug und Kontostand aktuell sind. Am 1. jedes Monats erinnert die App ans Hochladen der Kontoauszüge.
- 101 Kern-, 11 Budget-, 7 Einkommen-, 12 Geldfluss-, 21 Funktions-, 21 Bankabgleich-, 20 Doppelte-, 13 Rechen- und 20 Wallet-Tests, alle bestanden.

## 1.99.3

- **Neues Erscheinungsbild «ruhig & edel».** Helle Kopfzeile statt dunklem Balken, eine Akzentfarbe (Tannengrün), Linien statt Schatten, mehr Ruhe zwischen den Flächen. Neue Schrift (Source Sans 3 für die Oberfläche, Source Serif 4 für Seitentitel und grosse Beträge) – in der App enthalten, kein Nachladen aus dem Internet. Ausgaben stehen in normaler Schrift; Rot nur noch bei echten Warnungen (z. B. über Budget, überfällig).
- **Gleiche Farben überall:** Fixe Ausgaben, Grundbedürfnisse, Freizeit und Sparen haben jetzt in allen Balken, Tabellen und Diagrammen dieselbe Farbe (vorher z. B. «Fixe Ausgaben» grün im Budget-Balken, blau in der Tabelle). Diagrammfarben neu und geprüft: gut unterscheidbar, auch bei Farbsehschwäche.
- Ruhigere Bedienelemente: Reiter als Unterstreichung, Woche/Monat/Jahr und Monatswahl hell statt dunkel, geplante Zahlungen ohne gestrichelte Kästen, Seitenleiste mit klaren Gruppen.
- **Fehler behoben:**
  - Kategorie-Symbole fehlten überall (leere Kreise) – eine zweite Symboltabelle hatte die erste überschrieben.
  - «Noch offen im …» zeigte die Summe hundertmal zu klein (CHF 2.40 statt 240.00).
  - Vorgemerkte Einnahmen (z. B. Lohn mit Datum in der Zukunft) erschienen als Ausgabe «(−6'200.00)»; «Bis zum Lohn» zählte sie als Ausgabe und schätzte zusätzlich einen Lohn. Jetzt Einnahme mit «+».
  - Buchungen ohne gültige Kategorie zeigten «undefined».
- **Hochladen der Kontoauszüge, weitere Korrekturen:**
  - Ein früheres Hochladen ins falsche Konto hatte dort auch den **Kontostand** gesetzt (z. B. Privatkonto mit dem Stand eines Revolut-Kontos). Beim erneuten Hochladen wird dieser falsche Stand jetzt zurückgesetzt.
  - Gemerkte Konto-Zuordnungen aus dem fehlerhaften Hochladen (alle Dateien → ein Konto) werden nicht mehr übernommen; die App erkennt das richtige Konto neu.
  - Im Dialog wird markiert, wenn zwei Dateien auf dasselbe Konto zeigen oder bei einer Datei kein Konto gewählt ist.
  - Deutlich schneller bei vielen Buchungen (Kontoerkennung bei über 7000 Buchungen von 2.4 s auf unter 0.1 s).
- 101 Kern-, 11 Budget-, 7 Einkommen-, 12 Geldfluss-, 21 Funktions-, 21 Bankabgleich-, 20 Doppelte- und 13 Rechen-Tests, alle bestanden.

## 1.99.2

- **Kontoauszüge aller Banken auf einmal hochladen und abgleichen.** Unter Daten › Bankdatei importieren mehrere CSV-Dateien zusammen wählen – UBS, PostFinance Konto, PostFinance Kreditkarte, Revolut (CHF und EUR) und andere Banken mit Datum und Betrag. Die App erkennt selbst, zu welchem Konto eine Datei gehört (IBAN, Kartenkonto, schon vorhandene Buchungen) und merkt es sich.
- **Erkennt, was schon in der App ist.** Vor dem Import zeigt die Vorschau pro Konto: neu · schon da · verbessert. Als «schon da» gilt eine Buchung auch, wenn sie in Wallet oder von Hand einen Tag verschoben, mit Gebühr oder (bei Fremdwährung) in CHF erfasst wurde. Nichts wird doppelt übernommen – dieselben Dateien nochmals hochladen ändert nichts.
- **Überträge zwischen eigenen Konten** werden gepaart (Dauerauftrag aufs Sparkonto, Kreditkarte laden, Revolut aufladen, Umtausch) und zählen nicht als Ausgabe. Hat die Bank eine eigene Kategorie vergeben (z. B. Miete), bleibt diese bestehen.
- **Aktuelle Kontostände aus der Datei** (UBS, Revolut). Am Schluss steht pro Konto «laut Datei» neben dem Stand in der App. PostFinance-Dateien enthalten keinen Kontostand – dort bleibt der Stand aus Wallet bzw. von Hand.
- Revolut: Gebühren werden abgezogen, stornierte Zahlungen nicht übernommen, ausstehende markiert. Regelmässige Zahlungen (Daueraufträge, gleiche Zahlung in mindestens 3 Monaten) werden als geplante Zahlungen vorgeschlagen.
- **Zahlungskontrolle:** Auf der Startseite steht, welche geplanten Zahlungen und Rechnungen diesen Monat noch offen oder schon überfällig sind. Bezahlt wird automatisch erkannt, sobald die Buchung in der App ist. Auf dem Handy kommt eine Mitteilung, wenn eine Zahlung 2 Tage nach ihrem Datum (Rechnung: am Tag nach der Fälligkeit) noch offen ist, und 3 Tage vor Monatsende eine Übersicht, was noch offen ist.
- **Keine doppelten Buchungen mehr – für alle Banken und alle Importwege.** «Bankdatei hochladen» mit mehreren Dateien legte bisher alle Buchungen ins gewählte Konto und erkannte schon Vorhandenes (z. B. aus Wallet) nicht immer. Jetzt kommt jede Datei in ihr eigenes Konto. Was vielleicht schon da ist (Datum oder Betrag leicht anders), wird nicht übernommen, sondern zum Abhaken aufgelistet. Auch der Wallet-Import überspringt, was aus einer Bankdatei schon da ist.
- **Überträge auch gegen schon vorhandene Buchungen:** Steht die Gegenbuchung schon in der App (z. B. aus Wallet), wird die neue Buchung ebenfalls Übertrag statt Einnahme oder Ausgabe.
- **Doppelte bereinigen:** Unter Daten zeigt «Hochladen prüfen» ein fehlerhaftes Hochladen (mehrere Dateien in ein Konto oder viele Doppelte) – «Rückgängig» legt diese Buchungen ins Archiv, danach die Dateien nochmals hochladen. «Doppelte Buchungen prüfen» findet einzelne Doppelte der letzten 2 Monate (auch im falschen Konto; ältere Buchungen bleiben unverändert) und legt die Bankbuchung ins Archiv; Kategorie und Übertrag bleiben erhalten. Nichts wird gelöscht, Rückgängig ist möglich. Nach jedem Import prüft die App selbst.
- **Neues Hochladen behebt alte Fehler:** Die Bankdatei gilt für ihr Konto und ihren Zeitraum als massgebend. Früher übernommene Bankbuchungen, die laut Datei im falschen Konto liegen oder doppelt sind, kommen beim nächsten Hochladen automatisch ins Archiv – vorher in der Vorschau aufgelistet und abwählbar, mit Rückgängig. Buchungen aus Wallet oder von Hand werden nie angefasst.
- Die Dateien bleiben auf dem Gerät; es wird nichts verschickt.
- 101 Kern-, 11 Budget-, 7 Einkommen-, 12 Geldfluss-, 21 Funktions-, 21 Bankabgleich- und 19 Doppelte-Tests, alle bestanden.

## 1.99.1

- **Geldfluss: Zeigen, wie das Geld nach einer Ausgabe weiterfliesst.** Am Ausgang eines Ausgaben-Kästchens einen Draht zu weiteren Ausgaben ziehen – z. B. von «Miete» zu «Hypothek» und «Nebenkosten». Das Kästchen zeigt «↳ fliesst weiter CHF … · bleibt CHF …», das Ziel «CHF … fliesst von Miete weiter». Nur Anzeige: zählt weder im Total noch in einer Sammelbox doppelt; Budget und Planen ändern sich nicht.
- **Mitteilung, wenn ein Budget fast aufgebraucht ist** – jetzt auch auf dem Handy: einmal bei 90 % und einmal bei 100 % pro Kategorie und Monat (Lebenskosten und Freizeit). Ohne «Namen und Beträge zeigen» nur «Ein Budget ist fast aufgebraucht».
- **Kreditkarten-Abzahlung nur noch aus einer Quelle.** Steht im Budget eine «Rückzahlung Kreditkarte», gilt dieser Betrag überall (Mein Plan, Coach, Kreditkarten-Wächter, Geldfluss). Änderst du den Abzahlbetrag in Mein Plan, wird er ab diesem Monat ins Budget übernommen. Beim ersten Start wird nichts überschrieben.
- **Monatsabschluss mit zwei neuen Schritten:** «Kontostand mit Bankauszug vergleichen» – Abweichungen werden mit Grund festgehalten, Kontostände und Buchungen bleiben unverändert. «Nicht ausgegebenes Budget verteilen» – Rest bei Lebenskosten und Freizeit dem Notgroschen oder Eigenheim im nächsten Monat zuteilen (mit Rückgängig) oder bewusst auf dem Konto lassen.
- **Sicherung prüfen:** Nach jeder Sicherung und sonst jede Woche prüft die App auf dem Handy, ob sich die neueste Sicherungsdatei öffnen lässt und vollständig ist. Ergebnis unter Daten & Sicherheit, bei einem Problem mit «Jetzt sichern». Es wird nichts verändert.
- **Planen aufgeräumt:** ohne die Karten, die schon auf der Übersicht stehen (Abstimmung, Monatsbalken); das Einkommen verweist auf den Reiter «Einkommen».
- **Geldfluss auf dem Handy:** zeigt jetzt die Liste aller Verbindungen des Plans (bearbeiten weiterhin am PC).
- **Geld genau rechnen:** Summen in den neuen Teilen werden in ganzen Rappen gerechnet – keine Rundungsfehler wie 0.1 + 0.2 = 0.30000000000000004.
- Die fachlichen Tests (Kern, Budget, Einkommen, Geldfluss, Funktionen) laufen jetzt bei jeder Veröffentlichung automatisch mit und stoppen sie bei einem Fehler.
- 101 Kern-, 11 Budget-, 7 Einkommen-, 12 Geldfluss- und 21 Funktions-Tests, alle bestanden.

## 1.99.0

- **Budget-Übersicht wieder wie vorher.** Die Übersicht zeigt wieder die Karten wie bis 1.97.8: Monatsbalken, Tabelle «Aufbau wie deine Excel-Tabelle» und die Monatsliste. Der eine Block aus 1.98.0 ist entfernt. Die Excel-Tabelle steht wieder auf der Übersicht statt unter Planen. Der Boxplot bleibt unter Planen, Einkommen und Analyse.
- **Neu auf der Startseite: «Alltagsbudget bis zum Lohn».** Für jede Alltags-Kategorie (z. B. Lebensmittel, Restaurant & Take Away, Haushalt) siehst du, wie viel Budget seit dem letzten Lohn noch übrig ist und wie viel du pro Tag ausgeben kannst. Ein Balken mit Strich für heute zeigt, ob das Tempo passt («Im Plan», «Knapp», «Zu schnell», «Überzogen»). Läuft eine Kategorie zu schnell, steht dort der höchste Betrag pro Tag, mit dem es bis zum Lohn reicht. Deckt nicht verplantes Budget einen Überzug, sagt die Karte das – dann musst du dir keine Sorgen machen. Einkäufe ohne Kategorie werden gemeldet, damit die Zahlen stimmen. «Kategorien wählen» legt fest, welche Kategorien erscheinen. Antippen einer Zeile ändert das Budget.
- **Geldfluss: neuer Knopf «Automatik».** Aussehen und Bedienung des Geldflusses bleiben wie seit 1.95. Monat und Zukunft kommen aus dem Budget, «effektiv» aus den ausgeführten Buchungen. Neu wählbar:
  - **Überträge automatisch erkennen** – auch ohne Markierung «Übertrag»: Gegenbuchung auf dem anderen Konto (gleicher Betrag, höchstens 3 Tage), Zielkonto, eigene IBAN oder Kontoname im Text, Dauerauftrag, Zahlung an die Kreditkarte. Zählt bei «effektiv» an den Drähten statt als Ausgabe oder Einnahme. Auf Wunsch einmalig als Übertrag markieren, mit Rückgängig.
  - **Vergleich Bisher · Jetzt · Zukunft** als zuklappbare Karte unter dem Geldfluss: Ø echte Buchungen der letzten 12 Monate, Budget dieses Monats und Ø Budget der nächsten 12 Monate, mit Prozent vom Einkommen.
  - **Zwecke über Zwischenkonten** (z. B. Steuern übers Sparkonto) zählen nicht mehr als «gespart».
- Erkannte Überträge zählen im Alltagsbudget nie als Ausgabe.
- **Neu: Sammeldatei mit mehreren Konten.** Unter «Bankdatei hochladen» lässt sich eine Excel-Sammeldatei «Finanzen-Import» mit einem Blatt pro Konto hochladen – alle Konten auf einmal. Die App erkennt jedes Konto über IBAN, Kartenkonto oder Namen (einmal fragen, auch «neues Konto anlegen») und ordnet die Kategorien aus der Datei den eigenen Kategorien zu (wird gemerkt).
  - **Vorschau vor dem Import:** pro Konto, wie viele Buchungen neu sind, wie viele schon in der App sind (gleiches Konto, gleicher Betrag, höchstens 3 Tage auseinander – auch aus Wallet) und welche bestehenden verbessert werden (Kategorie ergänzt oder als Übertrag erkannt).
  - **Überträge** zwischen eigenen Konten kommen gepaart mit Gegenkonto – auch Umtausch CHF ↔ EUR mit verschiedenen Beträgen.
  - **Regelmässige Zahlungen** (Blatt «Regelmässig») werden geplante Zahlungen bzw. Überträge. Danach zeigt die App, was diesen Monat schon abgebucht ist und was noch kommt.
  - Kontostand aus der Saldo-Spalte, zweites Hochladen derselben Datei ergibt nichts doppelt, Rückgängig möglich.
- Der Geldfluss-Plan mit Kästchen und Drähten bleibt so, wie er seit 1.95 aussieht.
- 101 Kern-Tests (neu: 9 Tests zu Alltagsbudget und Automatik, 7 zur Sammeldatei), Tests zur Budget-Übersicht angepasst – alle bestanden.

## 1.98.0

- **Finanzen als Windows-App.** Die PC-Version lässt sich jetzt als eigenes Programm installieren: eigenes Fenster ohne Adressleiste, Eintrag im Startmenü, an die Taskleiste anheftbar, mit dem «Fr.»-Symbol. In Edge oder Chrome die PC-Version öffnen und «App installieren» wählen – oder unter Einstellungen › Daten & Sicherheit › «Als Windows-App installieren». Neue Versionen kommen von selbst beim nächsten Öffnen.
- Deine Daten bleiben wie bisher verschlüsselt auf dem PC. App-Fenster und Webseite zeigen dieselben Daten. Ohne Internet startet die zuletzt geladene Version; gespeichert werden dafür nur die Programmdateien, nie deine Daten. Anfragen an Wallet, GitHub oder Google werden nicht zwischengespeichert.
- **Budget › Übersicht neu: ein klarer Block.** Pro Monat steht Einkommen − Ausgaben = Rest, darunter die Kategorien nach Gruppe. Antippen ändert den Betrag. Die früheren drei Blöcke mit unterschiedlichen Zahlen sind weg; die Tabelle «Aufbau wie deine Excel-Tabelle» steht jetzt unter Planen.
- **Miete zählt nur einmal.** Was vom Konto der Miete weiterbezahlt wird (z. B. Hypothek und Nebenkosten), steht nur als Aufteilung unter der Miete. Sind Hypothek oder Nebenkosten zusätzlich budgetiert, meldet die App «Doppelt gezählt» und fasst sie auf Tipp unter der Miete zusammen – ab diesem Monat, mit Rückgängig, ohne etwas zu löschen.
- **Neuer Reiter Budget › Einkommen.** Lohn und Nebeneinkommen im Budget Monat für Monat ändern – auf dem Handy gleich gut wie am PC: nur dieser Monat, ab diesem Monat oder ganzes Jahr (z. B. 13. Monatslohn).
- **Boxplot** unter Budget › Übersicht, Planen, Einkommen und Analyse: zeigt pro Kategorie, wie stark die letzten 12 Monate schwanken (Box = mittlere Hälfte, Strich = typischer Monat, ◆ = Budget). Antippen ändert das Budget, «Als Tabelle anzeigen» zeigt alle Zahlen.
- **Gleiche Angabe = gleicher Wert auf jedem Reiter.** «Verfügbar» zählt überall dieselben Alltagskonten wie die Heute-Karte. Der Finanz-Coach nimmt Notgroschen, Notgroschen-Ziel und Ausgaben pro Monat aus derselben Rechnung wie Konten und Mein Plan. Rechner mit festem Abzahlbetrag heissen «Karte abbezahlt bei CHF …/Mt.» bzw. «Schulden weg bei CHF …/Mt.» statt «Schuldenfrei». In der Prognose steht «Sparquote laut Budget».
- **PC nutzt die ganze Fensterbreite.** Handy und PC zeigen dieselben Budget-Reiter (inkl. Geldfluss).
- Die Android-App bleibt sonst unverändert.
- 85 Kern-Tests, 16 Budget-Tests und 7 Einkommen-Tests, alle bestanden.

## 1.97.8

- **Kein stilles Überschreiben mehr beim Geräte-Abgleich.** Ändern Handy und PC seit dem letzten Abgleich denselben Finanzwert (z. B. denselben Budgetbetrag oder dieselbe Buchung), gilt wie bisher vorläufig der neuere Stand – die andere Version geht aber nicht mehr verloren. Unter Einstellungen › Geräte-Abgleich erscheint «Abgleich: … verschieden geändert» mit beiden Werten; du wählst «Gilt jetzt ist richtig» oder «Andere Version übernehmen». Nach dem Abgleich weist eine Meldung darauf hin. Was nur auf einem Gerät geändert wurde, wird wie bisher zusammengeführt. Die Liste bleibt auf dem jeweiligen Gerät.
- Auch beim **allerersten Abgleich** zweier Geräte (noch kein gemeinsamer Stand) werden abweichende Finanzwerte angezeigt, statt still überschrieben. Ein frisch eingerichtetes Gerät ohne eigene Buchungen übernimmt einfach den bestehenden Stand.
- Neue Einträge erhalten eine weltweit eindeutige Kennung (UUID) aus dem sicheren Zufallsgenerator. Bestehende Einträge bleiben unverändert.
- **LifePilot (Vorbereitung, standardmässig aus).** Unter Einstellungen › LifePilot kann «Finanzen» später mit dem eigenen LifePilot-Server verbunden werden. Gesendet wird dann nur dein Lebensmittelbudget (Plan, Rest, Status) an MenuPilot – nie Konten, Lohn oder Buchungen. Einkäufe aus MenuPilot erscheinen nur als Vormerkung: hat die Bank sie schon gebucht, werden sie abgeglichen; eine Barzahlung buchst du selbst mit «Als Ausgabe buchen». Bei einem Sicherheits-Lockdown oder wenn der Sicherheitsstatus länger als 5 Minuten nicht geprüft werden kann, sperrt sich die App. Diese Version enthält noch keine Serveradresse – es ändert sich also nichts, bis ein Server eingerichtet ist.
- `npm run www` baut wieder.
- 79 Kern-Tests, alle bestanden (neu: 7 Tests zum Geräte-Abgleich).

## 1.97.7

- **«bis Lohn» zählt nur dein Alltagskonto.** Bisher wurden alle Konten zusammengezählt, die als Zahlungskonto galten – je nach Angaben aus Wallet auch Haushalt-, Bargeld- oder Sparkonten. Jetzt zählt standardmässig nur das Hauptkonto, mit dem du den Alltag bezahlst. Sparkonten, Notgroschen und Säule 3a zählen nie.
- Die Heute-Karte zeigt, welches Konto mit welchem Stand gezählt wird. «Konten wählen» ändert die Auswahl.
- Daueraufträge und geplante Einnahmen eines anderen Kontos zählen nicht mehr mit.
- 72 Kern-Tests, alle bestanden.

## 1.97.6

- **Erwartete Einnahmen richtig gerechnet.** In 1.97.5 zählte die Heute-Karte oft das ganze Budget-Einkommen des Monats als «erwartet», obwohl der Lohn schon da war. Zwei Gründe: Verglichen wurde nur mit Buchungen der Kategorie «Einkommen» der App – ein Lohn mit der Wallet-Kategorie «Lohn» zählte nicht als eingegangen. Und gerechnet wurde nach Kalendermonat statt nach Lohnzyklus.
- Jetzt gilt der **Lohnzyklus** (vom letzten bis zum nächsten Lohntag): Erwartet ist nur, was das Budget für diesen Zyklus vorsieht und seit dem letzten Lohntag noch nicht eingegangen ist. Jede Einnahme zählt, Überträge nicht.
- Die Heute-Karte zeigt dazu, wie viel geplant und wie viel seit dem letzten Lohntag eingegangen ist.
- 70 Kern-Tests, alle bestanden.

## 1.97.5

- **«Bis zum Lohn» zählt erwartete Einnahmen.** Was im Budget für diesen Monat als Einkommen geplant, aber noch nicht eingegangen ist (z. B. der 13. Monatslohn), und geplante Einnahmen bis zum nächsten Lohn werden jetzt mitgerechnet. Die Heute-Karte sagt dazu, wie viel davon erwartet ist und wie es ohne aussähe – es zählt erst wirklich, wenn es eingeht.
- **Sparen ist keine Rechnung.** Überträge auf eigene Spar-, Vorsorge- und Anlagekonten (z. B. Säule 3a im Dezember) zählten bisher als Zahlung, die vor dem Lohn fällig ist. Sie werden jetzt separat gezeigt und nicht mehr abgezogen. Zahlungen an die Kreditkarte zählen weiterhin.
- Geplante Zahlungen, die schon über 5 Tage zurückliegen, zählen nicht mehr als offen (Rechnungen ausgenommen).
- Gilt für die Heute-Karte, «Bis zum nächsten Lohn» und den Kreditkarten-Wächter. 68 Kern-Tests, alle bestanden.

## 1.97.4

- **«Internet & TV» und «Mobile» sind zwei eigene Zeilen im Budget** (Fixe Ausgaben) – auch ohne neuen Excel-Import. Fehlt ein Betrag, antippen und eintragen.
- **Ursache behoben:** Eine früher gelernte Zuordnung legte die Excel-Zeile «Internet & TV» in die Kategorie «Mobile». Mobile zeigte dann beide Beträge zusammen und Internet & TV fehlte. Zwei Zeilen desselben Jahresblatts kommen jetzt nie mehr in dieselbe Kategorie.
- 65 Kern-Tests, alle bestanden.

## 1.97.3

- **Budget genau wie deine Excel-Tabelle.** Nach dem Hochladen steht jede Zeile der Excel mit ihrem Betrag im Budget, auch wenn eine passende Kategorie früher archiviert wurde. Kategorien, die nicht in der Excel stehen, gehen im gewählten Zeitraum auf 0. Jahreskosten (Rückstellung) und die echten Abo-Kosten bleiben erfasst und sind als «nicht in der Excel-Tabelle» bzw. grün markiert.
- **Keine falsche Zuordnung mehr aus früheren Importen.** Eine gelernte Zuordnung, deren Name gar nicht zur Zeile passt, wird nicht mehr blind verwendet. Die App sucht dann die passende Kategorie neu.
- **Kein doppeltes Sparen mehr.** Beim Abgleich mit dem Geldfluss entstand eine zusätzliche Kategorie «Übertrag …» neben der Spar-Zeile (z. B. Säule 3a). Der Draht nutzt jetzt die vorhandene Spar-Kategorie, bestehende Doppel werden archiviert (nicht gelöscht).
- **Jahrestabelle wie die Excel:** gleiche Zeilen, Namen, Reihenfolge und Bereiche wie im Jahresblatt, Rappen wie in der Datei (z. B. 34.90). Lange Namen brechen um und überdecken keine Zahlen mehr.
- **Abweichungen sichtbar:** Ändert sich ein Betrag nach dem Import, ist die Zelle orange umrandet. «Wie in der Excel» setzt das Budget mit einem Tipp zurück.
- 63 Kern-Tests, alle bestanden.

## 1.97.2

- **Nichts Altes mehr aufgewärmt.** Der Excel-Import hatte eine Schuldenliste aus einem versteckten, veralteten Blatt übernommen und daraus Schulden-Konten angelegt – obwohl diese Schulden längst bezahlt sind. Solche Konten (ohne eine einzige Buchung und ohne Kontostand) werden jetzt als abbezahlt archiviert und komplett ausgeblendet: Sie erscheinen nicht mehr bei den Konten, auf der Startseite, in Mein Plan, im Kreditkarten-Wächter oder in den Schulden. Gelöscht wird nichts.
- **Kreditkarten-Wächter prüft nur echte Kreditkarten.** Kredite und private Schulden werden dort nicht mehr als Karte mit «Rest aus letzter Abrechnung» behandelt.
- **Keine Abzahlung mehr ohne deine Zustimmung.** Die App hatte bei einem vermeintlichen Kartenrest selbst eine monatliche Abzahlung ins Budget eingeplant. Diese automatische Einplanung ist zurückgenommen und entfernt.
- **Archivierte Konten zählen nirgends mehr** – nicht bei Schulden, Nettovermögen oder Liquidität.
- **Excel-Import:** Eine Schuldenliste wird nur noch übernommen, wenn du sie ausdrücklich einschaltest (mit Hinweis, dass sie veraltet sein kann). Abos mit Preis 0 werden nicht übernommen.
- 57 Kern-Tests, alle bestanden.

## 1.97.1

- **Excel-Import: Jede Budgetposition bleibt eine eigene Position.** Eine einzelne Zeile wie «Mobile» wurde bisher in eine bestehende Sammelkategorie wie «Anbieter (Internet, TV & Mobile)» gelegt und fehlte darum im Budget, in der Budgettabelle und im Geldfluss. Jetzt bekommt sie ihre eigene Kategorie – auch wenn der Import die alte Zuordnung schon gelernt hatte. Eine Kategorie wie «Studio (Fitness)» wird weiterhin für «Fitness» genommen.
- Über mehrere Jahresblätter werden Zeilen nur noch zusammengelegt, wenn ihre Namen ähnlich sind – nicht mehr nur, weil sie in dieselbe Budget-Vorlage passen (z. B. wenn ein Vertrag im neuen Jahr in zwei Positionen aufgeteilt ist).
- Auch Positionen ohne Betrag im gewählten Zeitraum werden übernommen (mit Budget 0). Eine archivierte, abbezahlte Kategorie wird zugeordnet, aber nicht wieder ins Budget geholt.
- Abgleich mit der eigenen Finanztabelle geprüft: Jede Budgetposition hat ihre Kategorie, denselben Betrag, ihre Zeile in der Budgettabelle und ihr Kästchen im Geldfluss. 2 neue automatische Tests.

## 1.97.0

Stabilisierung, Etappe 1: Die wichtigsten Zahlen werden jetzt an einer einzigen Stelle berechnet und sind überall gleich.
- **Echte Kontostände als Grundlage:** Bisher rechnete die zentrale Rechnung Kontostände aus einem alten Startwert und dem Budget hoch, während andere Seiten den echten Stand aus Wallet oder der Bankdatei zeigten. Darum zeigten Startseite, Prognose, Berater und «frei für Wünsche» verschiedene Werte. Jetzt gilt: Vergangene Monate = echte Monatsendstände, laufender Monat = echter Stand am Monatsanfang plus erwarteter Fluss, Zukunft rechnet von dort weiter.
- **Eine Regel für jede Buchungsart:** Einnahme, Ausgabe, Rückerstattung, Übertrag zwischen eigenen Konten und Bankimport verändern den Kontostand überall gleich. Überträge verändern das Vermögen nicht.
- **Kreditkarte: keine falsche Schuld mehr.** Eine Abrechnung, die bezahlt wird, ist keine Schuld. Als Schuld zählt nur, was nach der Fälligkeit noch offen ist. Käufe aus Wallet werden jetzt richtig als «seit der Abrechnung gekauft» erkannt. Ohne Schuld rechnet die Prognose auch keinen Kartenzins mehr. Gilt einheitlich für Startseite, Konten, Mein Plan, Berater, Geldfluss und Prognose.
- **Ein Notgroschen statt drei verschiedener:** Bisher rechneten Startseite, Mein Plan und Finanz-Coach den Notgroschen je anders. Jetzt gibt es eine Rechnung: Notgroschen = Sparkonten mit Zweck «Notgroschen» minus die Rückstellung, die darauf liegt. Eigenheim, Rückstellungen und andere Sparziele werden getrennt ausgewiesen, nichts zählt doppelt. Ziel = 3 × Ø echte Ausgaben der letzten 6 Lohnmonate; fehlen die Daten, sagt die App das, statt einen Wert zu erfinden.
- **Neu unter Konten & Schulden: «Reserven & Sparziele»** mit Notgroschen, Eigenheim, Rückstellungen und Fortschritt. Bei jedem Sparkonto legst du den Zweck selbst fest.
- **Keine erfundenen Kosten im Budget:** Geschätzte Jahreskosten (Haftpflicht/Hausrat, Velo-Service), die die App früher selbst eingetragen hatte, zählen nicht mehr. Sie stehen unter Jahreskosten als Vorschlag zum Übernehmen oder Verwerfen. Nichts wurde gelöscht.
- **Versionsnummer** steht nur noch unter Einstellungen › Daten & Sicherheit.
- **Neue automatische Prüfung bei jeder Version:** 49 Tests mit erfundenen Daten (Karte bezahlt/offen/beglichen, Überträge, Rückerstattung, Sparen, Budgetänderung, Kontostandänderung, fehlende Daten, Seiten ohne Fehler). Schlägt einer fehl, wird die Version nicht veröffentlicht.

## 1.96.0

- Excel-Import: Alle Positionen einer Budgettabelle werden übernommen – auch wenn die Datei mehrere Jahresblätter hat (z. B. 2025, 2026, 2027) und Positionen von Jahr zu Jahr umbenannt oder aufgeteilt wurden.
- Jede Zeile eines Jahres bekommt ihre eigene Kategorie; dieselbe Position in verschiedenen Jahren landet in derselben Kategorie. Es entstehen keine doppelten Kategorien mehr.
- Neu erkannt: ein Blatt mit einer Abo-Liste (Name, Abrechnung monatlich/jährlich, Preis). Die Abos werden übernommen; Abos mit Preis 0 pausiert.
- Neu erkannt: eine Schuldenliste (Überschrift «Schulden» mit Name und Betrag). Fehlende Schulden werden als Schulden-Konto angelegt.
- Die Abos zählen ins Budget der Excel-Zeile mit «Abos». Ist dort weniger eingeplant als die Abos wirklich kosten, sagt die App das und plant den echten Betrag ein.
- Neue Kategorien behalten den Namen aus der Excel, wenn der Vorschlag der App nichts mit der Zeile zu tun hätte.

## 1.95.0

- **Geldfluss: Rechtsklick-Menü** (am Handy lange drücken) auf Draht, Kästchen, Sammelbox oder freie Fläche: Betrag & Art, Weg hervorheben, Richtung umkehren, Quelle oder Ziel ändern, Zufluss aufteilen und **Verbindung trennen**. Ein angewählter Draht lässt sich auch mit Entf trennen; Strg+Z macht den letzten Schritt rückgängig.
- **Art selbst bestimmen:** Bei jedem Konto-Kästchen legst du die Kontoart fest (Konto, Sparkonto, Haushalt, Karte, Invest, Vorsorge). Ein Budget-Kästchen wie «Säule 3a» lässt sich als echtes Konto führen – danach gehen Drähte an allen vier Seiten hinein und hinaus, und es kann selbst Geld weitergeben. Das Budget bleibt gleich.
- **Nichts mehr automatisch für Sparen und Anlagen:** Für Spar- und Anlage-Kategorien legt die App keine Konto-Kästchen mehr selbst an – das bestimmst du. Das automatische Ergänzen fehlender Ausgaben lässt sich unter Mehr › Sammelboxen automatisch abschalten.
- **Sammelbox nach deiner Wahl:** Jedes Kästchen ausser Einkommen darf hinein, auch Konten und Töpfe, schon ab einem Posten. Was du an- oder abwählst, bleibt so – auch bei automatischen Boxen. Kästchen lassen sich per Rechtsklick in eine Box legen oder herausnehmen; Posten ohne Betrag können ausgeblendet werden.
- **Geld fliesst aus einer zugeklappten Box weiter** (z. B. Sparkonto in der Box → Säule 3a) und von mehreren Quellen hinein. «Zufluss aufteilen» legt fest, wer wie viel beiträgt – in Prozent vom Bedarf oder als fester Betrag.
- **Drähte meiden andere Kästchen:** Ein- und Ausgangsseite werden so gewählt, dass ein Draht nicht durch fremde Kästchen läuft – vorher führte z. B. Sparkonto → Säule 3a mitten durch das Depot. Die Regel «jede Seite nur Eingang oder Ausgang» gilt weiterhin.
- **Weg hervorheben** wie im Sankey-Diagramm anderer Finanz-Apps: zeigt, woher das Geld eines Kästchens kommt und wohin es weitergeht; alles andere wird blass.
- **Sinnvolle Flüsse, die noch fehlen:** zuerst sparen am Lohntag, Kreditkarte jeden Monat ganz begleichen, Säule 3a monatlich statt einmal im Dezember – mit «Anlegen» oder «Nein danke».

## 1.94.0

- **Neu: Berater › Vorausschau.** Die App erkennt dein Verhalten kurz- und langfristig und schätzt, wohin es führt – nur auf dem Gerät gerechnet.
- **Frühwarnung:** Sie vergleicht die letzten 3 Monate mit den 6 davor und meldet, wenn eine Kategorie deutlich mehr kostet (ab +20 % und CHF 50 pro Monat, in mindestens 2 von 3 Monaten – ein einzelner grosser Einkauf löst nichts aus), wenn deine Ausgaben schneller wachsen als dein Einkommen, wenn die Kreditkarte drei Monate in Folge wächst, wenn ein Ratenkauf oder «später bezahlen» auftaucht, wenn Monate ins Minus rutschen (mit «reicht noch etwa … Monate») und wie es um Reserve und Wohnkosten steht. Wichtiges erscheint auch in der Glocke.
- **Langfristig:** Hochrechnung deines Vermögens in 1, 3, 5 und 10 Jahren – wie die letzten 12 Monate, wie die letzten 3 Monate und «wenn sich der Trend fortsetzt». Bewusst vorsichtig: ohne Zins und Rendite. Gerechnet wird nach Lohnmonat, damit jeder Lohn im richtigen Monat zählt. Bleibt laut Buchungen ungewöhnlich viel übrig, weist die App darauf hin, dass vielleicht Buchungen eines Kontos fehlen.
- **Schätzung, die sich selbst verbessert:** Die tägliche Schätzung wird jeden Monat an den vergangenen Monaten nachgeprüft. Lag sie bei einer Kategorie regelmässig zu tief oder zu hoch, korrigiert sie sich (höchstens −20 % / +30 %). Unter «So genau schätzt die App» siehst du die Treffsicherheit und was angepasst wurde.
- **Tipps für dich – sinnvoll und sicher:** nur aus deinen Zahlen und aus Richtwerten von Budgetberatung Schweiz (Wohnkosten ideal ein Viertel, höchstens ein Drittel des Nettoeinkommens) und den Erfahrungen der Schuldenberatung Schweiz (Notgroschen als Schutz, «später bezahlen» ist ein Kredit). Bei jedem Tipp steht die Grundlage. Die App empfiehlt keine Anlageprodukte, keine Kredite und keine bestimmten Anbieter; gekürzt wird zuerst bei «Will», nie bei Krankenkasse, Versicherungen oder Steuern.

## 1.93.0

- **Verlauf der hochgeladenen Bankdateien – pro Konto:** Unter Import & Ordnung › Bankdateien steht jetzt für jedes Konto ein Versionsverlauf. Jedes Hochladen ist eine Version (V1, V2 …, neueste zuoberst) mit Datum und Uhrzeit, Dateiname, Zeitraum der Buchungen, Anzahl Zeilen, wie viel neu dazukam, wie viel schon da war, erkannte Überträge und – falls eingetragen – Kontostand der Bank im Vergleich zur App.
- **Lücken auf einen Blick:** Die App zeigt pro Konto, welche Zeit die Dateien abdecken, und meldet, wenn zwischen zwei Dateien Tage fehlen (z. B. «15.11.–30.11.»). Eine fehlende Datei ist der häufigste Grund, warum der Kontostand nicht zur Bank-App passt.
- **Einzelnes Hochladen rückgängig machen:** Bei jeder Version entfernt «Rückgängig» genau die Buchungen, die mit dieser Datei dazugekommen sind, und stellt den Kontostand von vorher wieder her. Buchungen aus Wallet oder anderen Dateien bleiben. Nach dem Hochladen führt «Verlauf ansehen» direkt dorthin.
- Der Verlauf wird verschlüsselt mit deinen Daten gespeichert; die Bankdateien selbst werden nicht aufbewahrt.

## 1.92.0

- **Bankdatei pro Konto hochladen:** «Bankdatei hochladen» fragt zuerst, zu welchem Konto die Datei gehört (Auswahlliste), dann die Datei. Steht die IBAN in der Datei, wählt die App das Konto selbst vor und fragt nach, falls ein anderes gewählt ist.
- **Excel direkt aus dem E-Banking:** neben CSV jetzt auch Excel (.xlsx), unverändert so, wie die Bank sie liefert. Die App findet die Kopfzeile, Datum, Text, Betrag bzw. Belastung und Gutschrift und den Saldo selbst – auch bei anderen Banken als PostFinance. Excel-Datumszahlen werden richtig gelesen; stimmen die Vorzeichen nicht zum Saldo (z. B. bei Kreditkarten-Auszügen), dreht die App sie um.
- **Nichts doppelt:** Was schon in der App ist – aus Wallet, einer früheren Datei oder derselben Datei –, wird übersprungen (gleiches Konto, gleicher Betrag, höchstens 3 Tage auseinander). Nur Neues kommt dazu.
- **Überträge zwischen deinen Konten** erkennt die App an der Gegenbuchung, an deiner eigenen IBAN oder am Namen deines Kontos im Buchungstext – sie zählen nicht als Ausgabe.
- **Kontostand wie in der Bank-App:** Trag beim Hochladen den Stand aus der Bank-App ein (freiwillig). Die App vergleicht, zeigt eine allfällige Differenz und übernimmt den Stand der Bank – danach stimmen beide überein. Steht der Saldo in der Datei, nimmt sie ihn von dort. Mögliche doppelte Buchungen zeigt sie gleich dabei, mit «Eine entfernen».

## 1.91.0

- **Ein Budget, drei Ansichten:** Übersicht, Planen und Geldfluss rechnen jetzt mit genau denselben Zahlen – inklusive Rückstellung Jahreskosten und Rechnungen oder Abos, die ins Budget kommen. Vorher zählten diese in der Übersicht und unter Planen, im Geldfluss und in der Abstimmungszeile aber nicht; darum stand z. B. oben «noch nicht verteilt −48» und weiter unten «zu viel verplant −108».
- **Gleicher Monat überall:** Wechselst du im Geldfluss den Monat, zeigen auch Übersicht und Planen diesen Monat – und umgekehrt.
- **Band wie in deiner Excel-Tabelle** oben auf allen drei Seiten: Einkommen, Fixe Ausgaben, Persönliche Ausgaben, Sparen / Anlagen und Restbetrag – als farbiger Balken mit Beträgen und Anteil. Die Farben sind dieselben wie im Geldfluss.
- **Übersicht › «Budget – Aufbau wie deine Excel-Tabelle»:** das ganze Jahr Monat für Monat mit Übergeordnet (Restbetrag, Einkommen, Ausgaben), Fixe Ausgaben, Persönliche Ausgaben und Sparen / Anlagen – in der Reihenfolge deiner Datei (ab dem nächsten Excel-Import). Grün markiert ist, was Jahreskosten, Rechnungen oder Abos enthält. Antippen ändert den Betrag.
- **Alles aus dem Budget im Geldfluss:** Was die Übersicht zeigt, kommt von selbst als Kästchen in den Geldfluss – z. B. die Rückstellung Jahreskosten.
- **Sammelboxen automatisch:** Der Geldfluss fasst die Ausgaben selbst zu Sammelboxen zusammen und hält sie aktuell – wählbar nach Bereich wie in der Excel-Tabelle, nach Budget-Gruppen, nach Muss · Brauch · Will oder nach «jeden Monat / nur einzelne Monate» (Mehr › Sammelboxen automatisch). Eigene Namen und selbst gewählte Posten bleiben.
- **Neuer Bereich «Rechnungen»** im Menü und unten in der Leiste, mit Zahl der dringenden Rechnungen: offen, überfällig, was vor dem Lohn zu zahlen ist und ob das Geld auf dem Konto reicht – nach Dringlichkeit geordnet, mit bestem Zahltag.
- **«So geht es besser» bei den Rechnungen:** überfällige sofort zahlen, Rechnungen ohne Kategorie zuordnen, was jedes Jahr kommt mit einem Tipp in die Jahreskosten aufnehmen (die App legt dann monatlich zurück), Regelmässiges als geplante Zahlung oder per eBill, bei grossen Rechnungen Ratenzahlung beim Absender statt Kreditkarte.

## 1.90.0

- **Geldfluss: Drähte an allen vier Seiten.** Ein Draht geht an der Seite raus, die zum Ziel zeigt, und an der Seite rein, die zur Quelle zeigt – oben, rechts, unten oder links. Liegt ein Kästchen darüber, geht der Draht oben raus und unten hinein, statt um alles herum.
- **Klare Regel:** Jede Seite eines Kästchens ist entweder Eingang oder Ausgang, nie beides. Geht auf einer Seite ein Draht hinein, geht dort keiner hinaus – und umgekehrt. Ein voller Punkt zeigt, wo ein Draht hinausgeht, ein Ring, wo er hineingeht.
- **Seite selbst bestimmen:** Fährst du über ein Kästchen, erscheint an jeder Seite ein Punkt. Am Punkt ziehen bestimmt, wo der Draht beginnt; loslassen nahe einer Seite des Ziels bestimmt, wo er hineingeht. Bei bestehenden Drähten lässt sich das im Draht-Fenster ändern («Geht raus bei …», «Geht rein bei …», sonst automatisch).
- Gilt auch für die Sammeldrähte in Sammelboxen.

## 1.89.0

- **Nur noch deutsche Begriffe:** Weitere englische Wörter sind ersetzt – z. B. Geldfluss statt Cashflow, Einkaufen statt Shopping, Imbiss statt Fast-Food, «Fernsehen, Filme & Musik» statt «TV, Streaming», Abos (Musik, Filme, Zeitung), Wohlbefinden statt Wellness, Programme statt Software, Übersicht statt Cockpit, «zum Mitnehmen» statt Take-away, «ohne Internetverbindung» statt offline, Wartung statt Service.
- Übersetzt werden jetzt auch Diagramm-Beschriftungen, Hinweistexte beim Darüberfahren, Platzhalter in Eingabefeldern und Texte für Bildschirmleser.
- Kategorien, die Wallet bei älteren Daten noch englisch gespeichert hat (z. B. «Shopping»), erscheinen deutsch.
- Bewusst unverändert bleiben Marken- und Produktnamen (Wallet, PostFinance, TWINT, Google, Firebase, GitHub) sowie die englischen Knopfnamen auf der GitHub-Seite in der Anleitung zum GitHub-Abgleich, damit man sie dort findet.

## 1.88.0

- **Geldfluss aufgeräumt mit Sammelboxen:** Eine Sammelbox fasst mehrere Ausgaben unter einem eigenen Namen zusammen, z. B. «Wohnen», «Fixkosten» oder «Abos». Statt vieler Drähte führt von jedem Konto nur noch ein Draht in die Box, mit der Summe. Nur zur Übersicht: Budget, Drähte und geplante Überträge bleiben gleich.
- **Zugeklappt** stehen die Posten als Liste in der Box; **aufgeklappt** fliesst das Geld fiktiv durch die Box weiter zu den einzelnen Kästchen. Box am Kopf verschieben, ⋯ = umbenennen, Farbe, Posten wählen oder auflösen.
- **Was regelmässig rausgeht:** Jede Box zeigt «↻ regelmässig CHF … pro Monat», was nur in einzelnen Monaten anfällt (z. B. «nur Dez») und den Betrag pro Jahr. Bei jedem Posten steht ↻ jeden Monat, schwankt oder Dauerauftrag.
- **+ Hinzufügen › Sammelbox** oder **Mehr › Sammelboxen aus Gruppen**: je Ausgaben-Gruppe eine Box mit einem Tipp. Unter «Mehr» lassen sich alle Boxen auf- oder zuklappen.
- **Fehlt etwas im Geldfluss?** Budget-Kategorien, die (z. B. nach einem Excel-Import) noch in keinem Kästchen sind – etwa Internet & TV –, stehen jetzt gut sichtbar über dem Plan: «Im Budget, aber nicht im Geldfluss» mit «Ergänzen».

## 1.87.0

- **Rückstellungs-Topf:** Unter Kommende Zahlungen › Jahreskosten siehst du jetzt auf einen Blick, wo deine Jahresrückstellung zusammenkommt: was heute im Topf ist, was jeden Monat dazukommt und wie viel die Jahreskosten total ausmachen.
- **Pro Posten** (z. B. Serafe, Strassenverkehrssteuer, Haftpflicht): wie viel schon angespart ist, mit Balken, wann die Rechnung fällig ist und ob es bis dahin reicht – oder wie viel fehlt. Ist eine Rechnung schon erfasst, steht sie gleich dabei.
- **Verlauf Monat für Monat:** zurückgelegt, bezahlte Jahresrechnungen und Stand – die letzten 6 Monate und die nächsten 12.
- **Auf welchem Konto liegt das Geld?** Wähle das Konto (z. B. Sparkonto). Die App zeigt dann «Kontostand – davon Rückstellung – frei» und warnt in der Glocke, wenn auf dem Konto weniger liegt, als im Topf sein sollte. Auch auf der Seite Konten und im Budget bei «Rückstellung Jahreskosten» sichtbar.
- Gleichmässig (1/12 pro Monat) oder «Bis zur ersten Fälligkeit ansparen» lässt sich direkt beim Topf umstellen.

## 1.86.0

- **Budget nach Schweizer Aufbau:** Die App kennt jetzt die üblichen Positionen eines Schweizer Budgets – Fixkosten (Miete, Nebenkosten, Steuern, Krankenkasse, Versicherungen, Internet & TV, Handy-Abo, Arbeitsweg & ÖV …), Lebenshaltung, Freizeit & Wünsche, Schuldenabbau sowie Sparen & Vorsorge –, jede mit Gruppe und Muss · Brauch · Will.
- **Excel-Zeilen werden richtig zugeordnet,** auch mit eigenen Schreibweisen wie «Krankenversicherung», «Mobile», «Internet,& TV», «Kreditkarte, Abos, …», «Coiffeur, …» oder «Unreg. Ausgaben (bekannt/unbekannt)». Fehlt eine Kategorie, legt die App sie mit sauberem Namen in der richtigen Gruppe an. Zwei Zeilen landen nicht mehr unbemerkt in derselben Kategorie (z. B. «Sparen» und «Sparen Eigenheim»).
- Zeilen mit lauter Nullen werden als Kategorie übernommen statt übersprungen.
- «Kontostand PostFinance» mitten in der Budgettabelle wird als geplanter Kontostand des Kontos übernommen.
- **Budget › Excel-Vorlage herunterladen:** die passende Excel-Datei für dieses und nächstes Jahr – mit deinen Werten oder leer mit den üblichen Positionen. Ausfüllen und wieder hochladen; die App erkennt alles.
- **Budget › Fehlende Kategorien ergänzen:** zeigt, welche üblichen Positionen dir noch fehlen, und legt die gewählten an.

## 1.85.0

- **Kreditkarten-Wächter:** Die App vergleicht, was auf der Kreditkarte offen ist, mit dem Geld, das bis zum nächsten Lohn dafür übrig bleibt (Zahlungskonten minus Zahlungen bis zum Lohn minus Essen).
- In der «Heute»-Karte steht **«Mit der Karte noch möglich: CHF …»** – so viel kannst du noch mit der Karte zahlen, ohne dass bei der Abrechnung ein Rest bleibt.
- **Frühe Warnung**, wenn die Karte nicht mehr ganz bezahlt werden könnte: in der Heute-Karte, in der Glocke, unter «Bis zum nächsten Lohn», auf der Seite Konten und als Mitteilung – mit dem Tipp, bis zum Lohn mit Debitkarte oder TWINT zu zahlen.
- **Rest nach der Abrechnung:** Ist nach dem «zahlbar bis» noch etwas von der letzten Abrechnung offen, zeigt die App den Rest und den Zins dafür. Reicht das Geld, rät sie, den Rest gleich ganz zu zahlen; sonst plant sie einen Abzahlbetrag ein (nur wenn noch keiner festgelegt ist, unter Mein Plan änderbar).
- Am genausten rechnet der Wächter mit Abrechnungstag und «zahlbar bis» der Karte (Konto antippen › Kontoangaben).

## 1.84.0

- **Sicherung, die auch ohne dieses Handy hilft:** Die Sicherungen unter Dokumente › Finanzen liessen sich bisher nur mit der installierten App öffnen. Neu gibt es einen **Notfall-Schlüssel** zum Aufschreiben (Daten & Sicherheit › «Notfall-Schlüssel zeigen») und «Sicherung aus Datei wiederherstellen» – auch auf einem neuen Handy. Gesichert wird jetzt jede Woche statt jeden Monat.
- Solange deine Daten nur auf einem Gerät liegen, weist die Startseite darauf hin – mit «Sicherung einrichten», «Sicherungsdatei speichern» und «Notfall-Schlüssel». Unter Daten & Sicherheit zeigt «Sicherung ausserhalb der App», was schon erledigt ist.
- **Reserve überall gleich:** Startseite, Berater und Aufgaben rechnen die Reserve gleich – Sparkonten und Notgroschen geteilt durch deinen Bedarf pro Monat, z. B. «1,5 Monate · Ziel 3 Monate».
- **«Heute» auf der Startseite:** was heute frei ist, was bis zum Lohn bleibt, wie viel fürs Essen gesichert ist, dazu die Aufgaben von heute (Rechnung zahlen, Buchungen zuordnen, Monatsabschluss) und eine Ampel.
- **Monatsabschluss in 2 Minuten:** In den ersten Tagen eines Monats führt die App durch fünf Punkte – Buchungen zuordnen, Abos bestätigen, Rechnungen, Budget eingehalten?, neuer Monat startklar.
- **Mitteilungen am Lohntag** («Heute kommt der Lohn – 2 Rechnungen zahlen») und am besten Zahltag einer Rechnung.
- **Erkennungsbericht** (Daten & Sicherheit): zeigt, was die App erkannt hat – ohne Beträge, ohne Namen von Personen, ohne Kontonummern – zum Kopieren und Weitergeben.
- Analyse › Bericht: Die Auswahl der Ansicht ist klar als «Ansicht» abgesetzt statt einer zweiten Reiterleiste.

## 1.83.0

- **Rechnungen am richtigen Tag zahlen:** Die App liest die Fälligkeit auch aus dem Text («zahlbar bis 20.01.», «innert 30 Tagen», «30 Tage netto»). Bei jeder offenen Rechnung steht, wann du sie am besten zahlst: am letzten Lohntag vor der Fälligkeit – sonst spätestens 2 Tage vorher (nie am Wochenende). Kommende Zahlungen und «Bis zum Lohn» rechnen mit diesem Tag.
- **Rechnungen und Abos im Budget, nicht als Buchung:** Eine Rechnung zählt im Monat ihrer Fälligkeit ins Budget ihrer Kategorie, ein Abo ab dem ersten erkannten Monat – auch rückwirkend. Ergänzt wird nur, was das Budget noch nicht deckt; nichts zählt doppelt. Rechnungen für Jahreskosten kommen aus der Rückstellung.
- **Abos sicher erkennen:** YouTube Premium, Spotify, Bumble, Netflix, Apple, Google, Disney+ und viele mehr werden auch in langen Bank-Texten erkannt («KAUF/ONLINE SHOPPING … KARTEN NR. …»), auch bei schwankenden Beträgen (Fremdwährung) und wöchentlicher Abrechnung. Geprüft wird über mehrere Monate; die Glocke meldet neue Abos, unter Abos › «Automatisch erkennen» übernimmst du sie. Pro Abo wählbar, in welches Budget es zählt.
- **Lohntag mit Überblick:** «Bis zum nächsten Lohn» (Startseite, Kommende Zahlungen, Rechnungen) zeigt, was bis zum nächsten Lohn zu zahlen ist, wie viel fürs **Essen fest reserviert** ist (nach Budget oder deinen Einkäufen der letzten 3 Monate), was du vorsorgst und was danach frei bleibt.
- **Essen hat Vorrang:** Reicht das Geld nicht, sagt die App, welche Rechnungen bis nach dem Lohn warten können und wo du bei der Vorsorge kürzen kannst – damit immer Geld fürs Essen da ist.

## 1.82.0

- **Budget aus Excel – alles automatisch:** Planung über den Plus-Knopf («Budget aus Excel hochladen») oder auf der Budget-Seite hochladen, am PC auch einfach ins Fenster ziehen. Neben .xlsx gehen auch .xlsm und .csv.
- Die App erkennt viele Aufbauten selbst: Monate als Spalten oder als Zeilen, Monatsnamen mit Jahr («Januar 2027», «Jan 27», «01.2027»), echte Datumszellen, Abschnitte wie «Fixkosten» oder «Sparen» als Gruppe, Tabellen mit nur einem Betrag pro Monat oder pro Jahr, Beträge wie «1'250.–» und negative Ausgaben.
- **Zuordnung ohne Nachfragen:** Lohn wird Einkommen, Nebenjob, Vermietung oder Zulagen werden Nebeneinkommen. Positionen gehen zur passenden Kategorie; neue Kategorien bekommen gleich Gruppe und Muss · Brauch · Will. Summen- und Kontrollzeilen werden ausgelassen. Vor dem Speichern zeigt die App, was sie erkannt hat – ändern ist möglich, die Wahl wird fürs nächste Mal gemerkt.
- **Danach automatisch verknüpft:** Wallet-Kategorien zählen ins passende Budget (z. B. Groceries → Lebensmittel), Spar-Kategorien bekommen ihr Konto (Säule 3a, Sparkonto, Depot), geplante Kontostände werden übernommen und der Geldfluss abgeglichen. Am Schluss eine Übersicht, «Rückgängig» stellt alles zurück.
- **Berater › Frag die App: «Kann ich … ausgeben?»** Zum Beispiel «Kann ich heute 200 Franken für eine Dummheit ausgeben?», «Liegen am Samstag 120 Fr. fürs Restaurant drin?» oder «Kann ich im März CHF 900 für Ferien ausgeben?». Die App prüft Gönn-Topf, Budget der Kategorie, was im Monat übrig bleibt, das Geld auf den Zahlungskonten bis zum nächsten Lohn sowie Kreditkarte und Reserve – und antwortet mit Ja, Ja aber, Besser nicht oder Nein, mit Begründung und wann es drinliegt. Gerechnet wird nur auf dem Gerät.

## 1.81.0

- **Muster aus deinem Verhalten:** Die App schaut, wie du beim gleichen Händler je nach Betrag zuordnest. Beispiel: Migrolino unter CHF 40 meist «Essen & Trinken», darüber «Tanken». Neue Buchungen werden danach zugeordnet.
- Tankstellen-Shops (Migrolino, Coop Pronto, avec, Shell, BP, Agrola …) werden gemeinsam ausgewertet – so ist auch ein neuer Shop gleich richtig zugeordnet.
- Ein Muster gilt erst ab 4 eigenen Zuordnungen und wenn mindestens 85 % dazu passen. Korrekturen fliessen sofort ein und gelten nur für den passenden Betragsbereich.
- «Bitte prüfen» meldet keine Buchung mehr, die zum Muster passt, dafür solche, die ihm widersprechen.
- Übersicht unter Kategorien & Regeln › Zuordnen › «Erkannte Muster aus deinem Verhalten»: mit einem Tipp als eigene Regel speichern (Text und Betrag von/bis) oder frühere automatische Zuordnungen korrigieren.

## 1.80.0

- **Lernt aus deinen Korrekturen:** Änderst du eine automatisch zugeordnete Kategorie, gilt deine Wahl ab sofort für diesen Händler. Andere automatisch falsch zugeordnete Buchungen beim gleichen Händler werden gleich mitkorrigiert – nie solche, die du selbst gesetzt hast.
- **Wiederkehrende Fehler erkannt:** Liegt eine Quelle (z. B. «bekannter Händler») zweimal mit derselben Kategorie falsch, setzt die App sie nicht mehr selbst, sondern schlägt sie nur noch vor. Übersicht unter Kategorien & Regeln › Zuordnen › «Aus deinen Korrekturen gelernt», mit «Vergessen».
- **PC merken:** Nach dem Scannen des QR-Codes fragt der PC «Diesen PC merken?». Mit einer eigenen PC-PIN bleibt er dauerhaft verbunden, kein täglicher QR-Code mehr; danach auch mit Windows Hello. Abmelden am PC unter Einstellungen oder – mit Geräte-Abgleich – am Handy unter Geräte verbinden › «Gemerkte PCs».
- **Nur deutsche Begriffe**, auch in Eingabefeldern, Hinweisen und Knöpfen (z. B. Zugangsschlüssel statt Token, «Verstanden» statt «OK»).

## 1.79.6

- **Ein Update löscht deine Daten nicht mehr:** Jede Änderung wird zusätzlich als verschlüsselte Datei in einem geschützten Ordner der App gespeichert, den nur diese App lesen kann und der bei Updates erhalten bleibt. Fehlen die Daten nach einem Update oder sind sie älter, holt die App sie beim Start automatisch zurück. Danach wie gewohnt mit Finger oder PIN entsperren.
- Dazu eine Tageskopie der letzten 14 Tage, unter Einstellungen › Daten & Sicherheit › «Tresor auf dem Handy» mit «Zurückholen».
- Ist der App-Speicher voll, wird trotzdem vollständig in die Datei gespeichert.
- «Alle Daten löschen» löscht auch den Tresor. Beim Deinstallieren löscht Android ihn – dafür bleibt «Sicherung speichern».

## 1.79.5

- **Wichtige Korrektur – App startet nach dem Update wieder:** Vor jedem Update legt die App eine Kopie deiner Daten an. Mit vielen Buchungen passte sie nicht mehr in den Speicher der App, und der Start brach ab (leere Seite). Jetzt wird die Kopie übersprungen, wenn der Platz nicht reicht.
- **Daten brauchen viel weniger Platz:** Sie werden vor dem Verschlüsseln gepackt, meist 5- bis 10-mal kleiner. Ältere Stände und Sicherungen lassen sich weiterhin öffnen.
- Wird der Speicher trotzdem knapp, räumt die App zuerst Entbehrliches weg. Klappt das Speichern nicht, meldet sie es deutlich, statt still nichts mehr zu speichern.

## 1.79.4

- **QR-Code scannen öffnet die Kamera wieder** (PC verbinden, weiteres Handy verbinden): Beim Nachfragen nach der Kamera-Erlaubnis schloss die App das Scan-Fenster und sperrte sich. Jetzt bleibt es offen, bis du die Erlaubnis gegeben hast.
- **Texte sauber dargestellt:** Lange Texte neben Knöpfen standen auf dem Handy teils mit einem Wort pro Zeile (z. B. «Übersicht, Planen und Geldfluss verbinden», Budget-Vorschlag, Reserve-Hinweis). Jetzt rutschen die Knöpfe darunter.
- Einleitungen oben auf den Seiten werden ganz gezeigt statt mitten im Satz mit «…» abgeschnitten.
- «Noch keine Sicherung» steht nur noch auf der Startseite, nicht mehr auf jeder Seite.
- Steuern, Geldfluss und weitere Seiten zeigen oben den richtigen Titel (vorher teils «Automatische Regeln»). Steuern gehört in der Unterleiste zu «Budget».
- Meldungen erscheinen nicht mehr über dem Plus-Knopf. «1 Wunsch» statt «1 Wünsche».

## 1.79.3

- **Wichtige Korrektur – App startet wieder:** Seit 1.77.2 brach die App beim Start auf dem Handy ab: Die Seite unter der Kopfleiste blieb leer, viele Funktionen fehlten, und «Mit Google anmelden» konnte nicht funktionieren. Ursache war eine falsch angebundene Android-Funktion. Behoben.
- Der Geräteschlüssel aus dem Sicherheitschip wird jetzt zuverlässig verwendet.

## 1.79.2

- **Keine leere Seite mehr beim Öffnen:** Bricht der Aufbau einer Seite ab, zeigt die App jetzt, was passiert ist – mit «Nochmals versuchen», «Zur Startseite» und «Bericht kopieren». Vorher blieb unter der Kopfleiste alles leer, und die App musste neu gestartet werden.
- Der Bericht enthält nur Fehlermeldungen, keine Finanzdaten.

## 1.79.1

- **Google-Abgleich: «Einstellungen prüfen»** im Einrichten-Fenster und im Fehlerbericht. Ein Tipp prüft direkt bei Google, ob Projekt-ID und API-Schlüssel zusammengehören, ob die Google-Anmeldung im Projekt eingeschaltet ist, ob die eingetragene Web Client ID stimmt, ob die Datenbank besteht und gesperrt ist, und ob Play-Dienste und Signatur der App passen.
- Ist die Web Client ID falsch, zeigt die App die richtige und übernimmt sie mit einem Tipp. Gesendet werden nur die drei Einstellungen, keine Anmelde- und keine Finanzdaten.

## 1.79.0

- **Neu: Seite «Steuern»** (Menü › Geld planen): schätzt deine Steuern für das ganze Jahr, aufgeteilt in **Direkte Bundessteuer, Kantonssteuer, Gemeindesteuer** und Kirchensteuer – dazu den Betrag, den du pro Monat zurücklegen solltest.
  - **Persönliche Angaben:** Wohnort (alle Aargauer Gemeinden mit ihrem Steuerfuss 2026), Zivilstand (ledig, verheiratet, alleinerziehend), Kinder, Konfession – bei Ehepaaren für beide.
  - **Einkommen:** Nettolohn laut Lohnausweis, Lohn Partner/in, Nebenerwerb, übrige Einkünfte. Vorschlag aus dem Einkommen in deinem Budget.
  - **Abzüge:** Arbeitsweg, auswärtige Verpflegung, Säule 3a, Einkauf Pensionskasse, Weiterbildung, Krankheitskosten, Spenden, Schuldzinsen, Kinderbetreuung, Alimente. Vorschläge aus deinen Buchungen; Pauschalen, Zweiverdiener-, Kinder- und Sozialabzüge rechnet die App selbst.
  - **Vermögenssteuer** aus deinen Kontoständen (ohne Säule 3a).
  - «So wird gerechnet» zeigt Schritt für Schritt Einkommen, Abzüge, steuerbares Einkommen und Steuerfüsse für Bund und Kanton.
  - «Als Rückstellung in «Mein Plan» übernehmen» setzt die Schätzung beim Schritt «Steuern zurücklegen».
- Grundlage: Tarife und Abzüge der direkten Bundessteuer 2026 und Einkommenssteuertarif Kanton Aargau (Kanton 103 %). Der neue Aargauer Tarif ab 2027 ist noch nicht eingerechnet. Gerechnet wird nur auf dem Gerät; Schätzung ohne Gewähr.

## 1.78.0

- **Google-Anmeldung mit zweitem Weg:** Zeigt die Kontoauswahl von Android nach einigen Sekunden kein Fenster (z. B. auf Samsung-Handys) oder meldet sie einen Fehler, öffnet die App automatisch das Anmeldefenster direkt über die Google-Play-Dienste.
- **Selbsttest vor der Anmeldung:** Die App prüft, ob die Google-Play-Dienste bereit sind und ob ihre Signatur mit dem Eintrag bei Google übereinstimmt.
- **Bericht bei Problemen:** Klappt die Anmeldung nicht, erscheint sofort ein Fenster mit allen Schritten, einem Hinweis zur Ursache, «Bericht kopieren» und «Nochmals über Play-Dienste». Der Bericht enthält keine Anmeldedaten und keine Finanzdaten.

## 1.77.2

- **Google-Anmeldung nachvollziehbar:** Unter Einstellungen › Daten & Sicherheit › Geräte-Abgleich steht jetzt «Letzter Google-Versuch» mit jedem Schritt und Uhrzeit – auch die genaue Meldung von Android, falls etwas nicht klappt. Antwortet Google nicht innert 60 Sekunden, sagt die App das.
- Es werden dabei keine Anmeldedaten gespeichert, nur Schritte und Fehlermeldungen auf diesem Gerät.

## 1.77.1

- **Korrektur «Mit Google anmelden»:** Die App sperrte sich beim Öffnen der Google-Kontoauswahl selbst, das konnte das Google-Fenster sofort wieder schliessen. Während der Anmeldung bleibt die App jetzt entsperrt, und die Kontoauswahl wird von Android direkt gestartet.
- Bricht die Anmeldung ab, sagt die App jetzt deutlich, was passiert ist.

## 1.77.0

- **«Mit Google anmelden» jetzt direkt in der App:** Android zeigt die eigene Google-Kontoauswahl – kein Browser, keine Webseite dazwischen. Google gibt die Anmeldung nur an diese App (erkannt an Paketname und Signatur).
- Chrome hatte die bisherige Rückkehr über die Webseite als «Gefährliche Website» gewarnt. Dieser Weg ist ganz entfernt; die Webseite nimmt keine Anmeldedaten mehr entgegen.
- Den Abgleich mit Google richtest du auf dem Handy ein. Der PC verbindet sich danach wie gewohnt per QR-Code.

## 1.76.0

- **Google-Abgleich nur für dich:** Nach der Google-Anmeldung zeigt die App die Firestore-Regeln mit deiner eigenen Benutzer-ID zum Kopieren. Danach kann niemand sonst etwas in deinem Firebase-Projekt lesen oder ablegen – auch nicht mit einem anderen Google-Konto. Bis das erledigt ist, erinnert die Karte «Geräte-Abgleich» daran.
- **Gerät verloren?** Neuer Knopf in der Karte «Geräte-Abgleich»: Konto in Firebase löschen, dann «Neu mit Google anmelden». Die App legt ein neues Konto mit einem neuen Schlüssel an; der Zugang des verlorenen Geräts ist damit wertlos. Wird das alte Konto nicht vorher gelöscht, bricht die App mit einem Hinweis ab.

## 1.75.0

- Geräte-Abgleich neu auch «Mit Google anmelden»: kein GitHub-Repository und kein Zugangsschlüssel mehr nötig.
- Ablage in deinem eigenen, kostenlosen Firebase-Projekt (Firestore, Standort Zürich). Inhalt bleibt Ende-zu-Ende verschlüsselt (gzip + AES-256-GCM); der Schlüssel liegt nur auf deinen Geräten, Google sieht nur unlesbare Daten.
- Zugriffsregeln: nur dein Google-Konto darf sein eigenes Fach lesen und schreiben. Keine Google-Bibliothek in der App, nur die offiziellen REST-Schnittstellen.
- Weitere Handys und der PC verbinden sich wie bisher per QR-Code – ohne erneute Anmeldung.
- Geführte Einrichtung mit Schritt-für-Schritt-Anleitung in der App. GitHub-Abgleich bleibt als Alternative.

## 1.74.0
- **Nichts geht mehr verloren, wenn du am PC arbeitest.** Bisher blieben Änderungen am PC ohne Geräte-Abgleich nur bis 23:59 und wurden danach still gelöscht – z. B. Geldfluss, Gruppen oder Budget.
  - **Deutlicher Hinweis am PC:** «Änderungen nur auf diesem PC – noch nicht auf dem Handy gesichert», solange etwas nicht übertragen ist. Ab 22:00 eine Erinnerung, beim Schliessen des Fensters eine Rückfrage.
  - **«Aufs Handy übertragen»:** Der PC zeigt einen QR-Code, das Handy scannt ihn (Einstellungen › Geräte verbinden › «QR-Code scannen» oder mit der Kamera) und bestätigt mit dem Finger. Der PC zeigt die Prüfzeichen des Handys, ein Klick auf «Ja – senden» – fertig. Das Handy übernimmt deine PC-Änderungen; was du in der Zwischenzeit auf dem Handy geändert hast, bleibt erhalten. Verschlüsselt nur für genau dieses Handy.
  - **Nach Mitternacht wird nichts Ungesichertes mehr gelöscht:** Der PC zeigt dann nur «Deine PC-Änderungen sind noch da» mit «Aufs Handy übertragen» oder «Verwerfen». Nach 7 Tagen wird die Kopie gelöscht.
- **Geräte-Abgleich einrichten mit Anleitung:** Im Fenster stehen jetzt die drei Schritte mit Links – privates Repository «finanzen-daten» anlegen, Zugangsschlüssel nur für dieses Repository mit «Contents: Read and write». Danach wird jede Änderung auf PC und Handy innert Sekunden verschlüsselt gesichert.
- Nach dem Einrichten wird der Verbindungscode nicht mehr als Text angezeigt; weitere Geräte verbindest du per QR-Code unter «Geräte verbinden».

## 1.73.0
- **Weiteres Handy verbinden – dauerhaft, ohne Konto:** Ein zweites (oder drittes) Android-Handy lässt sich mit deinem bisherigen verbinden. Danach sind alle auf dem gleichen Stand.
  - **Neues Handy:** Finanzen-App installieren und öffnen, «Mit meinem anderen Handy verbinden» tippen – ein QR-Code mit vier Prüfzeichen erscheint.
  - **Bisheriges Handy:** Menü › Einstellungen › **Geräte verbinden** › «QR-Code am neuen Handy scannen» (oder mit der gewöhnlichen Kamera scannen) und mit dem Finger bestätigen. Im Fingerabdruck-Fenster stehen dieselben Prüfzeichen.
  - Das neue Handy legt gleich seine eigene PIN fest und öffnet danach mit deinem Finger. Vorher wird dort nichts gespeichert – auch nicht kurz unverschlüsselt.
  - **Sicher:** Der Zugang zum Geräte-Abgleich und deine Daten werden nur für genau dieses neue Handy verschlüsselt (Einmal-Schlüssel, AES-256) – gleiches Verfahren wie beim PC, aber dauerhaft statt bis 23:59.
  - Mit Geräte-Abgleich sind Änderungen innert Sekunden auf allen Handys. Ohne Abgleich bekommt das neue Handy eine Kopie; Buchungen kommen dann über Wallet auf beide, Budget-Änderungen nicht.
  - Neue Buchungen trägt nur das Handy in Wallet ein, auf dem du sie erfasst hast – nichts entsteht doppelt.
- «PC verbinden» heisst jetzt «Geräte verbinden» und enthält beides: weiteres Handy und PC.

## 1.72.0
- **Kategorien prüfen** (Kategorien & Regeln › Zuordnen, Hinweis auch bei den Buchungen und in der Kategorie-Übersicht): Die App prüft jede Buchung der letzten 24 Monate, ob die Kategorie wirklich passt – mit Grund und Vorschlag, «Ändern» oder «Stimmt so».
  - **Krankenkasse nur für Prämien:** Kostenbeteiligung, Franchise, Selbstbehalt und Rückerstattungen der Krankenkasse sowie Arzt, Apotheke und Spital gehören zu den Gesundheitskosten. Weicht ein Betrag deutlich von deiner üblichen Prämie ab, wird er zum Prüfen gezeigt. Prämienverbilligung bleibt bei der Krankenkasse.
  - Zahlungen an eine Krankenkasse unter einer anderen Kategorie werden zur Krankenkasse vorgeschlagen; Buchungen ohne Krankenkasse im Text (z. B. ein Einkauf) zur passenden Kategorie.
  - Bekannte Schweizer Händler und Dienste in einer unpassenden Kategorie (z. B. Swisscom unter Restaurant). Deine eigene Gewohnheit beim Händler hat Vorrang.
  - Grundlage: Verzeichnis der zugelassenen Krankenversicherer des BAG (2026, inkl. Marken wie Arcosana, Intras, Avenir, Vivao) und bekannte Schweizer Händler. Geprüft wird nur auf dem Gerät – deine Buchungen gehen nicht ins Internet.
- **Planen:** Ein Betrag direkt im Feld gilt für den gezeigten Monat. Danach fragt eine Meldung «Auch ab … für alle folgenden» – ein Tipp übernimmt ihn für alle folgenden Monate.
- Überall gleich vorgewählt: «nur dieser Monat» (Draht, Kästchen, Planen).
- **Geldfluss übersichtlicher:** Der Plan steht gleich unter der Werkzeugleiste; «Ausgleich nötig» und «Optimieren» stehen darunter. Abweichungen der Abstimmung sind aufklappbar.
- Abstimmung: Eine Kategorie ohne Budget im Monat zählt nicht mehr als Abweichung – Abstimmung und Prüfzeile im Geldfluss sagen dasselbe.
- «1 Wünsche» heisst jetzt «1 Wunsch».

## 1.71.0
- **Monate gezielt ändern – nichts mehr überall gleichzeitig.**
  - **Draht im Geldfluss:** Nach dem Betrag wählst du den **Monat** und **Gilt für**: «nur März 2027», «ab März 2027 und alle folgenden Monate» oder «ganzes Jahr 2027». Frühere Monate bleiben, wie sie waren. Das geht bei jeder Art – fest, Rest, deckt das Budget, aus Budget-Kategorien, Prozent. Ein leerer Betrag heisst: ab hier wieder automatisch.
  - **Einzelne Monate:** Unter dem Betrag stehen alle 12 Monate des Jahres zum direkten Eintragen, mit ‹ › zum Blättern ins nächste Jahr. Jeder Eintrag gilt nur für seinen Monat; leer = automatisch.
  - **Kästchen › Budget ändern:** gleiche Auswahl (Monat, nur dieser Monat · ab diesem Monat · ganzes Jahr) und darunter die 12 Monate pro Kategorie. Vorgewählt ist neu «nur dieser Monat».
  - **Budget › Planen:** Im Fenster einer Kategorie neu «Einzelne Monate eintragen».
- Fester Betrag eines Drahts ändert nicht mehr rückwirkend vergangene Monate.

## 1.70.0
- **Geldfluss aus dem Budget aufbauen** (Geldfluss › Mehr › «Aus dem Budget aufbauen»): Der Geldfluss wird genau wie deine Budgettabelle aufgebaut.
  - **Übergeordnet:** Einkommen aufs Hauptkonto (z. B. PostFinance Privatkonto); was nicht zugewiesen ist, bleibt dort als Restbetrag.
  - **Fixe Ausgaben, Persönliche Ausgaben, Sparen / Anlagen:** jede Budget-Zeile ein eigenes Kästchen in der Reihenfolge der Tabelle, in farbigen Gruppen untereinander. Sparen geht als Übertrag aufs passende Konto (Sparkonto, Depot, Säule 3a); hat ein Sparziel wie «Eigenheim» kein eigenes Konto, wird es ein Topf auf dem Sparkonto.
  - **Werte stimmen:** Oben steht für jeden Monat «Stimmt mit dem Budget» mit Fixen Ausgaben, Persönlichen Ausgaben, Sparen / Anlagen und Restbetrag (nicht zugewiesen) – oder genau, was abweicht. Was du effektiv ausgegeben hast (Wallet, Bankdateien), steht wie bisher in jedem Kästchen.
  - Der bisherige Geldfluss lässt sich unter «Mehr» wiederherstellen. Dein Budget bleibt unverändert.
- **Unregelmässige Ausgaben (bekannt) = deine Wünsche:** Im Kästchen stehen die eingeplanten Wünsche. «Wünsche einplanen» legt pro Wunsch den Monat fest; das Budget dieser Zeile wird in jedem Monat auf die Summe gesetzt (auf 10 Franken). «Unregelmässige Ausgaben (unbekannt)» ist als Puffer für Unvorhergesehenes markiert.
- Lange Ausgaben-Gruppen werden beim Anordnen in mehrere Spalten umgebrochen.
- «Abos (über Kreditkarte)» zählt nicht mehr als Schuld, sondern zu den Persönlichen Ausgaben.

## 1.69.0
- **Geldfluss: Gruppen.** Ein Gruppenkasten ist ein farbiger Rahmen hinter zusammengehörigen Kästchen – mit Name und wie viel pro Monat hinein- oder hinausfliesst.
  - **Immer vorgebaut:** Einkommen · Zahlungskonten · Sparen & Anlagen · Fixe Ausgaben · Persönliche Ausgaben – wie in der Budgettabelle. Neue Kästchen kommen von selbst in die passende Gruppe (z. B. Miete, Krankenkasse und Steuern zu den Fixen Ausgaben, Lebensmittel und Abos zu den Persönlichen).
  - **Eigene Gruppen:** «+ Hinzufügen › Gruppe», z. B. «Wohnen» oder «Auto» – Name, Farbe und Kästchen wählen.
  - **Bedienen:** am Kopf ziehen = ganze Gruppe verschieben · antippen = umbenennen, Farbe, Kästchen wählen, auflösen · ein Kästchen in einen anderen Rahmen ziehen = umteilen.
  - **«Anordnen» ordnet nach Gruppen:** jede Gruppe als eigener Block, Blöcke in Flussrichtung, innerhalb so sortiert, dass sich Drähte möglichst wenig kreuzen. Deine Anordnung bleibt sonst, wie sie ist; neue Kästchen kommen unten in ihre Gruppe, die Gruppen darunter rücken nach. Wird ein Kästchen höher, rutscht das darunter nach, statt es zu überdecken.
  - Unter «Mehr»: Gruppen neu vorschlagen, Gruppen ausblenden.
- **Seite aufgeräumt:** eine Werkzeugleiste mit Fluss-Assistent, Muster erkennen, «+ Hinzufügen» (Kästchen, Kasten zum Zurücklegen, Empfänger, Gruppe), Anordnen, Einpassen und «Mehr». Die Legende liegt aufklappbar in der Fläche, die Liste aller Verbindungen ist eingeklappt – so bleibt mehr Platz für den Plan.
- **Schätzen auch für einzelne Kategorien:** Unter «Budget» eine Kategorie antippen › «Schätzen – aus Vorjahren, Jahres- und Monatskosten», ebenso in der Kategorie-Übersicht.
- Menü links: lange Namen wie «Kommende Zahlungen» werden nicht mehr abgeschnitten.

## 1.68.0
- **Kasten schätzen:** Tippst du im Geldfluss auf einen Kasten (Ausgaben, Empfänger, Sammel-Kasten oder Konto), steht neu «Schätzen – aus Vorjahren, Jahres- und Monatskosten». Für jede Kategorie im Kasten siehst du:
  - was du in den Vorjahren bezahlt hast (bis 3 Jahre zurück) und in den letzten 12 Monaten,
  - bekannte **Jahreskosten** (z. B. Gemeindesteuer, ÷ 12) und **Monatskosten** (Daueraufträge, Abos),
  - in welchen Monaten Einmaliges bezahlt wurde (z. B. Steuern im März und September).
  - Daraus eine **Schätzung pro Monat**, auf 10 Franken gerundet: bekannte Preise zuerst, bei Steuern und Jahresrechnungen der höhere Wert aus Vorjahr und letzten 12 Monaten, sonst der Schnitt. Kosten, die erst im Lauf des Vorjahres begonnen haben, werden nur über die Monate seit Beginn gerechnet.
  - Jede Grundlage (Vorjahr, Schnitt der Vorjahre, letzte 12 Monate, Jahres- & Monatskosten) lässt sich mit einem Tipp übernehmen oder selbst überschreiben. Ein leeres Feld lässt das Budget, wie es ist.
- «Schätzung übernehmen» setzt das Budget ab dem gewählten Monat (vorgewählt Januar 2027); Planen, Übersicht und Geldfluss rechnen gleich damit.

## 1.67.1
- **Budget auf 10 Franken genau** statt auf 50: Vorschläge aus «Budget aus Zahlungen» und alle Beträge des Fluss-Assistenten werden auf 10 Franken gerundet (Säule 3a abgerundet, damit das Jahresmaximum hält).

## 1.67.0
- **Geldfluss: Die Anordnung bleibt, wie du sie gesetzt hast.** Neu angeordnet wird nur noch, wenn du «Anordnen» tippst. Kommen neue Kästchen dazu (z. B. durch «Muster erkennen», den Fluss-Assistenten oder einen Kasten), bekommen sie einen freien Platz in der passenden Spalte – alle anderen Kästchen bleiben, wo sie sind.
- **Eingang auch oben:** Liegt die Quelle über dem Ziel, kommt der Draht neu von oben ins Kästchen (kleiner Ring zeigt den Eingang). Sonst bleibt der Eingang links. Der Ausgang wählt wie bisher die Seite, die zum Ziel zeigt.
- **Fluss-Assistent: Betrag pro Draht selbst festlegen.** Für jeden Draht – z. B. «Allgemein Konto → Kreditkarte», «→ Sparkonto», «→ Säule 3a», Steuern – trägst du ein, wie viel pro Monat fliessen soll. Der Rest geht aufs Sparkonto. Das Ergebnis (schuldenfrei im …, Notgroschen voll im …, Kartenzins, Vermögen in 24 Monaten) rechnet sofort mit.
  - **Empfehlung nur, wenn du willst:** «Empfehlung zeigen» blendet bei jedem Draht den empfohlenen Betrag mit Begründung ein – einzeln oder alle übernehmen. Die drei Varianten lassen sich unter «Varianten vergleichen» weiter ansehen und in die eigene Verteilung übernehmen.
- **Gilt ab Januar 2027:** Was der Fluss-Assistent und «Budget aus Zahlungen» übernehmen, gilt ab einem wählbaren Monat – vorgewählt ist Januar 2027. Bis dahin bleiben Drähte, Budget und Abzahlbetrag der Kreditkarte wie jetzt.
- **Budget auf 50 Franken genau:** Vorschläge aus «Budget aus Zahlungen» und alle Beträge des Fluss-Assistenten werden auf 50 Franken gerundet (Säule 3a abgerundet, damit das Jahresmaximum hält).

## 1.66.0
- **Geldfluss: Drähte aus jeder Seite.** Der Eingang eines Kästchens bleibt links, der Ausgang nimmt die Seite, die zum Ziel zeigt: rechts, wenn das Ziel daneben liegt, unten, wenn es darunter liegt, oben, wenn es darüber liegt. Mehrere Drähte auf derselben Seite werden nebeneinander verteilt, und ein kleiner farbiger Punkt zeigt, wo ein Draht das Kästchen verlässt. So kreuzen sich weniger Drähte und jeder Fluss ist leichter zu verfolgen – auch beim Verschieben eines Kästchens.

## 1.65.0
- **Übersicht, Planen und Geldfluss stimmen überein.** Grundlage ist immer das Budget unter «Planen»; Übersicht und Geldfluss rechnen daraus. Oben auf allen drei Seiten steht die **Abstimmung** für den Monat: Einkommen, Budget, davon Sparen, noch nicht verteilt – und ein grünes «stimmen überein» oder jede Abweichung mit Grund. **«Alles abgleichen»** behebt sie:
  - Budget-Kategorien und Einkommen, die im Geldfluss fehlen, werden verbunden.
  - Spar-Kategorien (z. B. Säule 3a, Reserve) werden im Geldfluss zu Überträgen auf das passende Konto statt zu Ausgaben.
  - Feste Überträge aufs Spar-, Vorsorge- oder Investkonto, die im Budget fehlten, bekommen eine eigene Budget-Kategorie.
  - Die Abzahlung der Kreditkarte steht im Budget und im Geldfluss gleich – und zählt nie doppelt.
- **Budget aus deinen Zahlungen** (Knopf in der Abstimmung): schlägt für jede Kategorie einen Betrag vor – mit Begründung und Aufschlüsselung.
  - **Bekannte Preise** zuerst: Daueraufträge, Jahreskosten und Abos werden direkt übernommen (genauer als ein Schnitt).
  - Regelmässiges: Schnitt der letzten 12 Monate, die letzten 6 Monate zählen mehr.
  - Einmal oder wenige Male im Jahr, z. B. **Gemeinde-, Staats- und Bundessteuer**: Jahresbetrag geteilt durch 12, mit den Zahlungsmonaten (bei Steuern auch das Vorjahr).
  - Einkommen mit Sonderzahlungen wie dem 13. Monatslohn im gleichen Monat wie letztes Jahr.
  - Monate vor deiner ersten Buchung zählen nicht. «Alle übernehmen» oder einzeln anhaken; Planen, Übersicht und Geldfluss werden gleich nachgeführt.
- **Neu: Sammel-Kasten zum Zurücklegen** (Geldfluss › «+ Kasten», z. B. **Steuern**): ein fiktiver Kasten, kein eigenes Konto. Jeden Monat fliesst das Budget der gewählten Kategorien hinein, die Rechnungen werden daraus bezahlt – in den Monaten, in denen sie letztes Jahr fällig waren. Der Kasten zeigt Stand, nächste Zahlung und ob es reicht («fehlt im März CHF 400»). Zurücklegen zählt wie im Budget als Ausgabe, nicht als Sparen.
- **Übersichtlichere Anordnung:** Spalten mit Überschrift (Einkommen · Konten · Weitere Konten & Kästen · Ausgaben & Empfänger), Konten nach Art geordnet, Ausgaben nach dem Konto gruppiert, das sie bezahlt. Die Ansicht passt sich der Breite an, damit alles lesbar bleibt. Drähte sind beschriftet (fest, Rest, ⇆, Budget) und unter der Legende erklärt.
- **Für alle Nutzer:** Wer noch keinen Geldfluss hat, sieht in Übersicht und Planen «Übersicht, Planen und Geldfluss verbinden» – ein Tipp baut alles aus Konten, Daueraufträgen und Budget auf und gleicht ab. Funktioniert auch mit nur einem Konto, ohne Kreditkarte, ohne Säule 3a und ohne Buchungen.

## 1.64.0
- **Planen und Geldfluss sind verbunden – in beide Richtungen:**
  - Änderst du unter «Budget › Planen» einen Betrag oder das Einkommen, rechnet der Geldfluss sofort mit. Die geplanten Überträge (Prognose, «Kommende Zahlungen») werden gleich nachgeführt – auch auf dem Handy.
  - Unter «Budget › Planen» steht neu oben **«Überträge laut Geldfluss»**: alle Überträge zwischen deinen Konten mit Betrag für den gewählten Monat, dazu der Abzahlbetrag der Kreditkarte. Feste Beträge und Prozente änderst du direkt dort – nur für diesen Monat oder ab diesem Monat. Der Geldfluss übernimmt es sofort.
  - Ein geplanter Übertrag aus dem Geldfluss unter «Kommende Zahlungen» öffnet beim Antippen den passenden Draht statt einer Kopie, die überschrieben würde.
- **Neu: Fluss-Assistent** (im Geldfluss und unter Planen). Ein kleiner Assistent, der nur auf dem Gerät rechnet:
  - Er nimmt dein Einkommen und dein Budget für Grundbedarf, Fixkosten, Wünsche und Freizeit – das bleibt gleich – und verteilt, was übrig ist, auf Kreditkarte, Notgroschen (3 Monatsausgaben), Steuern, Säule 3a und Sparkonto.
  - Drei Varianten: **Schulden zuerst**, **Ausgewogen**, **Steuern sparen** – jede Monat für Monat über 24 Monate durchgerechnet, mit Kartenzins, Zins auf dem Sparkonto, 3a-Maximum pro Jahr und geschätzter Steuerersparnis. Wird Geld frei (Karte bezahlt, Notgroschen voll), fliesst es automatisch zum nächsten Ziel.
  - Vergleich mit heute: wann die Karte schuldenfrei ist, wann der Notgroschen voll ist, wie viel Zins du zahlst und um wie viel dein Vermögen wächst. Die beste Variante ist markiert und begründet.
  - «Übernehmen» stellt Geldfluss, Abzahlbetrag und die passenden Budget-Kategorien (z. B. Säule 3a, Sparen, Steuern) Monat für Monat ein. Die App bucht nichts selbst.

## 1.63.1
- **Kreditkarte abzahlen – direkt bei der Karte:** Unter Kontoangaben der Kreditkarte steht neu zuoberst «Abzahlen pro Monat». Beim Eintippen siehst du sofort, wann die Karte schuldenfrei ist und wie viel Zins bis dahin noch anfällt. Es ist derselbe Betrag wie in «Mein Plan».
- **Im Geldfluss eingerechnet:** Auf dem Draht zur Karte fliesst jeden Monat zusätzlich der Abzahlbetrag (z. B. «870 · davon 300 Abzahlung»), bis die Schuld weg ist – im letzten Monat nur noch der Rest, danach nur noch, was du neu mit der Karte zahlst. Die geplanten Überträge für Prognose und «Kommende Zahlungen» rechnen damit.
- Im Kästchen der Karte stehen Schuld und «frei im …». Auf der Seite Konten zeigt die Karte «Kreditkarten & Kredite» den Abzahlplan oder einen Hinweis, wenn noch keiner festgelegt ist.
- **Optimieren:** Kartenschuld ohne Abzahlplan erscheint zuoberst, mit «Abzahlbetrag festlegen».

## 1.63.0
- **Kontoarten mit eigenen Angaben:** Jedes Konto hat je nach Art eigene Felder (Konto antippen › «Kontoangaben», oder Seite Konten › Kontoangaben):
  - Gewöhnliche Konten: Bank, Zins, Kontoführung, wie viel immer drauf bleiben soll, wofür.
  - Sparkonten: Zins, Zinsstufe («Zins gilt bis CHF …» und Zins darüber), Bezug ohne Kündigung, Kündigungsfrist, Ziel.
  - Haushaltkonten: gemeinsames Konto und dein Anteil, Puffer, wofür (z. B. Hypothek, Nebenkosten).
  - Investkonten: Depotgebühr, Produktkosten (TER), Gebühr pro Kauf, erwartete Rendite.
  - Langfristige Konten: Art (Säule 3a Konto oder Wertschriften, Freizügigkeit, Pensionskasse), Zins bzw. Rendite, Kosten, gebunden bis.
  - Kreditkarten und Kredite wie bisher.
- **Jede Kontoart sieht im Geldfluss anders aus:** eigene Farbe, eigenes Symbol und eigene Form (Sparkonto rund, Karte gestreift, Vorsorge doppelt umrandet), dazu die wichtigsten Angaben wie Zins, Ziel oder «gebunden». Eine Legende oben erklärt die Arten.
- **Empfänger ausserhalb deiner Konten:** Geld, das deine Konten verlässt, geht an einen Empfänger: Hypothek (Bank), Vermieter, Krankenkasse, Versicherung, Steuern, Energie, Telefon & Internet, Abo, Person. Empfänger gehören nicht dir und sind gestrichelt dargestellt. Sie haben Vertragsangaben (Zins, offene Schuld, läuft bis, Kündigungsfrist) und den Betrag aus ihren Budget-Kategorien oder aus Abos. Neu über «+ Empfänger»; «Muster erkennen» schlägt sie aus deinem Budget und deinen Abos vor.
- **Ganzer Plan im Geldfluss:** Oben steht, wie viel vom Budget im Geldfluss verbunden ist (z. B. «Plan im Geldfluss: 92 %») und was noch fehlt – Budget-Kategorien, Daueraufträge, Einkommen, Konten. «Alles verbinden» übernimmt es mit einem Tipp.
- **Budget direkt im Geldfluss ändern:** Ausgaben-Kästchen oder Empfänger antippen › «Budget ändern» – für einen Monat oder ab diesem Monat.
- **Optimieren:** Hinweise aus deinen Zahlen und Kontoangaben, nach möglichem Gewinn sortiert – zu viel Geld auf dem Alltagskonto, besserer Zins auf einem anderen Sparkonto, Zinsstufe überschritten, teure Kartenschuld neben Erspartem, Konto- und Anlagekosten, Säule 3a bis 31.12., jeden Monat unverteiltes Geld (mit «Rest-Draht anlegen»), Hypothekarzins und auslaufende Verträge, Abokosten. Mit einem Tipp einplanen oder für 60 Tage ausblenden. Die App bucht nichts selbst.
- Übersicht und Planen zeigen bei Kategorien auch den Empfänger, z. B. «↳ Haushaltkonto → Hypothek».

## 1.62.0
- **Geldfluss: Muster erkennen.** Ein kleiner Assistent wertet deine Buchungen der letzten 12 Monate aus – nur auf dem Gerät – und schlägt vor, wie dein Geld tatsächlich fliesst. Übernommen wird nur, was du anhakst:
  - **Überträge zwischen Konten:** fester Betrag (z. B. «Allgemein → Haushaltkonto: fest CHF 1'950, 12 von 12 Monaten»), **Prozent vom Lohn** (wenn der Betrag mit dem Lohn schwankt), **nur in bestimmten Monaten** (z. B. Säule 3a im Dezember) oder «deckt, was weitergeht» bei Karten- und Durchlaufkonten.
  - **Wer bezahlt was:** erkennt, welches Konto welche Ausgaben bezahlt – z. B. «Hypothek» und «Gas & Strom» vom Haushaltkonto – und hängt sie dort an. Wird ein Bereich teilweise mit der Kreditkarte bezahlt, entsteht ein Draht mit dem passenden Prozentanteil.
  - **Sparen:** Budget-Kategorien wie «Säule 3a» oder «Sparen» werden mit dem passenden Konto verbunden und zählen als gespart (Sparquote).
  - **Aufräumen:** Verbindungen, die in deinen Buchungen nie vorkommen, und leere Kästchen.
- **Rolle jedes Kontos** im Kästchen: «Durchlauf» (Geld geht weiter, z. B. Haushaltkonto), «sammelt», «wird aufgebraucht» oder «Karte».
- **Neue Art für Drähte: Prozent** – vom Zufluss des Kontos, vom ganzen Einkommen oder vom Bedarf des Ziels.
- **Anordnen:** ordnet alle Kästchen in Flussrichtung – Einkommen links, dann die Konten Stufe für Stufe, Ausgaben rechts.
- Der Geldfluss nutzt am PC die ganze Fensterbreite.
- **Übersicht und Planen zeigen die Verbindungen:** Bei jeder Kategorie steht, von welchem Konto sie laut Geldfluss bezahlt wird (z. B. «↳ Haushaltkonto», «↳ Kreditkarte») bzw. auf welches Konto gespart wird («→ Säule 3a»). Antippen öffnet den Geldfluss.

## 1.61.0
- **Neu: Geldfluss-Plan** (Budget › Geldfluss, in der PC-Version): Zeichne wie in Grasshopper mit Kästchen und Drähten, wie dein Geld fliesst.
  - **Kästchen:** Einkommen (Lohn, Nebeneinkommen), deine Konten, **Töpfe** auf einem Konto (z. B. Eigenheim, Auto, Ferien – mit Stand und Ziel: «Ziel 80'000 erreicht im …») und Ausgaben-Bereiche (Grundbedürfnisse, Fixkosten, Sparen & Vorsorge, Persönliche Wünsche, Freizeit) oder einzelne Budget-Kategorien.
  - **Verbinden:** vom Punkt rechts eines Kästchens zum Punkt links eines anderen ziehen. Auf jedem Draht steht der Betrag pro Monat: fester Betrag, «Rest», «deckt das Budget» bzw. was das Zielkonto weitergibt (z. B. Kreditkarte) oder direkt aus Budget-Kategorien. Jeder Monat kann einen eigenen Betrag haben. Dicke Drähte = viel Geld.
  - **Aus der aktuellen Logik aufgebaut:** Ein Tipp baut den Plan aus deinen Konten, Daueraufträgen und dem Budget auf (Lohn → Privatkonto → Sparkonto, Kreditkarte, Ausgaben). Danach frei anpassen.
  - **Plan und effektiv:** Echte Überträge, Lohneingänge und Ausgaben werden den Drähten zugeordnet – grün ✓, «kommt noch», orange «fehlt», rot «über Budget».
  - **Ausgleich:** Fehlt Geld (z. B. CHF 400 statt 600 aufs Sparkonto), schlägt die App vor: den fehlenden Betrag als Übertrag vormerken, auf den nächsten Monat verschieben oder so lassen. Die App bucht nichts selbst.
  - **Grundlage für die ganze App:** Überträge zwischen Konten werden zu geplanten Überträgen – Prognose, Kontotrend, Kalender und «Kommende Zahlungen» rechnen damit. Übernommene Daueraufträge zählen nicht doppelt.
  - Oben: Einkommen, wie viel in Ausgaben geht, wie viel gespart wird und die Sparquote – für jeden Monat.
  - Auf dem Handy (PC-Version im Browser) siehst du alle Verbindungen als Liste und kannst ausgleichen.

## 1.60.0
- **Analyse › Bericht sieht aus wie in Wallet:**
  - **Filterleiste** links (auf dem Handy über «Filter» als ganze Seite): jedes Feld mit Symbol und Auswahlpfeil – Mein Filter (speichern), Suchen, Konten, Kategorien (mit Kategorie-Symbolen), Etiketten, Währungen, Eintragsarten, Überweisungen, Buchungsstatus, Zahlungsarten und «Filter zurücksetzen».
  - **Betragsbereich mit Schieberegler** von 0 bis zur grössten Buchung, dazu zwei Felder zum Eintippen.
  - **Zeitraum** oben als «‹ Diesen Monat ›» (bzw. Letzter Monat, Diese Woche, Dieses Jahr) mit dem genauen Datum darunter.
  - **Reiter mit Symbolen:** Einnahmen & Ausgaben · Kontostandtrend · Geldfluss · Erweiterte Diagramme.
  - **Tabelle:** Einnahmen und Ausgaben je mit eigener Kopfzeile und fetter Gesamtzeile, runde farbige Symbole pro Kategorie, Lupe beim Betrag, Beträge mit CHF. Die Veränderung steht als farbige Pille mit Pfeil: grün = besser, rot = schlechter, flacher Pfeil bei kleiner, schräger bei mittlerer, senkrechter bei grosser Veränderung.
  - Wie bei Wallet stehen alle Hauptkategorien da, auch ohne Ausgaben im gewählten Monat – grau.
  - Die Einstellungen für Spalten und Prozent sitzen jetzt oben rechts über der Tabelle (Regler-Symbol).

## 1.59.0
- **Handy: Seiten sauber statt gequetscht.** Ein Fehler in der Darstellung liess auf dem Handy viele Bereiche in zwei schmalen Spalten nebeneinander stehen – Texte waren abgeschnitten oder lagen übereinander, manches war kaum zu sehen. Betroffen waren u. a. Startseite (Cockpit), Monat, Gönnen › Erlebnisse & Wünsche und die Buchungsliste im Monat. Jetzt steht alles untereinander in voller Breite.
  - «Nächster Schritt» auf der Startseite war weiss auf weiss und damit unsichtbar – jetzt wieder gut lesbar.
  - Titel oben wird neben der Monatswahl nicht mehr zu «Mo…» abgekürzt.
  - Budget: Monat · Quartal · Jahr und die Monatswahl überlappen nicht mehr.
  - Reiter oben (z. B. Analyse, Kommende Zahlungen): Ein Verlauf am Rand zeigt, dass es weitere Reiter gibt; der gewählte Reiter ist immer sichtbar.
  - Analyse › Bericht: Ansichten in einer Zeile zum Wischen; Spaltenköpfe der Tabelle werden nicht mehr abgeschnitten.
  - Muss · Brauch · Will und kleine Links sind grösser zum Antippen.
  - Die Seite verschiebt sich nicht mehr seitwärts.
- Die automatischen Tests prüfen neu jede Seite in Handygrösse.

## 1.58.1
- **Berater: Punkte lassen sich abarbeiten.**
  - **Empfehlungen:** Jeder Punkt hat neu «✓ Erledigt» und «Später (2 Wochen)». Erledigtes verschwindet aus der Liste und steht unten unter «Erledigt und zurückgestellt» – mit «Wieder anzeigen». Trifft ein erledigter Punkt nach 60 Tagen immer noch zu, erscheint er wieder.
  - **Wochenaufgaben:** Die ganze Zeile lässt sich antippen zum Abhaken, der Haken ist grösser. Wo es eine passende Seite gibt, führt «Öffnen ›» dorthin – vorher sprang ein Tipp auf den Text manchmal weg, statt abzuhaken.
  - Abhaken und Haken entfernen bleibt beim Abgleich zwischen Handy und PC erhalten (vorher kam ein entfernter Haken vom anderen Gerät zurück).

## 1.58.0
- **Konten nach Art:** Sechs Kontoarten statt bisher fünf Gruppen – auf der Startseite, bei «Konten» und bei jedem Konto wählbar:
  - **Gewöhnliche Konten** (Privatkonto, Lohnkonto, Bargeld – auch in Fremdwährung)
  - **Sparkonten** (Sparkonto, Reserve, Notgroschen, Rückstellungen)
  - **Haushaltkonten** (Haushaltkonto und Haushalt-Sparkonto)
  - **Kreditkarten & Kredite** (Kreditkarten, Kredite, Leasing, Ratenkäufe)
  - **Investkonten** (Depot, ETF, Aktien, Fonds, Krypto)
  - **Langfristige Konten** (Säule 3a, Freizügigkeit, Pensionskasse)
  Die Art wird aus dem Namen erkannt. Ändern: Konto antippen › «Name, Farbe & Symbol ändern» › Kontoart.
- **Kreditkarten mit allen Angaben:** Jahreszins, Kreditlimite, Abrechnungstag, «zahlbar bis», Jahresgebühr, Gebühr für Fremdwährung und ob du jeden Monat den ganzen Betrag zahlst. Bei Krediten und Leasing: Zins, Rate pro Monat, Laufzeit und Fälligkeit.
- Unter «Konten» neu die Karte **Kreditkarten & Kredite**: Auslastung der Limite, Zins pro Monat in Franken, nächste Abrechnung und Fälligkeit – und was zusammen an Zins anfällt. Fehlende Angaben werden genannt.
- **Mitteilung 3 Tage vor der Fälligkeit** einer Kreditkartenrechnung oder Kreditrate (abschaltbar pro Konto).
- Berater und «Mein Plan» rechnen mit dem hier eingetragenen Zins. Analyse › Investitionen zeigt Invest- und langfristige Konten.

## 1.57.0
- **Sicherheit auf Bank-Niveau (OWASP MASVS L2):**
  - **Sicherheitsprüfung bei jedem Entsperren:** Die App erkennt ein gerootetes Handy, Werkzeuge, die Apps beobachten oder verändern (Frida, Xposed, Magisk …), einen angehängten Debugger und ob sie selbst die offizielle, unveränderte Version ist. Sie **warnt** deutlich, sperrt aber nie – deine Daten bleiben immer erreichbar.
  - **Zugangsschlüssel für den Geräte-Abgleich:** Warnung, wenn er mehr darf als nötig (z. B. Rechte am App-Projekt, mit denen jemand ein verändertes Update veröffentlichen könnte).
  - Übersicht unter **Einstellungen › Daten & Sicherheit › Sicherheitsprüfung** mit «Jetzt prüfen».
  - PC-Version: lässt sich nicht mehr in fremde Webseiten einbetten (Schutz vor untergeschobenen Klicks).
  - **Automatische Tests:** Bei jedem Build werden mit erfundenen Daten die Verschlüsselung (falsche PIN abgelehnt, nichts im Klartext, nach dem Sperren nichts mehr im Speicher), jede Seite und jeder Knopf geprüft. Ein Fehler wie bei den Berater-Knöpfen stoppt künftig die Veröffentlichung. Die Tests laufen, sobald die neuen Build-Abläufe einmalig eingeschaltet sind (tools/workflows).
  - Neue Beschreibung SICHERHEIT.md: Punkt für Punkt nach dem Prüfstandard der Banken.
- **iPhone-Version vorbereitet:** gleiche App mit Face ID, Geräteschlüssel im Schlüsselbund des iPhones, verdeckten Beträgen im App-Umschalter, Mitteilungen und Sicherheitsprüfung (Jailbreak). Datenschutz-Angaben für Apple: kein Tracking, keine gesammelten Daten. GitHub baut sie in der Cloud auf einem Mac; für TestFlight braucht es ein Apple-Entwicklerkonto (siehe ANLEITUNG-IOS.md).

## 1.56.1
- **Berater: Knöpfe führen ans richtige Ziel.**
  - «Schuldenplan» (in Empfehlungen, auf der Startseite und im Tipp zur Kreditkarte) führte zu «Konten» oder auf dieselbe Seite – dort gibt es keinen Schuldenplan mehr. Jetzt springt er direkt zum Schuldenplan im Berater.
  - Der Tipp zur offenen Kreditkarte heisst neu «Abzahlen planen» und öffnet «Mein Plan».
  - «Krankenkasse jetzt vergleichen» hat neu den Knopf «Franchise-Rechner».
- «Mein Plan» rechnet mit dem Zins, der bei der Kreditkarte hinterlegt ist (sonst 12 %), damit Berater und Plan dasselbe zeigen.

## 1.56.0
- **Neu: «Mein Plan»** (Menü › Geld planen, ganz oben): dein Weg zu schneller Stabilität in sechs Schritten – ohne auf Spass zu verzichten.
  1. **Kreditkarte stoppen:** offener Betrag, Zins pro Monat (12 %), Abzahlbetrag wählen mit «schuldenfrei im …» und Zinskosten, auf Wunsch auch ins Budget. Warnung, wenn die Karte höher ist als das Privatkonto.
  2. **Lohntag-Plan:** Am Lohntag zeigt die Startseite, wie du den Lohn verteilst – Kreditkarte, Notgroschen, Steuern, Säule 3a, Gönn-Topf – und was frei zum Leben bleibt. Zum Abhaken; mit einem Tipp als Daueraufträge anlegen. Mitteilung am Lohntag.
  3. **Notgroschen:** Ziel = 3 Monatsausgaben aus deinen echten Zahlen, mit Fortschritt und Monatsbetrag.
  4. **Steuern:** Schätzung aus deinen bisherigen Steuerzahlungen (oder eigener Betrag), nötige Rückstellung pro Monat im Vergleich zum Budget.
  5. **Schweizer Fristen:** Krankenkasse 30. November (mit Franchise-Rechner 300 / 2500 aus deinen Gesundheitskosten), Säule 3a bis 31. Dezember (eingezahlt und Rest), Prämienverbilligung Aargau bis 31. Dezember, Steuererklärung. Mitteilungen 14 und 2 Tage vorher. **Steuer-Abzüge** (3a, Arbeitsweg, Weiterbildung, Spenden, Krankheitskosten) pro Jahr gesammelt und als Datei zum Drucken oder als PDF.
  6. **Belohnung & Fortschritt:** Meilensteine (Kreditkarte schuldenfrei, Notgroschen voll, 3a voll, Steuern zurückgelegt) erhöhen auf Wunsch den Gönn-Topf. Dazu die Kurve deines Nettovermögens.
- **Erlebnisse planen** (Gönnen): Datum setzen, Countdown und wie viel du pro Monat zurücklegen musst.
- Fristen, die bald ablaufen, erscheinen auch bei den Tipps im Berater und kurz auf der Startseite.
- Alles wird nur auf dem Gerät berechnet. Die App bucht nichts selbst und ändert das Budget nur, wenn du es antippst.

## 1.55.0
- **Tipps aus deinen Zahlen** (Berater › Übersicht, kurz auch unter Analyse › Bericht): Die App wertet deinen letzten Lohnmonat aus und zeigt nur, was zutrifft – jeweils mit Knopf zum Handeln:
  - grösster Ausgabenblock (z. B. «Finanzausgaben: 50 % deiner Ausgaben») → Posten ansehen
  - Kategorien deutlich über deinem Schnitt der Monate davor → Posten ansehen
  - Buchungen ohne Kategorie → Jetzt zuordnen
  - offene Kreditkarte, besonders wenn sie wächst → Schuldenplan
  - zwei Lohneingänge im selben Monat → nicht als dauerhaft einplanen, Lohntag prüfen
  - tiefste Ausgaben seit Monaten → bewusst etwas gönnen
  «Erledigt» blendet einen Tipp für diesen Monat aus. Alles wird nur auf dem Gerät berechnet.
- **Glocke und Mitteilungen:** Kein «Budget überschritten» mehr für Kategorien, die du als «eingehalten» markiert hast.
- **Namen wie in Wallet:** «Essen & Getränke» heisst jetzt «Essen & Trinken».

## 1.54.0
- **Analyse wie Wallet – alle Funktionen:**
  - **Zeitraum wählen:** Benutzerdefiniert (Von–Bis) · Wochen · Monate (ab Lohntag, mit Monatsauswahl pro Jahr) · Jahre. Mit ‹ › blättern.
  - **Filter** (am PC links, auf dem Handy über «Filter»): Mein Filter (speichern und wieder laden), Suchen, Konten, Kategorien, Etiketten, Währungen, Eintragsarten (Ausgabe, Einnahme, Überweisung), Betragsbereich, Überweisungen einbeziehen oder ausschliessen, Buchungsstatus (abgerechnet, vorgemerkt), Zahlungsarten. «Filter zurücksetzen» stellt alles zurück.
  - **Einnahmen & Ausgaben:** ⚙ stellt die Anzahl Zeiträume (3–12), Prozent und «alle Unterkategorien aufklappen» ein. 🔍 oder ein Betrag zeigt die Buchungen dazu.
  - **Cashflow:** Vergleich mit Vormonat und Vorjahr wahlweise für Cashflow, Ausgaben oder Einnahmen.
  - **Erweiterte Diagramme:** Typ (Kontostand, Ausgaben, Einnahmen, Cashflow), Diagrammart (Linie, Balken, Fläche, Kreis), Gruppieren nach (Hauptkategorie, Kategorie, Konto, Etikett, Zahlungsart), Granularität (Tag, Woche, Monat, Jahr). Unter «Meine Diagramme» speichern.
  - **Investitionen:** Vorsorge- und Anlagekonten (z. B. Säule 3a) mit Wert, Einzahlungen und Wertentwicklung der letzten 12 Monate.
- Der Wallet-Abgleich übernimmt neu Zahlungsart, Buchungsstatus und Etiketten der Buchungen. Für ältere Buchungen leitet die App die Zahlungsart vom Konto ab.

## 1.53.0
- **Analyse › Bericht – wie bei Wallet:** Neuer erster Reiter in der Analyse mit drei Ansichten:
  - **Einnahmen & Ausgaben:** 6 Monate nebeneinander, pro Hauptkategorie (Essen, Einkaufen, Wohnen, Finanzausgaben …) mit Veränderung in % zum Vormonat – grün heisst besser. Zeile antippen zeigt die Unterkategorien. Dazu der Geldfluss pro Monat und ob die Ausgaben so tief sind wie lange nicht.
  - **Kontostand:** Verlauf der Konten in der Statistik und neu **«Warum der Kontostand sinkt/steigt»**: Stand am Anfang + Einnahmen − Ausgaben ± Überträge auf Konten ausserhalb der Statistik (z. B. Sparkonto) = Stand heute. Darunter alle Konten mit Veränderung, ausgeschlossene grau markiert.
  - **Geldfluss:** Einnahmen und Ausgaben pro Tag, Summe mit Vergleich zum Vormonat und aufsummierter Verlauf gegenüber Vormonat und Vorjahr.
- **Monat ab Lohntag:** Die Analyse rechnet vom Lohntag bis zum Tag davor (z. B. 26.–25. wie in Wallet), damit jeder Lohn in seinem eigenen Monat steht. Der Lohntag wird erkannt und lässt sich ändern. Das Budget bleibt in Kalendermonaten.
- Gezählt werden wie bei Wallet nur Konten, die in der Statistik zählen; Überträge sind weder Einnahme noch Ausgabe.

## 1.52.0
- **Aufgeräumtes Menü:** Statt rund 29 Einträgen gibt es noch 15. Verwandte Seiten sind zu Bereichen mit Reitern oben zusammengelegt:
  - **Budget:** Übersicht · Planen
  - **Kommende Zahlungen:** Alle · Geplant & Lohn · Abos · Jahreskosten · Rechnungen
  - **Gönnen:** Gönn-Topf · Kaufliste · Erlebnisse & Wünsche
  - **Analyse:** Rückblick · Ausgaben · Ausblick & Was wäre wenn
  - **Berater:** Übersicht · Empfehlungen · Frag die App · Ampel-Regeln
  - **Kategorien & Regeln:** Ordnen · Zuordnen · Regeln
  Jeder Bereich öffnet den Reiter, den du zuletzt benutzt hast. Unten auf dem Handy: Start · Buchungen · Budget · Gönnen · Menü.
- **Nichts mehr doppelt:** Spartipps und «Prognose 12 Monate» stehen nicht mehr zusätzlich bei «Frag die App», «So solltest du dein Einkommen verteilen» nicht mehr neben dem Ziel 50 · 30 · 20, «Sicher kommende Abgaben» und die Rückstellung nicht mehr im Budget (jetzt unter Kommende Zahlungen). «Cockpit & Stufen» und «Monatsabschluss» sind im Berater und in «Budget eingehalten?» aufgegangen.
- **Gönn-Topf:** Ein fester Betrag pro Monat nur für dich – ohne schlechtes Gewissen. Was du nicht brauchst, wird mitgenommen. Der Berater schlägt nie vor, ihn zu kürzen. Einrichten unter Gönnen; das Geld kommt aus noch nicht verteiltem Geld, aus dem Puffer oder du kürzt selbst bei Brauch.
- **Was liegt drin?** Die Seite Gönnen zeigt deine Wünsche – Erlebnisse mit Menschen zuerst – und ob sie aus dem Gönn-Topf drinliegen oder in wie vielen Monaten.
- **Monatsrückblick mit dem Positiven:** Was du dir gegönnt hast, was du gespart hast, wie viele Budgets eingehalten wurden und wie nahe Reserve und Ziele sind. In den ersten 10 Tagen eines Monats auf der Startseite (ausblendbar) und immer unter Gönnen.
- **Doppeltes im Budget** (unter Budget › Planen): Die App zeigt, wenn Abos doppelt vom Konto abgezogen werden, wenn Puffer und Reserve dasselbe abdecken, und wie sich Freizeit, Restaurant und Unter Leuten abgrenzen. Ändern nur auf deinen Tipp.

## 1.51.0
- **Budget bleibt wie geplant:** Ab November 2026 ändern effektive Kosten das Budget nicht mehr.
  - Im Budget steht das geplante Einkommen, nicht der erhaltene Lohn. Was effektiv eingegangen ist, steht klein darunter.
  - Jahreskosten und Rückstellung sind pro Monat festgehalten. Kommen neue Jahreskosten dazu (auch automatisch erkannte), zeigt die App einen Hinweis. Ins Budget kommen sie erst, wenn du «Ab … übernehmen» antippst.
  - Kein «Effektiv weicht ab – Betrag prüfen» mehr und kein Vorschlag des Finanz-Beraters, das Budget an die Ausgaben anzupassen.
  - Von Hand ändern geht weiterhin.
- **Budget eingehalten?** Bei jeder Kategorie steht für vergangene Monate und den laufenden Monat, ob das Budget eingehalten ist – automatisch nach Betrag (bei Sparen: genug gespart). Antippen, um selbst zu entscheiden: Eingehalten, Nicht eingehalten oder wieder automatisch.
- Neue Karte «Budget eingehalten?» im Monat mit «x von y Kategorien» und den nicht eingehaltenen. In der Jahresübersicht eine Zeile pro Monat, nicht eingehaltene Beträge sind rot.

## 1.50.0
- **Kategorien sauber eingeordnet:** Neue Regeln nach Bedeutung des Namens – auch für englische Namen, wie Wallet sie liefert. Steuern, Krankenkasse, Versicherungen, Miete, Energie, Telefon und Gebühren sind **Muss**; Lebensmittel, Gesundheit, Kleidung, Mobilität sind **Brauch**; Restaurant, Freizeit, Ferien, Shopping sind **Will**; Sparen und Anlagen sind **Sparen**.
- **Unterkategorien erben:** Eine Unterkategorie ohne eigene Regel übernimmt die Einordnung ihrer Kategorie, diese die ihrer Hauptkategorie – z. B. Steuern › Gemeindesteuer, Staatssteuer, Bundessteuer, Kirchensteuer → alle Muss.
- **Einmal nach dem Update** zeigt die App alle falsch eingeordneten Kategorien zum Anhaken (vorher → nachher). Wallet-Kategorien sind vorgewählt, deine eigenen Budget-Kategorien nur, wenn sie Muss sein sollten.
- **Neue Seite «Kategorien ordnen»** (Menü → Import & Ordnung): Baum Hauptkategorie › Kategorie › Unterkategorie mit Gruppe und Muss · Brauch · Will zum Antippen, dazu «Automatisch einordnen». Was du von Hand setzt, wird nie automatisch geändert.
- Neue Kategorien aus Wallet werden gleich richtig eingeordnet.
- Korrektur: Seit 1.46 konnten Wallet-Unterkategorien fälschlich als «Persönliche Wünsche» gelten und ihre Zuordnung zur übergeordneten Kategorie verlieren. Behoben – die Zuordnung wird beim nächsten Abgleich wieder aus Wallet geholt.

## 1.49.0
- **Abos automatisch erkennen:** Auf der Seite «Abos» zeigt die App, wie viele Vorschläge sie in deinen Buchungen gefunden hat. Ein Tipp auf «Automatisch erkennen» öffnet die Liste zum Anhaken:
  - **Neue Abos** – regelmässig gleicher Betrag beim gleichen Anbieter (z. B. Spotify, Netflix, Handy-Abo). Bekannte Anbieter sind vorgewählt, andere zum Prüfen.
  - **Preis geändert** – die letzten Zahlungen weichen vom erfassten Preis ab; ein Haken übernimmt den neuen Preis.
  - **Nicht mehr gebucht – gekündigt?** – schon länger keine Zahlung mehr; ein Haken markiert das Abo als nicht mehr aktiv.
- **Weitere automatische Erkennung:**
  - **Jahreskosten** (z. B. Motorfahrzeugsteuer, Gebühren, die einmal im Jahr kommen) – auch auf der Seite «Jahreskosten». Übernommen wird mit monatlichem Zurücklegen.
  - **Lohn und regelmässige Einnahmen** – auf der Seite «Geplante Zahlungen». Übernommen als geplante Einnahme für Ausblick und «Bis zum Lohn».
- Was du nicht anhakst, wird nicht nochmals vorgeschlagen. Alles wird auf dem Gerät berechnet.
- Menü: «Abos» und «Jahreskosten» stehen neu unter «Geld planen».

## 1.48.1
- **Kein Löschen mehr auf dem Sperrbildschirm:** «Alles löschen und neu beginnen» ist dort weg, damit nichts versehentlich verloren geht.
- **Löschen nur noch in den Einstellungen** (Daten & Sicherheit → «Alle Daten löschen»): Gelöscht wird erst, wenn du zur Bestätigung das Wort **LÖSCHEN** eintippst. Vorher lässt sich direkt eine Sicherung speichern.

## 1.48.0
- **Neuer Reiter «Kaufen»:** Deine Kaufliste an einem Ort. Oben Artikel und ungefähren Preis eintippen – fertig. Die App ordnet jeden Artikel ein: **Jetzt kaufbar**, **Bedenkzeit läuft**, **Bald leistbar** (mit Monat und wie viel du pro Monat zur Seite legen müsstest) oder **Noch nicht absehbar** (mit Grund, z. B. erst Schulden abbauen). Leistbar heisst: ohne Schulden, Reserve und Puffer anzutasten.
- **Regelmässige Prüfung und Mitteilung:** Die App prüft die Kaufliste beim Öffnen, beim Zurückkehren, alle 30 Minuten und nach jeder Änderung. Wird etwas leistbar, kommt ein Hinweis und eine Mitteilung aufs Handy. Für erwartete Daten (z. B. «ab März leistbar», Ende der Bedenkzeit) plant die App die Mitteilung schon im Voraus. Eine Zahl am Reiter zeigt, wie viel gerade drinliegt.
- **Preis vergleichen:** Knopf bei jedem Artikel öffnet toppreise.ch mit dem Artikelnamen. Nur auf Knopfdruck – sonst geht nichts ins Internet.
- **Neues Design:** ruhiges Dunkelblau statt Grün, im Dunkelmodus passend. Grössere Knöpfe und Eingabefelder, die sich leichter treffen lassen.
- **Unterleiste auf dem Handy:** Start · Buchungen · Budget · Kaufen · Menü. Das Menü öffnet die ganze Liste.
- **Weniger Text:** Lange Erklärungen sind auf zwei Zeilen gekürzt – antippen zeigt alles. Bei den Buchungen liegen Suche, Konto und Von–Bis hinter «Suchen & Filter», damit die Liste sofort sichtbar ist. «Plan bearbeiten» ist auf dem Handy ruhiger.
- **Neues App-Symbol:** «Fr.» für Schweizer Franken auf Dunkelblau.

## 1.47.0
- **50 · 30 · 20 in jedem Monat:** Die fünf Gruppen bleiben. Zusätzlich zeigt die App den Anteil vom Einkommen für **Bedarf** (Grundbedürfnisse + Fixkosten), **Wünsche** (Persönliche Wünsche + Freizeit) und **Sparen** (Sparen & Vorsorge).
- **Plan bearbeiten (Monat):** Karte «Ziel» mit Balken pro Bereich, Strich beim Ziel, geplant und effektiv in % und CHF, dazu die Abweichung vom Ziel. Grün = im Ziel, orange = knapp daneben, rot = deutlich daneben.
- **Jahresübersicht:** Unter «Differenz» drei Zeilen mit den % für jeden Monat (geplant, bei vergangenen Monaten auch effektiv) und fürs ganze Jahr.
- **Ziel pro Jahr:** Standard 50 · 30 · 20. Für **2027 als Ausnahme 50 · 20 · 30** (30 % Sparen). Ändern mit «Ziel ändern …» – nur für ein Jahr oder für alle Jahre ohne eigene Ausnahme.

## 1.46.0
- **Budget nach deinen Gruppen:** «Plan bearbeiten» und die Jahresübersicht sind jetzt gegliedert in **Grundbedürfnisse · Fixkosten · Sparen & Vorsorge · Persönliche Wünsche · Freizeit**. Jede Gruppe ist aufklappbar, mit Summe und Anteil vom Einkommen. Schuldenabbau (Raten, Kreditkarte) zählt zu den Fixkosten.
- **So verteilt sich dein Einkommen:** Einkommen minus jede Gruppe = noch nicht verteilt bzw. zu viel verplant. In der Jahresübersicht: Einkommen, Differenz, Ausgaben total und darunter die fünf Gruppen.
- **Persönliche Wünsche** ist eine neue Gruppe (z. B. Anschaffungen, Shopping, Geschenke). Kategorien mit passendem Namen wurden einmal automatisch dorthin verschoben. Ändern: bei einer Kategorie «Ändern …» → «Kategorie umbenennen / Gruppe ändern».
- **Alle Gruppen haben wieder ein Budget**, auch Persönliche Wünsche und Freizeit. Die in 1.45.1 zur Seite gelegten Beträge sind wieder da.
- **Muss · Brauch · Will bleibt als Markierung** bei jeder Kategorie: Muss ist fix, muss im Budget stehen und wird nur bewusst geändert (in der Jahresübersicht grau). Brauch und Will passt du direkt an.

## 1.45.1
- **Muss · Brauch · Will direkt im Budget zuweisen:** In «Plan bearbeiten» hat jede Kategorie die Auswahl Muss · Brauch · Will. Ein Tipp verschiebt sie in den passenden Bereich.
- **Muss steht sicher im Budget:** Hat eine Muss-Kategorie im ganzen Jahr keinen Betrag, wird sie rot markiert. Die App schlägt den Betrag aus der regelmässigen Zahlung oder dem Schnitt der letzten Monate vor – einzeln oder alle mit einem Tipp übernehmen. Muss bleibt fix und wird nur bewusst geändert.
- **Brauch je nach Situation:** Betrag direkt anpassen wie bisher.
- **Will ohne Budget:** Will-Kategorien haben kein Budget mehr. Die App zeigt, was nach Muss, Sparen und Brauch für Will frei bleibt und was du davon schon ausgegeben hast. Bisherige Will-Beträge ab diesem Monat werden zur Seite gelegt – stellst du eine Kategorie zurück auf Brauch oder Muss, sind sie wieder da.
- Jahresübersicht: «Frei für Will» pro Monat, Will mit den effektiven Ausgaben.

## 1.45.0
- **Budget neu nach Muss · Sparen · Brauch · Will gegliedert:** «Plan bearbeiten» zeigt jetzt, wie sich dein Einkommen verteilt: Einkommen − Muss (fix) − Sparen = frei für Brauch & Will, davon geplant und was noch nicht verteilt ist – mit Anteil vom Einkommen. Darunter die vier Bereiche, jeweils aufklappbar und nach Betrag sortiert.
- **Muss-Beträge sind fix:** Miete, Versicherungen, Steuern, Abos mit Vertrag, Schulden und die Rückstellung haben kein Eingabefeld mehr. Ändern geht nur bewusst über «Betrag ändern …» mit Rückfrage (z. B. neue Miete). Pro Posten steht, ob er regelmässig gebucht wird, und ein Hinweis, wenn der effektive Betrag deutlich abweicht.
- **Muss wird nicht gesteuert:** Keine Tagesbudgets, Warnungen «überschritten» oder «zu schnell aufgebraucht», Wochengrenzen oder Spartipps mehr für Muss-Kategorien. Gesteuert werden nur Brauch und Will.
- **Jahresübersicht** mit der gleichen Gliederung: Einkommen, davon fix (Muss & Sparen), frei für Brauch & Will, noch nicht verteilt, dann die vier Bereiche.
- Welche Kategorie Muss, Brauch oder Will ist, legst du unter «Muss · Brauch · Will» fest.

## 1.44.2
- **Geräte-Abgleich ohne Verluste:** Bisher gewann beim Abgleich zwischen Handy und PC jeweils das Gerät, das zuletzt gespeichert hatte. Weil das Handy laufend speichert (z. B. neue Kontostände), gingen Änderungen vom PC an Budget, geplanten Zahlungen, Kategorien oder Buchungen manchmal verloren. Jetzt merkt sich jedes Gerät den zuletzt gemeinsamen Stand und vergleicht Feld für Feld: Was nur auf einem Gerät geändert wurde, bleibt erhalten. Nur wenn beide Geräte dasselbe Feld geändert haben, gilt die neuere Änderung.
- Bitte nach dem Update auf beiden Geräten die App einmal öffnen, damit der gemeinsame Stand angelegt wird.

## 1.44.1
- **Geplante Zahlungen ohne Doppeltes aus dem Budget:** Wiederkehrende Kosten, deren Kategorie schon ein Budget hat (z. B. Miete, Krankenkasse), erscheinen nicht mehr als geplante oder bevorstehende Zahlung – sie zählen bereits über das Budget. In der Kategorie-Übersicht stehen sie weiterhin, mit dem Hinweis «im Budget enthalten». Selbst erfasste geplante Zahlungen bleiben unverändert.

## 1.44.0
- **Geplante Zahlungen nur aus echten Wiederholungen:** Bevorstehende und geplante Zahlungen enthalten keine Schätzungen aus dem Budget mehr. Neben deinen eigenen geplanten Zahlungen (auch aus Wallet), Rechnungen und Vormerkungen erscheinen nur Kosten, die in deinen Buchungen der letzten 15 Monate regelmässig vorkamen – monatlich, vierteljährlich, halbjährlich oder jährlich, mit ähnlichem Betrag. Sie lassen sich mit einem Tipp als geplante Zahlung übernehmen (mit dem richtigen Rhythmus). Gilt auch für «Sicher kommende Abgaben».
- **Kategorie-Übersicht:** Ein Tipp auf «Übersicht ›» bei einer Kategorie (Budget, Plan bearbeiten, geplante Zahlungen) zeigt alles an einem Ort: Budget und effektiv für diesen Monat und das Jahr, Verlauf der letzten 12 Monate, geplante und wiederkehrende Zahlungen, Jahreskosten, wo du dafür bezahlst und die letzten Buchungen. Dazu, welche Wallet-Kategorien in dieses Budget zählen.
- **Mehr Verknüpfungen:** Jede geplante Zahlung zeigt, wann sie zuletzt gebucht wurde, und führt zur Kategorie. Im Bearbeiten-Fenster stehen die passenden Buchungen. Eine Buchung zeigt ihre Kategorie mit dem Budgetstand des Monats und ob sie zu einer geplanten Zahlung gehört oder regelmässig wiederkommt.
- **Beträge ausblenden:** Unter Einstellungen → Daten & Sicherheit oder schnell mit dem Auge oben rechts. Alle Frankenbeträge werden verdeckt, Prozente, Kategorien und Daten bleiben sichtbar – zum Besprechen mit anderen. Gilt nur auf diesem Gerät.

## 1.43.0
- **Alle Kategorien auf Deutsch:** Wallet liefert manche Namen englisch (z. B. «Groceries», «Shopping», «Phone, cell phone»). Sie werden jetzt schon beim Empfang übersetzt, auch die Hauptkategorien und die Kategorie in jeder Buchung. Die Zuordnung zu deinem Budget bleibt dabei erhalten. Kategorien, die du selbst umbenannt hast, bleiben unverändert.
- **Automatische Zuordnung:** Für jede Buchung ohne Kategorie sucht die App die beste Kategorie. Sie prüft deine früheren Buchungen beim gleichen Händler (neuere und ähnliche Beträge zählen mehr), deine Regeln, bekannte Schweizer Händler und Dienste (z. B. Migros, SBB, Galaxus, Shell, Swisscom, Krankenkassen) und ähnliche Buchungstexte aus allen alten Einträgen. Sichere Treffer setzt sie selbst und meldet, wie viele es waren. Unsichere erscheinen als Vorschlag mit Begründung.
- **Alte Einträge prüfen:** Buchungen der letzten zwei Jahre, die vom üblichen Muster beim gleichen Händler abweichen, werden zum Prüfen angezeigt – einzeln oder alle mit einem Tipp ändern oder so lassen.
- Was du von Hand zuordnest, wird nie automatisch überschrieben. Die letzte automatische Zuordnung lässt sich rückgängig machen. Ein- und ausschalten unter «Kategorien zuordnen».
- Zuordnungen an Buchungen aus Wallet werden auch in Wallet nachgeführt.
- Alles läuft auf dem Gerät – Händlernamen gehen nicht ins Internet.

## 1.42.0
- **Budgetplanung neu gegliedert:** Einkommen – Differenz – Ausgaben total, jeder Bereich auf- und zuklappbar (auch jede Gruppe). Die Wahl bleibt pro Gerät gespeichert.
- **Nebeneinkommen:** Unter Einkommen mit «+ Nebeneinkommen» eigene Zeilen anlegen (z. B. Nebenjob, Vermietung, Zulagen) – für einen Monat, ab einem Monat oder fürs ganze Jahr. Sie zählen in Differenz, Ausblick und Prognose mit. Der Lohn steht als eigene Zeile darüber.
- **Differenz zwischen Einkommen und Ausgaben:** zeigt, was übrig bleibt oder zu viel verplant ist, dazu den Anteil fürs Sparen und den Schuldenabbau. In der Jahresübersicht als eigene Zeile zwischen Einkommen und Ausgaben.
- **Rückstellung Jahreskosten gleichmässig:** Jede Jahresrechnung wird mit 1/12 pro Monat zurückgelegt. Übersicht mit Betrag pro Jahr und pro Monat, Stand des Rückstellungskontos und Warnung, falls bei einer Fälligkeit Geld fehlt. Wahlweise «Bis zur ersten Fälligkeit ansparen». Häufige Posten (Steuern, Haftpflicht & Hausrat, Motorfahrzeugsteuer …) mit einem Tipp hinzufügen.
- **Jahresbudget:** Einkommen, Gruppen, Ausgaben total und Differenz fürs ganze Jahr, mit Schnitt pro Monat.
- **Sicher kommende Abgaben:** Alle bekannten Zahlungen der nächsten 12 Monate nach Monat – Rechnungen, geplante Zahlungen, Jahreskosten und feste Kosten aus dem Budget, genau oder geschätzt gekennzeichnet.
- «Swisscom» heisst jetzt «Internet und TV».

## 1.41.0
- **Überträge planen:** Unter «Geplante Zahlungen» gibt es neu drei Arten: Ausgabe · Einnahme · **Übertrag** (von Konto → auf Konto), z. B. monatlich CHF 600 aufs Sparkonto oder die Begleichung der Kreditkarte. Überträge zählen nicht als Ausgabe, erscheinen neutral (⇄) und verschieben im Kontotrend das Geld zwischen den Konten. Auch in Wallet geplante Überträge werden so angezeigt.
- **Bestätigtes erscheint nie doppelt:** Ist eine geplante Zahlung schon gebucht (Bank, Wallet oder von Hand – gleicher Betrag ±10 %, ±7 Tage, gleiche Richtung), verschwindet sie bei den bevorstehenden Zahlungen, im Kalender und in der Prognose.
- **Kontotrend genauer:** Der tägliche Konsum wird nach deinem bisherigen Zahlverhalten auf die Konten verteilt (z. B. was du meist mit der Kreditkarte zahlst, belastet die Karte). Feste Kosten bleiben beim Konto, von dem sie abgehen.

## 1.40.0
- **Prognose korrigiert – sie war zu pessimistisch.** Drei Fehler zogen die Kurve nach unten:
  - Feste Kosten wurden doppelt abgezogen: als geplante Zahlung aus Wallet (z. B. Miete) und nochmals als Schätzung aus dem Budget. Jetzt ersetzt die geplante Zahlung die Schätzung.
  - Konsum mit der Kreditkarte wurde gezählt und die Begleichung der Karte vom Konto nochmals; Überträge aufs Sparkonto zählten als Ausgabe.
  - Der Lohn wurde nicht mehr geschätzt, sobald irgendeine kleine Einnahme geplant war.
- **Netto über alle Konten:** Der Ausblick zeigt jetzt Guthaben minus Schulden über alle Konten, die in die Statistik zählen. Überträge zwischen deinen Konten (Sparen, Kreditkarte begleichen, Säule 3a) sind neutral.
- **Einkommen aus deiner Budgetplanung:** Pro Monat zählt das geplante Einkommen aus dem Budget (z. B. aus Excel, inkl. 13. Monatslohn). Ohne Budget der Schnitt der letzten Monate. Schon erhaltener Lohn wird abgezogen.
- Geplante Zahlungen aus Wallet werden mit Art (Ausgabe, Einnahme, Übertrag) und Kategorie übernommen.

## 1.39.2
- **Realistischere Schätzung:** Der tägliche Konsum kommt nur noch aus deinem echten Kaufverhalten. Geplante Kosten (Rechnungen, Daueraufträge, feste Kosten, Jahreskosten) sind schon separat drin und werden nicht nochmals geschätzt.
- **Kein Budget-Rest mehr als Ausgabe:** Was im Budget übrig ist (z. B. Puffer, Ferien, Unter Leuten), wird nicht mehr automatisch als Ausgabe angenommen.
- Wiederkehrende Zahlungen (gleicher Empfänger, ähnlicher Betrag, z. B. Abos) und grosse Einzelkäufe zählen nicht als täglicher Konsum. Ist eine wiederkehrende Zahlung nirgends als Dauerauftrag erfasst, rechnet der Ausblick sie als eigenen Posten am üblichen Tag.
- Das Niveau ist der typische Monat der letzten 12 Monate, an die letzten 3 Monate angepasst – einzelne teure Monate verzerren nicht mehr. Neu oben: «Täglicher Konsum» pro Tag im Schnitt.

## 1.39.1
- **Korrektur: täglicher Gebrauch in der Analyse.** Buchungen aus Wallet tragen Wallet-Kategorien, die über «Zählt ins Budget von» in deine Kategorien fliessen. Die tägliche Schätzung rechnet jetzt pro Budget-Kategorie (z. B. alle Wallet-Lebensmittel unter «Lebensmittel»), damit sie zum Budget passt und nichts doppelt zählt.
- Bei langer Wallet-Geschichte zählen jetzt die **letzten** 4 Jahre (vorher die ältesten).
- Auch Monate ohne Budget bekommen den täglichen Gebrauch in der Prognose.
- Die tägliche Schätzung steht neu auch im Reiter «Ausgaben» der Analyse.

## 1.39.0
- **Tägliche Schätzung aus deinem Verhalten** (Analyse → Ausblick): Für Lebensmittel, Restaurant, Kleidung, Freizeit und alle anderen veränderlichen Kategorien lernt die App aus allen bisherigen Buchungen, wie viel du pro Monat ausgibst (die letzten 6 Monate zählen mehr, einzelne grosse Käufe werden gedämpft), ob der Monat in früheren Jahren teurer war (z. B. Dezember) und an welchen Wochentagen du dafür Geld ausgibst.
- Daraus entsteht für **jeden Tag des Monats eine geschätzte Ausgabe** – mit den grössten Kategorien pro Tag, z. B. «Sa 28. Nov.: Lebensmittel 120 · Restaurant 24».
- Oben: bisher ausgegeben (und ob mehr oder weniger als geschätzt), geschätzt bis Monatsende mit Bandbreite, erwartet für den ganzen Monat im Vergleich zum Budget und Betrag pro Tag.
- Verlauf pro Tag: effektive Ausgaben als Balken, Schätzung gestrichelt – so siehst du, wie gut die Schätzung trifft. Dazu eine Übersicht nach Kategorie.
- **Genauere Prognose:** Der Ausblick verteilt Alltag & Freizeit nicht mehr gleichmässig, sondern nach deinem Verhalten. Kategorien ohne eigene Buchungen rechnen weiter mit dem Budget.

## 1.38.0
- **Excel-Budget ab jetzt:** Beim Einlesen ist «Ab jetzt» vorgewählt (z. B. November 2026 bis Dezember 2027). Mit einem Tipp wählst du auch «Nur Vergangenheit» oder «Ganze Datei».
- Zeilen, die im gewählten Zeitraum keine Beträge haben, legen keine neuen Kategorien mehr an.
- **Geplante Kontostände aus Excel:** Die Tabelle «Kontostand» (Privatkonto, Sparkonto, Kreditkarte, Haushaltkonto …) wird automatisch dem passenden Konto zugeordnet und übernommen. Zeilen mit vielen Fehlern (z. B. #REF!) werden ausgelassen.
- **Kontotrend in die Zukunft** (Analyse → Ausblick): pro Konto die letzten 6 Monate durchgezogen, die Zukunft gestrichelt. Die Zukunft startet beim echten heutigen Stand und folgt den geplanten Veränderungen aus Excel. Ohne Plan rechnet das Hauptkonto mit der Prognose (Rechnungen, Daueraufträge, Lohn, Budget).

## 1.37.0
- **Budget aus Excel mit Von–Bis:** Beim Einlesen wählst du jetzt auch, **bis** zu welchem Monat das Budget gilt (z. B. Juni 2025 bis Oktober 2026). Ab dem Monat danach bleibt deine neuere Planung unverändert.
- **Auch Blätter, die nicht im Januar beginnen** (z. B. 2025 ab Juni), werden erkannt.
- **Nur die Budgettabelle zählt:** Kontroll- und Kontostandtabellen weiter unten im Blatt (Regelprüfung, Differenz, Einzahlung, Zins …) werden übersprungen.
- **Zuordnung automatisch:** Excel-Zeilen werden selbst den Kategorien zugeordnet – über frühere Zuordnungen, bekannte Begriffe und ähnliche Namen. Was neu ist, wird als Kategorie in der passenden Gruppe angelegt (aus der Spalte «Übergeordnet»). Die Zuordnung siehst du vor dem Speichern und kannst sie ändern; die App merkt sie sich für das nächste Mal.

## 1.36.0
- **Ausblick in der Analyse: Zukunft gestrichelt.** Ein Verlauf zeigt, was bisher war (durchgezogen) und was kommt (gestrichelt) – wählbar für 30 Tage, 3 oder 12 Monate.
- **Die Prognose rechnet mit allem, was bekannt ist:** offene und angewiesene Rechnungen, Vormerkungen, Daueraufträge, geplante Zahlungen und Lohn. Fehlt der Lohn als Dauerauftrag, wird er aus den letzten Monaten geschätzt. Dazu feste Kosten und Jahreskosten aus dem Budget sowie der Rest des Budgets für Alltag & Freizeit, über die Tage verteilt.
- **Gescannte Rechnung ersetzt die Schätzung:** Passt eine Rechnung zu geplanten Kosten (gleiche Kategorie oder gleicher Name, gleicher Monat), rechnet die Prognose mit dem genauen Betrag und lässt die Schätzung weg. Du bekommst eine kurze Meldung mit der Differenz. Rechnungen in Alltag & Freizeit werden vom restlichen Budget abgezogen.
- Neu: «Genau bekannt» zeigt, wie viel Prozent der erwarteten Ausgaben feststehen. Dazu der tiefste erwartete Stand und eine Übersicht Monat für Monat.
- Jede Zeile zeigt, ob der Betrag genau ist oder geschätzt (gestrichelt, kursiv).
- **Kontostandtrend:** Reicht der gewählte Zeitraum in die Zukunft (z. B. ganzer Monat), wird der Rest gestrichelt als Prognose gezeigt.

## 1.35.0
- **Budget nach Monat · Quartal · Jahr:** Oben wählen, mit ‹ › blättern. Am PC startet die Ansicht mit dem ganzen Jahr, auf dem Handy mit dem Monat. Die Wahl bleibt pro Gerät gespeichert.
- **Vergangene Monate: budgetiert und effektiv.** Pro Kategorie siehst du, was budgetiert war, was wirklich ausgegeben wurde und wie viel du darunter oder darüber liegst. Im laufenden Monat steht, was noch übrig ist (pro Tag). Kommende Monate erscheinen nur gestrichelt als «geplant».
- **«Monate einzeln»:** Tabelle mit jedem Monat (oben effektiv, darunter budgetiert, kommende Monate gestrichelt) – ideal am PC fürs ganze Jahr.
- Monate ohne Buchungen (vor dem Start der App) zählen nicht mehr als «unter Budget».
- **Finanz-Berater: Aufgaben, die wirklich wirken.** Die Aufgaben stehen jetzt für die ganze Woche fest und werden an deinen echten Buchungen geprüft: Ausgabengrenze eingehalten, Übertrag auf die Kreditkarte oder aufs Sparkonto erfolgt, Säule 3a eingezahlt, Rechnung bezahlt. Verfehlte Aufgaben erscheinen rot.
- Neu: Aufgaben aus deinem Budget – wird eine Kategorie diesen Monat zu schnell aufgebraucht, bekommst du eine Wochengrenze, damit das Budget bis Monatsende reicht.
- Am Montag wird die letzte Woche ausgewertet («Letzte Woche: 2 von 3 geschafft»).
- Korrekturen: «Lohn erfassen» erscheint nicht mehr, wenn dein Lohn ohnehin jeden Monat eingeht. Abgehakte Aufgaben gehen beim Abgleich zwischen Handy und PC nicht mehr verloren.

## 1.34.2
- **Korrektur am PC:** Beim Eintippen eines Datums in Von–Bis wurde die Seite nach der ersten Ziffer neu aufgebaut, und das Feld verlor die Eingabe. Jetzt wird erst neu aufgebaut, wenn du das Feld verlässt. Auf dem Handy (Datumsauswahl) gilt der Zeitraum sofort.

## 1.34.1
- **Von–Bis zeigt immer den betrachteten Zeitraum:** Bei Buchungen und in der Analyse stehen die Datumsfelder immer da und passen sich an Woche · Monat · Jahr und ‹ › an. Ein Datum ändern = neuer Zeitraum, ohne weiteren Knopf.

## 1.34.0
- **Geplantes wird nur angedeutet, nie abgebucht.** Abgezogen wird nur, was wirklich abgerechnet ist: Abbuchungen von der Bank bzw. aus Wallet und eigene Buchungen bis heute.
- **Rechnungen:** «Bezahlt» bucht nichts mehr, die Rechnung gilt als «angewiesen» und wird gestrichelt angezeigt. Sobald die Abbuchung kommt (gleicher Betrag), steht sie auf «bezahlt» – ohne doppelte Buchung.
- **Fotografierte Belege und Buchungen mit Datum in der Zukunft** werden «vorgemerkt»: gestrichelt oben bei den Buchungen, nicht im Kontostand, nicht an Wallet. Kommt die echte Abbuchung, verschwindet die Vormerkung von selbst. Bei Barzahlung: Vormerkung antippen → «Jetzt buchen».
- **Bevorstehende Zahlungen** (Budget, Daueraufträge, Rechnungen, Jahreskosten) sind gestrichelt und die Beträge in Klammern.
- **Eigener Zeitraum ohne Knopf:** Von–Bis gilt automatisch, sobald beide Daten gewählt sind – kein «Übernehmen» mehr.

## 1.33.1
- **Budget aus Excel ab einem Monat:** Auf der Seite Budgets (und unter Daten & Sicherheit) «Excel-Datei wählen». Mehrere Jahresblätter (z. B. 2026 und 2027) in einem Schritt, gültig erst ab dem gewählten Monat (z. B. ab November 2026). Frühere Monate bleiben unverändert. Die Zuordnung Excel-Zeile → Kategorie siehst du vor dem Speichern.
- Eigener Zeitraum: ungültige Daten werden abgefangen; ganze Monate blättern um ganze Monate.

## 1.33.0
- **Eigener Zeitraum (Von–Bis) funktioniert jetzt:** Von und Bis wählen, dann «Übernehmen». Vorher wurde schon nach dem ersten Datum neu aufgebaut, sodass das Feld den Fokus verlor. Ein «Von» nach dem «Bis» wird automatisch getauscht.
- **Auch bei den Buchungen:** neben Woche · Monat · Jahr neu «Zeitraum» mit Von–Bis.
- Mit ‹ › blättert ein eigener Zeitraum um die gleiche Länge, ganze Monate um ganze Monate.
- Der gewählte Zeitraum bleibt gespeichert. Während ein Datumsfeld offen ist, wird die Seite nicht im Hintergrund neu aufgebaut.
- Sprache: «keine Sicherung» statt «kein Sicherung».

## 1.32.2
- **Korrektur «Maximum call stack size exceeded»:** Bei vielen Buchungen brach das Verschlüsseln grosser Datenmengen ab (beim Speichern, beim Scannen und bei der Monatssicherung). Jetzt werden auch sehr grosse Datenmengen stückweise verarbeitet.
- **Beim Scannen wird immer alles übertragen:** Das Handy schickt dem PC die Verbindung und zusätzlich alle Daten. Klappt der Geräte-Abgleich nicht (z. B. weil der Zugang abgelaufen ist), verbindet sich der PC trotzdem – keine Meldung «abgelaufen» mehr.

## 1.32.1
- **PC verbinden geht jetzt immer nur mit dem QR-Code – ohne Einrichtung und ohne Umweg über andere Einstellungen.** Ist auf dem Handy kein Geräte-Abgleich eingerichtet, schickt das Handy deine Daten beim Scannen direkt und verschlüsselt an den PC.
- Am PC kommen Buchungen danach direkt über Wallet. Änderungen, die nur in der App gespeichert sind (z. B. Budgets), bleiben in diesem Fall bis Mitternacht am PC.

## 1.32.0
- **PC verbinden nur noch per QR-Code – ohne Code abtippen, auch beim ersten Mal.** Am PC «Mit Handy anmelden» klicken. Den QR-Code mit der **gewöhnlichen Kamera** des Handys scannen und den Link antippen: Die Finanzen-App öffnet sich, ein Fingerabdruck – fertig. Das geht auch, wenn die App gesperrt ist (ein Fingerabdruck entsperrt und verbindet). Alternativ in der App: Einstellungen → «PC verbinden».
- **Prüfzeichen:** Der PC zeigt vier Zeichen, die gleichen stehen im Fingerabdruck-Fenster. So verbindest du sicher deinen eigenen PC.
- **Öffnen nur mit Fingerabdruck:** Die PIN wird nicht mehr angeboten. Nur wenn Android den Fingerabdruck-Schlüssel ungültig macht (z. B. weil ein neuer Finger im Handy eingerichtet wurde), erscheint die PIN als Notweg – sonst wären deine Daten verloren.
- **Monatliche Sicherung auf dem Handy:** Einmal pro Monat legt die App eine verschlüsselte Sicherung unter Dokumente › Finanzen ab (die letzten 24 Monate). Unter Daten & Sicherheit lässt sich jeder Monat wiederherstellen.
- Der Verbindungscode wird nirgends mehr als Text gezeigt oder abgefragt.

## 1.31.1
- **Neu im Menü unter Einstellungen: «PC verbinden».** Eigene Seite mit kurzer Anleitung und grossem Knopf «QR-Code am PC scannen».

## 1.31.0
- **Entscheidungen bleiben:** Was du einmal wählst – Reiter, Zeiträume, Filter, Ansichten, «Später» bei einer neuen Version –, bleibt gespeichert und wird beim Öffnen nicht neu gefragt. Gilt auf Handy und PC.
- **Stärkste sinnvolle Verschlüsselung auf dem Handy:** AES-256-GCM mit einem Schlüssel aus deiner PIN (600 000 Durchläufe statt 310 000) **plus** einem 256-Bit-Geräteschlüssel aus dem Sicherheitschip. Selbst wer die Datei vom Handy kopiert, kann sie anderswo nicht öffnen – auch nicht durch Ausprobieren aller PINs. Deine Daten werden beim nächsten Entsperren automatisch umgestellt.
- **Beim Öffnen sofort aktuell:** Die App gleicht beim Öffnen und beim Zurückkehren sofort mit Wallet ab und überträgt den Stand, damit der PC gleich die neuesten Zahlen hat.

## 1.30.0
- **Umgekehrt: Der PC zeigt den QR-Code, das Handy scannt ihn.** Am PC auf der Finanzen-Seite «Mit Handy anmelden» klicken. Auf dem Handy Einstellungen → Daten & Sicherheit → «PC anmelden (QR-Code scannen)», die Kamera auf den Bildschirm halten und bestätigen. Nach wenigen Sekunden ist der PC bis Mitternacht verbunden.
- Der Code wird auf dem Handy verschlüsselt, sodass nur genau dieser PC ihn öffnen kann. Die App fragt beim ersten Scannen nach der Kamera-Erlaubnis.
- Der bisherige Weg (Handy zeigt den Code, PC-Kamera liest ihn) bleibt als Alternative.
- **Nur noch deutsche Begriffe:** z. B. Abgleich statt Sync, Sicherung statt Backup, Zugangsschlüssel statt Token, Geldfluss statt Cashflow, Etiketten statt Labels, Finanz-Berater statt Coach, PC-Version statt Web-Version.

## 1.29.0
- **Web mit QR-Code anmelden:** Auf dem Handy Einstellungen → Daten & Sicherheit → Geräte-Sync → «Web anmelden (QR)». In der Web-Version «Mit Handy-QR anmelden» klicken und den Code vor die Kamera des PCs halten. Kein Code abtippen, keine PIN.
- Die Web-Version bleibt **bis Mitternacht verbunden** – auch nach Neuladen oder Sperren. Danach meldet sie sich selbst ab und löscht ihre Kopie der Daten im Browser.
- Der QR-Code geht nie übers Internet; die Daten bleiben Ende-zu-Ende verschlüsselt.

## 1.28.0
- **Web-Version auch ohne Handy:** Die Web-Version gleicht selbst mit Wallet ab – Konten, Stände, Buchungen, Kategorien. Eigene Buchungen trägt sie direkt in Wallet ein. Sind Handy und Web gleichzeitig offen, fragt nur eines Wallet ab, das andere bekommt alles über den Geräte-Sync. Keine Doppelten: jede Buchung trägt nur das Gerät ein, auf dem sie erfasst wurde.
- **Alle Kategorien wie in Wallet:** Hauptkategorien, Kategorien und deine eigenen Unterkategorien (z. B. Wohnen › Energie, Nebenkosten › Gas) – auch ohne Buchungen. Buchungen aus Wallet stehen in der gleichen Kategorie wie in Wallet. Neue Kategorien kommen automatisch.
- **Budget bleibt:** Jede Wallet-Kategorie zählt ins Budget der Kategorie, in der ihre Buchungen bisher lagen (änderbar: Kategorie antippen → «Zählt ins Budget von»).
- **Automatische Regeln aus Wallet** werden übernommen und nachgeführt (Stichwörter, Ausgabe/Einnahme, Kategorie oder Überweisung, Konto).
- **Ausgabe · Einnahme · Übertrag:** Neue Buchung wie in Wallet mit drei Arten. Übertrag von Konto auf Konto zählt nicht als Ausgabe und geht als Überweisung an Wallet.

## 1.27.0
- **Ruhigere Startseite:** Saldo oben, darunter alle Konten als übersichtliche Liste mit vollem Namen (statt bunter Kacheln), gruppiert nach Bedeutung. Konten, die nicht zählen, sind grau.
- **Weniger Karten:** Standardmässig nur Bevorstehende Zahlungen, Letzte Einträge, Ausgabenstruktur und Finanz-Coach. Weitere Karten unten über «Startseite anpassen» ein- oder ausschalten.
- **Menü neu geordnet:** oben das Tägliche (Startseite, Buchungen, Konten, Analyse, Kalender), dann «Geld planen», «Import & Ordnung». Selteneres liegt unter «Weitere» (eingeklappt).
- Kleinere Knöpfe, einheitliche Abstände und Schriftgrössen.

## 1.26.1
- **Korrektur: fehlende Konten.** Wallet liefert die Kontenliste seitenweise, die App las bisher nur die erste Seite. Konten auf weiteren Seiten – z. B. das Sparkonto – fehlten. Jetzt kommen alle Konten.

## 1.26.0
- **Du bestimmst, welche Konten zählen:** Auf der Seite «Konten» hat jedes Konto einen Schalter «zählt im Saldo». Deine Wahl bleibt – der Abgleich überschreibt sie nicht mehr.
- **Saldo** zählt alle Konten, die du eingeschaltet hast (auch Konten, die es nur in der App gibt).
- **Kein Konto mehr unter falschem Namen:** Konten heissen wie in Wallet (ausser du hast eines selbst umbenannt). War ein Konto falsch zugeordnet, sieht man es jetzt sofort.
- Einstellungen → Wallet-Verbindung zeigt die Zuordnung aller Konten und meldet fehlende – mit «Fehlende Konten neu anlegen».

## 1.25.0
- **Abgleich in Sekunden:** Solange die App offen ist, prüft sie alle 20 Sekunden die Kontostände. Ändert sich etwas, holt sie sofort die neuen Buchungen – Stände und Buchungen sind innert Sekunden gleich.
- Eigene Buchungen werden nach 1 Sekunde übertragen, die Stände danach sofort neu geholt.
- Die Statuszeile zeigt, vor wie vielen Sekunden zuletzt abgeglichen wurde.

## 1.24.0
- **Wallet nur noch in den Einstellungen:** Startseite, Konten, Plus-Menü, Hinweise und Meldungen erwähnen Wallet nicht mehr – die Verbindung arbeitet unsichtbar im Hintergrund.
- «Wallet-Verbindung» steht jetzt im Menü unter **Einstellungen**, zusammen mit den Einmal-Werkzeugen (Kategorien und Regeln übernehmen).
- Die Kachel «Konten wie in Wallet» entfällt – neue Konten kommen automatisch.

## 1.23.0
- **Nichts mehr bestätigen:** Der Wallet-Abgleich läuft still im Hintergrund – keine «OK»-Meldung nach jedem Abgleich, keine Abfrage für neue Konten mehr.
- **Sofort aktuell:** Nach dem Entsperren werden Wallet und Web direkt abgeglichen.
- **Konten nach Bedeutung gruppiert:** Zahlungskonten & Bargeld, Sparen & Haushalt, Karten, Fremdwährung, Vorsorge & Anlagen. Gruppe pro Konto änderbar (Konto antippen → Aussehen).
- Korrektur: Konten mit «PostFinance» im Namen wurden fälschlich als Kredit erkannt.

## 1.22.0
- **Jedes Wallet-Konto einzeln:** Wenn früher mehrere Wallet-Konten auf demselben App-Konto landeten (z. B. Bargeld CHF, EUR, USD) oder auf «nicht übernehmen» standen, bekommt jetzt jedes sein eigenes Konto in der richtigen Währung. Die Buchungen werden nachgeholt und richtig zugeordnet.
- **Geplante Zahlungen aus Wallet** erscheinen bei «Bevorstehende geplante Zahlungen», im Kalender und im Ausblick.
- Weniger Anfragen an Wallet pro Abgleich.

## 1.21.0
- **Kontostände genau wie in Wallet:** Bei jedem Abgleich (alle 3 Minuten) übernimmt die App die echten Stände aller Wallet-Konten – auch Kreditkarte, Fremdwährung (EUR, CAD, USD) und Säule 3a. Kein Nachrechnen, keine Differenz mehr.
- **Konten automatisch eröffnet:** Neue Wallet-Konten werden selbst angelegt – mit Name, Währung, Farbe und Kontoart. Reihenfolge, Farbe und «in Statistik» bleiben mit Wallet gleich.
- **Saldo oben** wie in Wallet und eine **Statuszeile**: «Synchron mit Wallet · vor 2 Min.» oder deutlich «Nicht synchron», wenn die Web-Version noch nicht mit dem Handy verbunden ist.
- Währungszeichen wie in Wallet (CA$, $), lange Beträge passen in die Kacheln.

## 1.20.0
- **Wallet automatisch in beide Richtungen:** Kein «Jetzt abgleichen» mehr nötig. Neue Wallet-Buchungen kommen alle 3 Minuten (und beim Öffnen) von selbst in die App.
- **Nur noch einmal erfassen:** Was du hier (oder in der Web-Version) erfasst, änderst oder löschst, trägt das Handy automatisch auch in Wallet ein – mit Konto, Kategorie und Notiz. Keine Doppelten beim Zurückholen.
- Gilt für Buchungen ab heute. Ausschalten unter Mehr → Wallet-Verbindung («App → Wallet»).

## 1.19.0
- **Geräte-Sync live:** Handy und Web sind innert Sekunden auf dem gleichen Stand. Änderungen werden nach 1 Sekunde hochgeladen, geöffnete Geräte holen sie innert 5 Sekunden – mit kurzer Meldung «Aktualisiert».
- Übertragen wird weiterhin nur die verschlüsselte Datei in deinem privaten GitHub-Repository.

## 1.18.0
- **Sperrbildschirm nur mit Fingerabdruck:** Beim Öffnen erscheint direkt die Fingerabdruck-Abfrage – kein PIN-Feld, keine Tastatur.
- Klappt der Fingerabdruck nicht oder brichst du ab, erscheint die PIN mit Zahlen-Tastatur. Auch über «Mit PIN entsperren» jederzeit möglich.
- Neue PINs bestehen nur aus Zahlen.

## 1.17.0
- **Verträge und Rechnungen hochladen** (Plus-Knopf → «Rechnung, Vertrag oder Beleg»): Foto **oder PDF**, z. B. direkt aus dem E-Mail.
- Die App erkennt selbst, ob es eine **einmalige Rechnung**, ein **Abo**, eine **wiederkehrende Zahlung** (Prämie, Miete, Nebenkosten) oder **Raten** sind – samt Rhythmus (monatlich, vierteljährlich, jährlich …), Betrag, Fälligkeit, Laufzeit und Kündigungsfrist. Sie sagt dir auch, warum (z. B. «CHF 49.90 pro Monat» im Text, schon 5× bezahlt).
- Ein Tipp genügt: Einmalige Rechnungen kommen zu den offenen Rechnungen, Abos und wiederkehrende Zahlungen werden zum Dauerauftrag. Gibt es den Dauerauftrag schon, wird nur der Betrag aktualisiert.
- Die Glocke erinnert dich 30 Tage vor Ablauf der Kündigungsfrist.
- QR-Rechnungen werden auch in PDFs exakt gelesen. Alles passiert auf dem Gerät.

## 1.16.0
- **Sofort sperren:** Wenn du die App verlässt (wegwischen, andere App öffnen, Bildschirm aus), sperrt sie sich sofort. Beim Zurückkommen entsperrst du mit dem Fingerabdruck. Alles ist bereits verschlüsselt gespeichert.
- Ausnahmen, damit nichts verloren geht: Foto aufnehmen, Datei auswählen, Teilen und die Fingerabdruck-Abfrage.
- Einstellbar unter Einstellungen → Daten & Sicherheit → «Sperren, wenn ich die App verlasse».

## 1.15.0
- **Finanz-Coach** (Menü → Finanz-Coach): rechnet aus deinen echten Zahlen, was dich finanziell am meisten weiterbringt – klar und direkt.
  - **Lage-Check:** Punktzahl 0–100 aus 5 Säulen: Monat im Plus, Notgroschen, Schulden, Sparquote, Säule 3a.
  - **Dein Weg:** Stufenplan von «jeden Monat im Plus» über Notgroschen und Schuldenabbau bis zu Säule 3a und grossen Zielen. Der aktuelle Schritt ist markiert.
  - **Wochenaufgaben:** jede Woche bis zu 4 konkrete Aufgaben (z. B. Ausgabengrenze für eine Kategorie, Extra-Zahlung auf die Kreditkarte) zum Abhaken, mit Fortschritt und Serie.
  - **Schuldenplan:** höchster Zins zuerst, mit Datum «schuldenfrei» und Zinsen bis dahin. Zeigt, was jede zusätzliche CHF 100 bringt.
  - **Sparpotenzial:** wo du konkret sparen kannst und wie sich die Sparquote verändert. «Automatisch sparen» als Dauerauftrag mit einem Tipp.
  - **Säule 3a:** Einzahlungen dieses Jahr, Rest bis zum Maximum (CHF 7'258), geschätzte Steuerersparnis und Erinnerung am 15.12.
  - **Grosse Ziele:** zeigt, ob ein Ziel realistisch ist, wie viel pro Monat nötig ist und wann es erreichbar wäre.
- Spartipps schlagen keine Kürzungen bei Gesundheit, Versicherungen, Steuern oder Miete mehr vor.

## 1.14.0
- **Finanz-Assistent** (Menü → Finanz-Assistent): rechnet direkt auf dem Handy, ohne KI-Dienst im Internet.
  - **Prognose Monatsende:** Was du bis Ende Monat voraussichtlich ausgibst, was übrig bleibt und welche Budgets kippen.
  - **Prognose 12 Monate:** Erwarteter Kontostand mit Bandbreite «Vorsichtig» bis «Gut», inkl. Saison (Steuern, Ferien).
  - **Kaufverhalten:** teuerster Wochentag, Wochenende, Kleinbeträge, Monatsanfang vs. Ende, Muss · Brauch · Will, wo du am meisten kaufst, was gestiegen oder gesunken ist, Preiserhöhungen bei wiederkehrenden Zahlungen.
  - **Spartipps** aus deinen eigenen Zahlen.
  - **KI-Zuordnung:** Schlägt für Buchungen ohne Kategorie die passende vor – gelernt aus deinen bisherigen Buchungen.
  - **Frag die App:** z. B. «Wie viel habe ich im Oktober für Restaurant ausgegeben?» oder «Wie viel bleibt bis Monatsende?».
  - Kurzer Blick auf der Startseite.
- **Labels:** Buchungen mit eigenen Labels versehen (z. B. ferien-2026, geschenk) und unter Menü → Labels zusammen anschauen.
- **Buchung aufteilen:** Einen Einkauf auf mehrere Kategorien verteilen (Buchung antippen → «Auf mehrere Kategorien aufteilen»). Der Kontostand bleibt gleich.
- **Mitteilungen aufs Handy** (bei der Glocke einschalten): fällige Rechnungen, geplante Zahlungen, Warnung bei Minus, Monatsrückblick. Standard ohne Namen und Beträge.
- **Konto-Aussehen:** Name, Farbe, Symbol und Kontoart ändern (Konto-Kachel antippen → «Name, Farbe & Symbol ändern»).
- **Web-Version:** Entsperren mit Fingerabdruck, Gesichtserkennung oder Windows Hello.

## 1.13.0
- **Daueraufträge & Lohn** (Menü → Geplante Zahlungen): Miete, Krankenkasse, Abos und deinen Lohn mit Rhythmus erfassen. Kommt die Zahlung per Bank-Import, gilt sie automatisch als erledigt.
- **Abo-Erkennung:** Die App findet wiederkehrende Zahlungen in deinen Buchungen und schlägt sie mit «Übernehmen» als Dauerauftrag vor.
- **Glocke mit Hinweisen** oben rechts: fällige Rechnungen, Budget überschritten oder zu schnell aufgebraucht, ungewöhnlich hohe Ausgaben, Konto droht ins Minus, fehlende Daueraufträge.
- **«Bis zum Lohn»** auf der Startseite: wie viel pro Tag bis zum nächsten Lohn frei bleibt.
- **Kalender** (Menü): Ausgaben und Einnahmen pro Tag, geplante Zahlungen als Punkt.
- **Schnell erfassen:** Häufige eigene Buchungen erscheinen als Vorlagen im Plus-Menü.
- Ausblick zählt jetzt auch Lohn und Einnahmen mit.

## 1.12.0
- Vermögen in CHF (Startseite und Statistik → Saldo): alle Konten mit Stand, Kurs und Wert in CHF. Oben Saldo (wie bei Wallet nur Konten «in Statistik»), Guthaben total, Schulden und Netto.
- Fremdwährungen (EUR, USD, CAD …) werden zum Tageskurs der Europäischen Zentralbank in CHF umgerechnet und zählen mit. Eigener Kurs pro Währung möglich (Kurs antippen).
- Umrechner: Betrag eingeben, Währung wählen – sofort in CHF und zurück.
- Konten-Datei: Beim Übernehmen der Wallet-Konten können jetzt auch Stand, Farbe, «in Statistik» und Kontoart mitkommen.

## 1.11.0
- Woche · Monat · Jahr: Buchungen und Statistik lassen sich wochenweise (Mo–So), monatsweise oder jahresweise anschauen und mit ‹ › blättern. Die gleitenden Zeiträume (7T, 30T, 12W, 6M, 1J) bleiben.
- Kategorien wie in Wallet (Menü → Import): Die App liest deine Wallet-Kategorien aus den Wallet-Buchungen, ordnet sie den Wallet-Hauptkategorien zu (Essen & Getränke, Wohnen, Finanzausgaben …) und legt sie an. Passt eine bestehende Kategorie, wird sie umbenannt – dein Budget bleibt erhalten. Alle Wallet-Buchungen werden neu zugeordnet.
- Ausgabenstruktur wahlweise nach Kategorien oder nach Hauptkategorien wie bei Wallet.
- Automatische Regeln aus deinen Wallet-Buchungen (Menü → Import oder Automatische Regeln): Händler, die in Wallet immer gleich zugeordnet waren, werden zu Regeln für deine Bankdateien.

## 1.10.0
- Konten wie in Wallet übernehmen (Startseite → Kachel «Konten wie in Wallet», oder Seite Konten): Anzahl, Namen, Reihenfolge, Farben, Kontoart und Währung.
- Quelle: deine Wallet-Verbindung (mit Farben und Reihenfolge) oder ein Wallet-Export (CSV). Die App schlägt vor, welches Wallet-Konto zu welchem bestehenden Konto gehört – du kannst alles anpassen, mit ▲▼ sortieren und Konten ohne Buchungen (z. B. Bargeld USD) hinzufügen.
- Nichts wird gelöscht: Konten, die es nur in dieser App gibt (z. B. für die Planung), kommen ans Ende.
- Konten in Fremdwährung (EUR, USD …) zeigen ihren Stand in der eigenen Währung. Konten «nicht in Statistik» erscheinen grau wie bei Wallet und zählen nicht in Summen und Anzeigen.
- Neue Wallet-Importe landen automatisch auf dem zugeordneten Konto.

## 1.9.0
- Startseite wie die Wallet-App: oben Reiter «Konten» und «Budgets & Ziele», Konten als kompakte Kacheln mit Symbol (3 pro Reihe), Schnellzugriffe (Ausgaben, Geplante Zahlungen, Budgets, Ziele, Konten).
- Übersicht mit Anzeigen wie im Wallet-Dashboard: Verfügbar, Cashflow, Ausblick 7 Tage, Ausgaben, Kredit und Schuld.
- Auf der Startseite: Ausgabenstruktur der letzten 30 Tage, letzte Einträge mit Datum, Kontostand-Trend und bevorstehende geplante Zahlungen (offene Rechnungen, feste Kosten am üblichen Tag, Jahreskosten).
- Statistik wie in der Wallet-App: Reiter Saldo, Ausblick, Cashflow, Ausgaben und Kredit. Unten eine Leiste für den Zeitraum (7T, 30T, 12W, 6M, 1J, blättern oder eigene Daten) sowie Konten und Filter.
- Neu: Kontostand nach Konten, erwarteter Kontostand der nächsten 30 Tage, Schulden mit ungefähren Zinsen pro Monat.

## 1.8.1
- Schriftgrössen überarbeitet: ruhiger und einheitlich. Grosse Beträge, Überschriften, Kacheln, Listen und Knöpfe sind kleiner, damit mehr auf den Bildschirm passt.

## 1.8.0
- Neue Seite «Analyse» wie bei Wallet (Menü → Analyse): Zeitraum wählbar (7 Tage, 30 Tage, Monat, 3 Monate, Jahr) und mit den Pfeilen blättern.
- Kennzahlen mit Vergleich zum vorherigen Zeitraum: Einnahmen, Ausgaben, Cashflow, Sparquote, Ø Ausgaben pro Tag.
- Kontostandtrend, Periodenvergleich (aktuell, vorheriger Zeitraum, vor einem Jahr – für Cashflow, Ausgaben oder Einnahmen), Cashflow-Trend und Ausgabenstruktur. Antippen zeigt die Werte des Tages.
- Muss · Brauch · Will: Jede Kategorie ist eingeteilt (änderbar unter Budgets & Ziele → Muss · Brauch · Will). Die Karte «Art der Ausgaben» zeigt, wie viel du wofür ausgibst.
- Nutzung der Kreditlimits, Top-Händler und letzte Einträge.
- Bericht: Einnahmen und Ausgaben pro Kategorie, gruppiert nach Muss, Brauch und Will, mit Vergleich zum vorherigen Zeitraum.
- Filter wie bei Wallet: Suche, Konto, Kategorie, Muss/Brauch/Will, Betrag von–bis, Überträge ein- oder ausschliessen.

## 1.7.0
- Fingerabdruck schaltet sich automatisch ein: Nach dem Festlegen oder Eingeben der PIN fragt Android einmal nach dem Finger – danach öffnest du die App nur noch mit dem Finger. Ausschalten weiterhin in den Einstellungen.
- Buchungen wie bei Wallet: Symbol pro Kategorie, Kategorie fett, Händler darunter, Konto rechts, Ausgaben rot und Einnahmen grün, Tage mit «Heute» und «Gestern».
- Oben auf der Buchungsseite: Ausgaben, Einnahmen und Saldo des Monats; Suche und Kontofilter in einer Zeile.
- Runder Plus-Knopf öffnet wie bei Wallet ein Auswahlblatt: Buchung erfassen, Rechnung fotografieren, Bankdatei hochladen. Die grossen Knopf-Reihen sind weg.
- Einheitliche, gut antippbare Knöpfe und Eingabefelder; doppelte Seitenüberschriften auf dem Handy entfernt.

## 1.6.0
- Neu: Geräte-Sync. Handy, Tablet und PC haben den gleichen Stand. Beim Öffnen holt die App die neuesten Daten, Änderungen werden nach wenigen Sekunden gespeichert.
- Ablage nur als verschlüsselte Datei (AES-256) in deinem eigenen privaten GitHub-Repository. Der Schlüssel liegt nur auf deinen Geräten. Öffentliche Repositories werden abgelehnt.
- Einrichten: Menü → Einstellungen → Daten & Sicherheit → Geräte-Sync. Weitere Geräte verbinden sich mit dem Verbindungscode (auch direkt auf dem Startbildschirm).
- Fingerabdruck: Nach dem Entsperren mit PIN bietet die App jetzt direkt an, künftig mit dem Fingerabdruck zu öffnen. Fehler werden genau angezeigt.

## 1.5.0
- Wallet-Export (CSV): Die Wallet-Kategorien werden jetzt automatisch den Kategorien der App zugeordnet (z. B. Restaurant, Lebensmittel, Öffentliche Verkehrsmittel → Arbeitsweg, Einkommen, Überträge).
- Besserer Text bei Wallet-Buchungen (Bankbeschreibung statt nur «Buchung»), Fremdwährungen werden in CHF übernommen.
- Neue Seite «Kategorien zuordnen» (Menü → Import): eine Zeile pro Wallet-Kategorie bzw. Händler, jede Wahl wird sofort gespeichert. Knopf «Automatisch zuordnen» für schon importierte Buchungen.
- Datei nochmals hochladen ist sicher: Es entsteht nichts doppelt, schon importierte Buchungen werden nachträglich zugeordnet. Buchungen, die schon aus einer PostFinance-Datei da sind, werden aus Wallet nicht nochmals übernommen.

## 1.4.3
- Wichtige Korrektur: Die Verbindung zu den Android-Funktionen war fehlerhaft. Jetzt funktionieren Wallet-Verbindung, Fingerabdruck, Zurück-Taste, Sperre beim Verlassen der App, Backup teilen und Screenshots erlauben.

## 1.4.2
- Wallet-Verbindung robuster: Token wird automatisch bereinigt (z. B. «Bearer …», Leerzeichen), genaue Fehlermeldungen mit Fehlercode, automatische Wiederholung, wenn Wallet die Daten noch vorbereitet.
- Neu auf der Wallet-Seite: «Verbindung testen» und «Token ändern».

## 1.4.1
- Galaxy S24 und neuere Handys: Nichts liegt mehr unter der Statusleiste oben oder der Navigationsleiste unten. Symbole der Leisten passend hell/dunkel.
- Neue Versionen werden bei jedem Öffnen der App gesucht (statt nur alle 12 Stunden). Die installierte Version steht oben im Menü.
- Hinweis «Wallet verbinden» auf der Startseite.

## 1.4.0
- Menü links wie bei Wallet: über ☰ oben links, Gruppen einklappbar (Geplante Zahlungen, Budgets & Ziele, Konten, Planung, Import, Einstellungen). Auf dem PC lässt sich das Menü schmal stellen.
- Seitentitel oben in der grünen Leiste.
- Automatische Regeln wie bei Wallet: «Text enthält …», nur Ausgabe/Einnahme, Konto, Betrag von–bis → Kategorie, Übertrag oder ignorieren. Reihenfolge änderbar, auf alte Buchungen anwendbar.
- Wallet-Verbindung: Buchungen direkt aus Wallet by BudgetBakers übernehmen – einmalig alles oder automatisch beim Öffnen. Was schon per Bankdatei da ist, wird nicht doppelt übernommen.
- Screenshots lassen sich für 10 Minuten erlauben (Einstellungen → Daten & Sicherheit).

## 1.3.0
- Entsperren mit Fingerabdruck (Daten & Sicherheit → «Mit Fingerabdruck entsperren»). Die PIN liegt dafür verschlüsselt im Sicherheitschip des Handys.
- Neue Seite «Budget» wie bei Wallet: pro Kategorie ausgegeben, geplant und «noch übrig», dazu Betrag pro Tag.
- Neue Seite «Statistik»: Einnahmen und Ausgaben pro Monat, Ausgaben nach Kategorie, Zeitraum wählbar.
- Richtige Symbole in der Navigation statt Schriftzeichen; «Mehr» neu geordnet.
- Breite Tabellen lassen sich auf dem Handy seitlich schieben, die erste Spalte bleibt stehen.
- Überträge zwischen eigenen Konten werden überall lesbar angezeigt.

## 1.2.1
- App-Sperre einstellbar: Wenn du die App kurz verlässt, musst du die PIN nicht mehr jedes Mal eingeben. Standard: erst nach 30 Minuten. Wählbar von 1 Minute bis «erst wenn die App neu startet» (Daten & Backup → App-Sperre).
- Sperre bei Nichtbenutzung (App offen) ebenfalls bis 1 Stunde oder «nie» einstellbar.

## 1.2.0
- Neues Aussehen im Stil von Wallet: farbige Kontenkacheln, grüne Kopfzeile, runder Plus-Knopf.
- Startseite mit Kontostand-Verlauf der letzten 30 Tage (antippen zeigt den Stand des Tages), Ausgaben-Ring nach Bereich, letzten Buchungen und Budgets.
- Buchungen zeigen pro Tag die Summe.
- Unten in der Leiste neu «Statistik»; «Wünsche» findest du unter «Mehr».

## 1.1.0
- Neue Startseite wie bei Wallet: Kontostände, letzte Buchungen nach Tag, Monatsbudget und offene Rechnungen auf einen Blick.
- Bankdateien hochladen: CSV von PostFinance (Privatkonto, Sparkonto, Kreditkarte), Wallet und anderen Banken – unverändert, so wie von der Bank geladen. Mehrere Dateien auf einmal.
- Schon vorhandene Buchungen werden erkannt und übersprungen. Überträge zwischen eigenen Konten und Kreditkarten-Zahlungen zählen nicht doppelt.
- Kategorien werden automatisch vergeben und die App lernt pro Händler dazu.
- Rechnungen fotografieren: QR-Rechnungen werden exakt gelesen, Kassenzettel per Texterkennung – alles auf dem Gerät, Fotos werden nicht gespeichert.
- Offene Rechnungen mit Fälligkeit und Warnung, wenn das Konto nicht reicht. Beim Bank-Import werden bezahlte Rechnungen automatisch erkannt.
- Budget aus der Excel-Planung übernehmen (z. B. 2027).

## 1.0.0
- Erste Android-Version der Finanzen-App
- Daten nur auf dem Handy, verschlüsselt mit deiner PIN (AES-256)
- Sperrt sich automatisch, wenn die App 1 Minute im Hintergrund war
- Keine Screenshots, keine Vorschau in «Zuletzt verwendet»
- Backup verschlüsselt speichern und teilen (z. B. Google Drive, Mail)
- Topf «Unter Leuten», Wünsche mit Kategorien und Rangfolge
- Update-Funktion: Die App meldet neue Versionen selbst
