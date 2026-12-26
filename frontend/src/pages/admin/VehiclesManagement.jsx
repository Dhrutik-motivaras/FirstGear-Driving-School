import React, { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  X,
  Car,
  CheckCircle2,
  Clock,
  Wrench,
  Archive
} from "lucide-react";
import { apiRequest } from "../../services/api";

const VEHICLE_TYPES = [
  { value: "LMV_Manual", label: "LMV (Manual) — Car" },
  { value: "LMV_Automatic", label: "LMV (Automatic) — Car" },
  { value: "Two_Wheeler", label: "Two-Wheeler" },
  { value: "Heavy", label: "Heavy Vehicle" },
];

const VEHICLE_STATUSES = [
  { value: "Available", label: "Available" },
  { value: "In_Use", label: "In Use" },
  { value: "Maintenance", label: "Maintenance" },
  { value: "Retired", label: "Retired" },
];

const STATUS_BADGES = {
  Available: {
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
    label: "Available",
  },
  In_Use: {
    classes: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Clock,
    label: "In Use",
  },
  Maintenance: {
    classes: "bg-red-50 text-red-700 border-red-200",
    icon: Wrench,
    label: "Maintenance",
  },
  Retired: {
    classes: "bg-slate-100 text-slate-600 border-slate-300",
    icon: Archive,
    label: "Retired",
  },
};

const TYPE_LABELS = Object.fromEntries(
  VEHICLE_TYPES.map((t) => [t.value, t.label])
);

const EMPTY_FORM = {
  registration_no: "",
  model: "",
  type: "LMV_Manual",
  status: "Available",
  assigned_instructor_id: "",
};

const VehiclesManagement = () => {
  const storedUser = localStorage.getItem("user");
  const currentUser = storedUser ? JSON.parse(storedUser) : null;
  const role = currentUser?.role;
  const isAdmin = role === "Admin";
  const canUpdateStatus = role === "Admin" || role === "Staff";

  const [vehicles, setVehicles] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (typeFilter) params.append("type", typeFilter);
      if (statusFilter) params.append("status", statusFilter);
      if (appliedSearch) params.append("search", appliedSearch);

      const qs = params.toString() ? `?${params.toString()}` : "";
      const res = await apiRequest(`/vehicles${qs}`);
      setVehicles(res?.data?.vehicles || []);
    } catch (err) {
      setError(err.message || "Failed to load vehicles.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, [typeFilter, statusFilter, appliedSearch]);

  useEffect(() => {
    if (!isAdmin) return;
    apiRequest("/users?role=Instructor")
      .then((res) => setInstructors(res?.data?.users || []))
      .catch(() => {});
  }, [isAdmin]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedSearch(search.trim());
  };

  const openCreateModal = () => {
    setEditingVehicle(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (vehicle) => {
    setEditingVehicle(vehicle);
    setForm({
      registration_no: vehicle.registration_no || "",
      model: vehicle.model || "",
      type: vehicle.type || "LMV_Manual",
      status: vehicle.status || "Available",
      assigned_instructor_id: vehicle.assigned_instructor_id || "",
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");

    const payload = {
      registration_no: form.registration_no.trim().toUpperCase(),
      model: form.model.trim(),
      type: form.type,
      status: form.status,
      assigned_instructor_id: form.assigned_instructor_id
        ? Number(form.assigned_instructor_id)
        : null,
    };

    try {
      if (editingVehicle) {
        await apiRequest(`/vehicles/${editingVehicle.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/vehicles", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      fetchVehicles();
    } catch (err) {
      setFormError(err.message || "Could not save vehicle.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStatusChange = async (vehicle, newStatus) => {
    if (!canUpdateStatus) return;
    try {
      setError("");
      await apiRequest(`/vehicles/${vehicle.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      fetchVehicles();
    } catch (err) {
      setError(err.message || "Could not update vehicle status.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Vehicles & Fleet</h2>
          <p className="text-sm text-slate-500">
            {isAdmin
              ? "Add, edit, and assign instructors to driving school vehicles."
              : canUpdateStatus
              ? "View fleet vehicles and update availability or maintenance status."
              : "View available training vehicles."}
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Vehicle
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Search (on Enter) & Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by reg. number or model (press Enter)..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (e.target.value === "") setAppliedSearch("");
            }}
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">All Categories</option>
            {VEHICLE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">All Status</option>
            {VEHICLE_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Vehicles Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Vehicle</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Assigned Instructor</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-5 py-8 text-center text-slate-500">
                    Loading vehicles...
                  </td>
                </tr>
              ) : vehicles.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-5 py-8 text-center text-slate-500">
                    No vehicles found.
                  </td>
                </tr>
              ) : (
                vehicles.map((vehicle) => {
                  const statusMeta =
                    STATUS_BADGES[vehicle.status] || STATUS_BADGES.Available;
                  const StatusIcon = statusMeta.icon;

                  return (
                    <tr key={vehicle.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                            <Car className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">
                              {vehicle.registration_no}
                            </p>
                            <p className="text-xs text-slate-500">
                              {vehicle.model}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 text-slate-700">
                        {TYPE_LABELS[vehicle.type] || vehicle.type}
                      </td>

                      <td className="px-5 py-3.5 text-slate-600">
                        {vehicle.assigned_instructor_name || (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        {canUpdateStatus ? (
                          <select
                            value={vehicle.status}
                            onChange={(e) =>
                              handleQuickStatusChange(vehicle, e.target.value)
                            }
                            className={`rounded-full border px-2.5 py-1 text-xs font-medium focus:outline-none ${statusMeta.classes}`}
                          >
                            {VEHICLE_STATUSES.map((s) => (
                              <option
                                key={s.value}
                                value={s.value}
                                className="bg-white text-slate-900"
                              >
                                {s.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusMeta.classes}`}
                          >
                            <StatusIcon className="h-3.5 w-3.5" />
                            {statusMeta.label}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        {isAdmin ? (
                          <button
                            onClick={() => openEditModal(vehicle)}
                            title="Edit vehicle"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-indigo-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {canUpdateStatus ? "Status only" : "View only"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingVehicle ? "Edit Vehicle" : "Add New Vehicle"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Registration Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., GJ-25-AB-1234"
                  value={form.registration_no}
                  onChange={(e) =>
                    setForm({ ...form, registration_no: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Model / Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Maruti Suzuki Swift"
                  value={form.model}
                  onChange={(e) => setForm({ ...form, model: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Vehicle Category *
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    {VEHICLE_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Status *
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    {VEHICLE_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Assigned Instructor (optional)
                </label>
                <select
                  value={form.assigned_instructor_id}
                  onChange={(e) =>
                    setForm({ ...form, assigned_instructor_id: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Unassigned</option>
                  {instructors.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {submitting
                    ? "Saving..."
                    : editingVehicle
                    ? "Save Changes"
                    : "Add Vehicle"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VehiclesManagement;