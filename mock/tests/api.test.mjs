import test from 'node:test';
import {createBooking} from './flow-helper.mjs';
import assert from 'node:assert/strict';
import { createMockServer } from '../server.mjs';

async function start(options = {}) {
  const { server, state } = createMockServer({ delayMs: 0, log: () => {}, ...options });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { server, state, base: `http://127.0.0.1:${server.address().port}` };
}
async function stop(app) {
  await new Promise((resolve, reject) => app.server.close(error => error ? reject(error) : resolve()));
}
async function request(app, method, path, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(app.base + path, { method, headers, body: form ?? (body === undefined ? undefined : JSON.stringify(body)) });
  return { status: response.status, body: await response.json() };
}
async function login(app, name = 'linh') {
  const result = await request(app, 'POST', '/api/auth/login', { body: { email: `${name}@gradstudio.test`, password: `${name}-demo` } });
  assert.equal(result.status, 200);
  return result.body.token;
}
async function deposit(app) {
  await createBooking(app);
  const token = await login(app);
  const created = await request(app, 'POST', '/api/payments', { token, body: { bookingId: 'GS-1024', type: 'deposit' } });
  assert.equal(created.status, 201);
  const confirmed = await request(app, 'POST', `/api/payments/${created.body.payment.id}/confirm`, { token, body: { outcome: 'success' } });
  assert.equal(confirmed.status, 200);
  return token;
}
async function finishShoot(app) {
  await deposit(app);
  const token = await login(app, 'tuan');
  for (const status of ['Đang thực hiện', 'Hoàn thành']) {
    assert.equal((await request(app, 'PATCH', '/api/staff/jobs/JOB-1024-SHOOT', { token, body: { status } })).status, 200);
  }
  return token;
}
function fileForm(bytes, name = 'preview.png', type = 'image/png') {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(bytes)], { type }), name);
  return form;
}

test('login validates fields, filters credentials and keeps demo token valid after logout', async t => {
  const app = await start(); t.after(() => stop(app));
  const bad = await request(app, 'POST', '/api/auth/login', { body: { email: 'bad', password: '' } });
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.body.error.fields).sort(), ['email', 'password']);
  const token = await login(app, 'mai');
  const me = await request(app, 'GET', '/api/auth/me', { token });
  assert.equal(me.body.user.id, 'u-mai');
  assert.equal(me.body.user.specialty, 'Make-up');
  assert.ok(!JSON.stringify(me).includes('mai-demo'));
  assert.equal((await request(app, 'POST', '/api/auth/logout', { token, body: {} })).status, 200);
  assert.equal((await request(app, 'GET', '/api/auth/me', { token })).status, 200);
  assert.equal((await request(app, 'GET', '/api/auth/me', { token: 'token-u-made-up' })).status, 401);
});

test('catalogue comes from seed, filters services and validates paths', async t => {
  const app = await start(); t.after(() => stop(app));
  const list = await request(app, 'GET', '/api/catalogue');
  assert.equal(list.body.services.length, 3);
  assert.equal(list.body.packages[0].depositAmount, 540000);
  assert.equal((await request(app, 'GET', '/api/catalogue?serviceId=portrait')).body.packages.length, 0);
  assert.equal((await request(app, 'GET', '/api/catalogue?serviceId=invalid_service_id!')).status, 400);
  assert.equal((await request(app, 'GET', '/api/packages/pkg-grad-premium')).body.package.price, 1800000);
  assert.equal((await request(app, 'GET', '/api/packages/pkg-khong-ton-tai')).status, 404);
});

test('incorrect demo password uses the exact auth contract error code', async t => {
  const app=await start();t.after(()=>stop(app));
  const wrong=await request(app,'POST','/api/auth/login',{body:{email:'linh@gradstudio.test',password:'sai-mat-khau'}});
  assert.equal(wrong.status,401);
  assert.equal(wrong.body.error.code,'INVALID_CREDENTIALS');
});

test('prototype-like query keys and booking IDs cannot bypass validation or lookup', async t => {
  const app=await start();t.after(()=>stop(app));
  const token=await login(app,'thao');
  assert.equal((await request(app,'GET','/api/staff/jobs?__proto__=x',{token})).status,400);
  assert.equal((await request(app,'POST','/api/bookings/constructor/previews',{token,form:fileForm(10)})).status,404);
});

test('oversized multipart bodies return field errors rather than reset the connection', async t => {
  const app=await start();t.after(()=>stop(app));
  const token=await finishShoot(app);
  const result=await request(app,'POST','/api/bookings/GS-1024/previews',{token,form:fileForm(8*1024*1024)});
  assert.equal(result.status,400);
  assert.ok(result.body.error.fields.file);
});

