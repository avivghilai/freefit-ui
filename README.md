# Freefit - Gym Locator Application

A full-stack application for finding and locating gyms and fitness studios, built with React, FastAPI, and PostgreSQL with PostGIS.

## Features

- 🗺️ **Interactive Map View** - Google Maps integration with gym markers
- 📋 **List View** - Clean, card-based gym listings
- 🔍 **Advanced Filtering** - Filter by location, category, and name
- 📍 **Location-based Search** - Find gyms near you using geolocation
- 🎨 **Modern UI** - Beautiful, responsive design

## Tech Stack

### Backend
- **Python 3.11+**
- **FastAPI** - Modern web framework
- **SQLAlchemy 2.x** - ORM
- **PostgreSQL + PostGIS** - Database with spatial extensions
- **Alembic** - Database migrations
- **Poetry** - Dependency management

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Google Maps API** - Map integration
- **React Query** - Data fetching

## Project Structure

```
freefit/
├── backend/          # FastAPI backend
│   ├── app/          # Application code
│   ├── alembic/      # Database migrations
│   └── scripts/      # Data loading scripts
├── frontend/         # React frontend
│   └── src/          # Source code
└── api_response_examples/  # Sample API responses
```

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- Docker and Docker Compose
- Poetry (for Python dependencies)
- Google Maps API key

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   poetry install
   ```

3. **Set up environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials
   ```

4. **Start PostgreSQL:**
   ```bash
   docker-compose up -d
   ```

5. **Run migrations:**
   ```bash
   poetry run alembic upgrade head
   ```

6. **Load data:**
   ```bash
   # Load gyms
   poetry run python scripts/load_mobile_full_data.py ../api_response_examples/GetMobileFullData.json
   
   # Load categories
   poetry run python scripts/load_categories.py ../api_response_examples/GetClubCategoryList.json
   ```

7. **Start backend server:**
   ```bash
   poetry run uvicorn app.main:app --reload
   ```

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Set up environment:**
   ```bash
   cp .env.example .env
   # Edit .env and add your Google Maps API key
   ```

4. **Start development server:**
   ```bash
   npm run dev
   # or
   yarn dev
   ```

The frontend will be available at `http://localhost:3000` and the backend API at `http://localhost:8000`.

## Documentation

- [Backend README](./backend/README.md) - Backend setup and API documentation
- [Frontend README](./frontend/README.md) - Frontend setup and development guide

## License

MIT

