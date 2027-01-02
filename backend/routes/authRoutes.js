import express from 'express';
import { body, validationResult } from 'express-validator';
import rateLimit from 'express-rate-limit';

import {
    register,
    login,
    updateProfile,
    changePassword,
    getCurrentUser,
    updateBusinessProfile
} from '../controllers/authController.js';

import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// VALIDATION MIDDLEWARE
const validateRequest = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array().map(error => ({
                field: error.path,
                message: error.msg
            }))
        });
    }

    next();
};

// LOGIN RATE LIMIT
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many login attempts. Please try again later.'
    }
});

// REGISTER RATE LIMIT
const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many registration attempts. Try again later.'
    }
});

// REGISTER
router.post(
    '/register',
    registerLimiter,
    [
        body('full_name')
            .trim()
            .isLength({ min: 2, max: 100 })
            .withMessage('Name must be between 2 and 100 characters.'),

        body('email')
            .trim()
            .isEmail()
            .normalizeEmail()
            .withMessage('Enter a valid email.'),

        body('password')
            .isLength({ min: 8, max: 72 })
            .withMessage('Password must be between 8 and 72 characters.'),

        body('role')
            .optional()
            .isIn(['customer', 'provider'])
            .withMessage('Invalid role.')
    ],
    validateRequest,
    register
);

// LOGIN
router.post(
    '/login',
    loginLimiter,
    [
        body('email')
            .trim()
            .isEmail()
            .normalizeEmail()
            .withMessage('Enter a valid email.'),

        body('password')
            .notEmpty()
            .withMessage('Password is required.')
    ],
    validateRequest,
    login
);

// GET CURRENT USER
router.get('/me', protect, getCurrentUser);

// CHANGE PASSWORD
router.put(
    '/change-password',
    protect,
    [
        body('current_password')
            .notEmpty()
            .withMessage('Current password is required.'),

        body('new_password')
            .isLength({ min: 8, max: 72 })
            .withMessage('New password must be between 8 and 72 characters.')
    ],
    validateRequest,
    changePassword
);

// UPDATE BUSINESS PROFILE
router.put(
    '/business-profile',
    protect,
    [
        body('business_name')
            .trim()
            .isLength({ min: 2, max: 150 })
            .withMessage('Business name must be between 2 and 150 characters.')
    ],
    validateRequest,
    updateBusinessProfile
);

export default router;