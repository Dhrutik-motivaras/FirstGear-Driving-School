import React, { useEffect, useState } from "react";
import { Users, UserCog, ShieldCheck, Activity } from "lucide-react";
import StatCard from "../../components/common/StatCard";
import { apiRequest } from "../../services/api";

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    total_learners: 0,
    total_instructors: 0,
    total_staff: 0,
    active_users: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await apiRequest("/users/dashboard-stats");
        if (res?.data?.stats) {
          setStats(res.data.stats);
        }
      } catch (err) {
        setError(err.message || "Failed to load dashboard stats.");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Learners"
          value={loading ? "—" : stats.total_learners}
          subtitle="Registered learner accounts"
          icon={Users}
        />
        <StatCard
          title="Instructors"
          value={loading ? "—" : stats.total_instructors}
          subtitle="Active driving instructors"
          icon={UserCog}
        />
        <StatCard
          title="Staff Members"
          value={loading ? "—" : stats.total_staff}
          subtitle="Office & management staff"
          icon={ShieldCheck}
        />
        <StatCard
          title="Active Users"
          value={loading ? "—" : stats.active_users}
          subtitle="Accounts currently enabled"
          icon={Activity}
        />
      </div>

      {/* Main Panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Recent Activity & Pending Actions
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Live user metrics are synced from PostgreSQL. Connect enrollments, lessons, and payments here as those modules are added.
        </p>
      </div>
    </div>
  );
};

export default AdminDashboard;