import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import TaskCard, { PriorityBadge, AssigneeAvatar } from '../../../src/components/TaskCard/TaskCard';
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

// ─── PriorityBadge ───────────────────────────────────────────────────────────

describe('PriorityBadge', () => {
  it('renders priority badge with correct label', () => {
    render(<PriorityBadge priority="high" />);
    expect(screen.getByText('HIGH')).toBeInTheDocument();
  });

  it('renders all priority levels correctly', () => {
    const priorities = ['low', 'medium', 'high', 'critical'];
    priorities.forEach((priority) => {
      const { unmount } = render(<PriorityBadge priority={priority} />);
      expect(screen.getByText(priority.toUpperCase())).toBeInTheDocument();
      unmount();
    });
  });

  it('applies priority CSS class', () => {
    const { container } = render(<PriorityBadge priority="critical" />);
    expect(container.querySelector('.pri-critical')).toBeInTheDocument();
  });
});

// ─── AssigneeAvatar ──────────────────────────────────────────────────────────

describe('AssigneeAvatar', () => {
  it('renders avatar with initials', () => {
    render(<AssigneeAvatar name="John Doe" />);
    expect(screen.getByText('JD')).toBeInTheDocument();
  });

  it('has correct size styling', () => {
    const { container } = render(<AssigneeAvatar name="Alice Chen" size={32} />);
    const avatar = container.querySelector('.avatar');
    expect(avatar).toHaveStyle({ width: '32px', height: '32px' });
  });

  it('uses default size when not provided', () => {
    const { container } = render(<AssigneeAvatar name="Bob Martinez" />);
    const avatar = container.querySelector('.avatar');
    expect(avatar).toHaveStyle({ width: '24px', height: '24px' });
  });

  it('has title attribute with full name', () => {
    const name = 'Carol Johnson';
    const { container } = render(<AssigneeAvatar name={name} />);
    expect(container.querySelector('.avatar')).toHaveAttribute('title', name);
  });

  it('renders with empty name', () => {
    const { container } = render(<AssigneeAvatar name="" />);
    expect(container.querySelector('.avatar')).toBeInTheDocument();
  });
});

// ─── TaskCard ────────────────────────────────────────────────────────────────

describe('TaskCard', () => {
  const mockTask = {
    id: 'task-1',
    title: 'Fix bug in login',
    description: 'User cannot log in on mobile',
    priority: 'high',
    status: 'in_progress',
    assignee: 'Alice Chen',
    dueDate: '2026-03-25',
  };

  it('renders task card with title and description', () => {
    renderWithRedux(<TaskCard task={mockTask} />, {
      initialState: { tasks: { items: [mockTask] } },
    });
    expect(screen.getByText('Fix bug in login')).toBeInTheDocument();
    expect(screen.getByText('User cannot log in on mobile')).toBeInTheDocument();
  });

  it('renders priority badge', () => {
    renderWithRedux(<TaskCard task={mockTask} />, {
      initialState: { tasks: { items: [mockTask] } },
    });
    expect(screen.getByText('HIGH')).toBeInTheDocument();
  });

  it('renders assignee avatar and name', () => {
    renderWithRedux(<TaskCard task={mockTask} />, {
      initialState: { tasks: { items: [mockTask] } },
    });
    expect(screen.getByText('AC')).toBeInTheDocument();
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  it('renders due date when present', () => {
    renderWithRedux(<TaskCard task={mockTask} />, {
      initialState: { tasks: { items: [mockTask] } },
    });
    expect(screen.getByLabelText(/due/i)).toBeInTheDocument();
  });

  it('does not render due date when not present', () => {
    const taskWithoutDueDate = { ...mockTask, dueDate: '' };
    renderWithRedux(<TaskCard task={taskWithoutDueDate} />, {
      initialState: { tasks: { items: [taskWithoutDueDate] } },
    });
    expect(screen.queryByLabelText(/due/i)).not.toBeInTheDocument();
  });

  it('triggers onDragStart callback', () => {
    const mockOnDragStart = vi.fn();
    const { container } = renderWithRedux(<TaskCard task={mockTask} onDragStart={mockOnDragStart} />, {
      initialState: { tasks: { items: [mockTask] } },
    });
    const taskCard = container.querySelector('.task-card');
    fireEvent.dragStart(taskCard, {
      dataTransfer: {
        setData: vi.fn(),
        effectAllowed: 'move',
      },
    });
    expect(mockOnDragStart).toHaveBeenCalledWith('task-1');
  });

  it('is keyboard accessible with Enter key', () => {
    renderWithRedux(<TaskCard task={mockTask} />, {
      initialState: { tasks: { items: [mockTask] } },
    });
    const taskCard = screen.getByRole('button');
    fireEvent.keyDown(taskCard, { key: 'Enter' });
    expect(taskCard).toBeInTheDocument();
  });
});
