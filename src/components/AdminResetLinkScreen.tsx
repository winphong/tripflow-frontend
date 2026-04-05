import React, { useState } from 'react';
import { Navigation, Copy, Check } from 'lucide-react';
import * as api from '../api';

export function AdminResetLinkScreen() {
  const [email, setEmail] = useState('');
  const [resetUrl, setResetUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const inputClass =
    'w-full px-4 py-3 bg-zinc-800 border border-white/5 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetUrl('');
    setLoading(true);
    try {
      const res = await api.generateResetLink(email);
      setResetUrl(res.resetUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(resetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 mb-10 justify-center">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Navigation className="w-6 h-6 text-zinc-950" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">TripFlow</h1>
        </div>

        <div className="bg-zinc-900 border border-white/5 rounded-3xl p-8 shadow-2xl">
          <h2 className="text-xl font-bold mb-1">Generate Reset Link</h2>
          <p className="text-zinc-500 text-sm mb-6">Admin only — link expires in 1 hour.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                User Email
              </label>
              <input
                type="email"
                required
                placeholder="user@example.com"
                className={inputClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {error && (
              <p className="text-sm text-red-400 bg-red-400/10 px-3 py-2 rounded-lg">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && (
                <span className="w-4 h-4 rounded-full border-2 border-zinc-950/30 border-t-zinc-950 animate-spin" />
              )}
              {loading ? 'Generating…' : 'Generate Link'}
            </button>
          </form>

          {resetUrl && (
            <div className="mt-6 space-y-2">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                Reset Link
              </label>
              <div className="flex items-center gap-2 bg-zinc-800 border border-white/5 rounded-xl px-4 py-3">
                <p className="text-sm text-zinc-300 truncate flex-1 font-mono">{resetUrl}</p>
                <button
                  onClick={handleCopy}
                  className="shrink-0 text-zinc-400 hover:text-emerald-400 transition-colors"
                  title="Copy link"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-zinc-600">Share this link directly with the user.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
