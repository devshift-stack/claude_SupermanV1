const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

class Storage {
  constructor(options = {}) {
    this.dbPath = options.dbPath || path.join(__dirname, '..', '..', 'data', 'supervisor.db');
    this.db = null;
    this.ready = this.init();
  }

  async init() {
    const SQL = await initSqlJs();

    // Lade existierende DB oder erstelle neue
    try {
      if (fs.existsSync(this.dbPath)) {
        const buffer = fs.readFileSync(this.dbPath);
        this.db = new SQL.Database(buffer);
      } else {
        this.db = new SQL.Database();
      }
    } catch (e) {
      this.db = new SQL.Database();
    }

    this.db.run(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        prompt TEXT NOT NULL,
        provider TEXT DEFAULT 'openai',
        options TEXT,
        status TEXT DEFAULT 'pending',
        result TEXT,
        error TEXT,
        created_at TEXT,
        started_at TEXT,
        completed_at TEXT,
        failed_at TEXT
      )
    `);

    this.db.run(`CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status)`);
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_tasks_created ON tasks(created_at)`);

    this.persist();
  }

  persist() {
    try {
      const dir = path.dirname(this.dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const data = this.db.export();
      fs.writeFileSync(this.dbPath, Buffer.from(data));
    } catch (e) {
      console.error('DB persist error:', e);
    }
  }

  async saveTask(task) {
    await this.ready;

    this.db.run(`
      INSERT OR REPLACE INTO tasks
      (id, prompt, provider, options, status, result, error, created_at, started_at, completed_at, failed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      task.id,
      task.prompt,
      task.provider,
      JSON.stringify(task.options || {}),
      task.status,
      task.result ? JSON.stringify(task.result) : null,
      task.error,
      task.createdAt,
      task.startedAt || null,
      task.completedAt || null,
      task.failedAt || null
    ]);

    this.persist();
    return task;
  }

  async updateTask(task) {
    return this.saveTask(task);
  }

  async getTask(taskId) {
    await this.ready;

    const stmt = this.db.prepare('SELECT * FROM tasks WHERE id = ?');
    stmt.bind([taskId]);

    if (stmt.step()) {
      const row = stmt.getAsObject();
      stmt.free();
      return this.rowToTask(row);
    }
    stmt.free();
    return null;
  }

  async listTasks(filters = {}) {
    await this.ready;

    let sql = 'SELECT * FROM tasks';
    const params = [];

    if (filters.status) {
      sql += ' WHERE status = ?';
      params.push(filters.status);
    }

    sql += ' ORDER BY created_at DESC';

    if (filters.limit) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }

    const results = [];
    const stmt = this.db.prepare(sql);
    if (params.length > 0) stmt.bind(params);

    while (stmt.step()) {
      results.push(this.rowToTask(stmt.getAsObject()));
    }
    stmt.free();

    return results;
  }

  async deleteTask(taskId) {
    await this.ready;
    this.db.run('DELETE FROM tasks WHERE id = ?', [taskId]);
    this.persist();
    return true;
  }

  rowToTask(row) {
    return {
      id: row.id,
      prompt: row.prompt,
      provider: row.provider,
      options: JSON.parse(row.options || '{}'),
      status: row.status,
      result: row.result ? JSON.parse(row.result) : null,
      error: row.error,
      createdAt: row.created_at,
      startedAt: row.started_at,
      completedAt: row.completed_at,
      failedAt: row.failed_at
    };
  }

  close() {
    if (this.db) {
      this.persist();
      this.db.close();
    }
  }
}

module.exports = Storage;
