import { invalid, readBody } from './http.mjs';

export async function previewFile(req) {
  const contentType=req.headers['content-type']||'';
  const match=contentType.match(/^multipart\/form-data;\s*boundary=(?:"([^"\r\n]+)"|([^;\s]+))$/i);
  const boundary=match?.[1]||match?.[2];
  const fileError=message=>invalid('Ảnh preview không hợp lệ.',{file:message});
  if(!boundary||boundary.length>70)fileError('Vui lòng gửi đúng một file ảnh.');
  const buffer=await readBody(req);
  const delimiter=Buffer.from('--'+boundary);
  const nextDelimiter=Buffer.from('\r\n--'+boundary);
  if(!buffer.subarray(0,delimiter.length).equals(delimiter))fileError('Nội dung multipart không hợp lệ.');
  const files=[];const fields={};let position=delimiter.length;
  while(true) {
    if(buffer.subarray(position,position+2).toString()==='--') {
      const rest=buffer.subarray(position+2).toString();
      if(rest!==''&&rest!=='\r\n')fileError('Nội dung multipart không hợp lệ.');
      break;
    }
    if(buffer.subarray(position,position+2).toString()!=='\r\n')fileError('Nội dung multipart không hợp lệ.');
    position+=2;
    const headerEnd=buffer.indexOf('\r\n\r\n',position);
    if(headerEnd<0||headerEnd-position>8192)fileError('Nội dung multipart không hợp lệ.');
    const headers=buffer.subarray(position,headerEnd).toString('utf8');
    const disposition=headers.split('\r\n').find(line=>/^content-disposition:/i.test(line))||'';
    const name=disposition.match(/;\s*name="([^"\r\n]*)"/i)?.[1];
    const filename=disposition.match(/;\s*filename="([^"\r\n]*)"/i)?.[1];
    const mime=headers.split('\r\n').find(line=>/^content-type:/i.test(line))?.split(':').slice(1).join(':').trim()||'';
    const dataStart=headerEnd+4;
    let end=buffer.indexOf(nextDelimiter,dataStart);
    while(end>=0) {
      const suffix=buffer.subarray(end+nextDelimiter.length,end+nextDelimiter.length+2).toString();
      if(suffix==='--'||suffix==='\r\n')break;
      end=buffer.indexOf(nextDelimiter,end+1);
    }
    if(end<0||name===undefined)fileError('Nội dung multipart không hợp lệ.');
    if(name!=='file')fields[name]='Trường không được hỗ trợ.';
    else files.push({fileName:filename,mimeType:mime,size:end-dataStart});
    position=end+nextDelimiter.length;
  }
  if(Object.keys(fields).length)invalid('Ảnh preview không hợp lệ.',fields);
  if(files.length!==1||files[0].fileName===undefined)fileError('Vui lòng gửi đúng một file ảnh.');
  const file=files[0];
  if(file.fileName.length<1||file.fileName.length>100||/[\/\\\x00-\x1f\x7f]/.test(file.fileName))fileError('Tên file ảnh không hợp lệ.');
  const extension=file.fileName.match(/\.([^.]+)$/)?.[1].toLowerCase();
  if(!((['jpg','jpeg'].includes(extension)&&file.mimeType==='image/jpeg')||(extension==='png'&&file.mimeType==='image/png')))fileError('Chỉ chấp nhận ảnh JPEG hoặc PNG với MIME và phần mở rộng tương ứng.');
  if(file.size===0)fileError('File ảnh không được rỗng.');
  if(file.size>5242880)fileError('Dung lượng ảnh không được vượt quá 5 MiB (5242880 byte).');
  return file;
}
