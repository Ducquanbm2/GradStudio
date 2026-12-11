import {authorize,dateValid,idValid,invalid,queryFields,readJson,unknownFields} from './http.mjs';
export const scheduleKeys=['date','makeupStart','makeupEnd','makeupStaffId','shootStart','shootEnd','photographerId','roomId'];
export const timeValid=value=>typeof value==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const minutes=time=>Number(time.slice(0,2))*60+Number(time.slice(3));
const clock=value=>`${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`;
export function validateSchedule(body,state,allowed=scheduleKeys) {
  const fields=unknownFields(body,allowed);
  if(!dateValid(body.date))fields.date='Vui lòng nhập ngày hợp lệ theo định dạng YYYY-MM-DD.';
  for(const key of ['shootStart','shootEnd'])if(!timeValid(body[key]))fields[key]='Giờ không hợp lệ (HH:mm).';
  if(!fields.shootStart&&!fields.shootEnd&&body.shootStart>=body.shootEnd)fields.shootEnd='Giờ kết thúc chụp phải sau giờ bắt đầu.';
  if(!state.accounts.some(u=>u.id===body.photographerId&&u.role==='staff'&&u.specialty==='Chụp ảnh'))fields.photographerId='Vui lòng chọn thợ chụp.';
  if(!state.resources.some(r=>r.id===body.roomId))fields.roomId='Vui lòng chọn phòng studio.';
  const makeup=['makeupStart','makeupEnd','makeupStaffId'].some(key=>body[key]!=null);
  if(makeup) {
    for(const key of ['makeupStart','makeupEnd'])if(!timeValid(body[key]))fields[key]='Vui lòng nhập giờ make-up hợp lệ (HH:mm).';
    if(!state.accounts.some(u=>u.id===body.makeupStaffId&&u.role==='staff'&&u.specialty==='Make-up'))fields.makeupStaffId='Vui lòng chọn nhân sự make-up.';
    if(!fields.makeupStart&&!fields.makeupEnd&&body.makeupStart>=body.makeupEnd)fields.makeupEnd='Giờ kết thúc make-up phải sau giờ bắt đầu.';
    if(!fields.makeupEnd&&!fields.shootStart&&body.makeupEnd>body.shootStart)fields.makeupEnd='Make-up phải kết thúc trước giờ chụp.';
  }
  for(const key of ['shootStart','shootEnd',...(makeup?['makeupStart','makeupEnd']:[])])if(timeValid(body[key])&&(body[key]<state.settings.openingHours.start||body[key]>state.settings.openingHours.end))fields[key]='Khung giờ phải nằm trong giờ mở cửa studio.';
  if(body.excludeBookingId!=null&&!idValid(body.excludeBookingId))fields.excludeBookingId='Mã booking không hợp lệ.';
  return fields;
}
export function namedSchedule(body,state) {
  const makeup=body.makeupStaffId!=null;
  return {date:body.date,makeupStart:makeup?body.makeupStart:null,makeupEnd:makeup?body.makeupEnd:null,makeupStaffId:makeup?body.makeupStaffId:null,makeupStaffName:makeup?state.accounts.find(u=>u.id===body.makeupStaffId).name:null,shootStart:body.shootStart,shootEnd:body.shootEnd,photographerId:body.photographerId,photographerName:state.accounts.find(u=>u.id===body.photographerId).name,roomId:body.roomId,roomName:state.resources.find(r=>r.id===body.roomId).name};
}
export function scheduleSlots(booking) {
  return [...(booking.makeupStaffId?[{start:booking.makeupStart,end:booking.makeupEnd,resourceIds:[booking.makeupStaffId]}]:[]),{start:booking.shootStart,end:booking.shootEnd,resourceIds:[booking.photographerId,booking.roomId]}].map(slot=>({...slot,date:booking.date,bookingId:booking.id}));
}
export function conflictsFor(body,state,excludeBookingId) {
  const conflicts=[];
  for(const slot of scheduleSlots(body))for(const busy of [...state.busyIntervals,...state.assignments]) {
    if(busy.bookingId&&busy.bookingId===excludeBookingId)continue;
    if(busy.date!==body.date||busy.start>=slot.end||slot.start>=busy.end)continue;
    for(const id of slot.resourceIds.filter(id=>busy.resourceIds.includes(id))) {
      const resource=state.accounts.find(u=>u.id===id)||state.resources.find(r=>r.id===id);
      const reason=busy.reason||`Booking ${busy.bookingId}`;
      if(!conflicts.some(c=>c.resourceId===id&&c.busyStart===busy.start&&c.busyEnd===busy.end))conflicts.push({resourceType:resource.role?'staff':'room',resourceId:id,resourceName:resource.name,busyStart:busy.start,busyEnd:busy.end,reason:`${resource.name} bận ${busy.start}–${busy.end} (${reason}).`});
    }
  }
  return conflicts;
}
function label(body,state) {
  const value=namedSchedule(body,state);
  return `${value.makeupStaffId?`Make-up ${value.makeupStart}–${value.makeupEnd} với ${value.makeupStaffName}, chụp`:'Chụp'} ${value.shootStart}–${value.shootEnd} với ${value.photographerName} tại ${value.roomName}`;
}
function suggestedSlots(body,state) {
  const hasMakeup=body.makeupStaffId!=null;
  const origin=minutes(hasMakeup?body.makeupStart:body.shootStart);
  const duration=minutes(body.shootEnd)-origin;
  const result=[];
  // Offer hourly alternatives starting after the requested slot; the morning fixture's first alternative is 13:00.
  for(let start=origin+60;start+duration<=minutes(state.settings.openingHours.end);start+=60) {
    const shift=start-origin;
    const candidate={...body,shootStart:clock(minutes(body.shootStart)+shift),shootEnd:clock(minutes(body.shootEnd)+shift)};
    if(hasMakeup){candidate.makeupStart=clock(minutes(body.makeupStart)+shift);candidate.makeupEnd=clock(minutes(body.makeupEnd)+shift);}
    if(conflictsFor(candidate,state,body.excludeBookingId).length)continue;
    // Keep an hour to prepare after a busy make-up block when recommending an alternative.
    if(hasMakeup&&[...state.busyIntervals,...state.assignments].some(b=>b.date===body.date&&(!b.bookingId||b.bookingId!==body.excludeBookingId)&&b.resourceIds.includes(body.makeupStaffId)&&b.end===candidate.makeupStart))continue;
    result.push({date:body.date,makeupStart:hasMakeup?candidate.makeupStart:null,makeupEnd:hasMakeup?candidate.makeupEnd:null,shootStart:candidate.shootStart,shootEnd:candidate.shootEnd,label:label(candidate,state)});
    if(result.length===3)break;
  }
  return result;
}
export async function scheduleRoute(req,url,state) {
  if(url.pathname==='/api/schedule/resources'&&req.method==='GET') {
    authorize(req,state,['admin'],'Bạn cần đăng nhập để xem lịch nhân sự và phòng.','Chỉ Admin mới được xem lịch phân bổ nhân sự và phòng.');
    const fields=queryFields(url,['date']);const date=url.searchParams.get('date');
    if(!dateValid(date))fields.date='Vui lòng nhập ngày hợp lệ theo định dạng YYYY-MM-DD.';
    if(Object.keys(fields).length)invalid('Ngày tra cứu lịch tài nguyên không hợp lệ.',fields);
    const busySlots=id=>[...state.busyIntervals,...state.assignments].filter(s=>s.date===date&&s.resourceIds.includes(id)).map(s=>({start:s.start,end:s.end,reason:s.reason||`Booking ${s.bookingId}`,bookingId:s.bookingId||null})).sort((a,b)=>a.start.localeCompare(b.start));
    return [200,{date,openingHours:state.settings.openingHours,staff:state.accounts.filter(u=>u.role==='staff').map(({id,name,specialty})=>({id,name,specialty,busySlots:busySlots(id)})),rooms:state.resources.map(({id,name})=>({id,name,busySlots:busySlots(id)}))}];
  }
  if(url.pathname==='/api/schedule/clash-check'&&req.method==='POST') {
    authorize(req,state,['admin'],'Bạn cần đăng nhập để kiểm tra trùng lịch.','Chỉ Admin mới được thực hiện kiểm tra trùng lịch.');
    const body=await readJson(req);const fields=validateSchedule(body,state,[...scheduleKeys,'excludeBookingId']);
    if(Object.keys(fields).length)invalid('Thông tin kiểm tra trùng lịch chưa hợp lệ.',fields);
    const conflicts=conflictsFor(body,state,body.excludeBookingId);
    const value=namedSchedule(body,state);
    const first=conflicts[0];
    const busy=first&&[...state.busyIntervals,...state.assignments].find(b=>b.date===body.date&&b.start===first.busyStart&&b.resourceIds.includes(first.resourceId));
    const summary=first?`Trùng lịch: ${first.resourceName} bận ${first.busyStart}–${first.busyEnd} ngày ${body.date} (${busy.reason||`Booking ${busy.bookingId}`}), nên khung ${body.shootStart} không khả dụng.`:`Không trùng lịch: ${value.makeupStaffId?`${value.makeupStaffName} (${value.makeupStart}–${value.makeupEnd}), `:''}${value.photographerName} và ${value.roomName} (${value.shootStart}–${value.shootEnd}) đều trống. Lịch chỉ được giữ sau khi thanh toán cọc 30% thành công.`;
    return [200,{hasClash:conflicts.length>0,summary,conflicts,suggestedSlots:conflicts.length?suggestedSlots(body,state):[]}];
  }
  return null;
}