test('deposit creates jobs, resource assignments and reminder only after success', async t => {
  const app = await start(); t.after(() => stop(app));
  const staff = await login(app, 'tuan');
  assert.deepEqual((await request(app, 'GET', '/api/staff/jobs?date=2026-10-24', { token: staff })).body.jobs, []);
  assert.equal(app.state.assignments.filter(a => a.bookingId === 'GS-1024').length, 0);
  assert.ok(app.state.busyIntervals.some(slot=>slot.date==='2026-10-24'&&slot.start==='08:00'&&slot.end==='12:00'&&slot.resourceIds.includes('u-mai')));
  const token = await deposit(app);
  assert.equal(app.state.bookings['GS-1024'].status, 'Đã đặt lịch');
  assert.equal(app.state.jobs.filter(j => j.bookingId === 'GS-1024').length, 2);
  assert.equal(app.state.assignments.filter(a => a.bookingId === 'GS-1024').length, 2);
  const notices = await request(app, 'GET', '/api/notifications?bookingId=GS-1024', { token });
  assert.equal(notices.body.notifications[0].remindAt, '2026-10-23T13:00:00+07:00');
  assert.equal(notices.body.notifications[0].emailStatus, 'pending');
});

test('failed payment preserves booking; duplicate confirmation is rejected', async t => {
  const app = await start(); t.after(() => stop(app));
  const token = await login(app);
  await request(app, 'POST', '/api/payments', { token, body: { bookingId: 'GS-1023', type: 'remaining' } });
  const failed = await request(app, 'POST', '/api/payments/PAY-1023-REM/confirm', { token, body: { outcome: 'failed', failureReason: 'Đã hủy thử nghiệm.' } });
  assert.equal(failed.body.payment.status, 'failed');
  assert.equal(failed.body.booking.paymentStatus, 'Đã cọc 30%');
  assert.equal((await request(app, 'POST', '/api/payments/PAY-1023-REM/confirm', { token, body: { outcome: 'success' } })).status, 409);
});

test('deposit rechecks resource overlap before confirming', async t => {
  const app = await start(); t.after(() => stop(app));
  await createBooking(app);
  const token = await login(app);
  app.state.assignments.push({ bookingId: 'OTHER', date: '2026-10-24', start: '14:00', end: '15:00', resourceIds: ['u-tuan', 'room-b'] });
  await request(app, 'POST', '/api/payments', { token, body: { bookingId: 'GS-1024', type: 'deposit' } });
  assert.equal((await request(app, 'POST', '/api/payments/PAY-1024-DEP/confirm', { token, body: { outcome: 'success' } })).status, 409);
  assert.equal(app.state.bookings['GS-1024'].status, 'Chờ cọc 30%');
  assert.equal(app.state.jobs.filter(j => j.bookingId === 'GS-1024').length, 0);
});

test('Staff ownership, real calendar validation and status transitions are enforced', async t => {
  const app = await start(); t.after(() => stop(app));
  await deposit(app);
  const mai = await login(app, 'mai'); const tuan = await login(app, 'tuan');
  assert.equal((await request(app, 'GET', '/api/payments', { token: mai })).status, 403);
  const jobs = await request(app, 'GET', '/api/staff/jobs?date=2026-10-24', { token: mai });
  assert.ok(jobs.body.jobs.every(j => j.staffId === 'u-mai'));
  assert.equal((await request(app, 'GET', '/api/staff/jobs?date=2026-02-30', { token: mai })).status, 400);
  assert.equal((await request(app, 'PATCH', '/api/staff/jobs/JOB-1024-SHOOT', { token: mai, body: { status: 'Đang thực hiện' } })).status, 403);
  assert.equal((await request(app, 'PATCH', '/api/staff/jobs/JOB-1024-SHOOT', { token: tuan, body: { status: 'Hoàn thành' } })).status, 409);
  for (const status of ['Đang thực hiện', 'Đang thực hiện', 'Hoàn thành']) {
    assert.equal((await request(app, 'PATCH', '/api/staff/jobs/JOB-1024-SHOOT', { token: tuan, body: { status } })).body.job.status, status);
  }
  assert.equal((await request(app, 'PATCH', '/api/staff/jobs/JOB-1024-SHOOT', { token: tuan, body: { status: 'Đang thực hiện' } })).status, 409);
});

