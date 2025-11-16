import { useMemo, useRef, useState, useEffect, memo, useCallback } from "react";
import { GoogleMap, useLoadScript, InfoWindow } from "@react-google-maps/api";
import { Gym } from "../services/api";
import { Search, X, Loader2, MapPin, Navigation } from "lucide-react";
import AdvancedMarker from "./AdvancedMarker";

// Note: We're using Geocoding API instead of Places Autocomplete to avoid deprecation warnings
// We need to load the marker library for AdvancedMarkerElement
const libraries: "marker"[] = ["marker"];

interface GymMapProps {
  gyms: Gym[];
  center: { lat: number; lng: number };
  zoom?: number;
  onGymClick?: (gym: Gym) => void;
  selectedGym?: Gym | null;
  userLocation?: { lat: number; lng: number } | null;
  onLocationSelect?: (location: { lat: number; lng: number }) => void;
  onBoundsChanged?: (bounds: {
    ne: { lat: number; lng: number };
    sw: { lat: number; lng: number };
  }) => void;
  shouldUpdateCenter?: boolean;
  onUseLocation?: () => void;
}

function GymMapComponent({
  gyms,
  center,
  zoom = 12,
  onGymClick,
  selectedGym,
  userLocation,
  onLocationSelect,
  onBoundsChanged,
  shouldUpdateCenter = true,
  onUseLocation,
}: GymMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";

  if (!apiKey) {
    console.error("Google Maps API key is missing!");
  }

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const [searchValue, setSearchValue] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchSuggestions, setSearchSuggestions] = useState<
    Array<{ address: string; location: { lat: number; lng: number } }>
  >([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const geocoderRef = useRef<google.maps.Geocoder | null>(null);
  const debounceTimerRef = useRef<number | null>(null);

  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: apiKey,
    libraries,
    version: "weekly", // Use weekly version for latest features
  });

  // Initialize geocoder when map is loaded
  useEffect(() => {
    if (isLoaded && window.google) {
      geocoderRef.current = new window.google.maps.Geocoder();
    }
  }, [isLoaded]);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    if (showSuggestions) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showSuggestions]);

  // Cleanup bounds change timer on unmount
  useEffect(() => {
    return () => {
      if (boundsChangeTimerRef.current) {
        clearTimeout(boundsChangeTimerRef.current);
      }
    };
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    setShowSuggestions(value.length > 0);

    // Clear previous timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Debounce geocoding requests
    if (value.length > 2 && geocoderRef.current) {
      debounceTimerRef.current = setTimeout(() => {
        performGeocode(value);
      }, 300);
    } else {
      setSearchSuggestions([]);
    }
  };

  const performGeocode = (address: string) => {
    if (!geocoderRef.current) return;

    setIsSearching(true);
    geocoderRef.current.geocode(
      {
        address: `${address}, Israel`,
        componentRestrictions: { country: "il" },
      },
      (results, status) => {
        setIsSearching(false);
        if (status === "OK" && results) {
          const suggestions = results.slice(0, 5).map((result) => ({
            address: result.formatted_address,
            location: {
              lat: result.geometry.location.lat(),
              lng: result.geometry.location.lng(),
            },
          }));
          setSearchSuggestions(suggestions);
        } else {
          setSearchSuggestions([]);
        }
      }
    );
  };

  const handleSelectLocation = (suggestion: {
    address: string;
    location: { lat: number; lng: number };
  }) => {
    setSearchValue(suggestion.address);
    setShowSuggestions(false);
    setSearchSuggestions([]);
    onLocationSelect?.(suggestion.location);
  };

  const handleClearSearch = () => {
    setSearchValue("");
    setShowSuggestions(false);
    setSearchSuggestions([]);
    if (searchInputRef.current) {
      searchInputRef.current.value = "";
    }
  };

  // Calculate bounds from gyms to center map around them
  const gymsBounds = useMemo(() => {
    const validGyms = gyms.filter(
      (g) => g.location && g.location.lat && g.location.lng
    );
    if (validGyms.length === 0) return null;

    const lats = validGyms.map((g) => g.location.lat);
    const lngs = validGyms.map((g) => g.location.lng);

    return {
      north: Math.max(...lats),
      south: Math.min(...lats),
      east: Math.max(...lngs),
      west: Math.min(...lngs),
    };
  }, [gyms]);

  const mapRef = useRef<google.maps.Map | null>(null);

  const mapId = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || "freefit-map";

  const mapOptions = useMemo(
    () => ({
      disableDefaultUI: false,
      clickableIcons: true,
      scrollwheel: true,
      mapId: mapId, // Required for AdvancedMarkerElement
    }),
    [mapId]
  );

  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
  const boundsChangeTimerRef = useRef<number | null>(null);
  const isUserInteractingRef = useRef(false);
  const lastExplicitCenterRef = useRef<{ lat: number; lng: number } | null>(
    null
  );
  const initialCenterRef = useRef(center); // Store initial center, never change this ref
  const initialZoomRef = useRef(zoom); // Store initial zoom, never change this ref
  const isMapLoadedRef = useRef(false);
  const hasSetInitialCenterRef = useRef(false);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null); // Track InfoWindow instance

  // Store onBoundsChanged in a ref so it doesn't cause callback recreation
  const onBoundsChangedRef = useRef(onBoundsChanged);
  useEffect(() => {
    onBoundsChangedRef.current = onBoundsChanged;
  }, [onBoundsChanged]);

  const onMapLoad = useCallback(
    (map: google.maps.Map) => {
      mapRef.current = map;
      setMapInstance(map);
      isMapLoadedRef.current = true;
      hasSetInitialCenterRef.current = true;
      lastExplicitCenterRef.current = initialCenterRef.current;

      // Set initial center and zoom programmatically
      map.setCenter(initialCenterRef.current);
      map.setZoom(initialZoomRef.current);

      // Verify Map ID is set correctly
      if (!mapId) {
        console.error(
          "Map ID is missing! AdvancedMarkerElement requires a valid Map ID. Please set VITE_GOOGLE_MAPS_MAP_ID in your .env file."
        );
      }

      // Get initial bounds after map loads (only if onBoundsChanged is provided)
      const boundsCallback = onBoundsChangedRef.current;
      if (boundsCallback) {
        setTimeout(() => {
          const bounds = map.getBounds();
          if (bounds) {
            const ne = bounds.getNorthEast();
            const sw = bounds.getSouthWest();
            boundsCallback({
              ne: { lat: ne.lat(), lng: ne.lng() },
              sw: { lat: sw.lat(), lng: sw.lng() },
            });
          }
        }, 300); // Slightly longer delay to ensure map is fully rendered
      }
    },
    [mapId]
  ); // Only depend on mapId - everything else uses refs

  // Fit map to gyms bounds when they change (e.g., after search)
  // Only do this when we have multiple gyms and should update center
  useEffect(() => {
    if (!mapInstance || !gymsBounds || !isMapLoadedRef.current) return;

    const validGyms = gyms.filter(
      (g) => g.location && g.location.lat && g.location.lng
    );

    // Only fit bounds if we have multiple gyms and should update center
    if (
      validGyms.length > 1 &&
      shouldUpdateCenter &&
      !isUserInteractingRef.current
    ) {
      const bounds = new google.maps.LatLngBounds();
      bounds.extend(new google.maps.LatLng(gymsBounds.north, gymsBounds.east));
      bounds.extend(new google.maps.LatLng(gymsBounds.south, gymsBounds.west));

      // Add padding to bounds
      mapInstance.fitBounds(bounds, 50);
    }
  }, [mapInstance, gymsBounds, shouldUpdateCenter, gyms]);

  // Update center only when explicitly changed (not during user interaction)
  useEffect(() => {
    if (!mapInstance || !shouldUpdateCenter || !isMapLoadedRef.current) return;

    // Only update center if it's different from the last explicit center
    // and user is not currently interacting
    if (
      !isUserInteractingRef.current &&
      lastExplicitCenterRef.current &&
      (center.lat !== lastExplicitCenterRef.current.lat ||
        center.lng !== lastExplicitCenterRef.current.lng)
    ) {
      mapInstance.setCenter(center);
      lastExplicitCenterRef.current = center;
      // Don't update initialCenterRef - keep it stable to prevent re-renders
    } else if (!lastExplicitCenterRef.current && mapInstance) {
      // Initial center
      mapInstance.setCenter(center);
      lastExplicitCenterRef.current = center;
    }
  }, [mapInstance, center, shouldUpdateCenter]);

  const handleBoundsChanged = useCallback(() => {
    if (!mapInstance) return;

    // Clear previous timer
    if (boundsChangeTimerRef.current) {
      clearTimeout(boundsChangeTimerRef.current);
    }

    // Debounce bounds changes (wait 500ms after user stops moving/zooming)
    boundsChangeTimerRef.current = setTimeout(() => {
      const bounds = mapInstance.getBounds();
      if (bounds) {
        const ne = bounds.getNorthEast();
        const sw = bounds.getSouthWest();
        const boundsCallback = onBoundsChangedRef.current;
        if (boundsCallback) {
          boundsCallback({
            ne: { lat: ne.lat(), lng: ne.lng() },
            sw: { lat: sw.lat(), lng: sw.lng() },
          });
        }
      }
      // User has finished interacting
      isUserInteractingRef.current = false;
    }, 500);
  }, [mapInstance]); // Only depend on mapInstance

  // Use onIdle instead of onBoundsChanged to avoid triggering during drag
  const handleIdle = useCallback(() => {
    handleBoundsChanged();
  }, [handleBoundsChanged]);

  const handleDragStart = useCallback(() => {
    console.log("🖱️ User started dragging");
    // Mark that user is interacting - prevent center updates
    isUserInteractingRef.current = true;
    // Clear any pending bounds updates during drag
    if (boundsChangeTimerRef.current) {
      clearTimeout(boundsChangeTimerRef.current);
    }
  }, []);

  const handleZoomChanged = useCallback(() => {
    console.log("🔍 User changed zoom");
    // Mark that user is interacting - prevent center updates
    isUserInteractingRef.current = true;
  }, []);

  if (loadError) {
    const errorMessage = loadError.message || "Unknown error";
    const isApiNotActivated =
      errorMessage.includes("ApiNotActivatedMapError") ||
      errorMessage.includes("api-not-activated");
    const isInvalidKey =
      errorMessage.includes("InvalidKeyMapError") ||
      errorMessage.includes("invalid-key");

    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-lg p-6">
        <div className="text-center max-w-md">
          <p className="text-red-600 font-semibold mb-2">
            Error loading Google Maps
          </p>
          {!apiKey ? (
            <>
              <p className="text-sm text-gray-600 mb-2">API key is missing</p>
              <p className="text-xs text-gray-500">
                Please set VITE_GOOGLE_MAPS_API_KEY in your .env file
              </p>
            </>
          ) : isApiNotActivated ? (
            <>
              <p className="text-sm text-gray-600 mb-2">
                Maps JavaScript API not activated
              </p>
              <p className="text-xs text-gray-500 mb-4">
                Please enable the Maps JavaScript API in Google Cloud Console:
              </p>
              <a
                href="https://console.cloud.google.com/apis/library/maps-backend.googleapis.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-600 hover:text-primary-700 text-sm underline"
              >
                Enable Maps JavaScript API
              </a>
            </>
          ) : isInvalidKey ? (
            <>
              <p className="text-sm text-gray-600 mb-2">Invalid API key</p>
              <p className="text-xs text-gray-500">
                Please check your API key in Google Cloud Console
              </p>
            </>
          ) : (
            <>
              <p className="text-sm text-gray-600 mb-2">{errorMessage}</p>
              <p className="text-xs text-gray-500">
                Please check your API key and ensure billing is enabled
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-white rounded-lg">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary-600 mx-auto mb-2" />
          <p className="text-sm text-gray-600">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full rounded-lg overflow-hidden">
      {/* Address Search Bar */}
      {onLocationSelect && (
        <div className="absolute top-4 left-4 right-4 z-10 max-w-md">
          <div
            ref={searchContainerRef}
            className="relative bg-white rounded-lg shadow-lg"
          >
            <div className="flex items-center gap-2 p-2">
              <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search for an address..."
                value={searchValue}
                onChange={(e) => handleSearchChange(e.target.value)}
                onFocus={() => setShowSuggestions(searchValue.length > 0)}
                className="flex-1 outline-none text-sm"
              />
              {isSearching && (
                <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
              )}
              {searchValue && !isSearching && (
                <button
                  onClick={handleClearSearch}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Suggestions Dropdown */}
            {showSuggestions && searchSuggestions.length > 0 && (
              <div className="border-t border-gray-200 max-h-60 overflow-y-auto">
                {searchSuggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => handleSelectLocation(suggestion)}
                    className="w-full text-left px-4 py-2 hover:bg-gray-50 transition-colors text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="truncate">{suggestion.address}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <GoogleMap
        key="gym-map-stable" // Stable key to prevent remounting
        options={mapOptions}
        // Always pass stable center/zoom refs - they never change after initial load
        center={initialCenterRef.current}
        zoom={initialZoomRef.current}
        mapContainerClassName="w-full h-full rounded-lg"
        onLoad={onMapLoad}
        onIdle={handleIdle}
        onDragStart={handleDragStart}
        onZoomChanged={handleZoomChanged}
        onClick={() => {
          // Close gym popup when clicking on map
          if (selectedGym) {
            onGymClick?.(null as any);
          }
        }}
      >
        {/* User Location Marker */}
        {userLocation && mapInstance && (
          <AdvancedMarker
            position={userLocation}
            map={mapInstance}
            // Don't pass title to prevent default popup
            color="#3b82f6"
            zIndex={1000}
          />
        )}

        {/* Gym Markers */}
        {mapInstance &&
          (() => {
            const validGyms = gyms.filter((gym) => {
              const hasLocation =
                gym.location && gym.location.lat && gym.location.lng;
              if (!hasLocation) {
                console.warn(
                  `⚠️ Gym ${gym.id} (${gym.name}) missing location:`,
                  gym.location
                );
              }
              return hasLocation;
            });

            return validGyms.map((gym) => {
              return (
                <AdvancedMarker
                  key={gym.id}
                  position={gym.location}
                  map={mapInstance}
                  // Remove title to prevent default popup - we use InfoWindow instead
                  color={selectedGym?.id === gym.id ? "#0ea5e9" : "#ef4444"}
                  onClick={() => {
                    // Close any existing InfoWindows before opening new one
                    if (mapInstance) {
                      onGymClick?.(null as any);
                      setTimeout(() => {
                        onGymClick?.(gym);
                      }, 50);
                    } else {
                      onGymClick?.(gym);
                    }
                  }}
                />
              );
            });
          })()}

        {/* Info Window for Selected Gym - Only render if we have a valid gym */}
        {/* Use key prop to ensure React doesn't create duplicate instances */}
        {selectedGym && selectedGym.location && (
          <InfoWindow
            key={`gym-infowindow-${selectedGym.id}`}
            position={selectedGym.location}
            onCloseClick={() => {
              // Close any existing InfoWindows
              if (infoWindowRef.current) {
                infoWindowRef.current.close();
                infoWindowRef.current = null;
              }
              onGymClick?.(null as any);
            }}
            onLoad={(infoWindow) => {
              // Close any previously opened InfoWindow to prevent duplicates
              if (
                infoWindowRef.current &&
                infoWindowRef.current !== infoWindow
              ) {
                infoWindowRef.current.close();
              }

              // Store reference to this InfoWindow
              infoWindowRef.current = infoWindow;

              // Close any other InfoWindows that might exist in the DOM
              setTimeout(() => {
                const allInfoWindows = document.querySelectorAll(
                  '.gm-style-iw, [role="dialog"][class*="gm-style"]'
                );

                // Close all InfoWindows except the current one
                allInfoWindows.forEach((iw) => {
                  const iwElement = iw as HTMLElement;

                  // Check if this is our InfoWindow by checking for our data attribute or gym name
                  const isOurWindow =
                    iwElement.innerHTML.includes("data-gym-infowindow") ||
                    iwElement.innerHTML.includes(selectedGym.name);

                  if (!isOurWindow && allInfoWindows.length > 1) {
                    // Try to find and close the InfoWindow instance
                    const closeBtn = iwElement.querySelector(
                      '.gm-ui-hover-effect, [title="Close"]'
                    );
                    if (closeBtn) {
                      (closeBtn as HTMLElement).click();
                    }
                  }
                });
              }, 50);

              // Add a data attribute to identify our InfoWindow
              const content = infoWindow.getContent();
              if (content && typeof content !== "string") {
                const element = content as HTMLElement;
                element.setAttribute(
                  "data-gym-infowindow",
                  selectedGym.id.toString()
                );
              }
            }}
            onUnmount={() => {
              if (infoWindowRef.current) {
                infoWindowRef.current = null;
              }
            }}
            options={{
              disableAutoPan: false,
              pixelOffset: new google.maps.Size(0, -10),
            }}
          >
            <div className="p-3 max-w-xs">
              {/* Header with Logo and Name */}
              <div className="flex items-start gap-3 mb-2">
                {selectedGym.logoUrl && (
                  <img
                    src={selectedGym.logoUrl}
                    alt={selectedGym.name}
                    className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                    onError={(e) => {
                      // Hide image if it fails to load
                      e.currentTarget.style.display = "none";
                    }}
                  />
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-base mb-1 text-gray-900 leading-tight">
                    {selectedGym.name}
                  </h3>
                  {selectedGym.enName && (
                    <p className="text-xs text-gray-500 mb-1">
                      {selectedGym.enName}
                    </p>
                  )}
                </div>
              </div>

              {/* Address */}
              {selectedGym.address && (
                <div className="mb-2">
                  <p className="text-sm text-gray-700">{selectedGym.address}</p>
                </div>
              )}

              {/* Area */}
              {selectedGym.area && (
                <div className="mb-2">
                  <p className="text-xs text-gray-500">
                    {selectedGym.area.name}
                  </p>
                </div>
              )}

              {/* Categories */}
              {selectedGym.categories && selectedGym.categories.length > 0 && (
                <div className="mb-2">
                  <div className="flex flex-wrap gap-1">
                    {selectedGym.categories.map((category) => (
                      <span
                        key={category.id}
                        className="px-2 py-0.5 bg-primary-100 text-primary-700 text-xs rounded-md"
                      >
                        {category.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Price and Distance */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                {selectedGym.price !== undefined &&
                  selectedGym.price !== null && (
                    <p className="text-sm font-semibold text-gray-900">
                      {selectedGym.price} ₪
                    </p>
                  )}
                {selectedGym.distanceKm !== undefined &&
                  selectedGym.distanceKm !== null && (
                    <p className="text-xs text-gray-500">
                      {selectedGym.distanceKm < 1
                        ? `${Math.round(selectedGym.distanceKm * 1000)}m away`
                        : `${selectedGym.distanceKm.toFixed(1)}km away`}
                    </p>
                  )}
              </div>

              {/* Phone */}
              {selectedGym.phone && (
                <div className="mt-2 pt-2 border-t border-gray-200">
                  <a
                    href={`tel:${selectedGym.phone}`}
                    className="text-sm text-primary-600 hover:text-primary-700"
                  >
                    {selectedGym.phone}
                  </a>
                </div>
              )}
            </div>
          </InfoWindow>
        )}
      </GoogleMap>

      {/* My Location Button - positioned in bottom right */}
      {onUseLocation && (
        <button
          onClick={onUseLocation}
          className="absolute bottom-4 right-4 z-10 bg-white rounded-full p-3 shadow-lg hover:shadow-xl transition-shadow duration-200 hover:bg-gray-50 border border-gray-200"
          title="Center map on my location"
          aria-label="Center map on my location"
        >
          <Navigation className="w-5 h-5 text-primary-600" />
        </button>
      )}
    </div>
  );
}

// Memoize to prevent unnecessary re-renders
// Return true if props are equal (skip re-render), false if different (re-render)
export default memo(GymMapComponent, (prevProps, nextProps) => {
  // Check if gyms array changed (we want to re-render to show new markers)
  const gymsChanged =
    prevProps.gyms.length !== nextProps.gyms.length ||
    !prevProps.gyms.every((gym, i) => gym.id === nextProps.gyms[i]?.id);

  // Check if center changed (we want to re-render to update center programmatically)
  const centerChanged =
    prevProps.center.lat !== nextProps.center.lat ||
    prevProps.center.lng !== nextProps.center.lng;

  // Check other important props
  const otherPropsChanged =
    prevProps.zoom !== nextProps.zoom ||
    prevProps.selectedGym?.id !== nextProps.selectedGym?.id ||
    prevProps.userLocation?.lat !== nextProps.userLocation?.lat ||
    prevProps.userLocation?.lng !== nextProps.userLocation?.lng ||
    prevProps.shouldUpdateCenter !== nextProps.shouldUpdateCenter;

  // Check if callbacks changed (they should be stable now)
  const callbacksChanged =
    prevProps.onGymClick !== nextProps.onGymClick ||
    prevProps.onLocationSelect !== nextProps.onLocationSelect ||
    prevProps.onBoundsChanged !== nextProps.onBoundsChanged ||
    prevProps.onUseLocation !== nextProps.onUseLocation;

  // Only skip re-render if nothing important changed
  const shouldSkip =
    !gymsChanged && !centerChanged && !otherPropsChanged && !callbacksChanged;

  return shouldSkip;
});
