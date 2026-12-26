import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';

import authRoutes from './src/modules/auth/auth.routes.js';
import userRoutes from './src/modules/users/users.routes.js';
import courseRoutes from './src/modules/courses/courses.routes.js';
import vehicleRoutes from './src/modules/vehicles/vehicles.routes.js';
import enrollmentRoutes from './src/modules/enrollments/enrollments.routes.js';
import lessonRoutes from './src/modules/lessons/lessons.routes.js';

import { errorHandler } from './src/middlewares/error.middleware.js';
import { sendError } from './src/utils/response.js';

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Driving School API is running.' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/lessons', lessonRoutes);


// 404 handler
app.use((req, res) => {
  sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
});

// Global error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});