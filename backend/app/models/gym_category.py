from sqlalchemy import Column, Integer, ForeignKey, PrimaryKeyConstraint
from sqlalchemy.orm import relationship
from app.core.database import Base


class GymCategory(Base):
    __tablename__ = "gym_categories"

    gym_id = Column(Integer, ForeignKey("gyms.id", ondelete="CASCADE"), nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id", ondelete="CASCADE"), nullable=False)

    __table_args__ = (
        PrimaryKeyConstraint("gym_id", "category_id"),
    )

    # Relationships
    gym = relationship("Gym", back_populates="categories")  # type: ignore
    category = relationship("Category", back_populates="gyms")  # type: ignore

