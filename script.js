// ייבוא Firebase גרסה יציבה (10.8.0)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, set, onValue, get, child } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// --- הגדרות Firebase ---
// 🚨 וודא שהעתקת את זה נכון מהמסוף שלך! 🚨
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

// אתחול האפליקציה
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// --- קבועים ---
const WEDNESDAY = 3;
const THURSDAY = 4;
const FRIDAY = 5;
const BI_WEEKLY_DAY = 2; // יום שלישי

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

const biWeeklyTasksTemplate = [
    { text: 'החלפת מצעים', cat: 'cleaning', owner: 'chedva' }
];

// State
let state = {
    viewDate: new Date(),
    calDate: new Date()
};

// --- פונקציות עזר ---
const getWeekNumber = (d) => {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
};

const getDateKey = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

// --- יצירת משימות אוטומטית ---
const generateTasksForDate = (date) => {
    let tasks = {}; 

    // יומיות
    dailyTasksTemplate.forEach(t => {
        const id = Date.now() + Math.random().toString(36).substr(2, 9);
        tasks[id] = { ...t, done: false, timestamp: Date.now() };
    });

    const day = date.getDay();

    // רביעי
    if (day === WEDNESDAY) {
        const id = 'wed_shop';
        tasks[id] = { text: 'קניית מצרכים לשבת', cat: 'errands', owner: 'yonatan', done: false };
    }
    // חמישי
    if (day === THURSDAY) {
        const id = 'thu_cook';
        tasks[id] = { text: 'בישולים לשבת', cat: 'food', owner: 'chedva', done: false };
    }
    // שישי
    if (day === FRIDAY) {
        tasks['fri_prep'] = { text: 'הכנת הבית לשטיפה', cat: 'cleaning', owner: 'yonatan', done: false };
        tasks['fri_wash'] = { text: 'שטיפת הבית', cat: 'cleaning', owner: 'chedva', done: false };
        tasks['fri_cook'] = { text: 'בישולים לשבת', cat: 'food', owner: 'chedva', done: false };
    }
    // מצעים (שלישי זוגי)
    if (day === BI_WEEKLY_DAY) {
        if (getWeekNumber(date) % 2 === 0) {
            tasks['bi_sheets'] = { text: 'החלפת מצעים', cat: 'cleaning', owner: 'chedva', done: false };
        }
    }

    return tasks;
};

// --- טעינת משימות (מסך אפליקציה) ---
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
            // יצירה אוטומטית אם אין דאטה
            const newTasks = generateTasksForDate(date);
            set(ref(db, 'tasks/' + dateKey), newTasks);
        } else {
            renderTaskList(data);
        }
    }, (error) => {
        // טיפול בשגיאות
        console.error(error);
        document.getElementById('loading-spinner').innerText = "שגיאה בחיבור! בדוק הרשאות.";
        alert("שגיאה בטעינת הנתונים: " + error.message);
    });
};

// --- רינדור הרשימה ---
const renderTaskList = (tasksObj) => {
    const listEl = document.getElementById('task-list');
    listEl.innerHTML = '';
    
    const tasksArr = Object.entries(tasksObj).map(([key, val]) => ({ id: key, ...val }));
    
    // מיון
    tasksArr.sort((a, b) => {
        if (a.owner === 'chedva' && b.owner !== 'chedva') return -1;
        if (a.owner !== 'chedva' && b.owner === 'chedva') return 1;
        return 0;
    });

    let doneCount = 0;
    
    if (tasksArr.length === 0) {
        document.getElementById('empty-state').style.display = 'block';
    } else {
        document.getElementById('empty-state').style.display = 'none';
        
        tasksArr.forEach(task => {
            if (task.done) doneCount++;
            
            const li = document.createElement('li');
            li.className = `task-item ${task.done ? 'done' : ''}`;
            
            let color = '#ccc';
            let ownerLabel = 'כללי';
            if (task.owner === 'chedva') { color = 'var(--primary)'; ownerLabel = 'חדוה'; }
            if (task.owner === 'yonatan') { color = 'var(--secondary)'; ownerLabel = 'יונתן'; }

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
                const dateKey = getDateKey(state.viewDate);
                set(ref(db, `tasks/${dateKey}/${task.id}/done`), !task.done);
            });

            li.querySelector('.btn-delete').addEventListener('click', () => {
                if(confirm('למחוק משימה זו?')) {
                    const dateKey = getDateKey(state.viewDate);
                    set(ref(db, `tasks/${dateKey}/${task.id}`), null);
                }
            });

            listEl.appendChild(li);
        });
    }

    const pct = tasksArr.length ? Math.round((doneCount / tasksArr.length) * 100) : 0;
    document.getElementById('progress-bar').style.width = pct + '%';
    document.getElementById('percent-text').innerText = pct + '%';
    
    const dateOptions = { weekday: 'long', day: 'numeric', month: 'long' };
    document.getElementById('date-display').innerText = state.viewDate.toLocaleDateString('he-IL', dateOptions);
};

