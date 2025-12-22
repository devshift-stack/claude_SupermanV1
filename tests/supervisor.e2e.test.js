const Supervisor = require('../supervisor/src/Supervisor');
const Queue = require('../supervisor/src/Queue');
const Storage = require('../supervisor/src/Storage');
const Knowledge = require('../supervisor/src/Knowledge');

describe('Supervisor E2E', () => {
  let supervisor;

  beforeEach(() => {
    supervisor = new Supervisor();
  });

  describe('Queue', () => {
    let queue;

    beforeEach(() => {
      queue = new Queue();
    });

    it('should add and retrieve tasks (FIFO)', async () => {
      await queue.add({ id: '1', prompt: 'First' });
      await queue.add({ id: '2', prompt: 'Second' });

      const first = await queue.getNext();
      expect(first.id).toBe('1');

      const second = await queue.getNext();
      expect(second.id).toBe('2');

      const empty = await queue.getNext();
      expect(empty).toBeNull();
    });

    it('should handle priority', async () => {
      await queue.add({ id: '1', prompt: 'Normal' });
      await queue.addWithPriority({ id: '2', prompt: 'Urgent' }, 10);

      const first = await queue.getNext();
      expect(first.id).toBe('2');
    });

    it('should track queue size', async () => {
      expect(await queue.size()).toBe(0);
      await queue.add({ id: '1', prompt: 'Test' });
      expect(await queue.size()).toBe(1);
    });
  });

  describe('Supervisor', () => {
    it('should submit and track task', async () => {
      const task = await supervisor.submitTask({
        prompt: 'Test prompt',
        provider: 'openai'
      });

      expect(task).toHaveProperty('id');
      expect(task.status).toBe('pending');

      const retrieved = await supervisor.getTask(task.id);
      expect(retrieved.id).toBe(task.id);
    });

    it('should list tasks', async () => {
      await supervisor.submitTask({ prompt: 'Task 1' });
      await supervisor.submitTask({ prompt: 'Task 2' });

      const tasks = await supervisor.listTasks({ limit: 10 });
      expect(tasks.length).toBeGreaterThanOrEqual(2);
    });

    it('should provide stats', async () => {
      const stats = await supervisor.getStats();
      expect(stats).toHaveProperty('total');
      expect(stats).toHaveProperty('pending');
      expect(stats).toHaveProperty('providers');
    });
  });
});
