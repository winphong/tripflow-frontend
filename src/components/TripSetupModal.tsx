import React, { useState, useMemo } from 'react';
import { CalendarDays, X, Plus, Minus, AlertTriangle } from 'lucide-react';
import { format, addDays, differenceInCalendarDays, parseISO } from 'date-fns';
import type { DayPlan } from '../types';

interface TripSetupModalProps {
  onConfirm: (days: Omit<DayPlan, 'items'>[]) => void;
  onCancel: () => void;
  existingDays?: DayPlan[];
}

export const TripSetupModal = ({ onConfirm, onCancel, existingDays }: TripSetupModalProps) => {
  const isEditing = existingDays && existingDays.length > 0;

  const today = format(new Date(), 'yyyy-MM-dd');
  const defaultStart = isEditing ? existingDays[0].date : today;
  const defaultEnd = isEditing
    ? existingDays[existingDays.length - 1].date
    : format(addDays(new Date(), 6), 'yyyy-MM-dd');

  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);

  const numDays = useMemo(() => {
    if (!startDate || !endDate) return 0;
    const diff = differenceInCalendarDays(parseISO(endDate), parseISO(startDate)) + 1;
    return diff > 0 ? diff : 0;
  }, [startDate, endDate]);

  const newDates = useMemo(() => {
    return new Set(
      Array.from({ length: numDays }, (_, i) =>
        format(addDays(parseISO(startDate), i), 'yyyy-MM-dd')
      )
    );
  }, [startDate, numDays]);

  const diff = useMemo(() => {
    if (!isEditing) return null;
    const existingDates = new Set(existingDays.map(d => d.date));
    const toAdd = [...newDates].filter(d => !existingDates.has(d));
    const toRemove = existingDays.filter(d => !newDates.has(d.date));
    const toRemoveWithItems = toRemove.filter(d => d.items.length > 0);
    return { toAdd, toRemove, toRemoveWithItems };
  }, [isEditing, existingDays, newDates]);

  const handleEndDateChange = (value: string) => {
    if (value >= startDate) setEndDate(value);
  };

  const handleStartDateChange = (value: string) => {
    setStartDate(value);
    if (endDate < value) setEndDate(value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (numDays === 0) return;

    const days: Omit<DayPlan, 'items'>[] = Array.from({ length: numDays }, (_, i) => ({
      id: format(addDays(parseISO(startDate), i), 'yyyy-MM-dd'),
      date: format(addDays(parseISO(startDate), i), 'yyyy-MM-dd'),
    }));

    onConfirm(days);
  };

  const noChanges = isEditing && diff?.toAdd.length === 0 && diff?.toRemove.length === 0;

  const inputClass = "w-full px-3 py-2 bg-zinc-800 border border-white/5 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all";

  return (
    <div
      className="fixed inset-0 bg-zinc-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="bg-zinc-900 border border-white/10 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b border-white/5 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center">
              <CalendarDays size={18} className="text-emerald-400" />
            </div>
            <h3 className="text-xl font-bold text-white">
              {isEditing ? 'Edit Trip Dates' : 'Set Up Trip'}
            </h3>
          </div>
          <button onClick={onCancel} className="text-zinc-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={e => handleStartDateChange(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">End Date</label>
              <input
                type="date"
                required
                value={endDate}
                min={startDate}
                onChange={e => handleEndDateChange(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Summary / diff */}
          {numDays > 0 && !isEditing && (
            <div className="bg-zinc-800/50 border border-white/5 rounded-2xl p-4 text-center">
              <p className="text-3xl font-bold text-emerald-400">{numDays}</p>
              <p className="text-sm text-zinc-400 mt-1">day{numDays !== 1 ? 's' : ''} planned</p>
            </div>
          )}

          {isEditing && diff && (
            <div className="space-y-2">
              {noChanges ? (
                <div className="bg-zinc-800/50 border border-white/5 rounded-2xl p-4 text-center">
                  <p className="text-sm text-zinc-400">{numDays} day{numDays !== 1 ? 's' : ''} — no changes</p>
                </div>
              ) : (
                <div className="bg-zinc-800/50 border border-white/5 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-400">Total days</span>
                    <span className="font-bold">{numDays}</span>
                  </div>
                  {diff.toAdd.length > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1.5 text-emerald-400">
                        <Plus size={14} />
                        Days to add
                      </span>
                      <span className="font-bold text-emerald-400">{diff.toAdd.length}</span>
                    </div>
                  )}
                  {diff.toRemove.length > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1.5 text-red-400">
                        <Minus size={14} />
                        Days to remove
                      </span>
                      <span className="font-bold text-red-400">{diff.toRemove.length}</span>
                    </div>
                  )}
                </div>
              )}

              {diff.toRemoveWithItems.length > 0 && (
                <div className="flex items-start gap-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                  <AlertTriangle size={15} className="text-amber-400 mt-0.5 shrink-0" />
                  <p className="text-xs text-amber-300">
                    {diff.toRemoveWithItems.length} day{diff.toRemoveWithItems.length !== 1 ? 's' : ''} being removed
                    {' '}contain{diff.toRemoveWithItems.length === 1 ? 's' : ''} activities that will be deleted.
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 px-6 py-2 bg-zinc-800 text-zinc-400 font-bold rounded-xl hover:bg-zinc-700 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={numDays === 0 || noChanges}
              className="flex-1 px-6 py-2 bg-emerald-500 text-zinc-950 font-bold rounded-xl hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isEditing
                ? (noChanges ? 'No Changes' : 'Save Changes')
                : `Create ${numDays > 0 ? `${numDays} ` : ''}Days`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
