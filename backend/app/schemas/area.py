from pydantic import BaseModel
from typing import Optional
from app.schemas.gym import Location


class Area(BaseModel):
    id: int
    name: str
    location: Optional[Location] = None

    class Config:
        from_attributes = True


class AreasResponse(BaseModel):
    items: list[Area]

