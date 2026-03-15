## Task Tracker

Simple full-stack **Task Tracker** application built with **Spring Boot (Java)** for the backend and **HTML/CSS/Vanilla JavaScript** for the frontend.

The app lets you create, view, update (mark as completed/pending), and delete tasks.

---

### Tech Stack

- **Backend**: Spring Boot, Spring Web, Spring Data JPA, MySQL, Maven
- **Frontend**: HTML, CSS, Vanilla JavaScript (Fetch API)

---

### Project Structure (backend)

`src/main/java/com/example/tasktracker`

- `TaskTrackerApplication.java` – main Spring Boot application class
- `controller/TaskController.java` – REST API endpoints
- `service/TaskService.java` – business logic
- `repository/TaskRepository.java` – JPA repository for `Task`
- `model/Task.java` – JPA entity
- `dto/TaskRequest.java` – DTO for create/update requests

`src/main/resources`

- `application.properties` – database and JPA configuration

`db`

- `schema.sql` – SQL script to create the database and `tasks` table

`frontend`

- `index.html` – UI layout
- `style.css` – styling
- `script.js` – frontend logic & API calls

---

### 1. Prerequisites

- **Java 17** installed
- **Maven** installed (`mvn -v`)
- **MySQL** server running locally (default port `3306`)

---

### 2. Database Setup

1. Open MySQL Workbench or a terminal client.
2. Run the SQL script in `db/schema.sql`:

```sql
CREATE DATABASE IF NOT EXISTS task_tracker_db;
USE task_tracker_db;

CREATE TABLE IF NOT EXISTS tasks (
    id BIGINT NOT NULL AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) NOT NULL,
    created_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);
```

3. Update your database credentials in `src/main/resources/application.properties`:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/task_tracker_db?useSSL=false&serverTimezone=UTC
spring.datasource.username=YOUR_USERNAME
spring.datasource.password=YOUR_PASSWORD
```

---

### 3. Build & Run the Backend

From the project root (`Task trackter` folder):

```bash
mvn clean install
mvn spring-boot:run
```

The backend will start on: `http://localhost:8080`

Available REST endpoints:

- `GET /tasks` – list all tasks (optional `?status=Pending` or `?status=Completed`)
- `GET /tasks/{id}` – get a task by id
- `POST /tasks` – create a new task
- `PUT /tasks/{id}` – update a task
- `DELETE /tasks/{id}` – delete a task

---

### 4. Run the Frontend

1. Ensure the backend is running (`mvn spring-boot:run`).
2. Open `frontend/index.html` in a browser:
   - Option 1: Double-click `index.html` to open it directly.
   - Option 2 (recommended): Serve it with a simple static server (e.g., VS Code Live Server extension) so CORS behaves consistently.

The frontend uses `http://localhost:8080/tasks` as the API base URL.

---

### 5. Frontend Features

- **View all tasks** in a responsive table.
- **Add a new task** using the form at the top.
- **Mark task as completed/pending** via the toggle button.
- **Delete task** with confirmation.
- **Filter tasks** by status (`All`, `Pending`, `Completed`).
- Shows **success/error messages** for API operations.

---

This project is intentionally simple and beginner-friendly, suitable for learning REST APIs with Spring Boot and for a GitHub portfolio. 

