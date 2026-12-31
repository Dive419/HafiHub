
import express from 'express';

import {
    getProviderDashboard
} from '../controllers/dashboardController.js';

import {
    getCustomerDashboard
} from '../controllers/customerDashboardController.js';

import {
    authenticateToken,
    authorizeRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

// ==========================================
// PROVIDER DASHBOARD
// ==========================================
router.get(
    '/provider',
    authenticateToken,
    authorizeRoles('provider'),
    getProviderDashboard
);

// ==========================================
// CUSTOMER DASHBOARD
// ==========================================
router.get(
    '/customer',
    authenticateToken,
    authorizeRoles('customer'),
    getCustomerDashboard
);

export default router;
