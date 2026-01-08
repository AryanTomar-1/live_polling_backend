import express from 'express';
import dbService from '../services/dbService';
const router = express.Router();

// Return full poll history (all details) from DB; fallback to in-memory store
router.get('/all', async (req, res) => {
    try {
        const polls = await dbService.getAllPolls();
        return res.status(200).json({ history: polls });
    } catch (err) {
        console.error('Error fetching poll history from DB, falling back to in-memory', err);
        return res.status(500).json({ message: 'Error fetching poll history' });
    }
});

export default router;
