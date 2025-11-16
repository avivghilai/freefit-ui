import { useState, useRef, useEffect } from 'react';
import { Search, X, Check, MapPin } from 'lucide-react';
import { Area } from '../services/api';

interface AreaSelectorProps {
  areas: Area[];
  selectedArea: number | null;
  onAreaChange: (areaId: number | null) => void;
}

export default function AreaSelector({
  areas,
  selectedArea,
  onAreaChange,
}: AreaSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const filteredAreas = areas.filter((area) =>
    area.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedAreaName = areas.find((area) => area.id === selectedArea)?.name;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="btn-secondary flex items-center gap-2 text-sm relative"
      >
        <MapPin className="w-4 h-4" />
        <span>{selectedAreaName || 'All Areas'}</span>
        {selectedArea && (
          <span className="bg-primary-600 text-white text-xs rounded-full px-2 py-0.5 min-w-[20px] text-center">
            1
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-[500px] flex flex-col">
          {/* Search Input */}
          <div className="p-3 border-b border-gray-200">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search areas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                autoFocus
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Selected Area Summary */}
          {selectedArea && (
            <div className="px-3 py-2 bg-primary-50 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Selected area</span>
                <button
                  onClick={() => {
                    onAreaChange(null);
                    setIsOpen(false);
                  }}
                  className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                >
                  Clear
                </button>
              </div>
              <div className="mt-1">
                <span className="px-2 py-0.5 bg-primary-100 text-primary-700 text-xs rounded-md">
                  {selectedAreaName}
                </span>
              </div>
            </div>
          )}

          {/* Area List */}
          <div className="overflow-y-auto flex-1 max-h-[350px]">
            {filteredAreas.length === 0 ? (
              <div className="p-4 text-center text-sm text-gray-500">
                No areas found
              </div>
            ) : (
              <div className="p-2">
                {/* "All Areas" option */}
                <button
                  onClick={() => {
                    onAreaChange(null);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors duration-150 flex items-center justify-between ${
                    !selectedArea
                      ? 'bg-primary-50 text-primary-700'
                      : 'hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <span>All Areas</span>
                  {!selectedArea && (
                    <Check className="w-4 h-4 text-primary-600 flex-shrink-0" />
                  )}
                </button>
                {filteredAreas.map((area) => {
                  const isSelected = selectedArea === area.id;
                  return (
                    <button
                      key={area.id}
                      onClick={() => {
                        onAreaChange(area.id);
                        setIsOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors duration-150 flex items-center justify-between ${
                        isSelected
                          ? 'bg-primary-50 text-primary-700'
                          : 'hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      <span>{area.name}</span>
                      {isSelected && (
                        <Check className="w-4 h-4 text-primary-600 flex-shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

