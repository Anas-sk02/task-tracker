/**
 * Task Tracker Frontend Controller
 * 
 * Developed for CS Final Year Project.
 * Integrates with Spring Boot REST API backend.
 * Features: Local filters, sorting, search, theme toggling, stats calculation, toast notifications.
 */

// API Endpoint Configuration
const API_BASE_URL = 'http://localhost:8080/tasks';

// Application State
let tasksList = [];
let filteredTasks = [];
let activeFilter = 'all';
let currentTheme = localStorage.getItem('project-theme') || 'light';
let deleteId = null;

// DOM Elements
const taskForm = document.getElementById('task-form');
const editIdInput = document.getElementById('edit-task-id');
const titleInput = document.getElementById('title');
const descInput = document.getElementById('description');
const submitText = document.getElementById('submit-text');
const btnCancel = document.getElementById('btn-cancel');
const formHeading = document.getElementById('form-heading');

const taskSearch = document.getElementById('task-search');
const taskSort = document.getElementById('task-sort');
const tasksListContainer = document.getElementById('tasks-list');
const emptyState = document.getElementById('empty-state');

// Stats Elements
const statTotal = document.getElementById('stat-total');
const statPending = document.getElementById('stat-pending');
const statCompleted = document.getElementById('stat-completed');
const progressPercentage = document.getElementById('progress-percentage');
const progressBarFill = document.getElementById('progress-bar-fill');

// Interface Controls
const themeToggle = document.getElementById('theme-toggle');
const connectionStatus = document.getElementById('connection-status');
const toastContainer = document.getElementById('toast-container');

// Custom Modal Elements
const confirmModal = document.getElementById('confirm-modal');
const modalCancel = document.getElementById('modal-cancel');
const modalConfirm = document.getElementById('modal-confirm');

/* ==========================================================================
   Page Initialization & Event Setup
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    // 1. Load Theme Settings
    applyTheme(currentTheme);

    // 2. Perform Server Connection Check & Initial Fetch
    verifyServerAndFetch();

    // 3. Form Event Listeners
    taskForm.addEventListener('submit', handleTaskFormSubmit);
    btnCancel.addEventListener('click', exitEditMode);

    // 4. Searching & Sorting Event Handlers
    taskSearch.addEventListener('input', applyFiltersAndRender);
    taskSort.addEventListener('change', applyFiltersAndRender);

    // 5. Filter Category Button Click Handlers
    document.querySelectorAll('.filter-buttons .filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-buttons .filter-btn').forEach(b => {
                b.classList.remove('active');
            });
            btn.classList.add('active');
            activeFilter = btn.getAttribute('data-filter');
            applyFiltersAndRender();
        });
    });

    // 6. Theme Toggle Event
    themeToggle.addEventListener('click', toggleAppTheme);

    // 7. Delete Modal Actions
    modalCancel.addEventListener('click', closeDeleteModal);
    confirmModal.addEventListener('click', (e) => {
        if (e.target === confirmModal) closeDeleteModal();
    });
    modalConfirm.addEventListener('click', confirmDeleteTask);

    // Poll connection status every 10 seconds
    setInterval(checkBackendStatus, 10000);
});

/* ==========================================================================
   Theme Management
   ========================================================================== */
function applyTheme(themeName) {
    currentTheme = themeName;
    document.documentElement.setAttribute('data-theme', currentTheme);
    localStorage.setItem('project-theme', currentTheme);
}

function toggleAppTheme() {
    applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
}

/* ==========================================================================
   API Connectivity & Health Checks
   ========================================================================== */
async function checkBackendStatus() {
    try {
        const res = await fetch(API_BASE_URL, { method: 'GET', signal: AbortSignal.timeout(2500) });
        if (res.ok) {
            updateConnectionBadge(true);
            return true;
        }
    } catch (err) {
        // Handle silently during poll
    }
    updateConnectionBadge(false);
    return false;
}

function updateConnectionBadge(isConnected) {
    connectionStatus.className = 'status-indicator';
    const textNode = connectionStatus.querySelector('.status-text');

    if (isConnected) {
        connectionStatus.classList.add('connected');
        textNode.textContent = 'API Online';
    } else {
        connectionStatus.classList.add('offline');
        textNode.textContent = 'API Offline';
    }
}

async function verifyServerAndFetch() {
    const isOnline = await checkBackendStatus();
    if (isOnline) {
        fetchTasksFromAPI();
    } else {
        showToastAlert('Backend server is currently offline. Please run your Spring Boot Application.', 'error');
        renderTasksList([]);
    }
}

