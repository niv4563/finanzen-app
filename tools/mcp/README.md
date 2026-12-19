# Finanzen – KI-Schnittstelle (nur lesen)

Ein kleiner Dienst auf deinem **PC**. Er liest einen **verschlüsselten Auszug** der App und beantwortet Fragen einer KI (z. B. Claude Desktop).
Er kann **nichts ändern**, braucht **kein Netzwerk** und ist von aussen **nicht erreichbar**. Kosten: keine.

## Was die KI sieht
- Konten mit Stand, Buchungen (Empfänger/Zahler, Kategorie, Bemerkung, Buchungstext), Budgets, Abos, Ziele.
- **Kontonummern, IBAN, Kartennummern, lange Referenzen: nur die letzten 8 Zeichen**, alles davor ist X.
- Nie: Token, Schlüssel, Passwörter, Geräte-Geheimnisse.
- Die Daten sind der Stand **zum Zeitpunkt des Auszugs**, nicht live. Für aktuelle Zahlen einen neuen Auszug speichern.

## Einrichten (einmalig)
1. In der App: **Daten → KI-Schnittstelle → Auszug speichern**. Passwort wählen (mind. 8 Zeichen). Die Datei `Finanzen_KI_Auszug_…_verschluesselt.json` auf den PC legen, in einen Ordner, der nicht synchronisiert oder veröffentlicht wird.
2. Auf dem PC wird **Node.js** (Version 18 oder neuer) gebraucht.
3. In Claude Desktop: **Einstellungen → Entwickler → Konfiguration bearbeiten** und eintragen (Pfade anpassen):

```json
{
  "mcpServers": {
    "finanzen": {
      "command": "node",
      "args": ["C:\\Pfad\\zu\\tools\\mcp\\finanzen-mcp.js"],
      "env": {
        "FINANZEN_AUSZUG": "C:\\Pfad\\zu\\Finanzen_KI_Auszug_2026-12-19_verschluesselt.json",
        "FINANZEN_PASSWORT": "dein-passwort"
      }
    }
  }
}
```

Das Passwort steht dann in dieser Konfigurationsdatei auf **deinem** PC. Diese Datei nie weitergeben, nie in ein Repository legen.
4. Claude Desktop neu starten. Frage zum Beispiel: «Wofür habe ich im Mai am meisten ausgegeben?» oder «Wie steht mein Budget für Lebensmittel?».

## Werkzeuge (alle nur lesend)
`uebersicht`, `konten`, `buchungen` (Filter: Zeitraum, Konto, Kategorie, Text, Betrag), `summe_nach_kategorie`, `monatsverlauf`, `budget_vergleich`, `top_empfaenger`, `offene_buchungen`, `abos_und_ziele`.

## Sicherheit
- Der Auszug ist mit AES-256-GCM verschlüsselt (Schlüssel aus dem Passwort, PBKDF2-SHA256, 600'000 Runden).
- Der Dienst hat keine Abhängigkeiten, schreibt nichts, öffnet keine Verbindung und startet keine anderen Programme (der Test `ki` prüft das auch am Quelltext).
- Was die KI abfragt, geht an den KI-Anbieter. Wer das nicht will, speichert keinen Auszug oder löscht die Datei.
- Es gibt **keine** Schreib-Werkzeuge. Das ist Absicht und wird nur mit ausdrücklicher Freigabe des Besitzers geändert.
