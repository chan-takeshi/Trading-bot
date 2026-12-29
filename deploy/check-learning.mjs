// Run against a staged Google worker only. No account database or Google credentials needed.
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const worker=(await import(pathToFileURL(process.argv[2]))).default;
const sqlite=new DatabaseSync(":memory:");
sqlite.exec("CREATE TABLE accounts(owner TEXT PRIMARY KEY NOT NULL); CREATE TABLE risk_profiles(owner TEXT PRIMARY KEY,risk TEXT); INSERT INTO accounts VALUES('existing');");
sqlite.exec(readFileSync(new URL("./0007_learning.sql",import.meta.url),"utf8"));
const DB={prepare(sql,args=[]){
  const stmt=sqlite.prepare(sql);
  return {bind:(...values)=>DB.prepare(sql,values),first:()=>stmt.get(...args)??null,
    run:()=>({meta:{changes:stmt.run(...args).changes}}),all:()=>({results:stmt.all(...args)})};
}};
async function request(user,path="",data,scope,status=200,origin="https://example.test"){
  const headers={"Content-Type":"application/json",origin};
  if(user) headers["oai-authenticated-user-id"]=user;
  if(scope) headers["X-Signal-Desk-Scope"]=scope;
  const res=await worker.fetch(new Request("https://example.test/api/account"+path,
    {method:data?"POST":"GET",body:JSON.stringify(data),headers}),{DB});
  assert.equal(res.status,status,path+" returned "+res.status);
  return res.json();
}
const blank={experience:null,goal:null}, learning={experience:"new",goal:"desks"};
const first=await request("user1"), second=await request("existing");
assert.deepEqual(second.learning,blank);
await request(null,"/learning",{learning},first.scope,401);
await request("user1","/learning",{learning},first.scope,403);
await request("user1","/register",{learning,owner:"existing"},first.scope,400);
await request("user1","/register",{learning},first.scope,403,"https://elsewhere.test");
assert.deepEqual((await request("user1","/register",{learning},first.scope)).learning,learning);
await request("user1","/learning",{learning},second.scope,409);
await request("user1","/learning",{learning:{...learning,goal:"other"}},first.scope,400);
await request("user1","/learning",{learning:{...learning,notes:"extra"}},first.scope,400);
assert.deepEqual((await request("existing")).learning,blank);
await request("user1","",{risk:"default"},first.scope);
assert.deepEqual((await request("user1")).learning,learning);
await request("user1","/learning",{learning:blank},first.scope);
const result=await request("user1");
assert.deepEqual(result.learning,blank);
assert.equal(result.profile.risk,"default");
console.log("Learning preferences passed on an isolated database");
