// Importing this opens the database, creates missing tables and seeds it.
import { db } from "./connection.js";
import { SCHEMA } from "./schema.js";
import { seedSurvey } from "./seed.js";

db.exec(SCHEMA);
seedSurvey();

export { all, db, one, transaction } from "./connection.js";
