# 3 Stripe Motorsport — Team Portal

> Full-stack iRacing league management dashboard — built for 3SM.

---

## Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Frontend   | Next.js 14 · Tailwind CSS · TypeScript |
| Backend    | FastAPI · SQLAlchemy (async) · Alembic |
| Database   | PostgreSQL 16                        |
| Proxy      | Nginx                                |
| Runtime    | Docker · docker-compose              |

---

## Directory Structure

```
3sm-portal/
├── docker-compose.yml
├── .env.example
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── seed_admin.py          ← create your first admin user
│   ├── alembic.ini
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   │       └── 0001_initial.py
│   └── app/
│       ├── main.py            ← FastAPI entrypoint
│       ├── db.py              ← async PostgreSQL session
│       ├── core/
│       │   ├── config.py      ← pydantic-settings
│       │   └── security.py    ← JWT + bcrypt
│       ├── models/
│       │   └── models.py      ← SQLAlchemy ORM models
│       ├── schemas/
│       │   └── schemas.py     ← Pydantic request/response
│       ├── routers/
│       │   ├── auth.py        ← /auth/*
│       │   └── routes.py      ← all other endpoints
│       └── services/
│           └── parser.py      ← iRacing JSON → DB + standings engine
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tailwind.config.ts
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   ├── (public)/          ← public pages
│   │   │   ├── page.tsx       ← Home + countdown
│   │   │   ├── standings/
│   │   │   ├── results/
│   │   │   ├── calendar/
│   │   │   └── drivers/
│   │   └── admin/             ← password-protected admin
│   │       ├── layout.tsx
│   │       ├── AdminShell.tsx
│   │       ├── AuthContext.tsx
│   │       ├── page.tsx       ← Dashboard
│   │       ├── login/
│   │       ├── championships/
│   │       ├── seasons/
│   │       ├── drivers/
│   │       ├── races/
│   │       ├── upload/
│   │       └── users/
│   ├── components/
│   │   ├── layout/
│   │   │   └── Navbar.tsx
│   │   └── racing/
│   │       └── CountdownTimer.tsx
│   └── lib/
│       ├── api.ts             ← fetch wrapper
│       └── types.ts           ← shared TypeScript types
└── nginx/
    └── nginx.conf
```

---

## First-Time Setup

### 1. Clone and configure environment

```bash
git clone <your-repo-url> 3sm-portal
cd 3sm-portal

cp .env.example .env
```

Edit `.env` and fill in every value:

```env
POSTGRES_DB=3sm_portal
POSTGRES_USER=3sm_user
POSTGRES_PASSWORD=<strong_password>

# Generate with: openssl rand -hex 32
SECRET_KEY=<your_secret_key>
ACCESS_TOKEN_EXPIRE_MINUTES=480

PORT=80
NEXT_PUBLIC_API_URL=http://localhost/api
```

> **Production note:** If deploying with a domain name, set `NEXT_PUBLIC_API_URL=https://yourdomain.com/api`.

---

### 2. Build and start containers

```bash
docker compose up -d --build
```

This will:
1. Start PostgreSQL and wait for it to be healthy
2. Run `alembic upgrade head` automatically (creates all tables)
3. Start the FastAPI backend on port 8000 (internal)
4. Build and start the Next.js frontend on port 3000 (internal)
5. Start Nginx on port 80 (public), routing `/api` → backend and `/` → frontend

---

### 3. Create your first admin user

```bash
docker compose exec backend python seed_admin.py \
  --username admin \
  --password YourSecurePasswordHere
```

You can create additional admin users from the Admin Panel once logged in.

---

### 4. Access the portal

| URL                        | Description           |
|----------------------------|-----------------------|
| `http://localhost/`        | Public portal         |
| `http://localhost/admin`   | Admin panel           |
| `http://localhost/api/docs`| FastAPI Swagger UI    |

---

## Day-to-Day Operations

### Uploading a Race Result

1. Export your iRacing session result as JSON from the iRacing website or via the iRacing API
2. Go to **Admin → Upload Results**
3. Select the correct **Season** and **Round Number**
4. Drop the `.json` file onto the upload zone (or click to browse)
5. The system will:
   - Parse all driver results
   - Match drivers by `cust_id` against your registered roster
   - Calculate points using the season's scoring system
   - Detect Fastest Lap (shortest `best_lap_time`) and Pole Position (P1 in qualifying session)
   - Update every matched driver's live iRating and Safety Rating
   - Rebuild the standings cache for the season

> **Unknown drivers** (not registered in 3SM) are silently skipped. Only team members you've added under **Admin → Drivers** will appear in results.

---

### Adding a New Season with Custom Scoring

1. **Admin → Championships** — create the championship if it doesn't exist
2. **Admin → Seasons → New Season**
   - Select the championship
   - Set **Drop Weeks** (e.g. `2` = best 8 out of 10 rounds count)
   - Edit the **Points Per Position** table (defaults to F1-style 25-18-15…)
   - Set **Fastest Lap** and **Pole Position** bonus points
3. **Admin → Races** — add the race schedule for the season
4. **Admin → Drivers** → use the season dropdown to enrol drivers

---

### Managing Drivers

Each driver must be registered with their **iRacing Customer ID** (a numeric string found on their iRacing profile or in JSON exports as `cust_id`). This is how results are matched.

- iRating and Safety Rating are updated automatically on every upload
- Profile images are set via URL (link to any publicly hosted image)

---

## Database Migrations

Migrations run automatically on container start via the `CMD` in the backend `Dockerfile`. To run them manually:

```bash
# Run all pending migrations
docker compose exec backend alembic upgrade head

# Rollback one migration
docker compose exec backend alembic downgrade -1

# Create a new migration after model changes
docker compose exec backend alembic revision --autogenerate -m "describe your change"
```

---

## Useful Commands

```bash
# View live logs
docker compose logs -f

# Restart just the backend (after code changes without rebuild)
docker compose restart backend

# Full rebuild (after Dockerfile or dependency changes)
docker compose up -d --build

# Open a PostgreSQL shell
docker compose exec postgres psql -U 3sm_user -d 3sm_portal

# Stop everything
docker compose down

# Stop and wipe all data (DESTRUCTIVE)
docker compose down -v
```

---

## iRacing JSON Reference

The parser reads these keys from the iRacing session export:

| iRacing Key | Mapped To | Notes |
|---|---|---|
| `subsession_id` | `races.iracing_subsession_id` | Dedup guard — re-uploading same file is a no-op |
| `track.track_name` | `races.track_name` | |
| `series_name` | `races.series_name` | |
| `start_time` | `races.race_date` | ISO 8601 |
| `session_results[].simsession_type_name` | Session filter | `"Race"` for results, `"Qualify"` for pole |
| `results[].cust_id` | Matched to `drivers.iracing_customer_id` | |
| `results[].finish_position` | `race_results.finish_position` | 0-indexed → stored as 1-indexed |
| `results[].laps_led` | `race_results.laps_led` | |
| `results[].incidents` | `race_results.incidents` | |
| `results[].new_irating` | `race_results.new_irating` + `drivers.current_irating` | |
| `results[].new_sub_level` | `race_results.new_safety_rating_raw` | Divide by 100 for display (e.g. 499 → `A 4.99`) |
| `results[].new_license_level` | `race_results.new_license_level` | 1=R, 2=D, 3=C, 4=B, 5=A, 6=P |
| `results[].best_lap_time` | Fastest Lap detection | Min positive value across race session |
| Qualifying P1 `cust_id` | Pole Position detection | `finish_position == 0` in qualify session |

---

## Safety Rating Display

iRacing encodes Safety Rating as two values: `new_license_level` (1–6) and `new_sub_level` (0–499). The portal converts these to the familiar display format:

```
level 5, sub_level 499  →  "A 4.99"
level 4, sub_level 325  →  "B 3.25"
level 6, sub_level 100  →  "P 1.00"
```

License level mapping: `1=R · 2=D · 3=C · 4=B · 5=A · 6=P`

---

## Drop Weeks Algorithm

The standings engine applies the following logic when `drop_weeks > 0`:

1. Collect all of a driver's race points for the season, sorted descending
2. Calculate how many rounds to drop:
   ```
   races_to_drop = min(drop_weeks, max(0, races_entered - (total_rounds - drop_weeks)))
   ```
3. Sum the top `(races_entered - races_to_drop)` scores as `net_points`
4. The dropped amount is shown separately in the standings table

This means a driver must have entered enough races before any drops apply — a driver who has only raced once in a 10-round season with 2 drop weeks gets 0 drops.

---

## API Documentation

With the stack running, visit `http://localhost/api/docs` for the interactive Swagger UI covering all endpoints:

- `GET/POST/PATCH/DELETE /championships`
- `GET/POST/PATCH/DELETE /seasons`
- `POST/DELETE /seasons/{id}/drivers/{driver_id}`
- `GET/POST/PATCH/DELETE /drivers`
- `GET/POST/PATCH/DELETE /races`
- `GET /races/{id}/results`
- `GET /standings/{season_id}`
- `POST /upload` (multipart form: `file`, `season_id`, `round_number`)
- `GET /upload`
- `POST /auth/login`
- `GET /auth/me`
- `GET/POST/DELETE /auth/users`

---

## Design System

The UI uses **Barlow Condensed** (display headings, labels, numbers) paired with **Barlow** (body text) and **JetBrains Mono** (data chips, code). The colour palette is built around:

- `#0a0a0a` — carbon black base
- `#e8001c` — 3SM red accent
- `#c0c0c0` — chrome/silver for iRating chips
- `#14b8a6` — teal for Safety Rating chips
- `#f59e0b` — amber for P1 / gold accents

---

## Production Hardening Checklist

Before going public:

- [ ] Change all `.env` values from defaults
- [ ] Generate a fresh `SECRET_KEY` with `openssl rand -hex 32`
- [ ] Point `NEXT_PUBLIC_API_URL` to your real domain
- [ ] Add TLS termination (Nginx SSL config or a separate reverse proxy like Caddy/Traefik)
- [ ] Set `CORS` origins in `backend/app/main.py` to your domain instead of `"*"`
- [ ] Consider rate limiting on the `/upload` endpoint via Nginx
- [ ] Set up database backups (`pg_dump` cron or Proxmox snapshot)

---

*3 Stripe Motorsport Portal — built for racers, by racers.*
