import test from 'node:test';
import assert from 'node:assert/strict';
import {createMockServer} from '../server.mjs';
import {call,afternoon,createBooking} from './flow-helper.mjs';
async function start(t,mode='normal') {
  const app=createMockServer({mode,delayMs:0,log:()=>{}});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  app.base=`http://127.0.0.1:${app.server.address().port}`;
  t.after(()=>new Promise(resolve=>app.server.close(resolve)));
  return app;
}
const morning={...afternoon,makeupStart:'08:00',makeupEnd:'09:00',shootStart:'09:00',shootEnd:'11:00'};

test('T04 chat creates trimmed messages, proposal rejection/replacement and accepted booking without holding resources',async t=>{
  const app=await start(t);
  assert.equal(app.state.bookings['GS-1024'],undefined);
  assert.equal((await call(app,'GET','/api/conversations','mai')).status,403);
  const list=await call(app,'GET','/api/conversations','linh');
  assert.equal(list.body.conversations[0].id,'CONV-1024');
  const invalid=await call(app,'POST','/api/conversations','linh',{packageId:'',preferredDate:'2026-02-30',preferredTime:'25:99',message:'Hi'});
  assert.equal(invalid.status,400);
  assert.deepEqual(Object.keys(invalid.body.error.fields).sort(),['message','packageId','preferredDate','preferredTime']);
  const created=await call(app,'POST','/api/conversations','linh',{packageId:'pkg-grad-premium',preferredDate:'2026-10-25',preferredTime:'14:00',message:'  Hỏi lịch chụp chiều 25/10  '});
  assert.equal(created.status,201);assert.equal(created.body.conversation.id,'CONV-1025');
  assert.equal(created.body.messages[0].content,'Hỏi lịch chụp chiều 25/10');
  assert.equal((await call(app,'POST','/api/conversations/CONV-1024/messages','thao',{content:' Chào Linh '})).body.conversation.status,'Đang tư vấn');
  assert.equal((await call(app,'POST','/api/conversations/CONV-1024/proposal','thao',morning)).body.error.code,'SCHEDULE_CLASH');
  assert.equal((await call(app,'POST','/api/bookings','thao',{conversationId:'CONV-1024'})).status,409);
  await call(app,'POST','/api/conversations/CONV-1024/proposal','thao',afternoon);
  await call(app,'POST','/api/conversations/CONV-1024/proposal/respond','linh',{decision:'rejected',note:'Đổi đề xuất nhé'});
  assert.equal((await call(app,'POST','/api/conversations/CONV-1024/proposal/respond','linh',{decision:'accepted'})).status,409);
  const booking=await createBooking(app);
  assert.equal(booking.status,'Chờ cọc 30%');assert.equal(booking.makeupStart,'13:00');
  assert.equal(app.state.assignments.filter(a=>a.bookingId===booking.id).length,0);
  assert.equal((await call(app,'POST','/api/bookings','thao',{conversationId:'CONV-1024'})).status,409);
  app.state.conversations.find(c=>c.id==='CONV-1024').customerId='u-other';
  assert.equal((await call(app,'GET','/api/conversations/CONV-1024','linh')).status,403);
});

test('schedule validates time/resource triples, excludes current booking and suggests only genuinely free slots',async t=>{
  const app=await start(t);
  const resources=await call(app,'GET','/api/schedule/resources?date=2026-10-24');
  assert.equal(resources.status,200);assert.equal(resources.body.staff[0].busySlots[0].end,'12:00');
  const clash=await call(app,'POST','/api/schedule/clash-check','thao',morning);
  assert.equal(clash.body.hasClash,true);assert.ok(clash.body.summary.includes('Mai'));
  assert.equal(clash.body.suggestedSlots[0].makeupStart,'13:00');
  for(const slot of clash.body.suggestedSlots)assert.equal((await call(app,'POST','/api/schedule/clash-check','thao',{...afternoon,...slot,label:undefined})).body.hasClash,false);
  for(const body of [{...afternoon,makeupStaffId:null},{...afternoon,shootEnd:'25:00'},{...afternoon,photographerId:'u-mai'},{...afternoon,makeupStart:'07:00'}])assert.equal((await call(app,'POST','/api/schedule/clash-check','thao',body)).status,400);
  const booking=app.state.bookings['GS-1021'];
  const slot={...booking,excludeBookingId:booking.id};
  const body=Object.fromEntries([...Object.keys(afternoon),'excludeBookingId'].map(k=>[k,slot[k]]));
  assert.equal((await call(app,'POST','/api/schedule/clash-check','thao',{...body,excludeBookingId:undefined})).body.hasClash,true);
  assert.equal((await call(app,'POST','/api/schedule/clash-check','thao',body)).body.hasClash,false);
});

