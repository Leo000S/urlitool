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

Kopiere `.env.example` nach `.env` und trage deine Supabase-Werte ein:

| Variable | Beschreibung |
|----------|--------------|
| `DATABASE_URL` | Supabase Postgres (Transaction pooler, Port 6543) |
| `DIRECT_URL` | Supabase Postgres (Direct, Port 5432) — nur lokal für `npm run db:push`, **nicht auf Vercel** |
| `SUPABASE_URL` | Supabase Project URL |
| `SUPABASE_SERVICE_KEY` | Supabase Service Role Key (geheim!) |

Ohne `SUPABASE_URL` / `SUPABASE_SERVICE_KEY` werden Fotos lokal in `public/uploads/` gespeichert (nur für lokale Entwicklung ohne Storage).

Nach dem Anlegen des Supabase-Projekts einmalig:

```bash
npm run db:push
```

## Deployment

1. Supabase-Projekt + Storage-Bucket `photos` anlegen (siehe Anleitung vom Agent)
2. Env-Vars in **Vercel** setzen (`DATABASE_URL`, `DIRECT_URL` optional lokal, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`)
3. Repo importieren und deployen

## Spielablauf

1. Host erstellt Spiel und teilt den 6-stelligen Code
2. Alle treten in der Lobby bei
3. Host startet Vorschlagsphase → alle reichen Ideen ein
4. Host startet Auswahl → jeder wählt 5 Felder
5. Automatisch Start der Urlaubsphase wenn alle gewählt haben
6. Vorschläge abhaken, Fotos hochladen, Bingo!
