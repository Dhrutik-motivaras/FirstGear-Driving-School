-- 1. Enum Types
CREATE TYPE user_role AS ENUM ('Admin', 'Staff', 'Instructor', 'Learner');
CREATE TYPE vehicle_type AS ENUM ('LMV_Manual', 'LMV_Automatic', 'Two_Wheeler', 'Heavy');
CREATE TYPE vehicle_status AS ENUM ('Available', 'Maintenance', 'In_Use');
CREATE TYPE enrollment_status AS ENUM ('Pending', 'Approved', 'Rejected', 'Completed');
CREATE TYPE payment_status AS ENUM ('Pending', 'Paid', 'Failed', 'Refunded');
CREATE TYPE payment_method AS ENUM ('Cash', 'UPI', 'Card', 'Bank_Transfer');
CREATE TYPE lesson_status AS ENUM ('Scheduled', 'Completed', 'Absent', 'Cancelled');

-- 2. Users (Auth & RBAC)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    phone VARCHAR(20),
    password_hash TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'Learner',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Courses / Learning Plans (Publicly browsable)
CREATE TABLE courses (
    id SERIAL PRIMARY KEY,
    title VARCHAR(120) NOT NULL,
    description TEXT,
    vehicle_category vehicle_type NOT NULL,
    theory_hours INT NOT NULL DEFAULT 0,
    practical_hours INT NOT NULL DEFAULT 0,
    total_sessions INT NOT NULL,
    fee NUMERIC(10, 2) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Vehicles
CREATE TABLE vehicles (
    id SERIAL PRIMARY KEY,
    registration_no VARCHAR(30) UNIQUE NOT NULL,
    model VARCHAR(100) NOT NULL,
    type vehicle_type NOT NULL,
    status vehicle_status NOT NULL DEFAULT 'Available',
    assigned_instructor_id INT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Enrollments / Learner Applications
CREATE TABLE enrollments (
    id SERIAL PRIMARY KEY,
    learner_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INT NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
    status enrollment_status NOT NULL DEFAULT 'Pending',
    approved_by INT REFERENCES users(id) ON DELETE SET NULL,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Payments
CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    enrollment_id INT NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    method payment_method NOT NULL DEFAULT 'UPI',
    status payment_status NOT NULL DEFAULT 'Paid',
    transaction_ref VARCHAR(100),
    recorded_by INT REFERENCES users(id) ON DELETE SET NULL,
    paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Lessons / Scheduling & Attendance
CREATE TABLE lessons (
    id SERIAL PRIMARY KEY,
    enrollment_id INT NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    instructor_id INT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    vehicle_id INT REFERENCES vehicles(id) ON DELETE SET NULL,
    lesson_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status lesson_status NOT NULL DEFAULT 'Scheduled',
    instructor_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CHECK (end_time > start_time)
);

-- Helpful Indexes for faster lookups
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_enrollments_learner ON enrollments(learner_id);
CREATE INDEX idx_lessons_instructor_date ON lessons(instructor_id, lesson_date);
CREATE INDEX idx_lessons_date ON lessons(lesson_date);