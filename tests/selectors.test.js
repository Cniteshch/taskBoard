// tests/selectors.test.js
import { describe, it, expect } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import tasksReducer, {
  selectGroupedTasks,
  selectTaskCounts,
  selectAllAssignees,
  selectFilteredTasks,
  selectActiveTask,
} from '../src/store/slices/tasksSlice.js';
import filtersReducer, { toggleStatusFilter, togglePriorityFilter } from '../src/store/slices/filtersSlice.js';
import toastsReducer from '../src/store/slices/toastsSlice.js';

function makeStore(tasks = [], filters = {}) {
  const store = configureStore({
    reducer: { tasks: tasksReducer, filters: filtersReducer, toasts: toastsReducer },
  });

  // Inject tasks directly via internal action
  if (tasks.length) {
    store.dispatch({ type: 'tasks/fetchAll/fulfilled', payload: tasks });
  }

  return store;
}

const BASE_TASKS = [
  { id: '1', title: 'Alpha', priority: 'high',   assignee: 'Alice', status: 'backlog',     createdAt: '2024-01-01T00:00:00Z', updatedAt: '2024-01-01T00:00:00Z', description: '', dueDate: '' },
  { id: '2', title: 'Beta',  priority: 'low',    assignee: 'Bob',   status: 'in_progress', createdAt: '2024-01-02T00:00:00Z', updatedAt: '2024-01-02T00:00:00Z', description: '', dueDate: '' },
  { id: '3', title: 'Gamma', priority: 'critical',assignee: 'Alice', status: 'review',      createdAt: '2024-01-03T00:00:00Z', updatedAt: '2024-01-03T00:00:00Z', description: '', dueDate: '' },
  { id: '4', title: 'Delta', priority: 'medium', assignee: 'Carol', status: 'done',         createdAt: '2024-01-04T00:00:00Z', updatedAt: '2024-01-04T00:00:00Z', description: '', dueDate: '' },
];

// ─── selectTaskCounts ─────────────────────────────────────────────────────────

describe('selectTaskCounts', () => {
  it('counts tasks per status correctly', () => {
    const store = makeStore(BASE_TASKS);
    const counts = selectTaskCounts(store.getState());
    expect(counts.backlog).toBe(1);
    expect(counts.in_progress).toBe(1);
    expect(counts.review).toBe(1);
    expect(counts.done).toBe(1);
  });

  it('returns 0 for statuses with no tasks', () => {
    const store = makeStore([BASE_TASKS[0]]); // only a backlog task
    const counts = selectTaskCounts(store.getState());
    expect(counts.in_progress).toBe(0);
    expect(counts.review).toBe(0);
    expect(counts.done).toBe(0);
  });
});

// ─── selectAllAssignees ───────────────────────────────────────────────────────

describe('selectAllAssignees', () => {
  it('returns unique sorted assignees', () => {
    const store = makeStore(BASE_TASKS);
    const assignees = selectAllAssignees(store.getState());
    expect(assignees).toEqual(['Alice', 'Bob', 'Carol']);
  });

  it('excludes empty/null assignees', () => {
    const tasks = [
      { ...BASE_TASKS[0], assignee: '' },
      { ...BASE_TASKS[1], assignee: null },
      { ...BASE_TASKS[2], assignee: 'Zara' },
    ];
    const store = makeStore(tasks);
    const assignees = selectAllAssignees(store.getState());
    expect(assignees).toEqual(['Zara']);
  });
});

// ─── selectFilteredTasks ─────────────────────────────────────────────────────

describe('selectFilteredTasks', () => {
  it('returns all tasks when no filters active', () => {
    const store = makeStore(BASE_TASKS);
    const result = selectFilteredTasks(store.getState());
    expect(result).toHaveLength(4);
  });

  it('filters by status when status filter toggled', () => {
    const store = makeStore(BASE_TASKS);
    store.dispatch(toggleStatusFilter('backlog'));
    const result = selectFilteredTasks(store.getState());
    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('backlog');
  });

  it('filters by multiple priorities', () => {
    const store = makeStore(BASE_TASKS);
    store.dispatch(togglePriorityFilter('high'));
    store.dispatch(togglePriorityFilter('critical'));
    const result = selectFilteredTasks(store.getState());
    expect(result).toHaveLength(2);
    expect(result.map((t) => t.id).sort()).toEqual(['1', '3']);
  });
});

// ─── selectGroupedTasks ───────────────────────────────────────────────────────

describe('selectGroupedTasks', () => {
  it('groups tasks by status with correct counts', () => {
    const store = makeStore(BASE_TASKS);
    const grouped = selectGroupedTasks(store.getState());
    expect(grouped.backlog).toHaveLength(1);
    expect(grouped.in_progress).toHaveLength(1);
    expect(grouped.review).toHaveLength(1);
    expect(grouped.done).toHaveLength(1);
  });

  it('sorts tasks within each group by priority descending', () => {
    const tasks = [
      { id: 'a', title: 'Low',      priority: 'low',      status: 'backlog', assignee: '', createdAt: '2024-01-01T00:00:00Z', updatedAt: '', description: '', dueDate: '' },
      { id: 'b', title: 'Critical', priority: 'critical', status: 'backlog', assignee: '', createdAt: '2024-01-01T00:00:00Z', updatedAt: '', description: '', dueDate: '' },
      { id: 'c', title: 'High',     priority: 'high',     status: 'backlog', assignee: '', createdAt: '2024-01-01T00:00:00Z', updatedAt: '', description: '', dueDate: '' },
    ];
    const store = makeStore(tasks);
    const grouped = selectGroupedTasks(store.getState());
    expect(grouped.backlog.map((t) => t.priority)).toEqual(['critical', 'high', 'low']);
  });

  it('returns empty arrays for statuses with no tasks after filtering', () => {
    const store = makeStore(BASE_TASKS);
    store.dispatch(toggleStatusFilter('done'));
    const grouped = selectGroupedTasks(store.getState());
    expect(grouped.backlog).toHaveLength(0);
    expect(grouped.done).toHaveLength(1);
  });
});

// ─── selectActiveTask ─────────────────────────────────────────────────────────

describe('selectActiveTask', () => {
  it('returns null when no task is active', () => {
    const store = makeStore(BASE_TASKS);
    const task = selectActiveTask(store.getState());
    expect(task).toBeNull();
  });

  it('returns the correct task after openEditModal', () => {
    const store = makeStore(BASE_TASKS);
    store.dispatch({ type: 'tasks/openEditModal', payload: '2' });
    const task = selectActiveTask(store.getState());
    expect(task?.id).toBe('2');
    expect(task?.title).toBe('Beta');
  });

  it('returns null after closeModal', () => {
    const store = makeStore(BASE_TASKS);
    store.dispatch({ type: 'tasks/openEditModal', payload: '1' });
    store.dispatch({ type: 'tasks/closeModal' });
    const task = selectActiveTask(store.getState());
    expect(task).toBeNull();
  });
});