/* ==========================================================================
   API Database Operations (CRUD)
   ========================================================================== */

// GET: Fetch all tasks from server
async function fetchTasksFromAPI() {
    try {
        const response = await fetch(API_BASE_URL);
        if (!response.ok) {
            throw new Error('Database server returned an error.');
        }
        tasksList = await response.json();
        updateConnectionBadge(true);
        updateDashboardStatistics();
        applyFiltersAndRender();
    } catch (err) {
        updateConnectionBadge(false);
        showToastAlert(err.message || 'Error communicating with backend', 'error');
        renderTasksList([]);
    }
}

// POST/PUT: Handle creation or update submission
async function handleTaskFormSubmit(e) {
    e.preventDefault();

    const title = titleInput.value.trim();
    const description = descInput.value.trim();
    const editId = editIdInput.value;

    if (!title) {
        showToastAlert('Please fill in the task title.', 'error');
        return;
    }

    const isEditMode = !!editId;

    if (isEditMode) {
        // Retrieve original task to preserve status field
        const originalTask = tasksList.find(t => t.id === parseInt(editId));
        if (!originalTask) return;

        const updatedPayload = {
            title: title,
            description: description,
            status: originalTask.status
        };

        try {
            const response = await fetch(`${API_BASE_URL}/${editId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedPayload)
            });

            if (!response.ok) {
                throw new Error('Could not update task on the database.');
            }

            showToastAlert('Task updated successfully!', 'success');
            exitEditMode();
            fetchTasksFromAPI();
        } catch (error) {
            showToastAlert(error.message, 'error');
        }
    } else {
        // Create new task
        const newPayload = {
            title: title,
            description: description,
            status: 'Pending'
        };

        try {
            const response = await fetch(API_BASE_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newPayload)
            });

            if (!response.ok) {
                throw new Error('Could not save task to the database.');
            }

            showToastAlert('New task created!', 'success');
            taskForm.reset();
            fetchTasksFromAPI();
        } catch (error) {
            showToastAlert(error.message, 'error');
        }
    }
}

// PUT: Toggle completion status of a task
window.toggleTaskStatus = async function(id) {
    const task = tasksList.find(t => t.id === id);
    if (!task) return;

    const toggledStatus = task.status === 'Completed' ? 'Pending' : 'Completed';

    try {
        const response = await fetch(`${API_BASE_URL}/${task.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: task.title,
                description: task.description,
                status: toggledStatus
            })
        });

        if (!response.ok) {
            throw new Error('Failed to update status.');
        }

        const messageText = toggledStatus === 'Completed' 
            ? 'Task completed!' 
            : 'Task set to pending.';
        showToastAlert(messageText, 'info');
        fetchTasksFromAPI();
    } catch (error) {
        showToastAlert(error.message, 'error');
    }
};

// DELETE: Execute task removal
async function confirmDeleteTask() {
    if (!deleteId) return;

    try {
        const response = await fetch(`${API_BASE_URL}/${deleteId}`, {
            method: 'DELETE'
        });

        if (!response.ok && response.status !== 204) {
            throw new Error('Failed to delete task.');
        }

        showToastAlert('Task deleted successfully.', 'success');
        closeDeleteModal();

        // If the task deleted was currently being edited, reset form panel
        if (editIdInput.value === String(deleteId)) {
            exitEditMode();
        }

        fetchTasksFromAPI();
    } catch (error) {
        showToastAlert(error.message, 'error');
        closeDeleteModal();
    }
}

/* ==========================================================================
   Filter, Search, & Sort (Client-Side Rendering)
   ========================================================================== */
function applyFiltersAndRender() {
    const searchQuery = taskSearch.value.trim().toLowerCase();
    const sortOption = taskSort.value;

    // 1. Apply Status Filter
    let items = [...tasksList];
    if (activeFilter !== 'all') {
        items = items.filter(t => t.status === activeFilter);
    }

    // 2. Apply Text Search
    if (searchQuery) {
        items = items.filter(t => 
            t.title.toLowerCase().includes(searchQuery) ||
            (t.description && t.description.toLowerCase().includes(searchQuery))
        );
    }

    // 3. Apply Sort Strategy
    if (sortOption === 'newest') {
        items.sort((a, b) => new Date(b.createdDate || 0) - new Date(a.createdDate || 0));
    } else if (sortOption === 'oldest') {
        items.sort((a, b) => new Date(a.createdDate || 0) - new Date(b.createdDate || 0));
    } else if (sortOption === 'alpha') {
        items.sort((a, b) => a.title.localeCompare(b.title));
    }

    filteredTasks = items;
    renderTasksList(filteredTasks);
}

