export interface TripItem {
  id: string;
  time?: string; // HH:mm
  location: string;
  mapLink?: string;
  activity: string;
  notes?: string;
  type: 'accommodation' | 'activity' | 'travel' | 'food' | 'landmark' | 'desserts';
  lat?: number;
  lng?: number;
}

export interface DayPlan {
  id: string;
  date: string; // YYYY-MM-DD
  items: TripItem[];
}

export interface User {
  id: string;
  email: string;
  isAdmin?: boolean;
}

export interface Trip {
  id: string;
  name: string;
  createdAt: string;
  role?: 'owner' | 'collaborator' | 'viewer';
}

export interface TripInvite {
  id: string;
  tripId: string;
  invitedBy: string;
  email: string;
  role: 'viewer' | 'collaborator';
  status: 'pending' | 'accepted';
  userId: string | null;
  createdAt: string;
  respondedAt: string | null;
  tripName?: string; // only present on GET /api/invites
}

export interface AuditLogEntry {
  id: string;
  tripId: string;
  userId: string;
  userEmail: string;
  action: string;
  entityId: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export type AppView = 'overview' | 'planning' | 'itinerary';
