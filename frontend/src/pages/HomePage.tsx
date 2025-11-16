import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { List, Map as MapIcon, Loader2 } from 'lucide-react';
import { useGyms } from '../hooks/useGyms';
import FilterBar from '../components/FilterBar';
import GymCard from '../components/GymCard';
import GymMap from '../components/GymMap';
import { Gym } from '../services/api';

type ViewMode = 'list' | 'map';

const DEFAULT_CENTER = { lat: 31.7683, lng: 35.2137 }; // Jerusalem, Israel

export default function HomePage() {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArea, setSelectedArea] = useState<number | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedGym, setSelectedGym] = useState<Gym | null>(null);
  const [searchLocation, setSearchLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [viewportBounds, setViewportBounds] = useState<{
    ne: { lat: number; lng: number };
    sw: { lat: number; lng: number };
  } | null>(null);
  const [mapCenterState, setMapCenterState] = useState(DEFAULT_CENTER);

  // Memoize map center to prevent unnecessary updates
  const mapCenter = useMemo(() => {
    if (searchLocation) return searchLocation;
    if (userLocation) return userLocation;
    return mapCenterState;
  }, [searchLocation, userLocation, mapCenterState]);

  // Build API params
  const apiParams: any = {
    limit: 100,
    offset: 0,
  };

  if (searchQuery) {
    apiParams.q = searchQuery;
  }

  if (selectedArea) {
    apiParams.area_id = selectedArea;
  }

  if (selectedCategories.length > 0) {
    apiParams.categories = selectedCategories.join(',');
  }

  // Use search location if available, otherwise use user location
  const activeLocation = searchLocation || userLocation;
  
  // Priority: viewport bounds (when user manually moves map) > location-based search > default
  if (viewportBounds && viewMode === 'map') {
    // Viewport bounds take priority when user manually explores the map
    apiParams.ne_lat = viewportBounds.ne.lat;
    apiParams.ne_lng = viewportBounds.ne.lng;
    apiParams.sw_lat = viewportBounds.sw.lat;
    apiParams.sw_lng = viewportBounds.sw.lng;
    apiParams.sort = 'name';
  } else if (activeLocation) {
    // Location-based search (when user searches for address or uses location)
    apiParams.lat = activeLocation.lat;
    apiParams.lng = activeLocation.lng;
    apiParams.radius_km = 20;
    apiParams.sort = 'distance';
  } else {
    // Default: no location or viewport filtering
    apiParams.sort = 'name';
  }

  const { data, isLoading, error } = useGyms(apiParams);

  const gyms = data?.items || [];
  const total = data?.total || 0;


  // Update map center state only when explicitly changing location (not on viewport changes)
  // This prevents the map from resetting when user pans/zooms
  useEffect(() => {
    if (searchLocation) {
      setMapCenterState(searchLocation);
    } else if (userLocation) {
      setMapCenterState(userLocation);
    }
    // Don't update center when viewport changes - let user control the map
  }, [searchLocation, userLocation]); // Removed viewMode and gyms from deps

  const handleUseLocation = useCallback(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          // Ensure coordinates are in correct order (lat, lng)
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          
          // Validate coordinates are reasonable (Israel is roughly 29-34°N, 34-36°E)
          // If coordinates seem wrong (e.g., Ukraine is ~48-50°N), use default center
          if (lat < 29 || lat > 34 || lng < 34 || lng > 36) {
            console.warn('Location seems outside Israel bounds, using default center');
            setUserLocation(DEFAULT_CENTER);
            setMapCenter(DEFAULT_CENTER);
          } else {
            const location = { lat, lng };
            setUserLocation(location);
            setMapCenter(location);
            // Clear search location when using actual location
            setSearchLocation(null);
          }
        },
        (error) => {
          console.error('Error getting location:', error);
          alert('Unable to get your location. Please enable location services.');
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  }, []);

  const handleGymClick = useCallback((gym: Gym | null) => {
    setSelectedGym(gym);
    if (gym) {
      setMapCenterState(gym.location);
    }
  }, []);

  const handleLocationSelect = useCallback((location: { lat: number; lng: number }) => {
    setSearchLocation(location);
    setMapCenterState(location);
    // Clear user location and viewport bounds when searching for a new location
    setUserLocation(null);
    setViewportBounds(null);
  }, []);

  // Use refs to access current values without causing callback recreation
  const searchLocationRef = useRef(searchLocation);
  const userLocationRef = useRef(userLocation);
  
  useEffect(() => {
    searchLocationRef.current = searchLocation;
    userLocationRef.current = userLocation;
  }, [searchLocation, userLocation]);

  const handleBoundsChanged = useCallback((bounds: {
    ne: { lat: number; lng: number };
    sw: { lat: number; lng: number };
  }) => {
    // When user manually moves the map, switch to viewport-based filtering
    // This clears location-based search so viewport takes priority
    setViewportBounds(bounds);
    // Clear location-based searches when user manually moves map
    if (searchLocationRef.current) {
      setSearchLocation(null);
    }
    if (userLocationRef.current) {
      setUserLocation(null);
    }
  }, []); // Empty deps - callback never changes

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Freefit</h1>
              <p className="text-sm text-gray-600">Find gyms and studios near you</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setViewMode('list')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 flex items-center gap-2 ${
                  viewMode === 'list'
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <List className="w-4 h-4" />
                List
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 flex items-center gap-2 ${
                  viewMode === 'map'
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <MapIcon className="w-4 h-4" />
                Map
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Filter Bar */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedArea={selectedArea}
        onAreaChange={setSelectedArea}
        selectedCategories={selectedCategories}
        onCategoriesChange={setSelectedCategories}
        userLocation={userLocation}
        gyms={gyms}
      />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {error ? (
          <div className="text-center py-20">
            <p className="text-red-600 mb-2">Error loading gyms</p>
            <p className="text-sm text-gray-600">Please try again later</p>
          </div>
        ) : (
          <>
            {/* Results Count */}
            <div className="mb-4 text-sm text-gray-600 flex items-center gap-2">
              {isLoading && <Loader2 className="w-4 h-4 animate-spin text-primary-600" />}
              Found {total} {total === 1 ? 'gym' : 'gyms'}
            </div>

            {viewMode === 'list' ? (
              /* List View */
              <>
                {isLoading && gyms.length === 0 ? (
                  <div className="flex items-center justify-center py-20">
                    <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {gyms.map((gym) => (
                      <GymCard
                        key={gym.id}
                        gym={gym}
                        onClick={() => handleGymClick(gym)}
                      />
                    ))}
                  </div>
                )}
              </>
            ) : (
              /* Map View - Always render to prevent unmounting */
              <div className="h-[calc(100vh-300px)] min-h-[600px] rounded-lg overflow-hidden shadow-lg relative">
                {isLoading && (
                  <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
                    <div className="bg-white rounded-lg shadow-lg px-4 py-3 flex items-center gap-3">
                      <Loader2 className="w-5 h-5 animate-spin text-primary-600" />
                      <span className="text-sm text-gray-700">Loading gyms...</span>
                    </div>
                  </div>
                )}
                <GymMap
                  key="gym-map-component" // Stable key to prevent remounting
                  gyms={gyms}
                  center={mapCenter}
                  zoom={11} // Always use same zoom - let user control it
                  onGymClick={handleGymClick}
                  selectedGym={selectedGym}
                  userLocation={userLocation}
                  onLocationSelect={handleLocationSelect}
                  onBoundsChanged={handleBoundsChanged}
                  shouldUpdateCenter={!!(searchQuery || searchLocation || userLocation)}
                  onUseLocation={handleUseLocation}
                />
              </div>
            )}

            {gyms.length === 0 && !isLoading && (
              <div className="text-center py-20">
                <p className="text-gray-600 mb-2">No gyms found</p>
                <p className="text-sm text-gray-500">Try adjusting your filters</p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

