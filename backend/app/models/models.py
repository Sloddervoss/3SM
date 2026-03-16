import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Integer, Boolean, ForeignKey,
    DateTime, Text, UniqueConstraint, JSON
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import DeclarativeBase, relationship


class Base(DeclarativeBase):
    pass


def gen_uuid():
    return str(uuid.uuid4())


# ─── Identity ─────────────────────────────────────────────────────────────────

class AdminUser(Base):
    __tablename__ = "admin_users"

    id            = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    username      = Column(String(64), unique=True, nullable=False)
    password_hash = Column(String(256), nullable=False)
    is_active     = Column(Boolean, default=True, nullable=False)
    created_at    = Column(DateTime, default=datetime.utcnow, nullable=False)

    upload_logs = relationship("UploadLog", back_populates="uploaded_by_user")


class Driver(Base):
    __tablename__ = "drivers"

    id                  = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    name                = Column(String(128), nullable=False)
    nationality         = Column(String(64))
    profile_image_url   = Column(Text)
    iracing_customer_id = Column(String(32), unique=True, nullable=False)
    # Denormalised fast-read fields — updated on every upload
    current_irating          = Column(Integer, default=1350)
    current_safety_rating_raw = Column(Integer, default=0)   # e.g. 499
    current_license_level    = Column(Integer, default=4)    # 1=R … 6=P
    created_at          = Column(DateTime, default=datetime.utcnow, nullable=False)

    season_entries = relationship("SeasonDriver", back_populates="driver")
    race_results   = relationship("RaceResult",   back_populates="driver")
    standings      = relationship("StandingsCache", back_populates="driver")


# ─── Championship / Season hierarchy ─────────────────────────────────────────

class Championship(Base):
    __tablename__ = "championships"

    id          = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    name        = Column(String(128), nullable=False)
    description = Column(Text)
    year        = Column(Integer, nullable=False)
    is_active   = Column(Boolean, default=True, nullable=False)
    created_at  = Column(DateTime, default=datetime.utcnow, nullable=False)

    seasons = relationship("Season", back_populates="championship", cascade="all, delete-orphan")


class Season(Base):
    __tablename__ = "seasons"

    id                = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    championship_id   = Column(UUID(as_uuid=False), ForeignKey("championships.id", ondelete="CASCADE"), nullable=False)
    name              = Column(String(128), nullable=False)
    drop_weeks        = Column(Integer, default=0, nullable=False)
    is_active         = Column(Boolean, default=True, nullable=False)
    created_at        = Column(DateTime, default=datetime.utcnow, nullable=False)

    championship    = relationship("Championship",   back_populates="seasons")
    races           = relationship("Race",           back_populates="season", cascade="all, delete-orphan")
    scoring_rules   = relationship("ScoringPosition", back_populates="season", cascade="all, delete-orphan")
    bonus_rules     = relationship("ScoringBonus",    back_populates="season", cascade="all, delete-orphan")
    season_drivers  = relationship("SeasonDriver",   back_populates="season", cascade="all, delete-orphan")
    standings_cache = relationship("StandingsCache", back_populates="season", cascade="all, delete-orphan")


# ─── Scoring (fully normalised) ───────────────────────────────────────────────

class ScoringPosition(Base):
    """One row per finish position per season."""
    __tablename__ = "scoring_positions"
    __table_args__ = (UniqueConstraint("season_id", "finish_position"),)

    id              = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    season_id       = Column(UUID(as_uuid=False), ForeignKey("seasons.id", ondelete="CASCADE"), nullable=False)
    finish_position = Column(Integer, nullable=False)   # 1-based
    points          = Column(Integer, nullable=False)

    season = relationship("Season", back_populates="scoring_rules")


class ScoringBonus(Base):
    """Named bonus points (fastest_lap, pole_position, …)."""
    __tablename__ = "scoring_bonuses"
    __table_args__ = (UniqueConstraint("season_id", "bonus_type"),)

    id         = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    season_id  = Column(UUID(as_uuid=False), ForeignKey("seasons.id", ondelete="CASCADE"), nullable=False)
    bonus_type = Column(String(32), nullable=False)   # "fastest_lap" | "pole_position"
    points     = Column(Integer, nullable=False)

    season = relationship("Season", back_populates="bonus_rules")


