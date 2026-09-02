import { Client } from 'pg';
const c = new Client({ connectionString: 'postgres://postgres:BBtech%40!2025@127.0.0.1:5432/realestate' });
await c.connect();
const r = await c.query("SELECT name, batch FROM payload_migrations ORDER BY name");
console.log(r.rows.map(x => x.name + ' (batch ' + x.batch + ')').join('\n'));
await c.end();
