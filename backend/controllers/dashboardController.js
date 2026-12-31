import db from '../config/database.js';

// ==========================================
// PROVIDER DASHBOARD STATISTICS
// ==========================================
export const getProviderDashboard = async (req, res) => {
    try {
        const providerId = req.user.id;

        // SERVICES STATISTICS
        const [serviceStats] = await db.execute(
            `SELECT
                COUNT(*) AS total_services,
                SUM(status = 'approved') AS approved_services,
                SUM(status = 'pending') AS pending_services,
                SUM(status = 'rejected') AS rejected_services
             FROM services
             WHERE provider_id = ?`,
            [providerId]
        );

        // BOOKING STATISTICS
        const [bookingStats] = await db.execute(
            `SELECT
                COUNT(*) AS total_bookings,
                SUM(b.status = 'pending') AS pending_bookings,
                SUM(b.status = 'confirmed') AS confirmed_bookings,
                SUM(b.status = 'rejected') AS rejected_bookings,
                SUM(b.status = 'completed') AS completed_bookings,
                SUM(b.status = 'cancelled') AS cancelled_bookings
             FROM bookings b
             JOIN services s ON b.service_id = s.id
             WHERE s.provider_id = ?`,
            [providerId]
        );

        // REVIEW STATISTICS
        const [reviewStats] = await db.execute(
            `SELECT
                COUNT(r.id) AS total_reviews,
                COALESCE(ROUND(AVG(r.rating), 1), 0) AS average_rating
             FROM reviews r
             JOIN services s ON r.service_id = s.id
             WHERE s.provider_id = ?`,
            [providerId]
        );

        return res.json({
            success: true,
            dashboard: {
                services: serviceStats[0],
                bookings: bookingStats[0],
                reviews: reviewStats[0]
            }
        });

    } catch (error) {
        console.error('Provider dashboard:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not retrieve dashboard statistics.'
        });
    }
};