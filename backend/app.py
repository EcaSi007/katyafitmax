import base64
import json
from fastapi import FastAPI, UploadFile, File, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from openai import OpenAI
from .settings import settings
from .db import engine, get_db, Base
from .models import FoodLog, Workout
from .schemas import FoodLogOut, WorkoutOut, WorkoutIn

app = FastAPI(title="AI Fitness MVP")

# CORS
origins = [o.strip() for o in settings.ALLOWED_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins if origins else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# DB init
Base.metadata.create_all(bind=engine)

# OpenAI client
client = OpenAI(api_key=settings.OPENAI_API_KEY)

SYSTEM_PROMPT = (
    "You are a nutrition analyst. Given a single food photo, identify foods, "
    "estimate portion sizes, then output a JSON with keys: description (string), "
    "calories (float kcal), protein_g, fat_g, carbs_g (floats, grams). "
    "If uncertain, provide best estimates and mention uncertainty in description."
)

@app.post("/analyze", response_model=FoodLogOut)
async def analyze_food_image(image: UploadFile = File(...), db: Session = Depends(get_db)):
    data = await image.read()
    image_name = image.filename

    b64 = base64.b64encode(data).decode("utf-8")
    data_url = f"data:{image.content_type};base64,{b64}"

    response = client.responses.create(
        model=settings.OPENAI_MODEL,
        input=[
            {"role": "system", "content": [{"type": "text", "text": SYSTEM_PROMPT}]},
            {
                "role": "user",
                "content": [
                    {"type": "input_text", "text": "Analyze this food photo. Return JSON only."},
                    {"type": "input_image", "image_url": data_url},
                ],
            },
        ],
        response_format={"type": "json_object"},
    )

    # Extract model text safely across SDK versions
    text = None
    try:
        text = response.output[0].content[0].text  # may differ by SDK version
    except Exception:
        text = getattr(response, "output_text", None) or str(response)

    try:
        obj = json.loads(text)
    except Exception:
        obj = {"description": text, "calories": None, "protein_g": None, "fat_g": None, "carbs_g": None}

    log = FoodLog(
        image_name=image_name,
        description=obj.get("description"),
        calories=_f(obj.get("calories")),
        protein_g=_f(obj.get("protein_g")),
        fat_g=_f(obj.get("fat_g")),
        carbs_g=_f(obj.get("carbs_g")),
        raw_response=text,
    )
    db.add(log)
    db.commit()
    db.refresh(log)

    return FoodLogOut.model_validate(log)

def _f(x):
    try:
        return float(x) if x is not None else None
    except Exception:
        return None

# ==== Workouts ====
@app.post("/workouts", response_model=WorkoutOut)
async def create_workout(payload: WorkoutIn, db: Session = Depends(get_db)):
    w = Workout(**payload.model_dump())
    db.add(w)
    db.commit()
    db.refresh(w)
    return WorkoutOut.model_validate(w)

@app.get("/workouts", response_model=list[WorkoutOut])
async def list_workouts(db: Session = Depends(get_db)):
    rows = db.query(Workout).order_by(Workout.date_iso.desc(), Workout.id.desc()).limit(100).all()
    return [WorkoutOut.model_validate(r) for r in rows]

@app.get("/health")
async def health():
    return {"status": "ok"}
