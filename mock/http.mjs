export class ApiError extends Error {
  constructor(status,code,message,fields={}) {super(message);this.status=status;this.code=code;this.fields=fields;}
}
export const fail=(status,code,message,fields={})=>{throw new ApiError(status,code,message,fields);};
export const invalid=(message,fields)=>fail(400,'VALIDATION_ERROR',message,fields);
export const idValid=(value,max=40)=>typeof value==='string'&&new RegExp(`^[A-Za-z0-9-]{1,${max}}$`).test(value);
export const dateValid=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
export function publicUser(account) {
  const {password,createdAt,...user}=account;
  return user;
}
export function authorize(req,state,roles,missingMessage,forbiddenMessage) {
  const header=req.headers.authorization;
  const account=state.accounts.find(user=>header===`Bearer token-${user.id}`);
  if(!account)fail(401,'UNAUTHORIZED',missingMessage);
  if(roles&&!roles.includes(account.role))fail(403,'FORBIDDEN',forbiddenMessage);
  return account;
}
export async function readBody(req,limit=6*1024*1024,field='file') {
  const chunks=[];let total=0;let tooLarge=false;
  for await(const chunk of req) {
    total+=chunk.length;
    if(total>limit) {tooLarge=true;chunks.length=0;}
    else if(!tooLarge)chunks.push(chunk);
  }
  if(tooLarge)invalid('Dữ liệu gửi lên quá lớn.',{[field]:field==='file'?'Dung lượng ảnh không được vượt quá 5 MiB (5242880 byte).':'Nội dung JSON quá lớn.'});
  return Buffer.concat(chunks);
}
export async function readJson(req) {
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))invalid('Dữ liệu gửi lên không hợp lệ.',{body:'Vui lòng gửi JSON với Content-Type application/json.'});
  let body;
  try {body=JSON.parse((await readBody(req,65536,'body')).toString('utf8'));}
  catch(error) {if(error instanceof ApiError)throw error;invalid('Dữ liệu gửi lên không hợp lệ.',{body:'Nội dung JSON không hợp lệ.'});}
  if(!body||Array.isArray(body)||typeof body!=='object')invalid('Dữ liệu gửi lên không hợp lệ.',{body:'Body phải là một JSON object.'});
  return body;
}
export function queryFields(url,allowed) {
  const fields=Object.create(null);
  for(const key of new Set(url.searchParams.keys())) {
    if(!allowed.includes(key))fields[key]='Tham số không được hỗ trợ.';
    else if(url.searchParams.getAll(key).length!==1)fields[key]='Chỉ được gửi tham số này một lần.';
  }
  return fields;
}
export function unknownFields(body,allowed) {
  return Object.fromEntries(Object.keys(body).filter(key=>!allowed.includes(key)).map(key=>[key,'Trường không được hỗ trợ.']));
}
export function emptyArrays(value) {
  if(Array.isArray(value))return [];
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,emptyArrays(item)]));
  return value;
}
