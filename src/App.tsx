import React, { useState, useEffect, useRef } from 'react';
import {
  DndContext,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  DragOverlay,
} from '@dnd-kit/core';
import { 
  arrayMove, 
  sortableKeyboardCoordinates, 
} from '@dnd-kit/sortable';
import { useCallback } from 'react';
import { 
  Download, 
  LayoutDashboard, 
  Kanban as KanbanIcon, 
  ListTodo, 
  Plus, 
  Navigation,
  Menu,
  X,
} from 'lucide-react';
import { format, parse } from 'date-fns';
import { TripItem, DayPlan, AppView } from './types';
import { downloadExcelTemplate,  } from './utils/excel';
import * as api from './api';
import { cn } from './utils/cn';

// --- Components ---
import { SidebarItem } from './components/SidebarItem';
import { TripItemForm } from './components/TripItemForm';
import { KanbanColumn } from './components/KanbanColumn';
import { TimelineItem } from './components/TimelineItem';
import { DayMap } from './components/DayMap';

export default function App() {
  const [view, setView] = useState<AppView>('planning');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<{ dayId?: string, item: Partial<TripItem> } | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const [days, setDays] = useState<DayPlan[]>([]);

  useEffect(() => {
    api.fetchDays().then(setDays).catch(console.error);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const daysRef = useRef(days);
  useEffect(() => { daysRef.current = days; }, [days]);

  const findContainer = useCallback((id: string) => {
    if (daysRef.current.some(d => d.id === id)) return id;
    return daysRef.current.find(d => d.items.some(i => i.id === id))?.id;
  }, []);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  }, []);

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeId = active.id as string;
    const overId = over.id as string;

    const activeContainer = findContainer(activeId);
    const overContainer = findContainer(overId);

    if (!activeContainer || !overContainer || activeContainer === overContainer) return;

    setDays((prev) => {
      const activeDay = prev.find(d => d.id === activeContainer);
      const overDay = prev.find(d => d.id === overContainer);
      if (!activeDay || !overDay) return prev;

      const activeItems = activeDay.items;
      const overItems = overDay.items;
      const activeIndex = activeItems.findIndex(i => i.id === activeId);
      const overIndex = overItems.findIndex(i => i.id === overId);

      if (activeIndex === -1) return prev;

      let newIndex;
      const isOverContainer = prev.some(d => d.id === overId);
      
      if (isOverContainer) {
        newIndex = overItems.length;
      } else {
        const isBelowLastItem = over && over.id === overId && overIndex === overItems.length - 1;
        const modifier = isBelowLastItem ? 1 : 0;
        newIndex = overIndex >= 0 ? overIndex + modifier : overItems.length;
      }

      // Avoid redundant state updates if the item is already in the correct position
      if (overDay.items[newIndex]?.id === activeId) return prev;

      return prev.map(d => {
        if (d.id === activeContainer) {
          return { ...d, items: d.items.filter(i => i.id !== activeId) };
        }
        if (d.id === overContainer) {
          const newItems = [...d.items];
          newItems.splice(newIndex, 0, activeItems[activeIndex]);
          return { ...d, items: newItems };
        }
        return d;
      });
    });
  }, [findContainer]);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) {
      setActiveId(null);
      return;
    }

    const activeId = active.id as string;
    const overId = over.id as string;
    const activeContainer = findContainer(activeId);
    const overContainer = findContainer(overId);

    if (activeContainer && overContainer && activeContainer === overContainer) {
      setDays((prev) => {
        const activeDay = prev.find(d => d.id === activeContainer);
        if (!activeDay) return prev;
        const activeIndex = activeDay.items.findIndex(i => i.id === activeId);
        const overIndex = activeDay.items.findIndex(i => i.id === overId);
        if (activeIndex !== overIndex && activeIndex !== -1 && overIndex !== -1) {
          return prev.map(d =>
            d.id === activeContainer
              ? { ...d, items: arrayMove(d.items, activeIndex, overIndex) }
              : d
          );
        }
        return prev;
      });
    }
    setActiveId(null);
  }, [findContainer]);

  const saveItem = (dayId: string | undefined, item: Partial<TripItem>) => {
    if (item.id) {
      setDays(prev => prev.map(d => ({
        ...d,
        items: d.items.map(i => i.id === item.id ? { ...i, ...item } as TripItem : i)
      })));
      const existingDayId = dayId ?? days.find(d => d.items.some(i => i.id === item.id))?.id;
      if (existingDayId) api.updateItem(existingDayId, item.id, item).catch(console.error);
    } else {
      const newItem = {
        ...item,
        id: Math.random().toString(36).substr(2, 9),
      } as TripItem;

      const targetDayId = dayId ?? days[0]?.id;

      if (dayId) {
        setDays(prev => prev.map(d => d.id === dayId ? { ...d, items: [...d.items, newItem] } : d));
      } else {
        setDays(prev => {
          const newDays = [...prev];
          newDays[0].items.push(newItem);
          return newDays;
        });
      }
      if (targetDayId) api.createItem(targetDayId, newItem).catch(console.error);
    }
    setEditingItem(null);
  };

  const deleteItem = (id: string) => {
    const dayId = days.find(d => d.items.some(i => i.id === id))?.id;
    setDays(prev => prev.map(d => ({
      ...d,
      items: d.items.filter(i => i.id !== id)
    })));
    if (dayId) api.deleteItem(dayId, id).catch(console.error);
  };

  const activeItem = activeId ? days.flatMap(d => d.items).find(i => i.id === activeId) : null;

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-emerald-500/30">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-white/5 bg-zinc-900/50 backdrop-blur-xl">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Navigation className="w-6 h-6 text-zinc-950" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">TripFlow</h1>
          </div>
          
          <nav className="space-y-1">
            <SidebarItem 
              icon={<LayoutDashboard size={20} />} 
              label="Overview" 
              active={view === 'overview'} 
              onClick={() => setView('overview')} 
            />
            <SidebarItem 
              icon={<KanbanIcon size={20} />} 
              label="Planning" 
              active={view === 'planning'} 
              onClick={() => setView('planning')} 
            />
            <SidebarItem 
              icon={<ListTodo size={20} />} 
              label="Itinerary" 
              active={view === 'itinerary'} 
              onClick={() => setView('itinerary')} 
            />
          </nav>
        </div>
        
        <div className="mt-auto p-6 border-t border-white/5">
          <button 
            onClick={downloadExcelTemplate}
            className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors w-full"
          >
            <Download size={16} />
            <span>Export Template</span>
          </button>
        </div>
      </aside>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-72 bg-zinc-900 border-r border-white/10 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center">
                  <Navigation className="w-5 h-5 text-zinc-950" />
                </div>
                <h1 className="text-lg font-bold">TripFlow</h1>
              </div>
              <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 text-zinc-400 hover:text-white">
                <X size={20} />
              </button>
            </div>
            
            <nav className="space-y-2">
              <SidebarItem 
                icon={<LayoutDashboard size={20} />} 
                label="Overview" 
                active={view === 'overview'} 
                onClick={() => { setView('overview'); setIsMobileMenuOpen(false); }} 
              />
              <SidebarItem 
                icon={<KanbanIcon size={20} />} 
                label="Planning" 
                active={view === 'planning'} 
                onClick={() => { setView('planning'); setIsMobileMenuOpen(false); }} 
              />
              <SidebarItem 
                icon={<ListTodo size={20} />} 
                label="Itinerary" 
                active={view === 'itinerary'} 
                onClick={() => { setView('itinerary'); setIsMobileMenuOpen(false); }} 
              />
            </nav>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Header */}
        <header className="h-16 border-b border-white/5 flex items-center justify-between px-6 bg-zinc-900/30 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden p-2 -ml-2 text-zinc-400 hover:text-white"
            >
              <Menu size={24} />
            </button>
            <h2 className="text-lg font-semibold capitalize">{view}</h2>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex -space-x-2">
              {[1, 2, 3].map(i => (
                <img 
                  key={i}
                  src={`https://picsum.photos/seed/user${i}/32/32`}
                  className="w-8 h-8 rounded-full border-2 border-zinc-900"
                  alt="User"
                  referrerPolicy="no-referrer"
                />
              ))}
            </div>
            <button 
              onClick={() => setEditingItem({ item: {} })}
              className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">Add Item</span>
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {view === 'overview' && (
            <div className="max-w-5xl mx-auto space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-zinc-900/50 border border-white/5 p-6 rounded-2xl">
                  <p className="text-zinc-400 text-sm mb-1">Total Days</p>
                  <p className="text-3xl font-bold">{days.length}</p>
                </div>
                <div className="bg-zinc-900/50 border border-white/5 p-6 rounded-2xl">
                  <p className="text-zinc-400 text-sm mb-1">Total Activities</p>
                  <p className="text-3xl font-bold">{days.reduce((acc, d) => acc + d.items.length, 0)}</p>
                </div>
                <div className="bg-zinc-900/50 border border-white/5 p-6 rounded-2xl">
                  <p className="text-zinc-400 text-sm mb-1">Current Time</p>
                  <p className="text-3xl font-bold font-mono">{format(currentTime, 'HH:mm')}</p>
                </div>
              </div>
              
              <div className="bg-zinc-900/50 border border-white/5 rounded-2xl overflow-hidden h-[400px]">
                <DayMap items={days.flatMap(d => d.items)} />
              </div>
            </div>
          )}

          {view === 'planning' && (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCorners}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
            >
              <div className="flex gap-6 pb-8 min-h-full overflow-x-auto">
                {days.map((day) => (
                  <KanbanColumn 
                    key={day.id} 
                    day={day} 
                    onAddItem={(dayId) => setEditingItem({ dayId, item: {} })}
                    onEditItem={(item) => setEditingItem({ dayId: day.id, item })}
                  />
                ))}
              </div>

              <DragOverlay>
                {activeId && activeItem ? (
                  <div className="w-72 bg-zinc-800 border border-emerald-500/50 p-4 rounded-xl shadow-2xl opacity-90 rotate-2">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono text-emerald-400">{activeItem.time}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-zinc-700 text-zinc-300">
                        {activeItem.type}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm mb-1">{activeItem.activity}</h4>
                    <p className="text-xs text-zinc-400 truncate">{activeItem.location}</p>
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          )}

          {view === 'itinerary' && (
            <div className="max-w-3xl mx-auto space-y-12">
              {days.map((day, idx) => (
                <div key={day.id} className="relative">
                  <div className="flex items-center gap-4 mb-8">
                    <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-center text-xl font-bold">
                      {idx + 1}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold">{format(parse(day.date, 'yyyy-MM-dd', new Date()), 'EEEE, MMM do')}</h3>
                      <p className="text-sm text-zinc-400">{day.items.length} items planned</p>
                    </div>
                  </div>
                  
                  <div className="space-y-4 ml-6 pl-10 border-l border-white/5">
                    {day.items.map((item) => {
                      const isCurrent = false; // Simplified for now
                      return (
                        <TimelineItem 
                          key={item.id} 
                          item={item} 
                          isCurrent={isCurrent}
                          onEdit={() => setEditingItem({ dayId: day.id, item })}
                          onDelete={() => deleteItem(item.id)}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Mobile Bottom Nav */}
        <nav className="md:hidden h-16 border-t border-white/5 bg-zinc-900/80 backdrop-blur-lg flex items-center justify-around px-2">
          <button 
            onClick={() => setView('overview')}
            className={cn("flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-colors", view === 'overview' ? "text-emerald-400" : "text-zinc-500")}
          >
            <LayoutDashboard size={20} />
            <span className="text-[10px] font-medium">Overview</span>
          </button>
          <button 
            onClick={() => setView('planning')}
            className={cn("flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-colors", view === 'planning' ? "text-emerald-400" : "text-zinc-500")}
          >
            <KanbanIcon size={20} />
            <span className="text-[10px] font-medium">Planning</span>
          </button>
          <button 
            onClick={() => setView('itinerary')}
            className={cn("flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-colors", view === 'itinerary' ? "text-emerald-400" : "text-zinc-500")}
          >
            <ListTodo size={20} />
            <span className="text-[10px] font-medium">Itinerary</span>
          </button>
        </nav>
      </main>

      {/* Item Form Modal */}
      {editingItem && (
        <TripItemForm 
          item={editingItem.item} 
          onSave={(item) => saveItem(editingItem.dayId, item)} 
          onCancel={() => setEditingItem(null)} 
          onDelete={editingItem.item.id ? (id) => {
            deleteItem(id);
            setEditingItem(null);
          } : undefined}
        />
      )}
    </div>
  );
}
