import { useMemo } from 'react';
import { Search } from 'lucide-react';
import { useCategories, useAreas } from '../hooks/useGyms';
import CategorySelector from './CategorySelector';
import AreaSelector from './AreaSelector';

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedArea: number | null;
  onAreaChange: (areaId: number | null) => void;
  selectedCategories: number[];
  onCategoriesChange: (categoryIds: number[]) => void;
  userLocation: { lat: number; lng: number } | null;
  gyms: Array<{ categories: Array<{ id: number }> }>;
}

export default function FilterBar({
  searchQuery,
  onSearchChange,
  selectedArea,
  onAreaChange,
  selectedCategories,
  onCategoriesChange,
  userLocation,
  gyms,
}: FilterBarProps) {
  const { data: categoriesData } = useCategories();
  const { data: areasData } = useAreas();

  const allCategories = categoriesData?.items || [];
  const areas = areasData?.items || [];
  
  // Filter categories to only show those that have at least one gym
  const categories = useMemo(() => {
    // Get all unique category IDs from gyms
    const categoryIdsWithGyms = new Set<number>();
    gyms.forEach((gym) => {
      gym.categories?.forEach((cat) => {
        categoryIdsWithGyms.add(cat.id);
      });
    });
    
    // Filter categories to only include those with gyms
    return allCategories.filter((cat) => categoryIdsWithGyms.has(cat.id));
  }, [allCategories, gyms]);

  return (
    <div className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        {/* Search Bar */}
        <div className="mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by name or address..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="input-field pl-10"
            />
          </div>
        </div>

        {/* Filters Row */}
        <div className="flex flex-wrap gap-3 items-center">
          {/* Area Filter */}
          <AreaSelector
            areas={areas}
            selectedArea={selectedArea}
            onAreaChange={onAreaChange}
          />

          {/* Categories Filter */}
          <CategorySelector
            categories={categories}
            selectedCategories={selectedCategories}
            onCategoriesChange={onCategoriesChange}
          />

          {/* Clear Filters */}
          {(selectedArea || selectedCategories.length > 0 || searchQuery) && (
            <button
              onClick={() => {
                onSearchChange('');
                onAreaChange(null);
                onCategoriesChange([]);
              }}
              className="text-sm text-gray-600 hover:text-gray-900 px-3 py-1.5"
            >
              Clear
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

