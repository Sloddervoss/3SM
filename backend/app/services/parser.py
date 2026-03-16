"""
iRacing JSON → Database parser.

iRacing export structure (relevant keys):
{
  "subsession_id": 12345678,
  "series_name": "GT3 Challenge",
  "track": { "track_name": "Spa-Francorchamps" },
  "start_time": "2024-03-15T18:00:00Z",
  "session_results": [
    {
      "simsession_type_name": "Race",     // or "Qualify", "Practice"
      "simsession_number": 0,
      "results": [
        {
          "cust_id": 123456,
          "display_name": "Max Verstappen",
          "finish_position": 0,           // 0-indexed → we store as 1-indexed
          "finish_position_in_class": 0,
          "laps_led": 14,
          "incidents": 2,
          "new_irating": 4850,
          "new_sub_level": 499,           // Safety Rating value * 100
          "new_license_level": 5,         // 1=R 2=D 3=C 4=B 5=A 6=P
          "best_lap_time": 1432567,       // microseconds, -1 if no lap
          "reason_out_id": 0,             // 0 = finished
        }
      ]
    }
  ]
}
"""

import json
from datetime import datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.models import (
    Driver, Race, RaceResult, ScoringBonus,
    ScoringPosition, Season, StandingsCache, UploadLog,
)


LICENSE_LETTERS = {1: "R", 2: "D", 3: "C", 4: "B", 5: "A", 6: "P"}


def decode_safety_rating(raw: int, level: int) -> str:
    """Convert iRacing raw SR (e.g. 499, level 5) → 'A 4.99'."""
    letter = LICENSE_LETTERS.get(level, "?")
    value = raw / 100
    return f"{letter} {value:.2f}"


def find_session(data: dict, session_type: str) -> list[dict]:
    """Return result rows for a given simsession_type_name."""
    for session in data.get("session_results", []):
        if session.get("simsession_type_name", "").lower() == session_type.lower():
            return session.get("results", [])
    return []


def find_fastest_lap_cust_id(race_rows: list[dict]) -> int | None:
    """Find the cust_id with the best (smallest positive) lap time."""
    valid = [r for r in race_rows if r.get("best_lap_time", -1) > 0]
    if not valid:
        return None
    fastest = min(valid, key=lambda r: r["best_lap_time"])
    return fastest["cust_id"]


async def parse_and_store(
    raw_json: bytes,
    season_id: str,
    round_number: int,
    db: AsyncSession,
    upload_log: UploadLog,
) -> None:
    """
    Main entry point. Parses iRacing JSON and writes to DB.
    Called inside a transaction — caller commits.
    """
    try:
        data: dict = json.loads(raw_json)
    except json.JSONDecodeError as e:
        upload_log.status = "error"
        upload_log.error_message = f"Invalid JSON: {e}"
        return

    # ── 1. Validate required keys ─────────────────────────────────────────
    if "session_results" not in data:
        upload_log.status = "error"
        upload_log.error_message = "Missing key: session_results"
        return

    subsession_id = str(data.get("subsession_id", ""))

    # ── 2. Dedup guard ────────────────────────────────────────────────────
    if subsession_id:
        existing = await db.execute(
            select(Race).where(Race.iracing_subsession_id == subsession_id)
        )
        if existing.scalar_one_or_none():
            upload_log.status = "error"
            upload_log.error_message = f"subsession_id {subsession_id} already imported."
            return

    # ── 3. Load season + scoring config ───────────────────────────────────
    season_result = await db.execute(select(Season).where(Season.id == season_id))
    season: Season | None = season_result.scalar_one_or_none()
    if not season:
        upload_log.status = "error"
        upload_log.error_message = f"Season {season_id} not found."
        return

    pos_rules_result = await db.execute(
        select(ScoringPosition).where(ScoringPosition.season_id == season_id)
    )
    pos_rules: dict[int, int] = {
        r.finish_position: r.points for r in pos_rules_result.scalars()
    }

    bonus_rules_result = await db.execute(
        select(ScoringBonus).where(ScoringBonus.season_id == season_id)
    )
    bonus_map: dict[str, int] = {
        r.bonus_type: r.points for r in bonus_rules_result.scalars()
    }

    # ── 4. Upsert Race row ────────────────────────────────────────────────
    track_name = data.get("track", {}).get("track_name", "Unknown")
    series_name = data.get("series_name", "")
    race_date_raw = data.get("start_time")
    race_date = None
    if race_date_raw:
        try:
            race_date = datetime.fromisoformat(race_date_raw.replace("Z", "+00:00"))
        except ValueError:
            pass

    race = Race(
        season_id=season_id,
        track_name=track_name,
        series_name=series_name,
        round_number=round_number,
        race_date=race_date,
        is_completed=True,
        iracing_subsession_id=subsession_id or None,
    )
    db.add(race)
    await db.flush()  # get race.id

    upload_log.races_created += 1

    # ── 5. Extract sessions ───────────────────────────────────────────────
    race_rows = find_session(data, "Race")
    qual_rows = find_session(data, "Qualify")

    # Pole = P1 in qualifying session (0-indexed finish_position)
    pole_cust_id: int | None = None
    for row in qual_rows:
        if row.get("finish_position", 999) == 0:
            pole_cust_id = row["cust_id"]
            break

    fastest_lap_cust_id = find_fastest_lap_cust_id(race_rows)

    # ── 6. Load all known drivers (keyed by iracing_customer_id) ──────────
    driver_rows = await db.execute(select(Driver))
    drivers_by_cust: dict[str, Driver] = {
        d.iracing_customer_id: d for d in driver_rows.scalars()
    }

    results_written = 0

    for row in race_rows:
        cust_id = str(row.get("cust_id", ""))
        driver = drivers_by_cust.get(cust_id)
        if driver is None:
            continue  # not a 3SM registered driver — skip silently

        finish_pos = row.get("finish_position", 999) + 1  # 0-indexed → 1-indexed
        laps_led   = row.get("laps_led", 0)
        incidents  = row.get("incidents", 0)
        new_irating = row.get("new_irating")
        new_sr_raw  = row.get("new_sub_level")
        new_license = row.get("new_license_level")

        has_pole = (row["cust_id"] == pole_cust_id) if pole_cust_id else False
        has_fl   = (row["cust_id"] == fastest_lap_cust_id) if fastest_lap_cust_id else False

        # ── 7. Calculate points ───────────────────────────────────────────
        pts = pos_rules.get(finish_pos, 0)
        if has_fl:
            pts += bonus_map.get("fastest_lap", 0)
        if has_pole:
            pts += bonus_map.get("pole_position", 0)

        result = RaceResult(
            race_id=race.id,
            driver_id=driver.id,
            finish_position=finish_pos,
            laps_led=laps_led,
            incidents=incidents,
            new_irating=new_irating,
            new_safety_rating_raw=new_sr_raw,
            new_license_level=new_license,
            has_fastest_lap=has_fl,
            has_pole_position=has_pole,
            calculated_points=pts,
            raw_json_snapshot=row,
        )
        db.add(result)

        # ── 8. Update driver's current ratings (denormalised) ─────────────
        if new_irating is not None:
            driver.current_irating = new_irating
        if new_sr_raw is not None:
            driver.current_safety_rating_raw = new_sr_raw
        if new_license is not None:
            driver.current_license_level = new_license

        results_written += 1

    upload_log.results_written = results_written

    # ── 9. Rebuild standings cache for this season ─────────────────────────
    await rebuild_standings(season_id, db)

    upload_log.status = "success"


