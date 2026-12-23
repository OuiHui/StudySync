# Dashboard, Calendar Sync & Focus UX Design

This document captures the architecture for StudySync's action-oriented Dashboard, deterministic Study Calendar synchronization, WCAG 2.2 dark-mode token standards, and Pomodoro focus enhancements.

---

## 1. Page Differentiation: Dashboard vs. Profile

- **Dashboard (`src/components/dashboard/Dashboard.tsx`)** — *Action & Planning Hub* (`max-w-7xl mx-auto grid gap-6`):
  - **Tier 1 (Full-Width)**: `TodaySessions` (Live & Active Sessions Hub with active global timer pill and one-click Start Focus button).
  - **Tier 2 (Split Grid)**: `StudyCalendar` (`compact={true}`, `showAddButton={false}`) pairing the interactive picker with synchronized **Selected Day Events** and **Upcoming Events**.
  - **Tier 3 (2-Column Grid)**: `NotesQuickAccess` (visually distinguishing uploaded PDFs vs. markdown study guides) and `GroupsQuickAccess` (Public/Private badge, `members/max_members`, admin crown, unread chat badge).
  - **Progress & Activity**: `StudyProgress` (weekly goal bars) paired with `QuickActions`, followed by `RecentActivity`.
- **Available Sessions (`src/components/study/AvailableSessionsList.tsx`)**:
  - Elevates **Live Sessions** above `StudyCalendar` and **Upcoming Sessions** so urgent active rooms appear first.
- **Profile (`src/components/profile/Profile.tsx`)** — *Reflection & Identity Hub* (`max-w-7xl mx-auto grid gap-6`):
  - **Tier 1**: `ProfileOverview` (circular avatar, display name, Major & School Year pill tags, email, join date, bio).
  - **Tier 2**: Hero metrics (`Cumulative Study Hours`, `Current Study Streak`, `Lifetime Sessions`) above `SessionHistoryList`.
  - **Tier 3 (2-Column Grid)**: `FriendsSection` (search, incoming/sent requests, friends list) and `GroupsQuickAccess` (`My Study Groups`).
  - **Tier 4**: `ProfileSettings` (Privacy Settings, Change Password, Notifications, Appearance & Theme, Delete Account) wired to `PrivacySettingsPopup`, `DeleteAccountPopup`, and sibling modals.

---

## 2. Calendar State Synchronization

- `StudyCalendar` (`src/components/calendar/StudyCalendar.tsx`) keeps `selectedDate` as a single source of truth synchronized with the `?date=YYYY-MM-DD` URL search parameter (parsed in local time to prevent UTC day shifts) and optional controlled props.
- `useStudyEvents.getEventsForDate` matches events via `date-fns` `isSameDay`.
- Visual styling distinguishes **Selected Day** (solid `bg-brand` fill) from **Today** (underline indicator), avoiding false selection rings.

---

## 3. WCAG 2.2 Dark-Mode Contrast & Hierarchy

- Event cards, session cards, profile cards, and notes rows avoid dark blue/indigo (`blue-700/800`, `indigo-700`) on dark surfaces in favor of AA/AAA stops (`dark:text-blue-300`, `dark:text-violet-300`, `dark:text-slate-300`, `dark:text-slate-400`, `dark:text-slate-50`).
- Typographic hierarchy differentiates primary titles (`font-semibold text-slate-900 dark:text-slate-50`), group/subject pill badges (`font-medium text-blue-800 dark:text-blue-300`), and timestamps (`font-normal text-slate-600 dark:text-slate-400`).
- `src/index.css` honors `@media (prefers-reduced-motion: reduce)`.

---

## 4. Timer Engine & Focus Enhancements

- `src/lib/timerWorker.ts` provides a drift-resistant `createCountdownTicker` backed by an inline Blob Web Worker with a wall-clock-anchored `setInterval` fallback for SSR/test environments.
- `useTimer` and `GlobalTimerContext` start the ticker once per active toggle (fixing per-second interval recreation) and call `syncNow()` on `document.visibilitychange`.
- `TimerDisplay` batches SVG progress ring `stroke-dashoffset` updates via `requestAnimationFrame`.
- `AmbientSoundMixer` (`src/components/study/AmbientSoundMixer.tsx`) synthesizes four client-side Web Audio ambient tracks (Rain, Cafe Murmur, Library, Fireplace) with per-track volume sliders and mute/stop controls.
- `StudySession` and `GroupStudySession` include a **Minimal Focus** toggle to hide non-essential chrome during deep work, and `ReflectionDialog` supports one-click **Session Goal Check-Ins**.
