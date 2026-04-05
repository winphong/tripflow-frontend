import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';
import {
  useSensor,
  useSensors,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  closestCorners,
  pointerWithin,
  getFirstCollision,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useNavigate } from '@tanstack/react-router';
import * as api from '../api';
import type { TripItem, DayPlan, Trip, User } from '../types';

interface TripContextValue {
  currentTrip: Trip;
  currentUser: User | null;
  days: DayPlan[];
  setDays: React.Dispatch<React.SetStateAction<DayPlan[]>>;
  daysLoading: boolean;
  canEdit: boolean;
  editingItem: { dayId?: string; item: Partial<TripItem> } | null;
  setEditingItem: (v: { dayId?: string; item: Partial<TripItem> } | null) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (v: boolean) => void;
  showTripSetup: boolean;
  setShowTripSetup: (v: boolean) => void;
  showInviteModal: boolean;
  setShowInviteModal: (v: boolean) => void;
  importing: boolean;
  exporting: boolean;
  showImportWarning: boolean;
  setShowImportWarning: (v: boolean) => void;
  importAcknowledged: boolean;
  setImportAcknowledged: (v: boolean) => void;
  pendingImportFile: File | null;
  setPendingImportFile: (v: File | null) => void;
  mapModalItems: TripItem[] | null;
  setMapModalItems: (v: TripItem[] | null) => void;
  csvInputRef: React.RefObject<HTMLInputElement>;
  currentTime: Date;
  activeId: string | null;
  activeItem: TripItem | null;
  sensors: ReturnType<typeof useSensors>;
  collisionDetection: CollisionDetection;
  handleDragStart: (event: DragStartEvent) => void;
  handleDragOver: (event: DragOverEvent) => void;
  handleDragEnd: (event: DragEndEvent) => void;
  saveItem: (dayId: string | undefined, item: Partial<TripItem>) => void;
  deleteItem: (id: string) => void;
  handleTripSetup: (newDays: Omit<DayPlan, 'items'>[]) => Promise<void>;
  handleFileSelected: (e: React.ChangeEvent<HTMLInputElement>) => void;
  openImportWarning: () => void;
  confirmImport: () => void;
  confirmImportFile: () => Promise<void>;
  handleExportCSV: () => Promise<void>;
  handleBackToTrips: () => void;
}

const TripContext = createContext<TripContextValue | null>(null);

export function useTripContext() {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error('useTripContext must be used inside TripProvider');
  return ctx;
}

