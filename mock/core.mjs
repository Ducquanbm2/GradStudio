import { authorize, fail, invalid, publicUser, readJson, queryFields, unknownFields, idValid } from './http.mjs';
import { jobsFor, assignmentsFor, reminderFor } from './data/seed.mjs';

export async function coreRoute(req,url,state) {
  const path=url.pathname;
  if(path==='/api/auth/login'&&req.method==='POST') {
    const body=await readJson(req);
    const fields=unknownFields(body,['email','password']);
    if(typeof body.email!=='string'||body.email.length<5||body.email.length>120||!/^\S+@\S+\.\S+$/.test(body.email))fields.email='Email không đúng định dạng.';
    if(typeof body.password!=='string'||body.password.length<6||body.password.length>100)fields.password='Vui lòng nhập mật khẩu (tối thiểu 6 ký tự).';
    if(Object.keys(fields).length)invalid('Thông tin đăng nhập chưa hợp lệ.',fields);
    const account=state.accounts.find(user=>user.email===body.email&&user.password===body.password);
    if(!account)fail(401,'INVALID_CREDENTIALS','Email hoặc mật khẩu không chính xác.');
    return [200,{token:`token-${account.id}`,user:publicUser(account)}];
  }
  if(path==='/api/auth/me'&&req.method==='GET') {
    const user=authorize(req,state,null,'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.');
    return [200,{user:publicUser(user)}];
  }
  if(path==='/api/auth/logout'&&req.method==='POST') {
    authorize(req,state,null,'Bạn cần đăng nhập để thực hiện thao tác này.');
    await readJson(req);
    return [200,{ok:true,message:'Đã đăng xuất thành công.'}];
  }
  if(path==='/api/catalogue'&&req.method==='GET') {
    const fields=queryFields(url,['serviceId']);
    const filter=url.searchParams.get('serviceId');
    if(filter!==null&&!/^[a-z0-9-]{1,40}$/.test(filter))fields.serviceId='Mã nhóm dịch vụ chỉ được chứa chữ thường, số và dấu gạch ngang.';
    if(Object.keys(fields).length)invalid('Tham số lọc dịch vụ không hợp lệ.',fields);
    const catalogue=structuredClone(state.catalogue);
    if(filter!==null)for(const key of ['packages','samplePhotos'])catalogue[key]=catalogue[key].filter(item=>item.serviceId===filter);
    return [200,catalogue];
  }
  const pkg=path.match(/^\/api\/packages\/([^/]+)$/);
  if(pkg&&req.method==='GET') {
    if(!/^[a-z0-9-]{1,50}$/.test(pkg[1]))invalid('Mã gói chụp không hợp lệ.',{id:'Mã gói phải gồm 1–50 ký tự chữ thường, số hoặc dấu gạch ngang.'});
    const value=state.catalogue.packages.find(item=>item.id===pkg[1]);
    if(!value)fail(404,'NOT_FOUND','Không tìm thấy gói chụp được yêu cầu.');
    return [200,{package:value}];
  }
  if(path==='/api/payments'&&req.method==='GET') {
    const user=authorize(req,state,['customer','admin'],'Bạn cần đăng nhập để xem lịch sử thanh toán.','Tài khoản nhân sự không có quyền truy cập danh sách thanh toán.');
    const fields=queryFields(url,['bookingId','status']);
    const bookingId=url.searchParams.get('bookingId');const status=url.searchParams.get('status');
    if(bookingId!==null&&!idValid(bookingId,20))fields.bookingId='Mã booking phải gồm 1–20 ký tự chữ, số hoặc dấu gạch ngang.';
    if(status!==null&&!['pending','succeeded','failed'].includes(status))fields.status='Trạng thái phải là pending, succeeded hoặc failed.';
    if(Object.keys(fields).length)invalid('Tham số lọc giao dịch không hợp lệ.',fields);
    return [200,{payments:state.payments.filter(payment=>(user.role==='admin'||payment.customerId===user.id)&&(bookingId===null||payment.bookingId===bookingId)&&(status===null||payment.status===status))}];
  }
  if(path==='/api/payments'&&req.method==='POST') {
    const user=authorize(req,state,['customer'],'Bạn cần đăng nhập để thanh toán.','Chỉ khách hàng mới được khởi tạo giao dịch thanh toán.');
    const body=await readJson(req);const fields=unknownFields(body,['bookingId','type']);
    if(!idValid(body.bookingId,20))fields.bookingId='Vui lòng chọn mã booking cần thanh toán.';
    if(!['deposit','remaining'].includes(body.type))fields.type='Loại thanh toán phải là deposit hoặc remaining.';
    if(Object.keys(fields).length)invalid('Thông tin khởi tạo thanh toán chưa hợp lệ.',fields);
    const booking=Object.hasOwn(state.bookings,body.bookingId)?state.bookings[body.bookingId]:undefined;
    if(!booking)fail(404,'NOT_FOUND',`Không tìm thấy booking ${body.bookingId}.`);
    if(booking.customerId!==user.id)fail(403,'FORBIDDEN','Bạn chỉ được thanh toán booking của mình.');
    if(body.type==='deposit'&&booking.status!=='Chờ cọc 30%')fail(409,'CONFLICT',`Booking ${booking.id} đã thanh toán cọc 30%, không thể tạo lại giao dịch cọc.`);
    if(body.type==='remaining'&&(booking.status!=='Đã đặt lịch'||booking.paymentStatus!=='Đã cọc 30%'))fail(409,'CONFLICT','Booking không ở trạng thái thanh toán phần còn lại.');
    let payment=state.payments.find(item=>item.bookingId===booking.id&&item.type===body.type&&item.status==='pending');
    if(!payment) {
      const prefix=`PAY-${booking.id.slice(3)}-${body.type==='deposit'?'DEP':'REM'}`;
      const previous=state.payments.filter(item=>item.bookingId===booking.id&&item.type===body.type).length;
      const id=previous?`${prefix}-${previous+1}`:prefix;
      payment={id,bookingId:booking.id,customerId:user.id,packageName:booking.packageName,type:body.type,amount:body.type==='deposit'?booking.depositAmount:booking.remainingAmount,status:'pending',checkoutUrl:`/test-payment/${id}`,redirectUrl:body.type==='deposit'?`/my-bookings?bookingId=${booking.id}`:`/bookings/${booking.id}/gallery`,failureReason:null,createdAt:new Date().toISOString(),paidAt:null};
      state.payments.push(payment);
    }
    return [201,{payment}];
  }
  const paymentPath=path.match(/^\/api\/payments\/([^/]+)(\/confirm)?$/);
  if(paymentPath&&((!paymentPath[2]&&req.method==='GET')||(paymentPath[2]&&req.method==='POST'))) {
    const confirm=Boolean(paymentPath[2]);
    const user=authorize(req,state,confirm?['customer']:['customer','admin'],'Bạn cần đăng nhập để xem thanh toán.','Bạn không có quyền thực hiện thao tác thanh toán này.');
    if(!idValid(paymentPath[1]))invalid('Mã giao dịch không hợp lệ.',{id:'Mã giao dịch phải gồm 1–40 ký tự chữ, số hoặc dấu gạch ngang.'});
    // Validate confirmation before state checks, as demonstrated by the 400 example after success.
    let body;
    if(confirm) {
      body=await readJson(req);const fields=unknownFields(body,['outcome','failureReason']);
      if(!['success','failed'].includes(body.outcome))fields.outcome='Giá trị outcome phải là success hoặc failed.';
      if(body.failureReason!==undefined&&(typeof body.failureReason!=='string'||body.failureReason.length>200))fields.failureReason='Lý do thất bại không được vượt quá 200 ký tự.';
      if(Object.keys(fields).length)invalid('Kết quả xác nhận thanh toán không hợp lệ.',fields);
    }
    const payment=state.payments.find(item=>item.id===paymentPath[1]);
    if(!payment)fail(404,'NOT_FOUND','Không tìm thấy phiên thanh toán hoặc giao dịch chưa được khởi tạo.');
    if(user.role!=='admin'&&payment.customerId!==user.id)fail(403,'FORBIDDEN','Bạn chỉ được xem thanh toán của mình.');
    const booking=state.bookings[payment.bookingId];
    if(!confirm) {
      const {id,packageName,status,paymentStatus,price,depositAmount,remainingAmount}=booking;
      return [200,{payment,booking:{id,packageName,status,paymentStatus,price,depositAmount,remainingAmount}}];
    }
    if(payment.status!=='pending')fail(409,'CONFLICT','Giao dịch thanh toán này đã được xử lý trước đó.');
    const payable=payment.type==='deposit'?booking.status==='Chờ cọc 30%'&&booking.paymentStatus==='Chờ cọc 30%':booking.status==='Đã đặt lịch'&&booking.paymentStatus==='Đã cọc 30%';
    if(!payable)fail(409,'CONFLICT','Booking không còn ở trạng thái cho phép thanh toán giao dịch này.');
    if(body.outcome==='success'&&payment.type==='deposit') {
      const proposed=assignmentsFor(booking);
      const occupied=[...state.assignments,...state.busyIntervals];
      const conflict=proposed.some(slot=>occupied.some(other=>other.bookingId!==booking.id&&other.date===slot.date&&other.start<slot.end&&slot.start<other.end&&slot.resourceIds.some(id=>other.resourceIds.includes(id))));
      if(conflict)fail(409,'CONFLICT','Tài nguyên đã bị chiếm; booking chưa được xác nhận.');
      booking.status='Đã đặt lịch';booking.paymentStatus='Đã cọc 30%';
      state.assignments.push(...proposed);
      state.jobs.push(...jobsFor(booking));
      state.notifications.push(reminderFor(booking,state.settings.reminderHoursBefore));
    } else if(body.outcome==='success')booking.paymentStatus='Đã thanh toán đủ';
    payment.status=body.outcome==='success'?'succeeded':'failed';
    payment.failureReason=body.outcome==='failed'?(body.failureReason||'Giao dịch thất bại tại cổng thanh toán thử nghiệm.'):null;
    payment.paidAt=body.outcome==='success'?new Date().toISOString():null;
    return [200,{payment,booking:{id:booking.id,status:booking.status,paymentStatus:booking.paymentStatus},redirectUrl:payment.redirectUrl}];
  }
  return null;
}
