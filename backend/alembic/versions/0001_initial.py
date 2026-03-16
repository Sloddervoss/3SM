"""initial schema

Revision ID: 0001_initial
Revises:
Create Date: 2024-01-01 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID, JSON

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "admin_users",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("username", sa.String(64), unique=True, nullable=False),
        sa.Column("password_hash", sa.String(256), nullable=False),
        sa.Column("is_active", sa.Boolean(), default=True, nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )

    op.create_table(
        "drivers",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("nationality", sa.String(64)),
        sa.Column("profile_image_url", sa.Text()),
        sa.Column("iracing_customer_id", sa.String(32), unique=True, nullable=False),
        sa.Column("current_irating", sa.Integer(), default=1350),
        sa.Column("current_safety_rating_raw", sa.Integer(), default=0),
        sa.Column("current_license_level", sa.Integer(), default=4),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )

    op.create_table(
        "championships",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("description", sa.Text()),
        sa.Column("year", sa.Integer(), nullable=False),
        sa.Column("is_active", sa.Boolean(), default=True, nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )

    op.create_table(
        "seasons",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("championship_id", UUID(as_uuid=False), sa.ForeignKey("championships.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("drop_weeks", sa.Integer(), default=0, nullable=False),
        sa.Column("is_active", sa.Boolean(), default=True, nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )

    op.create_table(
        "scoring_positions",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("season_id", UUID(as_uuid=False), sa.ForeignKey("seasons.id", ondelete="CASCADE"), nullable=False),
        sa.Column("finish_position", sa.Integer(), nullable=False),
        sa.Column("points", sa.Integer(), nullable=False),
        sa.UniqueConstraint("season_id", "finish_position"),
    )

    op.create_table(
        "scoring_bonuses",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("season_id", UUID(as_uuid=False), sa.ForeignKey("seasons.id", ondelete="CASCADE"), nullable=False),
        sa.Column("bonus_type", sa.String(32), nullable=False),
        sa.Column("points", sa.Integer(), nullable=False),
        sa.UniqueConstraint("season_id", "bonus_type"),
    )

    op.create_table(
        "races",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("season_id", UUID(as_uuid=False), sa.ForeignKey("seasons.id", ondelete="CASCADE"), nullable=False),
        sa.Column("track_name", sa.String(128)),
        sa.Column("series_name", sa.String(128)),
        sa.Column("round_number", sa.Integer(), nullable=False),
        sa.Column("race_date", sa.DateTime()),
        sa.Column("is_completed", sa.Boolean(), default=False, nullable=False),
        sa.Column("iracing_subsession_id", sa.String(32), unique=True),
    )

    op.create_table(
        "race_results",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("race_id", UUID(as_uuid=False), sa.ForeignKey("races.id", ondelete="CASCADE"), nullable=False),
        sa.Column("driver_id", UUID(as_uuid=False), sa.ForeignKey("drivers.id", ondelete="CASCADE"), nullable=False),
        sa.Column("finish_position", sa.Integer(), nullable=False),
        sa.Column("laps_led", sa.Integer(), default=0),
        sa.Column("incidents", sa.Integer(), default=0),
        sa.Column("new_irating", sa.Integer()),
        sa.Column("new_safety_rating_raw", sa.Integer()),
        sa.Column("new_license_level", sa.Integer()),
        sa.Column("has_fastest_lap", sa.Boolean(), default=False),
        sa.Column("has_pole_position", sa.Boolean(), default=False),
        sa.Column("calculated_points", sa.Integer(), default=0),
        sa.Column("raw_json_snapshot", JSON),
        sa.Column("uploaded_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("race_id", "driver_id"),
    )

    op.create_table(
        "season_drivers",
        sa.Column("season_id", UUID(as_uuid=False), sa.ForeignKey("seasons.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("driver_id", UUID(as_uuid=False), sa.ForeignKey("drivers.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("joined_at", sa.DateTime()),
    )

    op.create_table(
        "standings_cache",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("season_id", UUID(as_uuid=False), sa.ForeignKey("seasons.id", ondelete="CASCADE"), nullable=False),
        sa.Column("driver_id", UUID(as_uuid=False), sa.ForeignKey("drivers.id", ondelete="CASCADE"), nullable=False),
        sa.Column("total_points", sa.Integer(), default=0),
        sa.Column("dropped_points", sa.Integer(), default=0),
        sa.Column("net_points", sa.Integer(), default=0),
        sa.Column("wins", sa.Integer(), default=0),
        sa.Column("podiums", sa.Integer(), default=0),
        sa.Column("fastest_laps", sa.Integer(), default=0),
        sa.Column("races_counted", sa.Integer(), default=0),
        sa.Column("position", sa.Integer()),
        sa.Column("last_calculated", sa.DateTime()),
        sa.UniqueConstraint("season_id", "driver_id"),
    )

    op.create_table(
        "upload_logs",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("filename", sa.String(256)),
        sa.Column("status", sa.String(32), default="pending"),
        sa.Column("error_message", sa.Text()),
        sa.Column("races_created", sa.Integer(), default=0),
        sa.Column("results_written", sa.Integer(), default=0),
        sa.Column("uploaded_by", UUID(as_uuid=False), sa.ForeignKey("admin_users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )


def downgrade() -> None:
    for table in [
        "upload_logs", "standings_cache", "season_drivers",
        "race_results", "races", "scoring_bonuses", "scoring_positions",
        "seasons", "championships", "drivers", "admin_users",
    ]:
        op.drop_table(table)
