import express from 'express';

import {
    getContacts,
    sendMessage,
    getConversation,
    markMessagesAsRead,
    getUnreadCount
} from '../controllers/messageController.js';

import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/contacts', getContacts);

router.get('/unread-count', getUnreadCount);

router.post('/send', sendMessage);

router.get('/:userId', getConversation);

router.put('/:userId/read', markMessagesAsRead);

export default router;