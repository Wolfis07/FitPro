/**
 * FitPro - Main Application Logic
 * Vanilla JavaScript ES6+ | No Frameworks
 * Thesis Implementation
 */

// ============================================
// DATABASE SERVICE (Simulates MSSQL Structure)
// ============================================
class DatabaseService {
    constructor() {
        this.workoutPlans = [
            {
                id: 1,
                name: "Full Body A",
                type: "strength",
                description: "Complete full body workout targeting all major muscle groups",
                duration: 60,
                difficulty: "Intermediate",
                exercises: [
                    { name: "Barbell Squat", sets: 4, reps: "8-10", rest: "90s" },
                    { name: "Bench Press", sets: 4, reps: "8-10", rest: "90s" },
                    { name: "Bent Over Row", sets: 4, reps: "8-10", rest: "90s" },
                    { name: "Overhead Press", sets: 3, reps: "10-12", rest: "60s" },
                    { name: "Romanian Deadlift", sets: 3, reps: "10-12", rest: "60s" },
                    { name: "Plank", sets: 3, reps: "60s hold", rest: "30s" }
                ]
            },
            {
                id: 2,
                name: "Upper Body Power",
                type: "strength",
                description: "Focus on chest, back, shoulders, and arms for upper body strength",
                duration: 50,
                difficulty: "Intermediate",
                exercises: [
                    { name: "Incline Dumbbell Press", sets: 4, reps: "8-10", rest: "90s" },
                    { name: "Pull-ups", sets: 4, reps: "6-10", rest: "90s" },
                    { name: "Dumbbell Shoulder Press", sets: 3, reps: "10-12", rest: "60s" },
                    { name: "Cable Rows", sets: 3, reps: "10-12", rest: "60s" },
                    { name: "Tricep Dips", sets: 3, reps: "12-15", rest: "45s" },
                    { name: "Bicep Curls", sets: 3, reps: "12-15", rest: "45s" }
                ]
            },
            {
                id: 3,
                name: "Lower Body Blast",
                type: "strength",
                description: "Intense leg workout for quad, hamstring, and glute development",
                duration: 55,
                difficulty: "Advanced",
                exercises: [
                    { name: "Back Squat", sets: 5, reps: "5", rest: "120s" },
                    { name: "Leg Press", sets: 4, reps: "10-12", rest: "90s" },
                    { name: "Walking Lunges", sets: 3, reps: "12 each", rest: "60s" },
                    { name: "Leg Curls", sets: 3, reps: "12-15", rest: "45s" },
                    { name: "Calf Raises", sets: 4, reps: "15-20", rest: "30s" }
                ]
            },
            {
                id: 4,
                name: "HIIT Cardio Burn",
                type: "hiit",
                description: "High-intensity interval training for maximum calorie burn",
                duration: 30,
                difficulty: "Advanced",
                exercises: [
                    { name: "Burpees", sets: 4, reps: "30s work / 15s rest", rest: "" },
                    { name: "Mountain Climbers", sets: 4, reps: "30s work / 15s rest", rest: "" },
                    { name: "Jump Squats", sets: 4, reps: "30s work / 15s rest", rest: "" },
                    { name: "High Knees", sets: 4, reps: "30s work / 15s rest", rest: "" },
                    { name: "Box Jumps", sets: 4, reps: "30s work / 15s rest", rest: "" }
                ]
            },
            {
                id: 5,
                name: "Cardio Endurance",
                type: "cardio",
                description: "Steady-state cardio session for heart health and endurance",
                duration: 45,
                difficulty: "Beginner",
                exercises: [
                    { name: "Treadmill Jog", sets: 1, reps: "20 min", rest: "" },
                    { name: "Cycling", sets: 1, reps: "15 min", rest: "" },
                    { name: "Rowing", sets: 1, reps: "10 min", rest: "" }
                ]
            },
            {
                id: 6,
                name: "Push Day",
                type: "strength",
                description: "Push muscles: chest, shoulders, triceps",
                duration: 50,
                difficulty: "Intermediate",
                exercises: [
                    { name: "Flat Bench Press", sets: 4, reps: "6-8", rest: "90s" },
                    { name: "Incline Dumbbell Press", sets: 3, reps: "8-10", rest: "75s" },
                    { name: "Dumbbell Flyes", sets: 3, reps: "12", rest: "60s" },
                    { name: "Overhead Press", sets: 4, reps: "8-10", rest: "75s" },
                    { name: "Lateral Raises", sets: 3, reps: "12-15", rest: "45s" },
                    { name: "Tricep Pushdowns", sets: 3, reps: "12-15", rest: "45s" }
                ]
            }
        ];
    }

