# 3. Task Scheduler API
<br>

> An API that uses a Priority Queue (DSA) and a database to manage and execute scheduled tasks efficiently.

This project is a Node.js/Express API that demonstrates a real-world use of a **Min-Priority Queue**. You can schedule a task to run at a future time, and the server will execute it.

### <i class="fas fa-list-check"></i> How It Works
1.  **API:** An Express server with an endpoint `/schedule` to receive new tasks.
2.  **Database:** New tasks are saved to an **SQLite** database.
3.  **DSA:** On startup, all pending tasks are loaded from the database into an in-memory **Min-Priority Queue**.
4.  **Scheduler:** A background loop (running every second) checks the top of the queue. If a task is due, it "executes" it (prints to console), removes it from the queue, and marks it as complete in the database.

### <i class="fas fa-rocket"></i> How to Run
1.  **Clone or download** this folder.
2.  **Open a terminal** in the folder.
3.  **Install dependencies:**
    ```sh
    npm install
    ```
4.  **Run the server:**
    ```sh
    node scheduler.js
    ```
5.  The server will start on `http://localhost:4000`.

### <i class="fas fa-paper-plane"></i> Test It
Use Postman or another tool to send a **POST** request to `http://localhost:4000/schedule`:

**Body (JSON):**
```json
{
  "message": "Hello from the future!",
  "runIn": 10 
}