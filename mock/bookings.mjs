import {authorize,fail,invalid,idValid,queryFields,readJson,unknownFields} from './http.mjs';
import {conversationById} from './chat.mjs';
import {conflictsFor,namedSchedule,scheduleKeys,validateSchedule} from './schedule.mjs';
import {assignmentsFor,jobsFor,reminderFor} from './data/seed.mjs';
const statuses=['Chờ cọc 30%','Đã đặt lịch','Hoàn thành','Đã hủy'];
const now=()=>new Date().toISOString();
const compact=b=>({id:b.id,status:b.status,paymentStatus:b.paymentStatus,finalLink:b.finalLink,updatedAt:b.updatedAt});
export function bookingById(id,state,missingMessage) {
  if(!idValid(id))invalid('Mã booking không hợp lệ.',{id:'Mã booking phải gồm 1–40 ký tự chữ, số hoặc dấu gạch ngang.'});
  const booking=Object.hasOwn(state.bookings,id)?state.bookings[id]:undefined;
  if(!booking)fail(404,'NOT_FOUND',missingMessage||`Không tìm thấy booking ${id}.`);
  return booking;
}
function checkOwner(booking,user,state) {
  if(user.role==='customer'&&booking.customerId!==user.id)fail(403,'FORBIDDEN','Bạn chỉ được truy cập booking của mình.');
  if(user.role==='staff'&&!state.jobs.some(j=>j.bookingId===booking.id&&j.staffId===user.id))fail(403,'FORBIDDEN','Bạn chỉ được truy cập booking được phân công.');
}
const canReceive=b=>b.status==='Đã đặt lịch'&&b.paymentStatus==='Đã thanh toán đủ'&&Boolean(b.finalLink);
export async function bookingsRoute(req,url,state) {
  const match=url.pathname.match(/^\/api\/bookings(?:\/([^/]+)(?:\/(gallery)(\/selection)?|\/(final-link|receive))?)?$/);
  if(!match)return null;
  const [,id,gallery,selection,action]=match;
  const method=req.method;
  if(!id&&method==='GET') {
    const user=authorize(req,state,['customer','admin'],'Bạn cần đăng nhập để xem danh sách booking.','Chỉ khách hàng và Admin được xem danh sách booking.');
    const fields=queryFields(url,['status']);const status=url.searchParams.get('status');
    if(status!==null&&!statuses.includes(status))fields.status='Trạng thái phải là Chờ cọc 30%, Đã đặt lịch, Hoàn thành hoặc Đã hủy.';
    if(Object.keys(fields).length)invalid('Tham số lọc booking không hợp lệ.',fields);
    return [200,{bookings:Object.values(state.bookings).filter(b=>(user.role==='admin'||b.customerId===user.id)&&(status===null||b.status===status)).sort((a,b)=>b.id.localeCompare(a.id))}];
  }
  if(!id&&method==='POST') {
    authorize(req,state,['admin'],'Bạn cần đăng nhập để tạo booking.','Chỉ Admin mới được tạo booking từ hội thoại.');
    const body=await readJson(req);const fields=unknownFields(body,['conversationId']);
    if(!idValid(body.conversationId))fields.conversationId='Vui lòng chọn hội thoại đã chốt lịch.';
    if(Object.keys(fields).length)invalid('Thông tin tạo booking chưa hợp lệ.',fields);
    const c=conversationById(body.conversationId,state);
    if(c.bookingId)fail(409,'CONFLICT',`Hội thoại ${c.id} đã được tạo booking ${c.bookingId} trước đó.`);
    if(c.status!=='Đã chốt lịch'||c.proposal?.status!=='accepted')fail(409,'CONFLICT','Không thể tạo booking vì khách hàng chưa đồng ý khung giờ đề xuất trong hội thoại.');
    const conflicts=conflictsFor(c.proposal,state);
    if(conflicts.length)fail(409,'SCHEDULE_CLASH','Không thể tạo booking vì khung giờ vừa bị trùng tài nguyên.');
    const pkg=state.catalogue.packages.find(p=>p.id===c.packageId);
    const booking={id:`GS-${++state.bookingSequence}`,conversationId:c.id,customerId:c.customerId,customerName:c.customerName,packageId:pkg.id,packageName:pkg.name,shootType:pkg.shootType,editedPhotosLimit:pkg.editedPhotosLimit,price:pkg.price,depositAmount:pkg.depositAmount,remainingAmount:pkg.remainingAmount,...namedSchedule(c.proposal,state),status:'Chờ cọc 30%',paymentStatus:'Chờ cọc 30%',holdPolicy:state.catalogue.studio.holdPolicy,finalLink:null,cancelReason:null,createdAt:now(),updatedAt:now()};
    state.bookings[booking.id]=booking;c.bookingId=booking.id;c.updatedAt=now();state.galleries[booking.id]=[];state.selections[booking.id]=[];
    return [201,{booking}];
  }
  if(!id)return null;
  const permitted=gallery?(selection?method==='PUT':method==='GET'):action==='final-link'?method==='PATCH':action==='receive'?method==='POST':['GET','PATCH'].includes(method);
  if(!permitted)return null;
  const roles=selection||action==='receive'?['customer']:method==='PATCH'?['admin']:['customer','staff','admin'];
  const denied=selection?'Chỉ khách hàng sở hữu booking mới được chọn ảnh chỉnh sửa.':action==='receive'?'Chỉ khách hàng sở hữu booking mới được xác nhận nhận ảnh.':action==='final-link'?'Chỉ Admin mới được gắn link file ảnh hoàn chỉnh.':'Bạn không có quyền thực hiện thao tác booking này.';
  const user=authorize(req,state,roles,'Bạn cần đăng nhập để xem booking.',denied);
  const booking=bookingById(id,state,gallery?`Không tìm thấy gallery cho booking ${id}.`:undefined);checkOwner(booking,user,state);
  if(method==='GET'&&!gallery)return [200,{booking}];
  if(method==='GET')return [200,{bookingId:id,status:booking.status,paymentStatus:booking.paymentStatus,editedPhotosLimit:booking.editedPhotosLimit,previews:state.galleries[id]||[],selectedPhotoIds:state.selections[id]||[],finalLink:booking.finalLink,canReceive:canReceive(booking)}];
  const body=await readJson(req);
  if(selection) {
    const fields=unknownFields(body,['selectedPhotoIds']);const ids=body.selectedPhotoIds;
    if(!Array.isArray(ids)||ids.length<1)fields.selectedPhotoIds='Vui lòng chọn ít nhất 1 ảnh preview.';
    else if(ids.length>booking.editedPhotosLimit)fields.selectedPhotoIds=`Chỉ được chọn tối đa ${booking.editedPhotosLimit} ảnh.`;
    else if(new Set(ids).size!==ids.length||ids.some(id=>!state.galleries[booking.id]?.some(p=>p.id===id)))fields.selectedPhotoIds='Mỗi ảnh phải thuộc gallery của booking và chỉ được chọn một lần.';
    if(Object.keys(fields).length)invalid('Danh sách ảnh chọn chưa hợp lệ.',fields);
    state.selections[id]=[...ids];
    return [200,{bookingId:id,editedPhotosLimit:booking.editedPhotosLimit,selectedPhotoIds:ids,selectedCount:ids.length}];
  }
  if(action==='final-link') {
    const fields=unknownFields(body,['finalLink']);let valid=false;
    if(typeof body.finalLink==='string'&&body.finalLink.length>=10&&body.finalLink.length<=500&&/^https?:\/\//.test(body.finalLink))try{valid=Boolean(new URL(body.finalLink).hostname);}catch{}
    if(!valid)fields.finalLink='Vui lòng nhập URL hợp lệ bắt đầu bằng https:// hoặc http://.';
    if(Object.keys(fields).length)invalid('Đường dẫn ảnh hoàn chỉnh không hợp lệ.',fields);
    booking.finalLink=body.finalLink;booking.updatedAt=now();return [200,{booking:compact(booking)}];
  }
  if(action==='receive') {
    const fields=unknownFields(body,[]);if(Object.keys(fields).length)invalid('Dữ liệu nhận ảnh chưa hợp lệ.',fields);
    if(!canReceive(booking))fail(409,'CONFLICT',`Booking ${id} cần thanh toán đủ 70% còn lại và có link ảnh hoàn chỉnh trước khi nhận ảnh.`);
    booking.status='Hoàn thành';booking.updatedAt=now();
    const c=state.conversations.find(c=>c.bookingId===id);if(c){c.status='Hoàn thành';c.updatedAt=now();}
    return [200,{booking:compact(booking)}];
  }
  const allowed=body.action==='cancel'?['action','cancelReason']:['action',...scheduleKeys];
  const fields=body.action==='reschedule'?validateSchedule(body,state,allowed):unknownFields(body,allowed);
  if(!['reschedule','cancel'].includes(body.action))fields.action='Thao tác phải là reschedule hoặc cancel.';
  if(body.action==='cancel'&&(typeof body.cancelReason!=='string'||body.cancelReason.trim().length<5||body.cancelReason.trim().length>300))fields.cancelReason='Vui lòng nhập lý do hủy tối thiểu 5 ký tự.';
  if(Object.keys(fields).length)invalid('Thông tin cập nhật booking chưa hợp lệ.',fields);
  if(['Hoàn thành','Đã hủy'].includes(booking.status))fail(409,'CONFLICT','Booking đã khóa, không thể chỉnh sửa.');
  if(body.action==='cancel') {
    booking.status='Đã hủy';booking.cancelReason=body.cancelReason.trim();
    state.assignments=state.assignments.filter(a=>a.bookingId!==id);
    state.jobs=state.jobs.filter(j=>j.bookingId!==id);
    state.notifications=state.notifications.filter(n=>n.bookingId!==id||n.emailStatus!=='pending');
  } else {
    const conflicts=conflictsFor(body,state,id);
    if(conflicts.length)fail(409,'SCHEDULE_CLASH',`Không thể đổi lịch vì trùng tài nguyên: ${conflicts.map(c=>`${c.resourceName} bận ${c.busyStart}–${c.busyEnd} ngày ${body.date}`).join('; ')}.`);
    Object.assign(booking,namedSchedule(body,state));
    const oldJobs=state.jobs.filter(j=>j.bookingId===id);
    state.assignments=state.assignments.filter(a=>a.bookingId!==id);state.jobs=state.jobs.filter(j=>j.bookingId!==id);
    if(booking.status==='Đã đặt lịch') {
      state.assignments.push(...assignmentsFor(booking));
      state.jobs.push(...jobsFor(booking).map(j=>({...j,status:oldJobs.find(old=>old.id===j.id&&old.staffId===j.staffId)?.status||j.status})));
    }
    for(const n of state.notifications.filter(n=>n.bookingId===id&&n.emailStatus==='pending'))Object.assign(n,reminderFor(booking,state.settings.reminderHoursBefore));
  }
  booking.updatedAt=now();return [200,{booking}];
}
