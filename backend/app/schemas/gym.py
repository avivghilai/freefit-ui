from pydantic import BaseModel
from typing import Optional, List


class Location(BaseModel):
    lat: float
    lng: float


class AreaSummary(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True


class CategorySummary(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True


class GymFlags(BaseModel):
    isStudio: bool
    isClassSchedule: bool
    isLimitedToCompanies: bool


class GymSummary(BaseModel):
    id: int
    name: str
    enName: Optional[str] = None
    area: AreaSummary
    address: Optional[str] = None
    phone: Optional[str] = None
    price: Optional[float] = None
    location: Location
    distanceKm: Optional[float] = None
    categories: List[CategorySummary] = []
    flags: GymFlags
    logoUrl: Optional[str] = None

    class Config:
        from_attributes = True


class GymDetail(GymSummary):
    recordId: int
    mobClubLogoPath: Optional[str] = None
    clubCoordinates: List[Location] = []
    orderRules: dict = {}

    class Config:
        from_attributes = True


class GymsResponse(BaseModel):
    items: List[GymSummary]
    total: int
    limit: int
    offset: int

