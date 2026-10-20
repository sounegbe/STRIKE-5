import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {Readable} from 'node:stream';
import {roomAPI} from '../worker/api.js';
const root=path.resolve('dist');fs.mkdirSync('.sites-runtime',{recursive:true});
const sqlite=new DatabaseSync('.sites-runtime/rooms.sqlite');
if(!sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='rooms'").get())sqlite.exec(fs.readFileSync('drizzle/0000_rooms.sql','utf8'));
const env={DB:{prepare(sql){return {bind(...args){return {async first(){return sqlite.prepare(sql).get(...args);},async run(){return {meta:{changes:sqlite.prepare(sql).run(...args).changes}};}};}};}}};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.txt':'text/plain'};
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://'+req.headers.host);
 if(url.pathname.startsWith('/api/rooms/')){const request=new Request(url,{method:req.method,headers:req.headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Readable.toWeb(req),duplex:'half'})});const response=await roomAPI(request,env);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;}
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
 const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
 if(!file.startsWith(root+path.sep)||file.includes(path.sep+'.')||file.startsWith(path.join(root,'server')+path.sep)){res.writeHead(404);res.end();return;}
 const stat=fs.statSync(file,{throwIfNoEntry:false});if(!stat?.isFile()){res.writeHead(404);res.end('Not found');return;}
 res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);
 }catch{res.writeHead(500);res.end('Local server error.');}});
const port=Number(process.env.PORT||4173),host=process.env.HOST||'0.0.0.0';server.listen(port,host,()=>console.log(`Local online test: http://localhost:${port}/online.html (trusted LAN only; no ChatGPT authentication)`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>{sqlite.close();process.exit(0);}));
