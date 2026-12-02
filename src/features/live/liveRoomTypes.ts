export type LiveParticipant = {
  socketId: string;
  userId: string;
  identifiant: string;
  nomComplet: string;
  isHost: boolean;
  canShareScreen: boolean;
  isSharingScreen: boolean;
};

export type LiveChatMessage = {
  id: string;
  authorNom: string;
  authorIdentifiant: string;
  message: string;
  sentAt: string;
};
