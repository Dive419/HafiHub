
import db from '../config/database.js';

// ==========================================
// 1. CUSTOMER: CREATE BOOKING
// ==========================================
export const createBooking = async (req, res) => {
    let connection;

    try {
        const {
            service_id,
            booking_date,
            location,
            notes
        } = req.body;

        const customerId = req.user.id;

        if (
            !service_id ||
            !booking_date ||
            typeof location !== 'string' ||
            !location.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'Service, booking date and location are required.'
            });
        }

        const serviceId = Number(service_id);

        if (!Number.isInteger(serviceId) || serviceId < 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid service ID.'
            });
        }

        if (
            typeof booking_date !== 'string' ||
            !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(booking_date)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Use YYYY-MM-DD HH:MM:SS for booking date.'
            });
        }

        const date = new Date(booking_date.replace(' ', 'T'));

        if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
            return res.status(400).json({
                success: false,
                message: 'Booking date must be a valid future date.'
            });
        }

        const [services] = await db.execute(
            `SELECT id, provider_id, title
             FROM services
             WHERE id = ? AND status = 'approved'`,
            [serviceId]
        );

        if (services.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Service not found or not available.'
            });
        }

        const service = services[0];

        if (Number(service.provider_id) === Number(customerId)) {
            return res.status(403).json({
                success: false,
                message: 'You cannot book your own service.'
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [result] = await connection.execute(
            `INSERT INTO bookings
             (customer_id, service_id, booking_date, location, notes)
             VALUES (?, ?, ?, ?, ?)`,
            [
                customerId,
                serviceId,
                booking_date,
                location.trim(),
                typeof notes === 'string' ? notes.trim() || null : null
            ]
        );

        const bookingId = result.insertId;

        await connection.execute(
            `INSERT INTO notifications
             (user_id, type, title, message, related_booking_id)
             VALUES (?, ?, ?, ?, ?)`,
            [
                service.provider_id,
                'new_booking',
                'New Booking Received',
                `You have received a new booking for ${service.title}.`,
                bookingId
            ]
        );

        await connection.commit();

        return res.status(201).json({
            success: true,
            message: 'Booking created successfully.',
            booking_id: bookingId
        });

    } catch (error) {
        if (connection) await connection.rollback();

        console.error('Create booking:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not create booking.'
        });

    } finally {
        if (connection) connection.release();
    }
};


// ==========================================
// 2. CUSTOMER: VIEW MY BOOKINGS
// ==========================================
export const getMyBookings = async (req, res) => {
    try {
        const [bookings] = await db.execute(
            `SELECT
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
                u.full_name AS provider_name,
                u.phone AS provider_phone
             FROM bookings b
             JOIN services s ON b.service_id = s.id
             JOIN users u ON s.provider_id = u.id
             WHERE b.customer_id = ?
             ORDER BY b.created_at DESC`,
            [req.user.id]
        );

        return res.json({
            success: true,
            count: bookings.length,
            bookings
        });

    } catch (error) {
        console.error('Get customer bookings:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not retrieve bookings.'
        });
    }
};


// ==========================================
// 3. PROVIDER: VIEW RECEIVED BOOKINGS
// ==========================================
export const getProviderBookings = async (req, res) => {
    try {
        const [bookings] = await db.execute(
            `SELECT
                b.id,
                b.customer_id,
                b.service_id,
                b.booking_date,
                b.location,
                b.notes,
                b.status,
                b.created_at,
                s.title AS service_title,
                s.price,
                u.full_name AS customer_name,
                u.phone AS customer_phone
             FROM bookings b
             JOIN services s ON b.service_id = s.id
             JOIN users u ON b.customer_id = u.id
             WHERE s.provider_id = ?
             ORDER BY b.created_at DESC`,
            [req.user.id]
        );

        return res.json({
            success: true,
            count: bookings.length,
            bookings
        });

    } catch (error) {
        console.error('Get provider bookings:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not retrieve provider bookings.'
        });
    }
};


