import {authorize,fail,invalid,idValid,dateValid,queryFields,readJson,unknownFields} from './http.mjs';
import {conflictsFor,namedSchedule,scheduleKeys,timeValid,validateSchedule} from './schedule.mjs';
const statuses=['Chưa trả lời','Đang tư vấn','Đã chốt lịch','Hoàn thành'];
const now=()=>new Date().toISOString();
const trimmed=(value,min,max)=>typeof value==='string'&&value.trim().length>=min&&value.trim().length<=max;
export function conversationById(id,state) {
  if(!idValid(id))invalid('Mã hội thoại không hợp lệ.',{id:'Mã hội thoại phải gồm 1–40 ký tự chữ, số hoặc dấu gạch ngang.'});
  const value=state.conversations.find(c=>c.id===id);
  if(!value)fail(404,'NOT_FOUND',`Không tìm thấy hội thoại ${id}.`);
  return value;
}
function addMessage(conversation,user,content,state) {
  const message={id:`MSG-${++state.messageSequence}`,conversationId:conversation.id,senderId:user.id,senderName:user.name,senderRole:user.role,content,createdAt:now()};
  state.messages.push(message);conversation.lastMessage=content;conversation.updatedAt=message.createdAt;
  if(user.role==='admin'&&conversation.status==='Chưa trả lời')conversation.status='Đang tư vấn';
  return message;
}
function summary(c){return {id:c.id,status:c.status,lastMessage:c.lastMessage,updatedAt:c.updatedAt};}
export async function chatRoute(req,url,state) {
  const match=url.pathname.match(/^\/api\/conversations(?:\/([^/]+)(?:\/(messages|proposal)(\/respond)?)?)?$/);
  if(!match)return null;
  const [,id,action,respond]=match;
  if(respond&&action!=='proposal')return null;
  const list=!id;
  if(!(req.method==='GET'&&!action||req.method==='POST'&&(list||action)))return null;
  const roles=list&&req.method==='POST'||respond?['customer']:action==='proposal'?['admin']:['customer','admin'];
  const user=authorize(req,state,roles,'Bạn cần đăng nhập để xem danh sách hội thoại.',respond?'Chỉ khách hàng mới được phản hồi đề xuất.':action==='proposal'?'Chỉ Admin mới được gửi đề xuất khung giờ.':list&&req.method==='POST'?'Chỉ khách hàng mới được gửi Booking Request mới.':'Tài khoản nhân sự không có quyền truy cập hộp thư tư vấn.');
  if(list&&req.method==='GET') {
    const fields=queryFields(url,['status']);const status=url.searchParams.get('status');
    if(status!==null&&!statuses.includes(status))fields.status='Trạng thái phải là Chưa trả lời, Đang tư vấn, Đã chốt lịch hoặc Hoàn thành.';
    if(Object.keys(fields).length)invalid('Tham số lọc hội thoại không hợp lệ.',fields);
    return [200,{conversations:state.conversations.filter(c=>(user.role==='admin'||c.customerId===user.id)&&(status===null||c.status===status)).sort((a,b)=>b.id.localeCompare(a.id))}];
  }
  if(list) {
    const body=await readJson(req);const fields=unknownFields(body,['packageId','preferredDate','preferredTime','extraIds','message']);
    const pkg=state.catalogue.packages.find(p=>p.id===body.packageId);
    if(!pkg)fields.packageId='Vui lòng chọn gói chụp.';
    if(!dateValid(body.preferredDate))fields.preferredDate='Ngày mong muốn không hợp lệ (YYYY-MM-DD).';
    if(!timeValid(body.preferredTime))fields.preferredTime='Giờ mong muốn không hợp lệ (HH:mm).';
    if(!trimmed(body.message,5,1000))fields.message=typeof body.message==='string'&&body.message.trim().length>1000?'Tin nhắn tối đa 1000 ký tự.':'Tin nhắn cần có ít nhất 5 ký tự.';
    if(body.extraIds!==undefined&&(!Array.isArray(body.extraIds)||body.extraIds.some(id=>!state.catalogue.extras.some(e=>e.id===id))||new Set(body.extraIds).size!==body.extraIds.length))fields.extraIds='Danh sách dịch vụ bổ sung không hợp lệ.';
    if(Object.keys(fields).length)invalid('Thông tin yêu cầu đặt lịch chưa hợp lệ.',fields);
    const conversation={id:`CONV-${++state.conversationSequence}`,customerId:user.id,customerName:user.name,packageId:pkg.id,packageName:pkg.name,extraIds:body.extraIds||[],preferredDate:body.preferredDate,preferredTime:body.preferredTime,status:'Chưa trả lời',bookingId:null,proposal:null,lastMessage:body.message.trim(),updatedAt:now()};
    state.conversations.push(conversation);
    const message=addMessage(conversation,user,body.message.trim(),state);
    return [201,{conversation,messages:[message]}];
  }
  const conversation=conversationById(id,state);
  if(user.role==='customer'&&conversation.customerId!==user.id)fail(403,'FORBIDDEN','Bạn chỉ được truy cập hội thoại của mình.');
  if(req.method==='GET')return [200,{conversation,messages:state.messages.filter(m=>m.conversationId===id)}];
  const body=await readJson(req);
  if(action==='messages') {
    const fields=unknownFields(body,['content']);
    if(!trimmed(body.content,1,1000))fields.content='Vui lòng nhập nội dung tin nhắn (1–1000 ký tự).';
    if(Object.keys(fields).length)invalid('Nội dung tin nhắn không hợp lệ.',fields);
    const message=addMessage(conversation,user,body.content.trim(),state);
    return [201,{message,conversation:summary(conversation)}];
  }
  const fields=respond?unknownFields(body,['decision','note']):validateSchedule(body,state,[...scheduleKeys,'note']);
  if(body.note!==undefined&&!trimmed(body.note,0,500))fields.note='Ghi chú tối đa 500 ký tự.';
  if(respond&&!['accepted','rejected'].includes(body.decision))fields.decision='Giá trị decision phải là accepted hoặc rejected.';
  if(Object.keys(fields).length)invalid(respond?'Phản hồi đề xuất không hợp lệ.':'Thông tin đề xuất chưa hợp lệ.',fields);
  if(conversation.bookingId||conversation.status==='Hoàn thành')fail(409,'CONFLICT','Hội thoại đã có booking hoặc đã hoàn thành.');
  if(respond) {
    if(!conversation.proposal||conversation.proposal.status!=='pending')fail(409,'CONFLICT','Đề xuất khung giờ này đã được phản hồi trước đó.');
    Object.assign(conversation.proposal,{status:body.decision,customerNote:body.note?.trim()??null,respondedAt:now()});
    conversation.status=body.decision==='accepted'?'Đã chốt lịch':'Đang tư vấn';
  } else {
    const conflicts=conflictsFor(body,state);
    if(conflicts.length)fail(409,'SCHEDULE_CLASH',`Khung giờ đề xuất bị trùng lịch: ${conflicts.map(c=>`${c.resourceName} bận ${c.busyStart}–${c.busyEnd} ngày ${body.date}`).join('; ')}.`);
    const sequence=(state.proposalSequences[id]||0)+1;state.proposalSequences[id]=sequence;
    conversation.proposal={id:`PROP-${id.slice(5)}-${String(sequence).padStart(2,'0')}`,...namedSchedule(body,state),note:body.note?.trim()||'',status:'pending',customerNote:null,proposedAt:now(),respondedAt:null};
    conversation.status='Đang tư vấn';
  }
  const message=addMessage(conversation,user,respond?(body.note?.trim()||`Khách ${body.decision==='accepted'?'đồng ý':'từ chối'} khung giờ đề xuất.`):(body.note?.trim()||`Đề xuất chụp ${body.date} ${body.shootStart}–${body.shootEnd}. Lịch chỉ được giữ sau khi cọc 30% thành công.`),state);
  return [200,{conversation:{id:conversation.id,status:conversation.status,proposal:conversation.proposal,updatedAt:conversation.updatedAt},message}];
}
