const { v4: uuidv4 } = require('uuid');
const Queue = require('./Queue');
const Storage = require('./Storage');
const ProviderWrapper = require('./ProviderWrapper');
const Knowledge = require('./Knowledge');

class Supervisor {
  constructor(options = {}) {
    this.queue = new Queue();
    this.storage = new Storage();
    this.providers = new ProviderWrapper();
    this.knowledge = new Knowledge();

    this.processing = false;
    this.concurrency = options.concurrency || 1;
  }

  // Neue Aufgabe einreichen
  async submitTask(taskData) {
    const task = {
      id: uuidv4(),
      prompt: taskData.prompt,
      provider: taskData.provider || 'openai',
      options: taskData.options || {},
      status: 'pending',
      createdAt: new Date().toISOString(),
      result: null,
      error: null
    };

    // In Queue und Storage speichern
    await this.queue.add(task);
    await this.storage.saveTask(task);

    // Auto-Process wenn nicht bereits aktiv
    if (!this.processing) {
      this.processQueue().catch(console.error);
    }

    return task;
  }

  // Task abrufen
  async getTask(taskId) {
    return await this.storage.getTask(taskId);
  }

  // Alle Tasks auflisten
  async listTasks(filters = {}) {
    return await this.storage.listTasks(filters);
  }

  // Queue verarbeiten
  async processQueue() {
    if (this.processing) {
      return { message: 'Bereits in Verarbeitung' };
    }

    this.processing = true;
    let processed = 0;

    try {
      while (true) {
        const task = await this.queue.getNext();
        if (!task) break;

        await this.processTask(task);
        processed++;
      }

      return { processed, message: `${processed} Tasks verarbeitet` };
    } finally {
      this.processing = false;
    }
  }

  // Einzelnen Task verarbeiten
  async processTask(task) {
    try {
      // Status aktualisieren
      task.status = 'processing';
      task.startedAt = new Date().toISOString();
      await this.storage.updateTask(task);

      // Provider aufrufen
      const result = await this.providers.complete({
        provider: task.provider,
        prompt: task.prompt,
        options: task.options
      });

      // Ergebnis speichern
      task.status = 'completed';
      task.result = result;
      task.completedAt = new Date().toISOString();
      await this.storage.updateTask(task);

      // In Knowledge-Base speichern (optional)
      if (task.options.saveToKnowledge) {
        await this.knowledge.store({
          prompt: task.prompt,
          response: result,
          provider: task.provider
        });
      }

      return task;
    } catch (error) {
      task.status = 'failed';
      task.error = error.message;
      task.failedAt = new Date().toISOString();
      await this.storage.updateTask(task);
      throw error;
    }
  }

  // Statistiken
  async getStats() {
    const tasks = await this.storage.listTasks({});

    const stats = {
      total: tasks.length,
      pending: tasks.filter(t => t.status === 'pending').length,
      processing: tasks.filter(t => t.status === 'processing').length,
      completed: tasks.filter(t => t.status === 'completed').length,
      failed: tasks.filter(t => t.status === 'failed').length,
      queueSize: await this.queue.size(),
      providers: this.providers.listProviders(),
      knowledgeCount: await this.knowledge.count()
    };

    return stats;
  }
}

module.exports = Supervisor;
