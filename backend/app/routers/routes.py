import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.security import get_current_user
from app.db import get_db
from app.models.models import (
    AdminUser, Championship, Driver, Race, RaceResult,
    Season, ScoringBonus, ScoringPosition, SeasonDriver,
    StandingsCache, UploadLog,
)
from app.schemas.schemas import (
    ChampionshipCreate, ChampionshipOut, ChampionshipUpdate,
    DriverCreate, DriverOut, DriverUpdate,
    RaceCreate, RaceOut, RaceResultOut, RaceUpdate,
    SeasonCreate, SeasonOut, SeasonUpdate,
    ScoringPositionItem, ScoringBonusItem,
    StandingsEntry, UploadLogOut,
)
from app.services.parser import parse_and_store, decode_safety_rating


# ─── Championships ────────────────────────────────────────────────────────────

championships_router = APIRouter(prefix="/championships", tags=["championships"])

@championships_router.get("", response_model=list[ChampionshipOut])
async def list_championships(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Championship).order_by(Championship.year.desc()))
    return result.scalars().all()

@championships_router.post("", response_model=ChampionshipOut, status_code=201)
async def create_championship(
    payload: ChampionshipCreate,
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    obj = Championship(**payload.model_dump())
    db.add(obj)
    await db.commit()
    await db.refresh(obj)
    return obj

@championships_router.patch("/{champ_id}", response_model=ChampionshipOut)
async def update_championship(
    champ_id: str,
    payload: ChampionshipUpdate,
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    result = await db.execute(select(Championship).where(Championship.id == champ_id))
    obj = result.scalar_one_or_none()
    if not obj:
        raise HTTPException(404, "Not found")
    for k, v in payload.model_dump(exclude_none=True).items():
        setattr(obj, k, v)
    await db.commit()
    await db.refresh(obj)
    return obj

@championships_router.delete("/{champ_id}", status_code=204)
async def delete_championship(
    champ_id: str,
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    result = await db.execute(select(Championship).where(Championship.id == champ_id))
    obj = result.scalar_one_or_none()
    if not obj:
        raise HTTPException(404, "Not found")
    await db.delete(obj)
    await db.commit()


# ─── Seasons ──────────────────────────────────────────────────────────────────

seasons_router = APIRouter(prefix="/seasons", tags=["seasons"])

async def _attach_scoring(season: Season, db: AsyncSession) -> SeasonOut:
    pos = await db.execute(select(ScoringPosition).where(ScoringPosition.season_id == season.id).order_by(ScoringPosition.finish_position))
    bon = await db.execute(select(ScoringBonus).where(ScoringBonus.season_id == season.id))
    out = SeasonOut.model_validate(season)
    out.scoring_positions = [ScoringPositionItem(finish_position=r.finish_position, points=r.points) for r in pos.scalars()]
    out.scoring_bonuses = [ScoringBonusItem(bonus_type=r.bonus_type, points=r.points) for r in bon.scalars()]
    return out

@seasons_router.get("", response_model=list[SeasonOut])
async def list_seasons(championship_id: str | None = None, db: AsyncSession = Depends(get_db)):
    q = select(Season)
    if championship_id:
        q = q.where(Season.championship_id == championship_id)
    result = await db.execute(q.order_by(Season.created_at.desc()))
    seasons = result.scalars().all()
    return [await _attach_scoring(s, db) for s in seasons]

@seasons_router.post("", response_model=SeasonOut, status_code=201)
async def create_season(
    payload: SeasonCreate,
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    season = Season(
        championship_id=payload.championship_id,
        name=payload.name,
        drop_weeks=payload.drop_weeks,
        is_active=payload.is_active,
    )
    db.add(season)
    await db.flush()
    for item in payload.scoring_positions:
        db.add(ScoringPosition(season_id=season.id, finish_position=item.finish_position, points=item.points))
    for item in payload.scoring_bonuses:
        db.add(ScoringBonus(season_id=season.id, bonus_type=item.bonus_type, points=item.points))
    await db.commit()
    await db.refresh(season)
    return await _attach_scoring(season, db)

@seasons_router.patch("/{season_id}", response_model=SeasonOut)
async def update_season(
    season_id: str,
    payload: SeasonUpdate,
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    result = await db.execute(select(Season).where(Season.id == season_id))
    season = result.scalar_one_or_none()
    if not season:
        raise HTTPException(404, "Not found")
    for k, v in payload.model_dump(exclude_none=True, exclude={"scoring_positions", "scoring_bonuses"}).items():
        setattr(season, k, v)
    if payload.scoring_positions is not None:
        existing = await db.execute(select(ScoringPosition).where(ScoringPosition.season_id == season_id))
        for r in existing.scalars():
            await db.delete(r)
        for item in payload.scoring_positions:
            db.add(ScoringPosition(season_id=season_id, finish_position=item.finish_position, points=item.points))
    if payload.scoring_bonuses is not None:
        existing = await db.execute(select(ScoringBonus).where(ScoringBonus.season_id == season_id))
        for r in existing.scalars():
            await db.delete(r)
        for item in payload.scoring_bonuses:
            db.add(ScoringBonus(season_id=season_id, bonus_type=item.bonus_type, points=item.points))
    await db.commit()
    await db.refresh(season)
    return await _attach_scoring(season, db)

@seasons_router.delete("/{season_id}", status_code=204)
async def delete_season(
    season_id: str,
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    result = await db.execute(select(Season).where(Season.id == season_id))
    obj = result.scalar_one_or_none()
    if not obj:
        raise HTTPException(404, "Not found")
    await db.delete(obj)
    await db.commit()

@seasons_router.post("/{season_id}/drivers/{driver_id}", status_code=204)
async def add_driver_to_season(
    season_id: str, driver_id: str,
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    db.add(SeasonDriver(season_id=season_id, driver_id=driver_id))
    await db.commit()

@seasons_router.delete("/{season_id}/drivers/{driver_id}", status_code=204)
async def remove_driver_from_season(
    season_id: str, driver_id: str,
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    result = await db.execute(
        select(SeasonDriver).where(SeasonDriver.season_id == season_id, SeasonDriver.driver_id == driver_id)
    )
    obj = result.scalar_one_or_none()
    if obj:
        await db.delete(obj)
        await db.commit()


# ─── Drivers ──────────────────────────────────────────────────────────────────

drivers_router = APIRouter(prefix="/drivers", tags=["drivers"])

def _driver_out(d: Driver) -> DriverOut:
    letters = {1: "R", 2: "D", 3: "C", 4: "B", 5: "A", 6: "P"}
    sr = f"{letters.get(d.current_license_level, '?')} {d.current_safety_rating_raw / 100:.2f}"
    out = DriverOut.model_validate(d)
    out.safety_rating_display = sr
    return out

@drivers_router.get("", response_model=list[DriverOut])
async def list_drivers(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Driver).order_by(Driver.name))
    return [_driver_out(d) for d in result.scalars()]

@drivers_router.post("", response_model=DriverOut, status_code=201)
async def create_driver(
    payload: DriverCreate,
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    obj = Driver(**payload.model_dump())
    db.add(obj)
    await db.commit()
    await db.refresh(obj)
    return _driver_out(obj)

@drivers_router.patch("/{driver_id}", response_model=DriverOut)
async def update_driver(
    driver_id: str,
    payload: DriverUpdate,
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    result = await db.execute(select(Driver).where(Driver.id == driver_id))
    obj = result.scalar_one_or_none()
    if not obj:
        raise HTTPException(404, "Not found")
    for k, v in payload.model_dump(exclude_none=True).items():
        setattr(obj, k, v)
    await db.commit()
    await db.refresh(obj)
    return _driver_out(obj)

@drivers_router.delete("/{driver_id}", status_code=204)
async def delete_driver(
    driver_id: str,
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    result = await db.execute(select(Driver).where(Driver.id == driver_id))
    obj = result.scalar_one_or_none()
    if not obj:
        raise HTTPException(404, "Not found")
    await db.delete(obj)
    await db.commit()


# ─── Races ────────────────────────────────────────────────────────────────────

races_router = APIRouter(prefix="/races", tags=["races"])

@races_router.get("", response_model=list[RaceOut])
async def list_races(season_id: str | None = None, db: AsyncSession = Depends(get_db)):
    q = select(Race)
    if season_id:
        q = q.where(Race.season_id == season_id)
    result = await db.execute(q.order_by(Race.round_number))
    return result.scalars().all()

@races_router.post("", response_model=RaceOut, status_code=201)
async def create_race(
    payload: RaceCreate,
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    obj = Race(**payload.model_dump())
    db.add(obj)
    await db.commit()
    await db.refresh(obj)
    return obj

@races_router.patch("/{race_id}", response_model=RaceOut)
async def update_race(
    race_id: str,
    payload: RaceUpdate,
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    result = await db.execute(select(Race).where(Race.id == race_id))
    obj = result.scalar_one_or_none()
    if not obj:
        raise HTTPException(404, "Not found")
    for k, v in payload.model_dump(exclude_none=True).items():
        setattr(obj, k, v)
    await db.commit()
    await db.refresh(obj)
    return obj

@races_router.delete("/{race_id}", status_code=204)
async def delete_race(
    race_id: str,
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    result = await db.execute(select(Race).where(Race.id == race_id))
    obj = result.scalar_one_or_none()
    if not obj:
        raise HTTPException(404, "Not found")
    await db.delete(obj)
    await db.commit()

@races_router.get("/{race_id}/results", response_model=list[RaceResultOut])
async def race_results(race_id: str, db: AsyncSession = Depends(get_db)):
    q = select(RaceResult, Driver).join(Driver, RaceResult.driver_id == Driver.id).where(RaceResult.race_id == race_id).order_by(RaceResult.finish_position)
    rows = await db.execute(q)
    out = []
    letters = {1: "R", 2: "D", 3: "C", 4: "B", 5: "A", 6: "P"}
    for rr, drv in rows.all():
        item = RaceResultOut.model_validate(rr)
        item.driver_name = drv.name
        if rr.new_safety_rating_raw and rr.new_license_level:
            item.safety_rating_display = f"{letters.get(rr.new_license_level,'?')} {rr.new_safety_rating_raw/100:.2f}"
        out.append(item)
    return out


# ─── Standings ────────────────────────────────────────────────────────────────

standings_router = APIRouter(prefix="/standings", tags=["standings"])

@standings_router.get("/{season_id}", response_model=list[StandingsEntry])
async def get_standings(season_id: str, db: AsyncSession = Depends(get_db)):
    q = (
        select(StandingsCache, Driver)
        .join(Driver, StandingsCache.driver_id == Driver.id)
        .where(StandingsCache.season_id == season_id)
        .order_by(StandingsCache.position)
    )
    rows = await db.execute(q)
    letters = {1: "R", 2: "D", 3: "C", 4: "B", 5: "A", 6: "P"}
    out = []
    for sc, drv in rows.all():
        item = StandingsEntry.model_validate(sc)
        item.driver_name = drv.name
        item.driver_nationality = drv.nationality
        item.driver_image = drv.profile_image_url
        item.current_irating = drv.current_irating
        item.safety_rating_display = f"{letters.get(drv.current_license_level,'?')} {drv.current_safety_rating_raw/100:.2f}"
        out.append(item)
    return out


# ─── Upload ───────────────────────────────────────────────────────────────────

upload_router = APIRouter(prefix="/upload", tags=["upload"])

@upload_router.post("", response_model=UploadLogOut, status_code=201)
async def upload_results(
    file: UploadFile = File(...),
    season_id: str = Form(...),
    round_number: int = Form(...),
    db: AsyncSession = Depends(get_db),
    current_user: AdminUser = Depends(get_current_user),
):
    if not file.filename.endswith(".json"):
        raise HTTPException(400, "Only .json files are accepted")

    raw = await file.read()

    log = UploadLog(
        filename=file.filename,
        status="pending",
        uploaded_by=current_user.id,
    )
    db.add(log)
    await db.flush()

    await parse_and_store(raw, season_id, round_number, db, log)
    await db.commit()
    await db.refresh(log)
    return log

@upload_router.get("", response_model=list[UploadLogOut])
async def list_uploads(
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_user),
):
    result = await db.execute(select(UploadLog).order_by(UploadLog.created_at.desc()))
    return result.scalars().all()
