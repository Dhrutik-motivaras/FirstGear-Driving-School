import React, { useEffect, useState } from "react";
import {
  Plus,
  Search,
  X,
  Calendar,
  Clock,
  Car,
  User,
  CheckCircle2,
  XCircle,
  UserX,
  FileText,
} from "lucide-react";
import { apiRequest } from "../../services/api";

const LESSON_STATUSES = [
  { value: "Scheduled", label: "Scheduled" },
  { value: "Completed", label: "Completed" },
  { value: "Absent", label: "Absent" },
  { value: "Cancelled", label: "Cancelled" },
];

const STATUS_BADGES = {
  Scheduled: {
    classes: "bg-indigo-50 text-indigo-700 border-indigo-200",
    icon: Clock,
  },
  Completed: {
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  Absent: {
    classes: "bg-amber-50 text-amber-700 border-amber-200",
    icon: UserX,
  },
  Cancelled: {
    classes: "bg-red-50 text-red-700 border-red-200",
    icon: XCircle,
  },
};

const EMPTY_CREATE_FORM = {
  enrollment_id: "",
  instructor_id: "",
  vehicle_id: "",
  lesson_date: "",
  start_time: "08:00",
  end_time: "09:00",
  instructor_notes: "",
};

// Allow LMV_Manual and LMV_Automatic to match each other
const isVehicleCompatible = (vehicleType, courseCategory) => {
  if (vehicleType === courseCategory) return true;
  const lmvTypes = ["LMV_Manual", "LMV_Automatic"];
  return lmvTypes.includes(vehicleType) && lmvTypes.includes(courseCategory);
};

const LessonsManagement = () => {
  const storedUser = localStorage.getItem("user");
  const currentUser = storedUser ? JSON.parse(storedUser) : null;
  const role = currentUser?.role;
  const isAdminOrStaff = role === "Admin" || role === "Staff";
  const canUpdateStatus = isAdminOrStaff || role === "Instructor";

  const [lessons, setLessons] = useState([]);
  const [assignedLearners, setAssignedLearners] = useState([]);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Schedule modal dropdown options (Admin/Staff only)
  const [enrollments, setEnrollments] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  // Schedule new lesson modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Reschedule / Update status & notes modal
  const [editingLesson, setEditingLesson] = useState(null);
  const [editForm, setEditForm] = useState({
    instructor_id: "",
    vehicle_id: "",
    lesson_date: "",
    start_time: "",
    end_time: "",
    status: "Scheduled",
    instructor_notes: "",
  });
  const [editError, setEditError] = useState("");

  const fetchLessons = async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (statusFilter) params.append("status", statusFilter);
      if (dateFilter) params.append("lesson_date", dateFilter);
      if (appliedSearch) params.append("search", appliedSearch);

      const qs = params.toString() ? `?${params.toString()}` : "";
      const res = await apiRequest(`/lessons${qs}`);
      setLessons(res?.data?.lessons || []);
    } catch (err) {
      setError(err.message || "Failed to load lessons.");
    } finally {
      setLoading(false);
    }
  };

  const fetchVehicles = async () => {
    if (!isAdminOrStaff) return;
    try {
      const vehRes = await apiRequest("/vehicles");
      setVehicles(
        (vehRes?.data?.vehicles || []).filter((v) => v.status !== "Retired")
      );
    } catch {
      // ignore background refresh error
    }
  };

  useEffect(() => {
    fetchLessons();
  }, [statusFilter, dateFilter, appliedSearch]);

  useEffect(() => {
    if (!isAdminOrStaff) return;
    Promise.all([
      apiRequest("/enrollments?status=Approved"),
      apiRequest("/users?role=Instructor"),
      apiRequest("/vehicles"),
    ])
      .then(([enrRes, instRes, vehRes]) => {
        setEnrollments(enrRes?.data?.enrollments || []);
        setInstructors(instRes?.data?.users || []);
        setVehicles(
          (vehRes?.data?.vehicles || []).filter((v) => v.status !== "Retired")
        );
      })
      .catch(() => {});
  }, [isAdminOrStaff]);

  useEffect(() => {
    if (role !== "Instructor") return;
    apiRequest("/lessons/my-learners")
      .then((res) => setAssignedLearners(res?.data?.learners || []))
      .catch((err) =>
        setError(err.message || "Failed to load assigned learners.")
      );
  }, [role]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedSearch(search.trim());
  };

  // Filter vehicles compatible with the selected course's vehicle_category
  const selectedCreateEnrollment = enrollments.find(
    (enr) => String(enr.id) === String(createForm.enrollment_id)
  );
  const matchingCreateVehicles = selectedCreateEnrollment
    ? vehicles.filter((v) =>
        isVehicleCompatible(v.type, selectedCreateEnrollment.vehicle_category)
      )
    : [];

  const matchingEditVehicles = editingLesson
    ? vehicles.filter((v) =>
        isVehicleCompatible(v.type, editingLesson.vehicle_category)
      )
    : [];

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");

    try {
      await apiRequest("/lessons", {
        method: "POST",
        body: JSON.stringify({
          enrollment_id: Number(createForm.enrollment_id),
          instructor_id: Number(createForm.instructor_id),
          vehicle_id: createForm.vehicle_id
            ? Number(createForm.vehicle_id)
            : null,
          lesson_date: createForm.lesson_date,
          start_time: createForm.start_time,
          end_time: createForm.end_time,
          instructor_notes: createForm.instructor_notes.trim() || null,
        }),
      });
      setCreateOpen(false);
      setCreateForm(EMPTY_CREATE_FORM);
      await Promise.all([fetchLessons(), fetchVehicles()]);
    } catch (err) {
      setFormError(err.message || "Could not schedule lesson.");
    } finally {
      setSubmitting(false);
    }
  };

  // Safe YYYY-MM-DD parser without UTC timezone shift
  const toInputDate = (dateStr) => {
    if (!dateStr) return "";
    if (typeof dateStr === "string" && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
      return dateStr.slice(0, 10);
    }
    const d = new Date(dateStr);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const openEditModal = (lesson) => {
    setEditingLesson(lesson);
    setEditForm({
      instructor_id: lesson.instructor_id || "",
      vehicle_id: lesson.vehicle_id || "",
      lesson_date: toInputDate(lesson.lesson_date),
      start_time: lesson.start_time ? lesson.start_time.slice(0, 5) : "",
      end_time: lesson.end_time ? lesson.end_time.slice(0, 5) : "",
      status: lesson.status || "Scheduled",
      instructor_notes: lesson.instructor_notes || "",
    });
    setEditError("");
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    if (!editingLesson) return;

    setSubmitting(true);
    setEditError("");

    try {
      if (isAdminOrStaff) {
        await apiRequest(`/lessons/${editingLesson.id}`, {
          method: "PUT",
          body: JSON.stringify({
            instructor_id: Number(editForm.instructor_id),
            vehicle_id: editForm.vehicle_id
              ? Number(editForm.vehicle_id)
              : null,
            lesson_date: editForm.lesson_date,
            start_time: editForm.start_time,
            end_time: editForm.end_time,
            status: editForm.status,
            instructor_notes: editForm.instructor_notes.trim() || null,
          }),
        });
      } else {
        await apiRequest(`/lessons/${editingLesson.id}/status`, {
          method: "PATCH",
          body: JSON.stringify({
            status: editForm.status,
            instructor_notes: editForm.instructor_notes.trim() || null,
          }),
        });
      }
      setEditingLesson(null);
      await Promise.all([fetchLessons(), fetchVehicles()]);
    } catch (err) {
      setEditError(err.message || "Could not update lesson.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    const [year, month, day] = toInputDate(dateStr).split("-");
    if (!year || !month || !day) return dateStr;
    return new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return "";
    return timeStr.slice(0, 5);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {role === "Learner"
              ? "My Schedule"
              : role === "Instructor"
              ? "My Lessons"
              : "Lessons & Scheduling"}
          </h2>
          <p className="text-sm text-slate-500">
            {isAdminOrStaff
              ? "Schedule, reschedule, and track attendance across instructors and vehicles."
              : role === "Instructor"
              ? "View your assigned learners and sessions, mark attendance, and add notes."
              : "Track your upcoming and completed driving lessons."}
          </p>
        </div>

        {isAdminOrStaff && (
          <button
            onClick={() => {
              setCreateForm(EMPTY_CREATE_FORM);
              setFormError("");
              fetchVehicles();
              setCreateOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Schedule Lesson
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
            placeholder="Search learner, instructor, course, or vehicle (Enter)..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (e.target.value === "") setAppliedSearch("");
            }}
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">All Status</option>
            {LESSON_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Instructor Assigned Learners Strip */}
      {role === "Instructor" && assignedLearners.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 text-sm font-bold text-slate-900">
            My Assigned Learners ({assignedLearners.length})
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {assignedLearners.map((l) => (
              <div
                key={`${l.learner_id}-${l.enrollment_id}`}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
              >
                <p className="text-sm font-semibold text-slate-900">
                  {l.full_name}
                </p>
                <p className="text-slate-500">{l.phone}</p>
                <p className="mt-1 font-medium text-indigo-700">
                  {l.course_title}
                </p>
                <p className="mt-1 text-slate-600">
                  Completed: {l.completed_sessions} / {l.total_sessions} sessions
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lessons Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Date & Time</th>
                <th className="px-5 py-3.5">Learner / Course</th>
                <th className="px-5 py-3.5">Instructor</th>
                <th className="px-5 py-3.5">Vehicle</th>
                <th className="px-5 py-3.5">Status</th>
                {canUpdateStatus && (
                  <th className="px-5 py-3.5 text-right">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td
                    colSpan={canUpdateStatus ? 6 : 5}
                    className="px-5 py-8 text-center text-slate-500"
                  >
                    Loading lessons...
                  </td>
                </tr>
              ) : lessons.length === 0 ? (
                <tr>
                  <td
                    colSpan={canUpdateStatus ? 6 : 5}
                    className="px-5 py-8 text-center text-slate-500"
                  >
                    No lessons found.
                  </td>
                </tr>
              ) : (
                lessons.map((lesson) => {
                  const badge =
                    STATUS_BADGES[lesson.status] || STATUS_BADGES.Scheduled;
                  const StatusIcon = badge.icon;

                  return (
                    <tr key={lesson.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <p className="flex items-center gap-1.5 font-semibold text-slate-900">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {formatDate(lesson.lesson_date)}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                          <Clock className="h-3 w-3 text-slate-400" />
                          {formatTime(lesson.start_time)} –{" "}
                          {formatTime(lesson.end_time)}
                        </p>
                      </td>

                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {lesson.learner_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {lesson.course_title}
                        </p>
                      </td>

                      <td className="px-5 py-3.5 text-slate-700">
                        <span className="inline-flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          {lesson.instructor_name}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {lesson.vehicle_registration_no ? (
                          <div className="flex items-center gap-1.5">
                            <Car className="h-3.5 w-3.5 text-slate-400" />
                            <div>
                              <p className="font-medium text-slate-800">
                                {lesson.vehicle_registration_no}
                              </p>
                              <p className="text-slate-400">
                                {lesson.vehicle_model}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.classes}`}
                        >
                          <StatusIcon className="h-3.5 w-3.5" />
                          {lesson.status}
                        </span>
                      </td>

                      {canUpdateStatus && (
                        <td className="px-5 py-3.5 text-right">
                          <button
                            onClick={() => openEditModal(lesson)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-indigo-600"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Update
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Schedule Lesson Modal (Admin / Staff) */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Schedule New Lesson
              </h3>
              <button
                onClick={() => setCreateOpen(false)}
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

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Approved Enrollment *
                </label>
                <select
                  required
                  value={createForm.enrollment_id}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      enrollment_id: e.target.value,
                      vehicle_id: "",
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Select learner & course...</option>
                  {enrollments.map((enr) => (
                    <option key={enr.id} value={enr.id}>
                      {enr.learner_name} — {enr.course_title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Instructor *
                  </label>
                  <select
                    required
                    value={createForm.instructor_id}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        instructor_id: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">Select instructor...</option>
                    {instructors.map((inst) => (
                      <option key={inst.id} value={inst.id}>
                        {inst.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Vehicle (optional)
                  </label>
                  <select
                    disabled={!selectedCreateEnrollment}
                    value={createForm.vehicle_id}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        vehicle_id: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    <option value="">
                      {selectedCreateEnrollment
                        ? "None / Unassigned"
                        : "Select enrollment first"}
                    </option>
                    {matchingCreateVehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.registration_no} — {v.model} ({v.status.replace("_", " ")})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={createForm.lesson_date}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        lesson_date: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Start Time *
                  </label>
                  <input
                    type="time"
                    required
                    value={createForm.start_time}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        start_time: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    End Time *
                  </label>
                  <input
                    type="time"
                    required
                    value={createForm.end_time}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        end_time: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Notes (optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Optional instructions or focus area..."
                  value={createForm.instructor_notes}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      instructor_notes: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {submitting ? "Scheduling..." : "Schedule Lesson"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reschedule / Update Lesson Modal (Admin / Staff / Instructor) */}
      {editingLesson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {isAdminOrStaff ? "Reschedule / Update Lesson" : "Update Lesson"}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingLesson.learner_name} • {editingLesson.course_title}
                </p>
              </div>
              <button
                onClick={() => setEditingLesson(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {editError}
              </div>
            )}

            <form onSubmit={handleUpdateSubmit} className="space-y-4">
              {isAdminOrStaff && (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Instructor *
                      </label>
                      <select
                        required
                        value={editForm.instructor_id}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            instructor_id: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        {instructors.map((inst) => (
                          <option key={inst.id} value={inst.id}>
                            {inst.full_name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Vehicle
                      </label>
                      <select
                        value={editForm.vehicle_id}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            vehicle_id: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="">None / Unassigned</option>
                        {matchingEditVehicles.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.registration_no} — {v.model} ({v.status.replace("_", " ")})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={editForm.lesson_date}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            lesson_date: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Start *
                      </label>
                      <input
                        type="time"
                        required
                        value={editForm.start_time}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            start_time: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        End *
                      </label>
                      <input
                        type="time"
                        required
                        value={editForm.end_time}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            end_time: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Status
                </label>
                <select
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm({ ...editForm, status: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  {LESSON_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Instructor Notes
                </label>
                <textarea
                  rows={3}
                  placeholder="Feedback, topics covered, or reschedule reason..."
                  value={editForm.instructor_notes}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      instructor_notes: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingLesson(null)}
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
                    : isAdminOrStaff
                    ? "Save Changes"
                    : "Save Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LessonsManagement;