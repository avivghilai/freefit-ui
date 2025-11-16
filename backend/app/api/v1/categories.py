from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import Category
from app.schemas.category import CategoriesResponse, Category as CategorySchema

router = APIRouter()


@router.get("/categories", response_model=CategoriesResponse)
def get_categories(db: Session = Depends(get_db)):
    """Get all categories, sorted by name."""
    categories = db.query(Category).order_by(Category.name).all()
    return CategoriesResponse(items=[CategorySchema.model_validate(cat) for cat in categories])

