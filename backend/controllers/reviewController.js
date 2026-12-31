import db from '../config/database.js';

// CREATE REVIEW
export const createReview = async (req, res) => {
    try {
        const { booking_id, rating, comment } = req.body;

        const bookingId = Number(booking_id);
        const reviewRating = Number(rating);

        // Validate booking ID
        if (!Number.isInteger(bookingId) || bookingId < 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid booking ID.'
            });
        }

        // Validate rating
        if (!Number.isInteger(reviewRating) ||
            reviewRating < 1 || reviewRating > 5) {
            return res.status(400).json({
                success: false,
                message: 'Rating must be between 1 and 5.'
            });
        }

        const reviewComment =
            typeof comment === 'string' ? comment.trim() : null;

        // Check whether booking belongs to this customer
        const [bookings] = await db.execute(
            `SELECT id, service_id, status
             FROM bookings
             WHERE id = ? AND customer_id = ?`,
            [bookingId, req.user.id]
        );

        if (bookings.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found.'
            });
        }

        const booking = bookings[0];

        // Only completed bookings can be reviewed
        if (booking.status !== 'completed') {
            return res.status(400).json({
                success: false,
                message: 'You can only review completed bookings.'
            });
        }

        // Save review
        const [result] = await db.execute(
            `INSERT INTO reviews
             (booking_id, customer_id, service_id, rating, comment)
             VALUES (?, ?, ?, ?, ?)`,
            [
                bookingId,
                req.user.id,
                booking.service_id,
                reviewRating,
                reviewComment
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Review submitted successfully.',
            review_id: result.insertId
        });

    } catch (error) {
        console.error('Create review:', error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'You have already reviewed this booking.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Could not submit review.'
        });
    }
};


// GET REVIEWS FOR A SERVICE
export const getServiceReviews = async (req, res) => {
    try {
        const serviceId = Number(req.params.serviceId);

        if (!Number.isInteger(serviceId) || serviceId < 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid service ID.'
            });
        }

        const [reviews] = await db.execute(
            `SELECT
                r.id,
                r.booking_id,
                r.rating,
                r.comment,
                r.created_at,
                u.full_name AS customer_name
             FROM reviews r
             JOIN users u ON u.id = r.customer_id
             WHERE r.service_id = ?
             ORDER BY r.created_at DESC`,
            [serviceId]
        );

        const [summary] = await db.execute(
            `SELECT
                COUNT(*) AS total_reviews,
                ROUND(AVG(rating), 1) AS average_rating
             FROM reviews
             WHERE service_id = ?`,
            [serviceId]
        );

        return res.json({
            success: true,
            summary: summary[0],
            count: reviews.length,
            reviews
        });

    } catch (error) {
        console.error('Get reviews:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not retrieve reviews.'
        });
    }
};