test('upload requires a finished shoot and validates MIME, size and duplicate file fields', async t => {
  const app = await start(); t.after(() => stop(app));
  await deposit(app); const token = await login(app, 'tuan');
  assert.equal((await request(app, 'POST', '/api/bookings/GS-1024/previews', { token, form: fileForm(100) })).status, 409);
  for (const status of ['Đang thực hiện', 'Hoàn thành']) await request(app, 'PATCH', '/api/staff/jobs/JOB-1024-SHOOT', { token, body: { status } });
  for (const [bytes,name,type] of [[0,'empty.png','image/png'],[10,'bad.pdf','application/pdf'],[10,'bad.png','image/jpeg'],[10,'../escape.png','image/png'],[5242881,'large.png','image/png']]) {
    const result = await request(app, 'POST', '/api/bookings/GS-1024/previews', { token, form: fileForm(bytes,name,type) });
    assert.equal(result.status, 400, name);
    assert.ok(result.body.error.fields.file);
  }
  const duplicates = fileForm(10); duplicates.append('file', new Blob(['x'], {type:'image/png'}), 'second.png');
  assert.equal((await request(app, 'POST', '/api/bookings/GS-1024/previews', { token, form: duplicates })).status, 400);
  const exact = await request(app, 'POST', '/api/bookings/GS-1024/previews', { token, form: fileForm(5242880, 'boundary.png') });
  assert.equal(exact.status, 201);
  assert.equal(exact.body.preview.size, 5242880);
  assert.equal(app.state.galleries['GS-1024'].length, 1);
  const asset = await fetch(app.base + exact.body.preview.imageUrl);
  assert.equal(asset.status, 200);
  assert.equal(app.state.bookings['GS-1024'].paymentStatus, 'Đã cọc 30%');
});

test('notification list is scoped and GET never changes email state', async t => {
  const app = await start(); t.after(() => stop(app));
  const token = await deposit(app);
  const before = structuredClone(app.state.notifications);
  for (let i=0;i<2;i++) assert.equal((await request(app,'GET','/api/notifications?bookingId=GS-1024',{token})).status,200);
  assert.deepEqual(app.state.notifications, before);
  assert.deepEqual((await request(app,'GET','/api/notifications?bookingId=GS-9999',{token})).body.notifications,[]);
  assert.equal((await request(app,'GET','/api/notifications?bookingId=',{token})).status,400);
  assert.equal((await request(app,'GET','/api/notifications',{token:await login(app,'thao')})).status,403);
  app.state.notifications[0].customerId='u-someone-else';
  const scoped = await request(app,'GET','/api/notifications',{token});
  assert.ok(scoped.body.notifications.every(n=>n.customerId==='u-linh'));
});

test('empty mode clears nested arrays while keeping individual objects', async t => {
  const app = await start({mode:'empty'}); t.after(()=>stop(app));
  const list=await request(app,'GET','/api/catalogue');
  for(const value of Object.values(list.body)) if(Array.isArray(value)) assert.deepEqual(value,[]);
  const pkg=await request(app,'GET','/api/packages/pkg-grad-premium');
  assert.equal(pkg.body.package.id,'pkg-grad-premium');
  assert.deepEqual(pkg.body.package.includes,[]);
  const token=await login(app,'tuan');
  assert.deepEqual((await request(app,'GET','/api/staff/jobs',{token})).body.jobs,[]);
});

test('error mode permits login but returns standard 500 for other API requests', async t => {
  const app=await start({mode:'error'}); t.after(()=>stop(app));
  const token=await login(app);
  const result=await request(app,'GET','/api/auth/me',{token});
  assert.equal(result.status,500);
  assert.deepEqual(Object.keys(result.body.error).sort(),['code','fields','message']);
  assert.equal(result.body.error.code,'INTERNAL_ERROR');
});

test('the same token works after server restart and state resets', async t => {
  const first=await start();
  const token=await deposit(first);
  await stop(first);
  const restarted=await start(); t.after(()=>stop(restarted));
  assert.equal((await request(restarted,'GET','/api/auth/me',{token})).body.user.id,'u-linh');
  assert.equal(restarted.state.bookings['GS-1024'],undefined);
});

test('normal and slow use documented default delays', async t => {
  for(const [mode,min] of [['normal',120],['slow',1800]]) {
    const app=await start({mode,delayMs:undefined});
    const began=performance.now();
    await request(app,'GET','/api/catalogue');
    const elapsed=performance.now()-began;
    await stop(app);
    assert.ok(elapsed>=min,`${mode}: ${elapsed}ms`);
  }
});

test('malformed JSON and unsupported routes have controlled errors without stack traces', async t => {
  const app=await start();t.after(()=>stop(app));
  const result=await fetch(app.base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:'{'});
  assert.equal(result.status,400);
  assert.ok((await result.json()).error.fields.body);
  const missing=await request(app,'GET','/api/not-a-real-endpoint');
  assert.equal(missing.status,404);
  assert.ok(!JSON.stringify(missing).includes('stack'));
});
