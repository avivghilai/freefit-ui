import { useEffect, useRef } from 'react';
import { Gym } from '../services/api';

interface AdvancedMarkerProps {
  position: { lat: number; lng: number };
  map: google.maps.Map | null;
  title?: string;
  onClick?: () => void;
  color?: string;
  zIndex?: number;
}

export default function AdvancedMarker({
  position,
  map,
  title,
  onClick,
  color = '#ef4444',
  zIndex,
}: AdvancedMarkerProps) {
  const markerRef = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const pinElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!map) {
      return;
    }
    
    if (!window.google?.maps?.marker) {
      console.error('AdvancedMarker: Marker library not loaded. Make sure mapId is set and marker library is loaded.');
      return;
    }

    // Create pin element
    const pinElement = document.createElement('div');
    pinElement.style.width = '16px';
    pinElement.style.height = '16px';
    pinElement.style.borderRadius = '50%';
    pinElement.style.backgroundColor = color;
    pinElement.style.border = '2px solid white';
    pinElement.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)';
    pinElement.style.cursor = onClick ? 'pointer' : 'default';
    pinElementRef.current = pinElement;

    // Create advanced marker
    // Don't pass title to prevent default popup/tooltip
    const marker = new window.google.maps.marker.AdvancedMarkerElement({
      map,
      position,
      // Explicitly don't set title to prevent default popup
      content: pinElement,
      zIndex,
    });

    markerRef.current = marker;

    // Add click listener if provided
    // We attach to the pin element, not the marker, to have full control
    if (onClick) {
      const handleClick = (e: MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClick();
      };
      
      // Use capture phase to intercept before any default handlers
      pinElement.addEventListener('click', handleClick, true);
      
      // Also listen on the marker's gmp-click event and prevent default
      const handleGmpClick = (e: Event) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      };
      marker.addEventListener('gmp-click', handleGmpClick);
      
      // Store handlers for cleanup
      (pinElement as any)._clickHandler = handleClick;
      (marker as any)._gmpClickHandler = handleGmpClick;
    }

    return () => {
      // Clean up marker
      if (markerRef.current) {
        // Remove gmp-click listener if it exists
        const gmpHandler = (markerRef.current as any)?._gmpClickHandler;
        if (gmpHandler) {
          markerRef.current.removeEventListener('gmp-click', gmpHandler);
        }
        markerRef.current.map = null;
        markerRef.current = null;
      }
      // Clean up click handler
      if (pinElementRef.current && onClick) {
        const handler = (pinElementRef.current as any)._clickHandler;
        if (handler) {
          pinElementRef.current.removeEventListener('click', handler, true);
        }
      }
    };
  }, [map, position.lat, position.lng, color, zIndex, onClick]);

  // Update position when it changes
  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.position = position;
    }
  }, [position.lat, position.lng]);

  // Update color when it changes
  useEffect(() => {
    if (pinElementRef.current) {
      pinElementRef.current.style.backgroundColor = color;
    }
  }, [color]);

  return null; // This component doesn't render anything
}

