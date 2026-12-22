function applicationTrace(engine,src,protocol,target,valid){
 const events=[];
 const fail=error=>({events,error});
 let host=target.trim().toLowerCase().replace(/^http:\/\//,'').replace(/\/$/,'');
 if(!host)return fail('Enter a hostname or IPv4 address.');
 let ip=host;
 if(protocol==='dns'||!valid(host)){
   if(!valid(src.dns))return fail('Set a DNS server on '+src.name+' first.');
   const dns=engine.trace(src,src.dns,'dns',host);
   events.push(...dns.events);
   if(dns.error)return fail(dns.error);
   ip=dns.answer;
   if(!ip)return fail('NXDOMAIN · '+host);
   if(protocol==='dns')return {events,message:host+' → '+ip};
 }
 const web=engine.trace(src,ip,'http',host);
 events.push(...web.events);
 if(web.error)return fail(web.error);
 return {events,message:'HTTP 200 OK · '+host,page:web.answer};
}
