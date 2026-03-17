import React from 'react';
import { Hotel, Utensils, Navigation, Camera } from 'lucide-react';
import { TripItem } from '../types';

interface ItemIconProps {
  type: TripItem['type'];
}

export const ItemIcon = ({ type }: ItemIconProps) => {
  switch (type) {
    case 'accommodation': return <Hotel size={16} className="text-blue-500" />;
    case 'food': return <Utensils size={16} className="text-orange-500" />;
    case 'travel': return <Navigation size={16} className="text-emerald-500" />;
    default: return <Camera size={16} className="text-purple-500" />;
  }
};
