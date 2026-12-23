// Run with: node test/ios.test.js
const assert=require('node:assert'),{ios,iosGrammar,vlanList,vlanText,portNamed}=require('../ios.js');
const text=(raw,level='exec',kind='r')=>{const r=ios.expand(raw,level,kind);return r.error||r.text};
// Abbreviations
assert.equal(text('sh ip int br'),'show ip interface brief');
assert.equal(text('conf t'),'configure terminal');
assert.equal(text('en',''),'enable');
assert.equal(text('wr'),'write');
assert.equal(text('copy run start'),'copy running-config startup-config');
assert.equal(text('int g0/1','config'),'interface g0/1');
assert.equal(text('no shut','port'),'no shutdown');
assert.equal(text('sw ac vl 10','port','s'),'switchport access vlan 10');
assert.equal(text('sw tr al vl add 20','port','s'),'switchport trunk allowed vlan add 20');
assert.equal(text('do sh ip ro','port'),'do show ip route');
// Global commands work inside interface mode, and free text keeps its case
assert.equal(text('router os 1','port'),'router ospf 1');
assert.equal(text('desc Uplink to HQ','port'),'description Uplink to HQ');
assert.equal(text('banner motd #Keep out#','config'),'banner motd #Keep out#');
// Errors
assert.match(text('co'),/Ambiguous/);
assert.match(text('show ip'),/Incomplete/);
assert.equal(text('bogus command'),'bogus command');
// Every documented command expands to itself in its own mode
const levels={u:'',e:'exec',c:'config',i:'port',v:'vlan',o:'router',d:'dhcp',a:'acl'};
for(const g of iosGrammar)for(const m of g.modes)for(const k of g.kinds)assert.equal(text(g.text,levels[m],k),g.text,g.text);
// Completion and help
assert.equal(ios.complete('sh','exec','r'),'show ');
assert.equal(ios.complete('show ip os','exec','r'),'show ip ospf ');
assert.equal(ios.complete('co','exec','r'),undefined);
assert.match(ios.help('show ip ','exec','r'),/route/);
assert.doesNotMatch(ios.help('show ','exec','s'),/arp/);
// Filters
const run='hostname R1\ninterface Gi0/0\n no shutdown\ninterface Gi0/1\n shutdown';
assert.equal(ios.filter(run,'section gi0/1'),'interface Gi0/1\n shutdown');
assert.equal(ios.filter(run,'i hostname'),'hostname R1');
// VLAN lists and port names
assert.deepEqual(vlanList('10,20-22'),[10,20,21,22]);
assert.equal(vlanList('0'),undefined);
assert.equal(vlanText([10,20,21,22]),'10,20-22');
assert.equal(portNamed({ports:[{name:'Gi0/0'}]},'GigabitEthernet 0/0').name,'Gi0/0');
console.log('ios: all checks passed');