// --- דשבורד שבועי ---
const calculateWeeklyStats = async () => {
    const today = new Date();
    let promises = [];
    
    // טוען את 7 הימים האחרונים
    for(let i=0; i<7; i++) {
        const d = new Date();
        d.setDate(today.getDate() - i);
        const k = getDateKey(d);
        promises.push(get(ref(db, 'tasks/' + k)));
    }

    try {
        const snapshots = await Promise.all(promises);
        let scores = { chedva: { done: 0, total: 0 }, yonatan: { done: 0, total: 0 } };

        snapshots.forEach(snap => {
            const dayData = snap.val();
            if (dayData) {
                Object.values(dayData).forEach(t => {
                    if (t.owner && scores[t.owner]) {
                        scores[t.owner].total++;
                        if (t.done) scores[t.owner].done++;
                    }
                });
            }
        });

        const calcPct = (owner) => scores[owner].total ? Math.round((scores[owner].done / scores[owner].total) * 100) : 0;
        const pctChedva = calcPct('chedva');
        const pctYonatan = calcPct('yonatan');

        document.getElementById('score-chedva').innerText = pctChedva + '%';
        document.getElementById('details-chedva').innerText = `${scores.chedva.done}/${scores.chedva.total}`;
        document.getElementById('score-yonatan').innerText = pctYonatan + '%';
        document.getElementById('details-yonatan').innerText = `${scores.yonatan.done}/${scores.yonatan.total}`;

        const title = document.getElementById('winner-title');
        if (pctChedva > pctYonatan) title.innerText = "חדוה מובילה! 👑";
        else if (pctYonatan > pctChedva) title.innerText = "יונתן מוביל! 🏆";
        else title.innerText = "תיקו! 🔥";

    } catch (error) {
        console.error("Error fetching stats:", error);
        document.getElementById('winner-title').innerText = "שגיאה בחיבור";
        // הוספתי כאן הדפסה לקונסול כדי שתוכל לראות מה השגיאה אם זה שוב נתקע
        console.log("Firebase Error details:", error.code, error.message);
    }
};

// --- אירועים וניווט ---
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

// הוספה ידנית
const openModal = (id) => { document.getElementById(id).classList.add('show'); };
const closeModal = (id) => { document.getElementById(id).classList.remove('show'); };

document.getElementById('btn-add-task').onclick = () => openModal('modal-add');
document.getElementById('close-add').onclick = () => closeModal('modal-add');
document.getElementById('btn-calendar').onclick = () => { openModal('modal-calendar'); renderCalendar(); };
document.getElementById('close-calendar').onclick = () => closeModal('modal-calendar');

document.getElementById('btn-save').onclick = () => {
    const input = document.getElementById('input-task');
    if (input.value.trim()) {
        const dateKey = getDateKey(state.viewDate);
        const newTaskRef = ref(db, `tasks/${dateKey}`).push();
        
        set(newTaskRef, {
            text: input.value,
            cat: document.getElementById('select-cat').value,
            owner: document.getElementById('select-owner').value,
            done: false,
            timestamp: Date.now()
        });
        
        input.value = '';
        closeModal('modal-add');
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
        cell.className = 'day-cell';
        cell.innerText = i;
        if(getDateKey(d) === getDateKey(state.viewDate)) cell.classList.add('selected');
        
        cell.onclick = () => {
            state.viewDate = d;
            closeModal('modal-calendar');
            loadTasks(state.viewDate);
        };
        grid.appendChild(cell);
    }
};

document.getElementById('cal-prev-month').onclick = () => { state.calDate.setMonth(state.calDate.getMonth()-1); renderCalendar(); };
document.getElementById('cal-next-month').onclick = () => { state.calDate.setMonth(state.calDate.getMonth()+1); renderCalendar(); };
document.getElementById('btn-today').onclick = () => { state.viewDate = new Date(); closeModal('modal-calendar'); loadTasks(state.viewDate); };

// התחלה
calculateWeeklyStats();
