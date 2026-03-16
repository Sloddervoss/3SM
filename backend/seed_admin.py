"""
Run once after migrations to create your first admin user.

Usage (inside the backend container):
  python seed_admin.py --username admin --password YourSecurePassword

Or from the host:
  docker compose exec backend python seed_admin.py --username admin --password YourSecurePassword
"""
import asyncio
import argparse
import uuid
from datetime import datetime

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from passlib.context import CryptContext

from app.core.config import settings
from app.models.models import AdminUser

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


async def create_admin(username: str, password: str) -> None:
    engine = create_async_engine(settings.DATABASE_URL, echo=False)
    Session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with Session() as db:
        user = AdminUser(
            id=str(uuid.uuid4()),
            username=username,
            password_hash=pwd_context.hash(password),
            is_active=True,
            created_at=datetime.utcnow(),
        )
        db.add(user)
        await db.commit()
        print(f"✓ Admin user '{username}' created successfully.")

    await engine.dispose()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed first admin user")
    parser.add_argument("--username", required=True)
    parser.add_argument("--password", required=True)
    args = parser.parse_args()
    asyncio.run(create_admin(args.username, args.password))
