// tests/taskUtils.test.js
import { describe, it, expect, beforeEach } from 'vitest';
import {
  filterTasks,
  groupTasksByStatus,
  sortTasksByPriority,
  validateTask,
  getInitials,
  formatDueDate,
  hasActiveFilters,
} from '../src/utils/taskUtils';
import { TASK_STATUS, TASK_STATUS_ORDER } from '../src/constants/task';

const makeTasks = () => [
  {
    id: '1',
    title: 'Fix login bug',
    description: 'Auth broken',
    priority: 'high',
    assignee: 'Alice',
    status: 'backlog',
    dueDate: '',
    createdAt: '2024-01-01T00:00:00.000Z',
  },
  {
    id: '2',
    title: 'Write unit tests',
    description: 'Need coverage',
    priority: 'medium',
    assignee: 'Bob',
    status: 'in_progress',
    dueDate: '',
    createdAt: '2024-01-02T00:00:00.000Z',
  },
  {
    id: '3',
    title: 'Deploy to staging',
    description: 'Release v2',
    priority: 'critical',
    assignee: 'Alice',
    status: 'review',
    dueDate: '',
    createdAt: '2024-01-03T00:00:00.000Z',
  },
  {
    id: '4',
    title: 'Update readme',
    description: 'Docs',
    priority: 'low',
    assignee: 'Carol',
    status: 'done',
    dueDate: '',
    createdAt: '2024-01-04T00:00:00.000Z',
  },
];

// ─── filterTasks ─────────────────────────────────────────────────────────────

describe('filterTasks', () => {
  let tasks;
  beforeEach(() => { tasks = makeTasks(); });

  it('returns all tasks when filters are empty', () => {
    const result = filterTasks(tasks, { search: '', status: [], priority: [], assignee: [] });
    expect(result).toHaveLength(4);
  });

  it('filters by search — case-insensitive, title match', () => {
    const result = filterTasks(tasks, { search: 'login', status: [], priority: [], assignee: [] });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('1');
  });

  it('returns empty when search has no match', () => {
    const result = filterTasks(tasks, { search: 'zzznomatch', status: [], priority: [], assignee: [] });
    expect(result).toHaveLength(0);
  });

  it('filters by a single status', () => {
    const result = filterTasks(tasks, { search: '', status: ['backlog'], priority: [], assignee: [] });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('1');
  });

  it('filters by multiple statuses (OR within same filter)', () => {
    const result = filterTasks(tasks, { search: '', status: ['backlog', 'done'], priority: [], assignee: [] });
    expect(result).toHaveLength(2);
  });

  it('filters by priority', () => {
    const result = filterTasks(tasks, { search: '', status: [], priority: ['high', 'critical'], assignee: [] });
    expect(result).toHaveLength(2);
  });

  it('filters by assignee', () => {
    const result = filterTasks(tasks, { search: '', status: [], priority: [], assignee: ['Alice'] });
    expect(result).toHaveLength(2);
  });

  it('combines filters with AND logic', () => {
    const result = filterTasks(tasks, {
      search: 'Deploy',
      status: ['review'],
      priority: ['critical'],
      assignee: ['Alice'],
    });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('3');
  });

  it('returns empty when combined filters have no overlap', () => {
    const result = filterTasks(tasks, {
      search: '',
      status: ['done'],
      priority: ['critical'],
      assignee: [],
    });
    expect(result).toHaveLength(0);
  });
});

// ─── groupTasksByStatus ───────────────────────────────────────────────────────

describe('groupTasksByStatus', () => {
  it('groups tasks into correct status buckets', () => {
    const tasks = makeTasks();
    const grouped = groupTasksByStatus(tasks, TASK_STATUS_ORDER);
    expect(grouped[TASK_STATUS.BACKLOG]).toHaveLength(1);
    expect(grouped[TASK_STATUS.IN_PROGRESS]).toHaveLength(1);
    expect(grouped[TASK_STATUS.REVIEW]).toHaveLength(1);
    expect(grouped[TASK_STATUS.DONE]).toHaveLength(1);
  });

  it('produces empty arrays for statuses with no tasks', () => {
    const grouped = groupTasksByStatus([], TASK_STATUS_ORDER);
    TASK_STATUS_ORDER.forEach((s) => expect(grouped[s]).toHaveLength(0));
  });
});

// ─── sortTasksByPriority ─────────────────────────────────────────────────────