/* ==========================================================================
   DOM Injection & UI Controllers
   ========================================================================== */
function renderTasksList(tasks) {
    tasksListContainer.innerHTML = '';

    if (!tasks || tasks.length === 0) {
        emptyState.removeAttribute('hidden');
        return;
    }

    emptyState.setAttribute('hidden', 'true');

    tasks.forEach(task => {
        const item = document.createElement('div');
        const isDone = task.status === 'Completed';
        item.className = `task-item ${isDone ? 'completed' : ''}`;
        item.setAttribute('data-id', task.id);

        const formattedDate = task.createdDate
            ? new Date(task.createdDate).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })
            : 'Date N/A';

        item.innerHTML = `
            <button class="checkbox-toggle" aria-label="Toggle Complete" onclick="toggleTaskStatus(${task.id})">
                <i data-lucide="check"></i>
            </button>
            <div class="task-content">
                <h3 class="task-title">${sanitizeHTML(task.title)}</h3>
                ${task.description ? `<p class="task-desc">${sanitizeHTML(task.description)}</p>` : ''}
                <div class="task-meta">
                    <span class="task-date">
                        <i data-lucide="calendar"></i>
                        <span>${formattedDate}</span>
                    </span>
                    <span class="status-tag ${task.status.toLowerCase()}">${task.status}</span>
                </div>
            </div>
            <div class="task-actions">
                <button class="action-btn edit" title="Edit Task Details" onclick="startEditTask(${task.id})">
                    <i data-lucide="edit"></i>
                </button>
                <button class="action-btn delete" title="Delete Task" onclick="triggerDeleteConfirm(${task.id})">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        `;

        tasksListContainer.appendChild(item);
    });

    // Refresh Lucide icon library
    lucide.createIcons();
}

/* ==========================================================================
   Dashboard Statistics Panel
   ========================================================================== */
function updateDashboardStatistics() {
    const totalCount = tasksList.length;
    const completedCount = tasksList.filter(t => t.status === 'Completed').length;
    const pendingCount = totalCount - completedCount;
    const completeRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    statTotal.textContent = totalCount;
    statPending.textContent = pendingCount;
    statCompleted.textContent = completedCount;
    progressPercentage.textContent = `${completeRate}%`;
    progressBarFill.style.width = `${completeRate}%`;
}

/* ==========================================================================
   Edit State Controller
   ========================================================================== */
window.startEditTask = function(id) {
    const task = tasksList.find(t => t.id === id);
    if (!task) return;

    editIdInput.value = task.id;
    titleInput.value = task.title;
    descInput.value = task.description || '';

    formHeading.textContent = 'Edit Task Details';
    submitText.textContent = 'Save Changes';
    btnCancel.removeAttribute('hidden');

    const submitBtn = document.getElementById('btn-submit');
    const icon = submitBtn.querySelector('i');
    icon.setAttribute('data-lucide', 'save');
    lucide.createIcons();

    // Smooth scroll the sidebar form card into focus on mobile devices
    document.querySelector('.editor-panel').scrollIntoView({ behavior: 'smooth' });
};

function exitEditMode() {
    taskForm.reset();
    editIdInput.value = '';

    formHeading.textContent = 'Create New Task';
    submitText.textContent = 'Add Task';
    btnCancel.setAttribute('hidden', 'true');

    const submitBtn = document.getElementById('btn-submit');
    const icon = submitBtn.querySelector('i');
    icon.setAttribute('data-lucide', 'plus-circle');
    lucide.createIcons();
}

/* ==========================================================================
   Confirmation Modals & Dialogs
   ========================================================================== */
window.triggerDeleteConfirm = function(id) {
    deleteId = id;
    confirmModal.removeAttribute('hidden');
};

function closeDeleteModal() {
    deleteId = null;
    confirmModal.setAttribute('hidden', 'true');
}

/* ==========================================================================
   Notification Toasts System
   ========================================================================== */
function showToastAlert(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let iconSymbol = 'check-circle';
    if (type === 'error') iconSymbol = 'alert-circle';
    if (type === 'info') iconSymbol = 'info';

    toast.innerHTML = `
        <i data-lucide="${iconSymbol}"></i>
        <span>${sanitizeHTML(message)}</span>
    `;

    toastContainer.appendChild(toast);
    lucide.createIcons();

    // Trigger removal sequence
    setTimeout(() => {
        toast.classList.add('fade-out');
        toast.addEventListener('transitionend', () => {
            toast.remove();
        });
    }, 3000);
}

/* ==========================================================================
   Utility Helpers
   ========================================================================== */
function sanitizeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
