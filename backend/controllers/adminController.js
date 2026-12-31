
import db from '../config/database.js';

// GET PENDING SERVICES
export const getPendingServices = async (req, res) => {
    try {
        const [services] = await db.execute(`
            SELECT
                s.id,
                s.title,
                s.description,
                s.price,
                s.price_type,
                s.province,
                s.district,
                s.created_at,
                c.name AS category_name,
                u.full_name AS provider_name,
                u.email AS provider_email,
                p.business_name
            FROM services s
            JOIN categories c ON s.category_id = c.id
            JOIN users u ON s.provider_id = u.id
            JOIN provider_profiles p ON p.user_id = u.id
            WHERE s.status = 'pending'
            ORDER BY s.created_at ASC
        `);

        res.json({
            success: true,
            count: services.length,
            services
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: 'Could not retrieve pending services.'
        });
    }
};

// APPROVE OR REJECT SERVICE
export const updateServiceStatus = async (req, res) => {
    try {
        const serviceId = Number(req.params.id);
        const { status } = req.body;

        if (!Number.isInteger(serviceId) || serviceId < 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid service ID.'
            });
        }

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Status must be approved or rejected.'
            });
        }

        const [result] = await db.execute(
            `UPDATE services
             SET status = ?
             WHERE id = ? AND status = 'pending'`,
            [status, serviceId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Pending service not found.'
            });
        }

        res.json({
            success: true,
            message: `Service ${status} successfully.`
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: 'Could not update service status.'
        });
    }
};

// GET ADMIN PLATFORM STATISTICS
export const getAdminStatistics = async (req, res) => {
    try {
        const [userStats] = await db.execute(`
            SELECT
                COUNT(*) AS total_users,
                COALESCE(SUM(role = 'customer'), 0) AS total_customers,
                COALESCE(SUM(role = 'provider'), 0) AS total_providers,
                COALESCE(SUM(role = 'admin'), 0) AS total_admins,
                COALESCE(SUM(is_active = 1), 0) AS active_users
            FROM users
        `);

        const [serviceStats] = await db.execute(`
            SELECT
                COUNT(*) AS total_services,
                COALESCE(SUM(status = 'pending'), 0) AS pending_services,
                COALESCE(SUM(status = 'approved'), 0) AS approved_services,
                COALESCE(SUM(status = 'rejected'), 0) AS rejected_services
            FROM services
        `);

        const [bookingStats] = await db.execute(`
            SELECT
                COUNT(*) AS total_bookings,
                COALESCE(SUM(status = 'pending'), 0) AS pending_bookings,
                COALESCE(SUM(status = 'confirmed'), 0) AS confirmed_bookings,
                COALESCE(SUM(status = 'completed'), 0) AS completed_bookings,
                COALESCE(SUM(status = 'cancelled'), 0) AS cancelled_bookings,
                COALESCE(SUM(status = 'rejected'), 0) AS rejected_bookings
            FROM bookings
        `);

        const [reviewStats] = await db.execute(`
            SELECT
                COUNT(*) AS total_reviews,
                COALESCE(ROUND(AVG(rating), 1), 0) AS average_rating
            FROM reviews
        `);

        return res.json({
            success: true,
            statistics: {
                users: userStats[0],
                services: serviceStats[0],
                bookings: bookingStats[0],
                reviews: reviewStats[0]
            }
        });

    } catch (error) {
        console.error('Admin statistics error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not retrieve platform statistics.'
        });
    }
};
// GET ALL BOOKINGS
export const getAllBookings = async (req, res) => {
    try {
        const [bookings] = await db.execute(`
            SELECT
                b.id,
                b.booking_date,
                b.location,
                b.notes,
                b.status,
                b.created_at,

                s.title AS service_title,
                s.price,
                s.price_type,

                customer.full_name AS customer_name,
                customer.email AS customer_email,

                provider.full_name AS provider_name,
                provider.email AS provider_email

            FROM bookings b

            JOIN services s
                ON b.service_id = s.id

            JOIN users customer
                ON b.customer_id = customer.id

            JOIN users provider
                ON s.provider_id = provider.id

            ORDER BY b.created_at DESC
        `);

        return res.json({
            success: true,
            count: bookings.length,
            bookings
        });

    } catch (error) {
        console.error('Get all bookings error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not retrieve bookings.'
        });
    }
};
// GET ALL USERS
export const getAllUsers = async (req, res) => {
    try {
        const [users] = await db.execute(`
            SELECT
                id,
                full_name,
                email,
                phone,
                role,
                is_active,
                created_at
            FROM users
            ORDER BY created_at DESC
        `);

        return res.json({
            success: true,
            count: users.length,
            users
        });

    } catch (error) {
        console.error('Get all users error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not retrieve users.'
        });
    }
};
// UPDATE USER ACCOUNT STATUS
export const updateUserStatus = async (req, res) => {
    try {
        const userId = Number(req.params.id);
        const { is_active } = req.body;

        if (!Number.isInteger(userId) || userId < 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid user ID.'
            });
        }

        if (typeof is_active !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'is_active must be true or false.'
            });
        }

        // Admin ntashobora guhagarika konti ye bwite.
        if (userId === Number(req.user.id)) {
            return res.status(403).json({
                success: false,
                message: 'You cannot change your own account status.'
            });
        }

        const [existingUsers] = await db.execute(
            'SELECT id, role, is_active FROM users WHERE id = ?',
            [userId]
        );

        if (existingUsers.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found.'
            });
        }

        const targetUser = existingUsers[0];

        // Ntitwemera guhagarika admin wa nyuma ukora.
        if (targetUser.role === 'admin' &&
            Number(targetUser.is_active) === 1 &&
            is_active === false) {

            const [activeAdmins] = await db.execute(`
                SELECT COUNT(*) AS total
                FROM users
                WHERE role = 'admin' AND is_active = 1
            `);

            if (Number(activeAdmins[0].total) <= 1) {
                return res.status(400).json({
                    success: false,
                    message: 'You cannot deactivate the last active admin.'
                });
            }
        }

        await db.execute(
            'UPDATE users SET is_active = ? WHERE id = ?',
            [is_active ? 1 : 0, userId]
        );

        return res.json({
            success: true,
            message: is_active
                ? 'User account activated successfully.'
                : 'User account deactivated successfully.'
        });

    } catch (error) {
        console.error('Update user status error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not update user status.'
        });
    }
};
