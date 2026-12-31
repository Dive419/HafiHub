import express from 'express';

import {
    createReview,
    getServiceReviews
} from '../controllers/reviewController.js';

import {
    authenticateToken,
    authorizeRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

// CUSTOMER: Submit a review
router.post(
    '/',
    authenticateToken,
    authorizeRoles('customer'),
    createReview
);

// PUBLIC: Get reviews for a service
router.get(
    '/service/:serviceId',
    getServiceReviews
);

export default router;