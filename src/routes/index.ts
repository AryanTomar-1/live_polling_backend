import {Application} from 'express';
import StudentRoute from './students.route';
import questionRoute from './questionHistory.route';
import checkTeacherRoute from './checkTeacher.route';

const routes = (app: Application) => {
    app.use('/students', StudentRoute);
    app.use('/questions',questionRoute);
    app.use('/teacher',checkTeacherRoute);
};

export default routes;