    getWorkoutPlans() {
        return this.workoutPlans;
    }

    getWorkoutPlanById(id) {
        return this.workoutPlans.find(p => p.id === id);
    }
}

const db = new DatabaseService();

// ============================================
// APPLICATION STATE
// ============================================
const state = {
    user: null,
    profile: null,
    todayLog: null,
    weightHistory: [],
    recentLogs: [],
    workouts: [],
    meals: [],
    charts: {}
};

// ============================================
// THEME MANAGEMENT
// ============================================
const themeToggle = document.getElementById('themeToggle');

function setTheme(isDark) {
    document.body.classList.toggle('dark-mode', isDark);
    localStorage.setItem('fitpro-theme', isDark ? 'dark' : 'light');
    if (Object.keys(state.charts).length > 0) {
        initAllCharts();
    }
}

const savedTheme = localStorage.getItem('fitpro-theme');
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
setTheme(savedTheme === 'dark' || (!savedTheme && prefersDark));

if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        setTheme(!document.body.classList.contains('dark-mode'));
    });
}

// ============================================
// NAVIGATION
// ============================================
const sidebarLinks = document.querySelectorAll('.sidebar-link[data-page]');
const pages = document.querySelectorAll('.page');

sidebarLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetPage = link.dataset.page;

        sidebarLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');

        pages.forEach(p => p.classList.remove('active'));
        document.getElementById(`page-${targetPage}`).classList.add('active');

        // Close mobile menu
        document.getElementById('sidebar').classList.remove('open');
    });
});

// Mobile menu
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const sidebar = document.getElementById('sidebar');

if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });
}

// Close sidebar on outside click (mobile)
document.addEventListener('click', (e) => {
    if (sidebar && !sidebar.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
        sidebar.classList.remove('open');
    }
});

// ============================================
// ALERTS
// ============================================
function showAlert(message, type = 'error') {
    const container = document.getElementById('alertContainer');
    if (!container) return;

    const iconSvg = type === 'success'
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';

    container.innerHTML = `<div class="alert alert-${type} animate-fadeIn">${iconSvg}<span>${message}</span></div>`;
    setTimeout(() => container.innerHTML = '', 4000);
}

// ============================================
// AUTH
// ============================================
async function checkAuth() {
    try {
        const res = await fetch('/api/auth-status', { credentials: 'include' });
        const data = await res.json();

        if (!data.authenticated) {
            window.location.href = '/';
            return false;
        }

        state.user = data.user;
        return true;
    } catch (err) {
        window.location.href = '/';
        return false;
    }
}

document.getElementById('logoutBtn')?.addEventListener('click', async () => {
    try {
        await fetch('/api/logout', { method: 'POST', credentials: 'include' });
        window.location.href = '/';
    } catch (err) {
        showAlert('Logout failed');
    }
});

