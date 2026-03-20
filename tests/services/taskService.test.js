import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { taskService } from '../../src/services/taskService.js';

describe('taskService.js', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('fetchAll', () => {
    it('returns seed tasks when storage is empty', async () => {
      const result = await taskService.fetchAll();
      expect(result.error).toBeNull();
      expect(result.data).toBeTruthy();
      expect(result.data.length).toBeGreaterThan(0);
    });

    it('returns existing tasks from localStorage when available', async () => {
      const mockTasks = [
        { id: '1', title: 'Test Task', status: 'backlog', priority: 'high' },
      ];
      localStorage.setItem('taskflow_tasks', JSON.stringify(mockTasks));

      const result = await taskService.fetchAll();
      expect(result.error).toBeNull();
      expect(result.data).toEqual(mockTasks);
      expect(result.data.length).toBe(1);
    });

    it('handles corrupted localStorage gracefully', async () => {
      localStorage.setItem('taskflow_tasks', 'invalid json {]');

      const result = await taskService.fetchAll();
      expect(result.error).toBeNull();
      expect(result.data).toBeTruthy();
      // Should return seed data on parse error
      expect(result.data.length).toBeGreaterThan(0);
    });

    it('saves seed data to localStorage on first fetch', async () => {
      await taskService.fetchAll();

      const stored = localStorage.getItem('taskflow_tasks');
      expect(stored).toBeTruthy();
      const parsed = JSON.parse(stored);
      expect(parsed.length).toBeGreaterThan(0);
    });

    it('returns data and null error on success', async () => {
      const result = await taskService.fetchAll();
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('error');
      expect(result.error).toBeNull();
    });
  });

  describe('create', () => {
    it('adds a new task to storage', async () => {
      const newTask = {
        id: 'task-new-1',
        title: 'New Task',
        description: 'Test creating new task',
        priority: 'high',
        status: 'backlog',
        assignee: 'Test User',
        dueDate: '2024-12-31',
      };

      const result = await taskService.create(newTask);
      expect(result.data).toEqual(newTask);
      expect(result.error).toBeNull();

      // Verify saved to storage
      const stored = JSON.parse(localStorage.getItem('taskflow_tasks'));
      expect(stored.some(t => t.id === 'task-new-1')).toBe(true);
    });

    it('preserves existing tasks when creating new one', async () => {
      const existingTasks = [
        { id: '1', title: 'Existing Task' },
      ];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      const newTask = { id: '2', title: 'New Task' };
      await taskService.create(newTask);

      const stored = JSON.parse(localStorage.getItem('taskflow_tasks'));
      expect(stored.length).toBe(2);
      expect(stored.find(t => t.id === '1')).toBeTruthy();
      expect(stored.find(t => t.id === '2')).toBeTruthy();
    });

    it('handles empty storage when creating', async () => {
      // Ensure storage is empty
      localStorage.removeItem('taskflow_tasks');

      const newTask = { id: '1', title: 'First Task' };
      await taskService.create(newTask);

      const stored = JSON.parse(localStorage.getItem('taskflow_tasks'));
      expect(stored.length).toBe(1);
      expect(stored[0]).toEqual(newTask);
    });

    it('returns the created task data', async () => {
      const newTask = { id: '1', title: 'Task', priority: 'medium' };
      const result = await taskService.create(newTask);

      expect(result.data).toEqual(newTask);
      expect(result.error).toBeNull();
    });
  });

  describe('update', () => {
    it('updates an existing task', async () => {
      const existingTasks = [
        { id: '1', title: 'Original Task', priority: 'low' },
      ];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      const updatedTask = { id: '1', title: 'Updated Task', priority: 'high' };
      const result = await taskService.update(updatedTask);

      expect(result.data).toEqual(updatedTask);
      expect(result.error).toBeNull();

      const stored = JSON.parse(localStorage.getItem('taskflow_tasks'));
      expect(stored[0].title).toBe('Updated Task');
      expect(stored[0].priority).toBe('high');
    });

    it('handles updating when storage is empty', async () => {
      const updatedTask = { id: '1', title: 'Task' };
      const result = await taskService.update(updatedTask);

      expect(result.data).toEqual(updatedTask);
      expect(result.error).toBeNull();
    });

    it('preserves other tasks when updating one', async () => {
      const existingTasks = [
        { id: '1', title: 'Task 1' },
        { id: '2', title: 'Task 2' },
      ];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      const updatedTask = { id: '1', title: 'Task 1 Updated' };
      await taskService.update(updatedTask);

      const stored = JSON.parse(localStorage.getItem('taskflow_tasks'));
      expect(stored.length).toBe(2);
      expect(stored[0].title).toBe('Task 1 Updated');
      expect(stored[1].title).toBe('Task 2');
    });

    it('returns the updated task', async () => {
      const updatedTask = {
        id: '1',
        title: 'Updated',
        status: 'done',
        priority: 'critical',
      };
      const result = await taskService.update(updatedTask);

      expect(result.data).toEqual(updatedTask);
      expect(result.data.title).toBe('Updated');
    });
  });

  describe('remove', () => {
    it('removes a task from storage', async () => {
      const existingTasks = [
        { id: '1', title: 'Task 1' },
        { id: '2', title: 'Task 2' },
      ];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      const result = await taskService.remove('1');

      expect(result.data).toBe('1');
      expect(result.error).toBeNull();

      const stored = JSON.parse(localStorage.getItem('taskflow_tasks'));
      expect(stored.length).toBe(1);
      expect(stored[0].id).toBe('2');
    });

    it('handles removing non-existent task gracefully', async () => {
      const existingTasks = [{ id: '1', title: 'Task 1' }];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      const result = await taskService.remove('999');

      expect(result.data).toBe('999');
      expect(result.error).toBeNull();
    });

    it('handles removing from empty storage', async () => {
      const result = await taskService.remove('1');

      expect(result.data).toBe('1');
      expect(result.error).toBeNull();
    });

    it('returns the removed task ID', async () => {
      const existingTasks = [{ id: 'task-123', title: 'Task' }];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      const result = await taskService.remove('task-123');

      expect(result.data).toBe('task-123');
    });

    it('removes only the specified task', async () => {
      const existingTasks = [
        { id: '1', title: 'Task 1' },
        { id: '2', title: 'Task 2' },
        { id: '3', title: 'Task 3' },
      ];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      await taskService.remove('2');

      const stored = JSON.parse(localStorage.getItem('taskflow_tasks'));
      expect(stored.length).toBe(2);
      expect(stored.find(t => t.id === '2')).toBeUndefined();
      expect(stored.find(t => t.id === '1')).toBeTruthy();
      expect(stored.find(t => t.id === '3')).toBeTruthy();
    });
  });

  describe('updateStatus', () => {
    it('updates task status successfully', async () => {
      const existingTasks = [
        { id: '1', title: 'Task', status: 'backlog', updatedAt: '2024-01-01' },
      ];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      const result = await taskService.updateStatus('1', 'in_progress');

      expect(result.data.status).toBe('in_progress');
      expect(result.error).toBeNull();
    });

    it('returns error when task not found', async () => {
      const existingTasks = [{ id: '1', title: 'Task' }];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      const result = await taskService.updateStatus('999', 'done');

      expect(result.data).toBeNull();
      expect(result.error).toBe('Task not found');
    });

    it('updates the updatedAt timestamp', async () => {
      const existingTasks = [
        { id: '1', title: 'Task', status: 'backlog', updatedAt: '2024-01-01' },
      ];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      const result = await taskService.updateStatus('1', 'done');

      expect(result.data.updatedAt).not.toBe('2024-01-01');
      // Check it's a valid ISO date
      expect(new Date(result.data.updatedAt)).toBeTruthy();
    });

    it('preserves other task properties when updating status', async () => {
      const existingTasks = [
        {
          id: '1',
          title: 'Original Title',
          status: 'backlog',
          priority: 'high',
          assignee: 'Alice',
          updatedAt: '2024-01-01',
        },
      ];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      const result = await taskService.updateStatus('1', 'review');

      expect(result.data.title).toBe('Original Title');
      expect(result.data.priority).toBe('high');
      expect(result.data.assignee).toBe('Alice');
      expect(result.data.status).toBe('review');
    });

    it('handles updating status from one to another', async () => {
      const existingTasks = [
        { id: '1', title: 'Task', status: 'backlog', updatedAt: '2024-01-01' },
      ];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      // Update from backlog to in_progress
      let result = await taskService.updateStatus('1', 'in_progress');
      expect(result.data.status).toBe('in_progress');

      // Update from in_progress to review
      result = await taskService.updateStatus('1', 'review');
      expect(result.data.status).toBe('review');

      // Update from review to done
      result = await taskService.updateStatus('1', 'done');
      expect(result.data.status).toBe('done');
    });

    it('returns the updated task data', async () => {
      const existingTasks = [
        { id: '1', title: 'Task', status: 'backlog', updatedAt: '2024-01-01' },
      ];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      const result = await taskService.updateStatus('1', 'done');

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('error');
      expect(result.data.id).toBe('1');
    });

    it('persists status change to localStorage', async () => {
      const existingTasks = [
        { id: '1', title: 'Task', status: 'backlog', updatedAt: '2024-01-01' },
      ];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      await taskService.updateStatus('1', 'done');

      const stored = JSON.parse(localStorage.getItem('taskflow_tasks'));
      expect(stored[0].status).toBe('done');
    });

    it('handles updating status when multiple tasks exist', async () => {
      const existingTasks = [
        { id: '1', title: 'Task 1', status: 'backlog', updatedAt: '2024-01-01' },
        { id: '2', title: 'Task 2', status: 'backlog', updatedAt: '2024-01-01' },
        { id: '3', title: 'Task 3', status: 'backlog', updatedAt: '2024-01-01' },
      ];
      localStorage.setItem('taskflow_tasks', JSON.stringify(existingTasks));

      await taskService.updateStatus('2', 'done');

      const stored = JSON.parse(localStorage.getItem('taskflow_tasks'));
      expect(stored[0].status).toBe('backlog');
      expect(stored[1].status).toBe('done');
      expect(stored[2].status).toBe('backlog');
    });
  });

  describe('error handling', () => {
    it('handles localStorage errors gracefully', async () => {
      // Mock localStorage to throw error
      const originalSetItem = localStorage.setItem;
      localStorage.setItem = vi.fn(() => {
        throw new Error('Storage full');
      });

      // Should not throw
      const newTask = { id: '1', title: 'Task' };
      const result = await taskService.create(newTask);
      expect(result.data).toEqual(newTask);

      localStorage.setItem = originalSetItem;
    });
  });
});
