import request from 'supertest';
import app from '../src/app.js';

describe('TraceOps API smoke & guard tests', () => {
  it('GET /api/health returns 200 ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });

  it('GET /api/nonexistent returns 404', async () => {
    const res = await request(app).get('/api/nonexistent');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/auth/me rejects missing Bearer token with 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/auth/register rejects invalid payload with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'V',
      email: 'not-an-email',
      password: '123',
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/ingest rejects missing x-api-key with 401', async () => {
    const res = await request(app).post('/api/ingest').send({
      level: 'error',
      message: 'Should fail without API key',
    });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
