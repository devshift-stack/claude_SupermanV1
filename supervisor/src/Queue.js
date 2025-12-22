const NodeCache = require('node-cache');

class Queue {
  constructor(options = {}) {
    // In-Memory Queue (für Produktion: Redis/BullMQ)
    this.queue = [];
    this.cache = new NodeCache({ stdTTL: 3600 }); // 1 Stunde TTL
    this.maxSize = options.maxSize || 1000;
  }

  // Task zur Queue hinzufügen
  async add(task) {
    if (this.queue.length >= this.maxSize) {
      throw new Error('Queue ist voll');
    }

    this.queue.push({
      ...task,
      queuedAt: new Date().toISOString()
    });

    // Cache für schnellen Zugriff
    this.cache.set(`task:${task.id}`, task);

    return task;
  }

  // Nächsten Task aus Queue holen (FIFO)
  async getNext() {
    if (this.queue.length === 0) {
      return null;
    }

    const task = this.queue.shift();
    return task;
  }

  // Task nach Priorität einfügen
  async addWithPriority(task, priority = 0) {
    task.priority = priority;

    // Höhere Priorität = weiter vorne
    const insertIndex = this.queue.findIndex(t => (t.priority || 0) < priority);

    if (insertIndex === -1) {
      this.queue.push(task);
    } else {
      this.queue.splice(insertIndex, 0, task);
    }

    this.cache.set(`task:${task.id}`, task);
    return task;
  }

  // Queue-Größe
  async size() {
    return this.queue.length;
  }

  // Queue leeren
  async clear() {
    this.queue = [];
    this.cache.flushAll();
  }

  // Alle Tasks in Queue auflisten
  async list() {
    return [...this.queue];
  }

  // Task aus Queue entfernen
  async remove(taskId) {
    const index = this.queue.findIndex(t => t.id === taskId);
    if (index !== -1) {
      this.queue.splice(index, 1);
      this.cache.del(`task:${taskId}`);
      return true;
    }
    return false;
  }

  // Prüfen ob Task in Queue ist
  async has(taskId) {
    return this.queue.some(t => t.id === taskId);
  }
}

module.exports = Queue;
