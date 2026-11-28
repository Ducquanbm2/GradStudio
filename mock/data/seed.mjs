// Public demo fixtures only. No real accounts, credentials or personal photos.
const names = {linh:'Linh',thao:'Thảo',mai:'Mai',tuan:'Tuấn',superadmin:'Quản trị viên cấp cao'};
const roles = {linh:'customer',thao:'admin',mai:'staff',tuan:'staff',superadmin:'superadmin'};
export const accounts = Object.entries(names).map(([key,name]) => ({
  id:`u-${key}`,name,email:`${key}@gradstudio.test`,password:`${key}-demo`,role:roles[key],
  specialty:key==='mai'?'Make-up':key==='tuan'?'Chụp ảnh':null,
}));

const premium = {
  id:'pkg-grad-premium',serviceId:'graduation',name:'Gói Tốt nghiệp Premium',shootType:'Tốt nghiệp cá nhân',
  durationHours:2,editedPhotosLimit:30,price:1800000,depositRate:30,depositAmount:540000,remainingAmount:1260000,
  description:'Gói chụp tốt nghiệp cá nhân trong 2 giờ, hỗ trợ make-up và chọn tối đa 30 ảnh chỉnh sửa.',
  includes:['Chụp ảnh 2 giờ','Make-up trước buổi chụp','30 ảnh chỉnh sửa'],
};
export const catalogue = {
  studio:{name:'GradStudio',tagline:'Studio chụp ảnh tốt nghiệp, kỷ yếu và chân dung chuyên nghiệp.',address:'Phòng B · 128 Nguyễn Văn Cừ, Q.5, TP.HCM',openingHours:'08:00–20:00',holdPolicy:'Lịch được giữ sau khi thanh toán cọc 30% thành công và hệ thống kiểm tra lại tài nguyên.'},
  services:[
    {id:'class',name:'Kỷ yếu lớp',startingPrice:350000,unit:'/người',description:'Một bộ ảnh chung để cả lớp lưu lại những năm tháng bên nhau.'},
    {id:'graduation',name:'Tốt nghiệp',startingPrice:1800000,unit:'/gói',description:'Ảnh tốt nghiệp cá nhân với lịch make-up và buổi chụp rõ ràng.'},
    {id:'portrait',name:'Chân dung/CV',startingPrice:690000,unit:'/gói',description:'Ảnh chân dung dùng cho CV, hồ sơ nghề nghiệp hoặc portfolio.'},
  ],
  packages:[premium],
  extras:[{id:'ext-makeup',name:'Make-up chuyên nghiệp',price:350000,unit:'/lần',description:'Trang điểm và làm tóc trước buổi chụp 60 phút.'}],
  samplePhotos:[{id:'photo-sample-01',serviceId:'graduation',title:'Góc chụp tốt nghiệp tối giản',imageUrl:'/mock-assets/studio.webp',alt:'Mũ tốt nghiệp xanh coban và cuộn bằng trên bục trắng tại phòng studio ánh sáng tự nhiên'}],
  reviews:[{id:'rev-01',author:'Khách hàng M.H.',packageName:premium.name,rating:5,comment:'Tư vấn giờ chụp và make-up rõ ràng, chọn ảnh online rất tiện.',date:'2026-10-12'}],
};

export function jobsFor(bookingId, date) {
  const number=bookingId.slice(3);
  const common={bookingId,customerName:'Linh',date,location:'Phòng B'};
  return [
    {...common,id:`JOB-${number}-MAKEUP`,staffId:'u-mai',staffName:'Mai',taskType:'makeup',title:'Make-up tốt nghiệp',start:'13:00',end:'14:00',status:'Chưa thực hiện'},
    {...common,id:`JOB-${number}-SHOOT`,staffId:'u-tuan',staffName:'Tuấn',taskType:'shoot',title:'Chụp ảnh tốt nghiệp',start:'14:00',end:'16:00',status:'Chưa thực hiện'},
  ];
}
export function assignmentsFor(booking) {
  return [
    {bookingId:booking.id,date:booking.date,start:'13:00',end:'14:00',resourceIds:['u-mai']},
    {bookingId:booking.id,date:booking.date,start:'14:00',end:'16:00',resourceIds:['u-tuan','room-b']},
  ];
}
export function reminderFor(booking, leadHours=24) {
  const milestoneAt=`${booking.date}T13:00:00+07:00`;
  const remindAt=new Date(Date.parse(milestoneAt)-leadHours*3600000);
  // Render the fixture in the same +07:00 offset as its schedule.
  const local=new Date(remindAt.getTime()+7*3600000).toISOString().slice(0,19)+'+07:00';
  return {id:`N-${booking.id}-REMINDER`,bookingId:booking.id,customerId:booking.customerId,title:`Nhắc lịch chụp ${booking.id}`,message:'Bạn có lịch make-up với Mai lúc 13:00, chụp với Tuấn lúc 14:00 tại Phòng B.',milestoneAt,remindAt:local,emailStatus:'pending',emailSentAt:null,emailError:null};
}
export function createState() {
  const common={customerId:'u-linh',packageName:premium.name,price:1800000,depositAmount:540000,remainingAmount:1260000};
  const old={...common,id:'GS-1023',date:'2026-10-23',status:'Đã đặt lịch',paymentStatus:'Đã cọc 30%'};
  const current={...common,id:'GS-1024',date:'2026-10-24',status:'Chờ cọc 30%',paymentStatus:'Chờ cọc 30%'};
  return {
    accounts:structuredClone(accounts),catalogue:structuredClone(catalogue),
    resources:[{id:'room-b',name:'Phòng B',type:'room'}],
    busyIntervals:[{date:'2026-10-24',start:'08:00',end:'12:00',resourceIds:['u-mai'],reason:'Mai đã có lịch make-up.'}],
    settings:{openingHours:'08:00–20:00',reminderLeadHours:24},
    bookings:{'GS-1023':old,'GS-1024':current},
    payments:[{id:'PAY-1023-DEP',bookingId:'GS-1023',customerId:'u-linh',packageName:premium.name,type:'deposit',amount:540000,status:'succeeded',checkoutUrl:'/test-payment/PAY-1023-DEP',redirectUrl:'/my-bookings?bookingId=GS-1023',failureReason:null,createdAt:'2026-10-20T10:00:00+07:00',paidAt:'2026-10-20T10:05:00+07:00'}],
    jobs:jobsFor('GS-1023','2026-10-23').map(job=>({...job,status:'Hoàn thành'})),
    assignments:assignmentsFor(old),notifications:[reminderFor(old)],
    galleries:{'GS-1023':[{id:'PHOTO-1023-01',bookingId:'GS-1023',fileName:'seed-preview.png',mimeType:'image/png',size:1024,imageUrl:'/mock-assets/preview.svg',uploadedBy:'u-tuan',uploadedAt:'2026-10-23T16:30:00+07:00'}],'GS-1024':[]},
    previewSequence:0,
  };
}
