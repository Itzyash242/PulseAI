/* Backend adapter: talks to api.php (REST + streamed Server-Sent Events) */
var token="";try{token=localStorage.getItem("pa_token")||""}catch(e){}
function hdr(){return {"Content-Type":"application/json","X-Auth-Token":token}}
async function req(path,method,body){
 var r=await fetch("api.php?r="+encodeURIComponent(path.replace(/^\//,"")),{method:method||"GET",headers:hdr(),body:body?JSON.stringify(body):undefined});
 var d={};try{d=await r.json()}catch(e){}
 if(!r.ok){var er=new Error(d.error||"Request failed");er.status=r.status;throw er}
 return d}
var B={
 setToken:function(t){token=t;try{localStorage.setItem("pa_token",t)}catch(e){}},
 signup:function(n,e,p){return req("/auth/signup","POST",{name:n,email:e,password:p})},
 login:function(e,p){return req("/auth/login","POST",{email:e,password:p})},
 me:async function(){if(!token)return null;try{return (await req("/me")).user}catch(e){return null}},
 updateMe:async function(p){return (await req("/me","PATCH",p)).user},
 getChats:async function(){return (await req("/chats")).chats},
 putChats:function(c){return req("/chats","PUT",{chats:c}).catch(function(){})},
 deleteMe:function(){return req("/me","DELETE")},
 logout:function(){token="";try{localStorage.removeItem("pa_token")}catch(e){}},
 stream:function(hist,on,mode){
  return fetch("api.php?r=chat",{method:"POST",headers:hdr(),body:JSON.stringify({messages:hist,mode:mode})}).then(function(r){
   if(r.status===401){var e=new Error("Please log in again.");e.auth=true;throw e}
   if(!r.ok||!r.body)throw new Error("Cannot reach the server. Please try again.");
   var rd=r.body.getReader(),dec=new TextDecoder(),buf="",t="";
   function pump(){return rd.read().then(function(x){
    if(x.done)return t;
    buf+=dec.decode(x.value,{stream:true});var parts=buf.split("\n\n");buf=parts.pop();
    for(var i=0;i<parts.length;i++){var l=parts[i].replace(/^data: ?/,"");if(!l)continue;var j;try{j=JSON.parse(l)}catch(e){continue}
     if(j.error)throw new Error(j.error);if(j.t){t+=j.t;on(t)}}
    return pump()})}
   return pump()})}
};
var $=function(i){return document.getElementById(i)};
function esc(t){return t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}
function cleanSvg(s){var d=new DOMParser().parseFromString("<body>"+s,"text/html"),v=d.body.querySelector("svg");if(!v)return "";v.querySelectorAll("script,foreignObject,iframe,object,embed,image,a,style,animate,set").forEach(function(n){n.remove()});window.__u=(window.__u||0)+1;var p="g"+window.__u+"_";v.querySelectorAll("[id]").forEach(function(n){n.id=p+n.id});v.querySelectorAll("*").forEach(function(n){[].slice.call(n.attributes).forEach(function(a){var val=a.value;if(/^on/i.test(a.name)||/javascript:/i.test(val)){n.removeAttribute(a.name);return}if(/href$/i.test(a.name)){if(val.charAt(0)==="#")n.setAttribute(a.name,"#"+p+val.slice(1));else n.removeAttribute(a.name);return}if(val.indexOf("url(#")>-1)n.setAttribute(a.name,val.replace(/url\(\s*#([^)\s]+)\s*\)/g,"url(#"+p+"$1)"))})});if(!v.getAttribute("viewBox"))v.setAttribute("viewBox","0 0 512 512");v.removeAttribute("width");v.removeAttribute("height");v.setAttribute("style","width:100%;max-width:420px;height:auto;border-radius:12px;display:block;background:#fff");return v.outerHTML}
function fmt(t){
 var imgs=[];
 t=t.replace(/```[a-zA-Z]*\s*(<svg[\s\S]*?<\/svg>)(\s*```)?/gi,"$1").replace(/<svg[\s\S]*?<\/svg>/gi,function(m){imgs.push(m);return "\n\n@@IMG"+(imgs.length-1)+"@@\n\n"}).replace(/(```[a-zA-Z]*\s*)?<svg[\s\S]*$/i,"\n\n@@DRAW@@\n\n");
 var parts=esc(t).split("```"),out="";
 parts.forEach(function(p,i){
  if(i%2){if(/^(svg|xml)?\s*<svg/i.test(p)){if(i===parts.length-1&&!/&lt;\/svg&gt;/i.test(p)){out+="<p>🎨 Drawing your image…</p>"}else{var sg=p.replace(/^(svg|xml)?\s*/i,"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&");var e=sg.toLowerCase().lastIndexOf("</svg>");if(e>0)sg=sg.slice(0,e+6);if(!/xmlns=/.test(sg))sg=sg.replace("<svg",'<svg xmlns="http://www.w3.org/2000/svg"');out+='<img alt="Generated image" src="data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sg)+'">'}}else{out+="<pre><code>"+p.replace(/^[a-zA-Z0-9+#-]*\n/,"")+"</code></pre>"}}
  else{out+=p.split(/\n{2,}/).map(function(x){return "<p>"+x.replace(/`([^`\n]+)`/g,"<code>$1</code>").replace(/\*\*([^*\n]+)\*\*/g,"<b>$1</b>").replace(/\n/g,"<br>")+"</p>"}).join("")}
 });return out.replace(/<p>@@IMG(\d+)@@<\/p>/g,function(_,n){return cleanSvg(imgs[n])||"<p>The image could not be drawn. Please ask again.</p>"}).replace(/<p>@@DRAW@@<\/p>/g,"<p>🎨 Drawing your image…</p>")}
function row(m){var d=document.createElement("div");d.className="m "+m.r;
 if(m.r==="a"){var a=document.createElement("div");a.className="av";a.textContent="AI";d.appendChild(a)}
 var b=document.createElement("div");b.className="b";
 if(m.r==="a")b.innerHTML=m.t?fmt(m.t):"Thinking…";else b.textContent=m.t;
 var w=document.createElement("div");w.style.minWidth="0";w.appendChild(b);
 if(m.r==="a"&&m.t){var cb=document.createElement("button");cb.className="ib cp";cb.textContent="Copy";cb.onclick=function(){navigator.clipboard.writeText(m.t.replace(/<svg[\s\S]*?<\/svg>/gi,"").trim()).then(function(){cb.textContent="Copied";setTimeout(function(){cb.textContent="Copy"},1500)})};w.appendChild(cb);var qq=el("button","ib cp","🎓 Quiz me");qq.style.marginLeft="6px";qq.onclick=function(){quiz(chats[cur].msgs.indexOf(m))};w.appendChild(qq)}
 d.appendChild(w);return d}
var chats=[{title:"New chat",msgs:[]}],cur=0,busy=false,pend=null,me=null,mode="login",saveT=null,th="system",sty="balanced";
function save(){clearTimeout(saveT);saveT=setTimeout(function(){B.putChats(chats.slice(0,20))},400)}
function render(){
 var box=$("msgs");box.innerHTML="";var c=chats[cur];
 if(!c.msgs.length){
  var h=new Date().getHours(),g=h<12?"Good morning":h<18?"Good afternoon":"Good evening";
  box.innerHTML='<div class="empty"><div class="ic">✨</div><h3></h3><div>How can I help you today?</div><div class="sg"></div></div>';
  box.querySelector("h3").textContent=g+(me?", "+me.name.split(" ")[0]:"");
  ["Explain how WebSockets work","Write a Python function to reverse a string","Give me 3 tips for a job interview","Generate an image of a sunset over mountains"].forEach(function(q){var b=document.createElement("button");b.textContent=q;b.onclick=function(){ask(q)};box.querySelector(".sg").appendChild(b)})}
 else c.msgs.forEach(function(m){box.appendChild(row(m))});
 box.scrollTop=box.scrollHeight;
 var l=$("list");l.innerHTML="";
 chats.forEach(function(x,i){var r=document.createElement("div");r.className="chr";var b=document.createElement("button");b.className="ch"+(i===cur?" on":"");b.textContent=x.title;b.onclick=function(){if(!busy){pend=null;cur=i;closeD();render()}};var d=document.createElement("button");d.className="dl"+(pend===x?" c":"");d.textContent=pend===x?"Delete?":"✕";d.setAttribute("aria-label","Delete chat");d.onclick=function(){if(busy)return;if(pend===x){chats.splice(i,1);if(!chats.length)chats.push({title:"New chat",msgs:[]});cur=i<cur?cur-1:(i===cur?0:cur);pend=null;save();render()}else{pend=x;render()}};r.appendChild(b);r.appendChild(d);l.appendChild(r)})}
function closeD(){document.querySelector(".app").classList.remove("open")}
function newChat(){if(busy)return;pend=null;closeD();if(chats[0].msgs.length===0){cur=0}else{chats.unshift({title:"New chat",msgs:[]});cur=0}save();render()}
function ask(text){
 if(busy||!text.trim()||!me)return;
 var c=chats[cur];busy=true;$("snd").disabled=true;$("inp").value="";$("inp").style.height="auto";
 c.msgs.push({r:"u",t:text});if(c.title==="New chat")c.title=text.slice(0,32);
 var am={r:"a",t:""};c.msgs.push(am);render();
 var last=$("msgs").lastChild.querySelector(".b");
 var hist=c.msgs.slice(0,-1).map(function(m){return {role:m.r==="u"?"user":"assistant",content:m.t.replace(/<svg[\s\S]*?<\/svg>/gi,"[image]")}});
 var expired=false;
 B.stream(hist,function(t){am.t=t;last.innerHTML=fmt(t);$("msgs").scrollTop=$("msgs").scrollHeight})
  .then(function(t){if(t)am.t=t})
  .catch(function(e){if(e&&e.auth)expired=true;am.t=am.t||(e&&e.message)||"Sorry, something went wrong. Please try again."})
  .then(function(){busy=false;$("snd").disabled=false;if(expired){logout();return}save();render()})}
/* ---- auth ---- */
function setMode(m){mode=m;$("tl").className=m==="login"?"on":"";$("ts").className=m==="signup"?"on":"";$("fn").style.display=m==="signup"?"block":"none";$("ab").textContent=m==="login"?"Log in":"Create account";$("pw").autocomplete=m==="login"?"current-password":"new-password";$("ae").textContent=""}
async function submitAuth(){
 var e=$("em").value.trim(),p=$("pw").value,n=$("fn").value.trim(),er=$("ae");
 if(mode==="signup"&&!n)return er.textContent="Please enter your name.";
 if(!/^\S+@\S+\.\S+$/.test(e))return er.textContent="Enter a valid email address.";
 if(p.length<8)return er.textContent="Password must be at least 8 characters.";
 $("ab").disabled=true;er.textContent="";
 try{var r=mode==="login"?await B.login(e,p):await B.signup(n,e,p);await enter(r)}catch(x){er.textContent=x.message||"Something went wrong."}
 $("ab").disabled=false}
async function enter(r){
 if(r.token)B.setToken(r.token);
 me=r.user;th=me.theme||"system";sty=me.style||"balanced";lang=me.lang||"en";$("lg").value=lang;
 var cs=[];try{cs=await B.getChats()}catch(e){}
 chats=cs&&cs.length?cs:[{title:"New chat",msgs:[]}];cur=0;pend=null;
 $("auth").style.display="none";$("pw").value="";fillUser();applyTheme();render()}
function fillUser(){$("un").textContent=me.name;$("ue").textContent=me.email;$("uav").textContent=me.name.charAt(0).toUpperCase()}
function applyTheme(){var r=document.documentElement;if(th==="light"||th==="dark")r.setAttribute("data-theme",th);else r.removeAttribute("data-theme")}
function logout(){clearTimeout(saveT);B.logout();me=null;th="system";applyTheme();chats=[{title:"New chat",msgs:[]}];cur=0;busy=false;$("snd").disabled=false;$("menu").classList.remove("open");$("modal").classList.remove("open");closeD();setMode("login");$("auth").style.display="flex";render()}
/* ---- settings ---- */
function segSet(id,v){[].forEach.call($(id).children,function(b){b.className=b.dataset.v===v?"on":""})}
function openSettings(){$("menu").classList.remove("open");closeD();$("se").value=me.email;$("sn").value=me.name;$("sx").textContent="";segSet("st",th);segSet("ss",sty);segSet("sl",lang);$("modal").classList.add("open")}
function twice(btn,label,fn){if(btn.dataset.c){clearTimeout(btn._t);btn.dataset.c="";btn.textContent=label;fn()}else{btn.dataset.c="1";btn.textContent="Click again to confirm";btn._t=setTimeout(function(){btn.dataset.c="";btn.textContent=label},3000)}}
$("tl").onclick=function(){setMode("login")};$("ts").onclick=function(){setMode("signup")};$("ab").onclick=submitAuth;
["em","pw","fn"].forEach(function(id){$(id).onkeydown=function(e){if(e.key==="Enter")submitAuth()}});
$("usr").onclick=function(e){e.stopPropagation();$("menu").classList.toggle("open")};
document.addEventListener("click",function(){$("menu").classList.remove("open")});
$("mset").onclick=openSettings;$("mout").onclick=logout;
$("st").onclick=function(e){if(e.target.dataset.v){th=e.target.dataset.v;segSet("st",th);applyTheme()}};
$("ss").onclick=function(e){if(e.target.dataset.v){sty=e.target.dataset.v;segSet("ss",sty)}};
$("sc").onclick=function(){th=me.theme||"system";sty=me.style||"balanced";lang=me.lang||"en";$("lg").value=lang;applyTheme();$("modal").classList.remove("open")};
$("modal").onclick=function(e){if(e.target===$("modal"))$("sc").onclick()};
$("sv").onclick=async function(){var n=$("sn").value.trim();if(!n){$("sx").textContent="Name cannot be empty.";return}
 try{me=await B.updateMe({name:n,theme:th,style:sty,lang:lang});fillUser();render();$("modal").classList.remove("open")}catch(e){$("sx").textContent=e.message||"Could not save settings."}};
$("scl").onclick=function(){twice($("scl"),"Clear all chats",function(){chats=[{title:"New chat",msgs:[]}];cur=0;save();render();$("sx").textContent="All chats cleared."})};
$("sdl").onclick=function(){twice($("sdl"),"Delete account",async function(){try{await B.deleteMe();logout()}catch(e){$("sx").textContent=e.message||"Could not delete account."}})};
$("snd").onclick=function(){ask($("inp").value)};
$("inp").onkeydown=function(e){if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();ask($("inp").value)}};
$("inp").oninput=function(){this.style.height="auto";this.style.height=Math.min(this.scrollHeight,120)+"px"};
$("nc").onclick=newChat;$("nc2").onclick=newChat;$("mn").onclick=function(){document.querySelector(".app").classList.toggle("open")};$("bd").onclick=closeD;
function dl(name,text,type){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:type}));a.download=name;a.click();URL.revokeObjectURL(a.href)}
$("exp").onclick=function(){var c=chats[cur];if(!c.msgs.length)return;dl("pulseai-chat.md","# "+c.title+"\n\n"+c.msgs.map(function(m){return "**"+(m.r==="u"?"You":"PulseAI")+":**\n\n"+m.t.replace(/<svg[\s\S]*?<\/svg>/gi,"[image]")}).join("\n\n---\n\n"),"text/markdown")};
$("sex").onclick=function(){dl("pulseai-export.json",JSON.stringify({user:{name:me.name,email:me.email},chats:chats},null,2),"application/json")};
$("cpb").onclick=async function(){var c=$("cp").value,n=$("np").value,x=$("sx");if(!c||n.length<8){x.textContent="Enter your current password and a new one (min 8 characters).";return}try{await req("/me/password","POST",{current:c,next:n});$("cp").value=$("np").value="";x.textContent="Password updated."}catch(e){x.textContent=e.message}};
var lang="en";
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e}
$("sl").onclick=function(e){if(e.target.dataset.v){lang=e.target.dataset.v;segSet("sl",lang);$("lg").value=lang}};
$("lg").onchange=function(){lang=this.value;segSet("sl",lang);if(me)B.updateMe({lang:lang}).then(function(u){me=u}).catch(function(){})};
/* ---- Learn Loop: turn any answer into a quiz ---- */
function quiz(idx){
 if(busy||idx<0)return;busy=true;$("snd").disabled=true;
 var hist=chats[cur].msgs.slice(0,idx+1).map(function(m){return {role:m.r==="u"?"user":"assistant",content:m.t.replace(/<svg[\s\S]*?<\/svg>/gi,"[image]")}});
 hist.push({role:"user",content:"Create the quiz now."});
 var b=$("qb");b.innerHTML="";b.appendChild(el("p","note","Preparing your quiz…"));$("qz").classList.add("open");
 B.stream(hist,function(){},"quiz").then(function(t){
  var L=JSON.parse(t.slice(t.indexOf("{"),t.lastIndexOf("}")+1)).q;
  if(!Array.isArray(L)||!L.length||L.some(function(q){return !q||!Array.isArray(q.o)||typeof q.a!=="number"||!q.o[q.a]}))throw 0;
  showQ(L)}).catch(function(e){b.innerHTML="";b.appendChild(el("p","err",e&&e.message?e.message:"The quiz could not be created. Please try again."))})
  .then(function(){busy=false;$("snd").disabled=false})}
function showQ(L){var i=0,s=0,b=$("qb");
 (function step(){b.innerHTML="";
  if(i>=L.length){var t={q:0,c:0};try{t=JSON.parse(localStorage.getItem("pa_stats"))||t;t.q+=L.length;t.c+=s;localStorage.setItem("pa_stats",JSON.stringify(t))}catch(e){}
   b.appendChild(el("h4","","You scored "+s+" / "+L.length));b.appendChild(el("p","note","All-time: "+t.c+" correct out of "+t.q+" questions."));return}
  var q=L[i],fb=el("p","note",""),nx=el("button","btn p","Next");nx.style.display="none";
  b.appendChild(el("p","note","Question "+(i+1)+" of "+L.length));b.appendChild(el("p","qq",q.q));
  q.o.forEach(function(o,k){var x=el("button","qo",o);x.onclick=function(){var all=b.querySelectorAll(".qo");[].forEach.call(all,function(y){y.disabled=true});if(k===q.a)s++;else x.classList.add("bad");all[q.a].classList.add("ok");fb.textContent=q.w||"";nx.style.display="block";nx.textContent=i+1<L.length?"Next":"See score"};b.appendChild(x)});
  b.appendChild(fb);nx.onclick=function(){i++;step()};b.appendChild(nx)})()}
$("qx").onclick=function(){$("qz").classList.remove("open")};
setMode("login");render();
B.me().then(function(u){if(u)enter({user:u})});
if("serviceWorker" in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});
