import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { StudyCalendar } from './StudyCalendar';

const mockEvents = [
  {
    id: 'evt-1',
    title: 'Algorithms Review',
    type: 'group-session' as const,
    date: new Date(2026, 6, 7, 10, 0),
    time: '10:00 AM - 11:00 AM',
    subject: 'Computer Science',
    status: 'scheduled',
    scheduled_start: new Date(2026, 6, 7, 10, 0).toISOString(),
    scheduled_end: new Date(2026, 6, 7, 11, 0).toISOString(),
    group: { id: 'g1', name: 'Web Dev Hackers', subject: 'Computer Science' },
  },
  {
    id: 'evt-2',
    title: 'Propulsion Lab',
    type: 'study-session' as const,
    date: new Date(2026, 6, 14, 14, 0),
    time: '2:00 PM - 3:00 PM',
    subject: 'Aerospace Propulsion',
    status: 'scheduled',
    scheduled_start: new Date(2026, 6, 14, 14, 0).toISOString(),
    scheduled_end: new Date(2026, 6, 14, 15, 0).toISOString(),
  },
];

vi.mock('@/components/study/EditSessionDialog', () => ({
  EditSessionDialog: () => null,
}));

vi.mock('@/hooks/useStudyEvents', () => ({
  useStudyEvents: () => ({
    loading: false,
    error: null,
    loadEvents: vi.fn(),
    getEventsForDate: (date: Date) =>
      mockEvents.filter(
        (e) =>
          e.date.getFullYear() === date.getFullYear() &&
          e.date.getMonth() === date.getMonth() &&
          e.date.getDate() === date.getDate()
      ),
    getUpcomingEvents: () => mockEvents,
    hasEvents: (date: Date) =>
      mockEvents.some(
        (e) =>
          e.date.getFullYear() === date.getFullYear() &&
          e.date.getMonth() === date.getMonth() &&
          e.date.getDate() === date.getDate()
      ),
  }),
}));

describe('StudyCalendar selectedDate synchronization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders only events for the URL-selected date', () => {
    render(
      <MemoryRouter initialEntries={['/?date=2026-07-07']}>
        <StudyCalendar showAddButton={false} />
      </MemoryRouter>
    );

    expect(screen.getByText('Selected Day Events')).toBeInTheDocument();
    expect(screen.getByText('Tuesday, July 7')).toBeInTheDocument();
    expect(screen.getByText('Algorithms Review')).toBeInTheDocument();
    expect(screen.queryByText('Propulsion Lab')).not.toBeInTheDocument();
  });

  it('updates Selected Day Events deterministically when switching date', () => {
    render(
      <MemoryRouter initialEntries={['/?date=2026-07-07']}>
        <StudyCalendar showAddButton={false} />
      </MemoryRouter>
    );

    const day14Buttons = screen.getAllByRole('gridcell', { name: /14/ });
    fireEvent.click(day14Buttons[0]);

    expect(screen.getByText('Tuesday, July 14')).toBeInTheDocument();
    expect(screen.getByText('Propulsion Lab')).toBeInTheDocument();
    expect(screen.queryByText('Algorithms Review')).not.toBeInTheDocument();
  });
});
