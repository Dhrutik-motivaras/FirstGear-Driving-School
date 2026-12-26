import React, { useEffect, useState } from "react";
import {
  Plus,
  X,
  Clock,
  CheckCircle2,
  XCircle,
  Award,
  Ban,
  IndianRupee,
  MapPin,
} from "lucide-react";
import { apiRequest } from "../../services/api";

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

const EMPTY_FORM = {
  course_id: "",
  transmission: "Manual",
  preferred_time: "Morning (7 AM - 10 AM)",
  pickup_address: "",
};

const MyEnrollments = () => {
  const [enrollments, setEnrollments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");
      const [enrRes, courseRes] = await Promise.all([
        apiRequest("/enrollments"),
        apiRequest("/courses"),
      ]);
      setEnrollments(enrRes?.data?.enrollments || []);
      setCourses(courseRes?.data?.courses || []);
    } catch (err) {
      setError(err.message || "Failed to load enrollments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");

    try {
      await apiRequest("/enrollments", {
        method: "POST",
        body: JSON.stringify({
          course_id: Number(form.course_id),
          transmission: form.transmission,
          preferred_time: form.preferred_time,
          pickup_address: form.pickup_address.trim() || null,
        }),
      });
      setModalOpen(false);
      setForm(EMPTY_FORM);
      fetchData();
    } catch (err) {
      setFormError(err.message || "Could not submit enrollment request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Enrollments</h2>
          <p className="text-sm text-slate-500">
            Track your driving course applications and approval status.
          </p>
        </div>

        <button
          onClick={() => {
            setForm(EMPTY_FORM);
            setFormError("");
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Apply for Course
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading enrollments...
        </div>
      ) : enrollments.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          You haven't enrolled in any courses yet. Click{" "}
          <span className="font-semibold text-slate-700">Apply for Course</span>{" "}
          to get started.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {enrollments.map((enr) => {
            const badge = STATUS_BADGES[enr.status] || STATUS_BADGES.Pending;
            const StatusIcon = badge.icon;

            return (
              <div
                key={enr.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
                      {enr.vehicle_category}
                    </span>
                    <h3 className="mt-2 text-base font-bold text-slate-900">
                      {enr.course_title}
                    </h3>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.classes}`}
                  >
                    <StatusIcon className="h-3.5 w-3.5" />
                    {enr.status}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                  <div>
                    <span className="text-slate-400">Transmission</span>
                    <p className="font-medium text-slate-800">
                      {enr.transmission || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Preferred Time</span>
                    <p className="font-medium text-slate-800">
                      {enr.preferred_time || "—"}
                    </p>
                  </div>
                </div>

                {enr.pickup_address && (
                  <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-600">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{enr.pickup_address}</span>
                  </p>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span className="flex items-center gap-0.5 text-sm font-bold text-slate-900">
                    <IndianRupee className="h-3.5 w-3.5 text-slate-600" />
                    {Number(enr.course_fee || 0).toLocaleString("en-IN")}
                  </span>
                  <span>
                    Applied{" "}
                    {new Date(enr.applied_at).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Apply Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Apply for a Course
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
                  Select Course *
                </label>
                <select
                  required
                  value={form.course_id}
                  onChange={(e) =>
                    setForm({ ...form, course_id: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Choose a course...</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} — ₹{Number(c.fee || 0).toLocaleString("en-IN")}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Transmission
                  </label>
                  <select
                    value={form.transmission}
                    onChange={(e) =>
                      setForm({ ...form, transmission: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Manual">Manual</option>
                    <option value="Automatic">Automatic</option>
                    <option value="Gearless">Gearless (Scooter)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Preferred Time
                  </label>
                  <select
                    value={form.preferred_time}
                    onChange={(e) =>
                      setForm({ ...form, preferred_time: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Morning (7 AM - 10 AM)">
                      Morning (7 AM - 10 AM)
                    </option>
                    <option value="Midday (10 AM - 2 PM)">
                      Midday (10 AM - 2 PM)
                    </option>
                    <option value="Afternoon (2 PM - 5 PM)">
                      Afternoon (2 PM - 5 PM)
                    </option>
                    <option value="Evening (5 PM - 8 PM)">
                      Evening (5 PM - 8 PM)
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Pickup Address (optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Enter your pickup address or landmark..."
                  value={form.pickup_address}
                  onChange={(e) =>
                    setForm({ ...form, pickup_address: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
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
                  {submitting ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyEnrollments;