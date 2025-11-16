# Freefit Backend

Backend API for the Freefit gym locator application.

## Tech Stack

- **Python 3.11+**
- **FastAPI** - Modern web framework
- **SQLAlchemy 2.x** - ORM
- **Alembic** - Database migrations
- **PostgreSQL + PostGIS** - Database with spatial extensions
- **Poetry** - Dependency management

## Setup

### Prerequisites

- Python 3.11 or higher
- Poetry (install from https://python-poetry.org/docs/#installation)
- Docker and Docker Compose (for PostgreSQL with PostGIS)

### Installation

1. **Install dependencies:**
   ```bash
   poetry install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials if needed
   ```

3. **Start PostgreSQL with PostGIS:**
   ```bash
   docker-compose up -d
   ```

4. **Run database migrations:**
   ```bash
   poetry run alembic upgrade head
   ```

## Database Schema

The database includes the following tables:

- **areas** - City/region information
- **gyms** - Core gym data with PostGIS geography column for spatial queries
- **categories** - Gym category types
- **gym_categories** - Many-to-many relationship between gyms and categories
- **club_coordinates** - Additional coordinates per gym

## Project Structure

```
backend/
├── app/
│   ├── api/
│   │   └── v1/          # API endpoints
│   ├── core/
│   │   ├── config.py     # Configuration
│   │   └── database.py   # Database connection
│   ├── models/           # SQLAlchemy models
│   └── schemas/          # Pydantic schemas
├── alembic/              # Database migrations
├── alembic.ini           # Alembic configuration
├── docker-compose.yml    # PostgreSQL + PostGIS setup
└── pyproject.toml        # Poetry dependencies
```

## Running Migrations

```bash
# Create a new migration
poetry run alembic revision --autogenerate -m "description"

# Apply migrations
poetry run alembic upgrade head

# Rollback one migration
poetry run alembic downgrade -1
```

## Development

Activate the Poetry shell:
```bash
poetry shell
```

Or run commands with Poetry:
```bash
poetry run <command>
```

## Data Import

To load gym data from the JSON file:

```bash
# Make sure the database is running and migrations are applied
docker-compose up -d
poetry run alembic upgrade head

# Load data from JSON file
poetry run python scripts/load_mobile_full_data.py ../api_response_examples/GetMobileFullData.json

# Or use dry-run to test without writing to database
poetry run python scripts/load_mobile_full_data.py ../api_response_examples/GetMobileFullData.json --dry-run
```

The script will:
- Parse the JSON file (handling the nested `Data` field)
- Create/update areas from `CityList` and gym data
- Create/update gyms with all their properties
- Set PostGIS geography points for spatial queries
- Create club coordinates for each gym

### Loading Categories

To load category data:

```bash
poetry run python scripts/load_categories.py ../api_response_examples/GetClubCategoryList.json

# Or use dry-run to test
poetry run python scripts/load_categories.py ../api_response_examples/GetClubCategoryList.json --dry-run
```

The script will:
- Parse the JSON file (handling the nested `Data` field)
- Load both main categories and subcategories
- Generate URL-friendly slugs for each category
- Create/update categories in the database

### Fetching Gym-Category Mappings

To fetch gym-category relationships from the Freefit API:

```bash
poetry run python scripts/fetch_gym_categories.py <token> <phone>

# With custom output directory
poetry run python scripts/fetch_gym_categories.py <token> <phone> --output-dir ./api_responses

# Dry-run mode (fetch but don't save to database)
poetry run python scripts/fetch_gym_categories.py <token> <phone> --dry-run

# With custom delay between requests (to avoid rate limiting)
poetry run python scripts/fetch_gym_categories.py <token> <phone> --delay 1.0
```

The script will:
- Fetch all categories from the database
- For each category, make an API request to GetMobileClubsIdsByCategory
- Save raw API responses to JSON files in the output directory
- Parse responses and create gym_category relationships in the database
- Handle duplicates gracefully (skips existing relationships)

