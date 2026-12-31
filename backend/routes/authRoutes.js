
import express from 'express';
import { body, validationResult } from 'express-validator';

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

// Validation middleware
const validateRequest = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array()
        });
    }

    next();
};

// REGISTER
router.post(
    '/register',
    [
        body('full_name')
            .trim()
            .notEmpty()
            .withMessage('Full name is required.'),

        body('email')
            .trim()
            .isEmail()
            .withMessage('Enter a valid email.'),

        body('password')
            .isLength({ min: 8 })
            .withMessage('Password must have at least 8 characters.'),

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
    [
        body('email')
            .trim()
            .isEmail()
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
            .isLength({ min: 8 })
            .withMessage('New password must have at least 8 characters.')
    ],
    validateRequest,
    changePassword
);
// UPDATE PROVIDER BUSINESS PROFILE
router.put(
    '/business-profile',
    protect,
    [
        body('business_name')
            .trim()
            .notEmpty()
            .withMessage('Business name is required.')
    ],
    validateRequest,
    updateBusinessProfile
);
export default router;