describe('sortTasksByPriority', () => {
  it('sorts critical before high before medium before low', () => {
    const tasks = [
      { id: 'a', priority: 'low', createdAt: '2024-01-01T00:00:00Z' },
      { id: 'b', priority: 'critical', createdAt: '2024-01-01T00:00:00Z' },
      { id: 'c', priority: 'medium', createdAt: '2024-01-01T00:00:00Z' },
      { id: 'd', priority: 'high', createdAt: '2024-01-01T00:00:00Z' },
    ];
    const sorted = sortTasksByPriority(tasks);
    expect(sorted.map((t) => t.priority)).toEqual(['critical', 'high', 'medium', 'low']);
  });

  it('does not mutate the original array', () => {
    const tasks = [
      { id: 'a', priority: 'low', createdAt: '2024-01-01T00:00:00Z' },
      { id: 'b', priority: 'high', createdAt: '2024-01-01T00:00:00Z' },
    ];
    const original = [...tasks];
    sortTasksByPriority(tasks);
    expect(tasks[0].id).toBe(original[0].id);
  });

  it('breaks ties by createdAt (most recent first)', () => {
    const tasks = [
      { id: 'a', priority: 'high', createdAt: '2024-01-01T00:00:00Z' },
      { id: 'b', priority: 'high', createdAt: '2024-01-03T00:00:00Z' },
    ];
    const sorted = sortTasksByPriority(tasks);
    expect(sorted[0].id).toBe('b');
  });
});

// ─── validateTask ─────────────────────────────────────────────────────────────

describe('validateTask', () => {
  it('returns no errors for valid task', () => {
    const future = new Date();
    future.setDate(future.getDate() + 5);
    const errors = validateTask({
      title: 'Valid title',
      priority: 'medium',
      dueDate: future.toISOString().split('T')[0],
    });
    expect(Object.keys(errors)).toHaveLength(0);
  });

  it('requires title', () => {
    const errors = validateTask({ title: '', priority: 'low', dueDate: '' });
    expect(errors.title).toBeDefined();
  });

  it('requires title to not be only whitespace', () => {
    const errors = validateTask({ title: '   ', priority: 'low', dueDate: '' });
    expect(errors.title).toBeDefined();
  });

  it('requires priority', () => {
    const errors = validateTask({ title: 'Some title', priority: '', dueDate: '' });
    expect(errors.priority).toBeDefined();
  });

  it('rejects past due date', () => {
    const past = new Date();
    past.setDate(past.getDate() - 1);
    const errors = validateTask({
      title: 'Task',
      priority: 'low',
      dueDate: past.toISOString().split('T')[0],
    });
    expect(errors.dueDate).toBeDefined();
  });

  it('allows today as a due date', () => {
    const today = new Date().toISOString().split('T')[0];
    const errors = validateTask({ title: 'Task', priority: 'low', dueDate: today });
    expect(errors.dueDate).toBeUndefined();
  });

  it('allows empty due date', () => {
    const errors = validateTask({ title: 'Task', priority: 'low', dueDate: '' });
    expect(errors.dueDate).toBeUndefined();
  });

  it('validates title max length', () => {
    const errors = validateTask({ title: 'a'.repeat(121), priority: 'low', dueDate: '' });
    expect(errors.title).toBeDefined();
  });
});

// ─── getInitials ──────────────────────────────────────────────────────────────

describe('getInitials', () => {
  it('extracts initials from a full name', () => {
    expect(getInitials('Alice Chen')).toBe('AC');
  });

  it('handles single word names', () => {
    expect(getInitials('Alice')).toBe('A');
  });

  it('returns ? for empty string', () => {
    expect(getInitials('')).toBe('?');
  });

  it('returns ? for null/undefined', () => {
    expect(getInitials(null)).toBe('?');
  });

  it('truncates to 2 characters', () => {
    expect(getInitials('Alice Chen Wang')).toBe('AC');
  });
});

// ─── hasActiveFilters ────────────────────────────────────────────────────────

describe('hasActiveFilters', () => {
  it('returns false when all filters are empty', () => {
    expect(hasActiveFilters({ search: '', status: [], priority: [], assignee: [] })).toBe(false);
  });

  it('returns true when search has a value', () => {
    expect(hasActiveFilters({ search: 'hello', status: [], priority: [], assignee: [] })).toBe(true);
  });

  it('returns true when status has values', () => {
    expect(hasActiveFilters({ search: '', status: ['backlog'], priority: [], assignee: [] })).toBe(true);
  });

  it('returns true when priority has values', () => {
    expect(hasActiveFilters({ search: '', status: [], priority: ['high'], assignee: [] })).toBe(true);
  });

  it('returns true when assignee has values', () => {
    expect(hasActiveFilters({ search: '', status: [], priority: [], assignee: ['Alice'] })).toBe(true);
  });
});
