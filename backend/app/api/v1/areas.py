from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import Area
from app.schemas.area import AreasResponse, Area as AreaSchema
from app.schemas.gym import Location

router = APIRouter()


@router.get("/areas", response_model=AreasResponse)
def get_areas(db: Session = Depends(get_db)):
    """Get all areas, sorted by name."""
    areas = db.query(Area).order_by(Area.name).all()
    
    items = []
    for area in areas:
        area_dict = {
            "id": area.id,
            "name": area.name,
        }
        if area.latitude and area.longitude:
            area_dict["location"] = Location(lat=area.latitude, lng=area.longitude)
        items.append(AreaSchema(**area_dict))
    
    return AreasResponse(items=items)

