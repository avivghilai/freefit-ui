from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_, select, literal_column
from sqlalchemy import text
from typing import Optional, List
from geoalchemy2 import functions as geofunc
from app.core.database import get_db
from app.models import Gym, Area, Category, GymCategory
from app.schemas.gym import (
    GymsResponse, GymSummary, GymDetail,
    AreaSummary, CategorySummary, Location, GymFlags
)

router = APIRouter()


@router.get("/gyms", response_model=GymsResponse)
def get_gyms(
    q: Optional[str] = Query(None, description="Free-text search"),
    area_id: Optional[int] = Query(None, description="Filter by area ID"),
    lat: Optional[float] = Query(None, description="Latitude for location-based search"),
    lng: Optional[float] = Query(None, description="Longitude for location-based search"),
    radius_km: Optional[float] = Query(None, description="Radius in kilometers"),
    ne_lat: Optional[float] = Query(None, description="Northeast latitude for viewport"),
    ne_lng: Optional[float] = Query(None, description="Northeast longitude for viewport"),
    sw_lat: Optional[float] = Query(None, description="Southwest latitude for viewport"),
    sw_lng: Optional[float] = Query(None, description="Southwest longitude for viewport"),
    categories: Optional[str] = Query(None, description="Comma-separated category IDs"),
    sort: Optional[str] = Query("name", description="Sort by: distance, price, or name"),
    limit: int = Query(50, ge=1, le=200, description="Number of results"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
    db: Session = Depends(get_db)
):
    """Get list of gyms with filtering, sorting, and pagination."""
    
    # Validate sort parameter
    if sort not in ["distance", "price", "name"]:
        raise HTTPException(status_code=400, detail="Invalid sort parameter. Must be 'distance', 'price', or 'name'")
    
    # Validate location parameters
    if sort == "distance" and (not lat or not lng):
        raise HTTPException(status_code=400, detail="lat and lng are required when sort=distance")
    
    if radius_km and (not lat or not lng):
        raise HTTPException(status_code=400, detail="lat and lng are required when radius_km is specified")
    
    if radius_km and (radius_km < 0.1 or radius_km > 50):
        raise HTTPException(status_code=400, detail="radius_km must be between 0.1 and 50")
    
    # Start building query
    query = db.query(Gym).join(Area, Gym.area_id == Area.id, isouter=True)
    
    # Text search
    if q:
        search_filter = or_(
            Gym.name.ilike(f"%{q}%"),
            Gym.en_name.ilike(f"%{q}%"),
            Gym.address.ilike(f"%{q}%"),
            Area.name.ilike(f"%{q}%")
        )
        query = query.filter(search_filter)
    
    # Area filter
    if area_id:
        query = query.filter(Gym.area_id == area_id)
    
    # Category filter
    category_ids = []
    has_distinct = False
    if categories:
        category_ids = [int(cid.strip()) for cid in categories.split(",") if cid.strip()]
        if category_ids:
            query = query.join(GymCategory).filter(GymCategory.category_id.in_(category_ids))
            query = query.distinct()
            has_distinct = True
    
    # Location-based filters
    if lat and lng and radius_km:
        # Near me search using PostGIS with raw SQL (more reliable)
        query = query.filter(
            text(
                "ST_DWithin(gyms.geom, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, :radius_m)"
            ).bindparams(lng=lng, lat=lat, radius_m=radius_km * 1000)
        )
    elif ne_lat and ne_lng and sw_lat and sw_lng:
        # Viewport bounding box
        query = query.filter(
            and_(
                Gym.latitude.between(sw_lat, ne_lat),
                Gym.longitude.between(sw_lng, ne_lng)
            )
        )
    
    # Get total count before adding columns or pagination
    total = query.count()
    
    # For distance sorting, we need to add distance to SELECT when using DISTINCT
    # PostgreSQL requires ORDER BY expressions to be in SELECT list when using DISTINCT
    distance_col = None
    if sort == "distance" and lat and lng:
        # Create distance expression
        distance_expr = text(
            "ST_Distance(gyms.geom, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography)"
        ).bindparams(lng=lng, lat=lat)
        distance_col = distance_expr.label('distance')
        
        # Add distance to SELECT list (required for DISTINCT + ORDER BY)
        query = query.add_columns(distance_col)
        
        # Order by distance
        query = query.order_by(distance_col.asc())
    elif sort == "price":
        query = query.order_by(Gym.price.asc().nulls_last())
    else:  # sort == "name" or default
        query = query.order_by(Gym.name.asc())
    
    # Pagination
    query = query.limit(limit).offset(offset)
    
    # Execute query
    # If we added distance column, extract just the Gym objects
    if distance_col is not None:
        results = query.all()
        gyms_list = [row[0] if isinstance(row, tuple) else row for row in results]
    else:
        gyms_list = query.all()
    
    # Build response and calculate distances
    items = []
    for gym in gyms_list:
        # Calculate distance if we have location
        distance_km = None
        if lat and lng and gym.geom:
            # Calculate distance using raw SQL for this specific gym
            distance_result = db.execute(
                text(
                    "SELECT ST_Distance(geom, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography) / 1000.0 as distance FROM gyms WHERE id = :gym_id"
                ),
                {"lat": lat, "lng": lng, "gym_id": gym.id}
            ).scalar()
            if distance_result is not None:
                distance_km = float(distance_result)
        
        # Get categories
        gym_categories = db.query(Category).join(GymCategory).filter(
            GymCategory.gym_id == gym.id
        ).all()
        
        # Convert distance to float if it exists
        distance_km_float = float(distance_km) if distance_km is not None else None
        
        items.append(GymSummary(
            id=gym.id,
            name=gym.name,
            enName=gym.en_name,
            area=AreaSummary(id=gym.area.id, name=gym.area.name) if gym.area else None,
            address=gym.address,
            phone=gym.phone,
            price=gym.price,
            location=Location(lat=gym.latitude, lng=gym.longitude),
            distanceKm=distance_km_float,
            categories=[CategorySummary(id=cat.id, name=cat.name) for cat in gym_categories],
            flags=GymFlags(
                isStudio=gym.is_studio,
                isClassSchedule=gym.is_class_schedule,
                isLimitedToCompanies=gym.is_limited_to_companies
            ),
            logoUrl=gym.mob_club_logo_path
        ))
    
    return GymsResponse(
        items=items,
        total=total,
        limit=limit,
        offset=offset
    )


@router.get("/gyms/{gym_id}", response_model=GymDetail)
def get_gym(gym_id: int, db: Session = Depends(get_db)):
    """Get detailed information about a specific gym."""
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    
    if not gym:
        raise HTTPException(status_code=404, detail="Gym not found")
    
    # Get categories
    gym_categories = db.query(Category).join(GymCategory).filter(
        GymCategory.gym_id == gym.id
    ).all()
    
    # Get club coordinates
    from app.models import ClubCoordinate
    club_coords = db.query(ClubCoordinate).filter(
        ClubCoordinate.gym_id == gym.id
    ).all()
    
    return GymDetail(
        id=gym.id,
        recordId=gym.record_id or gym.id,
        name=gym.name,
        enName=gym.en_name,
        area=AreaSummary(id=gym.area.id, name=gym.area.name) if gym.area else None,
        address=gym.address,
        phone=gym.phone,
        price=gym.price,
        location=Location(lat=gym.latitude, lng=gym.longitude),
        categories=[CategorySummary(id=cat.id, name=cat.name) for cat in gym_categories],
        flags=GymFlags(
            isStudio=gym.is_studio,
            isClassSchedule=gym.is_class_schedule,
            isLimitedToCompanies=gym.is_limited_to_companies
        ),
        logoUrl=gym.mob_club_logo_path,
        mobClubLogoPath=gym.mob_club_logo_path,
        clubCoordinates=[Location(lat=coord.latitude, lng=coord.longitude) for coord in club_coords],
        orderRules={
            "orderCancellationTime": gym.order_cancellation_time,
            "preOrderAllowTime": gym.pre_order_allow_time,
            "isOrderCancellationAllowed": gym.is_order_cancellation_allowed
        }
    )