test('reschedule updates assignments, jobs and pending reminders; cancellation frees resources and locks edits',async t=>{
  const app=await start(t);
  const result=await call(app,'PATCH','/api/bookings/GS-1021','thao',{action:'reschedule',...afternoon,date:'2026-10-29',makeupStart:null,makeupEnd:null,makeupStaffId:null,shootStart:'10:00',shootEnd:'12:00'});
  assert.equal(result.status,200);assert.equal(result.body.booking.makeupStaffName,null);
  assert.ok(app.state.assignments.filter(a=>a.bookingId==='GS-1021').every(a=>a.date==='2026-10-29'));
  assert.equal(app.state.jobs.filter(j=>j.bookingId==='GS-1021').length,1);
  const notification=app.state.notifications.find(n=>n.bookingId==='GS-1021');
  assert.equal(notification.milestoneAt,'2026-10-29T10:00:00+07:00');
  assert.equal((await call(app,'PATCH','/api/bookings/GS-1021','thao',{action:'cancel',cancelReason:'Khách yêu cầu hủy buổi chụp.'})).status,200);
  assert.equal(app.state.assignments.some(a=>a.bookingId==='GS-1021'),false);
  assert.equal(app.state.notifications.some(n=>n.bookingId==='GS-1021'&&n.emailStatus==='pending'),false);
  assert.equal((await call(app,'PATCH','/api/bookings/GS-1021','thao',{action:'reschedule',...afternoon})).status,409);
});

test('gallery validates ownership, membership, duplicates, limits, final URL and paid delivery',async t=>{
  const app=await start(t);
  const gallery=await call(app,'GET','/api/bookings/GS-1023/gallery','linh');
  assert.equal(gallery.status,200);assert.equal(gallery.body.previews.length,2);assert.equal(gallery.body.canReceive,false);
  for(const selectedPhotoIds of [[],['PREV-1023-01','PREV-1023-01'],['FOREIGN'],Array.from({length:31},(_,i)=>'ID-'+i)])assert.equal((await call(app,'PUT','/api/bookings/GS-1023/gallery/selection','linh',{selectedPhotoIds})).status,400);
  assert.equal((await call(app,'PUT','/api/bookings/GS-1023/gallery/selection','linh',{selectedPhotoIds:['PREV-1023-01']})).body.selectedCount,1);
  assert.equal((await call(app,'PUT','/api/bookings/GS-1023/gallery/selection','thao',{selectedPhotoIds:['PREV-1023-01']})).status,403);
  assert.equal((await call(app,'PATCH','/api/bookings/GS-1022/final-link','thao',{finalLink:'javascript:alert(1)'})).status,400);
  assert.equal((await call(app,'POST','/api/bookings/GS-1023/receive','linh',{})).status,409);
  await call(app,'PATCH','/api/bookings/GS-1022/final-link','thao',{finalLink:'https://drive.gradstudio.test/final/GS-1022'});
  assert.equal((await call(app,'GET','/api/bookings/GS-1022/gallery','linh')).body.canReceive,true);
  assert.equal((await call(app,'POST','/api/bookings/GS-1022/receive','linh',{})).body.booking.status,'Hoàn thành');
  assert.equal((await call(app,'POST','/api/bookings/GS-1022/receive','linh',{})).status,409);
  app.state.bookings['GS-1023'].customerId='u-other';
  assert.equal((await call(app,'GET','/api/bookings/GS-1023/gallery','linh')).status,403);
  assert.equal((await call(app,'GET','/api/bookings/GS-1023','superadmin')).status,403);
  assert.equal((await call(app,'GET','/api/bookings/GS-1023','mai')).status,200);
  app.state.jobs=app.state.jobs.filter(j=>j.bookingId!=='GS-1023');
  assert.equal((await call(app,'GET','/api/bookings/GS-1023','mai')).status,403);
});