// ============================================
// DATE & GREETING
// ============================================
function updateGreeting() {
    const hour = new Date().getHours();
    let greeting = 'Morning';
    if (hour >= 12 && hour < 17) greeting = 'Afternoon';
    else if (hour >= 17) greeting = 'Evening';

    const greetingEl = document.getElementById('greeting');
    if (greetingEl) greetingEl.textContent = greeting;

    const dateEl = document.getElementById('dateDisplay');
    if (dateEl) {
        dateEl.textContent = new Date().toLocaleDateString('en-US', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
    }
}

// ============================================
// LOAD USER DATA
// ============================================
async function loadUserData() {
    try {
        const res = await fetch('/api/user-data', { credentials: 'include' });
        const data = await res.json();

        state.profile = data.profile;
        state.todayLog = data.todayLog || { Water_ML: 0, Calories_In: 0, Protein_G: 0, Carbs_G: 0, Fat_G: 0 };
        state.weightHistory = data.weightHistory || [];
        state.recentLogs = data.recentLogs || [];

        // Load workouts
        const workoutsRes = await fetch('/api/workouts', { credentials: 'include' });
        const workoutsData = await workoutsRes.json();
        state.workouts = workoutsData.workouts || [];

        updateUI();
        initAllCharts();
        renderWorkoutPlans();
        renderWorkoutHistory();

        document.getElementById('loadingOverlay').style.display = 'none';
    } catch (err) {
        console.error('Failed to load user data:', err);
        document.getElementById('loadingOverlay').style.display = 'none';
    }
}

// ============================================
// UPDATE UI
// ============================================
function updateUI() {
    // Username
    const userNameEl = document.getElementById('userName');
    if (userNameEl && state.user) userNameEl.textContent = state.user.username;

    const mobileUserEl = document.getElementById('mobileUserName');
    if (mobileUserEl && state.user) mobileUserEl.textContent = state.user.username;

    // Profile stats
    if (state.profile) {
        const p = state.profile;
        setText('currentWeight', p.CurrentWeight_KG ? p.CurrentWeight_KG.toFixed(1) : '--');
        setText('calorieTarget', Math.round(p.TargetCalories || p.TDEE || 2000));
    }

    // Today's log
    if (state.todayLog) {
        const log = state.todayLog;
        setText('waterValue', log.Water_ML || 0);
        setText('caloriesConsumed', log.Calories_In || 0);
        setText('proteinValue', (log.Protein_G || 0) + 'g');
        setText('carbsValue', (log.Carbs_G || 0) + 'g');
        setText('fatValue', (log.Fat_G || 0) + 'g');

        // Water fill visual
        const waterFill = document.getElementById('waterFill');
        if (waterFill) {
            const percent = Math.min(100, (log.Water_ML / 2500) * 100);
            waterFill.style.height = percent + '%';
        }
    }

    // Workout stats
    const weekWorkouts = state.workouts.filter(w => {
        const wDate = new Date(w.WorkoutDate);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return wDate >= weekAgo;
    });

    setText('totalWorkouts', weekWorkouts.length);
    setText('caloriesBurned', weekWorkouts.reduce((sum, w) => sum + (w.CaloriesBurned || 0), 0));
    setText('totalMinutes', weekWorkouts.reduce((sum, w) => sum + (w.DurationMin || 0), 0));

    // Update nutrition page
    updateNutritionPage();

    // Update progress page
    updateProgressPage();

    // Recent activity
    renderRecentActivity();
}

function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

function updateNutritionPage() {
    const log = state.todayLog || {};
    const protein = log.Protein_G || 0;
    const carbs = log.Carbs_G || 0;
    const fat = log.Fat_G || 0;

    // Targets (can be calculated from profile later)
    const proteinTarget = 150;
    const carbsTarget = 250;
    const fatTarget = 65;

    setText('proteinTotal', `${protein} / ${proteinTarget}g`);
    setText('carbsTotal', `${carbs} / ${carbsTarget}g`);
    setText('fatTotal', `${fat} / ${fatTarget}g`);

    const proteinBar = document.getElementById('proteinBar');
    const carbsBar = document.getElementById('carbsBar');
    const fatBar = document.getElementById('fatBar');

    if (proteinBar) proteinBar.style.width = Math.min(100, (protein / proteinTarget) * 100) + '%';
    if (carbsBar) carbsBar.style.width = Math.min(100, (carbs / carbsTarget) * 100) + '%';
    if (fatBar) fatBar.style.width = Math.min(100, (fat / fatTarget) * 100) + '%';
}

function updateProgressPage() {
    if (state.weightHistory.length > 0) {
        const startWeight = state.weightHistory[0]?.Weight_KG || 0;
        const currentWeight = state.profile?.CurrentWeight_KG || startWeight;
        const goalWeight = state.profile?.Goal === 'cut' ? startWeight - 10 : startWeight + 5;

        setText('startWeight', startWeight.toFixed(1) + ' kg');
        setText('goalWeight', goalWeight.toFixed(1) + ' kg');

        const progress = Math.abs(startWeight - currentWeight);
        const total = Math.abs(startWeight - goalWeight);
        const percent = total > 0 ? Math.min(100, (progress / total) * 100) : 0;

        const fillEl = document.getElementById('goalProgressFill');
        if (fillEl) fillEl.style.width = percent + '%';

        setText('weightLost', progress.toFixed(1) + ' kg');
        setText('weightRemaining', Math.max(0, total - progress).toFixed(1) + ' kg');
    }
}

// ============================================
// CHARTS
// ============================================
function getChartColors() {
    const isDark = document.body.classList.contains('dark-mode');
    return {
        text: isDark ? '#f8fafc' : '#0f172a',
        muted: isDark ? '#64748b' : '#94a3b8',
        grid: isDark ? '#334155' : '#e2e8f0',
        blue: '#3b82f6',
        green: '#10b981',
        orange: '#f97316',
        purple: '#8b5cf6',
        cyan: '#06b6d4'
    };
}

function initAllCharts() {
    initCalorieChart();
    initWeightChart();
    initActivityChart();
    initNutritionChart();
    initProgressCharts();
}

function initCalorieChart() {
    const canvas = document.getElementById('calorieChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const colors = getChartColors();
    const consumed = state.todayLog?.Calories_In || 0;
    const target = state.profile?.TargetCalories || 2000;
    const remaining = Math.max(0, target - consumed);

    if (state.charts.calorie) state.charts.calorie.destroy();

    state.charts.calorie = new Chart(ctx, {
        type: 'doughnut',
        data: {
            datasets: [{
                data: [consumed, remaining],
                backgroundColor: [consumed > target ? '#ef4444' : colors.blue, colors.grid],
                borderWidth: 0,
                cutout: '78%'
            }]
        },
        options: {
            responsive: false,
            plugins: { legend: { display: false }, tooltip: { enabled: false } }
        }
    });
}

function initWeightChart() {
    const canvas = document.getElementById('weightChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const colors = getChartColors();

    const labels = state.weightHistory.map(w => {
        return new Date(w.RecordDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    });
    const data = state.weightHistory.map(w => w.Weight_KG);

    if (state.charts.weight) state.charts.weight.destroy();

    state.charts.weight = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Weight (kg)',
                data,
                borderColor: colors.blue,
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: colors.blue,
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { color: colors.grid }, ticks: { color: colors.muted } },
                y: { grid: { color: colors.grid }, ticks: { color: colors.muted } }
            }
        }
    });
}

