import {scheduleSlots} from '../schedule.mjs';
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
  samplePhotos:[{id:'photo-sample-01',serviceId:'graduation',title:'Góc chụp tốt nghiệp tối giản',imageUrl:'/api/mock-assets/studio.webp',alt:'Mũ tốt nghiệp xanh coban và cuộn bằng trên bục trắng tại phòng studio ánh sáng tự nhiên'}],
  reviews:[{id:'rev-01',author:'Khách hàng M.H.',packageName:premium.name,rating:5,comment:'Tư vấn giờ chụp và make-up rõ ràng, chọn ảnh online rất tiện.',date:'2026-10-12'}],
};

export function jobsFor(booking) {
  const common={bookingId:booking.id,customerName:booking.customerName,date:booking.date,location:booking.roomName,status:'Chưa thực hiện'};
  const number=booking.id.slice(3);
  return [
    ...(booking.makeupStaffId?[{...common,id:`JOB-${number}-MAKEUP`,staffId:booking.makeupStaffId,staffName:booking.makeupStaffName,taskType:'makeup',title:'Make-up tốt nghiệp',start:booking.makeupStart,end:booking.makeupEnd}]:[]),
    {...common,id:`JOB-${number}-SHOOT`,staffId:booking.photographerId,staffName:booking.photographerName,taskType:'shoot',title:'Chụp ảnh tốt nghiệp',start:booking.shootStart,end:booking.shootEnd},
  ];
}
export const assignmentsFor=scheduleSlots;
export function reminderFor(booking,leadHours=24) {
  const earliest=booking.makeupStart&&booking.makeupStart<booking.shootStart?booking.makeupStart:booking.shootStart;
  const milestoneAt=`${booking.date}T${earliest}:00+07:00`;
  const local=new Date(Date.parse(milestoneAt)-leadHours*3600000+7*3600000).toISOString().slice(0,19)+'+07:00';
  return {id:`N-${booking.id}-REMINDER`,bookingId:booking.id,customerId:booking.customerId,title:`Nhắc lịch chụp ${booking.id}`,message:`Bạn có lịch ${booking.makeupStaffId?`make-up với ${booking.makeupStaffName} lúc ${booking.makeupStart}, `:''}chụp với ${booking.photographerName} lúc ${booking.shootStart} tại ${booking.roomName}.`,milestoneAt,remindAt:local,emailStatus:'pending',emailSentAt:null,emailError:null};
}
export function createState() {
  const timestamp='2026-10-01T09:00:00+07:00';
  const common={conversationId:null,customerId:'u-linh',customerName:'Linh',packageId:premium.id,packageName:premium.name,shootType:premium.shootType,editedPhotosLimit:premium.editedPhotosLimit,price:1800000,depositAmount:540000,remainingAmount:1260000,makeupStart:'13:00',makeupEnd:'14:00',makeupStaffId:'u-mai',makeupStaffName:'Mai',shootStart:'14:00',shootEnd:'16:00',photographerId:'u-tuan',photographerName:'Tuấn',roomId:'room-b',roomName:'Phòng B',status:'Đã đặt lịch',paymentStatus:'Đã cọc 30%',holdPolicy:catalogue.studio.holdPolicy,finalLink:null,cancelReason:null,createdAt:timestamp,updatedAt:timestamp};
  const bookings={
    'GS-1023':{...common,id:'GS-1023',conversationId:'CONV-1023',date:'2026-10-18'},
    'GS-1022':{...common,id:'GS-1022',date:'2026-10-10',paymentStatus:'Đã thanh toán đủ'},
    'GS-1021':{...common,id:'GS-1021',date:'2026-10-28',makeupStart:null,makeupEnd:null,makeupStaffId:null,makeupStaffName:null,shootStart:'10:00',shootEnd:'12:00'},
  };
  const conversations=[1024,1023].map(n=>({id:`CONV-${n}`,customerId:'u-linh',customerName:'Linh',packageId:premium.id,packageName:premium.name,extraIds:['ext-makeup'],preferredDate:`2026-10-${n===1024?'24':'18'}`,preferredTime:'09:00',status:n===1024?'Chưa trả lời':'Hoàn thành',bookingId:n===1024?null:'GS-1023',proposal:null,lastMessage:'Mình muốn hỏi lịch chụp tốt nghiệp.',updatedAt:timestamp}));
  const galleries=Object.fromEntries(Object.keys(bookings).map(id=>[id,id==='GS-1021'?[]:[1,2].map(n=>({id:`PREV-${id.slice(3)}-0${n}`,bookingId:id,fileName:`gs${id.slice(3)}-preview-0${n}.jpg`,mimeType:'image/jpeg',size:245760,imageUrl:'/api/mock-assets/preview.svg',uploadedBy:'u-tuan',uploadedAt:timestamp}))]));
  return {
    accounts:structuredClone(accounts),catalogue:structuredClone(catalogue),resources:[{id:'room-b',name:'Phòng B',type:'room'}],
    busyIntervals:[{date:'2026-10-24',start:'08:00',end:'12:00',resourceIds:['u-mai'],reason:'Lịch make-up nhóm sáng'}],
    settings:{openingHours:{start:'08:00',end:'20:00'},reminderHoursBefore:24,updatedAt:timestamp},
    bookings,conversations,messages:conversations.map((c,i)=>({id:`MSG-SEED-${i}`,conversationId:c.id,senderId:'u-linh',senderName:'Linh',senderRole:'customer',content:c.lastMessage,createdAt:timestamp})),
    payments:[{id:'PAY-1023-DEP',bookingId:'GS-1023',customerId:'u-linh',packageName:premium.name,type:'deposit',amount:540000,status:'succeeded',checkoutUrl:'/test-payment/PAY-1023-DEP',redirectUrl:'/my-bookings?bookingId=GS-1023',failureReason:null,createdAt:'2026-10-15T10:00:00+07:00',paidAt:'2026-10-15T10:05:00+07:00'}],
    jobs:Object.values(bookings).flatMap(b=>jobsFor(b).map(j=>({...j,status:b.id==='GS-1021'?'Chưa thực hiện':'Hoàn thành'}))),
    assignments:Object.values(bookings).flatMap(assignmentsFor),notifications:Object.values(bookings).map(b=>reminderFor(b)),galleries,
    selections:{'GS-1023':[],'GS-1022':['PREV-1022-01'],'GS-1021':[]},
    previewSequence:0,conversationSequence:1024,bookingSequence:1023,messageSequence:0,proposalSequences:{},adminSequence:0,
  };
}
