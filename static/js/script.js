let tasks = [];
let currentFilter = "all";
let editingTaskId = null;

const taskList = document.getElementById("taskList");
const taskModal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");

// Load tasks
async function loadTasks() {
    try {
        const response = await fetch("/api/tasks");
        tasks = await response.json();
        renderTasks();
    } catch (error) {
        console.error("Error loading tasks:", error);
    }
}

// Display tasks
function renderTasks() {
    taskList.innerHTML = "";

    const searchValue =
        document.getElementById("searchTask").value.toLowerCase();

    let filteredTasks = tasks.filter(task => {
        const matchesFilter =
            currentFilter === "all" ||
            (currentFilter === "pending" && !task.completed) ||
            (currentFilter === "completed" && task.completed);

        const matchesSearch =
            task.name.toLowerCase().includes(searchValue) ||
            task.subject.toLowerCase().includes(searchValue);

        return matchesFilter && matchesSearch;
    });

    const sortValue = document.getElementById("sortTasks").value;

    if (sortValue === "date") {
        filteredTasks.sort((a, b) =>
            a.date.localeCompare(b.date)
        );
    }

    if (sortValue === "priority") {
        const priorityOrder = {
            High: 1,
            Medium: 2,
            Low: 3
        };

        filteredTasks.sort((a, b) =>
            priorityOrder[a.priority] - priorityOrder[b.priority]
        );
    }

    if (sortValue === "name") {
        filteredTasks.sort((a, b) =>
            a.name.localeCompare(b.name)
        );
    }

    if (filteredTasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-message">
                <span>📖</span>
                <h3>No matching tasks!</h3>
                <p>Try another search.</p>
            </div>`;
    }

    filteredTasks.forEach(task => {
        const div = document.createElement("div");
        div.className = "task-item";

        const name = document.createElement("h3");
        name.textContent = task.name;

        const details = document.createElement("p");
        details.textContent =
            `${task.subject} | ${task.date} | ${task.priority}`;

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.onclick = () => editTask(task);

        const completeButton = document.createElement("button");
        completeButton.textContent =
            task.completed ? "Undo" : "Complete";
        completeButton.onclick = () => toggleTask(task);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.onclick = () => deleteTask(task.id);

        div.append(name, details, editButton,
            completeButton, deleteButton);

        taskList.appendChild(div);
    });

    updateStats();
    updateSmartRecommendations();
    updateAnalytics();
    renderCalendar();
}
let filteredTasks = [...tasks];
    if (filteredTasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-message">
                <span>📖</span>
                <h3>No tasks yet!</h3>
                <p>Add your first study task to get started.</p>
            </div>`;
    }

    filteredTasks.forEach(task => {
        const div = document.createElement("div");
        div.className = "task-item";

        const name = document.createElement("h3");
        name.textContent = task.name;

        const details = document.createElement("p");
        details.textContent =
            `${task.subject} | ${task.date} | ${task.priority}`;

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.onclick = () => editTask(task);

        const completeButton = document.createElement("button");
        completeButton.textContent =
            task.completed ? "Undo" : "Complete";
        completeButton.onclick = () => toggleTask(task);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.onclick = () => deleteTask(task.id);

        div.append(name, details, editButton, completeButton, deleteButton);
        taskList.appendChild(div);
    });

    updateStats();


// Add or update task
taskForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const taskData = {
        name: document.getElementById("taskName").value.trim(),
        subject: document.getElementById("taskSubject").value.trim(),
        date: document.getElementById("taskDate").value,
        priority: document.getElementById("taskPriority").value
    };

    try {
        let response;

        if (editingTaskId !== null) {
            response = await fetch(`/api/tasks/${editingTaskId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(taskData)
            });
        } else {
            response = await fetch("/api/tasks", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(taskData)
            });
        }

        if (!response.ok) {
            alert("Unable to save task.");
            return;
        }

        taskForm.reset();
        editingTaskId = null;
        taskModal.style.display = "none";

        document.querySelector("#taskModal h2").textContent = "Add New Task";
        taskForm.querySelector("button[type='submit']").textContent = "Save Task";

        await loadTasks();

    } catch (error) {
        alert("Something went wrong.");
        console.error(error);
    }
});

// Edit task
function editTask(task) {
    editingTaskId = task.id;

    document.getElementById("taskName").value = task.name;
    document.getElementById("taskSubject").value = task.subject;
    document.getElementById("taskDate").value = task.date;
    document.getElementById("taskPriority").value = task.priority;

    document.querySelector("#taskModal h2").textContent = "Edit Task";
    taskForm.querySelector("button[type='submit']").textContent = "Update Task";

    taskModal.style.display = "block";
}

// Complete or undo task
async function toggleTask(task) {
    await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            completed: !task.completed
        })
    });

    await loadTasks();
}

// Delete task
async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;

    await fetch(`/api/tasks/${id}`, {
        method: "DELETE"
    });

    await loadTasks();
}

// Update statistics
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("pendingTasks").textContent = pending;
    document.getElementById("completedTasks").textContent = completed;

    const percentage = total === 0 ? 0 :
        Math.round((completed / total) * 100);

    document.getElementById("progressFill").style.width =
        percentage + "%";

    document.getElementById("progressText").textContent =
        percentage + "% Completed";
}

// Open Add Task modal
document.getElementById("addTaskBtn").onclick = function() {
    editingTaskId = null;
    taskForm.reset();

    document.querySelector("#taskModal h2").textContent = "Add New Task";
    taskForm.querySelector("button[type='submit']").textContent = "Save Task";

    taskModal.style.display = "block";
};

// Close modal
document.getElementById("closeModal").onclick = function() {
    taskModal.style.display = "none";
    editingTaskId = null;
    taskForm.reset();
};

// Filters
document.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", function() {
        currentFilter = this.dataset.filter;

        document.querySelectorAll(".filter").forEach(btn => {
            btn.classList.remove("active");
        });

        this.classList.add("active");
        renderTasks();
    });
});
document.getElementById("searchTask").addEventListener(
    "input", renderTasks
);

document.getElementById("sortTasks").addEventListener(
    "change", renderTasks
);
// Start application
loadTasks();
// =================================
// STUDYFLOW DARK / LIGHT MODE
// =================================

const themeToggle = document.getElementById("themeToggle");

function applyTheme(theme) {

    document.body.classList.toggle(
        "dark-mode",
        theme === "dark"
    );

    if (themeToggle) {
        themeToggle.textContent =
            theme === "dark"
                ? "☀️ Light Mode"
                : "🌙 Dark Mode";
    }

    localStorage.setItem("theme", theme);
}

// Load saved theme
const savedTheme = localStorage.getItem("theme") || "light";

applyTheme(savedTheme);

// Toggle theme
if (themeToggle) {

    themeToggle.addEventListener("click", function () {

        const isDark =
            document.body.classList.contains("dark-mode");

        applyTheme(isDark ? "light" : "dark");

    });

}
// =================================
// ACADEMIC PERFORMANCE ANALYTICS
// =================================

function updateAnalytics() {

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);

    const overdue = tasks.filter(task =>
        task.date &&
        !task.completed &&
        new Date(task.date + "T00:00:00") < today
    );

    const upcoming = tasks.filter(task => {
        if (!task.date || task.completed) return false;

        const date = new Date(task.date + "T00:00:00");
        return date >= today && date <= nextWeek;
    });

    const completed = tasks.filter(task => task.completed).length;
    const pending = tasks.length - completed;

    const rate = tasks.length
        ? Math.round((completed / tasks.length) * 100)
        : 0;

    document.getElementById("overdueTasks").textContent = overdue.length;
    document.getElementById("upcomingTasks").textContent = upcoming.length;
    document.getElementById("completionRate").textContent = rate + "%";

    updateAnalyticsCharts(completed, pending);
    generateStudyInsight(overdue.length, upcoming.length, rate);
}


// =================================
// CHART GENERATION
// =================================

let completionChartInstance = null;
let subjectChartInstance = null;
let priorityChartInstance = null;

function updateAnalyticsCharts(completed, pending) {

    if (typeof Chart === "undefined") {
        console.error("Chart.js is not loaded.");
        return;
    }

    const completionCanvas = document.getElementById("completionChart");
    const subjectCanvas = document.getElementById("subjectChart");
    const priorityCanvas = document.getElementById("priorityChart");

    if (!completionCanvas || !subjectCanvas || !priorityCanvas) {
        console.error("Analytics chart canvas elements are missing.");
        return;
    }

    [completionChartInstance, subjectChartInstance, priorityChartInstance]
        .forEach(chart => {
            if (chart) chart.destroy();
        });

    completionChartInstance = new Chart(completionCanvas, {
        type: "doughnut",
        data: {
            labels: ["Completed", "Pending"],
            datasets: [{
                data: [completed, pending],
                backgroundColor: ["#22c55e", "#6366f1"]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });

    const subjects = {};

    tasks.forEach(task => {
        const subject = task.subject || "Other";
        subjects[subject] = (subjects[subject] || 0) + 1;
    });

    subjectChartInstance = new Chart(subjectCanvas, {
        type: "bar",
        data: {
            labels: Object.keys(subjects),
            datasets: [{
                label: "Tasks",
                data: Object.values(subjects),
                backgroundColor: "#6366f1"
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });

    const priorities = {
        High: 0,
        Medium: 0,
        Low: 0
    };

    tasks.forEach(task => {
        if (priorities[task.priority] !== undefined) {
            priorities[task.priority]++;
        }
    });

    priorityChartInstance = new Chart(priorityCanvas, {
        type: "pie",
        data: {
            labels: Object.keys(priorities),
            datasets: [{
                data: Object.values(priorities),
                backgroundColor: ["#ef4444", "#f59e0b", "#22c55e"]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}


// =================================
// SMART STUDY INSIGHTS
// =================================

function generateStudyInsight(overdue, upcoming, rate) {

    const insight = document.getElementById("studyInsight");

    if (!insight) return;

    if (tasks.length === 0) {
        insight.textContent = "Add study tasks to receive academic insights.";
    }
    else if (overdue > 0) {
        insight.textContent =
            `You have ${overdue} overdue tasks. Review your pending deadlines.`;
    }
    else if (rate === 100) {
        insight.textContent =
            "Excellent! You have completed all your current tasks.";
    }
    else if (upcoming > 0) {
        insight.textContent =
            `You have ${upcoming} upcoming deadlines in the next 7 days.`;
    }
    else {
        insight.textContent =
            "Keep progressing! Update your tasks regularly to track your study performance.";
    }
}
// ===================================
// INTERACTIVE ACADEMIC CALENDAR
// ===================================

let calendarDate = new Date();
let selectedCalendarDate = getDateKey(new Date());

function getDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function renderCalendar() {

    const calendarDays = document.getElementById("calendarDays");
    const currentMonth = document.getElementById("currentMonth");

    if (!calendarDays || !currentMonth) return;

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    currentMonth.textContent = calendarDate.toLocaleString("en-US", {
        month: "long",
        year: "numeric"
    });

    calendarDays.innerHTML = "";

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const todayKey = getDateKey(new Date());

    // Empty spaces before the first day
    for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement("div");
        empty.className = "calendar-day empty";
        calendarDays.appendChild(empty);
    }

    // Generate calendar dates
    for (let day = 1; day <= totalDays; day++) {

        const date = new Date(year, month, day);
        const dateKey = getDateKey(date);

        const dayElement = document.createElement("div");
        dayElement.className = "calendar-day";

        if (dateKey === todayKey) {
            dayElement.classList.add("today");
        }

        if (dateKey === selectedCalendarDate) {
            dayElement.classList.add("selected");
        }

        const number = document.createElement("strong");
        number.textContent = day;

        dayElement.appendChild(number);

        // Find tasks for this date
        const dayTasks = tasks.filter(task => task.date === dateKey);

        dayTasks.slice(0, 2).forEach(task => {

            const taskElement = document.createElement("span");

            const overdue =
                !task.completed && dateKey < todayKey;

            taskElement.className = "calendar-task";

            if (task.completed) {
                taskElement.classList.add("completed");
            } else if (overdue) {
                taskElement.classList.add("overdue");
            } else {
                taskElement.classList.add("pending");
            }

            taskElement.textContent = task.name;

            dayElement.appendChild(taskElement);
        });

        if (dayTasks.length > 2) {
            const more = document.createElement("small");
            more.textContent = `+${dayTasks.length - 2} more`;
            dayElement.appendChild(more);
        }

        calendarDays.appendChild(dayElement);
    }

    renderSelectedDateTasks();
}


// DISPLAY TASKS FOR SELECTED DATE

function renderSelectedDateTasks() {

    const container = document.getElementById("selectedDateTasks");

    if (!container) return;

    container.innerHTML = "";

    const heading = document.createElement("p");
    heading.textContent = `Tasks for ${selectedCalendarDate}`;
    container.appendChild(heading);

    const selectedTasks = tasks.filter(
        task => task.date === selectedCalendarDate
    );

    if (selectedTasks.length === 0) {

        const message = document.createElement("p");
        message.textContent = "No tasks scheduled for this date.";
        container.appendChild(message);
        return;
    }

    selectedTasks.forEach(task => {

        const item = document.createElement("div");
        item.style.padding = "10px";
        item.style.marginTop = "8px";
        item.style.background = "white";
        item.style.borderRadius = "8px";

        const status = task.completed ? "Completed" : "Pending";

        item.textContent =
            `${task.name} | ${task.subject} | ${status}`;

        container.appendChild(item);
    });
}


// SELECT A DATE

document.getElementById("calendarDays").addEventListener("click", function(event) {

    const dayElement = event.target.closest(".calendar-day");

    if (!dayElement || dayElement.classList.contains("empty")) return;

    const allDays = [...this.querySelectorAll(".calendar-day")];
    const index = allDays.indexOf(dayElement);

    const firstDay = new Date(
        calendarDate.getFullYear(),
        calendarDate.getMonth(),
        1
    ).getDay();

    const selectedDay = index - firstDay + 1;

    if (selectedDay < 1) return;

    selectedCalendarDate = getDateKey(
        new Date(
            calendarDate.getFullYear(),
            calendarDate.getMonth(),
            selectedDay
        )
    );

    renderCalendar();
});


// MONTH NAVIGATION

document.getElementById("prevMonth").addEventListener("click", function() {

    calendarDate.setMonth(calendarDate.getMonth() - 1);

    renderCalendar();
});

document.getElementById("nextMonth").addEventListener("click", function() {

    calendarDate.setMonth(calendarDate.getMonth() + 1);

    renderCalendar();
});
// ======================================
// STUDY SESSION TRACKER
// ======================================

let studySeconds = 0;
let studyInterval = null;
let studyRunning = false;

const timerDisplay = document.getElementById("timerDisplay");
const studySubject = document.getElementById("studySubject");
const timerMessage = document.getElementById("timerMessage");

const startTimerBtn = document.getElementById("startTimer");
const pauseTimerBtn = document.getElementById("pauseTimer");
const resetTimerBtn = document.getElementById("resetTimer");
const saveSessionBtn = document.getElementById("saveSession");

function displayStudyTime() {

    let hours = Math.floor(studySeconds / 3600);
    let minutes = Math.floor((studySeconds % 3600) / 60);
    let seconds = studySeconds % 60;

    timerDisplay.textContent =
        String(hours).padStart(2, "0") + ":" +
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
}

startTimerBtn.addEventListener("click", function () {

    if (!studySubject.value) {
        timerMessage.textContent = "Please select a subject first.";
        return;
    }

    if (studyRunning) return;

    studyRunning = true;

    timerMessage.textContent = "Your study session is running!";

    studyInterval = setInterval(function () {

        studySeconds++;

        displayStudyTime();

    }, 1000);

});

pauseTimerBtn.addEventListener("click", function () {

    if (!studyRunning) return;

    clearInterval(studyInterval);

    studyRunning = false;

    timerMessage.textContent = "Study session paused.";

});

resetTimerBtn.addEventListener("click", function () {

    clearInterval(studyInterval);

    studyRunning = false;
    studySeconds = 0;

    displayStudyTime();

    timerMessage.textContent = "Timer reset successfully.";

});

saveSessionBtn.addEventListener("click", async function () {

    if (studyRunning) {
        timerMessage.textContent = "Pause the timer before saving.";
        return;
    }

    if (!studySubject.value) {
        timerMessage.textContent = "Please select a subject.";
        return;
    }

    if (studySeconds < 60) {
        timerMessage.textContent = "Study for at least one minute before saving.";
        return;
    }

    const duration = Math.floor(studySeconds / 60);

    const today = new Date();
    const sessionDate =
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0") + "-" +
        String(today.getDate()).padStart(2, "0");

    try {

        const response = await fetch("/api/study-sessions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                subject: studySubject.value,
                duration: duration,
                session_date: sessionDate
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to save session.");
        }

        timerMessage.textContent = "Study session saved successfully!";

        clearInterval(studyInterval);

        studyRunning = false;
        studySeconds = 0;

        displayStudyTime();

        await loadStudySessions();

    } catch (error) {

        console.error("Session saving error:", error);

        timerMessage.textContent = error.message;

    }

});


// LOAD SAVED STUDY SESSIONS

async function loadStudySessions() {

    try {

        const response = await fetch("/api/study-sessions");

        if (!response.ok) {
            throw new Error("Unable to load study sessions.");
        }

        const sessions = await response.json();
        recommendationSessions = sessions;
        updateSmartRecommendations();
        updateStudyGoals();
        updateAdvancedReports();
        renderWeeklyStudyAnalytics(sessions);

        const history = document.getElementById("sessionHistory");

        document.getElementById("totalSessions").textContent =
            sessions.length;

        const totalMinutes = sessions.reduce(
            (total, session) => total + session.duration,
            0
        );

        document.getElementById("totalStudyTime").textContent =
            totalMinutes + " min";

        if (sessions.length === 0) {
            history.textContent = "No study sessions recorded yet.";
            return;
        }

        history.innerHTML = "";

        sessions.forEach(function (session) {

            const item = document.createElement("div");

            item.className = "session-item";

            const title = document.createElement("strong");
            title.textContent = session.subject;

            const details = document.createElement("p");
            details.textContent =
                session.duration + " minutes • " + session.session_date;

            item.appendChild(title);
            item.appendChild(details);

            history.appendChild(item);

        });

    } catch (error) {

        console.error("Session loading error:", error);

    }

}


// INITIALIZE TIMER

displayStudyTime();
loadStudySessions();
// WEEKLY STUDY ANALYTICS

let weeklyStudyChartInstance = null;

function renderWeeklyStudyAnalytics(sessions) {

    const today = new Date();
    const day = today.getDay();

    const monday = new Date(today);
    monday.setDate(today.getDate() - (day === 0 ? 6 : day - 1));
    monday.setHours(0, 0, 0, 0);

    const labels = [];
    const weeklyMinutes = [];

    for (let i = 0; i < 7; i++) {

        const date = new Date(monday);
        date.setDate(monday.getDate() + i);

        const dateString =
            date.getFullYear() + "-" +
            String(date.getMonth() + 1).padStart(2, "0") + "-" +
            String(date.getDate()).padStart(2, "0");

        labels.push(
            date.toLocaleDateString("en-US", { weekday: "short" })
        );

        const minutes = sessions
            .filter(session => session.session_date === dateString)
            .reduce((total, session) => total + session.duration, 0);

        weeklyMinutes.push(minutes);
    }

    const canvas = document.getElementById("weeklyStudyChart");

    if (!canvas || typeof Chart === "undefined") return;

    if (weeklyStudyChartInstance) {
        weeklyStudyChartInstance.destroy();
    }

    weeklyStudyChartInstance = new Chart(canvas, {
        type: "bar",
        data: {
            labels: labels,
            datasets: [{
                label: "Study Time (Minutes)",
                data: weeklyMinutes,
                backgroundColor: "#7965dc",
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Minutes"
                    }
                }
            }
        }
    });

    // Most studied subject

    const subjectTotals = {};

    sessions.forEach(session => {
        subjectTotals[session.subject] =
            (subjectTotals[session.subject] || 0) +
            session.duration;
    });

    const topSubject = Object.entries(subjectTotals)
        .sort((a, b) => b[1] - a[1])[0];

    document.getElementById("topStudySubject").textContent =
        topSubject ? topSubject[0] : "--";

    // Daily average for the current week

    const totalMinutes = weeklyMinutes.reduce(
        (total, minutes) => total + minutes, 0
    );

    const elapsedDays = Math.max(
        1,
        Math.min(7, Math.floor((today - monday) / 86400000) + 1)
    );

    document.getElementById("dailyStudyAverage").textContent =
        Math.round(totalMinutes / elapsedDays) + " min";
}
// SMART STUDY RECOMMENDATIONS

let recommendationSessions = [];

async function updateSmartRecommendations() {
    const attentionSubject = document.getElementById("attentionSubject");
    const attentionReason = document.getElementById("attentionReason");
    const pendingRecommendation = document.getElementById("pendingRecommendation");
    const studyRecommendation = document.getElementById("studyRecommendation");

    if (!attentionSubject || !attentionReason ||
        !pendingRecommendation || !studyRecommendation) return;

    const pendingTasks = tasks.filter(task => !task.completed);

    pendingRecommendation.textContent = pendingTasks.length;

    if (pendingTasks.length === 0) {
        attentionSubject.textContent = "All Clear!";
        attentionReason.textContent = "You have no pending tasks.";
        studyRecommendation.textContent =
            "Great work! Add new tasks when you have more subjects to study.";
        return;
    }

    // Count pending tasks by subject
    const workload = {};

    pendingTasks.forEach(task => {
        const subject = task.subject || "Other";
        workload[subject] = (workload[subject] || 0) + 1;
    });

    // Calculate study time by subject
    const studyTime = {};

    recommendationSessions.forEach(session => {
        const subject = session.subject || "Other";
        studyTime[subject] = (studyTime[subject] || 0) +
            Number(session.duration || 0);
    });

    // Find the subject with the highest pending workload
    const subjects = Object.keys(workload);

    subjects.sort((a, b) => {
        const scoreA = workload[a] / (1 + (studyTime[a] || 0));
        const scoreB = workload[b] / (1 + (studyTime[b] || 0));
        return scoreB - scoreA;
    });

    const selectedSubject = subjects[0];

    attentionSubject.textContent = selectedSubject;
    attentionReason.textContent =
        `${workload[selectedSubject]} pending task(s) in this subject.`;

    if (pendingTasks.length >= 5) {
        studyRecommendation.textContent =
            "You have several pending tasks. Prioritise urgent deadlines and divide your work into smaller sessions.";
    } else {
        studyRecommendation.textContent =
            `Consider scheduling a focused study session for ${selectedSubject}.`;
    }
}

// Refresh button
document.getElementById("refreshRecommendations")
    ?.addEventListener("click", updateSmartRecommendations);
    // STUDY GOALS & STREAKS

let dailyStudyGoal = Number(localStorage.getItem("dailyStudyGoal")) || 60;

function updateStudyGoals() {
    const today = new Date().toISOString().split("T")[0];

    const todayMinutes = recommendationSessions
        .filter(session => session.session_date === today)
        .reduce((total, session) => total + Number(session.duration || 0), 0);

    const completedDates = [...new Set(
        recommendationSessions
            .filter(session => Number(session.duration) > 0)
            .map(session => session.session_date)
    )].sort().reverse();

    let streak = 0;
    const checkDate = new Date();
    checkDate.setHours(0, 0, 0, 0);

    // Allow yesterday as the latest study date
    if (completedDates.length > 0) {
        const latest = new Date(completedDates[0] + "T00:00:00");
        const yesterday = new Date(checkDate);
        yesterday.setDate(yesterday.getDate() - 1);

        if (latest < yesterday) {
            streak = 0;
        } else {
            const dateSet = new Set(completedDates);

            while (dateSet.has(checkDate.toISOString().split("T")[0])) {
                streak++;
                checkDate.setDate(checkDate.getDate() - 1);
            }

            // Count a streak ending yesterday if no session was recorded today
            if (streak === 0) {
                const yesterdayKey = yesterday.toISOString().split("T")[0];
                if (dateSet.has(yesterdayKey)) {
                    streak = 1;
                    yesterday.setDate(yesterday.getDate() - 1);
                    while (dateSet.has(yesterday.toISOString().split("T")[0])) {
                        streak++;
                        yesterday.setDate(yesterday.getDate() - 1);
                    }
                }
            }
        }
    }

    document.getElementById("todayStudyTime").textContent =
        todayMinutes + " min";

    document.getElementById("dailyTarget").textContent =
        dailyStudyGoal + " min";

    document.getElementById("studyStreak").textContent =
        streak + (streak === 1 ? " day" : " days");

    const progress = Math.min((todayMinutes / dailyStudyGoal) * 100, 100);

    document.getElementById("goalProgressBar").style.width =
        progress + "%";

    document.getElementById("goalMessage").textContent =
        todayMinutes >= dailyStudyGoal
            ? "🎉 Daily study goal achieved! Excellent work!"
            : `${dailyStudyGoal - todayMinutes} minutes left to reach today's goal.`;
}

// Save daily goal
document.getElementById("saveGoal")?.addEventListener("click", () => {
    const input = Number(document.getElementById("dailyGoal").value);

    if (!Number.isInteger(input) || input <= 0) {
        alert("Please enter a valid goal in minutes.");
        return;
    }

    dailyStudyGoal = input;
    localStorage.setItem("dailyStudyGoal", dailyStudyGoal);
    updateStudyGoals();
});

// Load saved goal
document.getElementById("dailyGoal").value = dailyStudyGoal;

// Initial update
updateStudyGoals();
// ADVANCED STUDY REPORTS

function updateAdvancedReports() {
    const sessions = recommendationSessions || [];

    const totalMinutes = sessions.reduce(
        (total, session) => total + Number(session.duration || 0), 0
    );

    const totalHours = (totalMinutes / 60).toFixed(1);

    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setHours(0, 0, 0, 0);

    // Monday is the first day of the week
    const day = (startOfWeek.getDay() + 6) % 7;
    startOfWeek.setDate(startOfWeek.getDate() - day);

    const weeklyMinutes = sessions
        .filter(session => {
            const sessionDate = new Date(session.session_date + "T00:00:00");
            return sessionDate >= startOfWeek && sessionDate <= today;
        })
        .reduce((total, session) => total + Number(session.duration || 0), 0);

    document.getElementById("totalReportHours").textContent =
        totalHours + " hrs";

    document.getElementById("totalReportSessions").textContent =
        sessions.length;

    document.getElementById("weeklyReportHours").textContent =
        (weeklyMinutes / 60).toFixed(1) + " hrs";

    // Subject-wise study time
    const subjectTotals = {};

    sessions.forEach(session => {
        const subject = session.subject || "Other";
        subjectTotals[subject] =
            (subjectTotals[subject] || 0) + Number(session.duration || 0);
    });

    const topSubject = Object.entries(subjectTotals)
        .sort((a, b) => b[1] - a[1])[0];

    let summary = "";

    if (sessions.length === 0) {
        summary = "No study sessions recorded yet. Start your first session to generate your productivity report.";
    } else {
        summary = `You have completed ${sessions.length} study sessions, spending ${totalMinutes} minutes studying. `;

        if (topSubject) {
            summary += `Your most-studied subject is ${topSubject[0]} with ${topSubject[1]} minutes. `;
        }

        summary += `You studied ${weeklyMinutes} minutes this week. Keep building your consistency!`;
    }

    document.getElementById("productivitySummary").textContent = summary;
}

// EXPORT STUDY REPORT AS CSV

document.getElementById("exportStudyReport")
    ?.addEventListener("click", () => {

        const sessions = recommendationSessions || [];

        if (sessions.length === 0) {
            alert("No study sessions available to export.");
            return;
        }

        const rows = [
            ["Subject", "Duration (Minutes)", "Date"]
        ];

        sessions.forEach(session => {
    const formattedDate = session.session_date
        ? new Date(session.session_date + "T00:00:00").toLocaleDateString("en-GB")
        : "N/A";

    rows.push([
        session.subject,
        session.duration,
        formattedDate
    ]);
});
        const csvContent = rows.map(row =>
            row.map(value =>
                `"${String(value ?? "").replace(/"/g, '""')}"`
            ).join(",")
        ).join("\n");

        const blob = new Blob([csvContent], {
            type: "text/csv;charset=utf-8;"
        });

        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "StudyFlow_Study_Report.csv";
        link.click();

        URL.revokeObjectURL(link.href);
    });

// Initial report update
updateAdvancedReports();