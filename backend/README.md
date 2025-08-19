# Backend (FastAPI)

## Local run
```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export DATABASE_URL=postgresql+psycopg2://USER:PASSWORD@HOST:5432/DBNAME
export OPENAI_API_KEY=sk-...
uvicorn backend.app:app --host 0.0.0.0 --port 8000 --reload
```
