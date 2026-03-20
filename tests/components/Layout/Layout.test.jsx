import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { ThemeProvider } from '../../../src/hooks/useTheme.jsx';
import Header from '../../../src/components/Layout/Header';
import StatsBar from '../../../src/components/Layout/StatsBar';
import ToastContainer from '../../../src/components/Layout/ToastContainer';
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
    ...render(
      <ThemeProvider>
        <Provider store={store}>{component}</Provider>
      </ThemeProvider>,
      renderOptions
    ),
    store,
  };
}

// ─── Header ──────────────────────────────────────────────────────────────────

describe('Header', () => {
  it('renders logo text', () => {
    renderWithRedux(<Header />);
    expect(screen.getByText('TaskFlow')).toBeInTheDocument();
  });

  it('renders New Task button', () => {
    renderWithRedux(<Header />);
    const buttons = screen.getAllByText(/New Task/i);
    expect(buttons.length).toBeGreaterThan(0);
  });

  it('button has correct styling', () => {
    renderWithRedux(<Header />);
    const buttons = screen.getAllByText(/New Task/i);
    expect(buttons[0]).toHaveClass('btn-primary');
  });
});

// ─── StatsBar ────────────────────────────────────────────────────────────────

describe('StatsBar', () => {
  const mockTasks = [
    { id: '1', title: 'Task 1', status: 'backlog', priority: 'low', assignee: '', dueDate: '', description: '' },
    { id: '2', title: 'Task 2', status: 'in_progress', priority: 'medium', assignee: '', dueDate: '', description: '' },
    { id: '3', title: 'Task 3', status: 'done', priority: 'high', assignee: '', dueDate: '', description: '' },
  ];

  it('displays total task count', () => {
    renderWithRedux(<StatsBar />, { initialState: { tasks: { items: mockTasks } } });
    expect(screen.getByText(/3 total/)).toBeInTheDocument();
  });

  it('displays status counts', () => {
    renderWithRedux(<StatsBar />, { initialState: { tasks: { items: mockTasks } } });
    expect(screen.getByText(/Backlog\s+1/)).toBeInTheDocument();
  });

  it('displays filtered count when filters are active', () => {
    const filters = { search: 'test', status: [], priority: [], assignee: [] };
    renderWithRedux(<StatsBar />, { initialState: { tasks: { items: mockTasks }, filters } });
    expect(screen.getByText(/matching/i)).toBeInTheDocument();
  });
});

// ─── ToastContainer ──────────────────────────────────────────────────────────

describe('ToastContainer', () => {
  it('returns null when no toasts', () => {
    const { container } = renderWithRedux(<ToastContainer />, {
      initialState: { toasts: [] },
    });
    expect(container.firstChild).not.toBeInTheDocument();
  });

  it('renders success toasts', () => {
    const toasts = [{ id: '1', type: 'success', message: 'Task created!' }];
    renderWithRedux(<ToastContainer />, { initialState: { toasts } });
    expect(screen.getByText('Task created!')).toBeInTheDocument();
    expect(screen.getByText('✓')).toBeInTheDocument();
  });

  it('renders error toasts', () => {
    const toasts = [{ id: '1', type: 'error', message: 'An error occurred!' }];
    renderWithRedux(<ToastContainer />, { initialState: { toasts } });
    expect(screen.getByText('An error occurred!')).toBeInTheDocument();
    expect(screen.getByText('✕')).toBeInTheDocument();
  });

  it('renders multiple toasts', () => {
    const toasts = [
      { id: '1', type: 'success', message: 'First toast' },
      { id: '2', type: 'error', message: 'Second toast' },
    ];
    renderWithRedux(<ToastContainer />, { initialState: { toasts } });
    expect(screen.getByText('First toast')).toBeInTheDocument();
    expect(screen.getByText('Second toast')).toBeInTheDocument();
  });

  it('removes toast on click', () => {
    const toasts = [{ id: '1', type: 'success', message: 'Click me' }];
    const { store } = renderWithRedux(<ToastContainer />, { initialState: { toasts } });
    const toast = screen.getByText('Click me').closest('.toast');
    fireEvent.click(toast);
    const state = store.getState();
    expect(state.toasts.length).toBe(0);
  });

  it('has proper accessibility attributes', () => {
    const toasts = [{ id: '1', type: 'success', message: 'Accessible toast' }];
    renderWithRedux(<ToastContainer />, { initialState: { toasts } });
    const container = screen.getByLabelText('Notifications');
    expect(container).toHaveAttribute('role', 'region');
    expect(container).toHaveAttribute('aria-live', 'polite');
  });
});
