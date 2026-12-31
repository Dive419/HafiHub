
import db from '../config/database.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Generate JWT token
const generateToken = (user) => {
    return jwt.sign(
        {
            id: user.id,
            role: user.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || '1d'
        }
    );
};

// REGISTER USER
export const register = async (req, res) => {
    try {
        const {
            full_name,
            email,
            phone,
            password,
            role,
            business_name
        } = req.body;

        if (!full_name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Full name, email and password are required.'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must contain at least 8 characters.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedName = full_name.trim();

        if (!normalizedName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid name and email.'
            });
        }

        const userRole = role || 'customer';

        if (!['customer', 'provider'].includes(userRole)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid account role.'
            });
        }

        if (userRole === 'provider' && !business_name?.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Business name is required for providers.'
            });
        }

        const [existingUsers] = await db.execute(
            'SELECT id FROM users WHERE email = ?',
            [normalizedEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Email already registered.'
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();

            const [result] = await connection.execute(
                `INSERT INTO users
                (full_name, email, phone, password_hash, role)
                VALUES (?, ?, ?, ?, ?)`,
                [
                    normalizedName,
                    normalizedEmail,
                    phone?.trim() || null,
                    passwordHash,
                    userRole
                ]
            );

            if (userRole === 'provider') {
                await connection.execute(
                    `INSERT INTO provider_profiles
                    (user_id, business_name)
                    VALUES (?, ?)`,
                    [result.insertId, business_name.trim()]
                );
            }

            await connection.commit();

            const user = {
                id: result.insertId,
                full_name: normalizedName,
                email: normalizedEmail,
                role: userRole
            };

            const token = generateToken(user);

            return res.status(201).json({
                success: true,
                message: 'HafiHub account created successfully.',
                token,
                user
            });

        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }

    } catch (error) {
        console.error('Registration error:', error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Email or phone number already registered.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Unable to create account.'
        });
    }
};

// LOGIN USER
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const [users] = await db.execute(
            `SELECT id, full_name, email, password_hash, role, is_active
             FROM users
             WHERE email = ?
             LIMIT 1`,
            [normalizedEmail]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        const user = users[0];

        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: 'This account is inactive.'
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        const safeUser = {
            id: user.id,
            full_name: user.full_name,
            email: user.email,
            role: user.role
        };

        const token = generateToken(safeUser);

        return res.json({
            success: true,
            message: 'Login successful.',
            token,
            user: safeUser
        });

    } catch (error) {
        console.error('Login error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to login.'
        });
    }
};
// UPDATE USER PROFILE
export const updateProfile = async (req, res) => {
    let connection;

    try {
        const { full_name, phone, business_name } = req.body;
        const userId = req.user.id;

        if (!full_name || !full_name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Full name is required.'
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [users] = await connection.execute(
            `SELECT id, full_name, email, phone, role
             FROM users
             WHERE id = ?
             LIMIT 1`,
            [userId]
        );

        if (users.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: 'User account not found.'
            });
        }

        const currentUser = users[0];

        const updatedPhone = phone === undefined
            ? currentUser.phone
            : (phone?.trim() || null);

        await connection.execute(
            `UPDATE users
             SET full_name = ?, phone = ?
             WHERE id = ?`,
            [full_name.trim(), updatedPhone, userId]
        );

        if (
            currentUser.role === 'provider' &&
            business_name !== undefined
        ) {
            if (!business_name.trim()) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: 'Business name cannot be empty.'
                });
            }

            await connection.execute(
                `UPDATE provider_profiles
                 SET business_name = ?
                 WHERE user_id = ?`,
                [business_name.trim(), userId]
            );
        }

        const [updatedUsers] = await connection.execute(
            `SELECT
                u.id,
                u.full_name,
                u.email,
                u.phone,
                u.role,
                p.business_name
             FROM users u
             LEFT JOIN provider_profiles p
                ON p.user_id = u.id
             WHERE u.id = ?
             LIMIT 1`,
            [userId]
        );

        await connection.commit();

        return res.json({
            success: true,
            message: 'Profile updated successfully.',
            user: updatedUsers[0]
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error('Profile update error:', error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Phone number is already registered.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Unable to update profile.'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};
// CHANGE PASSWORD
export const changePassword = async (req, res) => {
    try {
        const { current_password, new_password } = req.body;
        const userId = req.user.id;

        if (!current_password || !new_password) {
            return res.status(400).json({
                success: false,
                message: 'Current password and new password are required.'
            });
        }

        if (new_password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'New password must contain at least 8 characters.'
            });
        }

        const [users] = await db.execute(
            `SELECT password_hash
             FROM users
             WHERE id = ?
             LIMIT 1`,
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found.'
            });
        }

        const passwordMatch = await bcrypt.compare(
            current_password,
            users[0].password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect.'
            });
        }

        const samePassword = await bcrypt.compare(
            new_password,
            users[0].password_hash
        );

        if (samePassword) {
            return res.status(400).json({
                success: false,
                message: 'Choose a different new password.'
            });
        }

        const newPasswordHash = await bcrypt.hash(new_password, 12);

        await db.execute(
            `UPDATE users
             SET password_hash = ?
             WHERE id = ?`,
            [newPasswordHash, userId]
        );

        return res.json({
            success: true,
            message: 'Password changed successfully.'
        });

    } catch (error) {
        console.error('Change password error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to change password.'
        });
    }
};
// GET CURRENT USER PROFILE
export const getCurrentUser = async (req, res) => {
    try {
        const [users] = await db.execute(
            `SELECT
                u.id,
                u.full_name,
                u.email,
                u.phone,
                u.role,
                p.business_name
             FROM users u
             LEFT JOIN provider_profiles p
                ON p.user_id = u.id
             WHERE u.id = ?
             LIMIT 1`,
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found.'
            });
        }

        return res.json({
            success: true,
            user: users[0]
        });

    } catch (error) {
        console.error('Get profile error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to load profile.'
        });
    }
};
// UPDATE PROVIDER BUSINESS PROFILE
export const updateBusinessProfile = async (req, res) => {
    try {
        if (req.user.role !== 'provider') {
            return res.status(403).json({
                success: false,
                message: 'Only providers can update business profiles.'
            });
        }

        const {
            business_name,
            description,
            province,
            district,
            sector,
            address
        } = req.body;

        if (!business_name || !business_name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Business name is required.'
            });
        }

        const [result] = await db.execute(
            `UPDATE provider_profiles
             SET business_name = ?,
                 description = ?,
                 province = ?,
                 district = ?,
                 sector = ?,
                 address = ?
             WHERE user_id = ?`,
            [
                business_name.trim(),
                description?.trim() || null,
                province?.trim() || null,
                district?.trim() || null,
                sector?.trim() || null,
                address?.trim() || null,
                req.user.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Provider profile not found.'
            });
        }

        const [profiles] = await db.execute(
            `SELECT
                business_name,
                description,
                province,
                district,
                sector,
                address,
                is_verified
             FROM provider_profiles
             WHERE user_id = ?
             LIMIT 1`,
            [req.user.id]
        );

        return res.json({
            success: true,
            message: 'Business profile updated successfully.',
            business: profiles[0]
        });

    } catch (error) {
        console.error('Business profile update error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to update business profile.'
        });
    }
};
