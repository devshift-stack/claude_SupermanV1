const express = require('express');
const router = express.Router();
const Supervisor = require('../../supervisor/src/Supervisor');

const supervisor = new Supervisor();

// POST /api/supervisor/task - Neue Aufgabe einreichen
router.post('/task', async (req, res) => {
  try {
    const { prompt, provider, options } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt ist erforderlich' });
    }

    const task = await supervisor.submitTask({
      prompt,
      provider: provider || 'openai',
      options: options || {}
    });

    res.status(201).json({
      success: true,
      taskId: task.id,
      status: task.status,
      message: 'Task wurde zur Queue hinzugefügt'
    });
  } catch (error) {
    console.error('Task Submit Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/supervisor/task/:id - Task-Status abfragen
router.get('/task/:id', async (req, res) => {
  try {
    const task = await supervisor.getTask(req.params.id);

    if (!task) {
      return res.status(404).json({ error: 'Task nicht gefunden' });
    }

    res.json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/supervisor/tasks - Alle Tasks auflisten
router.get('/tasks', async (req, res) => {
  try {
    const { status, limit } = req.query;
    const tasks = await supervisor.listTasks({
      status,
      limit: parseInt(limit) || 50
    });

    res.json({ tasks, count: tasks.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/supervisor/stats - Statistiken
router.get('/stats', async (req, res) => {
  try {
    const stats = await supervisor.getStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/supervisor/process - Manuell Queue verarbeiten
router.post('/process', async (req, res) => {
  try {
    const result = await supervisor.processQueue();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
