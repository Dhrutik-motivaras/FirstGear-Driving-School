
import { useState } from "react";
import { initialCourses } from "../../data/courses";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  BookOpen,
  Search,
  Plus,
  Pencil,
  Trash2,
  IndianRupee,
  Clock,
  CheckCircle,
  XCircle,
} from "lucide-react";

function CourseList() {
  const [courses, setCourses] = useState(initialCourses);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Search and filter courses
  const filteredCourses = courses.filter((course) => {
    const matchesSearch =
      course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.code.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      categoryFilter === "all" ||
      course.category === categoryFilter;

    const matchesStatus =
      statusFilter === "all" ||
      course.status === statusFilter;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Dashboard statistics
  const totalCourses = courses.length;

  const activeCourses = courses.filter(
    (course) => course.status === "Active"
  ).length;

  const inactiveCourses = courses.filter(
    (course) => course.status === "Inactive"
  ).length;

  // Delete course
  const handleDelete = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this course?"
    );

    if (confirmed) {
      setCourses((prev) =>
        prev.filter((course) => course.id !== id)
      );
    }
  };

  // Change course status
  const handleStatusChange = (id) => {
    setCourses((prev) =>
      prev.map((course) =>
        course.id === id
          ? {
              ...course,
              status:
                course.status === "Active"
                  ? "Inactive"
                  : "Active",
            }
          : course
      )
    );
  };

  return (
    <div className="space-y-6 p-6">

      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Course Management
          </h1>

          <p className="text-sm text-muted-foreground">
            Manage driving courses, fees and availability.
          </p>
        </div>

        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add New Course
        </Button>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Total Courses
            </CardTitle>
            <BookOpen className="h-5 w-5 text-blue-600" />
          </CardHeader>

          <CardContent>
            <div className="text-2xl font-bold">
              {totalCourses}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Active Courses
            </CardTitle>
            <CheckCircle className="h-5 w-5 text-green-600" />
          </CardHeader>

          <CardContent>
            <div className="text-2xl font-bold">
              {activeCourses}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Inactive Courses
            </CardTitle>
            <XCircle className="h-5 w-5 text-red-600" />
          </CardHeader>

          <CardContent>
            <div className="text-2xl font-bold">
              {inactiveCourses}
            </div>
          </CardContent>
        </Card>

      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid gap-3 md:grid-cols-3">

            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

              <Input
                placeholder="Search by course name or code..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Select
              value={categoryFilter}
              onValueChange={setCategoryFilter}
            >
              <SelectTrigger>
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="Two Wheeler">Two Wheeler</SelectItem>
                <SelectItem value="Four Wheeler">Four Wheeler</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={setStatusFilter}
            >
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>

          </div>
        </CardContent>
      </Card>

      {/* Course Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Courses ({filteredCourses.length})</CardTitle>
        </CardHeader>

        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">

              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="p-3">Course</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Duration</th>
                  <th className="p-3">Fees</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredCourses.map((course) => (
                  <tr
                    key={course.id}
                    className="border-b last:border-0 hover:bg-muted/40"
                  >

                    <td className="p-3">
                      <div className="font-medium">
                        {course.name}
                      </div>

                      <div className="text-xs text-muted-foreground">
                        {course.code}
                      </div>
                    </td>

                    <td className="p-3">
                      {course.category}
                    </td>

                    <td className="p-3">
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        {course.duration} Days
                      </div>
                    </td>

                    <td className="p-3">
                      <div className="flex items-center gap-1">
                        <IndianRupee className="h-4 w-4" />
                        {course.fees.toLocaleString("en-IN")}
                      </div>
                    </td>

                    <td className="p-3">
                      <Badge
                        variant={
                          course.status === "Active"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {course.status}
                      </Badge>
                    </td>

                    <td className="p-3">
                      <div className="flex justify-end gap-2">

                        <Button
                          size="icon"
                          variant="outline"
                          title="Edit course"
                          onClick={() =>
                            alert("Edit functionality coming next.")
                          }
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>

                        <Button
                          size="icon"
                          variant="outline"
                          title="Change status"
                          onClick={() =>
                            handleStatusChange(course.id)
                          }
                        >
                          <CheckCircle className="h-4 w-4" />
                        </Button>

                        <Button
                          size="icon"
                          variant="destructive"
                          title="Delete course"
                          onClick={() => handleDelete(course.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>

                      </div>
                    </td>

                  </tr>
                ))}

                {filteredCourses.length === 0 && (
                  <tr>
                    <td
                      colSpan="6"
                      className="p-8 text-center text-muted-foreground"
                    >
                      No courses found.
                    </td>
                  </tr>
                )}

              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

    </div>
  );
}

export default CourseList;
