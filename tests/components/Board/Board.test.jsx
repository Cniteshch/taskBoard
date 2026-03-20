import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import KanbanBoard from '../../../src/components/Board/KanbanBoard';
import tasksReducer from '../../../src/store/slices/tasksSlice';
import filtersReducer from '../../../src/store/slices/filtersSlice';
import toastsReducer from '../../../src/store/slices/toastsSlice';

function makeStore(initialState = {}) {
  const preloadedState = {
    tasks: { items: [], status: 'idle', error: null, activeTaskId: null, modalMode: null, ...initialState.tasks },
    filters: { search: '', status: [], priority: [], assignee: [], ...initialState.filters },
    toasts: initialState.toasts || [],
  };
  return configureStore({
    reducer: { tasks: tasksReducer, filters: filtersReducer, toasts: toastsReducer },
    preloadedState,
  });
}

function renderWithRedux(component, { initialState = {}, ...renderOptions } = {}) {
  const store = makeStore(initialState);
  return {
    ...render(<Provider store={store}>{component}</Provider>, renderOptions),
    store,
  };
}

// ─── KanbanBoard ─────────────────────────────────────────────────────────────

describe('KanbanBoard', () => {
  const mockTasks = [
    { id: '1', title: 'Task 1', status: 'backlog', priority: 'low', assignee: '', dueDate: '', description: '' },
    { id: '2', title: 'Task 2', status: 'in_progress', priority: 'medium', assignee: '', dueDate: '', description: '' },
    { id: '3', title: 'Task 3', status: 'done', priority: 'high', assignee: '', dueDate: '', description: '' },
  ];

  it('shows empty state when no tasks', () => {
    renderWithRedux(<KanbanBoard />, {
      initialState: { tasks: { items: [] } },
    });
    expect(screen.getByText('No tasks yet')).toBeInTheDocument();
  });

  it('renders all status columns', () => {
    renderWithRedux(<KanbanBoard />, { initialState: { tasks: { items: mockTasks } } });
    expect(screen.getByText('Backlog')).toBeInTheDocument();
    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getAllByText('Review')).toHaveLength(1);
    expect(screen.getByText('Done')).toBeInTheDocument();
  });

  it('displays tasks in correct columns', () => {
    renderWithRedux(<KanbanBoard />, { initialState: { tasks: { items: mockTasks } } });
    expect(screen.getByText('Task 1')).toBeInTheDocument();
    expect(screen.getByText('Task 2')).toBeInTheDocument();
    expect(screen.getByText('Task 3')).toBeInTheDocument();
  });

  it('shows filtered empty state when filters active but no results', () => {
    renderWithRedux(<KanbanBoard />, {
      initialState: {
        tasks: { items: mockTasks },
        filters: { search: 'nonexistent', status: [], priority: [], assignee: [] },
      },
    });
    expect(screen.getByText('No matching tasks')).toBeInTheDocument();
  });

  it('renders add task button in each column', () => {
    renderWithRedux(<KanbanBoard />, { initialState: { tasks: { items: mockTasks } } });
    const addButtons = screen.getAllByText('+');
    expect(addButtons.length).toBeGreaterThan(0);
  });

  it('has proper accessibility for board region', () => {
    const { container } = renderWithRedux(<KanbanBoard />, { initialState: { tasks: { items: mockTasks } } });
    const board = container.querySelector('[role="region"]');
    expect(board).toHaveAttribute('aria-label', 'Task board');
  });

  it('renders clear filters button in filter empty state', () => {
    renderWithRedux(<KanbanBoard />, {
      initialState: {
        tasks: { items: mockTasks },
        filters: { search: 'test', status: [], priority: [], assignee: [] },
      },
    });
    expect(screen.getByText('Clear all filters')).toBeInTheDocument();
  });
});
