
import express from 'express';

import {
    createBooking,
    getMyBookings,
    getProviderBookings,
    updateBookingStatus,
    getBookingById,
    cancelBooking
} from '../controllers/bookingController.js';

import {
    authenticateToken,
    authorizeRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

// CUSTOMER: Create a booking
router.post(
    '/',
    authenticateToken,
    authorizeRoles('customer'),
    createBooking
);

// CUSTOMER: View own bookings
router.get(
    '/my-bookings',
    authenticateToken,
    authorizeRoles('customer'),
    getMyBookings
);

// PROVIDER: View received bookings
router.get(
    '/provider',
    authenticateToken,
    authorizeRoles('provider'),
    getProviderBookings
);

// CUSTOMER: Cancel booking
router.patch(
    '/:id/cancel',
    authenticateToken,
    authorizeRoles('customer'),
    cancelBooking
);

// PROVIDER: Update booking status
router.patch(
    '/:id/status',
    authenticateToken,
    authorizeRoles('provider'),
    updateBookingStatus
);

// CUSTOMER, PROVIDER OR ADMIN: View booking details
router.get(
    '/:id',
    authenticateToken,
    getBookingById
);

export default router;
