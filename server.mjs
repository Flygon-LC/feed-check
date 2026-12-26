import http from 'node:http';
import fs from 'node:fs';
const types = {'/':'text/html; charset=utf-8','/app.mjs':'text/javascript','/audit.mjs':'text/javascript','/style.css':'text/css','/sample.csv':'text/csv','/mark.svg':'image/svg+xml'};
const server = http.createServer((req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'; connect-src 'none'");
 const key=req.url.split('?')[0];
 if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
 if(key==='/health')return res.writeHead(200,{'Content-Type':'application/json'}).end('{"ok":true}');
 if(!Object.hasOwn(types,key))return res.writeHead(404).end('Page not found');
 res.writeHead(200,{'Content-Type':types[key],'Cache-Control':'no-cache'});
 fs.createReadStream(new URL('./public'+(key==='/'?'/index.html':key),import.meta.url)).pipe(res);
});
server.listen(Number(process.env.PORT||8080),'0.0.0.0');
process.on('SIGTERM',()=>server.close());
