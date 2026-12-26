import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Auth Pages
import Login from "./pages/auth/Login";
import LearnerRegistration from "./pages/auth/LearnerRegistration";
import ForgotPassword from "./pages/auth/ForgotPassword";

// Layout & Route Guards
import ProtectedRoute from "./components/layout/ProtectedRoute";
import DashboardLayout from "./components/layout/DashboardLayout";

// Dashboard Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import UsersManagement from "./pages/admin/UsersManagement";
import VehiclesManagement from "./pages/admin/VehiclesManagement";
import CoursesManagement from "./pages/admin/CoursesManagement";
import EnrollmentsManagement from "./pages/admin/EnrollmentsManagement";
import LessonsManagement from "./pages/admin/LessonsManagement";

import CoursesCatalog from "./pages/learner/CoursesCatalog";
import MyEnrollments from "./pages/learner/MyEnrollments";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default route */}
        {/* <Route path="/" element={<Navigate to="/courses" replace />} /> */}

        {/* Public Authentication Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<LearnerRegistration />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Public Course Browsing */}
        {/* <Route path="/courses" element={<CourseList />} /> */}
        <Route path="/login" element={<Login />} />

        {/* Admin / Staff Routes */}
        <Route element={<ProtectedRoute allowedRoles={["admin", "staff"]} />}>
          <Route element={<DashboardLayout title="Admin Portal" />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<UsersManagement />} />
            <Route path="/admin/courses" element={<CoursesManagement />} />
            <Route path="/admin/vehicles" element={<VehiclesManagement />} />
            <Route path="/admin/enrollments" element={<EnrollmentsManagement />} />
            <Route path="/admin/lessons" element={<LessonsManagement />} />
            {/* Drop future admin pages here as you add them to navConfig.js */}
          </Route>
        </Route>

        {/* Instructor Routes */}
        <Route element={<ProtectedRoute allowedRoles={["instructor"]} />}>
          <Route element={<DashboardLayout title="Instructor Portal" />}>
            <Route
              path="/instructor/dashboard"
              element={<div>Instructor Dashboard</div>}
            />
            <Route path="/instructor/vehicle" element={<VehiclesManagement />} />
            <Route path="/instructor/lessons" element={<LessonsManagement />} />
          </Route>
        </Route>

        {/* Learner Routes */}
        <Route element={<ProtectedRoute allowedRoles={["learner"]} />}>
          <Route element={<DashboardLayout title="Learner Portal" />}>
            <Route path="/learner/dashboard" element={<div>Learner Dashboard</div>} />
            <Route path="/learner/courses" element={<CoursesCatalog />} />
            <Route path="/learner/enrollments" element={<MyEnrollments />} />
            <Route path="/learner/lessons" element={<LessonsManagement />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;