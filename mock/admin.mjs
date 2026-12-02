import {authorize,fail,invalid,readJson,unknownFields} from './http.mjs';
import {timeValid} from './schedule.mjs';
import {reminderFor} from './data/seed.mjs';
const now=()=>new Date().toISOString();
const accountView=u=>({id:u.id,name:u.name,email:u.email,role:u.role,createdAt:u.createdAt||'2026-10-01T09:00:00+07:00'});
export async function adminRoute(req,url,state) {
  if(url.pathname==='/api/admin/accounts'&&['GET','POST'].includes(req.method)) {
    authorize(req,state,['superadmin'],'Bạn cần đăng nhập để xem danh sách tài khoản Admin.',req.method==='GET'?'Chỉ Superadmin mới có quyền quản lý tài khoản Admin.':'Chỉ Superadmin mới được tạo tài khoản Admin mới.');
    if(req.method==='GET')return [200,{accounts:state.accounts.filter(u=>u.role==='admin').map(accountView)}];
    const body=await readJson(req);const fields=unknownFields(body,['name','email','password']);
    if(typeof body.name!=='string'||body.name.trim().length<2||body.name.trim().length>80)fields.name='Tên hiển thị phải từ 2 đến 80 ký tự.';
    if(typeof body.email!=='string'||body.email.length<5||body.email.length>120||!/^\S+@\S+\.\S+$/.test(body.email))fields.email='Email không đúng định dạng.';
    if(typeof body.password!=='string'||body.password.length<6||body.password.length>100)fields.password='Mật khẩu phải có ít nhất 6 ký tự.';
    if(Object.keys(fields).length)invalid('Thông tin tài khoản Admin chưa hợp lệ.',fields);
    const email=body.email.toLowerCase();
    if(state.accounts.some(u=>u.email.toLowerCase()===email))fail(409,'CONFLICT',`Email ${email} đã tồn tại trong hệ thống.`);
    const account={id:`u-admin-${++state.adminSequence}`,name:body.name.trim(),email,password:body.password,role:'admin',specialty:null,createdAt:now()};
    state.accounts.push(account);return [201,{account:accountView(account)}];
  }
  if(url.pathname==='/api/admin/settings'&&['GET','PUT'].includes(req.method)) {
    const write=req.method==='PUT';
    authorize(req,state,write?['superadmin']:['admin','superadmin'],'Bạn cần đăng nhập để xem cấu hình hệ thống.',write?'Chỉ Superadmin mới được thay đổi cấu hình hệ thống.':'Chỉ Admin hoặc Superadmin mới được xem cấu hình hệ thống.');
    if(!write)return [200,{settings:state.settings}];
    const body=await readJson(req);const fields=unknownFields(body,['openingHours','reminderHoursBefore']);
    const hours=body.openingHours;
    if(!hours||typeof hours!=='object'||Array.isArray(hours)||Object.keys(unknownFields(hours,['start','end'])).length||!timeValid(hours.start)||!timeValid(hours.end))fields.openingHours='Vui lòng nhập giờ mở cửa và đóng cửa hợp lệ (HH:mm).';
    else if(hours.start>=hours.end)fields.openingHours='Giờ đóng cửa phải sau giờ mở cửa.';
    if(!Number.isInteger(body.reminderHoursBefore)||body.reminderHoursBefore<1||body.reminderHoursBefore>168)fields.reminderHoursBefore='Thời gian nhắc lịch phải là số nguyên từ 1 đến 168 giờ.';
    if(Object.keys(fields).length)invalid('Cấu hình hệ thống chưa hợp lệ.',fields);
    state.settings={openingHours:{start:hours.start,end:hours.end},reminderHoursBefore:body.reminderHoursBefore,updatedAt:now()};
    for(const reminder of state.notifications.filter(n=>n.emailStatus==='pending'))Object.assign(reminder,reminderFor(state.bookings[reminder.bookingId],body.reminderHoursBefore));
    return [200,{settings:state.settings}];
  }
  return null;
}
