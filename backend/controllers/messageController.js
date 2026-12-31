import db from '../config/database.js';

// ======================================
// 1. GET ALL USERS (CONTACTS)
// ======================================

export const getContacts = async (req, res) => {
    try {
        const currentUserId = req.user.id;

        const [users] = await db.execute(
            `SELECT
                u.id,
                u.full_name,
                u.email,
                u.role,

                (
                    SELECT m.message
                    FROM messages m
                    WHERE
                        (m.sender_id = u.id AND m.receiver_id = ?)
                        OR
                        (m.sender_id = ? AND m.receiver_id = u.id)
                    ORDER BY m.created_at DESC, m.id DESC
                    LIMIT 1
                ) AS last_message,

                (
                    SELECT COUNT(*)
                    FROM messages m
                    WHERE m.sender_id = u.id
                    AND m.receiver_id = ?
                    AND m.is_read = 0
                ) AS unread_count

            FROM users u
            WHERE u.id != ?
            AND u.is_active = 1
            ORDER BY u.full_name ASC`,
            [
                currentUserId,
                currentUserId,
                currentUserId,
                currentUserId
            ]
        );

        res.status(200).json({
            success: true,
            users
        });

    } catch (error) {
        console.error('Get contacts error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to load contacts.'
        });
    }
};


// ======================================
// 2. SEND MESSAGE
// ======================================

export const sendMessage = async (req, res) => {
    try {
        const senderId = req.user.id;
        const { receiver_id, message } = req.body;

        if (!receiver_id || !message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Receiver and message are required.'
            });
        }

        if (Number(receiver_id) === senderId) {
            return res.status(400).json({
                success: false,
                message: 'You cannot message yourself.'
            });
        }

        const [users] = await db.execute(
            `SELECT id FROM users
             WHERE id = ? AND is_active = 1
             LIMIT 1`,
            [receiver_id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Receiver not found.'
            });
        }

        const [result] = await db.execute(
            `INSERT INTO messages
             (sender_id, receiver_id, message)
             VALUES (?, ?, ?)`,
            [senderId, receiver_id, message.trim()]
        );

        const [newMessage] = await db.execute(
            `SELECT
                id,
                sender_id,
                receiver_id,
                message,
                is_read,
                created_at
             FROM messages
             WHERE id = ?`,
            [result.insertId]
        );

        res.status(201).json({
            success: true,
            message: 'Message sent successfully.',
            data: newMessage[0]
        });

    } catch (error) {
        console.error('Send message error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to send message.'
        });
    }
};


// ======================================
// 3. GET CONVERSATION
// ======================================

export const getConversation = async (req, res) => {
    try {
        const currentUserId = req.user.id;
        const otherUserId = Number(req.params.userId);

        if (!Number.isInteger(otherUserId) || otherUserId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid user ID.'
            });
        }

        const [users] = await db.execute(
            `SELECT id, full_name, role
             FROM users
             WHERE id = ? AND is_active = 1
             LIMIT 1`,
            [otherUserId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found.'
            });
        }

        const [messages] = await db.execute(
            `SELECT
                id,
                sender_id,
                receiver_id,
                message,
                is_read,
                created_at
             FROM messages
             WHERE
                (sender_id = ? AND receiver_id = ?)
                OR
                (sender_id = ? AND receiver_id = ?)
             ORDER BY created_at ASC, id ASC`,
            [
                currentUserId,
                otherUserId,
                otherUserId,
                currentUserId
            ]
        );

        res.status(200).json({
            success: true,
            contact: users[0],
            messages
        });

    } catch (error) {
        console.error('Get conversation error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to load conversation.'
        });
    }
};


// ======================================
// 4. MARK MESSAGES AS READ
// ======================================

export const markMessagesAsRead = async (req, res) => {
    try {
        const currentUserId = req.user.id;
        const senderId = Number(req.params.userId);

        if (!Number.isInteger(senderId) || senderId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid user ID.'
            });
        }

        const [result] = await db.execute(
            `UPDATE messages
             SET is_read = 1
             WHERE sender_id = ?
             AND receiver_id = ?
             AND is_read = 0`,
            [senderId, currentUserId]
        );

        res.status(200).json({
            success: true,
            message: 'Messages marked as read.',
            updated: result.affectedRows
        });

    } catch (error) {
        console.error('Mark messages error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to update messages.'
        });
    }
};


// ======================================
// 5. GET TOTAL UNREAD MESSAGES
// ======================================

export const getUnreadCount = async (req, res) => {
    try {
        const userId = req.user.id;

        const [result] = await db.execute(
            `SELECT COUNT(*) AS unread_count
             FROM messages
             WHERE receiver_id = ?
             AND is_read = 0`,
            [userId]
        );

        res.status(200).json({
            success: true,
            unread_count: result[0].unread_count
        });

    } catch (error) {
        console.error('Unread count error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to get unread messages.'
        });
    }
};