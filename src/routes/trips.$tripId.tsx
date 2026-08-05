import React from "react";
import {
  createRoute,
  redirect,
  Outlet,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import {
  Download,
  Upload,
  LayoutDashboard,
  Kanban as KanbanIcon,
  ListTodo,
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
  RefreshCw,
  History,
} from "lucide-react";
import { tripsRoute } from "./trips";
import { TripProvider, useTripContext } from "../context/TripContext";
import { useAuth } from "../context/AuthContext";
import { SidebarItem } from "../components/SidebarItem";
import { TripItemForm } from "../components/TripItemForm";
import { TripSetupModal } from "../components/TripSetupModal";
import { InviteModal } from "../components/InviteModal";
import { AuditLogModal } from "../components/AuditLogModal";
import { Modal } from "../components/Modal";
import { downloadExcelTemplate } from "../utils/excel";
import * as api from "../api";
import { cn } from "../utils/cn";
import type { Trip } from "../types";

export const tripIdRoute = createRoute({
  getParentRoute: () => tripsRoute,
  path: "$tripId",
  loader: async ({ params }): Promise<{ trip: Trip }> => {
    let trips = api.getCachedTrips();
    if (!trips) {
      trips = await api.fetchTrips();
    }
    const trip = trips.find((t) => t.id === params.tripId);
    if (!trip) throw redirect({ to: "/trips" });
    return { trip };
  },
  component: TripLayout,
});

function TripLayout() {
  const { trip } = tripIdRoute.useLoaderData();
  const { currentUser } = useAuth();
  return (
    <TripProvider trip={trip} currentUser={currentUser}>
      <TripShell />
    </TripProvider>
  );
}

function TripShell() {
  const { location } = useRouterState();
  const navigate = useNavigate();
  const { currentUser, isDark, setIsDark, handleLogout } = useAuth();
  const {
    currentTrip,
    days,
    daysLoading,
    refetchDays,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    showTripSetup,
    setShowTripSetup,
    showInviteModal,
    setShowInviteModal,
    showAuditLog,
    setShowAuditLog,
    importing,
    exporting,
    showImportWarning,
    setShowImportWarning,
    importAcknowledged,
    setImportAcknowledged,
    pendingImportFile,
    setPendingImportFile,
    csvInputRef,
    canEdit,
    editingItem,
    setEditingItem,
    saveItem,
    deleteItem,
    handleTripSetup,
    handleFileSelected,
    openImportWarning,
    confirmImport,
    confirmImportFile,
    handleExportCSV,
    handleBackToTrips,
  } = useTripContext();

  const tripId = currentTrip.id;
  const pathname = location.pathname;
  const isView = (view: string) => pathname.endsWith("/" + view);

  // Current view name for header
  const viewName = pathname.split("/").pop() ?? "planning";

  const goTo = (view: "overview" | "planning" | "itinerary") => {
    if (view === "overview")
      navigate({ to: "/trips/$tripId/overview", params: { tripId } });
    else if (view === "planning")
      navigate({ to: "/trips/$tripId/planning", params: { tripId } });
    else navigate({ to: "/trips/$tripId/itinerary", params: { tripId } });
  };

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
              active={isView("overview")}
              onClick={() => goTo("overview")}
            />
            <SidebarItem
              icon={<KanbanIcon size={20} />}
              label="Planning"
              active={isView("planning")}
              onClick={() => goTo("planning")}
            />
            <SidebarItem
              icon={<ListTodo size={20} />}
              label="Itinerary"
              active={isView("itinerary")}
              onClick={() => goTo("itinerary")}
            />
          </nav>
        </div>

        <div className="px-6 py-4 border-t border-white/5">
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
            Current Trip
          </p>
          <p className="text-sm font-semibold text-white truncate">
            {currentTrip.name}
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
          {(!currentTrip.role || currentTrip.role === "owner") && (
            <button
              onClick={() => setShowInviteModal(true)}
              className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors w-full cursor-pointer"
            >
              <Users size={16} />
              <span>Members</span>
            </button>
          )}
          <button
            onClick={() => setShowAuditLog(true)}
            className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors w-full cursor-pointer"
          >
            <History size={16} />
            <span>Activity Log</span>
          </button>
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
                active={isView("overview")}
                onClick={() => {
                  goTo("overview");
                  setIsMobileMenuOpen(false);
                }}
              />
              <SidebarItem
                icon={<KanbanIcon size={20} />}
                label="Planning"
                active={isView("planning")}
                onClick={() => {
                  goTo("planning");
                  setIsMobileMenuOpen(false);
                }}
              />
              <SidebarItem
                icon={<ListTodo size={20} />}
                label="Itinerary"
                active={isView("itinerary")}
                onClick={() => {
                  goTo("itinerary");
                  setIsMobileMenuOpen(false);
                }}
              />
            </nav>

            <div className="mt-6 pt-6 border-t border-white/5 space-y-3">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">
                Current Trip
              </p>
              <p className="text-sm font-semibold text-white">
                {currentTrip.name}
              </p>
              {(!currentTrip.role || currentTrip.role === "owner") && (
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
                  setShowAuditLog(true);
                  setIsMobileMenuOpen(false);
                }}
                className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <History size={14} />
                Activity Log
              </button>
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
            <h2 className="text-lg font-semibold capitalize">{viewName}</h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-sm text-zinc-500">
              {currentUser?.email}
            </span>
            {isView("planning") && (
              <button
                onClick={() => refetchDays()}
                disabled={daysLoading}
                className="p-2 text-zinc-400 hover:text-white transition-colors rounded-lg hover:bg-white/5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title="Refresh itinerary items"
              >
                <RefreshCw
                  size={18}
                  className={daysLoading ? "animate-spin" : undefined}
                />
              </button>
            )}
            <button
              onClick={() => setShowAuditLog(true)}
              className="p-2 text-zinc-400 hover:text-white transition-colors rounded-lg hover:bg-white/5 cursor-pointer"
              title="Activity log"
            >
              <History size={18} />
            </button>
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

        {/* View content rendered by child route */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <Outlet />
        </div>

        {/* Mobile Bottom Nav */}
        <nav className="md:hidden h-16 border-t border-white/5 bg-zinc-900/80 backdrop-blur-lg flex items-center justify-around px-2">
          <button
            onClick={() => goTo("overview")}
            className={cn(
              "flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-colors cursor-pointer",
              isView("overview") ? "text-emerald-400" : "text-zinc-500",
            )}
          >
            <LayoutDashboard size={20} />
            <span className="text-[10px] font-medium">Overview</span>
          </button>
          <button
            onClick={() => goTo("planning")}
            className={cn(
              "flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-colors cursor-pointer",
              isView("planning") ? "text-emerald-400" : "text-zinc-500",
            )}
          >
            <KanbanIcon size={20} />
            <span className="text-[10px] font-medium">Planning</span>
          </button>
          <button
            onClick={() => goTo("itinerary")}
            className={cn(
              "flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-colors cursor-pointer",
              isView("itinerary") ? "text-emerald-400" : "text-zinc-500",
            )}
          >
            <ListTodo size={20} />
            <span className="text-[10px] font-medium">Itinerary</span>
          </button>
        </nav>
      </main>

      {/* Invite Modal */}
      {showInviteModal && (
        <InviteModal
          tripId={tripId}
          onClose={() => setShowInviteModal(false)}
        />
      )}

      {/* Audit Log Modal */}
      {showAuditLog && (
        <AuditLogModal tripId={tripId} onClose={() => setShowAuditLog(false)} />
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
          onSave={(item, dayId) => saveItem(dayId ?? editingItem.dayId, item)}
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
