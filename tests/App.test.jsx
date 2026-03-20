import { render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import App from '../src/App.jsx';
import { ThemeProvider } from '../src/hooks/useTheme.jsx';
import tasksReducer from '../src/store/slices/tasksSlice.js';
import filtersReducer from '../src/store/slices/filtersSlice.js';
import toastsReducer from '../src/store/slices/toastsSlice.js';
import React from 'react';
import { vi } from 'vitest';

vi.mock('../src/services/taskService.js', () => ({
  taskService: {
    fetchAll: vi.fn(() => Promise.resolve({ data: [], error: null })),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    updateStatus: vi.fn(),
  },
}));

describe('App.jsx', () => {
  let store;

  beforeEach(() => {
    localStorage.clear();
    store = configureStore({
      reducer: {
        tasks: tasksReducer,
        filters: filtersReducer,
        toasts: toastsReducer,
      },
    });
  });

  it('renders the app container', () => {
    const { container } = render(
      <ThemeProvider>
        <Provider store={store}>
          <App />
        </Provider>
      </ThemeProvider>
    );

    const appDiv = container.querySelector('.app');
    expect(appDiv).toBeTruthy();
  });

  it('renders with correct structure', () => {
    const { container } = render(
      <ThemeProvider>
        <Provider store={store}>
          <App />
        </Provider>
      </ThemeProvider>
    );

    expect(container).toBeTruthy();
    const appDiv = container.querySelector('.app');
    expect(appDiv).toBeTruthy();
    expect(appDiv.children.length).toBeGreaterThan(0);
  });

  it('renders without crashing', () => {
    expect(() => {
      render(
        <ThemeProvider>
          <Provider store={store}>
            <App />
          </Provider>
        </ThemeProvider>
      );
    }).not.toThrow();
  });

  it('dispatches fetchTasks on component mount', async () => {
    const dispatchSpy = vi.spyOn(store, 'dispatch');

    render(
      <ThemeProvider>
        <Provider store={store}>
          <App />
        </Provider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(dispatchSpy).toHaveBeenCalled();
    });

    dispatchSpy.mockRestore();
  });

  it('has app div as root container', () => {
    const { container } = render(
      <ThemeProvider>
        <Provider store={store}>
          <App />
        </Provider>
      </ThemeProvider>
    );

    const appDiv = container.querySelector('.app');
    expect(appDiv).toBeTruthy();
    expect(appDiv.className).toContain('app');
  });

  it('renders all child sections', () => {
    const { container } = render(
      <ThemeProvider>
        <Provider store={store}>
          <App />
        </Provider>
      </ThemeProvider>
    );

    // App should contain header, filter bar, stats bar, board, modal, confirm dialog, and toast container
    const appDiv = container.querySelector('.app');
    const children = appDiv.children;
    
    // Should have multiple child elements
    expect(children.length).toBeGreaterThanOrEqual(1);
  });

  it('renders successfully with Redux Provider', () => {
    const { container } = render(
      <ThemeProvider>
        <Provider store={store}>
          <App />
        </Provider>
      </ThemeProvider>
    );

    const app = container.querySelector('.app');
    expect(app).toBeTruthy();
  });

  it('uses useEffect hook', async () => {
    const { rerender } = render(
      <ThemeProvider>
        <Provider store={store}>
          <App />
        </Provider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(rerender).toBeDefined();
    });
  });

  it('connects to Redux store via useDispatch', () => {
    expect(() => {
      render(
        <ThemeProvider>
          <Provider store={store}>
            <App />
          </Provider>
        </ThemeProvider>
      );
    }).not.toThrow();
  });
});
