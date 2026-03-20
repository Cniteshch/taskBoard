import { describe, it, expect, vi } from 'vitest';
import tasksReducer, {
  openCreateModal,
  openEditModal,
  closeModal,
  optimisticMoveTask,
  fetchTasks,
  createTask,
  updateTask,
  deleteTask,
  moveTask,
} from '../src/store/slices/tasksSlice';
import filtersReducer, {
  setSearch,
  toggleStatusFilter,
  togglePriorityFilter,
  toggleAssigneeFilter,
  clearAllFilters,
} from '../src/store/slices/filtersSlice';

describe('tasksSlice reducers', () => {
  const initialState = {
    items: [],
    status: 'idle',
    error: null,
    activeTaskId: null,
    modalMode: null,
  };

  it('openCreateModal sets modalMode to create', () => {
    const state = tasksReducer(initialState, openCreateModal());
    expect(state.modalMode).toBe('create');
    expect(state.activeTaskId).toBeNull();
  });

  it('openEditModal sets modalMode to edit and activeTaskId', () => {
    const state = tasksReducer(initialState, openEditModal('task-123'));
    expect(state.modalMode).toBe('edit');
    expect(state.activeTaskId).toBe('task-123');
  });

  it('closeModal clears modalMode and activeTaskId', () => {
    const withModal = { ...initialState, modalMode: 'edit', activeTaskId: 'task-123' };
    const state = tasksReducer(withModal, closeModal());
    expect(state.modalMode).toBeNull();
    expect(state.activeTaskId).toBeNull();
  });

  it('optimisticMoveTask updates the task status', () => {
    const stateWithTask = {
      ...initialState,
      items: [
        { id: 'task-1', title: 'Test', status: 'backlog', priority: 'low', updatedAt: '2024-01-01T00:00:00Z' },
      ],
    };
    const state = tasksReducer(stateWithTask, optimisticMoveTask({ taskId: 'task-1', status: 'in_progress' }));
    expect(state.items[0].status).toBe('in_progress');
  });

  it('optimisticMoveTask updates updatedAt timestamp', () => {
    const before = '2024-01-01T00:00:00Z';
    const stateWithTask = {
      ...initialState,
      items: [{ id: 'task-1', title: 'Test', status: 'backlog', priority: 'low', updatedAt: before }],
    };
    const state = tasksReducer(stateWithTask, optimisticMoveTask({ taskId: 'task-1', status: 'done' }));
    expect(state.items[0].updatedAt).not.toBe(before);
  });

  it('optimisticMoveTask does nothing when task not found', () => {
    const stateWithTask = {
      ...initialState,
      items: [{ id: 'task-1', title: 'Test', status: 'backlog', priority: 'low', updatedAt: '' }],
    };
    const state = tasksReducer(stateWithTask, optimisticMoveTask({ taskId: 'task-999', status: 'done' }));
    expect(state.items[0].status).toBe('backlog');
  });
});

describe('filtersSlice reducers', () => {
  const initialState = {
    search: '',
    status: [],
    priority: [],
    assignee: [],
  };

  it('setSearch updates search string', () => {
    const state = filtersReducer(initialState, setSearch('login'));
    expect(state.search).toBe('login');
  });

  it('toggleStatusFilter adds status when not present', () => {
    const state = filtersReducer(initialState, toggleStatusFilter('backlog'));
    expect(state.status).toContain('backlog');
  });

  it('toggleStatusFilter removes status when present', () => {
    const withStatus = { ...initialState, status: ['backlog'] };
    const state = filtersReducer(withStatus, toggleStatusFilter('backlog'));
    expect(state.status).not.toContain('backlog');
  });

  it('toggleStatusFilter holds multiple statuses', () => {
    let state = filtersReducer(initialState, toggleStatusFilter('backlog'));
    state = filtersReducer(state, toggleStatusFilter('done'));
    expect(state.status).toHaveLength(2);
    expect(state.status).toContain('backlog');
    expect(state.status).toContain('done');
  });

  it('togglePriorityFilter adds and removes priorities', () => {
    let state = filtersReducer(initialState, togglePriorityFilter('high'));
    expect(state.priority).toContain('high');
    state = filtersReducer(state, togglePriorityFilter('high'));
    expect(state.priority).not.toContain('high');
  });

  it('toggleAssigneeFilter adds and removes assignees', () => {
    let state = filtersReducer(initialState, toggleAssigneeFilter('Alice'));
    expect(state.assignee).toContain('Alice');
    state = filtersReducer(state, toggleAssigneeFilter('Alice'));
    expect(state.assignee).not.toContain('Alice');
  });

  it('clearAllFilters resets to initial state', () => {
    const dirtyState = {
      search: 'hello',
      status: ['backlog'],
      priority: ['high'],
      assignee: ['Bob'],
    };
    const state = filtersReducer(dirtyState, clearAllFilters());
    expect(state).toEqual(initialState);
  });
});

