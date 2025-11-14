export type NaturalLanguageInput = {
  utterance: string;
  auth: boolean;
  user_id: string;
};

export type InterpretResult = {
  actor_type: "provider" | "patient" | null;
  name: string | null;
  date_range: { from: string | null; to: string | null } | null;
  needs_clarification: boolean;
  question: string | null;
};

export type InputPayload = {
  actor_type?: "provider" | "patient";
  provider_id?: string;
  patient_id?: string;
  auth?: boolean;
  date_range?: { from?: string; to?: string };
};

export type AppointmentDecision = {
  needs_clarification: boolean;
  question: string | null;
  query: string | null;
  validated_input: Record<string, unknown> | null;
};
