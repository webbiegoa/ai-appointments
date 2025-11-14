import { okProvider, needsAuth, needsPatientId, bearerToken } from "./sample-inputs.js";

console.log("Smoke Test: LLM Appointments Planner");
console.log("====================================\n");

console.log("Sample inputs:");

console.log("1. OK provider:", JSON.stringify(okProvider, null, 2));
console.log("2. Needs auth:", JSON.stringify(needsAuth, null, 2));
console.log("3. Needs patient id:", JSON.stringify(needsPatientId, null, 2));

console.log("\n------------------------------------------");
console.log("Run these commands in your terminal:");
console.log("------------------------------------------\n");

console.log(`
# 1. Provider with auth OK
curl -s http://localhost:3000/appointments/plan?tier=default \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${bearerToken}" \\
  -d '${JSON.stringify(okProvider)}' | jq
`);

console.log(`
# 2. Patient missing auth
curl -s http://localhost:3000/appointments/plan \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${bearerToken}" \\
  -d '${JSON.stringify(needsAuth)}' | jq
`);

console.log(`
# 3. Patient missing patient_id
curl -s "http://localhost:3000/appointments/plan?tier=priority" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${bearerToken}" \\
  -d '${JSON.stringify(needsPatientId)}' | jq
`);

console.log("\nTests ready. Start your server with:");
console.log("npm run dev\n");
