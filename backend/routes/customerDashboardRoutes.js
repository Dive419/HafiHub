
import db from '../config/database.js';

// ==========================================
// CUSTOMER DASHBOARD
// ==========================================
export const getCustomerDashboard = async (req, res) => {
    try {
        const customerId = req.user.id;

        // 1. GET BOOKING STATISTICS
        const [statsResult] = await db.execute(
            `
            SELECT
                COUNT(*) AS total_bookings,
                SUM(status = 'pending') AS pending_bookings,
                SUM(status = 'confirmed') AS confirmed_bookings,
                SUM(status = 'completed') AS completed_bookings,
                SUM(status = 'rejected') AS rejected_bookings,
                SUM(status = 'cancelled') AS cancelled_bookings
            FROM bookings
            WHERE customer_id = ?
            `,
            [customerId]
        );

        const stats = statsResult[0];

        // 2. GET RECENT BOOKINGS
        const [recentBookings] = await db.execute(
            `
            SELECT
                b.id,
                b.service_id,
                b.booking_date,
                b.location,
                b.notes,
                b.status,
                b.created_at,
                s.title AS service_title,
                s.price,
                s.price_type,
                u.full_name AS provider_name
            FROM bookings b
            INNER JOIN services s
                ON b.service_id = s.id
            INNER JOIN users u
                ON s.provider_id = u.id
            WHERE b.customer_id = ?
            ORDER BY b.created_at DESC
            LIMIT 5
            `,
            [customerId]
        );

        // 3. SEND RESPONSE
        res.status(200).json({
            success: true,
            message: 'Customer dashboard loaded successfully.',

            stats: {
                total_bookings: Number(stats.total_bookings || 0),
                pending_bookings: Number(stats.pending_bookings || 0),
                confirmed_bookings: Number(stats.confirmed_bookings || 0),
                completed_bookings: Number(stats.completed_bookings || 0),
                rejected_bookings: Number(stats.rejected_bookings || 0),
                cancelled_bookings: Number(stats.cancelled_bookings || 0)
            },

            recentBookings
        });

    } catch (error) {
        console.error('Customer dashboard error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to load customer dashboard.'
        });
    }
};
