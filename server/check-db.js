const Database = require("better-sqlite3");

const db = new Database("peerstar.db");

const tables = db
  .prepare(`
    SELECT name
    FROM sqlite_master
    WHERE type = 'table'
      AND name NOT LIKE 'sqlite_%'
  `)
  .all();

for (const table of tables) {
  console.log(`\nTABLE: ${table.name}`);

  const columns = db
    .prepare(`PRAGMA table_info(${table.name})`)
    .all()
    .map((column) => ({
      column: column.name,
      type: column.type,
    }));

  console.table(columns);
}