export type ConnectionRequest = {
  sender_id: string;
  receiver_id: string;
  status: string;
};

export type ConnectionState = 'buddies' | 'requested' | 'incoming' | 'none';

export function getConnectionState(
  userId: string,
  candidateId: string,
  requests: ConnectionRequest[],
  buddyIds: string[],
): ConnectionState {
  if (buddyIds.includes(candidateId)) return 'buddies';

  const request = requests.find((item) =>
    (item.sender_id === userId && item.receiver_id === candidateId) ||
    (item.sender_id === candidateId && item.receiver_id === userId),
  );

  if (!request || request.status !== 'pending') return 'none';
  return request.sender_id === userId ? 'requested' : 'incoming';
}
