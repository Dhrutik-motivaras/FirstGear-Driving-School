# FirstGear Driving School Management System

A full-stack driving school management platform built for the **Odoo x Flux Hackathon** to streamline learner registrations, course enrollments, fleet management, instructor assignments, and real-time lesson scheduling.

---

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, Lucide Icons
- **Backend:** Node.js, Express.js (ES Modules)
- **Database:** PostgreSQL (`pg`)
- **Authentication:** JWT & Role-Based Access Control (RBAC) with phone-based login and OTP verification

---

## Key Features

- **Role-Based Dashboards & Access Control:** Dedicated workflows and sidebar navigation for `Admin`, `Staff`, `Instructor`, and `Learner`.
- **Phone-Based Auth & OTP Verification:** Learner registration validates Indian driving eligibility age (16+ for gearless scooters, 18+ for four-wheelers and geared vehicles), creates pending enrollments, and verifies via OTP inside a PostgreSQL transaction.
- **Courses Management:** Supports `LMV_Manual`, `LMV_Automatic`, `Two_Wheeler`, and `Heavy` categories with theory/practical hours, total sessions, and fee tracking.
- **Smart Fleet Management:** Track vehicles (`Available`, `In_Use`, `Maintenance`, `Retired`), assign instructors, and filter by category or status.
- **Real-Time Auto-Sync Vehicle Availability:** Vehicles automatically switch to `In_Use` during an active `Scheduled` lesson (IST) and automatically return to `Available` once the scheduled time slot ends—no manual toggling required.
- **Conflict-Free Lesson Scheduling:** Prevents instructor and vehicle double-booking on overlapping time slots and supports both `LMV_Manual` and `LMV_Automatic` compatibility for LMV courses.
- **Attendance & Instructor Notes:** Instructors can view assigned learners, mark sessions (`Scheduled`, `Completed`, `Absent`, `Cancelled`), and log progress notes.

---

## Environment Variables

### Backend (`backend/.env`)
```env
PORT=5000
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/firstgear_db
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### Frontend (`frontend/.env`)
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## Local Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/Dhrutik-motivaras/FirstGear-Driving-School.git
   cd FirstGear-Driving-School
   ```

2. **Database setup**
   - Create a PostgreSQL database (e.g., `firstgear_db`).
   - Run your consolidated schema and seed SQL scripts in pgAdmin or `psql`.

3. **Run the backend**
   ```bash
   cd backend
   npm install
   npm run dev
   ```

4. **Run the frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## API Endpoints

All protected routes expect an `Authorization: Bearer <token>` header. Responses follow a consistent format via `sendSuccess` and `sendError`.

### Auth (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a learner, create pending enrollment, and generate OTP |
| `POST` | `/api/auth/verify-otp` | Public | Verify learner phone OTP |
| `POST` | `/api/auth/login` | Public | Authenticate user with phone number & password |

### Users (`/api/users`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/users` | Admin / Staff | List users (supports `?role=Instructor` and search filters) |
| `GET` | `/api/users/:id` | Admin / Staff | Get single user details |

### Courses (`/api/courses`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/courses` | Public / Auth | List available driving courses |
| `POST` | `/api/courses` | Admin | Create a new course |
| `PUT` | `/api/courses/:id` | Admin | Update course details |

### Enrollments (`/api/enrollments`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/enrollments` | Admin / Staff / Learner | List enrollments (supports `?status=Approved`) |
| `PATCH` | `/api/enrollments/:id/status` | Admin / Staff | Approve or update enrollment status |

### Vehicles (`/api/vehicles`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/vehicles` | Auth | List vehicles (auto-syncs `In_Use`/`Available` by IST time). Supports `?type=`, `?status=`, `?search=`. Instructors see assigned or `Available` vehicles. |
| `GET` | `/api/vehicles/:id` | Auth | Get single vehicle by ID (auto-syncs status) |
| `POST` | `/api/vehicles` | Admin | Add a new vehicle (`LMV_Manual`, `LMV_Automatic`, `Two_Wheeler`, `Heavy`) |
| `PUT` | `/api/vehicles/:id` | Admin | Update vehicle details and instructor assignment |
| `PATCH` | `/api/vehicles/:id/status` | Admin / Staff | Manually update operational status (`Available`, `In_Use`, `Maintenance`, `Retired`) |

### Lessons (`/api/lessons`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/lessons` | Auth | List role-scoped lessons. Supports `?status=`, `?lesson_date=`, `?instructor_id=`, `?enrollment_id=`, `?search=`. |
| `GET` | `/api/lessons/my-learners` | Instructor | Get unique list of assigned learners with session counts and next lesson date |
| `GET` | `/api/lessons/:id` | Auth | Get single lesson by ID |
| `POST` | `/api/lessons` | Admin / Staff | Schedule a new lesson (validates enrollment, vehicle compatibility, and time-slot overlaps) |
| `PUT` | `/api/lessons/:id` | Admin / Staff | Reschedule/update date, time, instructor, vehicle, status, or notes |
| `PATCH` | `/api/lessons/:id/status` | Admin / Staff / Instructor | Update lesson status (`Scheduled`, `Completed`, `Absent`, `Cancelled`) or instructor notes |

---

## Database Enums

- **`vehicle_type`:** `LMV_Manual`, `LMV_Automatic`, `Two_Wheeler`, `Heavy`
- **`vehicle_status`:** `Available`, `In_Use`, `Maintenance`, `Retired`
- **`lesson_status`:** `Scheduled`, `Completed`, `Absent`, `Cancelled`
