import { describe, expect, it } from 'vitest';

import { getConnectionState } from './connection-state';

describe('getConnectionState', () => {
  it('reports a connected buddy before considering historical requests', () => {
    expect(getConnectionState('me', 'them', [
      { sender_id: 'me', receiver_id: 'them', status: 'pending' },
    ], ['them'])).toBe('buddies');
  });

  it('marks an outgoing pending request as requested', () => {
    expect(getConnectionState('me', 'them', [
      { sender_id: 'me', receiver_id: 'them', status: 'pending' },
    ], [])).toBe('requested');
  });

  it('marks an incoming pending request as actionable', () => {
    expect(getConnectionState('me', 'them', [
      { sender_id: 'them', receiver_id: 'me', status: 'pending' },
    ], [])).toBe('incoming');
  });

  it('allows a fresh request after an earlier request is no longer pending', () => {
    expect(getConnectionState('me', 'them', [
      { sender_id: 'me', receiver_id: 'them', status: 'declined' },
    ], [])).toBe('none');
  });

  it('returns none when there is no relationship', () => {
    expect(getConnectionState('me', 'them', [], [])).toBe('none');
  });
});
