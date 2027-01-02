
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import db from './config/database.js';

import messageRoutes from './routes/messageRoutes.js';
import authRoutes from './routes/authRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import userRoutes from './routes/userRoutes.js';

dotenv.config();

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// MIDDLEWARE
app.use(cors({
    origin: [
        'http://localhost:5500',
        'http://127.0.0.1:5500',
        'http://localhost',
        'http://127.0.0.1',
        'https://hafihub-online.onrender.com'
    ],
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// SERVE UPLOADED FILES
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// HOME
app.get('/', (req, res) => {
    res.json({
        success: true,
        name: 'HafiHub API',
        version: '1.0.0',
        message: 'Welcome to HafiHub!'
    });
});

// HEALTH CHECK
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'HafiHub server is running!'
    });
});

// DATABASE CHECK
app.get('/api/db-status', async (req, res) => {
    let connection;

    try {
        connection = await db.getConnection();
        await connection.ping();

        res.json({
            success: true,
            message: 'MySQL connected successfully!'
        });

    } catch (error) {
        console.error('Database error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Database connection failed.'
        });

    } finally {
        if (connection) connection.release();
    }
});

// API ROUTES
app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/users', userRoutes);
app.use(
    '/uploads',
    express.static(path.join(__dirname, 'uploads'))
);

// 404 HANDLER
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'API endpoint not found.'
    });
});

// ERROR HANDLER
app.use((err, req, res, next) => {
    console.error('Server error:', err.message);

    res.status(500).json({
        success: false,
        message: 'Internal server error.'
    });
});

// START SERVER
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`HafiHub API running on http://localhost:${PORT}`);
});
