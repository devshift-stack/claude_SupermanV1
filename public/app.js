const API_BASE = '/api';

// Provider-Model Mapping
const providerModels = {
  openai: ['gpt-4-turbo', 'gpt-4', 'gpt-3.5-turbo'],
  anthropic: ['claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'],
  openrouter: ['openai/gpt-4-turbo', 'anthropic/claude-3-opus', 'google/gemini-pro']
};

// DOM Elements
const taskForm = document.getElementById('taskForm');
const promptInput = document.getElementById('prompt');
const providerSelect = document.getElementById('provider');
const modelSelect = document.getElementById('model');
const taskList = document.getElementById('taskList');
const resultSection = document.getElementById('resultSection');
const resultContent = document.getElementById('resultContent');
const refreshStatsBtn = document.getElementById('refreshStats');

// Stats Elements
const statTotal = document.getElementById('statTotal');
const statPending = document.getElementById('statPending');
const statCompleted = document.getElementById('statCompleted');
const statFailed = document.getElementById('statFailed');

// Update model options when provider changes
providerSelect.addEventListener('change', () => {
  const provider = providerSelect.value;
  const models = providerModels[provider] || [];

  modelSelect.innerHTML = '<option value="">Standard</option>';
  models.forEach(model => {
    const option = document.createElement('option');
    option.value = model;
    option.textContent = model;
    modelSelect.appendChild(option);
  });
});

// Submit task
taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const prompt = promptInput.value.trim();
  if (!prompt) return;

  const provider = providerSelect.value;
  const model = modelSelect.value;

  try {
    const response = await fetch(`${API_BASE}/supervisor/task`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        provider,
        options: model ? { model } : {}
      })
    });

    const data = await response.json();

    if (response.ok) {
      promptInput.value = '';
      showNotification('Task erstellt: ' + data.taskId, 'success');
      loadTasks();
      loadStats();
    } else {
      showNotification('Fehler: ' + data.error, 'error');
    }
  } catch (error) {
    showNotification('Netzwerkfehler: ' + error.message, 'error');
  }
});

// Load stats
async function loadStats() {
  try {
    const response = await fetch(`${API_BASE}/supervisor/stats`);
    const stats = await response.json();

    statTotal.textContent = stats.total || 0;
    statPending.textContent = stats.pending || 0;
    statCompleted.textContent = stats.completed || 0;
    statFailed.textContent = stats.failed || 0;
  } catch (error) {
    console.error('Stats laden fehlgeschlagen:', error);
  }
}

// Load tasks
async function loadTasks() {
  try {
    const response = await fetch(`${API_BASE}/supervisor/tasks?limit=20`);
    const data = await response.json();

    if (data.tasks && data.tasks.length > 0) {
      taskList.innerHTML = data.tasks.map(task => `
        <div class="task-item" data-id="${task.id}">
          <span class="task-prompt" title="${escapeHtml(task.prompt)}">
            ${escapeHtml(task.prompt.substring(0, 100))}${task.prompt.length > 100 ? '...' : ''}
          </span>
          <span class="task-status status-${task.status}">${task.status}</span>
        </div>
      `).join('');

      // Click handler for task items
      document.querySelectorAll('.task-item').forEach(item => {
        item.addEventListener('click', () => showTaskResult(item.dataset.id));
      });
    } else {
      taskList.innerHTML = '<p class="empty">Keine Tasks vorhanden</p>';
    }
  } catch (error) {
    console.error('Tasks laden fehlgeschlagen:', error);
    taskList.innerHTML = '<p class="empty">Fehler beim Laden</p>';
  }
}

// Show task result
async function showTaskResult(taskId) {
  try {
    const response = await fetch(`${API_BASE}/supervisor/task/${taskId}`);
    const task = await response.json();

    if (task.result) {
      resultContent.textContent = typeof task.result === 'object'
        ? JSON.stringify(task.result, null, 2)
        : task.result;
      resultSection.style.display = 'block';
    } else if (task.error) {
      resultContent.textContent = 'Fehler: ' + task.error;
      resultSection.style.display = 'block';
    } else {
      resultContent.textContent = 'Task noch in Bearbeitung...';
      resultSection.style.display = 'block';
    }
  } catch (error) {
    console.error('Task Details laden fehlgeschlagen:', error);
  }
}

// Show notification
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 1rem 1.5rem;
    border-radius: 8px;
    background: ${type === 'success' ? '#22c55e' : type === 'error' ? '#ef4444' : '#3b82f6'};
    color: white;
    font-weight: 500;
    z-index: 1000;
    animation: slideIn 0.3s ease;
  `;
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.remove();
  }, 3000);
}

// Escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Refresh stats button
refreshStatsBtn.addEventListener('click', () => {
  loadStats();
  loadTasks();
});

// Initial load
loadStats();
loadTasks();

// Auto-refresh every 10 seconds
setInterval(() => {
  loadStats();
  loadTasks();
}, 10000);
