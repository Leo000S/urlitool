# Urlaubsbingo

Mobile Web-App für Urlaubsbingo mit Fotogalerie.

## Features

- **Festes Team** — Laura, Jonas, Jones, Oli, Max, Sonja, Vali, Emilia, Leo, Eli, Matze
- **Geheime Wetten** — beim Einreichen auswählen, wer den Vorschlag nicht sehen darf
- **Duplikat-Hinweise** — bestehende Vorschläge werden beim Einreichen angezeigt (gefiltert)
- **Bingo** — 5 Felder wählen, abhaken, erster mit 5 Treffern gewinnt
- **Private Fotos** — jeder lädt bis zu 4 Fotos hoch, nur für sich sichtbar
- **Host (Leo)** — Fotos freigeben, Abstimmung starten/beenden
- **Foto-Abstimmung** — nach Freigabe Punkte vergeben (♥), nicht für eigene Fotos

## Lokal starten

```bash
npm install
npm run db:push
npm run dev
```

App läuft auf [http://localhost:3000](http://localhost:3000).

## Umgebungsvariablen

Kopiere `.env.example` nach `.env`:

| Variable | Beschreibung |
|----------|--------------|
| `DATABASE_URL` | SQLite lokal: `file:./dev.db` |
| `SUPABASE_URL` | Optional: Supabase-Projekt-URL für Foto-Storage |
| `SUPABASE_SERVICE_KEY` | Optional: Supabase Service Role Key |

Ohne Supabase werden Fotos lokal in `public/uploads/` gespeichert (gut für Entwicklung).

## Deployment (Free Tier)

1. **Vercel** — App hosten
2. **Turso** oder **Supabase Postgres** — Datenbank (`DATABASE_URL`)
3. **Supabase Storage** — Bucket `photos` anlegen (öffentlich lesbar)

Beispiel Supabase Storage Bucket-Policy: Public read, authenticated/service write.

## Spielablauf

1. Host erstellt Spiel und teilt den 6-stelligen Code
2. Alle treten in der Lobby bei
3. Host startet Vorschlagsphase → alle reichen Ideen ein
4. Host startet Auswahl → jeder wählt 5 Felder
5. Automatisch Start der Urlaubsphase wenn alle gewählt haben
6. Vorschläge abhaken, Fotos hochladen, Bingo!
