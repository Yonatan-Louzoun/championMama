// ייבוא Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, set, onValue, get, child, push } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// --- הגדרות Firebase שלכם ---
const firebaseConfig = {
    apiKey: "AIzaSyAu1otxH9oPtqckv7wN6Jx-9ZmzH_JMlz0",
    authDomain: "championmama.firebaseapp.com",
    databaseURL: "https://championmama-default-rtdb.firebaseio.com",
    projectId: "championmama",
    storageBucket: "championmama.firebasestorage.app",
    messagingSenderId: "36734810206",
    appId: "1:36734810206:web:11c9af9970cb04fd741ccf",
    measurementId: "G-WG9CXWDWF7"
};

// אתחול
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// --- קבועים ---
const WEDNESDAY = 3;
const THURSDAY = 4;
const FRIDAY = 5;
const BI_WEEKLY_DAY = 2;

const catLabels = { 
    'cleaning': 'ניקיון', 'food': 'בישול', 'kids': 'ילדים', 'selfcare': 'לעצמי', 'errands': 'סידורים' 
};

// --- תבניות המשימות ---
const dailyTasksTemplate = [
    { text: 'שטיפת כלים', cat: 'cleaning', owner: 'chedva' },
    { text: 'סידור חפצים בבית', cat: 'cleaning', owner: 'chedva' },
    { text: 'כביסה (הכנסה ותלייה)', cat: 'cleaning', owner: 'chedva' },
    { text: 'קיפול כביסה', cat: 'cleaning', owner: 'chedva' },
    { text: 'סידור חדר הלל ישראל', cat: 'kids', owner: 'chedva' },
    { text: 'הכנת ארוחת ערב', cat: 'food', owner: 'chedva' },
    { text: 'החזרת כלים למקום', cat: 'cleaning', owner: 'yonatan' },
    { text: 'החזרת בגדים למקום', cat: 'cleaning', owner: 'yonatan' },
    { text: 'סידור חפצים במקלחת', cat: 'cleaning', owner: 'yonatan' },
    { text: 'סידור וניקוי מכונת קפה', cat: 'food', owner: 'yonatan' },
    { text: 'זריקת זבל', cat: 'errands', owner: 'yonatan' },
    { text: 'סידור ספרים', cat: 'cleaning', owner: 'yonatan' }
];

// State
let state = { viewDate: new Date(), calDate: new Date() };

