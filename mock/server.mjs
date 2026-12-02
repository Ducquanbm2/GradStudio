import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createState } from './data/seed.mjs';
import { ApiError, emptyArrays } from './http.mjs';
import { coreRoute } from './core.mjs';
import { staffRoute } from './staff.mjs';
import { chatRoute } from './chat.mjs';
import { scheduleRoute } from './schedule.mjs';
import { bookingsRoute } from './bookings.mjs';
import { adminRoute } from './admin.mjs';

const previewSvg='<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><rect width="640" height="480" fill="#eff6ff"/><rect x="160" y="100" width="320" height="280" rx="20" fill="#2563eb"/><path d="m220 280 70-80 60 60 40-40 50 80H220" fill="white"/></svg>';
export function createMockServer({mode=process.env.MOCK_MODE||'normal',delayMs,log=console.log}={}) {
  if(!['normal','slow','error','empty'].includes(mode))throw new Error('MOCK_MODE phải là normal, slow, error hoặc empty.');
  const state=createState();
  const wait=delayMs??(mode==='slow'?2000:150);
  const server=http.createServer(async(req,res)=>{
    let pathname='/';
    const send=(status,body,type='application/json; charset=utf-8')=>{
      res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(type.startsWith('application/json')?JSON.stringify(body):body);
      if(!req.readableEnded)req.resume();
      log(`${req.method} ${pathname} ${status}`);
    };
    try {
      const url=new URL(req.url,'http://localhost');pathname=url.pathname;
      if(req.method==='GET'&&pathname==='/api/mock-assets/preview.svg')return send(200,previewSvg,'image/svg+xml');
      if(req.method==='GET'&&pathname==='/api/mock-assets/studio.webp')return send(200,await readFile(new URL('../client/src/assets/studio-still-life.webp',import.meta.url)),'image/webp');
      await new Promise(resolve=>setTimeout(resolve,wait));
      if(mode==='error'&&!(req.method==='POST'&&pathname==='/api/auth/login'))throw new ApiError(500,'INTERNAL_ERROR','Mock đang mô phỏng lỗi hệ thống.');
      const result=await coreRoute(req,url,state)||await staffRoute(req,url,state)||await chatRoute(req,url,state)||await scheduleRoute(req,url,state)||await bookingsRoute(req,url,state)||await adminRoute(req,url,state);
      if(!result)throw new ApiError(404,'NOT_FOUND','Không tìm thấy endpoint.');
      send(result[0],mode==='empty'?emptyArrays(result[1]):result[1]);
    } catch(error) {
      if(error instanceof ApiError)send(error.status,{error:{code:error.code,message:error.message,fields:error.fields}});
      else send(500,{error:{code:'INTERNAL_ERROR',message:'Không thể xử lý yêu cầu.',fields:{}}});
    }
  });
  server.requestTimeout=15000;
  server.headersTimeout=10000;
  return {server,state};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  const port=Number(process.env.PORT||3001);
  if(!Number.isInteger(port)||port<1||port>65535)throw new Error('PORT phải là số nguyên từ 1 đến 65535.');
  const {server}=createMockServer();
  server.on('error',error=>{console.error(`Không khởi động được mock (${error.code||'ERROR'}).`);process.exitCode=1;});
  server.listen(port,()=>console.log(`GradStudio mock listening on ${port}; mode=${process.env.MOCK_MODE||'normal'}`));
}
