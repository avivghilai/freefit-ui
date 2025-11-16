import { MapPin, Phone, DollarSign, Star } from 'lucide-react';
import { Gym } from '../services/api';

interface GymCardProps {
  gym: Gym;
  onClick: () => void;
}

export default function GymCard({ gym, onClick }: GymCardProps) {
  return (
    <div
      onClick={onClick}
      className="card cursor-pointer hover:shadow-lg transition-all duration-200"
    >
      <div className="flex gap-4">
        {/* Logo/Image */}
        <div className="flex-shrink-0">
          {gym.logoUrl ? (
            <img
              src={gym.logoUrl}
              alt={gym.name}
              className="w-20 h-20 rounded-lg object-cover"
            />
          ) : (
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center">
              <span className="text-white text-2xl font-bold">
                {gym.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-gray-900 mb-1 truncate">
            {gym.name}
          </h3>

          <div className="space-y-1.5 text-sm text-gray-600">
            {gym.area && (
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-gray-400" />
                <span className="truncate">{gym.area.name}</span>
                {gym.address && <span className="text-gray-400">•</span>}
                {gym.address && <span className="truncate">{gym.address}</span>}
              </div>
            )}

            {gym.phone && (
              <div className="flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-gray-400" />
                <span>{gym.phone}</span>
              </div>
            )}

            {gym.price !== undefined && gym.price !== null && (
              <div className="flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-gray-400" />
                <span>{gym.price} ₪</span>
              </div>
            )}

            {gym.distanceKm !== undefined && gym.distanceKm !== null && (
              <div className="flex items-center gap-1.5 text-primary-600">
                <MapPin className="w-4 h-4" />
                <span>{gym.distanceKm.toFixed(1)} km away</span>
              </div>
            )}
          </div>

          {/* Categories */}
          {gym.categories && gym.categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {gym.categories.slice(0, 3).map((category) => (
                <span
                  key={category.id}
                  className="px-2 py-0.5 bg-primary-50 text-primary-700 text-xs rounded-md"
                >
                  {category.name}
                </span>
              ))}
              {gym.categories.length > 3 && (
                <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-md">
                  +{gym.categories.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