function initActivityChart() {
    const canvas = document.getElementById('activityChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const colors = getChartColors();

    // Get last 7 days
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const labels = [];
    const data = [];

    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        labels.push(days[date.getDay()]);

        const dayWorkouts = state.workouts.filter(w => {
            const wDate = new Date(w.WorkoutDate);
            return wDate.toDateString() === date.toDateString();
        });

        data.push(dayWorkouts.reduce((sum, w) => sum + (w.DurationMin || 0), 0));
    }

    if (state.charts.activity) state.charts.activity.destroy();

    state.charts.activity = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Minutes',
                data,
                backgroundColor: data.map(d => d > 0 ? colors.green : colors.grid),
                borderRadius: 8,
                borderSkipped: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { display: false }, ticks: { color: colors.muted } },
                y: { grid: { color: colors.grid }, ticks: { color: colors.muted }, beginAtZero: true }
            }
        }
    });
}

function initNutritionChart() {
    const canvas = document.getElementById('nutritionChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const colors = getChartColors();
    const log = state.todayLog || {};

    if (state.charts.nutrition) state.charts.nutrition.destroy();

    state.charts.nutrition = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Protein', 'Carbs', 'Fat'],
            datasets: [{
                data: [log.Protein_G || 0, log.Carbs_G || 0, log.Fat_G || 0],
                backgroundColor: [colors.green, colors.orange, colors.purple],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { color: colors.text, padding: 15 } }
            }
        }
    });
}

function initProgressCharts() {
    // Weight Progress Chart
    const weightCanvas = document.getElementById('weightProgressChart');
    if (weightCanvas) {
        const ctx = weightCanvas.getContext('2d');
        const colors = getChartColors();

        const labels = state.weightHistory.map(w => {
            return new Date(w.RecordDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
        const data = state.weightHistory.map(w => w.Weight_KG);

        if (state.charts.weightProgress) state.charts.weightProgress.destroy();

        state.charts.weightProgress = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: 'Weight (kg)',
                    data,
                    borderColor: colors.blue,
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { grid: { color: colors.grid }, ticks: { color: colors.muted } },
                    y: { grid: { color: colors.grid }, ticks: { color: colors.muted } }
                }
            }
        });
    }

    // Calories Progress Chart
    const caloriesCanvas = document.getElementById('caloriesProgressChart');
    if (caloriesCanvas) {
        const ctx = caloriesCanvas.getContext('2d');
        const colors = getChartColors();

        const logs = [...state.recentLogs].reverse();
        const labels = logs.map(l => new Date(l.LogDate).toLocaleDateString('en-US', { weekday: 'short' }));
        const data = logs.map(l => l.Calories_In || 0);

        if (state.charts.caloriesProgress) state.charts.caloriesProgress.destroy();

        state.charts.caloriesProgress = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Calories',
                    data,
                    backgroundColor: colors.orange,
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { grid: { display: false }, ticks: { color: colors.muted } },
                    y: { grid: { color: colors.grid }, ticks: { color: colors.muted }, beginAtZero: true }
                }
            }
        });
    }
}

