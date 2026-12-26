import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './src/modules/auth/auth.routes.js';
import userRoutes from './src/modules/users/users.routes.js';
import { errorHandler } from './src/middlewares/error.middleware.js';
import { sendError } from './src/utils/response.js';

dotenv.config();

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