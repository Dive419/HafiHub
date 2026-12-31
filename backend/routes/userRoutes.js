
import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';

import { protect } from '../middleware/authMiddleware.js';
import { uploadProfilePicture } from '../controllers/userController.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDirectory = path.resolve(
    __dirname,
    '../uploads/profiles'
);

// Create upload folder if it does not exist
fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedTypes = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
};

const storage = multer.diskStorage({
    destination: (req, file, callback) => {
        callback(null, uploadDirectory);
    },

    filename: (req, file, callback) => {
        const extension = allowedTypes[file.mimetype];

        callback(null, `${randomUUID()}${extension}`);
    }
});

const fileFilter = (req, file, callback) => {
    if (!allowedTypes[file.mimetype]) {
        return callback(
            new Error('Only JPG, PNG and WEBP images are allowed.')
        );
    }

    callback(null, true);
};

const upload = multer({
    storage,
    fileFilter,
   limits: {
    fileSize: 200 * 1024 * 1024
}
});

router.use(protect);

router.post(
    '/profile-picture',
    upload.single('profile_picture'),
    uploadProfilePicture
);

export default router;