// ============================================
// WORKOUT PLANS
// ============================================
function renderWorkoutPlans() {
    const grid = document.getElementById('workoutPlansGrid');
    if (!grid) return;

    const plans = db.getWorkoutPlans();

    grid.innerHTML = plans.map(plan => `
        <div class="workout-plan-card" data-plan-id="${plan.id}">
            <div class="workout-plan-header">
                <h3 class="workout-plan-title">${plan.name}</h3>
                <span class="workout-plan-badge ${plan.type}">${plan.type}</span>
            </div>
            <p class="workout-plan-desc">${plan.description}</p>
            <div class="workout-plan-meta">
                <span>${plan.duration} min</span>
                <span>${plan.difficulty}</span>
                <span>${plan.exercises.length} exercises</span>
            </div>
        </div>
    `).join('');

    // Add click handlers
    grid.querySelectorAll('.workout-plan-card').forEach(card => {
        card.addEventListener('click', () => {
            const planId = parseInt(card.dataset.planId);
            showPlanDetail(planId);
        });
    });
}

function showPlanDetail(planId) {
    const plan = db.getWorkoutPlanById(planId);
    if (!plan) return;

    document.getElementById('planDetailTitle').textContent = plan.name;
    document.getElementById('planDetailContent').innerHTML = `
        <p class="text-secondary" style="margin-bottom: 1.5rem;">${plan.description}</p>
        <div style="margin-bottom: 1rem;">
            <strong>Duration:</strong> ${plan.duration} minutes | <strong>Difficulty:</strong> ${plan.difficulty}
        </div>
        <h4 style="margin-bottom: 1rem;">Exercises</h4>
        <div class="exercise-list">
            ${plan.exercises.map((ex, i) => `
                <div class="activity-item">
                    <div class="activity-icon">
                        <span style="color: white; font-weight: bold;">${i + 1}</span>
                    </div>
                    <div class="activity-info">
                        <div class="activity-name">${ex.name}</div>
                        <div class="activity-meta">${ex.sets} sets x ${ex.reps}${ex.rest ? ' | Rest: ' + ex.rest : ''}</div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;

    document.getElementById('startWorkoutBtn').onclick = () => {
        closeModal('planDetailModal');
        openModal('workoutModal');
        document.getElementById('workoutType').value = plan.type;
        document.getElementById('workoutDuration').value = plan.duration;
    };

    openModal('planDetailModal');
}

function renderWorkoutHistory() {
    const list = document.getElementById('workoutHistoryList');
    if (!list) return;

    if (state.workouts.length === 0) {
        list.innerHTML = '<p class="text-muted">No workouts logged yet</p>';
        return;
    }

    list.innerHTML = state.workouts.map(w => `
        <div class="workout-history-item">
            <div class="workout-history-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43L16.29 22l2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z"></path>
                </svg>
            </div>
            <div class="workout-history-info">
                <div class="workout-history-title">${w.WorkoutType.charAt(0).toUpperCase() + w.WorkoutType.slice(1)}</div>
                <div class="workout-history-meta">${new Date(w.WorkoutDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</div>
            </div>
            <div class="workout-history-stats">
                <div class="workout-history-duration">${w.DurationMin} min</div>
                <div class="workout-history-calories">${w.CaloriesBurned || 0} kcal</div>
            </div>
        </div>
    `).join('');
}

function renderRecentActivity() {
    const list = document.getElementById('recentActivity');
    if (!list) return;

    const recent = state.workouts.slice(0, 3);

    if (recent.length === 0) {
        list.innerHTML = '<p class="text-muted">No recent activity</p>';
        return;
    }

    list.innerHTML = recent.map(w => `
        <div class="activity-item">
            <div class="activity-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
                </svg>
            </div>
            <div class="activity-info">
                <div class="activity-name">${w.WorkoutType}</div>
                <div class="activity-meta">${w.DurationMin} min - ${new Date(w.WorkoutDate).toLocaleDateString()}</div>
            </div>
        </div>
    `).join('');
}

