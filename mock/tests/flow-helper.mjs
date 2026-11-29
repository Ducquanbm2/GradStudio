import assert from 'node:assert/strict';
export const afternoon={date:'2026-10-24',makeupStart:'13:00',makeupEnd:'14:00',makeupStaffId:'u-mai',shootStart:'14:00',shootEnd:'16:00',photographerId:'u-tuan',roomId:'room-b'};
export async function call(app,method,path,role='thao',body) {
  const response=await fetch(app.base+path,{method,headers:{Authorization:`Bearer token-u-${role}`,...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});
  return {status:response.status,body:await response.json()};
}
export async function createBooking(app) {
  assert.equal((await call(app,'POST','/api/conversations/CONV-1024/proposal','thao',afternoon)).status,200);
  assert.equal((await call(app,'POST','/api/conversations/CONV-1024/proposal/respond','linh',{decision:'accepted'})).status,200);
  const result=await call(app,'POST','/api/bookings','thao',{conversationId:'CONV-1024'});
  assert.equal(result.status,201);
  return result.body.booking;
}
