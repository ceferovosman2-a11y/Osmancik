const http=require('http'),fs=require('fs'),{WebSocketServer}=require('ws');
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(fs.readFileSync(__dirname+'/index.html'))});
const wss=new WebSocketServer({server:srv}),rooms={};let nid=1;
const out=(R,m,ex)=>R.cl.forEach(c=>{if(c!==ex&&c.readyState===1)c.send(JSON.stringify(m))});
const list=R=>out(R,{t:'list',p:[...R.cl].map(c=>({id:c.id,name:c.name}))});
const adm=R=>{const a=[...R.cl];return a.find(c=>c.name==='Osman')||a[0]};
const setSt=(R,n)=>{if(n<=R.st)return;R.st=n;out(R,{t:'st',n})};
wss.on('connection',ws=>{ws.id=nid++;
 ws.on('message',d=>{let m;try{m=JSON.parse(d)}catch{return}
  if(m.t==='join'){ws.room=String(m.room).slice(0,16);ws.name=String(m.name).slice(0,12);
   const R=rooms[ws.room]=rooms[ws.room]||{st:0,go:false,hid:new Set(),picked:[],cl:new Set()};
   ws.send(JSON.stringify({t:'hello',id:ws.id,st:R.st,go:R.go,picked:R.picked}));
   R.cl.add(ws);list(R);return}
  const R=rooms[ws.room];if(!R)return;
  if(m.t==='pos')out(R,{t:'pos',id:ws.id,x:m.x,z:m.z,r:m.r},ws);
  else if(m.t==='say')out(R,{t:'say',w:ws.name,x:String(m.x).slice(0,80)},ws);
  else if(m.t==='rel')out(R,{t:'rel',w:ws.name,k:String(m.k),r:m.r|0,c:m.c|0},ws);
  else if(m.t==='start'&&!R.go&&adm(R)===ws){R.go=true;out(R,{t:'go'})}
  else if(m.t==='table')setSt(R,1);
  else if(m.t==='pick'&&R.st===1&&[0,1,2].includes(m.i)&&!R.picked.includes(m.i)){R.picked.push(m.i);out(R,{t:'pick',i:m.i});if(R.picked.length>=3)setSt(R,2)}
  else if(m.t==='hide'&&R.st===2){R.hid.add(ws.id);if(R.hid.size>=R.cl.size)setSt(R,3)}});
 ws.on('close',()=>{const R=rooms[ws.room];if(!R)return;R.cl.delete(ws);R.hid.delete(ws.id);
  if(!R.cl.size)delete rooms[ws.room];else{list(R);if(R.st===2&&R.hid.size>=R.cl.size)setSt(R,3)}})});
srv.listen(process.env.PORT||3000);
