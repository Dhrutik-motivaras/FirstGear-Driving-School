import {
  LayoutDashboard,
  Users,
  Car,
  Calendar,
  BookOpen,
  CreditCard,
  ClipboardCheck,
  Settings,
  FileText,
  UserCheck,
} from "lucide-react";

export const NAV_ITEMS_BY_ROLE = {
  learner: [
    {
      label: "Dashboard",
      path: "/learner/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "My Courses",
      path: "/learner/courses",
      icon: BookOpen,
    },
    {
      label: "Schedule & Lessons",
      path: "/learner/lessons",
      icon: Calendar,
    },
    {
      label: "Payments & Fees",
      path: "/learner/payments",
      icon: CreditCard,
    },
    {
      label: "Profile & Docs",
      path: "/learner/profile",
      icon: FileText,
    },
  ],

  instructor: [
    {
      label: "Dashboard",
      path: "/instructor/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "My Schedule",
      path: "/instructor/schedule",
      icon: Calendar,
    },
    {
      label: "Assigned Learners",
      path: "/instructor/learners",
      icon: Users,
    },
    {
      label: "Attendance & Logs",
      path: "/instructor/attendance",
      icon: ClipboardCheck,
    },
    {
      label: "Assigned Vehicle",
      path: "/instructor/vehicle",
      icon: Car,
    },
  ],

  admin: [
    {
      label: "Dashboard",
      path: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "Users & Staff",
      path: "/admin/users",
      icon: Users,
    },
    {
      label: "Enrollments",
      path: "/admin/enrollments",
      icon: UserCheck,
    },
    {
      label: "Courses",
      path: "/admin/courses",
      icon: BookOpen,
    },
    {
      label: "Vehicles / Fleet",
      path: "/admin/vehicles",
      icon: Car,
    },
    {
      label: "Lessons & Slots",
      path: "/admin/lessons",
      icon: Calendar,
    },
    {
      label: "Payments",
      path: "/admin/payments",
      icon: CreditCard,
    },
    {
      label: "Settings",
      path: "/admin/settings",
      icon: Settings,
    },
  ],
};

// Optional helper if you treat "staff" the same as "admin" or a subset
export const getNavItemsForRole = (role) => {
  const normalizedRole = role?.toLowerCase();
  if (normalizedRole === "staff") return NAV_ITEMS_BY_ROLE.admin;
  return NAV_ITEMS_BY_ROLE[normalizedRole] || [];
};