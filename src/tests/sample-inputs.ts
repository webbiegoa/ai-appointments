export const okProvider = {
  actor_type: "provider",
  provider_id: "p123",
  auth: true
};

export const needsAuth = {
  actor_type: "patient",
  patient_id: "x9",
  auth: false
};

export const needsPatientId = {
  actor_type: "patient",
  auth: true
};

export const bearerToken = "super-secret-token-123"; // match .env