// Helpers
const getWeekNumber = (d) => {
    const tempDate = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    tempDate.setUTCDate(tempDate.getUTCDate() + 4 - (tempDate.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(tempDate.getUTCFullYear(), 0, 1));
    return Math.ceil((((tempDate - yearStart) / 86400000) + 1) / 7);
};

const getDateKey = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

// --- יצירת משימות אוטומטית לענן ---
const generateTasksForDate = (date) => {
    let tasks = {}; 
    dailyTasksTemplate.forEach(t => {
        const id = "auto_" + Math.random().toString(36).substr(2, 9);
        tasks[id] = { ...t, done: false, timestamp: Date.now() };
    });
    const day = date.getDay();
    if (day === WEDNESDAY) tasks['wed_shop'] = { text: 'קניית מצרכים לשבת', cat: 'errands', owner: 'yonatan', done: false };
    if (day === THURSDAY) tasks['thu_cook'] = { text: 'בישולים לשבת', cat: 'food', owner: 'chedva', done: false };
    if (day === FRIDAY) {
        tasks['fri_prep'] = { text: 'הכנת הבית לשטיפה', cat: 'cleaning', owner: 'yonatan', done: false };
        tasks['fri_wash'] = { text: 'שטיפת הבית', cat: 'cleaning', owner: 'chedva', done: false };
        tasks['fri_cook'] = { text: 'בישולים לשבת', cat: 'food', owner: 'chedva', done: false };
    }
    if (day === BI_WEEKLY_DAY && getWeekNumber(date) % 2 === 0) {
        tasks['bi_sheets'] = { text: 'החלפת מצעים', cat: 'cleaning', owner: 'chedva', done: false };
    }
    return tasks;
};

// --- טעינה והאזנה לנתונים ---
const loadTasks = (date) => {
    const dateKey = getDateKey(date);
    const tasksRef = ref(db, 'tasks/' + dateKey);
    document.getElementById('loading-spinner').style.display = 'block';
    document.getElementById('task-list').innerHTML = '';

    onValue(tasksRef, (snapshot) => {
        document.getElementById('loading-spinner').style.display = 'none';
        document.getElementById('connection-status').style.opacity = '1';
        const data = snapshot.val();
        if (!data) {
            const newTasks = generateTasksForDate(date);
            set(ref(db, 'tasks/' + dateKey), newTasks);
        } else {
            renderTaskList(data);
        }
    });
};

// --- הצגת הרשימה ---
const renderTaskList = (tasksObj) => {
    const listEl = document.getElementById('task-list');
    listEl.innerHTML = '';
    const tasksArr = Object.entries(tasksObj).map(([key, val]) => ({ id: key, ...val }));
    
    tasksArr.sort((a, b) => (a.owner === 'chedva' ? -1 : 1));

    let doneCount = 0;
    if (tasksArr.length === 0) {
        document.getElementById('empty-state').style.display = 'block';
    } else {
        document.getElementById('empty-state').style.display = 'none';
        tasksArr.forEach(task => {
            if (task.done) doneCount++;
            const li = document.createElement('li');
            li.className = `task-item ${task.done ? 'done' : ''}`;
            let color = task.owner === 'chedva' ? 'var(--primary)' : 'var(--secondary)';
            let ownerLabel = task.owner === 'chedva' ? 'חדוה' : (task.owner === 'yonatan' ? 'יונתן' : 'כללי');

            li.innerHTML = `
                <div class="checkbox" style="${task.done ? '' : 'border-color:'+color+'; color:'+color}">
                    ${task.done ? '✓' : ''}
                </div>
                <div class="task-content">
                    <span class="task-text"><small style="color:${color}">● ${ownerLabel}</small> ${task.text}</span>
                    <span class="task-cat">${catLabels[task.cat] || 'כללי'}</span>
                </div>
                <button class="btn-delete">🗑️</button>
            `;

            li.addEventListener('click', (e) => {
                if (e.target.closest('.btn-delete')) return;
                set(ref(db, `tasks/${getDateKey(state.viewDate)}/${task.id}/done`), !task.done);
            });

            li.querySelector('.btn-delete').addEventListener('click', (e) => {
                e.stopPropagation();
                if(confirm('למחוק משימה זו?')) set(ref(db, `tasks/${getDateKey(state.viewDate)}/${task.id}`), null);
            });
            listEl.appendChild(li);
        });
    }
    const pct = tasksArr.length ? Math.round((doneCount / tasksArr.length) * 100) : 0;
    document.getElementById('progress-bar').style.width = pct + '%';
    document.getElementById('percent-text').innerText = pct + '%';
    document.getElementById('date-display').innerText = state.viewDate.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' });
};

// --- דשבורד: חישוב שבועי ---
const calculateWeeklyStats = async () => {
    let scores = { chedva: { done: 0, total: 0 }, yonatan: { done: 0, total: 0 } };
    for(let i=0; i<7; i++) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const snap = await get(ref(db, 'tasks/' + getDateKey(d)));
        const dayData = snap.val();
        if (dayData) {
            Object.values(dayData).forEach(t => {
                if (t.owner && scores[t.owner]) {
                    scores[t.owner].total++;
                    if (t.done) scores[t.owner].done++;
                }
            });
        }
    }
    const pctChedva = scores.chedva.total ? Math.round((scores.chedva.done / scores.chedva.total) * 100) : 0;
    const pctYonatan = scores.yonatan.total ? Math.round((scores.yonatan.done / scores.yonatan.total) * 100) : 0;
    document.getElementById('score-chedva').innerText = pctChedva + '%';
    document.getElementById('details-chedva').innerText = `${scores.chedva.done}/${scores.chedva.total}`;
    document.getElementById('score-yonatan').innerText = pctYonatan + '%';
    document.getElementById('details-yonatan').innerText = `${scores.yonatan.done}/${scores.yonatan.total}`;
    const title = document.getElementById('winner-title');
    title.innerText = pctChedva > pctYonatan ? "חדוה מובילה! 👑" : (pctYonatan > pctChedva ? "יונתן מוביל! 🏆" : "תיקו! 🔥");
};

