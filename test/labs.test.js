// Run with: node test/labs.test.js
// Solves every guided lab by typing its own hints, on the engine the page uses.
const assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
for(const name of ['ios','routing','forwarding','services','simulator','labs'])vm.runInThisContext(fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8'),name+'.js');
const {simulator,deviceConsole,blankNetwork,labKit,labs}=vm.runInThisContext('({simulator,deviceConsole,blankNetwork,labKit,labs})');
const open=lab=>{
 const net=blankNetwork(lab.title),world=simulator(()=>net);
 lab.build(world);return {net,world,kit:labKit(world),cli:deviceConsole(world)};
};
const type=({world,cli},id,lines)=>{
 cli.open(world.node(id));
 for(const line of world.node(id).t===2?lines:['enable','configure terminal',...lines]){
 const reply=cli.run(line);assert.ok(!/^%/.test(reply||''),line+': '+reply);
 }
};
for(const lab of labs){
 const session=open(lab),{kit}=session,left=()=>lab.goals.findIndex(g=>!g.done(kit));
 assert.notEqual(left(),-1,lab.title+' starts unsolved');
 for(let tries=0;left()>=0;tries++){
 assert.ok(tries<lab.goals.length*3,lab.title+' is stuck on: '+lab.goals[left()]?.text);
 const [id,...lines]=lab.goals[left()].hint(kit);type(session,id,lines);
 }
}
// Lab 1 ends with the two teams apart
const s=open(labs[0]);
type(s,2,['vlan 10','vlan 20','int range fa0/1-2','sw ac vl 10','int f0/3','sw ac vl 20']);
assert.ok(s.kit.pings(3,4));assert.ok(!s.kit.pings(3,5));
// A trunk or a deleted VLAN undoes an access goal
type(s,2,['int f0/1','sw mo tr']);assert.ok(!labs[0].goals[2].done(s.kit));
type(s,2,['int f0/1','sw ac vl 10','no vlan 10']);assert.ok(!labs[0].goals[2].done(s.kit));
// Lab 3 starts split and ends routed, and a trunk that drops a VLAN breaks it again
const r=open(labs[2]),goals=()=>labs[2].goals.map(g=>g.done(r.kit)).join();
assert.ok(r.kit.pings(3,4));assert.ok(!r.kit.pings(3,5));assert.equal(goals(),'false,false,false,false');
type(r,1,['int g0/0.10','enc dot 10','ip add 192.168.10.1 255.255.255.0','int g0/0.20','enc dot 20','ip add 192.168.20.1 255.255.255.0']);
assert.ok(!r.kit.pings(3,5));
type(r,2,['int g0/1','sw mo tr']);assert.equal(goals(),'true,true,true,true');
type(r,2,['int g0/1','sw tr al vl 10']);assert.equal(goals(),'false,true,true,false');
type(r,labs[2].goals[0].hint(r.kit)[0],labs[2].goals[0].hint(r.kit).slice(1));assert.equal(goals(),'true,true,true,true');
type(r,1,['int g0/0','shut']);assert.equal(goals(),'true,false,false,false');
// The console leaves a port when it leaves interface mode
s.cli.open(s.world.node(2));for(const line of ['en','conf t','int f0/1'])s.cli.run(line);
assert.equal(s.cli.port.name,'Fa0/1');assert.equal(s.cli.prompt(),'SW1(config-if)#');
s.cli.run('exit');assert.equal(s.cli.port,null);assert.equal(s.cli.prompt(),'SW1(config)#');
console.log('labs: all checks passed');
