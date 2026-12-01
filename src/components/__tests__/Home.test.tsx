import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Home } from '../../pages/Home';

describe('Home page', () => {
  it('renders hero headline, privacy guarantee, and all required FAQ items', () => {
    render(<Home />);

    expect(screen.getByText(/Compress Images\./i)).toBeInTheDocument();
    expect(screen.getByText(/Not Quality\./i)).toBeInTheDocument();
    expect(
      screen.getByText(/Your images are processed locally in your browser\./i),
    ).toBeInTheDocument();

    const requiredQuestions = [
      'How does image compression work?',
      'Will image quality decrease?',
      'Can I compress an image to exactly 100 KB?',
      'Which image formats are supported?',
      'Are my uploaded images stored on your server?',
      'Can I compress multiple images at once?',
      'Is ImageShrink free to use?',
    ];

    for (const q of requiredQuestions) {
      expect(screen.getByText(q)).toBeInTheDocument();
    }
  });

  it('toggles dark mode cleanly', () => {
    render(<Home />);
    const toggle = screen.getByRole('button', { name: /switch to dark mode/i });
    fireEvent.click(toggle);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(
      screen.getByRole('button', { name: /switch to light mode/i }),
    ).toBeInTheDocument();
  });
});
