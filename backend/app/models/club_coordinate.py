from sqlalchemy import Column, Integer, Float, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base


class ClubCoordinate(Base):
    __tablename__ = "club_coordinates"

    id = Column(Integer, primary_key=True, index=True)
    gym_id = Column(Integer, ForeignKey("gyms.id", ondelete="CASCADE"), nullable=False, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    is_main = Column(Boolean, default=False, nullable=False)

    # Relationships
    gym = relationship("Gym", back_populates="club_coordinates")

