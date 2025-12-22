const request = require('supertest');
const app = require('../server/app');

describe('Supervisor API', () => {
  describe('GET /api/health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/api/health');
      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body).toHaveProperty('timestamp');
      expect(res.body).toHaveProperty('uptime');
    });

    it('should return readiness status', async () => {
      const res = await request(app).get('/api/health/ready');
      expect(res.statusCode).toBe(200);
      expect(res.body.ready).toBe(true);
    });
  });

  describe('POST /api/supervisor/task', () => {
    it('should create a new task', async () => {
      const res = await request(app)
        .post('/api/supervisor/task')
        .send({ prompt: 'Test prompt', provider: 'openai' });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body).toHaveProperty('taskId');
      expect(res.body.status).toBe('pending');
    });

    it('should reject empty prompt', async () => {
      const res = await request(app)
        .post('/api/supervisor/task')
        .send({ provider: 'openai' });

      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error');
    });
  });

  describe('GET /api/supervisor/tasks', () => {
    it('should return task list', async () => {
      const res = await request(app).get('/api/supervisor/tasks');
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('tasks');
      expect(Array.isArray(res.body.tasks)).toBe(true);
    });
  });

  describe('GET /api/supervisor/stats', () => {
    it('should return statistics', async () => {
      const res = await request(app).get('/api/supervisor/stats');
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('total');
      expect(res.body).toHaveProperty('pending');
      expect(res.body).toHaveProperty('completed');
    });
  });
});
