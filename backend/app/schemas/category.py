from pydantic import BaseModel


class Category(BaseModel):
    id: int
    name: str
    slug: str

    class Config:
        from_attributes = True


class CategoriesResponse(BaseModel):
    items: list[Category]

