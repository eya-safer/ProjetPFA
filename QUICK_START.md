# Quick start local

1. Demarrez PostgreSQL local et creez `prescription_db`.
2. Lancez toute la stack:

```powershell
.\START_ALL.ps1
```

Services:

- AI: `http://localhost:8000`
- Backend: `http://localhost:8080`
- API health: `http://localhost:8080/api/health`
- Frontend: Expo via `front2`

Verifier:

```powershell
python check_services.py
```
