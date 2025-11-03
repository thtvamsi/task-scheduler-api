const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const PriorityQueue = require("./PriorityQueue");

const app = express();
const PORT = 4000;
const DB_SOURCE = "tasks.db";

// --- The Priority Queue (In-Memory) ---
const taskQueue = new PriorityQueue();

// --- Database Setup ---
const db = new sqlite3.Database(DB_SOURCE, (err) => {
    if (err) {
        console.error(err.message);
        throw err;
    }
    console.log("Connected to the SQLite database.");
    db.run(`CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        message TEXT,
        executeAt INTEGER,
        isComplete INTEGER DEFAULT 0
    )`, (err) => {
        if (!err) {
            console.log("Table 'tasks' is ready.");
            loadPendingTasks();
        }
    });
});

// --- Load Pending Tasks from DB into Queue on Startup ---
function loadPendingTasks() {
    console.log("Loading pending tasks from database...");
    const sql = "SELECT * FROM tasks WHERE isComplete = 0";
    db.all(sql, [], (err, rows) => {
        if (err) {
            console.error("Failed to load tasks:", err);
            return;
        }
        let count = 0;
        rows.forEach(row => {
            // Only add tasks that are still in the future
            if (row.executeAt > Date.now()) {
                taskQueue.enqueue({
                    id: row.id,
                    priority: row.executeAt,
                    message: row.message
                });
                count++;
            } else {
                // Mark old, missed tasks as complete
                db.run("UPDATE tasks SET isComplete = 1 WHERE id = ?", [row.id]);
            }
        });
        console.log(`Loaded ${count} pending tasks into the queue.`);
    });
}


// --- API ---
app.use(express.json());

app.post("/schedule", (req, res) => {
    const { message, runIn } = req.body; // runIn = seconds from now
    
    if (!message || !runIn) {
        return res.status(400).json({ error: "Missing 'message' or 'runIn' (in seconds)" });
    }

    const executeAt = Date.now() + (parseInt(runIn) * 1000);

    const sql = "INSERT INTO tasks (message, executeAt, isComplete) VALUES (?, ?, 0)";
    db.run(sql, [message, executeAt], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        
        const newTaskId = this.lastID;
        const taskNode = {
            id: newTaskId,
            priority: executeAt,
            message: message
        };

        // Add to our in-memory queue
        taskQueue.enqueue(taskNode);

        console.log(`[TASK SCHEDULED] ID: ${newTaskId} | ${message}`);
        res.status(201).json({
            message: "Task scheduled successfully!",
            taskId: newTaskId,
            executeAt: new Date(executeAt).toISOString()
        });
    });
});

// --- The Scheduler Loop (DSA in Action) ---
function startScheduler() {
    console.log("Task scheduler is running...");
    setInterval(() => {
        const nextTask = taskQueue.peek();
        
        // Check if there's a task and if it's due
        if (nextTask && nextTask.priority <= Date.now()) {
            // Task is due, "execute" it
            const task = taskQueue.dequeue();
            
            console.log(`[TASK EXECUTED]: ${task.message}`);
            
            // Mark as complete in the database
            db.run("UPDATE tasks SET isComplete = 1 WHERE id = ?", [task.id], (err) => {
                if(err) console.error("Failed to update task in DB:", err);
            });
        }
    }, 1000); // Check every second
}

// --- Start Server ---
app.listen(PORT, () => {
    console.log(`Scheduler API running on http://localhost:${PORT}`);
    startScheduler();
});
