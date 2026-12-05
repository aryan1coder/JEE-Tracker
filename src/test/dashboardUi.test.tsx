import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { db } from '../database/db';
import { ensureDatabaseSeeded } from '../database/seed';
import { DashboardPage } from '../features/dashboard/DashboardPage';

describe('DashboardPage empty state', () => {
  it('renders empty state without fabricating mock scores', async () => {
    await ensureDatabaseSeeded(db);
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('JEE Command Center 2027')).toBeInTheDocument();
    expect(screen.getByText('No mocks')).toBeInTheDocument();
    expect(screen.getByText('160')).toBeInTheDocument();
  });
});
