import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../server/app.js';

test('yönetici rolü kayıttan alınamaz, admin girişinde kullanıcı reddedilir',async t=>{
 const {app,db}=createApp(':memory:');const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));t.after(()=>{server.close();db.close();});
 const base=`http://127.0.0.1:${server.address().port}/api`;const credentials={name:'Yönetici Test',email:'admin-test@example.com',password:'AdminParola123!'};
 let response=await fetch(base+'/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...credentials,role:'admin'})});assert.equal(response.status,201);let data=await response.json();assert.equal(data.user.role,'user');
 response=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...credentials,admin:true})});assert.equal(response.status,403);
 db.prepare("UPDATE users SET role='admin' WHERE email=?").run(credentials.email);
 response=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...credentials,admin:true})});assert.equal(response.status,200);data=await response.json();assert.equal(data.user.role,'admin');
 response=await fetch(base+'/auth/me',{headers:{Cookie:response.headers.get('set-cookie').split(';')[0]}});data=await response.json();assert.equal(data.user.role,'admin');assert.ok(!JSON.stringify(data).includes('passwordHash'));
});
