
import db from '../config/database.js';

// GET MY NOTIFICATIONS
export const getMyNotifications = async (req, res) => {
    try {
        const userId = req.user.id;

        const [notifications] = await db.execute(
            `SELECT *
             FROM notifications
             WHERE user_id = ?
             ORDER BY created_at DESC`,
            [userId]
        );

        res.json({
            success: true,
            notifications
        });

    } catch (error) {
        console.error('Get notifications error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to load notifications.'
        });
    }
};

// MARK ONE AS READ
export const markNotificationAsRead = async (req, res) => {
    try {
        const userId = req.user.id;
        const notificationId = req.params.id;

        const [result] = await db.execute(
            `UPDATE notifications
             SET is_read = 1
             WHERE id = ? AND user_id = ?`,
            [notificationId, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found.'
            });
        }

        res.json({
            success: true,
            message: 'Notification marked as read.'
        });

    } catch (error) {
        console.error('Mark read error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to update notification.'
        });
    }
};

// MARK ALL AS READ
export const markAllNotificationsAsRead = async (req, res) => {
    try {
        const userId = req.user.id;

        await db.execute(
            `UPDATE notifications
             SET is_read = 1
             WHERE user_id = ?`,
            [userId]
        );

        res.json({
            success: true,
            message: 'All notifications marked as read.'
        });

    } catch (error) {
        console.error('Mark all read error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to update notifications.'
        });
    }
};

// DELETE NOTIFICATION
export const deleteNotification = async (req, res) => {
    try {
        const userId = req.user.id;
        const notificationId = req.params.id;

        const [result] = await db.execute(
            `DELETE FROM notifications
             WHERE id = ? AND user_id = ?`,
            [notificationId, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found.'
            });
        }

        res.json({
            success: true,
            message: 'Notification deleted successfully.'
        });

    } catch (error) {
        console.error('Delete notification error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to delete notification.'
        });
    }
};
