import { z } from 'zod';

export const JoinRoomSchema = z.object({ sessionId: z.string().min(1) });
export const SignalPayloadSchema = z.object({ sessionId: z.string().min(1), targetSocketId: z.string().min(1), data: z.unknown() });
export const ScreenGrantSchema = z.object({ sessionId: z.string().min(1), targetUserId: z.string().min(1) });
export const RoomChatSchema = z.object({ sessionId: z.string().min(1), message: z.string().trim().min(1).max(400) });

export type RoomParticipant = {
  socketId: string;
  userId: string;
  identifiant: string;
  nomComplet: string;
  isHost: boolean;
  canShareScreen: boolean;
  isSharingScreen: boolean;
};

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) result[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return result;
}