export function TripProvider({
  trip,
  currentUser,
  children,
}: {
  trip: Trip;
  currentUser: User | null;
  children: React.ReactNode;
}) {
  const navigate = useNavigate();

  const [days, setDays] = useState<DayPlan[]>([]);
  const [daysLoading, setDaysLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<{
    dayId?: string;
    item: Partial<TripItem>;
  } | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showTripSetup, setShowTripSetup] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showImportWarning, setShowImportWarning] = useState(false);
  const [importAcknowledged, setImportAcknowledged] = useState(false);
  const [pendingImportFile, setPendingImportFile] = useState<File | null>(null);
  const [mapModalItems, setMapModalItems] = useState<TripItem[] | null>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  // Fetch days when trip changes
  useEffect(() => {
    setDaysLoading(true);
    api
      .fetchDays(trip.id)
      .then(setDays)
      .catch(console.error)
      .finally(() => setDaysLoading(false));
  }, [trip.id]);

  // Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const canEdit = trip.role !== 'viewer';
  const activeItem = activeId
    ? (days.flatMap((d) => d.items).find((i) => i.id === activeId) ?? null)
    : null;

  // --- File import/export ---
  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPendingImportFile(file);
  };

  const confirmImportFile = async () => {
    if (!pendingImportFile) return;
    const file = pendingImportFile;
    setPendingImportFile(null);
    setImporting(true);
    try {
      await api.importTripFromCSV(trip.id, file);
      const updatedDays = await api.fetchDays(trip.id);
      setDays(updatedDays);
    } catch (err) {
      console.error('CSV import failed:', err);
    } finally {
      setImporting(false);
    }
  };

  const openImportWarning = () => {
    setImportAcknowledged(false);
    setShowImportWarning(true);
  };

  const confirmImport = () => {
    setShowImportWarning(false);
    csvInputRef.current?.click();
  };

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      await api.exportTripToCSV(trip.id);
    } catch (err) {
      console.error('CSV export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  // --- Trip setup ---
  const handleTripSetup = async (newDays: Omit<DayPlan, 'items'>[]) => {
    const newDates = new Set(newDays.map((d) => d.date));
    const existingDates = new Set(days.map((d) => d.date));
    const toAdd = newDays.filter((d) => !existingDates.has(d.date));
    const toRemove = days.filter((d) => !newDates.has(d.date));

    setDays((prev) =>
      [
        ...prev.filter((d) => newDates.has(d.date)),
        ...toAdd.map((d) => ({ ...d, items: [] as DayPlan['items'] })),
      ].sort((a, b) => a.date.localeCompare(b.date)),
    );
    setShowTripSetup(false);

    await Promise.all([
      ...toAdd.map((d) => api.createDay(trip.id, d.date).catch(console.error)),
      ...toRemove.map((d) => api.deleteDay(trip.id, d.id).catch(console.error)),
    ]);

    api.fetchDays(trip.id).then(setDays).catch(console.error);
  };

  // --- Items ---
  const saveItem = (dayId: string | undefined, item: Partial<TripItem>) => {
    if (item.id) {
      setDays((prev) =>
        prev.map((d) => ({
          ...d,
          items: d.items.map((i) =>
            i.id === item.id ? ({ ...i, ...item } as TripItem) : i,
          ),
        })),
      );
      const existingDayId =
        dayId ?? days.find((d) => d.items.some((i) => i.id === item.id))?.id;
      if (existingDayId)
        api.updateItem(trip.id, existingDayId, item.id, item).catch(console.error);
    } else {
      const newItem = {
        ...item,
        id: Math.random().toString(36).substr(2, 9),
      } as TripItem;
      const targetDayId = dayId ?? days[0]?.id;
      if (dayId) {
        setDays((prev) =>
          prev.map((d) =>
            d.id === dayId ? { ...d, items: [...d.items, newItem] } : d,
          ),
        );
      } else {
        setDays((prev) => {
          const nd = [...prev];
          nd[0]?.items.push(newItem);
          return nd;
        });
      }
      if (targetDayId)
        api.createItem(trip.id, targetDayId, newItem).catch(console.error);
    }
    setEditingItem(null);
  };

  const deleteItem = (id: string) => {
    const dayId = days.find((d) => d.items.some((i) => i.id === id))?.id;
    setDays((prev) =>
      prev.map((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) })),
    );
    if (dayId) api.deleteItem(trip.id, dayId, id).catch(console.error);
  };

  const handleBackToTrips = () => {
    navigate({ to: '/trips' });
  };

  // --- Drag and drop ---
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const daysRef = useRef(days);
  useEffect(() => {
    daysRef.current = days;
  }, [days]);

  const dragOriginDayRef = useRef<string | null>(null);
  const dragCurrentContainerRef = useRef<string | null>(null);

  const findContainer = useCallback((id: string) => {
    if (daysRef.current.some((d) => d.id === id)) return id;
    return daysRef.current.find((d) => d.items.some((i) => i.id === id))?.id;
  }, []);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const id = event.active.id as string;
    setActiveId(id);
    const originDay =
      daysRef.current.find((d) => d.items.some((i) => i.id === id))?.id ?? null;
    dragOriginDayRef.current = originDay;
    dragCurrentContainerRef.current = originDay;
  }, []);

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeItemId = active.id as string;
    const overId = over.id as string;

    setDays((prev) => {
      const findInState = (id: string) => {
        if (prev.some((d) => d.id === id)) return id;
        return prev.find((d) => d.items.some((i) => i.id === id))?.id ?? null;
      };

      const activeContainer = findInState(activeItemId);
      const overContainer = findInState(overId);

      if (!activeContainer || !overContainer || activeContainer === overContainer)
        return prev;

      dragCurrentContainerRef.current = overContainer;

      const activeDay = prev.find((d) => d.id === activeContainer)!;
      const overDay = prev.find((d) => d.id === overContainer)!;
      const activeIndex = activeDay.items.findIndex((i) => i.id === activeItemId);
      const overIndex = overDay.items.findIndex((i) => i.id === overId);

      if (activeIndex === -1) return prev;

      const isOverContainer = prev.some((d) => d.id === overId);
      let newIndex: number;
      if (isOverContainer) {
        newIndex = overDay.items.length;
      } else {
        const isBelowLastItem = overIndex === overDay.items.length - 1;
        const modifier = isBelowLastItem ? 1 : 0;
        newIndex = overIndex >= 0 ? overIndex + modifier : overDay.items.length;
      }

      if (overDay.items[newIndex]?.id === activeItemId) return prev;

      return prev.map((d) => {
        if (d.id === activeContainer)
          return { ...d, items: d.items.filter((i) => i.id !== activeItemId) };
        if (d.id === overContainer) {
          const newItems = [...d.items];
          newItems.splice(newIndex, 0, activeDay.items[activeIndex]);
          return { ...d, items: newItems };
        }
        return d;
      });
    });
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      const originalDayId = dragOriginDayRef.current;
      const currentContainer = dragCurrentContainerRef.current;
      dragOriginDayRef.current = null;
      dragCurrentContainerRef.current = null;

      if (!over) {
        setActiveId(null);
        return;
      }

      const activeItemId = active.id as string;
      const overId = over.id as string;
      const isCrossContainer =
        originalDayId && currentContainer && originalDayId !== currentContainer;

      if (!isCrossContainer) {
        const activeContainer = findContainer(activeItemId);
        const overContainer = findContainer(overId);
        if (
          activeContainer &&
          overContainer &&
          activeContainer === overContainer
        ) {
          const activeDay = daysRef.current.find((d) => d.id === activeContainer);
          if (activeDay) {
            const activeIndex = activeDay.items.findIndex(
              (i) => i.id === activeItemId,
            );
            const overIndex = activeDay.items.findIndex((i) => i.id === overId);
            if (
              activeIndex !== overIndex &&
              activeIndex !== -1 &&
              overIndex !== -1
            ) {
              const reordered = arrayMove<TripItem>(activeDay.items, activeIndex, overIndex);
              setDays((prev) =>
                prev.map((d) =>
                  d.id === activeContainer ? { ...d, items: reordered } : d,
                ),
              );
              api
                .reorderItems(trip.id, activeContainer, reordered.map((i) => i.id))
                .catch(console.error);
            }
          }
        }
      }

      if (isCrossContainer) {
        const destDay = daysRef.current.find((d) => d.id === currentContainer);
        const item = destDay?.items.find((i) => i.id === activeItemId);
        if (item && destDay) {
          api
            .createItem(trip.id, currentContainer!, item)
            .then(() =>
              api.reorderItems(
                trip.id,
                currentContainer!,
                destDay.items.map((i) => i.id),
              ),
            )
            .catch(console.error);
          api
            .deleteItem(trip.id, originalDayId!, activeItemId)
            .catch(console.error);
        }
      }

      setActiveId(null);
    },
    [findContainer, trip.id],
  );

  const collisionDetection: CollisionDetection = useCallback((args) => {
    const pointerHits = pointerWithin(args);
    if (pointerHits.length > 0) {
      const firstId = getFirstCollision(pointerHits, 'id');
      if (firstId != null) return pointerHits;
    }
    return closestCorners(args);
  }, []);

  return (
    <TripContext.Provider
      value={{
        currentTrip: trip,
        currentUser,
        days,
        setDays,
        daysLoading,
        canEdit,
        editingItem,
        setEditingItem,
        isMobileMenuOpen,
        setIsMobileMenuOpen,
        showTripSetup,
        setShowTripSetup,
        showInviteModal,
        setShowInviteModal,
        importing,
        exporting,
        showImportWarning,
        setShowImportWarning,
        importAcknowledged,
        setImportAcknowledged,
        pendingImportFile,
        setPendingImportFile,
        mapModalItems,
        setMapModalItems,
        csvInputRef,
        currentTime,
        activeId,
        activeItem,
        sensors,
        collisionDetection,
        handleDragStart,
        handleDragOver,
        handleDragEnd,
        saveItem,
        deleteItem,
        handleTripSetup,
        handleFileSelected,
        openImportWarning,
        confirmImport,
        confirmImportFile,
        handleExportCSV,
        handleBackToTrips,
      }}
    >
      {children}
    </TripContext.Provider>
  );
}
