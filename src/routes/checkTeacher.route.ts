import express from 'express';
import dbService from '../services/dbService';
const router = express.Router();

router.get('/check/:socketId', async (req, res) => {
    try {
        const id=req.params.socketId;
        const teacher = await dbService.getTeacher();
        // If no teacher record exists in DB, return true (teacher slot is available)
        const available = (teacher == null);
        if(available){
            return res.status(200).json({ Teacher: available });
        }
        if(teacher?.socketId===id){
            return res.status(200).json({ Teacher: true });
        }
        return res.status(200).json({ Teacher: false });
    } catch (err) {
        console.error('Error checking teacher from DB', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
