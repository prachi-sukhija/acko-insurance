export interface Interaction {
  id: string;
  interactionNumber: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  createdDate: string;
  interactionWith: string;
  interactionChannel: string;
  assignedTo: string;
  summary?: string;
  name?: string;
}

export interface InteractionFilters {
  status: string;
  createdDate: string;
  interactionWith: string;
  interactionChannel: string;
  assignedTo: string;
}
