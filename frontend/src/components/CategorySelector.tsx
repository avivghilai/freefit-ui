import { useState, useRef, useEffect } from 'react';
import { Search, X, Check, Filter } from 'lucide-react';
import { Category } from '../services/api';

interface CategorySelectorProps {
  categories: Category[];
  selectedCategories: number[];
  onCategoriesChange: (categoryIds: number[]) => void;
}

export default function CategorySelector({
  categories,
  selectedCategories,
  onCategoriesChange,
}: CategorySelectorProps) {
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

  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleCategory = (categoryId: number) => {
    if (selectedCategories.includes(categoryId)) {
      onCategoriesChange(selectedCategories.filter((id) => id !== categoryId));
    } else {
      onCategoriesChange([...selectedCategories, categoryId]);
    }
  };

  const selectedCategoryNames = categories
    .filter((cat) => selectedCategories.includes(cat.id))
    .map((cat) => cat.name);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="btn-secondary flex items-center gap-2 text-sm relative"
      >
        <Filter className="w-4 h-4" />
        <span>Categories</span>
        {selectedCategories.length > 0 && (
          <span className="bg-primary-600 text-white text-xs rounded-full px-2 py-0.5 min-w-[20px] text-center">
            {selectedCategories.length}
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
                placeholder="Search categories..."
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

          {/* Selected Categories Summary */}
          {selectedCategories.length > 0 && (
            <div className="px-3 py-2 bg-primary-50 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">
                  {selectedCategories.length} selected
                </span>
                <button
                  onClick={() => onCategoriesChange([])}
                  className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                >
                  Clear all
                </button>
              </div>
              <div className="flex flex-wrap gap-1 mt-1">
                {selectedCategoryNames.slice(0, 3).map((name) => (
                  <span
                    key={name}
                    className="px-2 py-0.5 bg-primary-100 text-primary-700 text-xs rounded-md"
                  >
                    {name}
                  </span>
                ))}
                {selectedCategoryNames.length > 3 && (
                  <span className="px-2 py-0.5 bg-primary-100 text-primary-700 text-xs rounded-md">
                    +{selectedCategoryNames.length - 3}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Select All Button - Show when filtering */}
          {searchQuery && filteredCategories.length > 0 && (
            <div className="px-3 py-2 border-b border-gray-200 bg-gray-50">
              <button
                onClick={() => {
                  const filteredIds = filteredCategories.map((cat) => cat.id);
                  const allFilteredSelected = filteredIds.every((id) =>
                    selectedCategories.includes(id)
                  );
                  if (allFilteredSelected) {
                    // Deselect all filtered
                    onCategoriesChange(
                      selectedCategories.filter((id) => !filteredIds.includes(id))
                    );
                  } else {
                    // Select all filtered (merge with existing selections)
                    const newSelections = [
                      ...selectedCategories.filter((id) => !filteredIds.includes(id)),
                      ...filteredIds,
                    ];
                    onCategoriesChange(newSelections);
                  }
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 flex items-center justify-between bg-white hover:bg-primary-50 text-primary-600 hover:text-primary-700 border border-primary-200"
              >
                <span>
                  {filteredCategories.every((cat) =>
                    selectedCategories.includes(cat.id)
                  )
                    ? 'Deselect All Filtered'
                    : `Select All (${filteredCategories.length})`}
                </span>
                <Check className="w-4 h-4 flex-shrink-0" />
              </button>
            </div>
          )}

          {/* Category List */}
          <div className="overflow-y-auto flex-1 max-h-[350px]">
            {filteredCategories.length === 0 ? (
              <div className="p-4 text-center text-sm text-gray-500">
                No categories found
              </div>
            ) : (
              <div className="p-2">
                {filteredCategories.map((category) => {
                  const isSelected = selectedCategories.includes(category.id);
                  return (
                    <button
                      key={category.id}
                      onClick={() => toggleCategory(category.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors duration-150 flex items-center justify-between ${
                        isSelected
                          ? 'bg-primary-50 text-primary-700'
                          : 'hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      <span>{category.name}</span>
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

