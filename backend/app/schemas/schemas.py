from datetime import datetime
from typing import Optional
from pydantic import BaseModel, field_validator


# ─── Auth ─────────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class AdminUserCreate(BaseModel):
    username: str
    password: str

class AdminUserOut(BaseModel):
    id: str
    username: str
    is_active: bool
    created_at: datetime
    model_config = {"from_attributes": True}


# ─── Driver ───────────────────────────────────────────────────────────────────

class DriverCreate(BaseModel):
    name: str
    nationality: Optional[str] = None
    profile_image_url: Optional[str] = None
    iracing_customer_id: str

class DriverUpdate(BaseModel):
    name: Optional[str] = None
    nationality: Optional[str] = None
    profile_image_url: Optional[str] = None

class DriverOut(BaseModel):
    id: str
    name: str
    nationality: Optional[str]
    profile_image_url: Optional[str]
    iracing_customer_id: str
    current_irating: int
    current_safety_rating_raw: int
    current_license_level: int
    safety_rating_display: str = ""
    created_at: datetime

    @field_validator("safety_rating_display", mode="before")
    @classmethod
    def compute_sr(cls, v, info):
        level = info.data.get("current_license_level", 4)
        raw = info.data.get("current_safety_rating_raw", 0)
        letters = {1: "R", 2: "D", 3: "C", 4: "B", 5: "A", 6: "P"}
        return f"{letters.get(level, '?')} {raw / 100:.2f}"

    model_config = {"from_attributes": True}


# ─── Championship ─────────────────────────────────────────────────────────────

class ChampionshipCreate(BaseModel):
    name: str
    description: Optional[str] = None
    year: int
    is_active: bool = True

class ChampionshipUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    year: Optional[int] = None
    is_active: Optional[bool] = None

class ChampionshipOut(BaseModel):
    id: str
    name: str
    description: Optional[str]
    year: int
    is_active: bool
    created_at: datetime
    model_config = {"from_attributes": True}


# ─── Season ───────────────────────────────────────────────────────────────────

class ScoringPositionItem(BaseModel):
    finish_position: int
    points: int

class ScoringBonusItem(BaseModel):
    bonus_type: str   # "fastest_lap" | "pole_position"
    points: int

class SeasonCreate(BaseModel):
    championship_id: str
    name: str
    drop_weeks: int = 0
    is_active: bool = True
    scoring_positions: list[ScoringPositionItem] = []
    scoring_bonuses: list[ScoringBonusItem] = []

class SeasonUpdate(BaseModel):
    name: Optional[str] = None
    drop_weeks: Optional[int] = None
    is_active: Optional[bool] = None
    scoring_positions: Optional[list[ScoringPositionItem]] = None
    scoring_bonuses: Optional[list[ScoringBonusItem]] = None

class SeasonOut(BaseModel):
    id: str
    championship_id: str
    name: str
    drop_weeks: int
    is_active: bool
    created_at: datetime
    scoring_positions: list[ScoringPositionItem] = []
    scoring_bonuses: list[ScoringBonusItem] = []
    model_config = {"from_attributes": True}


# ─── Race ─────────────────────────────────────────────────────────────────────

class RaceCreate(BaseModel):
    season_id: str
    track_name: str
    series_name: Optional[str] = None
    round_number: int
    race_date: Optional[datetime] = None
    is_completed: bool = False

class RaceUpdate(BaseModel):
    track_name: Optional[str] = None
    series_name: Optional[str] = None
    round_number: Optional[int] = None
    race_date: Optional[datetime] = None
    is_completed: Optional[bool] = None

class RaceOut(BaseModel):
    id: str
    season_id: str
    track_name: Optional[str]
    series_name: Optional[str]
    round_number: int
    race_date: Optional[datetime]
    is_completed: bool
    iracing_subsession_id: Optional[str]
    model_config = {"from_attributes": True}


# ─── Results ─────────────────────────────────────────────────────────────────

class RaceResultOut(BaseModel):
    id: str
    race_id: str
    driver_id: str
    driver_name: str = ""
    finish_position: int
    laps_led: int
    incidents: int
    new_irating: Optional[int]
    has_fastest_lap: bool
    has_pole_position: bool
    calculated_points: int
    safety_rating_display: str = ""
    model_config = {"from_attributes": True}


# ─── Standings ───────────────────────────────────────────────────────────────

class StandingsEntry(BaseModel):
    position: Optional[int]
    driver_id: str
    driver_name: str = ""
    driver_nationality: Optional[str] = None
    driver_image: Optional[str] = None
    net_points: int
    total_points: int
    dropped_points: int
    wins: int
    podiums: int
    fastest_laps: int
    races_counted: int
    current_irating: int
    safety_rating_display: str = ""
    model_config = {"from_attributes": True}


# ─── Upload ───────────────────────────────────────────────────────────────────

class UploadLogOut(BaseModel):
    id: str
    filename: Optional[str]
    status: str
    error_message: Optional[str]
    races_created: int
    results_written: int
    created_at: datetime
    model_config = {"from_attributes": True}
