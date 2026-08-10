export type CrudActions = {
  create: (entity: string, payload: Record<string, unknown>) => Promise<void>;
  importGuests: (guests: Array<Record<string, unknown>>) => Promise<void>;
  update: (entity: string, id: string, payload: Record<string, unknown>) => Promise<void>;
  remove: (entity: string, id: string) => Promise<void>;
  uploadDocument: (payload: FormData) => Promise<void>;
  createDecisionOption: (decisionId: string, label: string) => Promise<void>;
  updateWedding: (payload: Record<string, unknown>) => Promise<void>;
  saving: boolean;
};
