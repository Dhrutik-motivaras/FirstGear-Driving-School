import React, { useEffect, useState } from "react";
import {
    BookOpen,
    Clock,
    Calendar,
    IndianRupee,
    Search,
    X,
    CheckCircle2,
} from "lucide-react";
import { apiRequest } from "../../services/api";

const EMPTY_FORM = {
    transmission: "Manual",
    preferred_time: "Morning (7 AM - 10 AM)",
    pickup_address: "",
};

const getTransmissionConfig = (vehicleCategory) => {
    switch (vehicleCategory) {
        case "Two_Wheeler":
            return { value: "Gearless", disabled: true, label: "Gearless (Scooter)" };
        case "LMV_Manual":
            return { value: "Manual", disabled: true, label: "Manual" };
        case "LMV_Automatic":
            return { value: "Automatic", disabled: true, label: "Automatic" };
        case "Heavy":
            return { value: "Manual", disabled: true, label: "Manual (Heavy Vehicle)" };
        default:
            return { value: "Manual", disabled: false, label: null };
    }
};

const CoursesCatalog = () => {
    const [courses, setCourses] = useState([]);
    const [enrollments, setEnrollments] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    // Modal state
    const [selectedCourse, setSelectedCourse] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState("");

    const fetchData = async () => {
        try {
            setLoading(true);
            setError("");
            const [courseRes, enrRes] = await Promise.all([
                apiRequest("/courses"),
                apiRequest("/enrollments"),
            ]);
            setCourses(courseRes?.data?.courses || []);
            setEnrollments(enrRes?.data?.enrollments || []);
        } catch (err) {
            setError(err.message || "Failed to load courses.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Check if learner already has a Pending or Approved enrollment for a course
    const getActiveEnrollment = (courseId) =>
        enrollments.find(
            (e) =>
                e.course_id === courseId &&
                ["Pending", "Approved"].includes(e.status)
        );

    const openEnrollModal = (course) => {
        const txConfig = getTransmissionConfig(course.vehicle_category);
        setSelectedCourse(course);
        setForm({
            transmission: txConfig.value,
            preferred_time: "Morning (7 AM - 10 AM)",
            pickup_address: "",
        });
        setFormError("");
        setSuccessMsg("");
    };

    const handleEnrollSubmit = async (e) => {
        e.preventDefault();
        if (!selectedCourse) return;

        setSubmitting(true);
        setFormError("");

        try {
            await apiRequest("/enrollments", {
                method: "POST",
                body: JSON.stringify({
                    course_id: selectedCourse.id,
                    transmission: form.transmission,
                    preferred_time: form.preferred_time,
                    pickup_address: form.pickup_address.trim() || null,
                }),
            });

            setSelectedCourse(null);
            setSuccessMsg(
                `Enrollment request submitted for "${selectedCourse.title}". Waiting for admin approval.`
            );
            await fetchData();
        } catch (err) {
            setFormError(err.message || "Could not submit enrollment request.");
        } finally {
            setSubmitting(false);
        }
    };

    const filtered = courses.filter((c) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
            c.title?.toLowerCase().includes(q) ||
            c.vehicle_category?.toLowerCase().includes(q) ||
            c.description?.toLowerCase().includes(q)
        );
    });

    const txConfig = selectedCourse
        ? getTransmissionConfig(selectedCourse.vehicle_category)
        : null;

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl font-bold text-slate-900">Available Courses</h2>
                    <p className="text-sm text-slate-500">
                        Explore driving courses offered by FirstGear and apply directly.
                    </p>
                </div>

                <div className="relative w-full sm:w-72">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search courses..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                </div>
            </div>

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {successMsg && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{successMsg}</span>
                </div>
            )}

            {loading ? (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                    Loading courses...
                </div>
            ) : filtered.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                    No active courses available right now.
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filtered.map((course) => {
                        const activeEnr = getActiveEnrollment(course.id);

                        return (
                            <div
                                key={course.id}
                                className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
                            >
                                <span className="w-fit rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
                                    {course.vehicle_category}
                                </span>
                                <h3 className="mt-2.5 text-base font-bold text-slate-900">
                                    {course.title}
                                </h3>
                                <p className="mt-2 flex-1 text-sm text-slate-600">
                                    {course.description ||
                                        "Structured driving program with certified instructors."}
                                </p>

                                <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                                    <div className="flex items-center gap-1.5">
                                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                                        <span>{course.theory_hours}h theory</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <BookOpen className="h-3.5 w-3.5 text-slate-400" />
                                        <span>{course.practical_hours}h prac.</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                        <span>{course.total_sessions} sess.</span>
                                    </div>
                                </div>

                                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                                    <div className="flex items-center gap-0.5 text-lg font-bold text-slate-900">
                                        <IndianRupee className="h-4 w-4 text-slate-600" />
                                        <span>
                                            {Number(course.fee || 0).toLocaleString("en-IN")}
                                        </span>
                                    </div>

                                    {activeEnr ? (
                                        <span
                                            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${activeEnr.status === "Approved"
                                                ? "bg-emerald-50 text-emerald-700"
                                                : "bg-amber-50 text-amber-700"
                                                }`}
                                        >
                                            {activeEnr.status === "Approved" ? "Enrolled" : "Pending"}
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => openEnrollModal(course)}
                                            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
                                        >
                                            Enroll Now
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Enroll Modal */}
            {selectedCourse && txConfig && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h3 className="text-base font-bold text-slate-900">
                                    Enroll in Course
                                </h3>
                                <p className="text-xs text-slate-500">
                                    {selectedCourse.title} — ₹
                                    {Number(selectedCourse.fee || 0).toLocaleString("en-IN")}
                                </p>
                            </div>
                            <button
                                onClick={() => setSelectedCourse(null)}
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

                        <form onSubmit={handleEnrollSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-700">
                                        Transmission
                                    </label>
                                    <select
                                        disabled={txConfig.disabled}
                                        value={form.transmission}
                                        onChange={(e) =>
                                            setForm({ ...form, transmission: e.target.value })
                                        }
                                        className={`w-full rounded-lg border px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                                            txConfig.disabled
                                                ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500"
                                                : "border-slate-200 bg-white text-slate-900"
                                        }`}
                                    >
                                        {txConfig.disabled ? (
                                            <option value={txConfig.value}>{txConfig.label}</option>
                                        ) : (
                                            <>
                                                <option value="Manual">Manual</option>
                                                <option value="Automatic">Automatic</option>
                                            </>
                                        )}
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
                                    onClick={() => setSelectedCourse(null)}
                                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                                >
                                    {submitting ? "Submitting..." : "Confirm Enrollment"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CoursesCatalog;