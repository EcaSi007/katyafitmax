from pydantic import BaseModel
from typing import Optional

class FoodLogOut(BaseModel):
    id: int
    description: Optional[str]
    calories: Optional[float]
    protein_g: Optional[float]
    fat_g: Optional[float]
    carbs_g: Optional[float]
    image_name: Optional[str]
    class Config:
        from_attributes = True

class WorkoutIn(BaseModel):
    date_iso: str
    exercise: str
    sets: int
    reps: int
    weight_kg: Optional[float] = None
    rpe: Optional[float] = None
    notes: Optional[str] = None

class WorkoutOut(WorkoutIn):
    id: int
    class Config:
        from_attributes = True
