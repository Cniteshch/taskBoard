import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import TaskModal from '../../../src/components/TaskModal/TaskModal';
import TaskForm from '../../../src/components/TaskModal/TaskForm';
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

// ─── TaskForm ────────────────────────────────────────────────────────────────

describe('TaskForm', () => {
  it('renders form fields', () => {
    render(
      <TaskForm
        initial={{}}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByPlaceholderText('Task title...')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Optional description...')).toBeInTheDocument();
  });

  it('renders submit button with custom label', () => {
    render(
      <TaskForm
        initial={{}}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        submitLabel="Save Task"
      />,
    );
    expect(screen.getByText('Save Task')).toBeInTheDocument();
  });

  it('renders delete button when onDelete provided', () => {
    render(
      <TaskForm
        initial={{ id: 'task-1' }}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText('Delete Task')).toBeInTheDocument();
  });

  it('does not render delete button when onDelete not provided', () => {
    render(
      <TaskForm
        initial={{}}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.queryByText('Delete Task')).not.toBeInTheDocument();
  });

  it('populates form with initial values', () => {
    render(
      <TaskForm
        initial={{
          title: 'Existing Task',
          description: 'Task description',
          priority: 'high',
        }}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByDisplayValue('Existing Task')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Task description')).toBeInTheDocument();
  });

  it('calls onSubmit with form values', () => {
    const mockSubmit = vi.fn();
    render(
      <TaskForm
        initial={{ title: 'Test', priority: 'high', status: 'backlog' }}
        onSubmit={mockSubmit}
        onCancel={vi.fn()}
      />,
    );
    const submitButton = screen.getByText('Create Task');
    fireEvent.click(submitButton);
    expect(mockSubmit).toHaveBeenCalled();
  });

  it('calls onCancel when cancel button clicked', () => {
    const mockCancel = vi.fn();
    render(
      <TaskForm
        initial={{}}
        onSubmit={vi.fn()}
        onCancel={mockCancel}
      />,
    );
    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);
    expect(mockCancel).toHaveBeenCalled();
  });

  it('validates required fields', () => {
    const mockSubmit = vi.fn();
    render(
      <TaskForm
        initial={{}}
        onSubmit={mockSubmit}
        onCancel={vi.fn()}
      />,
    );
    const submitButton = screen.getByText('Create Task');
    fireEvent.click(submitButton);
    expect(mockSubmit).not.toHaveBeenCalled();
  });

  it('shows error messages for invalid fields', () => {
    render(
      <TaskForm
        initial={{}}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const titleInput = screen.getByPlaceholderText('Task title...');
    fireEvent.blur(titleInput);
    const submitButton = screen.getByText('Create Task');
    fireEvent.click(submitButton);
    const alerts = screen.getAllByRole('alert');
    expect(alerts.length).toBeGreaterThan(0);
    expect(alerts[0]).toHaveTextContent('Title is required');
  });

  it('updates field value on input change', () => {
    render(
      <TaskForm
        initial={{}}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const titleInput = screen.getByPlaceholderText('Task title...');
    fireEvent.change(titleInput, { target: { value: 'New Task Title' } });
    expect(titleInput).toHaveValue('New Task Title');
  });

  it('calls onDelete when delete button clicked', () => {
    const mockDelete = vi.fn();
    render(
      <TaskForm
        initial={{ id: 'task-1' }}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        onDelete={mockDelete}
      />,
    );
    const deleteButton = screen.getByText('Delete Task');
    fireEvent.click(deleteButton);
    expect(mockDelete).toHaveBeenCalled();
  });
});

// ─── TaskModal ────────────────────────────────────────────────────────────────

describe('TaskModal', () => {
  it('does not render when modal mode is null', () => {
    const { container } = renderWithRedux(<TaskModal />, {
      initialState: { tasks: { modalMode: null } },
    });
    expect(container.querySelector('.modal-overlay')).not.toBeInTheDocument();
  });

  it('renders modal when creating task', () => {
    renderWithRedux(<TaskModal />, {
      initialState: { tasks: { modalMode: 'create' } },
    });
    expect(screen.getByText('New Task')).toBeInTheDocument();
  });

  it('renders modal when editing task', () => {
    renderWithRedux(<TaskModal />, {
      initialState: {
        tasks: {
          modalMode: 'edit',
          activeTaskId: 'task-1',
          entities: {
            'task-1': {
              id: 'task-1',
              title: 'Edit me',
              priority: 'high',
              status: 'backlog',
              assignee: '',
              dueDate: '',
              description: '',
            },
          },
        },
      },
    });
    expect(screen.getByText('Edit Task')).toBeInTheDocument();
  });

  it('closes modal by clicking overlay', () => {
    const { store, container } = renderWithRedux(<TaskModal />, {
      initialState: { tasks: { modalMode: 'create' } },
    });
    const overlay = container.querySelector('.modal-overlay');
    fireEvent.click(overlay);
    const state = store.getState();
    expect(state.tasks.modalMode).toBeNull();
  });

  it('closes modal with close button', () => {
    const { store } = renderWithRedux(<TaskModal />, {
      initialState: { tasks: { modalMode: 'create' } },
    });
    const closeButton = screen.getByLabelText('Close modal');
    fireEvent.click(closeButton);
    const state = store.getState();
    expect(state.tasks.modalMode).toBeNull();
  });

  it('closes modal on Escape key', () => {
    const { store } = renderWithRedux(<TaskModal />, {
      initialState: { tasks: { modalMode: 'create' } },
    });
    fireEvent.keyDown(document, { key: 'Escape' });
    const state = store.getState();
    expect(state.tasks.modalMode).toBeNull();
  });

  it('has proper accessibility attributes', () => {
    renderWithRedux(<TaskModal />, {
      initialState: { tasks: { modalMode: 'create' } },
    });
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-label', 'New Task');
  });
});
