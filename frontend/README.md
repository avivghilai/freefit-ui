# Freefit Frontend

Modern React application for finding and locating gyms and fitness studios.

## Features

- 🗺️ **Map View** - Interactive Google Maps with gym markers
- 📋 **List View** - Clean card-based list of gyms
- 🔍 **Advanced Filtering** - Filter by location, category, and name
- 📍 **Location-based Search** - Find gyms near you
- 🎨 **Modern UI** - Beautiful, responsive design with Tailwind CSS

## Tech Stack

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Google Maps API** - Map integration
- **React Query** - Data fetching and caching
- **Axios** - HTTP client

## Setup

### Prerequisites

- Node.js 18+ and npm/yarn
- Google Maps API key

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   # or
   yarn install
   ```

2. **Set up environment variables:**
   Create a `.env` file in the frontend directory:
   ```env
   VITE_API_BASE_URL=http://localhost:8000/api/v1
   VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
   ```

3. **Start development server:**
   ```bash
   npm run dev
   # or
   yarn dev
   ```

   The app will be available at `http://localhost:3000`

## Development

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## Project Structure

```
frontend/
├── src/
│   ├── components/     # Reusable UI components
│   ├── pages/          # Page components
│   ├── services/       # API services
│   ├── hooks/          # Custom React hooks
│   ├── utils/          # Utility functions
│   └── App.tsx         # Main app component
├── public/             # Static assets
└── package.json
```

## Features in Detail

### Filtering

- **Search by name/address** - Text search across gym names and addresses
- **Filter by area** - Select a specific city/area
- **Filter by category** - Select one or more categories
- **Location-based** - Use your current location to find nearby gyms

### Views

- **List View** - Grid of gym cards with key information
- **Map View** - Interactive map with markers for each gym

### Responsive Design

The app is fully responsive and works on:
- Desktop
- Tablet
- Mobile

