
import express from 'express';

import {
    getMyNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification
} from '../controllers/notificationController.js';

import {
    authenticateToken
} from '../middleware/authMiddleware.js';

const router = express.Router();

// All notification routes require login
router.use(authenticateToken);

// Get notifications
router.get('/', getMyNotifications);

// Mark all as read
router.patch('/read-all', markAllNotificationsAsRead);

// Mark one as read
router.patch('/:id/read', markNotificationAsRead);

// Delete notification
router.delete('/:id', deleteNotification);

export default router;
