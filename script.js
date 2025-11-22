document.addEventListener('DOMContentLoaded', () => {
    
    // --- תבניות קבועות ---
    const weeklyTemplate = {
        '0': [ { text: 'ארגון הבית אחרי שבת', cat: 'cleaning' }, { text: 'רשימת קניות', cat: 'food' }, { text: 'כביסה: מצעים', cat: 'cleaning' } ],
        '1': [ { text: 'קניות בסופר', cat: 'errands' }, { text: 'ניקיון מטבח', cat: 'cleaning' }, { text: 'קיפול כביסה', cat: 'cleaning' } ],
        '2': [ { text: 'שטיפת רצפות', cat: 'cleaning' }, { text: 'ניקוי שירותים', cat: 'cleaning' }, { text: 'מנוחה', cat: 'selfcare' } ],
        '3': [ { text: 'סידור מקרר', cat: 'food' }, { text: 'חשבונות וניירת', cat: 'errands' }, { text: 'כביסה: צבעוני', cat: 'cleaning' } ],
        '4': [ { text: 'הכנות לשבת (קילופים)', cat: 'food' }, { text: 'סידור חדר ילדים', cat: 'kids' }, { text: 'השלמות קניות', cat: 'errands' } ],
        '5': [ { text: 'בישולים לשבת', cat: 'food' }, { text: 'שטיפה אחרונה', cat: 'cleaning' }, { text: 'מקלחת טובה', cat: 'selfcare' } ],
        '6': [ { text: 'מנוחה!', cat: 'selfcare' }, { text: 'זמן משפחה', cat: 'kids' } ]
    };

    const categoryIcons = { 'cleaning': '🧹', 'food': '🍳', 'kids': '🧸', 'selfcare': '☕', 'errands': '📝' };

    // --- משתנים ---
    let currentDateView = new Date();
    let selectedDate = new Date();

    // --- DOM ---
    const taskListEl = document.getElementById('task-list');
    const progressBar = document.getElementById('progress-bar');
    const progressText = document.getElementById('progress-percentage');
    const motivationText = document.getElementById('motivation-text');
    const greetingText = document.getElementById('greeting-text');
    const dateText = document.getElementById('current-date');
    
    // מודאלים
    const calendarModal = document.getElementById('calendar-modal');
    const addTaskModal = document.getElementById('add-task-modal');

    // --- Storage ---
    const getDateKey = (date) => date.toLocaleDateString('en-CA');

    const getTasksForDate = (date) => {
        const key = getDateKey(date);
        const storedData = localStorage.getItem(key);
        if (storedData) return JSON.parse(storedData);

        const dayOfWeek = date.getDay().toString();
        const templateTasks = weeklyTemplate[dayOfWeek] || [];
        return templateTasks.map(t => ({
            id: Date.now() + Math.random(),
            text: t.text,
            category: t.cat,
            completed: false
        }));
    };

    const saveTasksForDate = (date, tasks) => {
        localStorage.setItem(getDateKey(date), JSON.stringify(tasks));
        updateUI();
    };

    // --- UI Functions ---
    const updateHeader = () => {
        const options = { weekday: 'long', day: 'numeric', month: 'long' };
        dateText.textContent = selectedDate.toLocaleDateString('he-IL', options);

        if (isToday(selectedDate)) {
            const hour = new Date().getHours();
            let greeting = "היי!";
            if (hour < 12) greeting = "בוקר טוב! ☀️";
            else if (hour < 18) greeting = "צהריים טובים! 🌸";
            else greeting = "ערב רגוע 🌙";
            greetingText.textContent = greeting;
        } else {
            greetingText.textContent = "תכנון עתידי 📅";
        }
    };

    const renderTasks = () => {
        const tasks = getTasksForDate(selectedDate);
        taskListEl.innerHTML = '';
        
        const emptyState = document.getElementById('empty-state');
        if (tasks.length === 0) emptyState.style.display = 'block';
        else emptyState.style.display = 'none';

        let completedCount = 0;
        tasks.forEach(task => {
            if (task.completed) completedCount++;
            
            const li = document.createElement('li');
            li.className = `task-item ${task.completed ? 'completed' : ''}`;
            li.innerHTML = `
                <div class="custom-checkbox">${task.completed ? '<i class="fas fa-check"></i>' : ''}</div>
                <div class="task-info">
                    <span class="task-text">${task.text}</span>
                    <span class="category-tag">${categoryIcons[task.category] || '📌'}</span>
                </div>
                <button class="delete-task"><i class="fas fa-trash"></i></button>
            `;

            li.addEventListener('click', (e) => {
                if (e.target.closest('.delete-task')) return;
                task.completed = !task.completed;
                saveTasksForDate(selectedDate, tasks);
            });

            li.querySelector('.delete-task').addEventListener('click', (e) => {
                e.stopPropagation();
                if(confirm('למחוק את המשימה?')) {
                    const newTasks = tasks.filter(t => t.id !== task.id);
                    saveTasksForDate(selectedDate, newTasks);
                }
            });
            
            taskListEl.appendChild(li);
        });

        const percent = tasks.length === 0 ? 0 : Math.round((completedCount / tasks.length) * 100);
        progressBar.style.width = `${percent}%`;
        progressText.textContent = `${percent}%`;
        
        if (percent === 0) motivationText.textContent = "היום מתחיל עכשיו!";
        else if (percent < 100) motivationText.textContent = "כל הכבוד, המשיכי כך!";
        else motivationText.textContent = "הכל הושלם! את אלופה 👑";
    };

    const updateUI = () => { updateHeader(); renderTasks(); };
    const isToday = (d) => d.toDateString() === new Date().toDateString();

    // --- Modals Handling ---
    const openModal = (modal) => { modal.classList.add('show'); };
    const closeModal = (modal) => { modal.classList.remove('show'); };

    document.getElementById('add-task-btn').onclick = () => openModal(addTaskModal);
    document.getElementById('close-add-modal').onclick = () => closeModal(addTaskModal);
    
    document.getElementById('save-task-btn').onclick = () => {
        const input = document.getElementById('new-task-input');
        const category = document.getElementById('new-task-category').value;
        if (input.value.trim()) {
            const tasks = getTasksForDate(selectedDate);
            tasks.push({ id: Date.now(), text: input.value, category, completed: false });
            saveTasksForDate(selectedDate, tasks);
            input.value = '';
            closeModal(addTaskModal);
        }
    };

    // --- Calendar Logic ---
    document.getElementById('calendar-btn').onclick = () => {
        openModal(calendarModal);
        renderCalendar(currentDateView);
    };
    
    document.querySelector('#calendar-modal .close-btn').onclick = () => closeModal(calendarModal);
    
    // סגירה בלחיצה מחוץ למודאל
    window.onclick = (e) => {
        if (e.target.classList.contains('modal')) closeModal(e.target);
    };

    document.getElementById('jump-today-btn').onclick = () => {
        selectedDate = new Date();
        currentDateView = new Date();
        closeModal(calendarModal);
        updateUI();
    };

    document.getElementById('prev-month').onclick = () => {
        currentDateView.setMonth(currentDateView.getMonth() - 1);
        renderCalendar(currentDateView);
    };
    document.getElementById('next-month').onclick = () => {
        currentDateView.setMonth(currentDateView.getMonth() + 1);
        renderCalendar(currentDateView);
    };

    const renderCalendar = (date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        document.getElementById('calendar-month-year').textContent = 
            date.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' });

        const grid = document.getElementById('calendar-grid');
        grid.innerHTML = '';
        ['א','ב','ג','ד','ה','ו','ש'].forEach(d => {
            const h = document.createElement('div');
            h.style.fontWeight = 'bold'; h.innerText = d; grid.appendChild(h);
        });

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let i = 0; i < firstDay; i++) grid.appendChild(document.createElement('div'));

        for (let i = 1; i <= daysInMonth; i++) {
            const dDate = new Date(year, month, i);
            const cell = document.createElement('div');
            cell.className = 'cal-day';
            cell.innerText = i;
            if (isToday(dDate)) cell.classList.add('today');
            if (getDateKey(dDate) === getDateKey(selectedDate)) cell.classList.add('selected');
            
            cell.onclick = () => {
                selectedDate = dDate;
                closeModal(calendarModal);
                updateUI();
            };
            grid.appendChild(cell);
        }
    };

    updateUI();
});