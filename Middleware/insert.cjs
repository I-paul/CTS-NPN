require('dotenv').config();
const { Pool } = require('pg');

const connStr = process.env.DATABASE_URL.replace(/"/g, '');
const pool = new Pool({ connectionString: connStr });

pool.query("INSERT INTO users (id, created_at) VALUES ('default-user', NOW()) ON CONFLICT (id) DO NOTHING;", (err, res) => {
  if (err) {
    console.error('Error inserting user:', err);
  } else {
    console.log('Successfully created default-user!');
  }
  pool.end();
});
