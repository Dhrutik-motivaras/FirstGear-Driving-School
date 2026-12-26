
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/auth/Login";
import LearnerRegistration from "./pages/auth/LearnerRegistration";
import CourseList from "./pages/courses/CourseList";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default route */}
        <Route path="/" element={<Navigate to="/courses" replace />} />

        {/* Authentication */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<LearnerRegistration />} />

        {/* Course Management */}
        <Route path="/courses" element={<CourseList />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
