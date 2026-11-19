import { z } from 'zod';

export const JoinRoomSchema = z.object({ sessionId: z.string().min(1) });
export const SignalPayloadSchema = z.object({
  sessionId: z.string().min(1),
  targetSocketId: z.string().min(1),
  data: z.unknown(),
});
export const ScreenGrantSchema = z.object({ sessionId: z.string().min(1), targetUserId: z.string().min(1) });
export const RoomChatSchema = z.object({
  sessionId: z.string().min(1),
  message: z.string().trim().min(1).max(400),
});
