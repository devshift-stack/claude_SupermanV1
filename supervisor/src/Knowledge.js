const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

class Knowledge {
  constructor(options = {}) {
    this.dbPath = options.dbPath || path.join(__dirname, '..', '..', 'data', 'knowledge.db');
    this.db = null;
    this.ready = this.init();
  }

  async init() {
    const SQL = await initSqlJs();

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
      CREATE TABLE IF NOT EXISTS knowledge (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        prompt TEXT NOT NULL,
        response TEXT NOT NULL,
        provider TEXT,
        tags TEXT,
        metadata TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    this.db.run(`CREATE INDEX IF NOT EXISTS idx_knowledge_created ON knowledge(created_at)`);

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
      console.error('Knowledge DB persist error:', e);
    }
  }

  async store({ prompt, response, provider, tags = [], metadata = {} }) {
    await this.ready;

    this.db.run(`
      INSERT INTO knowledge (prompt, response, provider, tags, metadata, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      prompt,
      typeof response === 'object' ? JSON.stringify(response) : response,
      provider,
      tags.join(','),
      JSON.stringify(metadata),
      new Date().toISOString()
    ]);

    this.persist();

    // Get last inserted ID
    const result = this.db.exec('SELECT last_insert_rowid() as id');
    return { id: result[0]?.values[0]?.[0] || 0 };
  }

  async search(query, limit = 10) {
    await this.ready;

    // Simple LIKE search (FTS not available in sql.js without extensions)
    const sql = `
      SELECT * FROM knowledge
      WHERE prompt LIKE ? OR response LIKE ?
      ORDER BY created_at DESC
      LIMIT ?
    `;

    const results = [];
    const stmt = this.db.prepare(sql);
    stmt.bind([`%${query}%`, `%${query}%`, limit]);

    while (stmt.step()) {
      results.push(this.rowToKnowledge(stmt.getAsObject()));
    }
    stmt.free();

    return results;
  }

  async getRecent(limit = 20) {
    await this.ready;

    const results = [];
    const stmt = this.db.prepare('SELECT * FROM knowledge ORDER BY created_at DESC LIMIT ?');
    stmt.bind([limit]);

    while (stmt.step()) {
      results.push(this.rowToKnowledge(stmt.getAsObject()));
    }
    stmt.free();

    return results;
  }

  async get(id) {
    await this.ready;

    const stmt = this.db.prepare('SELECT * FROM knowledge WHERE id = ?');
    stmt.bind([id]);

    if (stmt.step()) {
      const row = stmt.getAsObject();
      stmt.free();
      return this.rowToKnowledge(row);
    }
    stmt.free();
    return null;
  }

  async count() {
    await this.ready;

    const result = this.db.exec('SELECT COUNT(*) as count FROM knowledge');
    return result[0]?.values[0]?.[0] || 0;
  }

  async delete(id) {
    await this.ready;
    this.db.run('DELETE FROM knowledge WHERE id = ?', [id]);
    this.persist();
    return true;
  }

  async getByTag(tag, limit = 50) {
    await this.ready;

    const results = [];
    const stmt = this.db.prepare(`
      SELECT * FROM knowledge
      WHERE tags LIKE ?
      ORDER BY created_at DESC
      LIMIT ?
    `);
    stmt.bind([`%${tag}%`, limit]);

    while (stmt.step()) {
      results.push(this.rowToKnowledge(stmt.getAsObject()));
    }
    stmt.free();

    return results;
  }

  rowToKnowledge(row) {
    return {
      id: row.id,
      prompt: row.prompt,
      response: row.response,
      provider: row.provider,
      tags: row.tags ? row.tags.split(',') : [],
      metadata: JSON.parse(row.metadata || '{}'),
      createdAt: row.created_at
    };
  }

  close() {
    if (this.db) {
      this.persist();
      this.db.close();
    }
  }
}

module.exports = Knowledge;