describe('tasksSlice async thunks', () => {
  const initialState = {
    items: [],
    status: 'idle',
    error: null,
    activeTaskId: null,
    modalMode: null,
  };

  describe('fetchTasks', () => {
    it('handles fetchTasks pending', () => {
      const state = tasksReducer(initialState, { type: fetchTasks.pending.type });
      expect(state.status).toBe('loading');
      expect(state.error).toBeNull();
    });

    it('handles fetchTasks fulfilled', () => {
      const tasks = [
        { id: '1', title: 'Task 1', status: 'backlog', priority: 'high' },
        { id: '2', title: 'Task 2', status: 'done', priority: 'low' },
      ];
      const state = tasksReducer(initialState, {
        type: fetchTasks.fulfilled.type,
        payload: tasks,
      });
      expect(state.status).toBe('succeeded');
      expect(state.items).toEqual(tasks);
      expect(state.error).toBeNull();
    });

    it('handles fetchTasks rejected', () => {
      const state = tasksReducer(initialState, {
        type: fetchTasks.rejected.type,
        payload: 'Network error',
      });
      expect(state.status).toBe('failed');
      expect(state.error).toBe('Network error');
    });
  });

  describe('createTask', () => {
    it('handles createTask fulfilled', () => {
      const newTask = { id: '3', title: 'New Task', status: 'backlog', priority: 'medium' };
      const state = tasksReducer(initialState, {
        type: createTask.fulfilled.type,
        payload: newTask,
      });
      expect(state.items).toContain(newTask);
      expect(state.modalMode).toBeNull();
      expect(state.activeTaskId).toBeNull();
    });

    it('handles createTask rejected', () => {
      const state = tasksReducer(initialState, {
        type: createTask.rejected.type,
        payload: 'Failed to create task',
      });
      expect(state.error).toBe('Failed to create task');
    });
  });

  describe('updateTask', () => {
    it('handles updateTask fulfilled', () => {
      const existing = {
        ...initialState,
        items: [{ id: '1', title: 'Old Title', status: 'backlog', priority: 'high' }],
      };
      const updated = { id: '1', title: 'New Title', status: 'done', priority: 'medium' };
      const state = tasksReducer(existing, {
        type: updateTask.fulfilled.type,
        payload: updated,
      });
      expect(state.items[0]).toEqual(updated);
      expect(state.modalMode).toBeNull();
      expect(state.activeTaskId).toBeNull();
    });

    it('handles updateTask rejected', () => {
      const state = tasksReducer(initialState, {
        type: updateTask.rejected.type,
        payload: 'Update failed',
      });
      expect(state.error).toBe('Update failed');
    });
  });

  describe('deleteTask', () => {
    it('handles deleteTask fulfilled', () => {
      const existing = {
        ...initialState,
        items: [
          { id: '1', title: 'Task 1' },
          { id: '2', title: 'Task 2' },
        ],
      };
      const state = tasksReducer(existing, {
        type: deleteTask.fulfilled.type,
        payload: '1',
      });
      expect(state.items).toHaveLength(1);
      expect(state.items[0].id).toBe('2');
      expect(state.modalMode).toBeNull();
    });

    it('handles deleteTask rejected', () => {
      const state = tasksReducer(initialState, {
        type: deleteTask.rejected.type,
        payload: 'Delete failed',
      });
      expect(state.error).toBe('Delete failed');
    });
  });

  describe('moveTask', () => {
    it('handles moveTask rejected', () => {
      const state = tasksReducer(initialState, {
        type: moveTask.rejected.type,
        payload: 'Move failed',
      });
      expect(state.error).toBe('Move failed');
    });
  });

  it('uses error fallback message when payload null', () => {
    const state = tasksReducer(initialState, {
      type: fetchTasks.rejected.type,
      payload: null,
    });
    expect(state.error).toBe('Failed to load tasks');
  });

  it('preserves items when updating specific task', () => {
    const existing = {
      ...initialState,
      items: [
        { id: '1', title: 'Keep this' },
        { id: '2', title: 'Update this' },
        { id: '3', title: 'Keep this' },
      ],
    };
    const updated = { id: '2', title: 'Updated' };
    const state = tasksReducer(existing, {
      type: updateTask.fulfilled.type,
      payload: updated,
    });
    expect(state.items).toHaveLength(3);
    expect(state.items[0].title).toBe('Keep this');
    expect(state.items[1].title).toBe('Updated');
    expect(state.items[2].title).toBe('Keep this');
  });
});
