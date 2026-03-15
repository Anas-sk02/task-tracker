const API_BASE_URL = 'http://localhost:8080/tasks';

const taskForm = document.getElementById('task-form');
const titleInput = document.getElementById('title');
const descriptionInput = document.getElementById('description');
const messageBox = document.getElementById('message');
const statusFilter = document.getElementById('status-filter');
const taskTableBody = document.getElementById('task-table-body');
const emptyState = document.getElementById('empty-state');

async function fetchTasks() {
    const status = statusFilter.value;
    let url = API_BASE_URL;
    if (status) {
        url += `?status=${encodeURIComponent(status)}`;
    }

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error('Failed to fetch tasks');
        }
        const tasks = await response.json();
        renderTasks(tasks);
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

function renderTasks(tasks) {
    taskTableBody.innerHTML = '';

    if (!tasks || tasks.length === 0) {
        emptyState.hidden = false;
        return;
    }

    emptyState.hidden = true;

    tasks.forEach(task => {
        const tr = document.createElement('tr');

        const titleTd = document.createElement('td');
        titleTd.textContent = task.title;
        titleTd.setAttribute('data-label', 'Title');

        const descTd = document.createElement('td');
        descTd.textContent = task.description || '-';
        descTd.setAttribute('data-label', 'Description');

        const statusTd = document.createElement('td');
        const statusSpan = document.createElement('span');
        statusSpan.classList.add('status-pill');
        if (task.status === 'Completed') {
            statusSpan.classList.add('status-completed');
        } else {
            statusSpan.classList.add('status-pending');
        }
        statusSpan.textContent = task.status;
        statusTd.appendChild(statusSpan);
        statusTd.setAttribute('data-label', 'Status');

        const createdTd = document.createElement('td');
        createdTd.textContent = task.createdDate
            ? new Date(task.createdDate).toLocaleString()
            : '-';
        createdTd.setAttribute('data-label', 'Created');

        const actionsTd = document.createElement('td');
        actionsTd.setAttribute('data-label', 'Actions');

        const completeBtn = document.createElement('button');
        completeBtn.classList.add('btn', 'secondary');
        completeBtn.textContent = task.status === 'Completed' ? 'Mark Pending' : 'Mark Completed';
        completeBtn.addEventListener('click', () => toggleTaskStatus(task));

        const deleteBtn = document.createElement('button');
        deleteBtn.classList.add('btn', 'danger');
        deleteBtn.textContent = 'Delete';
        deleteBtn.style.marginLeft = '6px';
        deleteBtn.addEventListener('click', () => deleteTask(task.id));

        actionsTd.appendChild(completeBtn);
        actionsTd.appendChild(deleteBtn);

        tr.appendChild(titleTd);
        tr.appendChild(descTd);
        tr.appendChild(statusTd);
        tr.appendChild(createdTd);
        tr.appendChild(actionsTd);

        taskTableBody.appendChild(tr);
    });
}

async function createTask(event) {
    event.preventDefault();

    const title = titleInput.value.trim();
    const description = descriptionInput.value.trim();

    if (!title) {
        showMessage('Title is required.', 'error');
        return;
    }

    const payload = {
        title,
        description,
        status: 'Pending'
    };

    try {
        const response = await fetch(API_BASE_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error('Failed to create task');
        }

        taskForm.reset();
        showMessage('Task created successfully!', 'success');
        await fetchTasks();
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

async function toggleTaskStatus(task) {
    const newStatus = task.status === 'Completed' ? 'Pending' : 'Completed';

    try {
        const response = await fetch(`${API_BASE_URL}/${task.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                title: task.title,
                description: task.description,
                status: newStatus
            })
        });

        if (!response.ok) {
            throw new Error('Failed to update task');
        }

        showMessage('Task updated successfully!', 'success');
        await fetchTasks();
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

async function deleteTask(id) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok && response.status !== 204) {
            throw new Error('Failed to delete task');
        }

        showMessage('Task deleted successfully.', 'success');
        await fetchTasks();
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

function showMessage(text, type) {
    messageBox.textContent = text;
    messageBox.className = 'message';
    messageBox.classList.add(type === 'error' ? 'error' : 'success');
    messageBox.hidden = false;

    setTimeout(() => {
        messageBox.hidden = true;
    }, 3000);
}

taskForm.addEventListener('submit', createTask);
statusFilter.addEventListener('change', fetchTasks);

// Initial load
fetchTasks();

