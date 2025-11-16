from sqlalchemy import (
    Column, Integer, String, Float, Boolean, BigInteger,
    ForeignKey, DateTime, func
)
from geoalchemy2 import Geography
from sqlalchemy.orm import relationship
from app.core.database import Base


class Gym(Base):
    __tablename__ = "gyms"

    id = Column(Integer, primary_key=True, index=True)
    record_id = Column(Integer, unique=True, nullable=True, index=True)
    name = Column(String, nullable=False, index=True)
    en_name = Column(String, nullable=True)
    
    # Foreign keys
    area_id = Column(Integer, ForeignKey("areas.id"), nullable=True, index=True)
    
    # Location
    address = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    geom = Column(Geography(geometry_type="POINT", srid=4326), nullable=True)  # PostGIS geography column
    
    # Pricing and business
    price = Column(Float, nullable=True)
    is_limited_to_companies = Column(Boolean, default=False, nullable=False)
    terminal_id = Column(BigInteger, nullable=True)
    bin_type = Column(Integer, nullable=True)
    
    # Media
    mob_club_logo_path = Column(String, nullable=True)
    
    # Distance and ordering rules
    max_distance_from_club = Column(Integer, nullable=True)
    order_cancellation_time = Column(Integer, default=0, nullable=False)
    pre_order_allow_time = Column(Integer, default=48, nullable=False)
    is_order_cancellation_allowed = Column(Boolean, default=False, nullable=False)
    
    # Studio flags
    is_studio = Column(Boolean, default=False, nullable=False)
    is_studio_rbox = Column(Boolean, default=False, nullable=False)
    is_studio_fizikal = Column(Boolean, default=False, nullable=False)
    is_studio_boostapp = Column(Boolean, default=False, nullable=False)
    is_studio_leap = Column(Boolean, default=False, nullable=False)
    
    # Other flags
    is_ignore_distance_to_club = Column(Boolean, default=False, nullable=False)
    is_venue_club = Column(Boolean, default=False, nullable=False)
    is_class_schedule = Column(Boolean, default=False, nullable=False)
    club_type_id = Column(Integer, nullable=True)
    club_type_name = Column(String, nullable=True)
    is_minor_allowed = Column(Boolean, default=False, nullable=False)
    is_limit_to_recharge_cards = Column(Boolean, default=False, nullable=False)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    area = relationship("Area", back_populates="gyms")
    categories = relationship("GymCategory", back_populates="gym", cascade="all, delete-orphan")
    club_coordinates = relationship("ClubCoordinate", back_populates="gym", cascade="all, delete-orphan")

