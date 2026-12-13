import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDatabase } from '../server/config/database.js';

process.env.JWT_SECRET = 'test-access-secret-with-enough-length';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-with-enough-length';

let mongo;
let server;
let baseUrl;
let token;
let studentId;

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const body = response.status === 204 ? null : await response.json();
  return { response, body };
}

before(async () => {
  const dbPath = path.resolve('.mongodb-test');
  await mkdir(dbPath, { recursive: true });
  mongo = await MongoMemoryServer.create({ instance: { dbPath } });
  process.env.MONGODB_URI = mongo.getUri();
  await connectDatabase();
  await mongoose.connection.dropDatabase();
  const { default: serverlessApp } = await import('../api/[...path].js');
  server = serverlessApp.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (mongoose.connection.readyState) await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

test('health and JWT registration work', async () => {
  const health = await request('/health');
  assert.equal(health.response.status, 200);
  assert.equal(health.body.status, 'ok');

  const apiHealth = await request('/api/health');
  assert.equal(apiHealth.response.status, 200);
  assert.equal(apiHealth.body.status, 'ok');

  const registered = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name: 'Lab Admin', email: 'admin@example.com', password: 'password123' }),
  });
  assert.equal(registered.response.status, 201);
  assert.ok(registered.body.token);
  assert.ok(registered.body.refreshToken);
  token = registered.body.token;
});

test('protected CRUD follows the API contract', async () => {
  const created = await request('/api/students', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Aarav Rao',
      rollNumber: '24IS001',
      email: 'aarav@example.com',
      marks: [{ subject: 'Databases', score: 88 }],
    }),
  });
  assert.equal(created.response.status, 201);
  assert.equal(created.body.success, true);
  studentId = created.body.id;

  const listed = await request('/api/students?page=1&limit=10&search=aarav&sort=marks');
  assert.equal(listed.response.status, 200);
  assert.equal(listed.body.total, 1);
  assert.equal(listed.body.data[0].rollNumber, '24IS001');

  const fetched = await request(`/api/students/${studentId}`);
  assert.equal(fetched.body.data.email, 'aarav@example.com');

  const patched = await request(`/api/students/${studentId}`, {
    method: 'PATCH',
    body: JSON.stringify({ marks: [{ subject: 'Databases', score: 92 }] }),
  });
  assert.equal(patched.response.status, 200);
  assert.equal(patched.body.data.marks[0].score, 92);

  const replaced = await request(`/api/students/${studentId}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: 'Aarav R. Rao',
      rollNumber: '24IS001',
      email: 'aarav@example.com',
      marks: [{ subject: 'Databases', score: 92 }],
      isActive: false,
    }),
  });
  assert.equal(replaced.body.data.name, 'Aarav R. Rao');
  assert.equal(replaced.body.data.isActive, false);

  const deleted = await request(`/api/students/${studentId}`, { method: 'DELETE' });
  assert.equal(deleted.response.status, 204);
  assert.equal(deleted.body, null);

  const missing = await request(`/api/students/${studentId}`);
  assert.equal(missing.response.status, 404);
});

test('mutations reject anonymous requests', async () => {
  const savedToken = token;
  token = null;
  const denied = await request('/api/students', {
    method: 'POST',
    body: JSON.stringify({ name: 'No Access', rollNumber: 'X01', email: 'x@example.com' }),
  });
  assert.equal(denied.response.status, 401);
  token = savedToken;
});
