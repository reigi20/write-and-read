import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Avatar from './Avatar';

describe('Avatar', () => {
  it('shows the picture when there is a url', () => {
    const { container } = render(<Avatar name="Ana" url="https://example.com/ana.png" />);
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://example.com/ana.png');
  });

  it('shows the first letter in capitals when there is no url', () => {
    const { container } = render(<Avatar name="ana" url={null} />);
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });

  it('falls back to the initial when the picture fails to load', () => {
    const { container } = render(<Avatar name="Marco" url="https://example.com/broken.png" />);
    fireEvent.error(container.querySelector('img')!);
    expect(screen.getByText('M')).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });
});