async def rebuild_standings(season_id: str, db: AsyncSession) -> None:
    """
    Recompute standings for every driver in the season.
    Applies drop_weeks: exclude the lowest N race scores if the driver
    has raced more than (total_races - drop_weeks) rounds.
    """
    season_result = await db.execute(select(Season).where(Season.id == season_id))
    season: Season = season_result.scalar_one()

    # Total completed races in season
    races_result = await db.execute(
        select(Race).where(Race.season_id == season_id, Race.is_completed == True)
    )
    all_races = races_result.scalars().all()
    total_races = len(all_races)
    race_ids = [r.id for r in all_races]

    if not race_ids:
        return

    # Fetch all results for this season
    results_q = await db.execute(
        select(RaceResult).where(RaceResult.race_id.in_(race_ids))
    )
    all_results = results_q.scalars().all()

    # Group by driver
    from collections import defaultdict
    driver_results: dict[str, list[RaceResult]] = defaultdict(list)
    for r in all_results:
        driver_results[r.driver_id].append(r)

    # Delete existing cache for this season
    existing_cache = await db.execute(
        select(StandingsCache).where(StandingsCache.season_id == season_id)
    )
    for c in existing_cache.scalars():
        await db.delete(c)

    # Build new cache rows
    rows: list[StandingsCache] = []
    for driver_id, results in driver_results.items():
        races_entered = len(results)
        drop_n = 0
        if season.drop_weeks > 0 and races_entered > (total_races - season.drop_weeks):
            drop_n = min(season.drop_weeks, races_entered - max(1, total_races - season.drop_weeks))

        sorted_pts = sorted([r.calculated_points for r in results], reverse=True)
        counted_pts = sorted_pts[:races_entered - drop_n]
        dropped_pts = sorted_pts[races_entered - drop_n:]

        rows.append(StandingsCache(
            season_id=season_id,
            driver_id=driver_id,
            total_points=sum(sorted_pts),
            dropped_points=sum(dropped_pts),
            net_points=sum(counted_pts),
            wins=sum(1 for r in results if r.finish_position == 1),
            podiums=sum(1 for r in results if r.finish_position <= 3),
            fastest_laps=sum(1 for r in results if r.has_fastest_lap),
            races_counted=races_entered - drop_n,
        ))

    # Sort by net_points desc, assign positions
    rows.sort(key=lambda x: x.net_points, reverse=True)
    for i, row in enumerate(rows, start=1):
        row.position = i
        db.add(row)
