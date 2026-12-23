import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ReflectionDialog } from './ReflectionDialog';

describe('ReflectionDialog goal check-in', () => {
  it('renders session goals and invokes onToggleGoal on check-in', () => {
    const onToggleGoal = vi.fn();

    render(
      <ReflectionDialog
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={vi.fn().mockResolvedValue(undefined)}
        goals={[{ id: 'g-1', title: 'Finish chapter 4 exercises', completed: false }]}
        onToggleGoal={onToggleGoal}
      />
    );

    expect(screen.getByText('Session Goal Check-In')).toBeInTheDocument();
    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);

    expect(onToggleGoal).toHaveBeenCalledWith('g-1', true);
  });
});
