import sqlite3 from "sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, "..", "data.sqlite");

sqlite3.verbose();
export const db = new sqlite3.Database(dbPath);

export function initDb() {
  db.serialize(() => {
    // Providers table
    db.run(`
      CREATE TABLE IF NOT EXISTS providers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        aliases TEXT
      )
    `);

    // Patients table
    db.run(`
      CREATE TABLE IF NOT EXISTS patients (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL
      )
    `);

    // Appointments table
    db.run(`
      CREATE TABLE IF NOT EXISTS appointments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        provider_id TEXT NOT NULL,
        patient_id TEXT NOT NULL,
        starts_at TEXT NOT NULL,
        status TEXT NOT NULL,
        FOREIGN KEY(provider_id) REFERENCES providers(id),
        FOREIGN KEY(patient_id) REFERENCES patients(id)
      )
    `);

    // Seed providers if empty
    db.get(`SELECT COUNT(*) as cnt FROM providers`, (err, row: any) => {
      if (err) {
        console.error("Error counting providers", err);
        return;
      }
      if (row.cnt === 0) {
        console.log("Seeding providers");
        const stmt = db.prepare(
          `INSERT INTO providers (id, name, aliases) VALUES (?, ?, ?)`
        );
        stmt.run(
          "prov_samuel",
          "Dr Samuel Fernandes",
          JSON.stringify(["dr sam", "sam"])
        );

        stmt.run(
          "prov_samantha",
          "Dr Samantha Dias",
          JSON.stringify(["dr sam", "samantha"])
        );
        stmt.finalize();
      }
    });

    // Seed patients if empty
    db.get(`SELECT COUNT(*) as cnt FROM patients`, (err, row: any) => {
      if (err) {
        console.error("Error counting patients", err);
        return;
      }
      if (row.cnt === 0) {
        console.log("Seeding patients");
        const stmt = db.prepare(
          `INSERT INTO patients (id, name) VALUES (?, ?)`
        );
        stmt.run("pat_raj", "Raj Sharma");
        stmt.run("pat_anu", "Anuja Gaunekar");
        stmt.finalize();
      }
    });

    // Seed appointments if empty
    db.get(`SELECT COUNT(*) as cnt FROM appointments`, (err, row: any) => {
      if (err) {
        console.error("Error counting appointments", err);
        return;
      }
      if (row.cnt === 0) {
        console.log("Seeding appointments");
        const stmt = db.prepare(`
          INSERT INTO appointments (provider_id, patient_id, starts_at, status)
          VALUES (?, ?, ?, ?)
        `);
        stmt.run("prov_samuel", "pat_anu", "2025-11-20T10:00:00Z", "scheduled");
        stmt.run("prov_samuel", "pat_raj", "2025-11-21T11:00:00Z", "scheduled");
        stmt.run(
          "prov_samantha",
          "pat_anu",
          "2025-11-22T09:30:00Z",
          "cancelled"
        );
        stmt.finalize();
      }
    });
  });
}

export function getAppointmentsByProvider(providerId: string): Promise<any[]> {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT a.id, a.starts_at, a.status, p.name as provider_name, pt.name as patient_name
       FROM appointments a
       JOIN providers p ON a.provider_id = p.id
       JOIN patients pt ON a.patient_id = pt.id
       WHERE a.provider_id = ?
       ORDER BY a.starts_at`,
      [providerId],
      (err, rows) => {
        if (err) return reject(err);
        resolve(rows);
      }
    );
  });
}

export function findProvidersByNameLike(rawName: string): Promise<any[]> {
  return new Promise((resolve, reject) => {
    // 1. Normalize input
    const search = rawName
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, "")   // remove punctuation
      .trim();

    db.all(
      `SELECT id, name, aliases
       FROM providers`,
      [],
      (err, rows) => {
        if (err) return reject(err);

        const results = [];

        for (const row of rows) {
          const rowNameNorm = row.name
            .toLowerCase()
            .replace(/[^a-z0-9 ]/g, "")
            .trim();

          const aliasArray = JSON.parse(row.aliases || "[]");

          const aliasMatches = aliasArray.some((al: string) => {
            return al.includes(search) || search.includes(al);
          });

          if (rowNameNorm.includes(search) || aliasMatches) {
            results.push(row);
          }
        }

        resolve(results);
      }
    );
  });
}

