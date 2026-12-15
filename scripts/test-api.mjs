import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID, randomBytes } from 'node:crypto';
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const temp=await mkdtemp(join(tmpdir(),'scoobyshop-test-'));
const password=randomBytes(24).toString('hex');
const base='http://localhost:5099';
const dotnet=process.env.DOTNET_EXE||'dotnet';
let output='',passed=0,connection;
const server=spawn(dotnet,[resolve(root,'backend/ScoobyShop.Api/bin/Debug/net10.0/ScoobyShop.Api.dll')],{
 cwd:resolve(root,'backend/ScoobyShop.Api'),windowsHide:true,
 env:{...process.env,ASPNETCORE_ENVIRONMENT:'Development',ASPNETCORE_URLS:base,ConnectionStrings__Shop:'Data Source='+join(temp,'test.db'),Seed__AdminEmail:'staff@example.test',Seed__AdminPassword:password,Jwt__Key:randomBytes(48).toString('hex')}
});
server.stdout.on('data',d=>{output+=d;});server.stderr.on('data',d=>{output+=d;});
server.on('error',e=>{output+=e.message;});
function check(name,condition){assert.ok(condition,name);passed++;console.log('PASS '+name);}
async function api(path,{token,body,method='GET',status=200}={}){
 const response=await fetch(base+'/api'+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body instanceof FormData?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body)});
 assert.equal(response.status,status,method+' '+path+' — '+await response.clone().text());
 return response.headers.get('content-type')?.includes('json')?response.json():response;
}
try{
 let ready=false;
 for(let i=0;i<100;i++){try{if((await fetch(base+'/health')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}
 if(!ready)throw new Error('API não iniciou: '+output.slice(-3500));
 await api('/pets',{status:401});check('API privada exige login',true);
 const register=async(email)=>api('/auth/register',{method:'POST',body:{name:'Tutor de teste',email,password,petName:'Scooby'}});
 await register('one@example.test');await register('two@example.test');
 await api('/auth/register',{method:'POST',body:{name:'Teste',email:'one@example.test',password,petName:'Pet'},status:409});
 check('Cadastro e e-mail único',true);
 await api('/auth/login',{method:'POST',body:{email:'one@example.test',password:'wrong'},status:401});
 const login=async(email)=>(await api('/auth/login',{method:'POST',body:{email,password}})).token;
 const one=await login('one@example.test'),two=await login('two@example.test'),staff=await login('staff@example.test');
 const pets=await api('/pets',{token:one}),otherPets=await api('/pets',{token:two});
 check('Pets isolados por tutor',pets.length===1&&pets[0].id!==otherPets[0].id);
 const services=await api('/servicos'),slots=await api('/horarios',{token:one});
 const payload={petId:pets[0].id,serviceId:services[1].id,scheduledAt:slots[0]};
 await api('/atendimentos',{token:two,method:'POST',body:payload,status:400});
 const booked=await api('/atendimentos',{token:one,method:'POST',body:payload}),id=booked.id;
 await api('/atendimentos',{token:one,method:'POST',body:payload,status:409});
 check('Reserva exclusiva e propriedade do pet',true);
 await api('/atendimentos/'+id,{token:two,status:404});
 await api('/atendimentos/'+id+'/etapa',{token:one,method:'PUT',body:{stage:1,notes:'',version:0},status:403});
 check('Tutor não acessa outro atendimento nem altera etapas',true);
 const list=await api('/atendimentos',{token:one});
 check('Datas com fuso UTC e senha não serializada',list[0].scheduledAt.endsWith('Z')&&!JSON.stringify(list).includes('passwordHash'));
 connection=new HubConnectionBuilder().withUrl(base+'/hubs/atendimentos',{accessTokenFactory:()=>one}).configureLogging(LogLevel.None).build();
 await connection.start();await connection.invoke('Watch',id);
 let eventReceived=false;connection.on('Updated',()=>eventReceived=true);
 await api('/atendimentos/'+id+'/etapa',{token:staff,method:'PUT',body:{stage:2,notes:'',version:0},status:409});
 await api('/atendimentos/'+id+'/etapa',{token:staff,method:'PUT',body:{stage:1,notes:'Chegou bem',version:0}});
 for(let i=0;i<30&&!eventReceived;i++)await new Promise(r=>setTimeout(r,100));
 check('Atualização entregue pelo SignalR',eventReceived);
 await api('/atendimentos/'+id+'/etapa',{token:staff,method:'PUT',body:{stage:2,notes:'',version:0},status:409});
 check('Etapas sequenciais e controle de concorrência',true);
 await api('/atendimentos/'+id+'/mensagens',{token:one,method:'POST',body:{text:'Como está?'}});
 await api('/atendimentos/'+id+'/mensagens',{token:two,method:'POST',body:{text:'Intrusão'},status:404});
 check('Mensagem persistida',(await api('/atendimentos/'+id,{token:one})).messages.length===1);
 const upload=new FormData();upload.append('file',new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j2n0AAAAASUVORK5CYII=','base64')],{type:'image/png'}),'pet.png');
 const photo=await api('/atendimentos/'+id+'/fotos',{token:staff,method:'POST',body:upload});
 await api('/atendimentos/'+id+'/fotos/'+photo.id,{token:two,status:404});
 check('Foto autorizada',(await api('/atendimentos/'+id+'/fotos/'+photo.id,{token:one})).headers.get('content-type')==='image/png');
 check('Álbum ZIP',(await api('/atendimentos/'+id+'/album',{token:one})).headers.get('content-type')==='application/zip');
 await api('/atendimentos/'+id+'/retirada',{token:one,method:'POST',status:409});
 for(let stage=2;stage<=7;stage++)await api('/atendimentos/'+id+'/etapa',{token:staff,method:'PUT',body:{stage,notes:'Tudo bem',version:stage-1}});
 await api('/atendimentos/'+id+'/retirada',{token:one,method:'POST'});
 await api('/atendimentos/'+id+'/avaliacao',{token:one,method:'POST',body:{rating:5}});
 await api('/atendimentos/'+id+'/avaliacao',{token:one,method:'POST',body:{rating:4},status:409});
 check('Retirada e avaliação única após conclusão',true);
 const products=await api('/produtos'),product=products[0];
 const orderBody={requestId:randomUUID(),items:[{name:product.name,quantity:2,priceCents:1}]};
 const order=await api('/pedidos',{token:one,method:'POST',body:orderBody});
 check('Preço calculado no servidor',order.totalCents===product.priceCents*2);
 check('Pedido idempotente',(await api('/pedidos',{token:one,method:'POST',body:orderBody})).id===order.id);
 check('Estoque baixado uma vez',(await api('/produtos'))[0].stock===product.stock-2);
 check('Pedidos isolados',(await api('/pedidos',{token:two})).length===0);
 await api('/pedidos',{token:one,method:'POST',body:{requestId:randomUUID(),items:[{name:product.name,quantity:99}]},status:409});
 await api('/pedidos',{token:one,method:'POST',body:{requestId:randomUUID(),items:[{name:product.name,quantity:-1}]},status:400});
 check('Estoque e quantidade inválida bloqueados',true);
 const nextSlots=await api('/horarios',{token:one});
 const second=await api('/atendimentos',{token:one,method:'POST',body:{...payload,scheduledAt:nextSlots[0]}});
 await api('/atendimentos/'+second.id+'/horario',{token:one,method:'PUT',body:{scheduledAt:nextSlots[1],version:0}});
 await api('/atendimentos/'+second.id+'/cancelamento',{token:one,method:'POST',body:{version:1}});
 await api('/atendimentos/'+second.id+'/etapa',{token:staff,method:'PUT',body:{stage:1,notes:'',version:2},status:409});
 check('Cancelamento libera agenda e bloqueia etapas',(await api('/horarios',{token:one})).includes(nextSlots[1]));
 await api('/auth/forgot-password',{method:'POST',body:{email:'one@example.test'},status:503});
 await api('/auth/reset-password',{method:'POST',body:{token:'invalid',password},status:400});
 await api('/auth/password',{token:one,method:'PUT',body:{currentPassword:password,password:password+'new'}});
 await api('/pets',{token:one,status:401});
 check('Troca de senha invalida token anterior',true);
 console.log(passed+' verificações concluídas.');
}finally{
 await connection?.stop();
 server.kill();await new Promise(r=>server.exitCode!==null?r():server.once('exit',r));
 if(dirname(temp)===resolve(tmpdir())&&temp.startsWith(join(tmpdir(),'scoobyshop-test-')))await rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
