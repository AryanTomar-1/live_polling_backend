import express from 'express';
import dbService from '../services/dbService';
const router = express.Router();

router.get('/list', async (req, res) => {
    try {
        const students = await dbService.getStudents();
        // Map DB fields (studentId) to API response shape expected by frontend
        const payload = students.map((s) => ({ id: s.studentId, name: s.name, socketId: s.socketId }));
        return res.status(200).json({ students: payload });
    } catch (err) {
        console.error('Error fetching students from DB, falling back to in-memory store', err);
        return res.status(500).json({ message: 'Error fetching students' });
    }
});

export default router;
