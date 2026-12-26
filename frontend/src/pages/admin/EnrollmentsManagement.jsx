import React, { useEffect, useState } from "react";
import {
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  X,
  IndianRupee,
  MapPin,
  Calendar,
  Ban,
  Award,
} from "lucide-react";
import { apiRequest } from "../../services/api";

const STATUS_OPTIONS = [
  "Pending",
  "Approved",
  "Rejected",
  "Completed",
  "Cancelled",
];

const STATUS_BADGES = {
  Pending: {
    classes: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Clock,
  },
  Approved: {
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  Rejected: {
    classes: "bg-red-50 text-red-700 border-red-200",
    icon: XCircle,
  },
  Completed: {
    classes: "bg-indigo-50 text-indigo-700 border-indigo-200",
    icon: Award,
  },
  Cancelled: {
    classes: "bg-slate-100 text-slate-600 border-slate-300",
    icon: Ban,
  },
};

const EnrollmentsManagement = () => {
  const [enrollments, setEnrollments] = useState([]);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);

  const fetchEnrollments = async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (statusFilter) params.append("status", statusFilter);
      if (appliedSearch) params.append("search", appliedSearch);

      const qs = params.toString() ? `?${params.toString()}` : "";
      const res = await apiRequest(`/enrollments${qs}`);
      setEnrollments(res?.data?.enrollments || []);
    } catch (err) {
      setError(err.message || "Failed to load enrollments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEnrollments();
  }, [statusFilter, appliedSearch]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedSearch(search.trim());
  };

  const handleStatusUpdate = async (enrollmentId, newStatus) => {
    try {
      setUpdatingId(enrollmentId);
      setError("");
      await apiRequest(`/enrollments/${enrollmentId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      await fetchEnrollments();
      if (selectedEnrollment?.id === enrollmentId) {
        setSelectedEnrollment((prev) =>
          prev ? { ...prev, status: newStatus } : null
        );
      }
    } catch (err) {
      setError(err.message || "Could not update enrollment status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900">Enrollments</h2>
        <p className="text-sm text-slate-500">
          Review, approve, or reject learner course applications.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Search (on Enter) & Filter */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search learner, phone, or course (press Enter)..."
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
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">All Status</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Enrollments Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Learner</th>
                <th className="px-5 py-3.5">Course</th>
                <th className="px-5 py-3.5">Preferences</th>
                <th className="px-5 py-3.5">Applied</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-5 py-8 text-center text-slate-500">
                    Loading enrollments...
                  </td>
                </tr>
              ) : enrollments.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-5 py-8 text-center text-slate-500">
                    No enrollments found.
                  </td>
                </tr>
              ) : (
                enrollments.map((enr) => {
                  const badge =
                    STATUS_BADGES[enr.status] || STATUS_BADGES.Pending;
                  const StatusIcon = badge.icon;

                  return (
                    <tr key={enr.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {enr.learner_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {enr.learner_phone}
                        </p>
                      </td>

                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">
                          {enr.course_title}
                        </p>
                        <p className="flex items-center gap-0.5 text-xs text-slate-500">
                          <IndianRupee className="h-3 w-3" />
                          {Number(enr.course_fee || 0).toLocaleString("en-IN")}
                        </p>
                      </td>

                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        <p>{enr.transmission || "Any transmission"}</p>
                        <p className="text-slate-400">
                          {enr.preferred_time || "Flexible time"}
                        </p>
                      </td>

                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {formatDate(enr.applied_at)}
                      </td>

                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.classes}`}
                        >
                          <StatusIcon className="h-3.5 w-3.5" />
                          {enr.status}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setSelectedEnrollment(enr)}
                            title="View details"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-indigo-600"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          {enr.status === "Pending" && (
                            <>
                              <button
                                disabled={updatingId === enr.id}
                                onClick={() =>
                                  handleStatusUpdate(enr.id, "Approved")
                                }
                                title="Approve"
                                className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                disabled={updatingId === enr.id}
                                onClick={() =>
                                  handleStatusUpdate(enr.id, "Rejected")
                                }
                                title="Reject"
                                className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Details Modal */}
      {selectedEnrollment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Enrollment Details
              </h3>
              <button
                onClick={() => setSelectedEnrollment(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="font-semibold text-slate-900">
                  {selectedEnrollment.learner_name}
                </p>
                <p className="text-xs text-slate-500">
                  {selectedEnrollment.learner_phone}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400">Course</span>
                  <p className="font-medium text-slate-900">
                    {selectedEnrollment.course_title}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Category</span>
                  <p className="font-medium text-slate-900">
                    {selectedEnrollment.vehicle_category}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Transmission</span>
                  <p className="font-medium text-slate-900">
                    {selectedEnrollment.transmission || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Preferred Time</span>
                  <p className="font-medium text-slate-900">
                    {selectedEnrollment.preferred_time || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Applied On</span>
                  <p className="flex items-center gap-1 font-medium text-slate-900">
                    <Calendar className="h-3 w-3 text-slate-400" />
                    {formatDate(selectedEnrollment.applied_at)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Approved By</span>
                  <p className="font-medium text-slate-900">
                    {selectedEnrollment.approved_by_name || "—"}
                  </p>
                </div>
              </div>

              <div className="text-xs">
                <span className="text-slate-400">Pickup Address</span>
                <p className="mt-0.5 flex items-start gap-1.5 text-slate-700">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>
                    {selectedEnrollment.pickup_address || "Not provided"}
                  </span>
                </p>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Update Status
                </label>
                <select
                  value={selectedEnrollment.status}
                  disabled={updatingId === selectedEnrollment.id}
                  onChange={(e) =>
                    handleStatusUpdate(selectedEnrollment.id, e.target.value)
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnrollmentsManagement;