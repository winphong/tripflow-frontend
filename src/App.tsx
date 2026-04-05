import React, { useState, useEffect, useRef } from "react";
import {
  DndContext,
  closestCorners,
  pointerWithin,
  getFirstCollision,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  DragOverlay,
  type CollisionDetection,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useCallback } from "react";
import {
  Download,
  Upload,
  LayoutDashboard,
  Kanban as KanbanIcon,
  ListTodo,
  Plus,
  Navigation,
  Menu,
  X,
  CalendarDays,
  LogOut,
  ArrowLeft,
  Sun,
  Moon,
  Users,
  AlertTriangle,
  Map,
} from "lucide-react";
import { format, parse } from "date-fns";
import { TripItem, DayPlan, AppView, User, Trip } from "./types";
import { downloadExcelTemplate } from "./utils/excel";
import * as api from "./api";
import { cn } from "./utils/cn";

// --- Components ---
import { SidebarItem } from "./components/SidebarItem";
import { TripItemForm } from "./components/TripItemForm";
import { KanbanColumn } from "./components/KanbanColumn";
import { TimelineItem } from "./components/TimelineItem";
import { DayMap } from "./components/DayMap";
import { TripSetupModal } from "./components/TripSetupModal";
import { LoginScreen } from "./components/LoginScreen";
import { TripSelectionScreen } from "./components/TripSelectionScreen";
import { InviteModal } from "./components/InviteModal";
import { Modal } from "./components/Modal";
import { ResetPasswordScreen } from "./components/ResetPasswordScreen";
import { AdminResetLinkScreen } from "./components/AdminResetLinkScreen";

type AppScreen =
  | "loading"
  | "login"
  | "trips"
  | "app"
  | "reset-password"
  | "admin-reset";

function parseHash(): { tripId?: string; view?: AppView } {
  const hash = window.location.hash.slice(1);
  const [tripId, view] = hash.split("/");
  const validViews: AppView[] = ["overview", "planning", "itinerary"];
  return {
    tripId: tripId || undefined,
    view: validViews.includes(view as AppView) ? (view as AppView) : undefined,
  };
}

