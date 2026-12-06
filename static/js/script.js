let tasks = JSON.parse(localStorage.getItem("studyTasks")) || [];

const modal = document.getElementById("taskModal");
const form = document.getElementById("taskForm");

document.getElementById("addTaskBtn").onclick = () => {
    modal.style.display = "flex";
};

document.getElementById("closeModal").onclick = () => {
    modal.style.display = "none";
};

form.addEventListener("submit", function(event) {
    event.preventDefault();

    const task = {
        id: Date.now(),
        name: document.getElementById("taskName").value,
        subject: document.getElementById("taskSubject").value,
        date: document.getElementById("taskDate").value,
        priority: document.getElementById("taskPriority").value,
        completed: false
    };

    tasks.push(task);
    saveTasks();

    form.reset();
    modal.style.display = "none";

    renderTasks();
});

function saveTasks() {
    localStorage.setItem("studyTasks", JSON.stringify(tasks));
}

function renderTasks(filter = "all") {
    const taskList = document.getElementById("taskList");

    taskList.innerHTML = "";

    const filteredTasks = tasks.filter(task => {
        if (filter === "pending") return !task.completed;
        if (filter === "completed") return task.completed;
        return true;
    });

    if (filteredTasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-message">
                <span>📖</span>
                <h3>No tasks found!</h3>
                <p>Add a new task to get started.</p>
            </div>`;
    }

    filteredTasks.forEach(task => {
        const item = document.createElement("div");

        item.className = `task-item ${task.completed ? "done" : ""}`;

        const details = document.createElement("div");
        const title = document.createElement("h3");
        const subject = document.createElement("p");
        const deadline = document.createElement("p");
        const priority = document.createElement("p");

        title.textContent = task.name;
        subject.textContent = "Subject: " + task.subject;
        deadline.textContent = "Deadline: " + task.date;
        priority.textContent = "Priority: " + task.priority;
        priority.className = "priority " + task.priority;

        details.append(title, subject, deadline, priority);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const completeBtn = document.createElement("button");
        completeBtn.textContent = task.completed ? "Undo" : "Complete";
        completeBtn.onclick = () => toggleTask(task.id);

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";
        deleteBtn.onclick = () => deleteTask(task.id);

        actions.append(completeBtn, deleteBtn);
        item.append(details, actions);

        taskList.appendChild(item);
    });

    updateDashboard();
}

function toggleTask(id) {
    tasks = tasks.map(task => {
        if (task.id === id) {
            task.completed = !task.completed;
        }
        return task;
    });

    saveTasks();
    renderTasks(document.querySelector(".filter.active").dataset.filter);
}

function deleteTask(id) {
    tasks = tasks.filter(task => task.id !== id);

    saveTasks();
    renderTasks(document.querySelector(".filter.active").dataset.filter);
}

function updateDashboard() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("pendingTasks").textContent = pending;

    document.getElementById("progressFill").style.width = percentage + "%";
    document.getElementById("progressText").textContent =
        percentage + "% Completed";
}

document.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelector(".filter.active").classList.remove("active");
        button.classList.add("active");

        renderTasks(button.dataset.filter);
    });
});

renderTasks();