// ==========================================
// 4. PROVIDER: UPDATE BOOKING STATUS
// ==========================================
export const updateBookingStatus = async (req, res) => {
    let connection;

    try {
        const providerId = req.user.id;
        const bookingId = Number(req.params.id);
        const { status } = req.body;

        if (!Number.isInteger(bookingId) || bookingId < 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid booking ID.'
            });
        }

        if (!['confirmed', 'rejected', 'completed'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid booking status.'
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [bookings] = await connection.execute(
            `SELECT
                b.id,
                b.customer_id,
                b.status,
                s.title AS service_title
             FROM bookings b
             JOIN services s ON b.service_id = s.id
             WHERE b.id = ? AND s.provider_id = ?
             FOR UPDATE`,
            [bookingId, providerId]
        );

        if (bookings.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: 'Booking not found.'
            });
        }

        const booking = bookings[0];

        const validTransitions = {
            pending: ['confirmed', 'rejected'],
            confirmed: ['completed']
        };

        if (
            !validTransitions[booking.status] ||
            !validTransitions[booking.status].includes(status)
        ) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: `Cannot change booking from ${booking.status} to ${status}.`
            });
        }

        await connection.execute(
            `UPDATE bookings SET status = ? WHERE id = ?`,
            [status, bookingId]
        );

        const notificationMessages = {
            confirmed: {
                title: 'Booking Confirmed',
                message: `Your booking for ${booking.service_title} has been confirmed.`
            },
            rejected: {
                title: 'Booking Rejected',
                message: `Your booking for ${booking.service_title} has been rejected.`
            },
            completed: {
                title: 'Service Completed',
                message: `Your booking for ${booking.service_title} has been completed.`
            }
        };

        await connection.execute(
            `INSERT INTO notifications
             (user_id, type, title, message, related_booking_id)
             VALUES (?, ?, ?, ?, ?)`,
            [
                booking.customer_id,
                `booking_${status}`,
                notificationMessages[status].title,
                notificationMessages[status].message,
                bookingId
            ]
        );

        await connection.commit();

        return res.json({
            success: true,
            message: `Booking ${status} successfully.`,
            booking_id: bookingId,
            status
        });

    } catch (error) {
        if (connection) await connection.rollback();

        console.error('Update booking status:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not update booking status.'
        });

    } finally {
        if (connection) connection.release();
    }
};


// ==========================================
// 5. CUSTOMER: CANCEL BOOKING
// ==========================================
export const cancelBooking = async (req, res) => {
    let connection;

    try {
        const customerId = req.user.id;
        const bookingId = Number(req.params.id);

        if (!Number.isInteger(bookingId) || bookingId < 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid booking ID.'
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [bookings] = await connection.execute(
            `SELECT b.id, b.status, s.title, s.provider_id
             FROM bookings b
             JOIN services s ON s.id = b.service_id
             WHERE b.id = ? AND b.customer_id = ?
             FOR UPDATE`,
            [bookingId, customerId]
        );

        if (bookings.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: 'Booking not found.'
            });
        }

        const booking = bookings[0];

        if (booking.status !== 'pending') {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: 'Only pending bookings can be cancelled.'
            });
        }

        await connection.execute(
            `UPDATE bookings
             SET status = 'cancelled'
             WHERE id = ?`,
            [bookingId]
        );

        await connection.execute(
            `INSERT INTO notifications
             (user_id, type, title, message, related_booking_id)
             VALUES (?, ?, ?, ?, ?)`,
            [
                booking.provider_id,
                'booking_cancelled',
                'Booking Cancelled',
                `A customer cancelled the booking for ${booking.title}.`,
                bookingId
            ]
        );

        await connection.commit();

        return res.json({
            success: true,
            message: 'Booking cancelled successfully.',
            booking_id: bookingId,
            status: 'cancelled'
        });

    } catch (error) {
        if (connection) await connection.rollback();

        console.error('Cancel booking:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not cancel booking.'
        });

    } finally {
        if (connection) connection.release();
    }
};


// ==========================================
// 6. VIEW SINGLE BOOKING DETAILS
// ==========================================
export const getBookingById = async (req, res) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const bookingId = Number(req.params.id);

        if (!Number.isInteger(bookingId) || bookingId < 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid booking ID.'
            });
        }

        let sql = `
            SELECT
                b.id,
                b.customer_id,
                b.service_id,
                b.booking_date,
                b.location,
                b.notes,
                b.status,
                b.created_at,
                s.title AS service_title,
                s.description AS service_description,
                s.price,
                s.price_type,
                c.name AS category_name,
                customer.full_name AS customer_name,
                customer.phone AS customer_phone,
                provider.id AS provider_id,
                provider.full_name AS provider_name,
                provider.phone AS provider_phone,
                p.business_name
            FROM bookings b
            JOIN services s ON s.id = b.service_id
            JOIN categories c ON c.id = s.category_id
            JOIN users customer ON customer.id = b.customer_id
            JOIN users provider ON provider.id = s.provider_id
            LEFT JOIN provider_profiles p ON p.user_id = provider.id
            WHERE b.id = ?
        `;

        const params = [bookingId];

        if (userRole === 'customer') {
            sql += ' AND b.customer_id = ?';
            params.push(userId);
        } else if (userRole === 'provider') {
            sql += ' AND s.provider_id = ?';
            params.push(userId);
        } else if (userRole !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized.'
            });
        }

        sql += ' LIMIT 1';

        const [bookings] = await db.execute(sql, params);

        if (bookings.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found.'
            });
        }

        return res.json({
            success: true,
            booking: bookings[0]
        });

    } catch (error) {
        console.error('Get booking details:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not retrieve booking details.'
        });
    }
};
