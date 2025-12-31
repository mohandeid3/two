const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const sequelize = new Sequelize({ dialect: 'sqlite', storage: 'planner.sqlite', logging: false });

// تعريف قاعدة البيانات
const Task = sequelize.define('Task', {
    text: DataTypes.STRING,
    completed: { type: DataTypes.BOOLEAN, defaultValue: false },
    day: DataTypes.STRING,
    weekInMonth: DataTypes.INTEGER,
    month: DataTypes.INTEGER,
    year: DataTypes.INTEGER
});

sequelize.sync();

app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use(bodyParser.urlencoded({ extended: true }));

const monthsNames = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

// 1. صفحة الشهور
app.get('/', (req, res) => {
    res.render('months', { monthsNames });
});

// 2. صفحة الأسابيع
app.get('/month/:mId', async (req, res) => {
    const mId = parseInt(req.params.mId);
    let weeksStats = [];
    for (let w = 1; w <= 5; w++) {
        const total = await Task.count({ where: { month: mId, weekInMonth: w } });
        const done = await Task.count({ where: { month: mId, weekInMonth: w, completed: true } });
        weeksStats.push({ id: w, progress: total > 0 ? Math.round((done / total) * 100) : 0 });
    }
    res.render('weeks', { mId, mName: monthsNames[mId], weeksStats });
});

// 3. صفحة المهام مع التواريخ
app.get('/month/:mId/week/:wId', async (req, res) => {
    const { mId, wId } = req.params;
    const year = 2025; 
    const daysNames = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    
    const tasks = await Task.findAll({ where: { month: mId, weekInMonth: wId } });

    // حساب التواريخ لكل يوم في الأسبوع
    let startDayOffset = (parseInt(wId) - 1) * 7;
    let daysWithDates = daysNames.map((name, index) => {
        let date = new Date(year, mId, 1 + startDayOffset + index);
        return {
            name: name,
            formattedDate: `${date.getDate()}/${date.getMonth() + 1}`
        };
    });

    res.render('tasks', { mId, wId, mName: monthsNames[mId], daysWithDates, tasks });
});

// إضافة مهمة
app.post('/add', async (req, res) => {
    await Task.create({ ...req.body, year: 2025 });
    res.redirect(`/month/${req.body.month}/week/${req.body.weekInMonth}`);
});

// تغيير حالة المهمة
app.post('/toggle/:id', async (req, res) => {
    const task = await Task.findByPk(req.params.id);
    task.completed = !task.completed;
    await task.save();
    res.redirect(`/month/${task.month}/week/${task.weekInMonth}`);
});

app.listen(3000, () => console.log("الموقع يعمل على http://localhost:3000"));