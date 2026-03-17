import React, { useState, useEffect } from 'react';
import { Users, X, Send, UserCheck, Clock } from 'lucide-react';
import type { TripInvite } from '../types';
import * as api from '../api';

interface InviteModalProps {
  tripId: string;
  onClose: () => void;
}

const roleBadge = (role: TripInvite['role']) =>
  role === 'collaborator'
    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
    : 'bg-zinc-700/50 text-zinc-400 border-zinc-600/30';

const statusIcon = (status: TripInvite['status']) =>
  status === 'accepted'
    ? <UserCheck size={13} className="text-emerald-400" />
    : <Clock size={13} className="text-zinc-500" />;

export function InviteModal({ tripId, onClose }: InviteModalProps) {
  const [invites, setInvites] = useState<TripInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'viewer' | 'collaborator'>('viewer');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.fetchTripInvites(tripId)
      .then(setInvites)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [tripId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSending(true);
    setError('');
    try {
      const invite = await api.createInvite(tripId, email.trim(), role);
      setInvites(prev => [...prev, invite]);
      setEmail('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send invite');
    } finally {
      setSending(false);
    }
  };

  const handleRevoke = async (invite: TripInvite) => {
    setInvites(prev => prev.filter(i => i.id !== invite.id));
    try {
      await api.revokeInvite(tripId, invite.id);
    } catch {
      setInvites(prev => [...prev, invite]);
    }
  };

  const inputClass = "px-3 py-2 bg-zinc-800 border border-white/5 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all placeholder:text-zinc-600";

  return (
    <div
      className="fixed inset-0 bg-zinc-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-zinc-900 border border-white/10 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-white/5 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center">
              <Users size={18} className="text-emerald-400" />
            </div>
            <h3 className="text-xl font-bold text-white">Members</h3>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Invite form */}
          <form onSubmit={handleSend} className="space-y-3">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Invite by Email</label>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="companion@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className={`flex-1 ${inputClass}`}
              />
              <select
                value={role}
                onChange={e => setRole(e.target.value as 'viewer' | 'collaborator')}
                className={`${inputClass} pr-8`}
              >
                <option value="viewer">Viewer</option>
                <option value="collaborator">Collaborator</option>
              </select>
            </div>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <button
              type="submit"
              disabled={sending || !email.trim()}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-60 disabled:cursor-not-allowed text-sm"
            >
              <Send size={14} />
              {sending ? 'Sending…' : 'Send Invite'}
            </button>
          </form>

          {/* Members list */}
          {!loading && invites.length > 0 && (
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                Invites ({invites.length})
              </label>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {invites.map(invite => (
                  <div
                    key={invite.id}
                    className="flex items-center justify-between px-4 py-3 bg-zinc-800/50 border border-white/5 rounded-xl"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex items-center gap-1.5 shrink-0">
                        {statusIcon(invite.status)}
                      </div>
                      <span className="text-sm text-zinc-200 truncate">{invite.email}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-3">
                      <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${roleBadge(invite.role)}`}>
                        {invite.role}
                      </span>
                      <button
                        onClick={() => handleRevoke(invite)}
                        className="text-zinc-600 hover:text-red-400 transition-colors p-1"
                        title="Revoke"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && invites.length === 0 && (
            <p className="text-sm text-zinc-600 text-center py-2">No invites sent yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