// Workout tabs
document.querySelectorAll('.workout-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.workout-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        document.querySelectorAll('.workout-content').forEach(c => c.classList.remove('active'));
        document.getElementById(`workout-${tab.dataset.tab}`).classList.add('active');
    });
});

// ============================================
// MODALS
// ============================================
function openModal(id) {
    document.getElementById(id)?.classList.add('active');
}

function closeModal(id) {
    document.getElementById(id)?.classList.remove('active');
}

document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
        btn.closest('.modal-overlay').classList.remove('active');
    });
});

document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('active');
    });
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
    }
});

// ============================================
// WATER CONTROLS
// ============================================
document.getElementById('waterPlus')?.addEventListener('click', () => updateWater(250));
document.getElementById('waterMinus')?.addEventListener('click', () => updateWater(-250));

async function updateWater(amount) {
    try {
        const res = await fetch('/api/water', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ amount })
        });
        const data = await res.json();
        if (res.ok) {
            state.todayLog.Water_ML = data.water;
            updateUI();
        }
    } catch (err) {
        showAlert('Failed to update water');
    }
}

// ============================================
// FORMS
// ============================================
// Weight form
document.getElementById('logWeightBtn')?.addEventListener('click', () => {
    document.getElementById('weightDate').value = new Date().toISOString().split('T')[0];
    openModal('weightModal');
});

document.getElementById('weightForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const weight = parseFloat(document.getElementById('inputWeight').value);
    const date = document.getElementById('weightDate').value;

    try {
        const res = await fetch('/api/log-weight', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ weight, date })
        });
        if (res.ok) {
            closeModal('weightModal');
            showAlert('Weight logged!', 'success');
            await loadUserData();
        }
    } catch (err) {
        showAlert('Failed to log weight');
    }
});

// Calorie form
document.getElementById('addCaloriesBtn')?.addEventListener('click', () => openModal('calorieModal'));
document.getElementById('addMealBtn')?.addEventListener('click', () => openModal('calorieModal'));

document.getElementById('calorieForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const calories = parseInt(document.getElementById('inputCalories').value) || 0;
    const protein = parseInt(document.getElementById('inputProtein').value) || 0;
    const carbs = parseInt(document.getElementById('inputCarbs').value) || 0;
    const fat = parseInt(document.getElementById('inputFat').value) || 0;

    const current = state.todayLog || {};

    try {
        const res = await fetch('/api/update-log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                calories: (current.Calories_In || 0) + calories,
                protein: (current.Protein_G || 0) + protein,
                carbs: (current.Carbs_G || 0) + carbs,
                fat: (current.Fat_G || 0) + fat
            })
        });
        if (res.ok) {
            closeModal('calorieModal');
            document.getElementById('calorieForm').reset();
            showAlert('Meal logged!', 'success');
            await loadUserData();
        }
    } catch (err) {
        showAlert('Failed to log meal');
    }
});

// Workout form
document.getElementById('logWorkoutBtn')?.addEventListener('click', () => openModal('workoutModal'));

document.getElementById('workoutForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const type = document.getElementById('workoutType').value;
    const duration = parseInt(document.getElementById('workoutDuration').value);
    const caloriesBurned = parseInt(document.getElementById('workoutCalories').value) || 0;
    const notes = document.getElementById('workoutNotes').value;

    try {
        const res = await fetch('/api/workout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ type, duration, caloriesBurned, notes })
        });
        if (res.ok) {
            closeModal('workoutModal');
            document.getElementById('workoutForm').reset();
            showAlert('Workout logged!', 'success');
            await loadUserData();
        }
    } catch (err) {
        showAlert('Failed to log workout');
    }
});

// ============================================
// CSV EXPORT (Thesis Requirement)
// ============================================
document.getElementById('exportDataBtn')?.addEventListener('click', exportDataToCSV);

