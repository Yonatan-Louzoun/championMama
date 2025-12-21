document.addEventListener('DOMContentLoaded', () => {
    
    // --- גרסה חדשה (לאתחול נקי) ---
    const STORAGE_PREFIX = 'home_app_v5_'; 
    
    // ימים בשבוע
    const WEDNESDAY = 3;
    const THURSDAY = 4;
    const FRIDAY = 5;
    const BI_WEEKLY_DAY = 2; // יום שלישי (למצעים)

    const catLabels = { 
        'cleaning': 'ניקיון', 
        'food': 'בישול', 
        'kids': 'ילדים', 
        'selfcare': 'לעצמי', 
        'errands': 'סידורים' 
    };

    // --- הגדרת המשימות האוטומטיות (כולל הפיצול והעדכונים) ---
    
    // 1. משימות יומיות
    const dailyTasksTemplate = [
        // חדוה
        { text: 'שטיפת כלים', cat: 'cleaning', owner: 'chedva' },
        { text: 'סידור חפצים בבית', cat: 'cleaning', owner: 'chedva' },
        { text: 'כביסה (הכנסה ותלייה)', cat: 'cleaning', owner: 'chedva' }, // עודכן
        { text: 'קיפול כביסה', cat: 'cleaning', owner: 'chedva' },         // פוצל
        { text: 'סידור חדר הלל ישראל', cat: 'kids', owner: 'chedva' },
        { text: 'הכנת ארוחת ערב', cat: 'food', owner: 'chedva' },
        
        // יונתן
        { text: 'החזרת כלים למקום', cat: 'cleaning', owner: 'yonatan' },
        { text: 'החזרת בגדים למקום', cat: 'cleaning', owner: 'yonatan' },
        { text: 'סידור חפצים במקלחת', cat: 'cleaning', owner: 'yonatan' },
        { text: 'סידור וניקוי מכונת קפה', cat: 'food', owner: 'yonatan' },
        { text: 'זריקת זבל', cat: 'errands', owner: 'yonatan' },
        { text: 'סידור ספרים', cat: 'cleaning', owner: 'yonatan' }
    ];

    // משימות דו-שבועיות (שבועות זוגיים ביום שלישי)
    const biWeeklyTasksTemplate = [
        { text: 'החלפת מצעים', cat: 'cleaning', owner: 'chedva' }
    ];

    // --- State ---
    let state = {
        viewDate: new Date(),
        calDate: new Date()
    };

    // --- Helpers ---
    const getWeekNumber = (d) => {
        d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
        d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    };

    const getKey = (date) => `${STORAGE_PREFIX}${date.getFullYear()}-${date.getMonth()+1}-${date.getDate()}`;

    // --- לוגיקה ליצירת משימות ליום ספציפי ---
    const getTasks = (date) => {
        const key = getKey(date);
        const saved = localStorage.getItem(key);
        
        if (saved) {
            try { return JSON.parse(saved); } catch(e) { console.error(e); return []; }
        }

        // יצירה אוטומטית אם לא נשמר
        let generatedTasks = [];

        // 1. הוספת יומיות
        dailyTasksTemplate.forEach(t => generatedTasks.push({ ...t, id: Math.random(), done: false }));

        const day = date.getDay();

        // 2. יום רביעי: יונתן - קניות
        if (day === WEDNESDAY) {
            generatedTasks.push({ text: 'קניית מצרכים לשבת', cat: 'errands', owner: 'yonatan', id: Math.random(), done: false });
        }

        // 3. יום חמישי: חדוה - בישולים
        if (day === THURSDAY) {
            generatedTasks.push({ text: 'בישולים לכבוד שבת קודש', cat: 'food', owner: 'chedva', id: Math.random(), done: false });
        }

        // 4. יום שישי: ניקיון יסודי ובישולים
        if (day === FRIDAY) {
            generatedTasks.push({ text: 'הכנת הבית לשטיפה', cat: 'cleaning', owner: 'yonatan', id: Math.random(), done: false });
            generatedTasks.push({ text: 'שטיפת הבית', cat: 'cleaning', owner: 'chedva', id: Math.random(), done: false });
            generatedTasks.push({ text: 'בישולים לכבוד שבת קודש', cat: 'food', owner: 'chedva', id: Math.random(), done: false });
        }

        // 5. מצעים דו-שבועי (יום שלישי)
        if (day === BI_WEEKLY_DAY) {
            if (getWeekNumber(date) % 2 === 0) {
                biWeeklyTasksTemplate.forEach(t => generatedTasks.push({ ...t, id: Math.random(), done: false }));
            }
        }

        return generatedTasks;
    };

    const saveTasks = (date, tasks) => {
        localStorage.setItem(getKey(date), JSON.stringify(tasks));
        render(); // מרענן רשימה
    };

    const isToday = (d) => {
        const now = new Date();
        return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    };

    // --- לוגיקת דשבורד (תחרות שבועית) ---
    const calculateWeeklyScore = () => {
        const now = new Date();
        // מוצאים את יום ראשון של השבוע הנוכחי
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());

        let scores = { chedva: { done: 0, total: 0 }, yonatan: { done: 0, total: 0 } };

        // בודקים את 7 הימים של השבוע (מראשון עד שבת)
        for (let i = 0; i < 7; i++) {
            const d = new Date(startOfWeek);
            d.setDate(startOfWeek.getDate() + i);
            
            // בודקים אם יש מידע שמור ליום הזה
            const saved = localStorage.getItem(getKey(d));
            if (saved) {
                const tasks = JSON.parse(saved);
                tasks.forEach(t => {
                    // סופרים רק אם יש שיוך לבעלים
                    if (t.owner && scores[t.owner]) {
                        scores[t.owner].total++;
                        if (t.done) scores[t.owner].done++;
                    }
                });
            }
        }

        // חישוב אחוזים
        const calcPct = (owner) => scores[owner].total ? Math.round((scores[owner].done / scores[owner].total) * 100) : 0;
        
        const pctChedva = calcPct('chedva');
        const pctYonatan = calcPct('yonatan');

        // עדכון המסך
        document.getElementById('score-chedva').innerText = pctChedva + '%';
        document.getElementById('details-chedva').innerText = `${scores.chedva.done} מתוך ${scores.chedva.total} משימות`;
        
        document.getElementById('score-yonatan').innerText = pctYonatan + '%';
        document.getElementById('details-yonatan').innerText = `${scores.yonatan.done} מתוך ${scores.yonatan.total} משימות`;

        const titleEl = document.getElementById('winner-title');
        
        // קביעת כותרת
        if (scores.chedva.total === 0 && scores.yonatan.total === 0) {
            titleEl.innerText = "שבוע חדש התחיל! 🏁";
        } else if (pctChedva > pctYonatan) {
            titleEl.innerText = "חדוה מובילה! 👑";
        } else if (pctYonatan > pctChedva) {
            titleEl.innerText = "יונתן מוביל! 🏆";
        } else {
            titleEl.innerText = "תיקו צמוד! 🔥";
        }
    };

    // --- Render App (רשימת משימות) ---
    const render = () => {
        const tasks = getTasks(state.viewDate);
        
        // כותרת תאריך
        const dateOptions = { weekday: 'long', day: 'numeric', month: 'long' };
        document.getElementById('date-display').innerText = state.viewDate.toLocaleDateString('he-IL', dateOptions);
        
        // ברכה
        let greeting = "היומן שלכם";
        if (isToday(state.viewDate)) {
            const h = new Date().getHours();
            greeting = h < 12 ? "בוקר טוב! ☀️" : (h < 18 ? "המשך יום נעים 🌸" : "ערב רגוע 🌙");
        }
        document.getElementById('greeting').innerText = greeting;

        // רשימה
        const listEl = document.getElementById('task-list');
        listEl.innerHTML = '';
        
        let doneCount = 0;
        
        if (tasks.length === 0) {
            document.getElementById('empty-state').style.display = 'block';
        } else {
            document.getElementById('empty-state').style.display = 'none';
            
            tasks.forEach(task => {
                if (task.done) doneCount++;
                
                const li = document.createElement('li');
                li.className = `task-item ${task.done ? 'done' : ''}`;
                
                let color = '#ccc';
                let ownerLabel = '';
                
                if (task.owner === 'chedva') {
                    color = 'var(--primary)';
                    ownerLabel = 'חדוה';
                } else if (task.owner === 'yonatan') {
                    color = 'var(--secondary)';
                    ownerLabel = 'יונתן';
                }

                const displayText = task.text || task.t || 'משימה';
                const displayCat = catLabels[task.cat] || catLabels[task.c] || 'כללי';

                li.innerHTML = `
                    <div class="checkbox" style="${task.done ? '' : 'border-color:'+color+'; color:'+color}">
                        ${task.done ? '✓' : ''}
                    </div>
                    <div class="task-content" style="margin-right:12px;">
                        <span class="task-text"><small style="color:${color}; font-weight:bold">● ${ownerLabel}</small> ${displayText}</span>
                        <span class="task-cat">${displayCat}</span>
                    </div>
                    <button class="btn-delete"><svg class="icon-sm" viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg></button>
                `;
                
                li.addEventListener('click', (e) => {
                    if (e.target.closest('.btn-delete')) return;
                    task.done = !task.done;
                    saveTasks(state.viewDate, tasks);
                });

                li.querySelector('.btn-delete').addEventListener('click', () => {
                    if (confirm('למחוק?')) {
                        const newTasks = tasks.filter(t => t.id !== task.id);
                        saveTasks(state.viewDate, newTasks);
                    }
                });

                listEl.appendChild(li);
            });
        }

        // פרוגרס בר
        const percent = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
        document.getElementById('progress-bar').style.width = `${percent}%`;
        document.getElementById('percent-text').innerText = `${percent}%`;
        
        const msgs = ["קדימה לעבודה!", "יופי של קצב!", "עברתם את החצי!", "אלופים! סיימתם הכל 🏆"];
        const msgIndex = percent === 0 ? 0 : Math.floor((percent - 1) / 33) + 1;
        document.getElementById('motivation').innerText = tasks.length === 0 ? "אין משימות" : msgs[Math.min(msgIndex, 3)];
    };

    // --- לוח שנה ---
    const renderCalendar = () => {
        const year = state.calDate.getFullYear();
        const month = state.calDate.getMonth();
        document.getElementById('cal-month-year').innerText = state.calDate.toLocaleDateString('he-IL', {month:'long', year:'numeric'});
        
        const grid = document.getElementById('calendar-grid');
        grid.innerHTML = '';
        
        const headers = ['א','ב','ג','ד','ה','ו','ש'];
        headers.forEach(h => {
            const el = document.createElement('div'); el.className = 'day-name'; el.innerText = h; grid.appendChild(el);
        });
        
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        
        for(let i=0; i<firstDay; i++) grid.appendChild(document.createElement('div'));
        
        for(let i=1; i<=daysInMonth; i++) {
            const d = new Date(year, month, i);
            const el = document.createElement('div'); el.className = 'day-cell'; el.innerText = i;
            
            if (getKey(d) === getKey(state.viewDate)) el.classList.add('selected');
            if (isToday(d)) el.classList.add('today');
            if (localStorage.getItem(getKey(d))) el.classList.add('has-tasks');
            
            el.onclick = () => {
                state.viewDate = d;
                toggleModal('modal-calendar', false);
                render();
            };
            grid.appendChild(el);
        }
    };

    // --- ניהול מודאלים ---
    const toggleModal = (id, show) => {
        const el = document.getElementById(id);
        if (show) {
            el.style.display = 'flex'; setTimeout(() => el.classList.add('show'), 10);
            if(id === 'modal-calendar') renderCalendar();
            if(id === 'modal-add') document.getElementById('input-task').focus();
        } else {
            el.classList.remove('show'); setTimeout(() => el.style.display = 'none', 300);
        }
    };

    // --- אירועים וכפתורים ---
    
    // ניווט בין דשבורד לאפליקציה
    document.getElementById('btn-enter-app').onclick = () => {
        document.getElementById('dashboard-screen').style.display = 'none';
        document.getElementById('app-screen').style.display = 'block';
        render(); // טעינת המשימות
    };

    document.getElementById('btn-back-dashboard').onclick = () => {
        document.getElementById('app-screen').style.display = 'none';
        document.getElementById('dashboard-screen').style.display = 'flex';
        calculateWeeklyScore(); // חישוב מחדש של הניקוד
    };

    document.getElementById('btn-calendar').onclick = () => toggleModal('modal-calendar', true);
    document.getElementById('close-calendar').onclick = () => toggleModal('modal-calendar', false);
    document.getElementById('btn-add-task').onclick = () => toggleModal('modal-add', true);
    document.getElementById('close-add').onclick = () => toggleModal('modal-add', false);

    // כפתור שמירה
    document.getElementById('btn-save').onclick = () => {
        const input = document.getElementById('input-task');
        if (input.value.trim()) {
            const tasks = getTasks(state.viewDate);
            tasks.push({ 
                id: Math.random(), 
                text: input.value, 
                cat: document.getElementById('select-cat').value,
                owner: document.getElementById('select-owner').value,
                done: false 
            });
            saveTasks(state.viewDate, tasks);
            input.value = '';
            toggleModal('modal-add', false);
        }
    };

    // חיצים בלוח השנה
    document.getElementById('cal-prev-month').onclick = () => { state.calDate.setMonth(state.calDate.getMonth() - 1); renderCalendar(); };
    document.getElementById('cal-next-month').onclick = () => { state.calDate.setMonth(state.calDate.getMonth() + 1); renderCalendar(); };
    
    // חיצים במסך הראשי
    document.getElementById('prev-day').onclick = () => { 
        state.viewDate.setDate(state.viewDate.getDate() - 1); 
        render(); 
    };
    document.getElementById('next-day').onclick = () => { 
        state.viewDate.setDate(state.viewDate.getDate() + 1); 
        render(); 
    };

    document.getElementById('btn-today').onclick = () => {
        state.viewDate = new Date(); state.calDate = new Date();
        toggleModal('modal-calendar', false); render();
    };

    window.onclick = (e) => { if (e.target.classList.contains('modal')) toggleModal(e.target.id, false); };

    // הפעלה ראשונית: חישוב ניקוד לדשבורד
    calculateWeeklyScore();
});
