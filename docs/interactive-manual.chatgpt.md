# GPT Superman Supervisor - Interaktives Handbuch

## Schnellstart

```bash
# 1. Projekt klonen
git clone git@github.com:devshift-stack/GPT_SupermanV1.git
cd GPT_SupermanV1

# 2. Dependencies installieren
npm install

# 3. Environment konfigurieren
cp .env.example .env
# .env bearbeiten und API-Keys eintragen

# 4. Server starten
npm run dev

# 5. Browser öffnen
open http://localhost:3000
```

## API Endpoints

### Health Check
```bash
curl http://localhost:3000/api/health
```

### Task erstellen
```bash
curl -X POST http://localhost:3000/api/supervisor/task \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Erkläre mir Quantencomputing", "provider": "openai"}'
```

### Task-Status abrufen
```bash
curl http://localhost:3000/api/supervisor/task/{taskId}
```

### Alle Tasks auflisten
```bash
curl http://localhost:3000/api/supervisor/tasks
```

### Statistiken
```bash
curl http://localhost:3000/api/supervisor/stats
```

## Provider Konfiguration

| Provider | API Key Variable | Modelle |
|----------|------------------|---------|
| OpenAI | OPENAI_API_KEY | gpt-4, gpt-4-turbo, gpt-3.5-turbo |
| Anthropic | ANTHROPIC_API_KEY | claude-3-opus, claude-3-sonnet, claude-3-haiku |
| OpenRouter | OPENROUTER_API_KEY | Alle via OpenRouter verfügbaren Modelle |

## Architektur

```
GPT_SupermanV1/
├── server/           # Express API Server
│   ├── app.js        # Express App Konfiguration
│   ├── index.js      # Server Entry Point
│   └── routes/       # API Routen
├── supervisor/       # Core Supervisor Logic
│   └── src/
│       ├── Supervisor.js     # Hauptorchestrator
│       ├── Queue.js          # Task-Queue (in-memory)
│       ├── Storage.js        # SQLite Persistenz
│       ├── ProviderWrapper.js # Multi-Provider API
│       └── Knowledge.js      # Knowledge-Base
├── public/           # Frontend
├── data/             # SQLite Datenbanken
└── tests/            # Jest Tests
```

## Erweiterte Nutzung

### Task mit Model-Auswahl
```javascript
{
  "prompt": "Schreibe ein Gedicht",
  "provider": "anthropic",
  "options": {
    "model": "claude-3-opus-20240229",
    "maxTokens": 1000,
    "temperature": 0.9,
    "saveToKnowledge": true
  }
}
```

### Knowledge durchsuchen
Die Knowledge-Base speichert alle Prompts und Responses für spätere Suche.

## Troubleshooting

**Server startet nicht?**
- Prüfe ob Port 3000 frei ist: `lsof -i :3000`
- Prüfe Node Version: `node -v` (>=18 erforderlich)

**API-Fehler?**
- Prüfe API-Keys in `.env`
- Prüfe Logs: `npm run dev` zeigt Fehler an

**Datenbank-Fehler?**
- Lösche `data/*.db` und starte neu
