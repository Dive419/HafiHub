import db from '../config/database.js';

// CREATE NOTIFICATION
export const createNotification = async ({
    user_id,
    type,
    title,
    message,
    related_booking_id = null
}) => {
    try {
        if (!user_id || !type || !title || !message) {
            throw new Error('Missing notification information.');
        }

        const [result] = await db.execute(
            `INSERT INTO notifications
            (user_id, type, title, message, related_booking_id)
            VALUES (?, ?, ?, ?, ?)`,
            [
                user_id,
                type,
                title,
                message,
                related_booking_id
            ]
        );

        return result.insertId;

    } catch (error) {
        console.error('Notification creation failed:', error.message);
        throw error;
    }
};