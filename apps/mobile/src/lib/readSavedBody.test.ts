import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getSession, from, select, eq, single, getCurrentMember } = vi.hoisted(() => ({
  getSession: vi.fn(),
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  single: vi.fn(),
  getCurrentMember: vi.fn(),
}));
vi.mock('@/lib/supabase', () => ({ supabase: { auth: { getSession: () => getSession() }, from: (table: string) => from(table) } }));
vi.mock('@/services/progress', () => ({ getCurrentMember: (userId: string) => getCurrentMember(userId) }));

import { readSavedBody } from './readSavedBody';

const SAVED = { height_cm: 172.5, starting_weight_kg: null };

beforeEach(() => {
  vi.resetAllMocks();
  getSession.mockResolvedValue({ data: { session: { user: { id: 'user-1' } } } });
  getCurrentMember.mockResolvedValue({ memberId: 'member-1', gymId: 'gym-1' });
  from.mockReturnValue({ select });
  select.mockReturnValue({ eq });
  eq.mockReturnValue({ single });
  single.mockResolvedValue({ data: SAVED, error: null });
});

describe('readSavedBody', () => {
  it('without a session it is unread, and nothing is looked up', async () => {
    getSession.mockResolvedValue({ data: { session: null } });
    await expect(readSavedBody()).resolves.toBeNull();
    expect(getCurrentMember).not.toHaveBeenCalled();
    expect(from).not.toHaveBeenCalled();
  });

  it('without a current member it is unread, not blank values', async () => {
    getCurrentMember.mockResolvedValue(null);
    await expect(readSavedBody()).resolves.toBeNull();
    expect(from).not.toHaveBeenCalled();
  });

  it('a failed members select is unread', async () => {
    single.mockResolvedValue({ data: null, error: { message: 'offline' } });
    await expect(readSavedBody()).resolves.toBeNull();
  });

  it('gives the saved values of the current member row only', async () => {
    await expect(readSavedBody()).resolves.toEqual(SAVED);
    expect(getCurrentMember).toHaveBeenCalledWith('user-1');
    expect(from).toHaveBeenCalledWith('members');
    expect(select).toHaveBeenCalledWith('height_cm, starting_weight_kg');
    expect(eq).toHaveBeenCalledWith('id', 'member-1');
  });
});
