
import express from 'express';

import {
    createService,
    getServices,
    getMyServices,
    getProviderProfile
} from '../controllers/serviceController.js';

import {
    authenticateToken,
    authorizeRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

// Public: View approved services
router.get('/', getServices);

// PUBLIC PROVIDER PROFILE
router.get('/provider/:id', getProviderProfile);
// Provider: Create a service
router.post(
    '/',
    authenticateToken,
    authorizeRoles('provider'),
    createService
);

// Provider: View their own services
router.get(
    '/my-services',
    authenticateToken,
    authorizeRoles('provider'),
    getMyServices
);

export default router;
