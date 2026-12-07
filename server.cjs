const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname;
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost:8787');
 try{
  if(req.method==='GET'&&url.pathname==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(fs.readFileSync(path.join(root,'dashboard.html')));}
  if(req.method==='GET'&&url.pathname==='/samples'){res.setHeader('Content-Type','application/json; charset=utf-8');return res.end(fs.readFileSync(path.join(root,'samples.json')));}
  if(req.method==='POST'&&url.pathname==='/api/pull'){
   // Proxy to n8n webhook for pulling data from Google Sheets
   const r = await fetch((process.env.N8N_BASE_URL||'http://127.0.0.1:5678')+'/webhook/biai-crm-pull',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({}),
      signal:AbortSignal.timeout(150000)
   });
   const text = await r.text();
   res.writeHead(r.status,{'Content-Type':'application/json; charset=utf-8'});
   return res.end(text||JSON.stringify({error:'Empty response from pull workflow.'}));
}
if(req.method==='POST'&&['/api/ai','/api/state'].includes(url.pathname)){
   let body='';for await(const chunk of req){body+=chunk;if(body.length>1000000){res.writeHead(413);return res.end('Too large');}}
   JSON.parse(body);
   const r=await fetch((process.env.N8N_BASE_URL||'http://127.0.0.1:5678')+'/webhook/biai-crm-'+(url.pathname.endsWith('ai')?'ai':'state'),{method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(150000)});
   const text=await r.text();res.writeHead(r.status,{'Content-Type':'application/json; charset=utf-8'});return res.end(text||JSON.stringify({error:'Empty response. Check that the n8n workflow is published.'}));
  }
  res.writeHead(404);res.end('Not found');
 }catch(e){res.writeHead(502,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Local service request failed: '+e.message}));}
});
server.listen(8787,process.env.CRM_HOST||'127.0.0.1',()=>console.log('BIAI CRM dashboard: http://localhost:8787'));
