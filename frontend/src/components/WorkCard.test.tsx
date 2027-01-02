import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { WorkCard as WorkCardData } from '../api/types';
import WorkCard from './WorkCard';

const work: WorkCardData = {
  id: 7,
  title: 'The Lighthouse',
  synopsis: 'A story by the sea.',
  coverUrl: null,
  status: 'ongoing',
  createdAt: '2026-12-01T10:00:00.000Z',
  genre: { id: 1, name: 'Fantasy' },
  author: { id: 2, username: 'ana', displayName: 'Ana Ruiz', avatarUrl: null },
  tags: [],
  likeCount: 5,
  authorFollowerCount: 1,
  chapterCount: 3,
};

const show = (w: WorkCardData) =>
  render(
    <MemoryRouter>
      <WorkCard work={w} />
    </MemoryRouter>,
  );

describe('WorkCard', () => {
  it('links the title to the work and the author to the profile', () => {
    show(work);
    expect(screen.getByRole('link', { name: 'The Lighthouse' })).toHaveAttribute('href', '/works/7');
    expect(screen.getByRole('link', { name: 'Ana Ruiz' })).toHaveAttribute('href', '/u/ana');
  });

  it('shows the counters', () => {
    show(work);
    expect(screen.getByText('♥ 5')).toBeInTheDocument();
    expect(screen.getByText('3 chapters')).toBeInTheDocument();
    expect(screen.getByText('1 follower')).toBeInTheDocument();
  });

  it('uses the singular for one chapter', () => {
    show({ ...work, chapterCount: 1 });
    expect(screen.getByText('1 chapter')).toBeInTheDocument();
  });
});
