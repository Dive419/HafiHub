
import db from '../config/database.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const uploadProfilePicture = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: 'Please select a profile picture.'
        });
    }

    const profilePicture = `uploads/profiles/${req.file.filename}`;

    try {
        await db.execute(
            `UPDATE users
             SET profile_picture = ?
             WHERE id = ?`,
            [profilePicture, req.user.id]
        );

        return res.status(200).json({
            success: true,
            message: 'Profile picture updated successfully.',
            profile_picture: profilePicture
        });

    } catch (error) {
        // Remove the uploaded file if saving to database fails
        const filePath = path.resolve(
            __dirname,
            '../uploads/profiles',
            req.file.filename
        );

        await fs.unlink(filePath).catch(() => {});

        console.error('Profile picture upload error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not save profile picture.'
        });
    }
};