test('superadmin creates sanitized admin accounts and settings recalculate only pending reminders',async t=>{
  const app=await start(t);
  assert.equal((await call(app,'GET','/api/admin/accounts','thao')).status,403);
  const account=await call(app,'POST','/api/admin/accounts','superadmin',{name:' Minh ',email:'MINH@gradstudio.test',password:'minh-admin-demo'});
  assert.equal(account.status,201);assert.equal(account.body.account.name,'Minh');assert.equal(account.body.account.email,'minh@gradstudio.test');assert.equal('password' in account.body.account,false);
  assert.equal((await call(app,'POST','/api/admin/accounts','superadmin',{name:'Minh 2',email:'Minh@gradstudio.test',password:'minh-admin-demo'})).status,409);
  const signed=await fetch(app.base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'minh@gradstudio.test',password:'minh-admin-demo'})});
  assert.equal(signed.status,200);
  const sent=app.state.notifications[0];sent.emailStatus='sent';sent.emailSentAt='2026-10-01T00:00:00Z';
  const before=structuredClone(sent);
  const pending=app.state.notifications[1];
  const result=await call(app,'PUT','/api/admin/settings','superadmin',{openingHours:{start:'08:00',end:'21:00'},reminderHoursBefore:12});
  assert.equal(result.status,200);assert.deepEqual(sent,before);
  assert.equal(Date.parse(pending.milestoneAt)-Date.parse(pending.remindAt),12*3600000);
  assert.equal((await call(app,'GET','/api/admin/settings','thao')).body.settings.reminderHoursBefore,12);
  assert.equal((await call(app,'PUT','/api/admin/settings','superadmin',{openingHours:{start:'20:00',end:'08:00'},reminderHoursBefore:0})).status,400);
});

test('all T04 collections honor empty mode; new routes honor error mode',async t=>{
  const empty=await start(t,'empty');
  for(const [path,role,keys] of [['/api/conversations','linh',['conversations']],['/api/bookings','linh',['bookings']],['/api/bookings/GS-1023/gallery','linh',['previews','selectedPhotoIds']],['/api/schedule/resources?date=2026-10-24','thao',['staff','rooms']],['/api/admin/accounts','superadmin',['accounts']]]){
    const result=await call(empty,'GET',path,role);assert.equal(result.status,200);
    for(const key of keys)assert.deepEqual(result.body[key],[]);
  }
  const error=await start(t,'error');
  for(const path of ['/api/conversations','/api/bookings','/api/admin/settings'])assert.equal((await call(error,'GET',path)).status,500);
});

test('cancelling a booking invalidates its already-created payment session',async t=>{
  const app=await start(t);
  await createBooking(app);
  const payment=await call(app,'POST','/api/payments','linh',{bookingId:'GS-1024',type:'deposit'});
  assert.equal(payment.status,201);
  await call(app,'PATCH','/api/bookings/GS-1024','thao',{action:'cancel',cancelReason:'Khách hủy trước khi thanh toán.'});
  const confirmed=await call(app,'POST',`/api/payments/${payment.body.payment.id}/confirm`,'linh',{outcome:'success'});
  assert.equal(confirmed.status,409);
  assert.equal(app.state.bookings['GS-1024'].status,'Đã hủy');
  assert.equal(app.state.assignments.some(a=>a.bookingId==='GS-1024'),false);
});

test('new pending reminders use current settings and the actual first milestone after rescheduling',async t=>{
  const app=await start(t);
  await createBooking(app);
  await call(app,'PUT','/api/admin/settings','superadmin',{openingHours:{start:'08:00',end:'20:00'},reminderHoursBefore:6});
  await call(app,'PATCH','/api/bookings/GS-1024','thao',{action:'reschedule',...afternoon,date:'2026-10-25',makeupStart:null,makeupEnd:null,makeupStaffId:null,shootStart:'10:00',shootEnd:'12:00'});
  assert.equal(app.state.assignments.some(a=>a.bookingId==='GS-1024'),false);
  const created=await call(app,'POST','/api/payments','linh',{bookingId:'GS-1024',type:'deposit'});
  assert.equal((await call(app,'POST',`/api/payments/${created.body.payment.id}/confirm`,'linh',{outcome:'success'})).status,200);
  const reminder=app.state.notifications.find(n=>n.bookingId==='GS-1024');
  assert.equal(reminder.milestoneAt,'2026-10-25T10:00:00+07:00');
  assert.equal(reminder.remindAt,'2026-10-25T04:00:00+07:00');
  assert.equal(app.state.jobs.filter(j=>j.bookingId==='GS-1024').length,1);
});
