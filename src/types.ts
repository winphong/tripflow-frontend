export interface TripItem {
  id: string;
  time: string; // HH:mm
  location: string;
  mapLink?: string;
  activity: string;
  notes?: string;
  type: 'accommodation' | 'activity' | 'travel' | 'food';
  lat?: number;
  lng?: number;
}

export interface DayPlan {
  id: string;
  date: string; // YYYY-MM-DD
  items: TripItem[];
}

export type AppView = 'overview' | 'planning' | 'itinerary';
