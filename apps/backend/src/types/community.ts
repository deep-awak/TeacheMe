import type { DelegateElection } from '@teachme/shared';

export type DelegateVoteResult = {
  accepted: boolean;
  status: DelegateElection['status'];
};
