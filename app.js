// --- الخطوة 3: الاتصال بـ Supabase ---
const SUPABASE_URL = 'https://qyuapdnbjvchtkrwllzq.supabase.co'; // الصق الرابط هنا
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF5dWFwZG5ianZjaHRrcndsbHpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIzMzIxMzcsImV4cCI6MjA3NzkwODEzN30.CBZeO2vpjmpC2Blu17Wr0DvS172xpSFhjLlOO69z-xE'; // الصق المفتاح هنا


// هذا هو السطر الذي تم تصحيحه
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// --- تعريف متغيرات الواجهة (DOM Elements) ---
const authScreen = document.getElementById('auth-screen');
const mainScreen = document.getElementById('main-screen');
const loginBtn = document.getElementById('login-btn');
const signupBtn = document.getElementById('signup-btn');
const logoutBtn = document.getElementById('logout-btn');
const emailInput = document.getElementById('email-input');
const passwordInput = document.getElementById('password-input');

// (جديد) عناصر المهام والتاريخ
const tasksList = document.getElementById('tasks-list');
const addTaskBtn = document.getElementById('add-task-btn');
const newTaskInput = document.getElementById('new-task-input');
const dateDisplay = document.getElementById('current-date-display');
const prevDayBtn = document.getElementById('prev-day-btn');
const nextDayBtn = document.getElementById('next-day-btn');
const heatmapContainer = document.getElementById('heatmap-container');

// --- متغير لحفظ التاريخ المعروض حالياً ---
let currentViewDate = new Date();

// --- دوال مساعدة للتعامل مع التواريخ ---
// دالة لتحويل التاريخ إلى صيغة (YYYY-MM-DD) التي يفهمها Supabase
const toYYYYMMDD = (date) => date.toISOString().split('T')[0];

// دالة لعرض التاريخ بشكل لطيف
const formatDateForDisplay = (date) => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    if (toYYYYMMDD(date) === toYYYYMMDD(today)) return 'اليوم';
    if (toYYYYMMDD(date) === toYYYYMMDD(yesterday)) return 'الأمس';

    // صيغة عربية لطيفة للتاريخ
    return date.toLocaleDateString('ar-EG', { weekday: 'long', month: 'long', day: 'numeric' });
};


// --- الخطوة 2: المنطق الأساسي (تسجيل الدخول) ---

// 1. التحقق من المستخدم عند فتح الصفحة
checkUser();

async function checkUser() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session) {
        authScreen.style.display = 'none';
        mainScreen.style.display = 'block';
        // (جديد) تحميل المهام وشريط التقدم
        await loadTasksForDate(currentViewDate);
        await loadHeatmap();
    } else {
        authScreen.style.display = 'block';
        mainScreen.style.display = 'none';
    }
}

// 2. تسجيل الدخول والاشتراك (تبقى كما هي)
signupBtn.addEventListener('click', async () => { /* ... لا تغيير هنا ... */ 
    const { error } = await supabaseClient.auth.signUp({ email: emailInput.value, password: passwordInput.value });
    if (error) { alert(error.message); } 
    else { alert('تم إنشاء الحساب! يرجى تأكيد إيميلك (أو انتظر قليلاً) ثم سجل دخولك.'); }
});
loginBtn.addEventListener('click', async () => { /* ... لا تغيير هنا ... */ 
    const { error } = await supabaseClient.auth.signInWithPassword({ email: emailInput.value, password: passwordInput.value });
    if (error) { alert(error.message); } 
    else { checkUser(); }
});
logoutBtn.addEventListener('click', async () => { /* ... لا تغيير هنا ... */ 
    await supabaseClient.auth.signOut();
    checkUser();
});


// --- الخطوة 3: المنطق الجديد (المهام اليومية) ---

// (جديد) 1. تحميل المهام لليوم المحدد
async function loadTasksForDate(date) {
    // تحديث التاريخ المعروض
    dateDisplay.textContent = formatDateForDisplay(date);
    
    // إخفاء زر "التالي" إذا كنا في "اليوم"
    if (toYYYYMMDD(date) === toYYYYMMDD(new Date())) {
        nextDayBtn.classList.add('hidden');
    } else {
        nextDayBtn.classList.remove('hidden');
    }

    // جلب المهام لهذا التاريخ
    const dateString = toYYYYMMDD(date);
    const { data: tasks, error } = await supabaseClient
        .from('daily_tasks')
        .select('*')
        .eq('due_date', dateString) // فلترة حسب التاريخ المحدد
        .order('created_at', { ascending: true });

    if (error) {
        console.error(error);
        return;
    }

    // تنظيف القائمة قبل عرضها
    tasksList.innerHTML = '';
    
    if (tasks.length === 0) {
        tasksList.innerHTML = '<li class="task-item-empty">لا توجد مهام لهذا اليوم.</li>';
        return;
    }

    for (const task of tasks) {
        const li = document.createElement('li');
        li.className = 'task-item';
        if (task.is_completed) {
            li.classList.add('completed');
        }

        li.innerHTML = `
            <span>${task.task_name}</span>
            <div class="task-item-actions">
                <button class="delete-task-btn" data-id="${task.id}">×</button>
                <input 
                    type="checkbox" 
                    class="task-checkbox" 
                    ${task.is_completed ? 'checked' : ''}
                    data-id="${task.id}"
                    data-completed="${task.is_completed}"
                >
            </div>
        `;
        tasksList.appendChild(li);
    }
}

