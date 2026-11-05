const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname;
const webhookPaths = new Map([
  ['/api/ai', 'biai-crm-ai'],
  ['/api/state', 'biai-crm-state'],
  ['/api/sync', 'biai-crm-sheets-sync'],
]);
let syncRunning = false;
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost:8787');
 try{
  if(req.method==='GET'&&url.pathname==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(fs.readFileSync(path.join(root,'dashboard.html')));}
  if(req.method==='GET'&&url.pathname==='/samples'){res.setHeader('Content-Type','application/json; charset=utf-8');return res.end(fs.readFileSync(path.join(root,'samples.json')));}
  const webhookPath = webhookPaths.get(url.pathname);
  if(req.method==='POST'&&webhookPath){
   let body='';for await(const chunk of req){body+=chunk;if(body.length>1000000){res.writeHead(413);return res.end('Too large');}}
   const payload = JSON.parse(body);
   const isSync = url.pathname === '/api/sync';
   if (isSync && (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '') || payload?.action !== 'sync')) {
    res.writeHead(400, {'Content-Type':'application/json'});
    return res.end(JSON.stringify({error:'Expected a Google Sheets sync request.'}));
   }
   if (isSync && syncRunning) {
    res.writeHead(409, {'Content-Type':'application/json'});
    return res.end(JSON.stringify({error:'Google Sheets sync is already running.'}));
   }
   if (isSync) syncRunning = true;
   try {
    const r=await fetch((process.env.N8N_BASE_URL||'http://127.0.0.1:5678')+'/webhook/'+webhookPath,{method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(150000)});
    const responseText=await r.text();
    res.writeHead(r.status,{'Content-Type':'application/json; charset=utf-8'});
    return res.end(responseText||JSON.stringify({error:'Empty response. Check that the n8n workflow is published.'}));
   } finally {
    if (isSync) syncRunning = false;
   }
  }
  res.writeHead(404);res.end('Not found');
 }catch(e){res.writeHead(502,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Local service request failed: '+e.message}));}
});
server.listen(8787,process.env.CRM_HOST||'127.0.0.1',()=>console.log('BIAI CRM dashboard: http://localhost:8787'));