export default function App() {
  const [appScreen, setAppScreen] = useState<AppScreen>("loading");
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentTrip, setCurrentTrip] = useState<Trip | null>(null);
  const [trips, setTrips] = useState<Trip[]>([]);

  const [view, setView] = useState<AppView>("planning");
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<{
    dayId?: string;
    item: Partial<TripItem>;
  } | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showTripSetup, setShowTripSetup] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [isDark, setIsDark] = useState(
    () => localStorage.getItem("tripflow_theme") !== "light",
  );
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showImportWarning, setShowImportWarning] = useState(false);
  const [importAcknowledged, setImportAcknowledged] = useState(false);
  const [pendingImportFile, setPendingImportFile] = useState<File | null>(null);
  const [mapModalItems, setMapModalItems] = useState<TripItem[] | null>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPendingImportFile(file);
  };

  const confirmImportFile = async () => {
    if (!pendingImportFile || !currentTrip) return;
    const file = pendingImportFile;
    setPendingImportFile(null);
    setImporting(true);
    try {
      await api.importTripFromCSV(currentTrip.id, file);
      const updatedDays = await api.fetchDays(currentTrip.id);
      setDays(updatedDays);
    } catch (err) {
      console.error("CSV import failed:", err);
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
    if (!currentTrip) return;
    setExporting(true);
    try {
      await api.exportTripToCSV(currentTrip.id);
    } catch (err) {
      console.error("CSV export failed:", err);
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    document.documentElement.classList.toggle("light", !isDark);
    localStorage.setItem("tripflow_theme", isDark ? "dark" : "light");
  }, [isDark]);

  // Sync URL hash with active trip + view
  const prevTripIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (appScreen === "app" && currentTrip) {
      const newHash = `#${currentTrip.id}/${view}`;
      const tripChanged = prevTripIdRef.current !== currentTrip.id;
      prevTripIdRef.current = currentTrip.id;
      if (tripChanged) {
        history.replaceState(null, "", newHash);
      } else {
        history.pushState(null, "", newHash);
      }
    } else if (appScreen === "trips" || appScreen === "login") {
      prevTripIdRef.current = null;
      history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
  }, [view, currentTrip, appScreen]);

  // Handle browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const { tripId, view: hashView } = parseHash();
      if (tripId && hashView && currentTrip?.id === tripId) {
        setView(hashView);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [currentTrip]);

  const [days, setDays] = useState<DayPlan[]>([]);
  const [daysLoading, setDaysLoading] = useState(false);

  // Register unauthorized handler
  useEffect(() => {
    api.setUnauthorizedHandler(() => {
      handleLogout();
    });
  }, []);

  // Init: read token from localStorage
  useEffect(() => {
    const pathname = window.location.pathname;
    const searchParams = new URLSearchParams(window.location.search);

    if (pathname === "/reset-password" && searchParams.get("token")) {
      setAppScreen("reset-password");
      return;
    }

    if (pathname === "/admin") {
      const adminToken = localStorage.getItem("tripflow_token");
      const adminUserJson = localStorage.getItem("tripflow_user");
      if (adminToken && adminUserJson) {
        try {
          const adminUser = JSON.parse(adminUserJson) as User;
          if (adminUser.isAdmin) {
            setCurrentUser(adminUser);
            setAppScreen("admin-reset");
            return;
          }
          // Logged in but not admin — redirect to main page
          history.replaceState(null, "", "/");
          setCurrentUser(adminUser);
          api
            .fetchTrips()
            .then((t) => {
              setTrips(t);
              setAppScreen(t.length > 0 ? "trips" : "trips");
            })
            .catch(() => {
              localStorage.removeItem("tripflow_token");
              localStorage.removeItem("tripflow_user");
              setAppScreen("login");
            });
          return;
        } catch {
          // fall through to login
        }
      }
      // No session — go to login
      setAppScreen("login");
      return;
    }

    const token = localStorage.getItem("tripflow_token");
    const userJson = localStorage.getItem("tripflow_user");
    if (token && userJson) {
      try {
        const user = JSON.parse(userJson) as User;
        setCurrentUser(user);
        api
          .fetchTrips()
          .then((t) => {
            setTrips(t);
            const { tripId, view: hashView } = parseHash();
            const trip = tripId ? t.find((tr) => tr.id === tripId) : undefined;
            if (trip) {
              setCurrentTrip(trip);
              setView(hashView ?? "planning");
              setAppScreen("app");
            } else {
              setAppScreen("trips");
            }
          })
          .catch(() => {
            // Token invalid/expired
            localStorage.removeItem("tripflow_token");
            localStorage.removeItem("tripflow_user");
            setAppScreen("login");
          });
      } catch {
        setAppScreen("login");
      }
    } else {
      setAppScreen("login");
    }
  }, []);

  // Fetch days when trip changes
  useEffect(() => {
    if (!currentTrip) return;
    setDaysLoading(true);
    api
      .fetchDays(currentTrip.id)
      .then(setDays)
      .catch(console.error)
      .finally(() => setDaysLoading(false));
  }, [currentTrip]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const handleLoginSuccess = (user: User, token: string) => {
    localStorage.setItem("tripflow_token", token);
    localStorage.setItem("tripflow_user", JSON.stringify(user));
    setCurrentUser(user);
    api
      .fetchTrips()
      .then((t) => {
        setTrips(t);
        setAppScreen("trips");
      })
      .catch(console.error);
  };

  const handleLogout = () => {
    localStorage.removeItem("tripflow_token");
    localStorage.removeItem("tripflow_user");
    setCurrentUser(null);
    setCurrentTrip(null);
    setTrips([]);
    setDays([]);
    setAppScreen("login");
  };

  const handleSelectTrip = (trip: Trip) => {
    setCurrentTrip(trip);
    setView("planning");
    setDays([]);
    setAppScreen("app");
  };

  const handleTripCreated = (trip: Trip) => {
    setTrips((prev) => [...prev, trip]);
    handleSelectTrip(trip);
  };

  const handleBackToTrips = () => {
    setCurrentTrip(null);
    setDays([]);
    setAppScreen("trips");
  };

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
    }),
  );

  const daysRef = useRef(days);
  useEffect(() => {
    daysRef.current = days;
  }, [days]);

  const dragOriginDayRef = useRef<string | null>(null);
  // Track current container synchronously during drag (avoids stale daysRef in handleDragEnd)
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
    const activeId = active.id as string;
    const overId = over.id as string;

    setDays((prev) => {
      // Use live prev state — avoids stale daysRef when item was already moved
      const findInState = (id: string) => {
        if (prev.some((d) => d.id === id)) return id;
        return prev.find((d) => d.items.some((i) => i.id === id))?.id ?? null;
      };

      const activeContainer = findInState(activeId);
      const overContainer = findInState(overId);

      if (
        !activeContainer ||
        !overContainer ||
        activeContainer === overContainer
      )
        return prev;

      // Keep the synchronous ref up-to-date so handleDragEnd reads the right container
      dragCurrentContainerRef.current = overContainer;

      const activeDay = prev.find((d) => d.id === activeContainer)!;
      const overDay = prev.find((d) => d.id === overContainer)!;
      const activeIndex = activeDay.items.findIndex((i) => i.id === activeId);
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

      if (overDay.items[newIndex]?.id === activeId) return prev;

      return prev.map((d) => {
        if (d.id === activeContainer)
          return { ...d, items: d.items.filter((i) => i.id !== activeId) };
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
      // Use the synchronously-tracked container to avoid stale daysRef
      const currentContainer = dragCurrentContainerRef.current;
      dragOriginDayRef.current = null;
      dragCurrentContainerRef.current = null;

      if (!over) {
        setActiveId(null);
        return;
      }

      const activeId = active.id as string;
      const overId = over.id as string;
      const isCrossContainer =
        originalDayId && currentContainer && originalDayId !== currentContainer;

      // Only arrayMove for same-container drags — cross-container is already handled by handleDragOver
      if (!isCrossContainer) {
        const activeContainer = findContainer(activeId);
        const overContainer = findContainer(overId);
        if (
          activeContainer &&
          overContainer &&
          activeContainer === overContainer
        ) {
          const activeDay = daysRef.current.find(
            (d) => d.id === activeContainer,
          );
          if (activeDay) {
            const activeIndex = activeDay.items.findIndex(
              (i) => i.id === activeId,
            );
            const overIndex = activeDay.items.findIndex((i) => i.id === overId);
            if (
              activeIndex !== overIndex &&
              activeIndex !== -1 &&
              overIndex !== -1
            ) {
              const reordered = arrayMove(
                activeDay.items,
                activeIndex,
                overIndex,
              );
              setDays((prev) =>
                prev.map((d) =>
                  d.id === activeContainer ? { ...d, items: reordered } : d,
                ),
              );
              if (currentTrip) {
                api
                  .reorderItems(
                    currentTrip.id,
                    activeContainer,
                    reordered.map((i) => i.id),
                  )
                  .catch(console.error);
              }
            }
          }
        }
      }

      // Persist cross-day move to backend using the reliably-tracked container
      if (isCrossContainer && currentTrip) {
        const destDay = daysRef.current.find((d) => d.id === currentContainer);
        const item = destDay?.items.find((i) => i.id === activeId);
        if (item && destDay) {
          api
            .createItem(currentTrip.id, currentContainer!, item)
            .then(() =>
              api.reorderItems(
                currentTrip.id,
                currentContainer!,
                destDay.items.map((i) => i.id),
              ),
            )
            .catch(console.error);
          api
            .deleteItem(currentTrip.id, originalDayId!, activeId)
            .catch(console.error);
        }
      }

      setActiveId(null);
    },
    [findContainer, currentTrip],
  );

  const saveItem = (dayId: string | undefined, item: Partial<TripItem>) => {
    if (!currentTrip) return;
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
        api
          .updateItem(currentTrip.id, existingDayId, item.id, item)
          .catch(console.error);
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
          const newDays = [...prev];
          newDays[0]?.items.push(newItem);
          return newDays;
        });
      }
      if (targetDayId)
        api
          .createItem(currentTrip.id, targetDayId, newItem)
          .catch(console.error);
    }
    setEditingItem(null);
  };

  const deleteItem = (id: string) => {
    if (!currentTrip) return;
    const dayId = days.find((d) => d.items.some((i) => i.id === id))?.id;
    setDays((prev) =>
      prev.map((d) => ({
        ...d,
        items: d.items.filter((i) => i.id !== id),
      })),
    );
    if (dayId) api.deleteItem(currentTrip.id, dayId, id).catch(console.error);
  };

  const handleTripSetup = async (newDays: Omit<DayPlan, "items">[]) => {
    if (!currentTrip) return;

    const newDates = new Set(newDays.map((d) => d.date));
    const existingDates = new Set(days.map((d) => d.date));

    const toAdd = newDays.filter((d) => !existingDates.has(d.date));
    const toRemove = days.filter((d) => !newDates.has(d.date));

    // Optimistic UI: keep unchanged days, append new ones (empty), remove deleted ones
    setDays((prev) =>
      [
        ...prev.filter((d) => newDates.has(d.date)),
        ...toAdd.map((d) => ({ ...d, items: [] as DayPlan["items"] })),
      ].sort((a, b) => a.date.localeCompare(b.date)),
    );

    setShowTripSetup(false);

    await Promise.all([
      ...toAdd.map((d) =>
        api.createDay(currentTrip.id, d.date).catch(console.error),
      ),
      ...toRemove.map((d) =>
        api.deleteDay(currentTrip.id, d.id).catch(console.error),
      ),
    ]);

    // Sync with server to get accurate state
    api.fetchDays(currentTrip.id).then(setDays).catch(console.error);
  };

  // Pointer-first collision: use pointer position to pick column, then closestCorners for item ordering
  const collisionDetection: CollisionDetection = useCallback((args) => {
    const pointerHits = pointerWithin(args);
    if (pointerHits.length > 0) {
      const firstId = getFirstCollision(pointerHits, "id");
      if (firstId != null) return pointerHits;
    }
    return closestCorners(args);
  }, []);

  const canEdit = currentTrip?.role !== "viewer";

  const activeItem = activeId
    ? days.flatMap((d) => d.items).find((i) => i.id === activeId)
    : null;

  // --- Screen routing ---

  if (appScreen === "loading") {
    return (
      <div className="flex h-screen bg-zinc-950 items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (appScreen === "login") {
    return <LoginScreen onSuccess={handleLoginSuccess} />;
  }

  if (appScreen === "reset-password") {
    const token =
      new URLSearchParams(window.location.search).get("token") ?? "";
    return (
      <ResetPasswordScreen
        token={token}
        onSuccess={() => {
          window.history.replaceState(null, "", "/");
          setAppScreen("login");
        }}
      />
    );
  }

  if (appScreen === "admin-reset") {
    return <AdminResetLinkScreen />;
  }

  if (appScreen === "trips") {
    return (
      <TripSelectionScreen
        user={currentUser!}
        trips={trips}
        onSelectTrip={handleSelectTrip}
        onTripCreated={handleTripCreated}
        onTripsRefresh={() =>
          api.fetchTrips().then(setTrips).catch(console.error)
        }
        onLogout={handleLogout}
      />
    );
  }

  // appScreen === 'app'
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
              active={view === "overview"}
              onClick={() => setView("overview")}
            />
            <SidebarItem
              icon={<KanbanIcon size={20} />}
              label="Planning"
              active={view === "planning"}
              onClick={() => setView("planning")}
            />
            <SidebarItem
              icon={<ListTodo size={20} />}
              label="Itinerary"
              active={view === "itinerary"}
              onClick={() => setView("itinerary")}
            />
          </nav>
        </div>

        {/* Current trip info */}
        <div className="px-6 py-4 border-t border-white/5">
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
            Current Trip
          </p>
          <p className="text-sm font-semibold text-white truncate">
            {currentTrip?.name}
          </p>
          <button
            onClick={handleBackToTrips}
            className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-emerald-400 transition-colors mt-2 cursor-pointer"
          >
            <ArrowLeft size={12} />
            Change Trip
          </button>
        </div>

        <div className="mt-auto p-6 border-t border-white/5 space-y-3">
          <button
            onClick={() => setShowTripSetup(true)}
            className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors w-full cursor-pointer"
          >
            <CalendarDays size={16} />
            <span>{days.length > 0 ? "Edit Trip Dates" : "Set Up Trip"}</span>
          </button>
          {(!currentTrip?.role || currentTrip.role === "owner") && (
            <button
              onClick={() => setShowInviteModal(true)}
              className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors w-full cursor-pointer"
            >
              <Users size={16} />
              <span>Members</span>
            </button>
          )}
          <button
            onClick={downloadExcelTemplate}
            className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors w-full cursor-pointer"
          >
            <Download size={16} />
            <span>CSV Template</span>
          </button>
          <button
            onClick={handleExportCSV}
            disabled={exporting}
            className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors w-full disabled:opacity-50 cursor-pointer"
          >
            <Download size={16} />
            <span>{exporting ? "Exporting…" : "Export CSV"}</span>
          </button>
          {canEdit && (
            <>
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleFileSelected}
              />
              <button
                onClick={openImportWarning}
                disabled={importing}
                className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors w-full disabled:opacity-50 cursor-pointer"
              >
                <Upload size={16} />
                <span>{importing ? "Importing…" : "Import CSV"}</span>
              </button>
            </>
          )}
        </div>
      </aside>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="absolute left-0 top-0 bottom-0 w-72 bg-zinc-900 border-r border-white/10 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center">
                  <Navigation className="w-5 h-5 text-zinc-950" />
                </div>
                <h1 className="text-lg font-bold">TripFlow</h1>
              </div>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="space-y-2">
              <SidebarItem
                icon={<LayoutDashboard size={20} />}
                label="Overview"
                active={view === "overview"}
                onClick={() => {
                  setView("overview");
                  setIsMobileMenuOpen(false);
                }}
              />
              <SidebarItem
                icon={<KanbanIcon size={20} />}
                label="Planning"
                active={view === "planning"}
                onClick={() => {
                  setView("planning");
                  setIsMobileMenuOpen(false);
                }}
              />
              <SidebarItem
                icon={<ListTodo size={20} />}
                label="Itinerary"
                active={view === "itinerary"}
                onClick={() => {
                  setView("itinerary");
                  setIsMobileMenuOpen(false);
                }}
              />
            </nav>

            <div className="mt-6 pt-6 border-t border-white/5 space-y-3">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">
                Current Trip
              </p>
              <p className="text-sm font-semibold text-white">
                {currentTrip?.name}
              </p>
              {(!currentTrip?.role || currentTrip.role === "owner") && (
                <button
                  onClick={() => {
                    setShowInviteModal(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  <Users size={14} />
                  Members
                </button>
              )}
              <button
                onClick={() => {
                  downloadExcelTemplate();
                  setIsMobileMenuOpen(false);
                }}
                className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <Download size={14} />
                CSV Template
              </button>
              <button
                onClick={() => {
                  handleExportCSV();
                  setIsMobileMenuOpen(false);
                }}
                disabled={exporting}
                className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Download size={14} />
                {exporting ? "Exporting…" : "Export CSV"}
              </button>
              {canEdit && (
                <button
                  onClick={() => {
                    openImportWarning();
                    setIsMobileMenuOpen(false);
                  }}
                  disabled={importing}
                  className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Upload size={14} />
                  {importing ? "Importing…" : "Import CSV"}
                </button>
              )}
              <button
                onClick={() => {
                  handleBackToTrips();
                  setIsMobileMenuOpen(false);
                }}
                className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft size={14} />
                Change Trip
              </button>
            </div>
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
              className="md:hidden p-2 -ml-2 text-zinc-400 hover:text-white cursor-pointer"
            >
              <Menu size={24} />
            </button>
            <h2 className="text-lg font-semibold capitalize">{view}</h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-sm text-zinc-500">
              {currentUser?.email}
            </span>
            <button
              onClick={() => setIsDark((d) => !d)}
              className="p-2 text-zinc-400 hover:text-white transition-colors rounded-lg hover:bg-white/5 cursor-pointer"
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              onClick={handleLogout}
              className="p-2 text-zinc-400 hover:text-white transition-colors rounded-lg hover:bg-white/5 cursor-pointer"
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {view === "overview" && (
            <div className="max-w-5xl mx-auto space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-zinc-900/50 border border-white/5 p-6 rounded-2xl">
                  <p className="text-zinc-400 text-sm mb-1">Total Days</p>
                  <p className="text-3xl font-bold">{days.length}</p>
                </div>
                <div className="bg-zinc-900/50 border border-white/5 p-6 rounded-2xl">
                  <p className="text-zinc-400 text-sm mb-1">Total Activities</p>
                  <p className="text-3xl font-bold">
                    {days.reduce((acc, d) => acc + d.items.length, 0)}
                  </p>
                </div>
                <div className="bg-zinc-900/50 border border-white/5 p-6 rounded-2xl">
                  <p className="text-zinc-400 text-sm mb-1">Current Time</p>
                  <p className="text-3xl font-bold font-mono">
                    {format(currentTime, "HH:mm")}
                  </p>
                </div>
              </div>

              <div className="bg-zinc-900/50 border border-white/5 rounded-2xl overflow-hidden h-[80vh]">
                <DayMap items={days.flatMap((d) => d.items)} />
              </div>
            </div>
          )}

          {view === "planning" && (
            <DndContext
              sensors={sensors}
              collisionDetection={collisionDetection}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
            >
              {daysLoading && (
                <div className="flex flex-col md:flex-row gap-6 pb-8">
                  {[...Array(3)].map((_, i) => (
                    <div
                      key={i}
                      className="flex-shrink-0 w-full md:w-80 bg-zinc-900/50 rounded-2xl p-4 border border-white/5 space-y-3"
                    >
                      <div className="h-5 bg-white/5 rounded-lg w-24 animate-pulse" />
                      <div className="h-3 bg-white/5 rounded w-32 animate-pulse" />
                      <div className="mt-4 space-y-3">
                        {[...Array(3)].map((_, j) => (
                          <div
                            key={j}
                            className="h-20 bg-white/5 rounded-xl animate-pulse"
                            style={{ animationDelay: `${j * 80}ms` }}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {!daysLoading && days.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full min-h-[400px] gap-4 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-white/5 flex items-center justify-center">
                    <CalendarDays size={28} className="text-zinc-600" />
                  </div>
                  <div>
                    <p className="text-zinc-300 font-semibold mb-1">
                      No days set up yet
                    </p>
                    <p className="text-zinc-600 text-sm">
                      Choose a start and end date to generate your days
                    </p>
                  </div>
                  <button
                    onClick={() => setShowTripSetup(true)}
                    className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-2 cursor-pointer"
                  >
                    <CalendarDays size={16} />
                    Set Up Trip Days
                  </button>
                </div>
              )}
              <div className="flex flex-col md:flex-row gap-6 pb-8 md:min-h-full md:overflow-x-auto">
                {days.map((day) => (
                  <KanbanColumn
                    key={day.id}
                    day={day}
                    onAddItem={(dayId) => setEditingItem({ dayId, item: {} })}
                    onEditItem={(item) =>
                      setEditingItem({ dayId: day.id, item })
                    }
                    canEdit={canEdit}
                  />
                ))}
              </div>

              <DragOverlay>
                {activeId && activeItem ? (
                  <div className="w-72 bg-zinc-800 border border-emerald-500/50 p-4 rounded-xl shadow-2xl opacity-90 rotate-2">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono text-emerald-400">
                        {activeItem.time}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-zinc-700 text-zinc-300">
                        {activeItem.type}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm mb-1">
                      {activeItem.activity}
                    </h4>
                    <p className="text-xs text-zinc-400 truncate">
                      {activeItem.location}
                    </p>
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          )}

          {view === "itinerary" && (
            <div className="max-w-3xl mx-auto space-y-8">
              {days.map((day, idx) => (
                <div key={day.id} className="relative">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-9 h-9 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-center text-base font-bold">
                      {idx + 1}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-base font-semibold">
                        {format(
                          parse(day.date, "yyyy-MM-dd", new Date()),
                          "EEEE, MMM do",
                        )}
                      </h3>
                      <p className="text-sm text-zinc-400">
                        {day.items.length} items planned
                      </p>
                    </div>
                    {day.items.some((i) => i.lat != null && i.lng != null) && (
                      <button
                        onClick={() => setMapModalItems(day.items)}
                        className="p-2 text-zinc-500 hover:text-emerald-400 hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                        title="View day map"
                      >
                        <Map size={16} />
                      </button>
                    )}
                  </div>

                  <div className="space-y-4 ml-2 sm:ml-6 sm:pl-10 pl-4 border-l border-white/5">
                    {[...day.items]
                      .sort((a, b) => {
                        if (!a.time && !b.time) return 0;
                        if (!a.time) return -1;
                        if (!b.time) return 1;
                        return a.time.localeCompare(b.time);
                      })
                      .map((item) => {
                        const isCurrent = false;
                        return (
                          <TimelineItem
                            key={item.id}
                            item={item}
                            isCurrent={isCurrent}
                            onEdit={() =>
                              setEditingItem({ dayId: day.id, item })
                            }
                            onDelete={() => deleteItem(item.id)}
                            canEdit={canEdit}
                          />
                        );
                      })}
                  </div>
                </div>
              ))}
              {mapModalItems && (
                <Modal
                  onClose={() => setMapModalItems(null)}
                  className="max-w-lg"
                >
                  <div className="h-[60vh] w-full min-w-[300px]">
                    <DayMap items={mapModalItems} />
                  </div>
                </Modal>
              )}
            </div>
          )}
        </div>

        {/* Mobile Bottom Nav */}
        <nav className="md:hidden h-16 border-t border-white/5 bg-zinc-900/80 backdrop-blur-lg flex items-center justify-around px-2">
          <button
            onClick={() => setView("overview")}
            className={cn(
              "flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-colors cursor-pointer",
              view === "overview" ? "text-emerald-400" : "text-zinc-500",
            )}
          >
            <LayoutDashboard size={20} />
            <span className="text-[10px] font-medium">Overview</span>
          </button>
          <button
            onClick={() => setView("planning")}
            className={cn(
              "flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-colors",
              view === "planning" ? "text-emerald-400" : "text-zinc-500",
            )}
          >
            <KanbanIcon size={20} />
            <span className="text-[10px] font-medium">Planning</span>
          </button>
          <button
            onClick={() => setView("itinerary")}
            className={cn(
              "flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-colors",
              view === "itinerary" ? "text-emerald-400" : "text-zinc-500",
            )}
          >
            <ListTodo size={20} />
            <span className="text-[10px] font-medium">Itinerary</span>
          </button>
        </nav>
      </main>

      {/* Invite Modal */}
      {showInviteModal && currentTrip && (
        <InviteModal
          tripId={currentTrip.id}
          onClose={() => setShowInviteModal(false)}
        />
      )}

      {/* Import Warning Modal */}
      {showImportWarning && (
        <Modal
          onClose={() => setShowImportWarning(false)}
          closeOnBackdrop={false}
        >
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} className="text-amber-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white text-base">
                  Import will replace existing data
                </h3>
                <p className="text-sm text-zinc-400 mt-1 leading-relaxed">
                  The imported CSV becomes the source of truth. All current days
                  and items will be overwritten and cannot be recovered.
                </p>
              </div>
            </div>

            <div className="bg-zinc-800/60 border border-white/5 rounded-2xl p-4 space-y-2">
              <p className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">
                Save a backup first
              </p>
              <p className="text-sm text-zinc-500">
                Export your current trip data before importing.
              </p>
              <button
                onClick={handleExportCSV}
                disabled={exporting}
                className="flex items-center gap-2 text-sm font-medium text-emerald-400 hover:text-emerald-300 transition-colors disabled:opacity-50 cursor-pointer mt-1"
              >
                <Download size={15} />
                {exporting ? "Exporting…" : "Export current trip as CSV"}
              </button>
            </div>

            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={importAcknowledged}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setImportAcknowledged(e.target.checked)
                }
                className="mt-0.5 w-4 h-4 rounded accent-emerald-500 cursor-pointer"
              />
              <span className="text-sm text-zinc-300 group-hover:text-white transition-colors leading-snug">
                I understand that importing will permanently overwrite all
                existing trip data
              </span>
            </label>

            <div className="flex gap-3 pt-1">
              <button
                onClick={() => setShowImportWarning(false)}
                className="flex-1 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold rounded-xl transition-all text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmImport}
                disabled={!importAcknowledged}
                className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold rounded-xl transition-all text-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Confirm Import
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Import File Confirmation Modal */}
      {pendingImportFile && (
        <Modal
          onClose={() => setPendingImportFile(null)}
          closeOnBackdrop={false}
        >
          <div className="p-6 space-y-5">
            <div>
              <h3 className="font-semibold text-white text-base">
                Confirm import
              </h3>
              <p className="text-sm text-zinc-400 mt-1">
                You're about to import the following file:
              </p>
            </div>

            <div className="flex items-center gap-3 bg-zinc-800/60 border border-white/5 rounded-xl px-4 py-3">
              <Upload size={16} className="text-zinc-400 shrink-0" />
              <span className="text-sm text-white font-medium truncate">
                {pendingImportFile.name}
              </span>
            </div>

            <p className="text-xs text-zinc-500">
              This will overwrite all existing trip data. This action cannot be
              undone.
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setPendingImportFile(null)}
                className="flex-1 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold rounded-xl transition-all text-sm cursor-pointer"
              >
                Wrong file
              </button>
              <button
                onClick={confirmImportFile}
                disabled={importing}
                className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-xl transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {importing ? "Importing…" : "Import"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Trip Setup Modal */}
      {showTripSetup && (
        <TripSetupModal
          onConfirm={handleTripSetup}
          onCancel={() => setShowTripSetup(false)}
          existingDays={days}
        />
      )}

      {/* Item Form Modal */}
      {editingItem && (
        <TripItemForm
          item={editingItem.item}
          onSave={(item) => saveItem(editingItem.dayId, item)}
          onCancel={() => setEditingItem(null)}
          onDelete={
            editingItem.item.id
              ? (id) => {
                  deleteItem(id);
                  setEditingItem(null);
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
