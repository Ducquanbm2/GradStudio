import { authorize, fail, invalid, readJson, idValid, dateValid, queryFields, unknownFields } from './http.mjs';
import { previewFile } from './multipart.mjs';

const statuses=['Chưa thực hiện','Đang thực hiện','Hoàn thành'];
export async function staffRoute(req,url,state) {
  if(url.pathname==='/api/staff/jobs'&&req.method==='GET') {
    const user=authorize(req,state,['staff','admin'],'Bạn cần đăng nhập để xem công việc.','Chỉ nhân sự và Admin được xem công việc.');
    const fields=queryFields(url,['date']);const date=url.searchParams.get('date');
    if(date!==null&&!dateValid(date))fields.date='Ngày phải là ngày hợp lệ theo định dạng YYYY-MM-DD.';
    if(Object.keys(fields).length)invalid('Bộ lọc công việc không hợp lệ.',fields);
    return [200,{jobs:state.jobs.filter(job=>(user.role==='admin'||job.staffId===user.id)&&(date===null||job.date===date)).sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start)||a.id.localeCompare(b.id))}];
  }
  const jobPath=url.pathname.match(/^\/api\/staff\/jobs\/([^/]+)$/);
  if(jobPath&&req.method==='PATCH') {
    const user=authorize(req,state,['staff','admin'],'Bạn cần đăng nhập để cập nhật công việc.','Chỉ nhân sự và Admin được cập nhật công việc.');
    const body=await readJson(req);const fields=unknownFields(body,['status']);
    if(!idValid(jobPath[1]))fields.id='Mã công việc phải gồm 1–40 ký tự chữ, số hoặc dấu gạch ngang.';
    if(!statuses.includes(body.status))fields.status='Chọn Chưa thực hiện, Đang thực hiện hoặc Hoàn thành.';
    if(Object.keys(fields).length)invalid('Trạng thái công việc không hợp lệ.',fields);
    const job=state.jobs.find(item=>item.id===jobPath[1]);
    if(!job)fail(404,'NOT_FOUND','Không tìm thấy công việc.');
    if(user.role==='staff'&&job.staffId!==user.id)fail(403,'FORBIDDEN','Bạn chỉ được cập nhật công việc được giao cho mình.');
    if(['Đã hủy','Hoàn thành'].includes(state.bookings[job.bookingId].status))fail(409,'CONFLICT','Booking đã khóa, không thể cập nhật công việc.');
    const delta=statuses.indexOf(body.status)-statuses.indexOf(job.status);
    if(delta!==0&&delta!==1)fail(409,'CONFLICT','Không thể chuyển ngược hoặc bỏ qua bước của công việc.');
    job.status=body.status;
    return [200,{job}];
  }
  const previewPath=url.pathname.match(/^\/api\/bookings\/([^/]+)\/previews$/);
  if(previewPath&&req.method==='POST') {
    const user=authorize(req,state,['staff','admin'],'Bạn cần đăng nhập để upload ảnh preview.','Chỉ nhân sự và Admin được upload ảnh preview.');
    const id=previewPath[1];
    if(!idValid(id))invalid('Mã booking không hợp lệ.',{id:'Mã booking phải gồm 1–40 ký tự chữ, số hoặc dấu gạch ngang.'});
    const booking=Object.hasOwn(state.bookings,id)?state.bookings[id]:undefined;
    if(!booking)fail(404,'NOT_FOUND','Không tìm thấy booking.');
    if(user.role==='staff'&&!state.jobs.some(job=>job.bookingId===id&&job.staffId===user.id))fail(403,'FORBIDDEN','Bạn chỉ được upload vào booking được phân công.');
    const shot=state.jobs.some(job=>job.bookingId===id&&job.taskType==='shoot'&&job.status==='Hoàn thành');
    if(booking.status!=='Đã đặt lịch'||!['Đã cọc 30%','Đã thanh toán đủ'].includes(booking.paymentStatus)||!shot)fail(409,'CONFLICT','Booking chưa đủ điều kiện upload preview.');
    const file=await previewFile(req);
    const preview={id:`PHOTO-${++state.previewSequence}`,bookingId:id,...file,imageUrl:'/api/mock-assets/preview.svg',uploadedBy:user.id,uploadedAt:new Date().toISOString()};
    state.galleries[id]??=[];state.galleries[id].push(preview);
    return [201,{preview}];
  }
  if(url.pathname==='/api/notifications'&&req.method==='GET') {
    const user=authorize(req,state,['customer'],'Bạn cần đăng nhập để xem nhắc lịch.','Chỉ khách hàng được xem nhắc lịch trong tài khoản.');
    const fields=queryFields(url,['bookingId']);const bookingId=url.searchParams.get('bookingId');
    if(bookingId!==null&&!idValid(bookingId))fields.bookingId='Mã booking phải gồm 1–40 ký tự chữ, số hoặc dấu gạch ngang.';
    if(Object.keys(fields).length)invalid('Bộ lọc nhắc lịch không hợp lệ.',fields);
    return [200,{notifications:state.notifications.filter(item=>item.customerId===user.id&&(bookingId===null||item.bookingId===bookingId)).sort((a,b)=>b.bookingId.localeCompare(a.bookingId)||a.id.localeCompare(b.id))}];
  }
  return null;
}
