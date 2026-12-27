
from datetime import datetime

from sqlalchemy import (
    Column,
    DateTime,
    Integer,
    String,
    Text,
    JSON,
    Float,
)

from app.core.database import Base


class Memory(Base):
    __tablename__ = "memories"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    title = Column(
        String(255),
        nullable=False
    )

    content = Column(
        Text,
        nullable=False
    )

    memory_type = Column(
        String(100),
        nullable=False,
        default="personal"
    )

    user_id = Column(
        Integer,
        nullable=False,
        default=1
    )

    # Link this memory to a person's profile
    profile_id = Column(
        Integer,
        nullable=True,
        index=True
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )

    # Profiles excluded from viewing this memory
    hidden_from_profile_ids = Column(
        JSON,
        nullable=False,
        default=list
    )

    # PHOTO / IMAGE
    image_url = Column(
        String(500),
        nullable=True
    )

    # AUDIO
    audio_url = Column(
        String(500),
        nullable=True
    )

    # PHOTO ANALYSIS / GEOTAG DETAILS
    photo_latitude = Column(
        Float,
        nullable=True
    )

    photo_longitude = Column(
        Float,
        nullable=True
    )

    photo_location_text = Column(
        String(500),
        nullable=True
    )

    photo_capture_date = Column(
        String(255),
        nullable=True
    )

    photo_capture_date_source = Column(
        String(20),
        nullable=True
    )

    photo_gps_source = Column(
        String(50),
        nullable=True
    )

    photo_camera_make = Column(
        String(100),
        nullable=True
    )

    photo_camera_model = Column(
        String(150),
        nullable=True
    )
