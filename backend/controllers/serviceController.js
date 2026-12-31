
import db from '../config/database.js';

// CREATE SERVICE
export const createService = async (req, res) => {
    try {
        const {
            category_id,
            title,
            description,
            price,
            price_type,
            province,
            district
        } = req.body;

        if (!category_id || !title || !description ||
            price === undefined || !province || !district) {
            return res.status(400).json({
                success: false,
                message: 'Please provide all required fields.'
            });
        }

        const parsedPrice = Number(price);
        const parsedCategory = Number(category_id);

        if (!Number.isInteger(parsedCategory) || parsedCategory < 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid category.'
            });
        }

        if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid service price.'
            });
        }

        const allowedPriceTypes = ['fixed', 'hourly', 'negotiable'];

        if (!allowedPriceTypes.includes(price_type || 'fixed')) {
            return res.status(400).json({
                success: false,
                message: 'Invalid price type.'
            });
        }

        const [profiles] = await db.execute(
            'SELECT id FROM provider_profiles WHERE user_id = ?',
            [req.user.id]
        );

        if (profiles.length === 0) {
            return res.status(403).json({
                success: false,
                message: 'Create your provider profile first.'
            });
        }

        const [categories] = await db.execute(
            'SELECT id FROM categories WHERE id = ?',
            [parsedCategory]
        );

        if (categories.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Category does not exist.'
            });
        }

        const [result] = await db.execute(
            `INSERT INTO services
            (provider_id, category_id, title, description,
             price, price_type, province, district, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
            [
                req.user.id,
                parsedCategory,
                title.trim(),
                description.trim(),
                parsedPrice,
                price_type || 'fixed',
                province.trim(),
                district.trim()
            ]
        );

        res.status(201).json({
            success: true,
            message: 'Service submitted for approval.',
            service_id: result.insertId
        });

    } catch (error) {
        console.error('Create service:', error.message);

        res.status(500).json({
            success: false,
            message: 'Could not create service.'
        });
    }
};

// GET APPROVED SERVICES
// GET AND SEARCH APPROVED SERVICES
export const getServices = async (req, res) => {
    try {
        const {
            category_id,
            province,
            district,
            search
        } = req.query;

        let sql = `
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

                p.business_name,
                p.is_verified,

                u.id AS provider_id,
                u.full_name AS provider_name

            FROM services s

            INNER JOIN categories c
                ON s.category_id = c.id

            INNER JOIN users u
                ON s.provider_id = u.id

            INNER JOIN provider_profiles p
                ON p.user_id = u.id

            WHERE s.status = 'approved'
              AND u.is_active = 1
        `;

        const params = [];

        // SEARCH KEYWORD
        if (search && search.trim()) {
            sql += `
                AND (
                    s.title LIKE ?
                    OR s.description LIKE ?
                    OR p.business_name LIKE ?
                    OR u.full_name LIKE ?
                    OR c.name LIKE ?
                )
            `;

            const keyword = `%${search.trim()}%`;

            params.push(
                keyword,
                keyword,
                keyword,
                keyword,
                keyword
            );
        }

        // FILTER CATEGORY
        if (category_id) {
            const categoryId = Number(category_id);

            if (!Number.isInteger(categoryId) || categoryId < 1) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid category ID.'
                });
            }

            sql += ' AND s.category_id = ?';
            params.push(categoryId);
        }

        // FILTER PROVINCE
        if (province && province.trim()) {
            sql += ' AND s.province LIKE ?';
            params.push(`%${province.trim()}%`);
        }

        // FILTER DISTRICT
        if (district && district.trim()) {
            sql += ' AND s.district LIKE ?';
            params.push(`%${district.trim()}%`);
        }

        sql += `
            ORDER BY s.created_at DESC
            LIMIT 100
        `;

        const [services] = await db.execute(sql, params);

        return res.json({
            success: true,
            count: services.length,
            services
        });

    } catch (error) {
        console.error('Search services error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not retrieve services.'
        });
    }
};

// GET PROVIDER'S OWN SERVICES
export const getMyServices = async (req, res) => {
    try {
        const [services] = await db.execute(
            `SELECT id, title, description, price, price_type,
             province, district, status, created_at
             FROM services
             WHERE provider_id = ?
             ORDER BY created_at DESC`,
            [req.user.id]
        );

        res.json({
            success: true,
            services
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: 'Could not retrieve your services.'
        });
    }
};

// GET PUBLIC PROVIDER PROFILE
export const getProviderProfile = async (req, res) => {
    try {
        const providerId = Number(req.params.id);

        if (!Number.isInteger(providerId) || providerId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid provider ID.'
            });
        }

        const [providers] = await db.execute(
            `SELECT
                u.id,
                u.full_name,
                u.email,
                u.phone,
                p.business_name,
                p.description,
                p.province,
                p.district,
                p.sector,
                p.address,
                p.is_verified,
                p.created_at
             FROM users u
             INNER JOIN provider_profiles p
                ON p.user_id = u.id
             WHERE u.id = ?
               AND u.role = 'provider'
               AND u.is_active = 1
             LIMIT 1`,
            [providerId]
        );

        if (providers.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Provider not found.'
            });
        }

        const [services] = await db.execute(
            `SELECT
                s.id,
                s.title,
                s.description,
                s.price,
                s.price_type,
                c.name AS category_name
             FROM services s
             LEFT JOIN categories c
                ON c.id = s.category_id
             WHERE s.provider_id = ?
               AND s.status = 'approved'
             ORDER BY s.created_at DESC`,
            [providerId]
        );

        const [reviews] = await db.execute(
            `SELECT
                r.rating,
                r.comment,
                r.created_at,
                u.full_name AS customer_name
             FROM reviews r
             INNER JOIN services s
                ON s.id = r.service_id
             INNER JOIN users u
                ON u.id = r.customer_id
             WHERE s.provider_id = ?
             ORDER BY r.created_at DESC
             LIMIT 10`,
            [providerId]
        );

        return res.json({
            success: true,
            provider: providers[0],
            services,
            reviews
        });

    } catch (error) {
        console.error('Public provider profile error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to load provider profile.'
        });
    }
};