// --- אירועים ---
document.getElementById('btn-enter-app').onclick = () => {
    document.getElementById('dashboard-screen').style.display = 'none';
    document.getElementById('app-screen').style.display = 'block';
    loadTasks(state.viewDate);
};
document.getElementById('btn-back-dashboard').onclick = () => {
    document.getElementById('app-screen').style.display = 'none';
    document.getElementById('dashboard-screen').style.display = 'flex';
    calculateWeeklyStats();
};
document.getElementById('prev-day').onclick = () => { state.viewDate.setDate(state.viewDate.getDate() - 1); loadTasks(state.viewDate); };
document.getElementById('next-day').onclick = () => { state.viewDate.setDate(state.viewDate.getDate() + 1); loadTasks(state.viewDate); };

// הוספת משימה ידנית (מתוקן)
document.getElementById('btn-add-task').onclick = () => document.getElementById('modal-add').classList.add('show');
document.getElementById('close-add').onclick = () => document.getElementById('modal-add').classList.remove('show');

document.getElementById('btn-save').onclick = async () => {
    const input = document.getElementById('input-task');
    const cat = document.getElementById('select-cat').value;
    const owner = document.getElementById('select-owner').value;
    if (input.value.trim()) {
        const dateKey = getDateKey(state.viewDate);
        const newTaskRef = push(ref(db, `tasks/${dateKey}`)); // פקודת push יוצרת ID ייחודי
        await set(newTaskRef, { text: input.value.trim(), cat, owner, done: false, timestamp: Date.now() });
        input.value = '';
        document.getElementById('modal-add').classList.remove('show');
    }
};

// לוח שנה
const renderCalendar = () => {
    const grid = document.getElementById('calendar-grid');
    grid.innerHTML = '';
    const year = state.calDate.getFullYear();
    const month = state.calDate.getMonth();
    document.getElementById('cal-month-year').innerText = state.calDate.toLocaleDateString('he-IL', {month:'long', year:'numeric'});
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    ['א','ב','ג','ד','ה','ו','ש'].forEach(h => grid.innerHTML += `<div class="day-name">${h}</div>`);
    for(let i=0; i<firstDay; i++) grid.innerHTML += `<div></div>`;
    for(let i=1; i<=daysInMonth; i++) {
        const d = new Date(year, month, i);
        const cell = document.createElement('div');
        cell.className = 'day-cell' + (getDateKey(d) === getDateKey(state.viewDate) ? ' selected' : '');
        cell.innerText = i;
        cell.onclick = () => { state.viewDate = d; document.getElementById('modal-calendar').classList.remove('show'); loadTasks(state.viewDate); };
        grid.appendChild(cell);
    }
};

document.getElementById('btn-calendar').onclick = () => { document.getElementById('modal-calendar').classList.add('show'); renderCalendar(); };
document.getElementById('close-calendar').onclick = () => document.getElementById('modal-calendar').classList.remove('show');
document.getElementById('cal-prev-month').onclick = () => { state.calDate.setMonth(state.calDate.getMonth()-1); renderCalendar(); };
document.getElementById('cal-next-month').onclick = () => { state.calDate.setMonth(state.calDate.getMonth()+1); renderCalendar(); };
document.getElementById('btn-today').onclick = () => { state.viewDate = new Date(); document.getElementById('modal-calendar').classList.remove('show'); loadTasks(state.viewDate); };

calculateWeeklyStats();
