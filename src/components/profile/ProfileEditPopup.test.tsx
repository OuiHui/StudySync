import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ProfileEditPopup } from './ProfileEditPopup';

describe('ProfileEditPopup', () => {
  it('locks email input, shows Change Icon button, and saves updated profile fields', () => {
    const onSave = vi.fn();
    const onClose = vi.fn();

    render(
      <ProfileEditPopup
        isOpen={true}
        onClose={onClose}
        profile={{
          name: 'Huy Nguyen',
          email: 'huy@example.com',
          major: 'Computer Science',
          year: 'Junior',
          bio: 'Studying systems.',
          profilePicture: '',
        }}
        onSave={onSave}
      />
    );

    const emailInput = screen.getByLabelText(/Email/i);
    expect(emailInput).toBeDisabled();
    expect(screen.getByRole('button', { name: /Change Icon \/ Upload Picture/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Name/i), { target: { value: 'Huy N.' } });
    fireEvent.change(screen.getByLabelText(/Major/i), { target: { value: 'Aerospace Engineering' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Huy N.',
        major: 'Aerospace Engineering',
        year: 'Junior',
        email: 'huy@example.com',
      })
    );
    expect(onClose).toHaveBeenCalled();
  });
});
