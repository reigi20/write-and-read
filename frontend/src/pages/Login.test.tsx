import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import Login from './Login';

function setup() {
  render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<p>Home reached</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

const reply = (status: number, body: unknown) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });

describe('Login page', () => {
  afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });

  it('keeps the button disabled until both fields are filled', async () => {
    setup();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
  });

  it('stores the token and goes home after a successful login', async () => {
    vi.stubGlobal('fetch', vi.fn(() => reply(200, { token: 'abc', user: { id: 1, username: 'ana' } })));
    setup();
    await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Home reached')).toBeInTheDocument();
    expect(localStorage.getItem('wr_token')).toBe('abc');
  });

  it('shows the server message when the credentials are wrong', async () => {
    vi.stubGlobal('fetch', vi.fn(() => reply(401, { error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } })));
    setup();
    await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password'));
    expect(localStorage.getItem('wr_token')).toBeNull();
  });
});
