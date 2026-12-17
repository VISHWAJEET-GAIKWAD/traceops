const API = 'http://localhost:5000/api';

const req = async (path, options = {}) => {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`${path} failed (${res.status}): ${body.message}`);
  return body.data;
};

const demoServices = [
  {
    name: 'Auth Service',
    environment: 'production',
    description: 'Handles JWT issuance, OAuth callbacks, and session rotation',
    logs: [
      { level: 'info', message: 'JWT token issued for user_904', metadata: { method: 'POST', route: '/auth/login', ms: 42 } },
      { level: 'debug', message: 'Cache hit for session key sess_88a1', metadata: { store: 'redis', ttl: 3600 } },
      { level: 'warn', message: 'Rate limit approaching for IP 103.21.44.10', metadata: { hits: 18, limit: 20 } },
      { level: 'error', message: 'OAuth callback signature verification failed', metadata: { provider: 'google', code: 'INVALID_STATE' } },
      { level: 'error', message: 'OAuth callback signature verification failed', metadata: { provider: 'google', code: 'INVALID_STATE' } },
      { level: 'info', message: 'Session rotated successfully', metadata: { userId: 'user_412' } },
    ],
  },
  {
    name: 'Order API',
    environment: 'production',
    description: 'Processes cart checkouts, inventory reservations, and order events',
    logs: [
      { level: 'info', message: 'Order ord_5012 created successfully', metadata: { amount: 2499, currency: 'INR' } },
      { level: 'debug', message: 'Inventory reserved for SKU-8821', metadata: { qty: 2, warehouse: 'PNQ-1' } },
      { level: 'warn', message: 'Upstream inventory sync took 1850ms', metadata: { thresholdMs: 1000 } },
      { level: 'fatal', message: 'Unhandled exception in checkout saga worker', metadata: { orderId: 'ord_5019', retry: 3 } },
      { level: 'info', message: 'Order ord_5020 dispatched to fulfillment queue', metadata: { queue: 'orders.v2' } },
    ],
  },
  {
    name: 'Notification Worker',
    environment: 'staging',
    description: 'Consumes async queues for email, SMS, and push alerts',
    logs: [
      { level: 'info', message: 'Email batch sent (48 recipients)', metadata: { template: 'incident_alert', ms: 610 } },
      { level: 'debug', message: 'Polling queue notifications.priority', metadata: { batchSize: 10 } },
      { level: 'warn', message: 'SMTP retry scheduled for bounced address', metadata: { attempt: 2 } },
      { level: 'info', message: 'Push notification delivered to device_772', metadata: { platform: 'android' } },
    ],
  },
  {
    name: 'Billing DB',
    environment: 'production',
    description: 'Primary ledger database cluster and replication monitor',
    logs: [
      { level: 'info', message: 'Daily snapshot completed', metadata: { sizeMb: 4820, durationSec: 94 } },
      { level: 'warn', message: 'Replication lag reached 420ms', metadata: { replica: 'db-read-2' } },
      { level: 'debug', message: 'Connection pool healthy (14/50 active)', metadata: { pool: 'primary' } },
      { level: 'error', message: 'Connection pool exhausted during invoice batch', metadata: { active: 50, waiting: 19 } },
    ],
  },
];

async function run() {
  console.log('Logging in as vishwa@traceops.dev...');
  const auth = await req('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'vishwa@traceops.dev', password: 'password123' }),
  });
  const token = auth.token;

  for (const svc of demoServices) {
    console.log(`Creating service: ${svc.name}...`);
    let apiKey;
    try {
      const created = await req('/services', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: svc.name,
          environment: svc.environment,
          description: svc.description,
        }),
      });
      apiKey = created.apiKey;
    } catch (err) {
      console.log(`  Skipped (${err.message})`);
      continue;
    }

    for (const log of svc.logs) {
      await req('/ingest', {
        method: 'POST',
        headers: { 'x-api-key': apiKey },
        body: JSON.stringify(log),
      });
    }
    console.log(`  Ingested ${svc.logs.length} logs for ${svc.name}`);
  }

  console.log('Seed complete! Click Refresh in your TraceOps dashboard.');
}

run().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
