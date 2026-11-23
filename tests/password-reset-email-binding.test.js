"use strict";
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

test('Forgot password embeds email, mismatched email cannot consume token, and reset is single-use', async () => {
  const user = { id: 9, email: 'student@example.com', account_status: 'active', password: 'old-hash', auth_version: 0 };
  const tokens = [];
  const sent = [];
  const hash = v => crypto.createHash('sha256').update(String(v)).digest('hex');
  const db = { collection(name) {
    if (name === 'users') return {
      findOne: async query => query.email ? (query.email === user.email && query.account_status === 'active' ? user : null) : (query.id === user.id && query.account_status === 'active' ? user : null),
      updateOne: async (_query, update) => { Object.assign(user, update.$set); return { modifiedCount: 1 }; }
    };
    if (name === 'password_reset_tokens') return {
      findOne: async () => null,
      deleteMany: async query => { for (let i = tokens.length - 1; i >= 0; i--) if (tokens[i].user_id === query.user_id) tokens.splice(i, 1); },
      insertOne: async doc => { tokens.push(doc); },
      deleteOne: async query => { const i = tokens.findIndex(t => t.token_hash === query.token_hash); if (i >= 0) tokens.splice(i, 1); },
      findOneAndDelete: async query => {
        const i = tokens.findIndex(t => t.token_hash === query.token_hash && t.expires_at > query.expires_at.$gt && (!query.email_hash || t.email_hash === query.email_hash));
        return i >= 0 ? tokens.splice(i, 1)[0] : null;
      }
    };
    throw new Error('unexpected collection ' + name);
  }};
  const routes = {};
  const mocks = {
    express: { Router: () => ({ post: (route, handler) => { routes[route] = handler; } }) },
    bcryptjs: { hash: async value => 'hashed:' + value, compare: async () => false },
    jsonwebtoken: { sign: () => 'jwt' },
    '../services/email': { sendEmail: async data => { sent.push(data); }, isEmailConfigured: () => true },
    '../database/mongo': { getDb: async () => db, withoutPassword: x => x, intId: x => Number(x) },
    crypto
  };
  const code = fs.readFileSync(path.join(__dirname, '../routes/auth.js'), 'utf8');
  const env = { ...process.env, APP_URL: 'https://capsuconnect.vercel.app' };
  vm.runInNewContext(code, { require: id => {
    if (!(id in mocks)) throw new Error('unexpected require: ' + id);
    return mocks[id];
  }, module: { exports: {} }, exports: {}, console, process: { env }, Date, Number, String, Boolean, Error, RegExp, Buffer, setTimeout }, { filename: 'routes/auth.js' });
  async function call(name, body) {
    let status = 200;
    let payload;
    const res = { status: code => { status = code; return res; }, json: data => { payload = data; return res; } };
    await routes[name]({ body }, res);
    return { status, payload };
  }
  const forgot = await call('/forgot-password', { email: user.email });
  assert.equal(forgot.status, 200);
  assert.equal(sent.length, 1);
  const link = sent[0].text.match(/https:\/\/capsuconnect\.vercel\.app\/reset-password\.html\?token=[^\s]+/)[0];
  const parsed = new URL(link);
  assert.equal(parsed.searchParams.get('email'), user.email);
  const token = parsed.searchParams.get('token');
  assert.equal(token.length, 64);
  assert.equal(tokens[0].token_hash, hash(token));
  const wrong = await call('/reset-password', { token, email: 'other@example.com', new_password: 'SecurePassword123', confirm_password: 'SecurePassword123' });
  assert.equal(wrong.status, 400);
  assert.equal(tokens.length, 1, 'wrong email must not consume token');
  const right = await call('/reset-password', { token, email: user.email, new_password: 'SecurePassword123', confirm_password: 'SecurePassword123' });
  assert.equal(right.status, 200, JSON.stringify(right.payload));
  assert.equal(user.password, 'hashed:SecurePassword123');
  assert.equal(user.auth_version, 1);
  assert.equal(tokens.length, 0);
  const reused = await call('/reset-password', { token, email: user.email, new_password: 'SecurePassword123', confirm_password: 'SecurePassword123' });
  assert.equal(reused.status, 400);
});