# ─── Races & Results ─────────────────────────────────────────────────────────

class Race(Base):
    __tablename__ = "races"

    id                   = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    season_id            = Column(UUID(as_uuid=False), ForeignKey("seasons.id", ondelete="CASCADE"), nullable=False)
    track_name           = Column(String(128))
    series_name          = Column(String(128))
    round_number         = Column(Integer, nullable=False)
    race_date            = Column(DateTime)
    is_completed         = Column(Boolean, default=False, nullable=False)
    iracing_subsession_id = Column(String(32), unique=True)   # dedup guard

    season  = relationship("Season",      back_populates="races")
    results = relationship("RaceResult",  back_populates="race", cascade="all, delete-orphan")


class RaceResult(Base):
    __tablename__ = "race_results"

    id                = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    race_id           = Column(UUID(as_uuid=False), ForeignKey("races.id", ondelete="CASCADE"), nullable=False)
    driver_id         = Column(UUID(as_uuid=False), ForeignKey("drivers.id", ondelete="CASCADE"), nullable=False)
    finish_position   = Column(Integer, nullable=False)
    laps_led          = Column(Integer, default=0)
    incidents         = Column(Integer, default=0)
    new_irating       = Column(Integer)
    new_safety_rating_raw   = Column(Integer)
    new_license_level       = Column(Integer)
    has_fastest_lap   = Column(Boolean, default=False)
    has_pole_position = Column(Boolean, default=False)
    calculated_points = Column(Integer, default=0)
    raw_json_snapshot = Column(JSON)   # original iRacing row for auditability
    uploaded_at       = Column(DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (UniqueConstraint("race_id", "driver_id"),)

    race   = relationship("Race",   back_populates="results")
    driver = relationship("Driver", back_populates="race_results")


# ─── Season roster ───────────────────────────────────────────────────────────

class SeasonDriver(Base):
    __tablename__ = "season_drivers"
    __table_args__ = (UniqueConstraint("season_id", "driver_id"),)

    season_id  = Column(UUID(as_uuid=False), ForeignKey("seasons.id",  ondelete="CASCADE"), primary_key=True)
    driver_id  = Column(UUID(as_uuid=False), ForeignKey("drivers.id",  ondelete="CASCADE"), primary_key=True)
    joined_at  = Column(DateTime, default=datetime.utcnow)

    season = relationship("Season", back_populates="season_drivers")
    driver = relationship("Driver", back_populates="season_entries")


# ─── Standings cache ──────────────────────────────────────────────────────────

class StandingsCache(Base):
    __tablename__ = "standings_cache"
    __table_args__ = (UniqueConstraint("season_id", "driver_id"),)

    id              = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    season_id       = Column(UUID(as_uuid=False), ForeignKey("seasons.id",  ondelete="CASCADE"), nullable=False)
    driver_id       = Column(UUID(as_uuid=False), ForeignKey("drivers.id",  ondelete="CASCADE"), nullable=False)
    total_points    = Column(Integer, default=0)
    dropped_points  = Column(Integer, default=0)
    net_points      = Column(Integer, default=0)
    wins            = Column(Integer, default=0)
    podiums         = Column(Integer, default=0)
    fastest_laps    = Column(Integer, default=0)
    races_counted   = Column(Integer, default=0)
    position        = Column(Integer)
    last_calculated = Column(DateTime, default=datetime.utcnow)

    season = relationship("Season", back_populates="standings_cache")
    driver = relationship("Driver", back_populates="standings")


# ─── Upload audit log ─────────────────────────────────────────────────────────

class UploadLog(Base):
    __tablename__ = "upload_logs"

    id             = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    filename       = Column(String(256))
    status         = Column(String(32), default="pending")  # pending | success | error
    error_message  = Column(Text)
    races_created  = Column(Integer, default=0)
    results_written = Column(Integer, default=0)
    uploaded_by    = Column(UUID(as_uuid=False), ForeignKey("admin_users.id", ondelete="SET NULL"), nullable=True)
    created_at     = Column(DateTime, default=datetime.utcnow, nullable=False)

    uploaded_by_user = relationship("AdminUser", back_populates="upload_logs")