function exportDataToCSV() {
    const rows = [];

    // Header
    rows.push(['FitPro Data Export', '', '', '', '']);
    rows.push(['Generated:', new Date().toLocaleString(), '', '', '']);
    rows.push(['User:', state.user?.username || 'Unknown', '', '', '']);
    rows.push(['', '', '', '', '']);

    // Profile Section
    rows.push(['PROFILE INFORMATION', '', '', '', '']);
    rows.push(['Field', 'Value', '', '', '']);
    if (state.profile) {
        rows.push(['Age', state.profile.Age || '']);
        rows.push(['Gender', state.profile.Gender || '']);
        rows.push(['Height (cm)', state.profile.Height_CM || '']);
        rows.push(['Current Weight (kg)', state.profile.CurrentWeight_KG || '']);
        rows.push(['Activity Level', state.profile.ActivityLevel || '']);
        rows.push(['Goal', state.profile.Goal || '']);
        rows.push(['BMR', state.profile.BMR || '']);
        rows.push(['TDEE', state.profile.TDEE || '']);
        rows.push(['Target Calories', state.profile.TargetCalories || '']);
    }
    rows.push(['', '', '', '', '']);

    // Weight History
    rows.push(['WEIGHT HISTORY', '', '', '', '']);
    rows.push(['Date', 'Weight (kg)', '', '', '']);
    state.weightHistory.forEach(w => {
        rows.push([new Date(w.RecordDate).toLocaleDateString(), w.Weight_KG]);
    });
    rows.push(['', '', '', '', '']);

    // Workout History
    rows.push(['WORKOUT HISTORY', '', '', '', '']);
    rows.push(['Date', 'Type', 'Duration (min)', 'Calories Burned', 'Notes']);
    state.workouts.forEach(w => {
        rows.push([
            new Date(w.WorkoutDate).toLocaleDateString(),
            w.WorkoutType,
            w.DurationMin,
            w.CaloriesBurned || 0,
            w.Notes || ''
        ]);
    });
    rows.push(['', '', '', '', '']);

    // Nutrition Logs
    rows.push(['NUTRITION LOGS', '', '', '', '']);
    rows.push(['Date', 'Calories', 'Protein (g)', 'Carbs (g)', 'Fat (g)', 'Water (ml)']);
    state.recentLogs.forEach(l => {
        rows.push([
            new Date(l.LogDate).toLocaleDateString(),
            l.Calories_In,
            l.Protein_G,
            l.Carbs_G,
            l.Fat_G,
            l.Water_ML
        ]);
    });

    // Convert to CSV string
    const csvContent = rows.map(row =>
        row.map(cell => {
            const str = String(cell);
            return str.includes(',') || str.includes('"') || str.includes('\n')
                ? `"${str.replace(/"/g, '""')}"`
                : str;
        }).join(',')
    ).join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `fitpro_data_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showAlert('Data exported successfully!', 'success');
}

// ============================================
// SETTINGS - BMR/TDEE CALCULATOR (Mifflin-St Jeor)
// ============================================
function calculateBMR(weight, height, age, gender) {
    if (!weight || !height || !age || !gender) return null;
    if (gender === 'male') {
        return (10 * weight) + (6.25 * height) - (5 * age) + 5;
    } else {
        return (10 * weight) + (6.25 * height) - (5 * age) - 161;
    }
}

function calculateTDEE(bmr, activityLevel) {
    if (!bmr || !activityLevel) return null;
    return bmr * parseFloat(activityLevel);
}

function calculateTargetCalories(tdee, goal) {
    if (!tdee) return null;
    if (goal === 'cut') return tdee - 500;
    if (goal === 'bulk') return tdee + 300;
    return tdee;
}

function calculateBMI(weight, height) {
    if (!weight || !height) return null;
    const heightM = height / 100;
    return weight / (heightM * heightM);
}

function updateSettingsPreview() {
    const age = parseInt(document.getElementById('profileAge')?.value);
    const gender = document.getElementById('profileGender')?.value;
    const height = parseFloat(document.getElementById('profileHeight')?.value);
    const weight = parseFloat(document.getElementById('profileWeight')?.value);
    const activityLevel = document.getElementById('profileActivity')?.value;
    const goal = document.getElementById('profileGoal')?.value;

    const bmr = calculateBMR(weight, height, age, gender);
    const tdee = calculateTDEE(bmr, activityLevel);
    const target = calculateTargetCalories(tdee, goal);
    const bmi = calculateBMI(weight, height);

    const previewBMR = document.getElementById('previewBMR');
    const previewTDEE = document.getElementById('previewTDEE');
    const previewTarget = document.getElementById('previewTarget');
    const previewBMI = document.getElementById('previewBMI');

    if (previewBMR) previewBMR.textContent = bmr ? Math.round(bmr) : '--';
    if (previewTDEE) previewTDEE.textContent = tdee ? Math.round(tdee) : '--';
    if (previewTarget) previewTarget.textContent = target ? Math.round(target) : '--';
    if (previewBMI) previewBMI.textContent = bmi ? bmi.toFixed(1) : '--';
}

function showSettingsAlert(message, type = 'error') {
    const container = document.getElementById('settingsAlertContainer');
    if (!container) return;

    const iconSvg = type === 'success'
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';

    container.innerHTML = `
        <div class="alert alert-${type} animate-fadeIn">
            ${iconSvg}
            <span>${message}</span>
        </div>
    `;

    setTimeout(() => {
        container.innerHTML = '';
    }, 5000);
}

function loadProfileToSettings() {
    if (!appState.profile) return;
    const p = appState.profile;

    const profileAge = document.getElementById('profileAge');
    const profileGender = document.getElementById('profileGender');
    const profileHeight = document.getElementById('profileHeight');
    const profileWeight = document.getElementById('profileWeight');
    const profileActivity = document.getElementById('profileActivity');
    const profileGoal = document.getElementById('profileGoal');

    if (p.Age && profileAge) profileAge.value = p.Age;
    if (p.Gender && profileGender) profileGender.value = p.Gender;
    if (p.Height_CM && profileHeight) profileHeight.value = p.Height_CM;
    if (p.CurrentWeight_KG && profileWeight) profileWeight.value = p.CurrentWeight_KG;
    if (p.ActivityLevel && profileActivity) profileActivity.value = p.ActivityLevel;
    if (p.Goal && profileGoal) profileGoal.value = p.Goal;

    updateSettingsPreview();
}

function initSettingsPage() {
    // Add event listeners for live preview
    ['profileAge', 'profileGender', 'profileHeight', 'profileWeight', 'profileActivity', 'profileGoal'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', updateSettingsPreview);
            el.addEventListener('change', updateSettingsPreview);
        }
    });

    // Profile form submit
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('saveProfileBtn');
            if (btn) btn.disabled = true;

            const data = {
                age: parseInt(document.getElementById('profileAge').value) || null,
                gender: document.getElementById('profileGender').value || null,
                height: parseFloat(document.getElementById('profileHeight').value) || null,
                weight: parseFloat(document.getElementById('profileWeight').value) || null,
                activityLevel: parseFloat(document.getElementById('profileActivity').value) || null,
                goal: document.getElementById('profileGoal').value || null
            };

            try {
                const res = await fetch('/api/update-profile', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify(data)
                });

                const result = await res.json();

                if (res.ok) {
                    showSettingsAlert('Profile saved successfully!', 'success');
                    // Reload user data to update dashboard
                    await loadUserData();
                } else {
                    showSettingsAlert(result.error || 'Failed to save profile');
                }
            } catch (err) {
                showSettingsAlert('Connection error. Please try again.');
            }

            if (btn) btn.disabled = false;
        });
    }

    // Password form submit
    const passwordForm = document.getElementById('passwordForm');
    if (passwordForm) {
        passwordForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const currentPassword = document.getElementById('currentPassword').value;
            const newPassword = document.getElementById('newPassword').value;
            const confirmNewPassword = document.getElementById('confirmNewPassword').value;

            if (newPassword !== confirmNewPassword) {
                showSettingsAlert('New passwords do not match');
                return;
            }

            const btn = document.getElementById('updatePasswordBtn');
            if (btn) btn.disabled = true;

            try {
                const res = await fetch('/api/update-password', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ currentPassword, newPassword })
                });

                const result = await res.json();

                if (res.ok) {
                    showSettingsAlert('Password updated successfully!', 'success');
                    passwordForm.reset();
                } else {
                    showSettingsAlert(result.error || 'Failed to update password');
                }
            } catch (err) {
                showSettingsAlert('Connection error. Please try again.');
            }

            if (btn) btn.disabled = false;
        });
    }

    // Load current profile data
    loadProfileToSettings();
}

// ============================================
// INITIALIZE
// ============================================
async function init() {
    const authed = await checkAuth();
    if (authed) {
        updateGreeting();
        await loadUserData();
        initSettingsPage();
    }
}

init();
