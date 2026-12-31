
import express from 'express';

import {
    getPendingServices,
    updateServiceStatus,
    getAdminStatistics,
    getAllBookings,
    getAllUsers,
    updateUserStatus
} from '../controllers/adminController.js';

import {
    authenticateToken,
    authorizeRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

// ADMIN AUTHENTICATION
router.use(
    authenticateToken,
    authorizeRoles('admin')
);

// SERVICES
router.get('/services/pending', getPendingServices);

router.patch(
    '/services/:id/status',
    updateServiceStatus
);

// STATISTICS
router.get('/statistics', getAdminStatistics);

// USERS
router.get('/users', getAllUsers);

router.patch(
    '/users/:id/status',
    updateUserStatus
);

// BOOKINGS
router.get('/bookings', getAllBookings);

export default router;
