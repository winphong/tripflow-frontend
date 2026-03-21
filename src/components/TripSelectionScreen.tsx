import React, { useState, useEffect } from 'react';
import { Navigation, Plus, LogOut, MapPin, ChevronRight, Check, X } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import type { User, Trip, TripInvite } from '../types';
import * as api from '../api';

interface TripSelectionScreenProps {
  user: User;
  trips: Trip[];
  onSelectTrip: (trip: Trip) => void;
  onTripCreated: (trip: Trip) => void;
  onTripsRefresh: () => void;
  onLogout: () => void;
}

export function TripSelectionScreen({ user, trips, onSelectTrip, onTripCreated, onTripsRefresh, onLogout }: TripSelectionScreenProps) {
  const [showNewTrip, setShowNewTrip] = useState(false);
  const [newTripName, setNewTripName] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [pendingInvites, setPendingInvites] = useState<TripInvite[]>([]);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  useEffect(() => {
    api.fetchMyInvites()
      .then(invites => setPendingInvites(invites.filter(i => i.status === 'pending')))
      .catch(() => {});
  }, []);

  const handleRespond = async (invite: TripInvite, action: 'accept' | 'decline') => {
    setRespondingId(invite.id);
    try {
      await api.respondToInvite(invite.id, action);
      setPendingInvites(prev => prev.filter(i => i.id !== invite.id));
      if (action === 'accept') onTripsRefresh();
    } catch {
      // ignore
    } finally {
      setRespondingId(null);
    }
  };

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTripName.trim()) return;
    setCreating(true);
    setError('');
    try {
      const trip = await api.createTrip(newTripName.trim());
      onTripCreated(trip);
      setNewTripName('');
      setShowNewTrip(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create trip');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100">
      <div className="flex flex-col w-full max-w-2xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Navigation className="w-5 h-5 text-zinc-950" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">TripFlow</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-zinc-400 hidden sm:block">{user.email}</span>
            <button
              onClick={onLogout}
              className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors px-3 py-2 rounded-lg hover:bg-white/5 cursor-pointer"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        <h2 className="text-2xl font-bold mb-2">Your Trips</h2>
        <p className="text-zinc-500 text-sm mb-8">Select a trip to start planning</p>

        {/* Trip list */}
        <div className="space-y-3 flex-1">
          {trips.length === 0 && !showNewTrip && (
            <div className="flex flex-col items-center justify-center py-20 gap-4 text-center border border-white/5 rounded-2xl bg-zinc-900/30">
              <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-white/5 flex items-center justify-center">
                <MapPin size={24} className="text-zinc-600" />
              </div>
              <div>
                <p className="text-zinc-300 font-semibold mb-1">No trips yet</p>
                <p className="text-zinc-600 text-sm">Create your first trip to get started</p>
              </div>
            </div>
          )}

          {trips.map(trip => (
            <button
              key={trip.id}
              onClick={() => onSelectTrip(trip)}
              className="w-full flex items-center justify-between p-5 bg-zinc-900/50 border border-white/5 rounded-2xl hover:border-emerald-500/30 hover:bg-zinc-900 transition-all group text-left cursor-pointer"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-white group-hover:text-emerald-400 transition-colors">{trip.name}</p>
                  {trip.role && trip.role !== 'owner' && (
                    <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-zinc-700/50 text-zinc-400 border border-zinc-600/30">
                      {trip.role}
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  Created {format(parseISO(trip.createdAt), 'MMM d, yyyy')}
                </p>
              </div>
              <ChevronRight size={20} className="text-zinc-600 group-hover:text-emerald-400 transition-colors" />
            </button>
          ))}

          {/* New trip inline form */}
          {showNewTrip && (
            <form onSubmit={handleCreateTrip} className="p-5 bg-zinc-900/50 border border-emerald-500/30 rounded-2xl space-y-3">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Trip Name</label>
              <input
                autoFocus
                type="text"
                placeholder="e.g. Taiwan 2026"
                className="w-full px-4 py-3 bg-zinc-800 border border-white/5 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all"
                value={newTripName}
                onChange={e => setNewTripName(e.target.value)}
              />
              {error && <p className="text-sm text-red-400">{error}</p>}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setShowNewTrip(false); setNewTripName(''); setError(''); }}
                  className="flex-1 py-2.5 bg-zinc-800 text-zinc-400 font-bold rounded-xl hover:bg-zinc-700 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !newTripName.trim()}
                  className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {creating ? 'Creating…' : 'Create Trip'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Pending invitations */}
        {pendingInvites.length > 0 && (
          <div className="mt-8 space-y-3">
            <div className="flex items-center gap-2">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Pending Invitations</p>
              <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-full">{pendingInvites.length}</span>
            </div>
            {pendingInvites.map(invite => (
              <div key={invite.id} className="flex items-center justify-between p-4 bg-zinc-900/50 border border-emerald-500/10 rounded-2xl">
                <div>
                  <p className="font-semibold text-white text-sm">{invite.tripName ?? 'Trip Invitation'}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Invited as <span className="text-zinc-300">{invite.role}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleRespond(invite, 'decline')}
                    disabled={respondingId === invite.id}
                    className="p-2 text-zinc-500 hover:text-red-400 transition-colors rounded-lg hover:bg-white/5 disabled:opacity-50"
                    title="Decline"
                  >
                    <X size={16} />
                  </button>
                  <button
                    onClick={() => handleRespond(invite, 'accept')}
                    disabled={respondingId === invite.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold rounded-lg text-xs transition-all disabled:opacity-50"
                  >
                    <Check size={13} />
                    Accept
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* New trip button */}
        {!showNewTrip && (
          <button
            onClick={() => setShowNewTrip(true)}
            className="mt-6 flex items-center justify-center gap-2 w-full py-3.5 border border-dashed border-white/10 rounded-2xl text-zinc-400 hover:text-white hover:border-emerald-500/40 transition-all cursor-pointer"
          >
            <Plus size={18} />
            <span className="font-medium">New Trip</span>
          </button>
        )}
      </div>
    </div>
  );
}
