import db from '../config/database.js';

export const getCustomerDashboard = async (req, res) => {
    try {
        const customerId = req.user.id;

        // BOOKING STATISTICS
        const [bookingStats] = await db.execute(
            `SELECT
                COUNT(*) AS total_bookings,
                COALESCE(SUM(status = 'pending'), 0) AS pending_bookings,
                COALESCE(SUM(status = 'confirmed'), 0) AS confirmed_bookings,
                COALESCE(SUM(status = 'rejected'), 0) AS rejected_bookings,
                COALESCE(SUM(status = 'completed'), 0) AS completed_bookings,
                COALESCE(SUM(status = 'cancelled'), 0) AS cancelled_bookings
             FROM bookings
             WHERE customer_id = ?`,
            [customerId]
        );

        // REVIEW STATISTICS
        const [reviewStats] = await db.execute(
            `SELECT
                COUNT(*) AS total_reviews,
                COALESCE(ROUND(AVG(rating), 1), 0) AS average_rating
             FROM reviews
             WHERE customer_id = ?`,
            [customerId]
        );

        // RECENT BOOKINGS
        const [recentBookings] = await db.execute(
            `SELECT
                b.id,
                b.booking_date,
                b.location,
                b.status,
                s.title AS service_title,
                s.price,
                u.full_name AS provider_name
             FROM bookings b
             JOIN services s ON b.service_id = s.id
             JOIN users u ON s.provider_id = u.id
             WHERE b.customer_id = ?
             ORDER BY b.created_at DESC
             LIMIT 5`,
            [customerId]
        );

        return res.json({
            success: true,
            dashboard: {
                bookings: bookingStats[0],
                reviews: reviewStats[0],
                recent_bookings: recentBookings
            }
        });

    } catch (error) {
        console.error('Customer dashboard error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not retrieve customer dashboard.'
        });
    }
};