// (جديد) 2. التنقل بين الأيام
prevDayBtn.addEventListener('click', () => {
    currentViewDate.setDate(currentViewDate.getDate() - 1);
    loadTasksForDate(currentViewDate);
});

nextDayBtn.addEventListener('click', () => {
    currentViewDate.setDate(currentViewDate.getDate() + 1);
    loadTasksForDate(currentViewDate);
});

// (جديد) 3. إضافة مهمة جديدة
addTaskBtn.addEventListener('click', async () => {
    const taskName = newTaskInput.value;
    if (taskName.length < 3) {
        alert('اسم المهمة قصير جداً');
        return;
    }
    
    const { data: { user } } = await supabaseClient.auth.getUser();
    const dateString = toYYYYMMDD(currentViewDate); // إضافة المهمة لليوم المعروض

    const { error } = await supabaseClient
        .from('daily_tasks')
        .insert({ task_name: taskName, user_id: user.id, due_date: dateString });

    if (error) {
        console.error(error);
    } else {
        newTaskInput.value = ''; // تفريغ الحقل
        await loadTasksForDate(currentViewDate); // إعادة تحميل المهام
        await loadHeatmap(); // (جديد) تحديث شريط التقدم
    }
});

// (جديد) 4. الضغط على مربع الاختيار (إنجاز / إلغاء / حذف)
tasksList.addEventListener('click', async (e) => {
    
    // (أ) منطق إنجاز المهمة
    if (e.target.classList.contains('task-checkbox')) {
        const taskId = e.target.dataset.id;
        const newCompletedState = e.target.checked;

        await supabaseClient
            .from('daily_tasks')
            .update({ is_completed: newCompletedState })
            .eq('id', taskId);
        
        // تحديث الواجهة فوراً
        loadTasksForDate(currentViewDate);
        await loadHeatmap(); // (جديد) تحديث شريط التقدم
    }

    // (ب) منطق حذف المهمة
    if (e.target.classList.contains('delete-task-btn')) {
        const taskId = e.target.dataset.id;
        
        // تأكيد قبل الحذف
        if (confirm('هل أنت متأكد من حذف هذه المهمة؟')) {
            await supabaseClient
                .from('daily_tasks')
                .delete()
                .eq('id', taskId);

            // تحديث الواجهة فوراً
            loadTasksForDate(currentViewDate);
            await loadHeatmap(); // (جديد) تحديث شريط التقدم
        }
    }
});

// --- الخطوة 4: (جديد) منطق شريط التقدم (Heatmap) ---

async function loadHeatmap() {
    // 1. حساب تاريخ البدء (آخر 90 يوماً)
    const daysToShow = 91; // (13 أسبوع * 7 أيام)
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - (daysToShow - 1)); // البدء من 90 يوم مضت
    const startDateString = toYYYYMMDD(startDate);

    // 2. جلب بيانات إنجاز المهام من Supabase
    const { data, error } = await supabaseClient
        .from('daily_tasks')
        .select('due_date, is_completed')
        .eq('is_completed', true)      // المهام المنجزة فقط
        .gte('due_date', startDateString); // في آخر 90 يوم

    if (error) {
        console.error('Error fetching heatmap data:', error);
        return;
    }

    // 3. تنظيم البيانات (كم مهمة أنجزت في كل يوم)
    const completionCounts = new Map();
    for (const task of data) {
        const count = completionCounts.get(task.due_date) || 0;
        completionCounts.set(task.due_date, count + 1);
    }

    // 4. رسم المربعات في الواجهة
    heatmapContainer.innerHTML = '';
    let currentDate = new Date(startDate);

    for (let i = 0; i < daysToShow; i++) {
        const dateString = toYYYYMMDD(currentDate);
        const count = completionCounts.get(dateString) || 0;
        
        // تحديد مستوى اللون بناءً على العدد
        let level = 'level-0'; // الافتراضي
        if (count > 0 && count <= 2) level = 'level-1';
        else if (count <= 4) level = 'level-2';
        else if (count <= 6) level = 'level-3';
        else if (count > 6) level = 'level-4';

        const square = document.createElement('div');
        square.className = `heatmap-square ${level}`;
        
        // إضافة Tooltip (نص يظهر عند مرور الماوس)
        square.innerHTML = `
            <span class="tooltip">
                ${count} مهام منجزة في ${dateString}
            </span>
        `;
        
        heatmapContainer.appendChild(square);
        
        // الانتقال لليوم التالي
        currentDate.setDate(currentDate.getDate() + 1);
    }
}