/* MapKoon v2 — app.js (v168 Nov 25: TN.carSlow for the see-through cone): buttons, GPS, road loading and the main loop */
var TN=globalThis.TN||{};globalThis.TN=TN;
TN.VERSION='v2 step 1';
/* the build number written inside this file: the Version button shows it, so a wrong upload is easy to spot */
TN.APPBUILD=177;
TN.stageUpdate=async function(running){
  /* (v243) before the reload of an update: the newest sw.js is asked for and, if there is one, has taken over (skipWaiting, clients.claim); then it downloads
     the new version and swaps it for the old one in one go. 
     Answers 'ok' (reload now), 'wait' (not every new file is there yet: don't reload, or old and new would run together) or 'plain' (no worker, or 45 s without
     an answer: a reload that asks for fresh files itself) */
  const T=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
  try{const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();if(!reg) return 'plain';
    await T(reg.update().catch(()=>{}),8000);const w=reg.installing||reg.waiting;
    if(w) await T(new Promise(r=>{const f=()=>{if(w.state==='activated'||w.state==='redundant') r();};w.addEventListener('statechange',f);f();}),25000);
    const a=reg.active;if(!a) return 'plain';
    const ch=new MessageChannel(),ans=new Promise(r=>{ch.port1.onmessage=e=>r(e.data);});a.postMessage({t:'tn-update',running:(running||[]).filter(f=>/^js\//.test(f)),build:TN.BUILD||''},[ch.port2]);
    const d=await T(ans,45000);if(d&&d.ok){try{sessionStorage.setItem('tn2_staged','1');if(sessionStorage.getItem('tn2_target')) sessionStorage.setItem('tn2_target',JSON.stringify(d.files));}catch(e){}return 'ok';}
    if(d) return 'wait';
  }catch(e){}return 'plain';};

/* (v169) QR code maker (qrcode-generator 2.0.4, MIT, Kazuhiko Arase), kept inside the app: the trip link holds the access token and the
   password, so it is drawn here and never sent to an outside QR website */
TN.qrLib=(function(){var qrcode=function(){var t=function(t,r){var e=t,n=g[r],o=null,i=0,a=null,u=[],f={},c=function(t,r){o=function(t){for(var r=new Array(t),e=0;e<t;e+=1){r[e]=new Array(t);for(var n=0;n<t;n+=1)r[e][n]=null}return r}(i=4*e+17),l(0,0),l(i-7,0),l(0,i-7),s(),h(),d(t,r),e>=7&&v(t),null==a&&(a=p(e,n,u)),w(a,r)},l=function(t,r){for(var e=-1;e<=7;e+=1)if(!(t+e<=-1||i<=t+e))for(var n=-1;n<=7;n+=1)r+n<=-1||i<=r+n||(o[t+e][r+n]=0<=e&&e<=6&&(0==n||6==n)||0<=n&&n<=6&&(0==e||6==e)||2<=e&&e<=4&&2<=n&&n<=4)},h=function(){for(var t=8;t<i-8;t+=1)null==o[t][6]&&(o[t][6]=t%2==0);for(var r=8;r<i-8;r+=1)null==o[6][r]&&(o[6][r]=r%2==0)},s=function(){for(var t=B.getPatternPosition(e),r=0;r<t.length;r+=1)for(var n=0;n<t.length;n+=1){var i=t[r],a=t[n];if(null==o[i][a])for(var u=-2;u<=2;u+=1)for(var f=-2;f<=2;f+=1)o[i+u][a+f]=-2==u||2==u||-2==f||2==f||0==u&&0==f}},v=function(t){for(var r=B.getBCHTypeNumber(e),n=0;n<18;n+=1){var a=!t&&1==(r>>n&1);o[Math.floor(n/3)][n%3+i-8-3]=a}for(n=0;n<18;n+=1){a=!t&&1==(r>>n&1);o[n%3+i-8-3][Math.floor(n/3)]=a}},d=function(t,r){for(var e=n<<3|r,a=B.getBCHTypeInfo(e),u=0;u<15;u+=1){var f=!t&&1==(a>>u&1);u<6?o[u][8]=f:u<8?o[u+1][8]=f:o[i-15+u][8]=f}for(u=0;u<15;u+=1){f=!t&&1==(a>>u&1);u<8?o[8][i-u-1]=f:u<9?o[8][15-u-1+1]=f:o[8][15-u-1]=f}o[i-8][8]=!t},w=function(t,r){for(var e=-1,n=i-1,a=7,u=0,f=B.getMaskFunction(r),c=i-1;c>0;c-=2)for(6==c&&(c-=1);;){for(var g=0;g<2;g+=1)if(null==o[n][c-g]){var l=!1;u<t.length&&(l=1==(t[u]>>>a&1)),f(n,c-g)&&(l=!l),o[n][c-g]=l,-1==(a-=1)&&(u+=1,a=7)}if((n+=e)<0||i<=n){n-=e,e=-e;break}}},p=function(t,r,e){for(var n=A.getRSBlocks(t,r),o=b(),i=0;i<e.length;i+=1){var a=e[i];o.put(a.getMode(),4),o.put(a.getLength(),B.getLengthInBits(a.getMode(),t)),a.write(o)}var u=0;for(i=0;i<n.length;i+=1)u+=n[i].dataCount;if(o.getLengthInBits()>8*u)throw"code length overflow. ("+o.getLengthInBits()+">"+8*u+")";for(o.getLengthInBits()+4<=8*u&&o.put(0,4);o.getLengthInBits()%8!=0;)o.putBit(!1);for(;!(o.getLengthInBits()>=8*u||(o.put(236,8),o.getLengthInBits()>=8*u));)o.put(17,8);return function(t,r){for(var e=0,n=0,o=0,i=new Array(r.length),a=new Array(r.length),u=0;u<r.length;u+=1){var f=r[u].dataCount,c=r[u].totalCount-f;n=Math.max(n,f),o=Math.max(o,c),i[u]=new Array(f);for(var g=0;g<i[u].length;g+=1)i[u][g]=255&t.getBuffer()[g+e];e+=f;var l=B.getErrorCorrectPolynomial(c),h=k(i[u],l.getLength()-1).mod(l);for(a[u]=new Array(l.getLength()-1),g=0;g<a[u].length;g+=1){var s=g+h.getLength()-a[u].length;a[u][g]=s>=0?h.getAt(s):0}}var v=0;for(g=0;g<r.length;g+=1)v+=r[g].totalCount;var d=new Array(v),w=0;for(g=0;g<n;g+=1)for(u=0;u<r.length;u+=1)g<i[u].length&&(d[w]=i[u][g],w+=1);for(g=0;g<o;g+=1)for(u=0;u<r.length;u+=1)g<a[u].length&&(d[w]=a[u][g],w+=1);return d}(o,n)};f.addData=function(t,r){var e=null;switch(r=r||"Byte"){case"Numeric":e=M(t);break;case"Alphanumeric":e=x(t);break;case"Byte":e=m(t);break;case"Kanji":e=L(t);break;default:throw"mode:"+r}u.push(e),a=null},f.isDark=function(t,r){if(t<0||i<=t||r<0||i<=r)throw t+","+r;return o[t][r]},f.getModuleCount=function(){return i},f.make=function(){if(e<1){for(var t=1;t<40;t++){for(var r=A.getRSBlocks(t,n),o=b(),i=0;i<u.length;i++){var a=u[i];o.put(a.getMode(),4),o.put(a.getLength(),B.getLengthInBits(a.getMode(),t)),a.write(o)}var g=0;for(i=0;i<r.length;i++)g+=r[i].dataCount;if(o.getLengthInBits()<=8*g)break}e=t}c(!1,function(){for(var t=0,r=0,e=0;e<8;e+=1){c(!0,e);var n=B.getLostPoint(f);(0==e||t>n)&&(t=n,r=e)}return r}())},f.createTableTag=function(t,r){t=t||2;var e="";e+='<table style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: "+(r=void 0===r?4*t:r)+"px;",e+='">',e+="<tbody>";for(var n=0;n<f.getModuleCount();n+=1){e+="<tr>";for(var o=0;o<f.getModuleCount();o+=1)e+='<td style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: 0px;",e+=" width: "+t+"px;",e+=" height: "+t+"px;",e+=" background-color: ",e+=f.isDark(n,o)?"#000000":"#ffffff",e+=";",e+='"/>';e+="</tr>"}return e+="</tbody>",e+="</table>"},f.createSvgTag=function(t,r,e,n){var o={};"object"==typeof arguments[0]&&(t=(o=arguments[0]).cellSize,r=o.margin,e=o.alt,n=o.title),t=t||2,r=void 0===r?4*t:r,(e="string"==typeof e?{text:e}:e||{}).text=e.text||null,e.id=e.text?e.id||"qrcode-description":null,(n="string"==typeof n?{text:n}:n||{}).text=n.text||null,n.id=n.text?n.id||"qrcode-title":null;var i,a,u,c,g=f.getModuleCount()*t+2*r,l="";for(c="l"+t+",0 0,"+t+" -"+t+",0 0,-"+t+"z ",l+='<svg version="1.1" xmlns="http://www.w3.org/2000/svg"',l+=o.scalable?"":' width="'+g+'px" height="'+g+'px"',l+=' viewBox="0 0 '+g+" "+g+'" ',l+=' preserveAspectRatio="xMinYMin meet"',l+=n.text||e.text?' role="img" aria-labelledby="'+y([n.id,e.id].join(" ").trim())+'"':"",l+=">",l+=n.text?'<title id="'+y(n.id)+'">'+y(n.text)+"</title>":"",l+=e.text?'<description id="'+y(e.id)+'">'+y(e.text)+"</description>":"",l+='<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>',l+='<path d="',a=0;a<f.getModuleCount();a+=1)for(u=a*t+r,i=0;i<f.getModuleCount();i+=1)f.isDark(a,i)&&(l+="M"+(i*t+r)+","+u+c);return l+='" stroke="transparent" fill="black"/>',l+="</svg>"},f.createDataURL=function(t,r){t=t||2,r=void 0===r?4*t:r;var e=f.getModuleCount()*t+2*r,n=r,o=e-r;return I(e,e,function(r,e){if(n<=r&&r<o&&n<=e&&e<o){var i=Math.floor((r-n)/t),a=Math.floor((e-n)/t);return f.isDark(a,i)?0:1}return 1})},f.createImgTag=function(t,r,e){t=t||2,r=void 0===r?4*t:r;var n=f.getModuleCount()*t+2*r,o="";return o+="<img",o+=' src="',o+=f.createDataURL(t,r),o+='"',o+=' width="',o+=n,o+='"',o+=' height="',o+=n,o+='"',e&&(o+=' alt="',o+=y(e),o+='"'),o+="/>"};var y=function(t){for(var r="",e=0;e<t.length;e+=1){var n=t.charAt(e);switch(n){case"<":r+="&lt;";break;case">":r+="&gt;";break;case"&":r+="&amp;";break;case'"':r+="&quot;";break;default:r+=n}}return r};return f.createASCII=function(t,r){if((t=t||1)<2)return function(t){t=void 0===t?2:t;var r,e,n,o,i,a=1*f.getModuleCount()+2*t,u=t,c=a-t,g={"██":"█","█ ":"▀"," █":"▄","  ":" "},l={"██":"▀","█ ":"▀"," █":" ","  ":" "},h="";for(r=0;r<a;r+=2){for(n=Math.floor((r-u)/1),o=Math.floor((r+1-u)/1),e=0;e<a;e+=1)i="█",u<=e&&e<c&&u<=r&&r<c&&f.isDark(n,Math.floor((e-u)/1))&&(i=" "),u<=e&&e<c&&u<=r+1&&r+1<c&&f.isDark(o,Math.floor((e-u)/1))?i+=" ":i+="█",h+=t<1&&r+1>=c?l[i]:g[i];h+="\n"}return a%2&&t>0?h.substring(0,h.length-a-1)+Array(a+1).join("▀"):h.substring(0,h.length-1)}(r);t-=1,r=void 0===r?2*t:r;var e,n,o,i,a=f.getModuleCount()*t+2*r,u=r,c=a-r,g=Array(t+1).join("██"),l=Array(t+1).join("  "),h="",s="";for(e=0;e<a;e+=1){for(o=Math.floor((e-u)/t),s="",n=0;n<a;n+=1)i=1,u<=n&&n<c&&u<=e&&e<c&&f.isDark(o,Math.floor((n-u)/t))&&(i=0),s+=i?g:l;for(o=0;o<t;o+=1)h+=s+"\n"}return h.substring(0,h.length-1)},f.renderTo2dContext=function(t,r){r=r||2;for(var e=f.getModuleCount(),n=0;n<e;n++)for(var o=0;o<e;o++)t.fillStyle=f.isDark(n,o)?"black":"white",t.fillRect(o*r,n*r,r,r)},f};t.stringToBytes=(t.stringToBytesFuncs={default:function(t){for(var r=[],e=0;e<t.length;e+=1){var n=t.charCodeAt(e);r.push(255&n)}return r}}).default,t.createStringToBytes=function(t,r){var e=function(){for(var e=S(t),n=function(){var t=e.read();if(-1==t)throw"eof";return t},o=0,i={};;){var a=e.read();if(-1==a)break;var u=n(),f=n()<<8|n();i[String.fromCharCode(a<<8|u)]=f,o+=1}if(o!=r)throw o+" != "+r;return i}(),n="?".charCodeAt(0);return function(t){for(var r=[],o=0;o<t.length;o+=1){var i=t.charCodeAt(o);if(i<128)r.push(i);else{var a=e[t.charAt(o)];"number"==typeof a?(255&a)==a?r.push(a):(r.push(a>>>8),r.push(255&a)):r.push(n)}}return r}};var r,e,n,o,i,a=1,u=2,f=4,c=8,g={L:1,M:0,Q:3,H:2},l=0,h=1,s=2,v=3,d=4,w=5,p=6,y=7,B=(r=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],e=1335,n=7973,i=function(t){for(var r=0;0!=t;)r+=1,t>>>=1;return r},(o={}).getBCHTypeInfo=function(t){for(var r=t<<10;i(r)-i(e)>=0;)r^=e<<i(r)-i(e);return 21522^(t<<10|r)},o.getBCHTypeNumber=function(t){for(var r=t<<12;i(r)-i(n)>=0;)r^=n<<i(r)-i(n);return t<<12|r},o.getPatternPosition=function(t){return r[t-1]},o.getMaskFunction=function(t){switch(t){case l:return function(t,r){return(t+r)%2==0};case h:return function(t,r){return t%2==0};case s:return function(t,r){return r%3==0};case v:return function(t,r){return(t+r)%3==0};case d:return function(t,r){return(Math.floor(t/2)+Math.floor(r/3))%2==0};case w:return function(t,r){return t*r%2+t*r%3==0};case p:return function(t,r){return(t*r%2+t*r%3)%2==0};case y:return function(t,r){return(t*r%3+(t+r)%2)%2==0};default:throw"bad maskPattern:"+t}},o.getErrorCorrectPolynomial=function(t){for(var r=k([1],0),e=0;e<t;e+=1)r=r.multiply(k([1,C.gexp(e)],0));return r},o.getLengthInBits=function(t,r){if(1<=r&&r<10)switch(t){case a:return 10;case u:return 9;case f:case c:return 8;default:throw"mode:"+t}else if(r<27)switch(t){case a:return 12;case u:return 11;case f:return 16;case c:return 10;default:throw"mode:"+t}else{if(!(r<41))throw"type:"+r;switch(t){case a:return 14;case u:return 13;case f:return 16;case c:return 12;default:throw"mode:"+t}}},o.getLostPoint=function(t){for(var r=t.getModuleCount(),e=0,n=0;n<r;n+=1)for(var o=0;o<r;o+=1){for(var i=0,a=t.isDark(n,o),u=-1;u<=1;u+=1)if(!(n+u<0||r<=n+u))for(var f=-1;f<=1;f+=1)o+f<0||r<=o+f||0==u&&0==f||a==t.isDark(n+u,o+f)&&(i+=1);i>5&&(e+=3+i-5)}for(n=0;n<r-1;n+=1)for(o=0;o<r-1;o+=1){var c=0;t.isDark(n,o)&&(c+=1),t.isDark(n+1,o)&&(c+=1),t.isDark(n,o+1)&&(c+=1),t.isDark(n+1,o+1)&&(c+=1),0!=c&&4!=c||(e+=3)}for(n=0;n<r;n+=1)for(o=0;o<r-6;o+=1)t.isDark(n,o)&&!t.isDark(n,o+1)&&t.isDark(n,o+2)&&t.isDark(n,o+3)&&t.isDark(n,o+4)&&!t.isDark(n,o+5)&&t.isDark(n,o+6)&&(e+=40);for(o=0;o<r;o+=1)for(n=0;n<r-6;n+=1)t.isDark(n,o)&&!t.isDark(n+1,o)&&t.isDark(n+2,o)&&t.isDark(n+3,o)&&t.isDark(n+4,o)&&!t.isDark(n+5,o)&&t.isDark(n+6,o)&&(e+=40);var g=0;for(o=0;o<r;o+=1)for(n=0;n<r;n+=1)t.isDark(n,o)&&(g+=1);return e+=Math.abs(100*g/r/r-50)/5*10},o),C=function(){for(var t=new Array(256),r=new Array(256),e=0;e<8;e+=1)t[e]=1<<e;for(e=8;e<256;e+=1)t[e]=t[e-4]^t[e-5]^t[e-6]^t[e-8];for(e=0;e<255;e+=1)r[t[e]]=e;var n={glog:function(t){if(t<1)throw"glog("+t+")";return r[t]},gexp:function(r){for(;r<0;)r+=255;for(;r>=256;)r-=255;return t[r]}};return n}();function k(t,r){if(void 0===t.length)throw t.length+"/"+r;var e=function(){for(var e=0;e<t.length&&0==t[e];)e+=1;for(var n=new Array(t.length-e+r),o=0;o<t.length-e;o+=1)n[o]=t[o+e];return n}(),n={getAt:function(t){return e[t]},getLength:function(){return e.length},multiply:function(t){for(var r=new Array(n.getLength()+t.getLength()-1),e=0;e<n.getLength();e+=1)for(var o=0;o<t.getLength();o+=1)r[e+o]^=C.gexp(C.glog(n.getAt(e))+C.glog(t.getAt(o)));return k(r,0)},mod:function(t){if(n.getLength()-t.getLength()<0)return n;for(var r=C.glog(n.getAt(0))-C.glog(t.getAt(0)),e=new Array(n.getLength()),o=0;o<n.getLength();o+=1)e[o]=n.getAt(o);for(o=0;o<t.getLength();o+=1)e[o]^=C.gexp(C.glog(t.getAt(o))+r);return k(e,0).mod(t)}};return n}var A=function(){var t=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],r=function(t,r){var e={};return e.totalCount=t,e.dataCount=r,e},e={};return e.getRSBlocks=function(e,n){var o=function(r,e){switch(e){case g.L:return t[4*(r-1)+0];case g.M:return t[4*(r-1)+1];case g.Q:return t[4*(r-1)+2];case g.H:return t[4*(r-1)+3];default:return}}(e,n);if(void 0===o)throw"bad rs block @ typeNumber:"+e+"/errorCorrectionLevel:"+n;for(var i=o.length/3,a=[],u=0;u<i;u+=1)for(var f=o[3*u+0],c=o[3*u+1],l=o[3*u+2],h=0;h<f;h+=1)a.push(r(c,l));return a},e}(),b=function(){var t=[],r=0,e={getBuffer:function(){return t},getAt:function(r){var e=Math.floor(r/8);return 1==(t[e]>>>7-r%8&1)},put:function(t,r){for(var n=0;n<r;n+=1)e.putBit(1==(t>>>r-n-1&1))},getLengthInBits:function(){return r},putBit:function(e){var n=Math.floor(r/8);t.length<=n&&t.push(0),e&&(t[n]|=128>>>r%8),r+=1}};return e},M=function(t){var r=a,e=t,n={getMode:function(){return r},getLength:function(t){return e.length},write:function(t){for(var r=e,n=0;n+2<r.length;)t.put(o(r.substring(n,n+3)),10),n+=3;n<r.length&&(r.length-n==1?t.put(o(r.substring(n,n+1)),4):r.length-n==2&&t.put(o(r.substring(n,n+2)),7))}},o=function(t){for(var r=0,e=0;e<t.length;e+=1)r=10*r+i(t.charAt(e));return r},i=function(t){if("0"<=t&&t<="9")return t.charCodeAt(0)-"0".charCodeAt(0);throw"illegal char :"+t};return n},x=function(t){var r=u,e=t,n={getMode:function(){return r},getLength:function(t){return e.length},write:function(t){for(var r=e,n=0;n+1<r.length;)t.put(45*o(r.charAt(n))+o(r.charAt(n+1)),11),n+=2;n<r.length&&t.put(o(r.charAt(n)),6)}},o=function(t){if("0"<=t&&t<="9")return t.charCodeAt(0)-"0".charCodeAt(0);if("A"<=t&&t<="Z")return t.charCodeAt(0)-"A".charCodeAt(0)+10;switch(t){case" ":return 36;case"$":return 37;case"%":return 38;case"*":return 39;case"+":return 40;case"-":return 41;case".":return 42;case"/":return 43;case":":return 44;default:throw"illegal char :"+t}};return n},m=function(r){var e=f,n=t.stringToBytes(r),o={getMode:function(){return e},getLength:function(t){return n.length},write:function(t){for(var r=0;r<n.length;r+=1)t.put(n[r],8)}};return o},L=function(r){var e=c,n=t.stringToBytesFuncs.SJIS;if(!n)throw"sjis not supported.";!function(){var t=n("友");if(2!=t.length||38726!=(t[0]<<8|t[1]))throw"sjis not supported."}();var o=n(r),i={getMode:function(){return e},getLength:function(t){return~~(o.length/2)},write:function(t){for(var r=o,e=0;e+1<r.length;){var n=(255&r[e])<<8|255&r[e+1];if(33088<=n&&n<=40956)n-=33088;else{if(!(57408<=n&&n<=60351))throw"illegal char at "+(e+1)+"/"+n;n-=49472}n=192*(n>>>8&255)+(255&n),t.put(n,13),e+=2}if(e<r.length)throw"illegal char at "+(e+1)}};return i},D=function(){var t=[],r={writeByte:function(r){t.push(255&r)},writeShort:function(t){r.writeByte(t),r.writeByte(t>>>8)},writeBytes:function(t,e,n){e=e||0,n=n||t.length;for(var o=0;o<n;o+=1)r.writeByte(t[o+e])},writeString:function(t){for(var e=0;e<t.length;e+=1)r.writeByte(t.charCodeAt(e))},toByteArray:function(){return t},toString:function(){var r="";r+="[";for(var e=0;e<t.length;e+=1)e>0&&(r+=","),r+=t[e];return r+="]"}};return r},S=function(t){var r=t,e=0,n=0,o=0,i={read:function(){for(;o<8;){if(e>=r.length){if(0==o)return-1;throw"unexpected end of file./"+o}var t=r.charAt(e);if(e+=1,"="==t)return o=0,-1;t.match(/^\s$/)||(n=n<<6|a(t.charCodeAt(0)),o+=6)}var i=n>>>o-8&255;return o-=8,i}},a=function(t){if(65<=t&&t<=90)return t-65;if(97<=t&&t<=122)return t-97+26;if(48<=t&&t<=57)return t-48+52;if(43==t)return 62;if(47==t)return 63;throw"c:"+t};return i},I=function(t,r,e){for(var n=function(t,r){var e=t,n=r,o=new Array(t*r),i={setPixel:function(t,r,n){o[r*e+t]=n},write:function(t){t.writeString("GIF87a"),t.writeShort(e),t.writeShort(n),t.writeByte(128),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(255),t.writeByte(255),t.writeByte(255),t.writeString(","),t.writeShort(0),t.writeShort(0),t.writeShort(e),t.writeShort(n),t.writeByte(0);var r=a(2);t.writeByte(2);for(var o=0;r.length-o>255;)t.writeByte(255),t.writeBytes(r,o,255),o+=255;t.writeByte(r.length-o),t.writeBytes(r,o,r.length-o),t.writeByte(0),t.writeString(";")}},a=function(t){for(var r=1<<t,e=1+(1<<t),n=t+1,i=u(),a=0;a<r;a+=1)i.add(String.fromCharCode(a));i.add(String.fromCharCode(r)),i.add(String.fromCharCode(e));var f,c,g,l=D(),h=(f=l,c=0,g=0,{write:function(t,r){if(t>>>r!=0)throw"length over";for(;c+r>=8;)f.writeByte(255&(t<<c|g)),r-=8-c,t>>>=8-c,g=0,c=0;g|=t<<c,c+=r},flush:function(){c>0&&f.writeByte(g)}});h.write(r,n);var s=0,v=String.fromCharCode(o[s]);for(s+=1;s<o.length;){var d=String.fromCharCode(o[s]);s+=1,i.contains(v+d)?v+=d:(h.write(i.indexOf(v),n),i.size()<4095&&(i.size()==1<<n&&(n+=1),i.add(v+d)),v=d)}return h.write(i.indexOf(v),n),h.write(e,n),h.flush(),l.toByteArray()},u=function(){var t={},r=0,e={add:function(n){if(e.contains(n))throw"dup key:"+n;t[n]=r,r+=1},size:function(){return r},indexOf:function(r){return t[r]},contains:function(r){return void 0!==t[r]}};return e};return i}(t,r),o=0;o<r;o+=1)for(var i=0;i<t;i+=1)n.setPixel(i,o,e(i,o));var a=D();n.write(a);for(var u=function(){var t=0,r=0,e=0,n="",o={},i=function(t){n+=String.fromCharCode(a(63&t))},a=function(t){if(t<0);else{if(t<26)return 65+t;if(t<52)return t-26+97;if(t<62)return t-52+48;if(62==t)return 43;if(63==t)return 47}throw"n:"+t};return o.writeByte=function(n){for(t=t<<8|255&n,r+=8,e+=1;r>=6;)i(t>>>r-6),r-=6},o.flush=function(){if(r>0&&(i(t<<6-r),t=0,r=0),e%3!=0)for(var o=3-e%3,a=0;a<o;a+=1)n+="="},o.toString=function(){return n},o}(),f=a.toByteArray(),c=0;c<f.length;c+=1)u.writeByte(f[c]);return u.flush(),"data:image/gif;base64,"+u};return t}();qrcode.stringToBytesFuncs["UTF-8"]=function(t){return function(t){for(var r=[],e=0;e<t.length;e++){var n=t.charCodeAt(e);n<128?r.push(n):n<2048?r.push(192|n>>6,128|63&n):n<55296||n>=57344?r.push(224|n>>12,128|n>>6&63,128|63&n):(e++,n=65536+((1023&n)<<10|1023&t.charCodeAt(e)),r.push(240|n>>18,128|n>>12&63,128|n>>6&63,128|63&n))}return r}(t)},function(t){"function"==typeof define&&define.amd?define([],t):"object"==typeof exports&&(module.exports=t())}(function(){return qrcode});
return qrcode;})();
(function(){
  const $=id=>document.getElementById(id);
  /* (declared first: the navigation and alert modules can ask about it while the app is still starting) */
  let follow=false,userZoom=0;
  /* (Dec 24) app.mapkoon.com/v2/#lat,lon (or #lat,lon,zoom): opens the map on that spot with a pin, without following the car
     (the admin page's Inspect in 3D Map); Recenter goes back to the car */
  /* (Dec 29) also ?lat=..&lon=..(&heading=deg)(&zoom=z): MK Admin's Jump to Spot, looking the way the driver was going (&debug=1: see release.js) */
  TN.PEEK=(()=>{const q=new URLSearchParams(location.search),n=k=>{const v=q.get(k);return v!=null&&v!==''&&isFinite(+v)?+v:null;};
    if(n('lat')!=null&&n('lon')!=null){const la=n('lat'),lo=n('lon'),h=n('heading'),z=n('zoom');
      return Math.abs(la)<=90&&Math.abs(lo)<=180?{ll:[lo,la],z:z!=null?Math.max(3,Math.min(20,z)):17.5,b:h!=null?((h%360)+360)%360:0}:null;}
    const m=/^#(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)(?:,(\d{1,2}(?:\.\d+)?))?$/.exec(location.hash||'');
    if(!m) return null;const la=+m[1],lo=+m[2];return Math.abs(la)<=90&&Math.abs(lo)<=180?{ll:[lo,la],z:m[3]?Math.min(20,+m[3]):17.5,b:0}:null;})();
  const start=TN.PEEK?TN.PEEK.ll:(()=>{try{return JSON.parse(localStorage.getItem('lastPos'))||TN.ORIGIN;}catch(e){return TN.ORIGIN;}})();
  /* (Nov 24, test mode ?mbx=1: Mapbox's own 3D map, "Mapbox Standard", draws the city; see index.html) */
  TN.MBXMODE=!!(window.TN_MBXMODE&&window.mapboxgl);
  if(TN.MBXMODE) try{mapboxgl.accessToken=TN.MBX;}catch(e){}
  /* (v238 Dec 26) anti-aliasing. It can only be chosen when the map is made: on, unless this device was too slow with it on an earlier drive (below 30 frames
     a second for 20 s in a row: see frameBody) or ?aa=0; ?aa=1 turns it on again */
  TN.AA=(()=>{try{const q=/[?&]aa=([01])/.exec(location.search);if(q){if(q[1]==='1') localStorage.removeItem('tn2_aa');else localStorage.setItem('tn2_aa','0');}return localStorage.getItem('tn2_aa')!=='0';}catch(e){return true;}})();
  TN.bootK=0;TN.mark('app');
  const map=new maplibregl.Map({container:'map',style:TN.MBXMODE?'mapbox://styles/mapbox/standard':'https://tiles.openfreemap.org/styles/liberty',center:start,zoom:TN.PEEK?TN.PEEK.z:17,pitch:60,bearing:TN.PEEK?TN.PEEK.b:0,maxPitch:85,
    ...(TN.MBXMODE?{projection:'mercator',config:{basemap:{showPointOfInterestLabels:false,showTransitLabels:false,show3dObjects:true}}}:{}),
    fadeDuration:0,pixelRatio:1,antialias:TN.AA,   /* (v238) smooth edges on lane lines, decks and buildings (see TN.AA) */
    attributionControl:{compact:false,customAttribution:'Roads: © OpenStreetMap contributors | Signs: Ville de Montréal'}});
  /* (Dec 23) icons the map style asks for but its sprite doesn't have (gate, atm, bollard...): a 1x1 see-through pixel, so the console isn't flooded with 'could not be loaded' warnings */
  map.on('styleimagemissing',e=>{try{if(e&&e.id&&!map.hasImage(e.id)) map.addImage(e.id,{width:1,height:1,data:new Uint8Array(4)});}catch(x){}});
  document.body.classList.add('tn-app');   /* (the buttons can show now) */
  const net=new TN.Net(),track=new TN.Track(net),scene=new TN.Scene(map,net),rec=new TN.Rec();
  // A model attaches when the owner supplies its first display pose.
  const boot=Date.now();
  const wireDiagnostic=()=>{track.diagnose=(kind,data)=>rec.event(kind,data);};
  wireDiagnostic();
  rec.initialState=()=>({sessionAgeMs:Date.now()-boot,
    navigationType:performance.getEntriesByType('navigation')[0]?.type??null,
    update:new URLSearchParams(location.search).has('r'),lastKnown:start,engine:track.engine||'V46',
    owner:track.presentationState??null,pose:track.world?{x:track.world.x,z:track.world.z,y:track.world.y,hd:track.world.hd}:null,
    expired:!!track.verticalExpired,verticalRoad:track.verticalSurface?.ref?.id??null,
    verticalStation:track.verticalSurface?.hit?.s??null,roadRevision:net.ver,heightRevision:net.hVer??0});

  /* the background road builder: builds the 3D road areas on its own thread (the screen never waits for it); it gets
     the same road packs and the heights worked out here. Off with ?rw=0, and it switches itself off if it fails. */
  TN.RW=null;
  if(typeof Worker!=='undefined'&&!/[?&]rw=0/.test(location.search)){try{
    const sv=n=>{const e=document.querySelector('script[src*="'+n+'.js"]');return e&&(e.getAttribute('src').match(/v=(\d+)/)||[])[1]||'1';},rv=sv('roads');
    const W=new Worker('js/roadworker.js?v=16&r='+rv+'&b='+sv('buildings')+'&s='+sv('shadows')),RW={w:W,ready:false,ver:-1,syncVer:-1,sj:null,pend:new Map(),id:0,failed:false,t0:performance.now()};
    /* if it stops: everything is done here again as before, heights included (a full rebuild) */
    const failAll=()=>{if(RW.failed&&!net.remoteHeights) return;RW.failed=true;net.mirror=false;
      if(net.remoteHeights){net.remoteHeights=false;if(!net.job) net.startRebuild();else net._dirty=true;}
      for(const cb of RW.pend.values()){try{cb(null,'stopped');}catch(e){}}RW.pend.clear();};
    TN.RWfail=failAll;
    /* (for the trip recording: what the background builder did) */
    const rwNote=(k,d)=>{rec.event('road-worker-'+k,d);};RW.note=rwNote;
    W.onmessage=e=>{const m=e.data;
      if(m.t==='ready'){RW.ready=true;rwNote('ready');}
      else if(m.t==='heights'&&m.ver===net.ver){rwNote('heights-installed',[m.ver,m.hVer]);const t0=performance.now();net.applyHeights(m.h);net.hVer=m.hVer;net.heightsRoadRevision=m.ver;TN.prof('network',performance.now()-t0);}
      else if(m.t==='synced'){rwNote('completed',[m.ver,m.hVer]);RW.ver=m.ver;RW.hVer=m.hVer;RW.syncedT=performance.now();}
      else if(m.t==='cell'||m.t==='bld'||m.t==='error'){const cb=RW.pend.get(m.id);RW.pend.delete(m.id);if(cb) cb(m.t==='cell'?m.L:m.t==='bld'?m.R:null,m.t==='error'?m.msg:null,m.ver,m.hVer);
        if(m.t==='cell')rwNote('cell-completed',[m.id,m.k,m.ver,m.hVer]);
        if(m.t==='error'){rwNote('error',{msg:String(m.msg).slice(0,200)});
          /* an error while catching up with the network (not one area): the background builder is out of step, so
             everything goes back to being done here */
          if(m.id==null) failAll();}}};
    W.onerror=e=>{rwNote('crashed',{msg:String(e&&e.message||'').slice(0,200)});failAll();};
    net.mirror=true;net.remoteHeights=true;TN.RW=RW;}catch(e){TN.RW=null;}}   /* (round 2: the heights are worked out in the background too) */
  const trees=TN.Trees&&!TN.MBXMODE?new TN.Trees(scene,net):null;
  const buildings=TN.Buildings&&!TN.MBXMODE?new TN.Buildings(scene,net):null;TN.buildings=buildings;
  const rem=TN.Rem?new TN.Rem(scene,net):null;
  const buses=TN.Buses?new TN.Buses(scene,net):null;TN.rec=rec;TN.buses=buses;const fuel=TN.Fuel?new TN.Fuel(scene,net):null;TN.fuel=fuel;const chg3d=TN.Chg3D?new TN.Chg3D(scene,net):null;TN.chg3d=chg3d;   /* (gas station canopies, Settings → 3D details) */   /* (STM live buses, Settings → The city) */
  const landmarks=TN.Landmarks&&!TN.MBXMODE?new TN.Landmarks(scene):null;
  scene.detailLandmarks=landmarks;
  const garage=TN.Garage?new TN.Garage({scene:scene,note:(k,d)=>{try{if(rec&&rec.rec) rec.note(k,d);}catch(e){}}}):null;
  /* Can I park here? (City of Montréal parking signs, read when you stop) */
  const parking=TN.Parking?new TN.Parking({getCar:()=>track.car,getSpeed:()=>track.last?track.last.v:0,note:(k,d)=>{try{if(rec&&rec.rec) rec.note(k,d);}catch(e){}}}):null;TN.parking=parking;
  const season=TN.Season?new TN.Season(scene,trees):null;
  const ground=TN.Ground?new TN.Ground(scene,net,trees,season):null;   /* fallen leaves, snowy ground and car */
  const water=TN.Water&&!TN.MBXMODE?new TN.Water(scene):null;
  /* the settings menu (gear button) */
  const settings=TN.Settings?new TN.Settings({scene:scene,trees:trees,buildings:buildings,water:water,season:season,rem:rem,buses:buses,fuel:fuel,chg3d:chg3d,night:()=>night()}):null;
  try{const u=TN.CAR_GLB[TN.carModelKey()]||TN.CAR_GLB.model3;TN._carPre={u:u,p:TN.carFetch(u)};TN._carPre.p.catch(()=>{});}catch(e){}   /* (v264: the car's file, asked for now, not once the map is up) */
  if(settings){try{settings.build();}catch(e){}}
  /* navigation: search, route, directions */
  const nav=TN.Nav?new TN.Nav({map:map,scene:scene,net:net,getCar:()=>track.car,
    gps:()=>track.last?{x:track.last.x,z:track.last.z,v:track.last.v,hd:track.hd,t:track.last.t,raw:track.last.hd,acc:track.last.acc}:null,gpsHd:()=>track.hd,note:(k,d,sh)=>{if(rec&&rec.rec) rec.note(k,d,sh);if(TN.fb) TN.fb.note(k,d);},
    setFollow:b=>{if(b){if(typeof startFollow==='function') startFollow();}else{follow=false;$('btn').classList.add('free');}}}):null;
  if(nav){try{nav.build();}catch(e){}setTimeout(()=>nav.checkHome().catch(()=>{}),15000);}TN.nav=nav;
  /* road incidents with Rocco (TomTom) */
  /* shadows that follow the real sun (buildings and the car), and the car's soft contact shadow */
  TN.shadows=TN.Shadows?new TN.Shadows(scene):null;
  const incidents=TN.Incidents?new TN.Incidents({map:map,scene:scene,nav:nav,net:net,getCar:()=>track.car,following:()=>follow,roadsBase:'https://app.mapkoon.com/tessynav-roads/',note:(k,d)=>{if(rec&&rec.rec) rec.note(k,d);}}):null;
  /* Superchargers on the map (and other fast chargers, if chosen) */
  /* green highway exit signs along the highway ahead (with or without a route) */
  const signs=TN.Signs?new TN.Signs({net:net,scene:scene,track:track,nav:nav}):null;TN.signs=signs;const fsigns=TN.FloatSigns?new TN.FloatSigns({net:net,scene:scene,track:track}):null;TN.fsigns=fsigns;const names=TN.Names?new TN.Names({scene:scene,track:track}):null;TN.names=names;
  const chargers=TN.Chargers?new TN.Chargers({map:map,nav:nav,getCar:()=>track.car,following:()=>follow}):null;TN.chargers=chargers;
  TN.incidentsObj=incidents;
  TN.fb=TN.Feedback?new TN.Feedback({map:map,nav:nav,getCar:()=>track.car,gps:()=>track.last,rec:()=>rec}):null;   /* (Send feedback, on the main screen) */
  if(TN.tesla&&TN.tesla.connected()) setTimeout(()=>{TN.tesla.config();},8000);   /* (the car's model and colour) */
  TN.tunnel=TN.Tunnel?new TN.Tunnel(scene,net,()=>track.cur&&track.cur.w):null;   /* (Transports Québec events, also used by the bridges card) */
  TN.bridges=TN.Bridges?new TN.Bridges({getCar:()=>track.car,gps:()=>track.last,map:map,nav:nav}):null;
  if(chargers&&map.on) map.on('moveend',()=>{try{chargers.draw(true);}catch(e){}});
  if(incidents){try{incidents.build();}catch(e){}}
  /* real weather (sky, rain, snow, fog, wet roads) */
  const weather=TN.Weather?new TN.Weather(scene,season):null;
  if(TN.ScreenDrops&&!TN.screenDrops){try{TN.screenDrops=new TN.ScreenDrops();}catch(e){}}   /* (drops on the screen when it rains or snows) */
  if(weather&&TN.settings&&TN.settings.weather===false) weather.setOn(false);
  if(settings) settings.m.weather=weather;
  /* (v260) press and hold the map 550 ms: a 3D dropped pin there with its card (layout.js TN.holdToDrop, TN.DropPin). A single tap never drops one: it only opens the card
     of a plate reader or a snow-loading street right there. */
  const dropTap=(x,y,noPin)=>{if(TN.fly&&TN.fly.on) return true;   /* (3D replay: a tap only looks around) */
    try{if(!TN.DropPin) return false;if(!TN.dropPin) TN.dropPin=new TN.DropPin({map:map,scene:scene,net:net});return TN.dropPin.tap(x,y,noPin);}catch(e){console.warn('pin',e);return false;}};
  {let tq=0,hold=null;   /* (a double-tap zooms: the tap waits 260 ms for a second one) */
   const attach=n=>{if(!TN.holdToDrop){if(n<100) setTimeout(()=>attach(n+1),100);return;}   /* (layout.js loads after this file) */
    try{hold=TN.holdToDrop(map,()=>!(nav&&nav.active),(x,y)=>{if(!dropTap(x,y)){const ll=map.unproject([x,y]);if(nav) nav.dropAt(ll.lng,ll.lat);}});}catch(e){console.warn('hold',e);}};attach(0);
   map.on('click',e=>{const t=e.originalEvent&&e.originalEvent.target;if(t&&t!==map.getCanvas()) return;if(hold&&hold.held()) return;const x=e.point.x,y=e.point.y;
     if(tq){clearTimeout(tq);tq=0;return;}tq=setTimeout(()=>{tq=0;dropTap(x,y,true);},260);});
   map.on('dblclick',()=>{if(tq){clearTimeout(tq);tq=0;}});}
  TN.app={map:map,net:net,track:track,scene:scene,rec:rec};
  const brk={t:0,v:0,d:0,k:0};let lastFollowT=null,incT=0,dispHd=null,dispX=null,dispZ=null,mvX=null,mvZ=null,mvHd=null,dX=null,dZ=null,dH=null,dV=0;
  let watchId=null,ready=false,camHd=null,lastFollowView=null,gZoom=20.5,gPitch=55,camY=0,sKmh=0,autoZoom=20.5,zMaxNow=24;

  map.on('move',()=>{lastFollowView=null;});

  /* ---------- panel ---------- */
  function panel(html,buttons){
    const p=$('panel');p.innerHTML='<div style="margin-bottom:12px">'+html+'</div>';
    const row=document.createElement('div');row.style.cssText='display:flex;gap:10px;justify-content:center;flex-wrap:wrap';
    for(const [label,fn] of buttons){const b=document.createElement('button');b.textContent=label;b.className='pbtn';b.onclick=fn;row.appendChild(b);}
    p.appendChild(row);p.style.display='block';
  }
  function hide(){$('panel').style.display='none';}
  TN.panel=panel;TN.hide=hide;

  /* ---------- road tiles: the packs around the car (about 5 x 7 km), loaded in the background ---------- */
  const ROADS='https://app.mapkoon.com/tessynav-roads/';
  const PREVIEW='https://raw.githubusercontent.com/Tessynav/tessynav-roads/preview-parking-data/';
  let idx=null,loading=new Set(),pending=[],covered=true;
  function packURL(k){const [x,y]=k.split('_').map(Number),d=idx.r3t*idx.pack;return Math.abs(d-0.02)<1e-8&&x*d>=-74&& (x+1)*d<=-73.35&&y*d>=45.35&&(y+1)*d<=45.75?PREVIEW+'p/'+k+'.json':ROADS+'p/'+k+'.json';}
  (window.TN_IDX||fetch(ROADS+'index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null)).then(j=>{idx=j;if(j){TN.mark('pack-list');setTimeout(firstPacks,0);}if(j) TN.ROADS_BUILT=j.built;if(j&&TN.Store) TN.Store.use('roads',j.built||j.v);}).catch(()=>{});
  /* the packs along a planned route, saved in advance (roads and buildings), so nothing waits for data on the way */
  TN.prefetchRoute=function(coords){
    if(!idx||!TN.Store||!coords||!coords.length) return;
    const rk=new Set(),bk=new Set(),C=TN.CELL;
    for(let i=0;i<coords.length;i+=Math.max(1,Math.floor(coords.length/600))){const [lng,lat]=coords[i];
      const px=Math.floor(Math.floor(lng/idx.r3t)/idx.pack),py=Math.floor(Math.floor(lat/idx.r3t)/idx.pack);
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++) rk.add((px+dx)+'_'+(py+dy));
      const cx=Math.floor(lng/C),cy=Math.floor(lat/C);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++) bk.add(Math.floor((cx+dx*4)/4)+'_'+Math.floor((cy+dy*4)/4));}
    TN.Store.prefetch('roads',[...rk].filter(k=>!TN.noTile('r',k,idx.built)).map(packURL));
    if(TN.BTILES) TN.Store.prefetch('bld',[...bk].filter(k=>!TN.noTile('b',k,TN.BLD_DATE)).map(k=>TN.BTILES+'b/'+k+'.json'));
    if(TN.fb) TN.fb.note('prefetch',{roads:rk.size,buildings:bk.size});
  };
  function wantPacks(lng,lat){
    if(!idx) return;
    const tx=Math.floor(lng/idx.r3t),ty=Math.floor(lat/idx.r3t),px=Math.floor(tx/idx.pack),py=Math.floor(ty/idx.pack);
    /* (v264) the start: first only the packs within 350 m, the other ones around once the city is on screen */
    const near0=TN.bootK===0?nearPacks(lng,lat):null;
    covered=idx.regions.some(r=>lng>=r.bbox[0]&&lng<=r.bbox[2]&&lat>=r.bbox[1]&&lat<=r.bbox[3]);
    track.outsideCoverage=!covered;
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      const k=(px+dx)+'_'+(py+dy);if(near0&&!near0.has(k)) continue;
      /* (not again if it's already here, on its way, waiting to be added, or being added right now) */
      if(net.packs.has(k)||loading.has(k)||pending.some(q=>q[0]===k)||(net.inAdd&&net.inAdd.has(k))) continue;
      loading.add(k);
      /* (from Tessy's storage when already saved; downloaded and saved otherwise) */
      (async()=>{if(TN.noTile('r',k,idx.built)) return {missing:true};   /* (Dec 26: open river, nothing to ask for) */
        const url=packURL(k);const get=u=>TN.Store?TN.Store.json('roads',u):fetch(u).then(r=>r.status===404?{missing:true}:(r.ok?r.json():null));if(url.startsWith(PREVIEW)&&!TN.noTile('v',k)){try{const p=await get(url);if(p&&!p.missing&&Array.isArray(p.w)&&p.w.length)return p;}catch(e){}}return get(ROADS+'p/'+k+'.json');})().then(P=>{
        if(P&&P.missing) P={w:[],b:[]};
        loading.delete(k);if(P) pending.push([k,P]);if(!loading.size&&!net.packs.size) addPending();   /* (v264: the first ones at once, not at the next 0.6 s) */
      }).catch(()=>loading.delete(k));
    }
    /* forget packs far behind */
    const neighborhoodReady=[-1,0,1].every(dx=>[-1,0,1].every(dy=>net.packs.has((px+dx)+'_'+(py+dy))));
    if(!net.job&&neighborhoodReady) for(const k of [...net.packs.keys()]){const [x,y]=k.split('_').map(Number);if(Math.abs(x-px)>2||Math.abs(y-py)>2){net.dropPack(k,true);if(!net._dirty) net.dirtyT=Date.now();net._dirty=true;}}
  }
  function nearPacks(lng,lat){const s=new Set(),dy=350/111320,dx=dy/Math.cos(lat*Math.PI/180),D=idx.r3t*idx.pack;for(const a of [-dx,dx]) for(const b of [-dy,dy]) s.add(Math.floor((lng+a)/D)+'_'+Math.floor((lat+b)/D));return s;}
  function firstPacks(){const fix=track.good||track.last,c=map.getCenter();if(fix&&fix.acc<=60&&Number.isFinite(fix.x)) wantPacks(...TN.fromLocal(fix.x,fix.z));else wantPacks(c.lng,c.lat);}
  function addPending(){
    /* add the packs that arrived, then rebuild the network in small steps (see the main loop) */
    if(net.job||(!pending.length&&!net._dirty)) return;
    const t0=performance.now();
    /* (the new tiles are added in small slices by the main loop, together with the network rebuild) */
    const fresh=pending.splice(0).filter(q=>!net.packs.has(q[0]));
    if(!fresh.length&&!net._dirty) return;   /* (nothing new: no rebuild) */
    /* tiles dropped far behind: forgetting them waits for the next new tiles (one rebuild instead of two), at most a minute */
    if(!fresh.length&&Date.now()-(net.dirtyT||0)<60000) return;
    net._dirty=false;net.startAdd(fresh);if(!net.packs.size) TN.mark('packs-in');
    TN.prof('network',performance.now()-t0);
  }
  setInterval(addPending,600);

  /* ---------- GPS ---------- */
  let lastObservation=-Infinity,lastLocationWrite=0,pendingLocation=null,savedLocation=null;
  function persistLiveLocation(now,force=false){
    if(!pendingLocation||!force&&now-lastLocationWrite<1000)return;
    lastLocationWrite=now;
    const value=JSON.stringify(pendingLocation);
    if(value!==savedLocation){
      try{localStorage.setItem('lastPos',value);savedLocation=value;}catch(e){}
    }
  }
  addEventListener('pagehide',()=>persistLiveLocation(Date.now(),true));
  function onPos(p){
    const c=p.coords,now=Date.now();
    if(!c||!Number.isFinite(c.latitude)||Math.abs(c.latitude)>90||
       !Number.isFinite(c.longitude)||Math.abs(c.longitude)>180||
       !Number.isFinite(c.accuracy)||c.accuracy<0)return false;
    rec.gps(c);
    const observation=track.isHybrid?TN.hybridFixTime(TN.replay?p.replayTime:p.timestamp,now,lastObservation,c.speed):now;
    // Match the time the vehicle was observed. Batched callbacks must not
    // turn a sequence of fixes into several positions at the same instant.
    const stamp=observation;
    if(stamp!==null){
      lastObservation=observation;
      track.gps(stamp,c.longitude,c.latitude,c.accuracy,c.speed==null?null:c.speed*(TN.replay?TN.replay.k:1),c.heading,now);
      if(track.isHybrid)TN.tunnel?.rememberFix(track.good);
      const accepted=track.isHybrid?track.good?.t===stamp:track.last?.t===now;
      if(!TN.replay&&accepted&&c.accuracy<=30){
        gpsAcceptedT=now;gpsRestarts=0;
        try{localStorage.setItem('tn2_gpsok','1');}catch(e){}
      }
    }
    if(rec.rec)rec.gpsDiagnostic(TN.replay?'replay':'browser-geolocation',p.timestamp??null,now,
      stamp!==null&&track.last?.t===now?now:null,
      stamp!==null&&track.good?.t===stamp?(track.fixPending?'pending-worker':stamp):null);
    if(stamp===null)return;
    if(garage){try{garage.fix(c.accuracy,c.speed);}catch(e){}}
    if(TN.habits){try{TN.habits.pos(c.longitude,c.latitude,c.speed,c.accuracy);}catch(e){}}   /* (a replay at 2x or 4x: the car moves that much faster) */
    $('speed').innerHTML=TN.speedNum((c.speed||0)*3.6)+' <small>'+TN.speedUnit()+'</small>';
    const car=track.car;
    /* status pill: the road you're on, then the GPS accuracy */
    const esc=t=>String(t).replace(/[<>&]/g,'');
    const road=car&&car.snapped?(car.w&&car.w.name?esc(car.w.name):({motorway:'Highway',trunk:'Highway',primary:'Main street',secondary:'Street',tertiary:'Street',minor:'Street',service:'Service road'}[car.cls]||'Road')):null;
    if(TN.inGarage) $('status').innerHTML=TN.garageMsg||'Underground parking';
    /* (the Tesla says 10000 m for a second or two under overpasses while its position is still fine: the status
       keeps what it said, instead of flashing "Finding your car… GPS 10000 m") */
    else if(c.accuracy>=9999&&road){}
    else if(c.accuracy>60) $('status').innerHTML='Finding your car… <span class="g">GPS '+(c.accuracy>=9999?'searching':Math.round(c.accuracy)+' m')+'</span>';
    else $('status').innerHTML=(road||'Finding the road…')+' <span class="g">· GPS '+Math.round(c.accuracy)+' m'+(covered?'':' · outside the map')+'</span>';
    if(!TN.replay&&c.accuracy<=30&&track.hd!=null&&!track.rev&&(c.speed||0)>1) TN.keepHd(track.last.x,track.last.z,track.hd,now);
    if(!TN.replay&&c.accuracy<100){
      pendingLocation=[+c.longitude.toFixed(5),+c.latitude.toFixed(5)];
      persistLiveLocation(now);
    }
    if(follow) wantPacks(c.longitude,c.latitude);
  }
  let gpsStartT=0,gpsRestarts=0,gpsAcceptedT=0,gpsGeneration=0,gpsDenied=false;
  function stopGpsWatch(){
    ++gpsGeneration;
    try{if(watchId!==null&&watchId>=0)navigator.geolocation.clearWatch(watchId);}catch(e){}
    watchId=null;
  }
  function startGpsWatch(){
    if(watchId!==null||TN.replay||gpsDenied)return;
    if(TN.driveCard&&TN.driveCard.shared){TN.driveCard.shared.then(startGpsWatch);return;}   /* (a drive card opened from its QR code: no location question over it) */
    if(!navigator.geolocation){$('status').textContent='Location unavailable in this browser';return;}
    gpsStartT=Date.now();
    const generation=++gpsGeneration;
    try{
      watchId=navigator.geolocation.watchPosition(p=>{
        if(!TN.replay&&generation===gpsGeneration)onPos(p);
      },error=>{
        if(TN.replay||generation!==gpsGeneration)return;
        if(error?.code===1){
          stopGpsWatch();gpsDenied=true;
          $('status').textContent='Location permission denied · tap Recenter to retry';
        }else if(!track.car){
          $('status').textContent='Waiting for GPS · retrying';
        }
      },{enableHighAccuracy:true,maximumAge:0,timeout:15000});
    }catch(e){$('status').textContent='Location unavailable · tap Recenter to retry';}
  }
  function startFollow(){
    follow=true;userZoom=0;$('btn').classList.remove('free');
    if(ready&&(!track.car||track.car.x==null)){
      let c=null;try{c=JSON.parse(localStorage.getItem('lastPos')||'null');}catch(e){}
      try{map.easeTo({center:c||map.getCenter(),zoom:18.5,pitch:60,duration:900});}catch(e){}
    }
    startGpsWatch();
  }
  function restartGps(){
    stopGpsWatch();lastObservation=-Infinity;startGpsWatch();
  }
  // Recover watches with callbacks that are silent, stale or too rough
  // to place the car. Background retries preserve the user's camera.
  setInterval(()=>{
    if(watchId===null||TN.replay||gpsDenied)return;
    const now=Date.now();
    if(now-gpsStartT<=15000||now-gpsAcceptedT<=15000)return;
    if(gpsRestarts<5){gpsRestarts++;restartGps();}
    else if(!track.car)$('status').textContent='GPS unavailable · tap Recenter to retry';
  },4000);
  $('btn').onclick=()=>{
    gpsDenied=false;
    if(watchId!==null&&!TN.replay&&Date.now()-Math.max(gpsStartT,gpsAcceptedT)>15000){gpsRestarts=0;restartGps();}
    startFollow();
  };
  /* start following Tessy by itself when location is already allowed (no Start tap needed);
     the first time on a new device, the Start button asks for permission as before */
  /* ---- filming mode (?orbit=olympic): for the TikTok / Reels videos. The camera circles one landmark slowly, like a
     drone shot, with every button and panel hidden and no GPS. Tap the screen to pause / resume the turn.
     Names: olympic, saputo, biosphere, julep, champlain, jacquescartier, victoria.
     Extras: &spin=8 (degrees a second, minus turns the other way; 6 by default), &zoom=16.5, &pitch=65. */
  TN.ORBITS={
    olympic:{c:[-73.551575,45.557861],z:16.4,p:62},
    saputo:{c:[-73.55285,45.56265],z:16.9,p:60},
    biosphere:{c:[-73.531746,45.514164],z:17.4,p:60},
    julep:{c:[-73.6568,45.4957],z:18.4,p:62},
    champlain:{c:[-73.5048,45.4679],z:16.0,p:66},
    jacquescartier:{c:[-73.53973,45.52231],z:16.0,p:64},
    victoria:{c:[-73.52114,45.49441],z:16.0,p:64}
  };
  TN.ORBITS.orange=TN.ORBITS.julep;TN.ORBITS.cartier=TN.ORBITS.jacquescartier;TN.ORBITS.stadium=TN.ORBITS.olympic;
  TN.ORBIT=null;
  (function orbitMode(){
    const q=location.search,m=q.match(/[?&]orbit=([a-z]+)/i);if(!m||!(globalThis.TN_LAB&&TN_LAB())) return;   /* (filming: beta or Admin Mode) */
    const S=TN.ORBITS[m[1].toLowerCase()];if(!S) return;
    const num=(k,d)=>{const r=q.match(new RegExp('[?&]'+k+'=(-?[0-9.]+)'));const v=r?parseFloat(r[1]):NaN;return isFinite(v)?v:d;};
    const O=TN.ORBIT={c:S.c,z:num('zoom',S.z),p:Math.min(80,num('pitch',S.p)),spin:num('spin',6),b:num('bearing',0),paused:false};
    document.body.classList.add('tn-orbit');
    const st=document.createElement('style');
    st.textContent='body.tn-orbit>*:not(#map):not(script):not(template):not(style){display:none!important}';
    document.head.appendChild(st);
    try{for(const h of ['dragPan','dragRotate','scrollZoom','touchZoomRotate','doubleClickZoom','keyboard','touchPitch']) map[h]&&map[h].disable();}catch(e){}
    map.jumpTo({center:O.c,zoom:O.z,pitch:O.p,bearing:O.b});
    map.getCanvasContainer().addEventListener('click',()=>{O.paused=!O.paused;});
    let t0=0,startAt=0;
    const step=t=>{requestAnimationFrame(step);
      if(!ready) return;
      if(!startAt){startAt=t+2500;wantPacks(O.c[0],O.c[1]);}
      const dt=t0?Math.min(0.1,(t-t0)/1000):0;t0=t;
      if(t>startAt&&!O.paused) O.b=(O.b+O.spin*dt+360)%360;
      map.jumpTo({center:O.c,zoom:O.z,pitch:O.p,bearing:O.b});};
    requestAnimationFrame(step);
  })();
  /* ---- blinker test (?blinktest=1): for filming. The 3D car signals left for 4 s, pauses, then right for 4 s, over and
     over, without navigation. Works parked, and during a trip replay (the car drives with its blinkers going). */
  if(/[?&]blinktest=1/.test(location.search)&&(globalThis.TN_LAB&&TN_LAB())){
    const seq=[[-1,4000],[0,1200],[1,4000],[0,1200]];let si=0;
    const nextB=()=>{if(!(TN.navActive)){TN.blink=seq[si][0];}const d=seq[si][1];si=(si+1)%seq.length;setTimeout(nextB,d);};
    setTimeout(nextB,2000);
  }
  (function autoStart(){
    if(TN.ORBIT) return;   /* (filming mode: no GPS, the camera circles a landmark instead) */
    if(TN.PEEK){$('btn').classList.add('free');try{new maplibregl.Marker({color:'#22d3ee'}).setLngLat(TN.PEEK.ll).addTo(map);}catch(e){}return;}   /* (a spot to look at: no GPS until Recenter) */
    let ok=false;try{ok=localStorage.getItem('tn2_gpsok')==='1';}catch(e){}
    // Map and model downloads must not block the GPS watch.
    const go=()=>{if(watchId===null){$('status').textContent='Finding your car…';startFollow();}};
    if(navigator.permissions&&navigator.permissions.query){
      navigator.permissions.query({name:'geolocation'}).then(r=>{if(r.state==='granted'||(ok&&r.state!=='denied')) go();}).catch(()=>{if(ok) go();});
    }else if(ok) go();
  })();
  /* using the screen while following:
     - pinch / zoom buttons / scroll: your zoom is kept as an offset, and the map keeps following the car
     - dragging, rotating or tilting by hand: following pauses so you can look around; Recenter brings it back */
  map.on('zoom',e=>{if(follow&&e.originalEvent) userZoom=Math.max(-4,Math.min(3,map.getZoom()-autoZoom));});
  /* zoom buttons (like Codriver's): they always work, even where the screen's pinch gesture doesn't reach the map */
  $('zin').onclick=()=>{userZoom=Math.min(3,userZoom+0.5);if(!follow) map.easeTo({zoom:map.getZoom()+0.5,duration:300});};
  $('zout').onclick=()=>{userZoom=Math.max(-4,userZoom-0.5);if(!follow) map.easeTo({zoom:map.getZoom()-0.5,duration:300});};
  /* ---------- compass: a small round dial above Recenter. The red needle always points north and the letter shows the
     direction you're heading (N, NE, E...). Tap it while looking around the map to turn the map north-up. It only
     changes when the map turns (a tiny drawing), so it costs nothing noticeable. ?compass=0 hides it. ---------- */
  if(!/[?&]compass=0/.test(location.search)) try{
    const cs=document.createElement('style');cs.textContent='#tn-compass{position:absolute;right:24px;bottom:172px;width:48px;height:48px;border-radius:50%;z-index:5;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;border:0}'+
      '#tn-compass b{position:absolute;bottom:-17px;left:50%;transform:translateX(-50%);font:700 11px system-ui,sans-serif;color:var(--tn-text,#fff);text-shadow:0 1px 3px rgba(0,0,0,.6)}'+
      'body.tn-film #tn-compass{visibility:hidden!important}@media (max-width:700px){#tn-compass{bottom:176px;right:20px}}';
    document.head.appendChild(cs);
    const el=document.createElement('button');el.id='tn-compass';el.className='hud notr';el.setAttribute('aria-label','Compass');
    el.innerHTML='<svg width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="1.5"/>'+
      '<path d="M20 4l5 16h-10z" fill="#e5534b"/><path d="M20 36l5-16h-10z" fill="currentColor" fill-opacity=".55"/><circle cx="20" cy="20" r="2.2" fill="currentColor"/>'+
      '<text x="20" y="13.5" text-anchor="middle" font-size="7" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">N</text></svg><b></b>';
    document.body.appendChild(el);
    const svg=el.querySelector('svg'),lab=el.querySelector('b'),DIRS=['N','NE','E','SE','S','SW','W','NW'];let lastB=null;
    const upd=()=>{const b=map.getBearing();if(lastB!=null&&Math.abs(b-lastB)<0.5) return;lastB=b;
      svg.style.transform='rotate('+(-b)+'deg)';lab.textContent=DIRS[Math.round((((b%360)+360)%360)/45)%8];};
    map.on('rotate',upd);map.on('load',upd);upd();
    el.onclick=ev=>{ev.stopPropagation();if(follow){lab.style.color='#2f6fe4';setTimeout(()=>{lab.style.color='';},600);return;}
      map.easeTo({bearing:0,duration:600});};
  }catch(e){}
  map.on('dragstart',e=>{if(e.originalEvent){follow=false;try{TN.setLite&&TN.setLite(false);}catch(e2){}}});
  for(const ev of ['zoomstart','rotatestart','pitchstart']) map.on(ev,e=>{if(e.originalEvent){follow=false;$('btn').classList.add('free');}});
  /* touching the map (finger or mouse) pauses following right away, so you can drag, pinch, rotate and tilt freely;
     Recenter brings the following back. (Waiting for the map's own gesture events did not work while the camera was
     being moved every frame.) The + and - buttons keep following. */
  let lastTouchT=0,ringShown=-1;
  const pauseFollow=()=>{lastTouchT=performance.now();if(follow){follow=false;$('btn').classList.add('free');}};
  const cv=map.getCanvasContainer();
  cv.addEventListener('pointerdown',pauseFollow,{passive:true});
  cv.addEventListener('touchstart',pauseFollow,{passive:true});
  cv.addEventListener('wheel',pauseFollow,{passive:true});
  /* (still touching or dragging the map counts as using it) */
  cv.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch') lastTouchT=performance.now();},{passive:true});
  /* back to the car by itself after a touch: 8 s after the last touch while driving, 30 s when stopped or parked,
     with or without navigation; a ring around the Recenter button fills up as it's about to come back. Not while a
     search, its results or a route overview is open. */
  const autoRecenter=()=>{
    const btn=$('btn');if(!btn) return;
    let k=0;
    if(!follow&&lastTouchT&&track.car&&track.car.x!=null){
      const busy=(nav&&((nav.res&&nav.res.style.display!=='none'&&nav.res.childElementCount)||(nav.ov&&nav.ov.style.display!=='none')))||
        (document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName));
      if(busy) lastTouchT=performance.now();
      else{const v=track.last?track.last.v:0,lim=v>2?8000:30000,el=performance.now()-lastTouchT;
        if(el>=lim){lastTouchT=0;startFollow();}else k=Math.max(0,(el-(lim-4000))/4000);}
    }
    const q=Math.round(k*20)/20;if(q!==ringShown){ringShown=q;btn.style.setProperty('--tnRing',q);btn.classList.toggle('ring',q>0);}
  };
  map.on('rotatestart',e=>{if(e.originalEvent) follow=false;});
  map.on('pitchstart',e=>{if(e.originalEvent) follow=false;});

  /* ---------- recording ---------- */
  TN.recorder=rec;
  /* while recording, the button shows the time since the recording started (minutes:seconds), so a moment can be
     pointed out ("at 12:30 I turned on ..."); the same time is what the recording uses */
  let recTick=null;
  TN.configurePrivateVideo=()=>{
    panel('<b>Private video</b><br><small>Enter the existing video upload password. Leave blank to disable video on this browser. The trip password encrypts the recording.</small>'+
      '<br><input id="tn-video-pass" type="password" autocomplete="off" aria-label="Video upload password">',
      [['Save',()=>{const input=$('tn-video-pass');try{TN.videoQueue.configure(input.value);hide();}
         catch{panel('Video configuration could not be saved in this browser.',[['Close',hide]]);}}],['Cancel',hide]]);
  };
  const recTime=()=>{const s=Math.max(0,Math.floor((Date.now()-rec.t0)/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
  $('rec').onclick=async(ev,force)=>{
    if(!rec.rec&&!TN.isAdmin()) return;   /* (Dec 25: recording is for Admin Mode only) */
    /* (a drive not uploaded yet: offered first, so a new recording doesn't replace it) */
    if(!rec.rec&&!force){const old=rec.saved();if(old&&old.g&&old.g.length>50&&!(TN.recs&&await TN.recs.has(old.start))){panel('Your last drive ('+Math.round((old.dur||0)/60000)+' min) isn’t uploaded yet.',
      [['Upload it',()=>uploadTrip(old)],['Record anyway',async()=>{hide();try{if(TN.trips) await TN.trips.keep(TN.up.name(old),old);}catch(e){}   /* (its trace stays in the Trips list) */
        try{localStorage.removeItem('tn2_rec');}catch(e){}$('rec').onclick(null,true);}],['Close',hide]]);return;}}
    if(!rec.rec){rec.start();try{if(nav&&nav.active) nav.noteRoute();}catch(e){}$('rec').textContent='■ Stop 0:00';$('rec').style.color='#ff6b6b';$('rec').classList.add('on');
      recTick=setInterval(()=>{if(rec.rec) $('rec').textContent='■ Stop '+recTime();},1000);return;}
    if(recTick){clearInterval(recTick);recTick=null;}
    const trip=rec.stop();$('rec').textContent='● Record';$('rec').style.color='';$('rec').classList.remove('on');
    try{if(TN.recs) TN.recs.finish(trip).catch(e=>console.warn('trip save',e));}catch(e){}   /* (v251: all of it, before any popup: it stays in Trips whatever happens next) */
    try{if(TN.trips) TN.trips.keep(TN.up.name(trip),trip);}catch(e){}   /* (a small copy of the trace stays here, for 3D Replay and Share Card) */
    uploadTrip(trip);
  };
  async function uploadTrip(trip,after){
    panel('Encrypting and uploading…',[]);
    try{if(trip.info?.video)await rec.videoDone;const name=await TN.up.upload(trip);
      /* remember it in this car's list of recordings (Trips button) */
      try{localStorage.removeItem('tn2_rec');}catch(e){}
      try{const own=TN.up.name(trip);if(TN.trips){await TN.trips.keep(name,trip);if(name!==own) await TN.trips.del(own);}if(TN.recs) await TN.recs.uploaded(trip.start,name);}catch(e){}
  try{const L=JSON.parse(localStorage.getItem('tn2_trips')||'[]');L.unshift({n:name,t:Date.now(),d:Math.round((trip.dur||0)/60000)});localStorage.setItem('tn2_trips',JSON.stringify(L.slice(0,40)));}catch(e){}
if(after){after(name);return;}
panel('Uploaded! Trip name:<br><b style="font-size:22px">'+name+'</b><br><small>Send this name to Claude. It is in Trips too, with its video.</small>',[['QR Transfer',()=>showTripQR(name)],['Open Trips',showTrips],['Private video',()=>TN.configurePrivateVideo()],['Close',hide]]);}
    catch(e){panel('Upload failed:<br><small>'+String(e.message||e)+'</small><br><small>Your drive is saved in Trips, with its replay and video. You can upload it from there later.</small>',[['Open Trips',showTrips],['Try again',()=>uploadTrip(trip,after)],['Set up',()=>upCode(trip)],['Private video',()=>TN.configurePrivateVideo()],['Close',hide]]);}
  }
  /* (Nov 21: upload setup in the car with the short code from the phone) */
  function upCode(trip){
    const st='display:block;width:260px;max-width:80vw;margin:8px auto;padding:9px;font-size:16px;border-radius:8px;border:0';
    panel('<b>Connect Trips</b><br><small>Generate a pairing code on your phone using this same development app.</small>'+
      '<input id="up-code" placeholder="12-character code" autocomplete="off" autocapitalize="off" style="'+st+'">'+
      '<input id="up-cpass" type="password" placeholder="Trip password" autocomplete="off" style="'+st+'">',
      [['Connect',async()=>{const code=$('up-code').value.trim().toLowerCase(),pass=$('up-cpass').value;if(!code||!pass)return;
        panel('Connecting…',[]);
        try{await TN.up.useCode(code,pass);if(trip)uploadTrip(trip);else showTrips();}
        catch(e){panel('Could not connect: '+String(e.message||e).replace(/[<>&]/g,''),[['Try again',()=>upCode(trip)],['Close',hide]]);}
      }],['Share from phone',shareTripCode],['Close',hide]]);
  }
  function shareTripCode(){
    const st='display:block;width:260px;max-width:80vw;margin:8px auto;padding:9px;font-size:16px;border-radius:8px;border:0';
    panel('<b>Share to car (phone only)</b><br><small>Use your existing credentials. They are never embedded in the application.</small>'+
      '<input id="pair-token" type="password" placeholder="GitHub token" autocomplete="off" style="'+st+'">'+
      '<input id="pair-pass" type="password" placeholder="Trip password" autocomplete="off" style="'+st+'">'+
      '<input id="pair-admin" type="password" placeholder="Pairing admin secret" autocomplete="off" style="'+st+'">',
      [['Generate code',async()=>{const token=$('pair-token').value.trim()||TN.up.get('token'),pass=$('pair-pass').value||TN.up.get('pass'),admin=$('pair-admin').value;if(!token||!pass||!admin)return;
        panel('Creating encrypted code…',[]);
        try{const code=await TN.up.shareCode(token,pass,admin);panel('<b style="font-size:26px;user-select:all">'+code+'</b><br><small>Enter on your Tesla within five minutes.</small>',[['Close',hide]]);}
        catch(e){panel('Could not create code: '+String(e.message||e).replace(/[<>&]/g,''),[['Try again',shareTripCode],['Close',hide]]);}
      }],['Close',hide]]);
  }
  /* ---------- Trips: the list of recordings ---------- */
  function tripLabel(n){const m=n.match(/trip-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})/);if(!m) return '';
    const d=new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]);return d.toLocaleDateString('en-CA',{month:'short',day:'numeric'})+' \u00b7 '+m[4]+':'+m[5];}
  /* (v169) "Phone QR": one scan on the phone downloads this trip's diagnostics file. The link carries the access token and the
     password in the part after the #, which the phone's browser never sends to any server. */
  function showTripQR(tripName){
    const token=TN.up.get('token');let pass=TN.up.get('pass');try{if(!pass) pass=sessionStorage.getItem('tn_rp_pass')||'';}catch(e){}
    if(!token||!pass){panel('Pair this browser with your trips repository first (and open one trip so the password is known).',[['Close',hide]]);return;}
    const url=location.origin+location.pathname+'?dltrip='+encodeURIComponent(tripName)+'#t='+encodeURIComponent(token)+'&p='+encodeURIComponent(pass);
    let img='',px=240;
    try{const q=TN.qrLib(0,'L');q.addData(url,'Byte');q.make();const n=q.getModuleCount(),cell=Math.max(3,Math.floor(240/n));img=q.createDataURL(cell,0);px=n*cell;}catch(e){panel('Couldn’t make the QR code: '+String(e.message||e).replace(/[<>&]/g,''),[['Close',hide]]);return;}
    panel('<div style="text-align:center"><img alt="QR code" src="'+img+'" style="width:'+px+'px;height:'+px+'px;box-sizing:content-box;padding:12px;background:#fff;border-radius:12px;image-rendering:pixelated"><br>Scan with your phone camera to download this trip recording<br><small>This code holds your access: don’t share a photo of it.</small></div>',[['Close',hide]]);
  }
  /* (v251) the video of a recording, kept in this browser: played here, or saved as a file */
  let vidUrl=null;
  async function showTripVideo(n){
    const fr=TN.LANG==='fr',back=[[fr?'Retour':'Back',showTrips],[fr?'Fermer':'Close',hide]];panel(fr?'Ouverture de la vid\u00e9o\u2026':'Opening the video\u2026',[]);
    const m=TN.recs&&await TN.recs.find(n),b=TN.recs&&await TN.recs.video(n);if(vidUrl){URL.revokeObjectURL(vidUrl);vidUrl=null;}
    if(!b){panel(m&&m.video&&m.video.gone?(fr?'Cette vid\u00e9o a \u00e9t\u00e9 retir\u00e9e pour faire de la place aux plus r\u00e9centes. La relecture 3D reste.':'This video was removed to make room for newer ones. Its 3D replay is still here.'):
      (fr?'Pas de vid\u00e9o de ce trajet sur cet appareil. Les vid\u00e9os restent dans la voiture qui a enregistr\u00e9.':'There is no video of this trip on this device. Videos stay in the car that recorded them.'),back);return;}
    vidUrl=URL.createObjectURL(b);const file='mapkoon-'+n+'.webm',mb=(b.size/1e6).toFixed(b.size<1e7?1:0);
    panel('<div class="notr"><b>'+n+'</b><br><video id="tn-tvid" src="'+vidUrl+'" controls playsinline style="display:block;width:min(560px,72vw);max-height:46vh;margin:10px auto 6px;border-radius:12px;background:#bcd7ef"></video><small>'+(fr?'La carte 3D du trajet \u00b7 ':'The 3D map of the drive \u00b7 ')+mb+(fr?' Mo \u00b7 WebM':' MB \u00b7 WebM')+'</small></div>',
      [[fr?'T\u00e9l\u00e9charger la vid\u00e9o':'Download Video',()=>{const a=document.createElement('a');a.href=vidUrl;a.download=file;document.body.appendChild(a);a.click();a.remove();}]].concat(back));
  }
  /* QR Transfer: the phone downloads the recording from the private trips repository, so one that isn't there yet is uploaded first */
  async function qrTransfer(n,up){
    const fr=TN.LANG==='fr';if(up){showTripQR(n);return;}
    const trip=TN.recs&&await TN.recs.data(n)||(rec.rec?null:rec.saved()),mine=trip&&TN.up.name(trip)===n;
    if(mine&&TN.up.get('token')&&TN.up.get('pass')){uploadTrip(trip,showTripQR);return;}
    if(!mine&&TN.up.get('token')){showTripQR(n);return;}
    panel(fr?'Le transfert passe par votre d\u00e9p\u00f4t de trajets priv\u00e9 : connectez-le une fois. Sans lui, le code de la carte \u00e0 partager envoie le r\u00e9sum\u00e9 au t\u00e9l\u00e9phone.':'The transfer goes through your private trips repository: connect it once. Without it, the Share Card\u2019s own QR code sends the summary to your phone.',
      [[fr?'Connecter':'Connect',()=>upCode(mine?trip:null)],[fr?'Partager':'Share Card',()=>openTrip(n,'card')],[fr?'Retour':'Back',showTrips]]);
  }
  async function showTrip(n,local){
    /* only on this device: what works without the trips repository */
    if(local){const fr=TN.LANG==='fr',s=await (async()=>TN.recs&&await TN.recs.data(n)||(rec.rec?null:rec.saved()))(),mine=s&&s.g&&TN.up.name(s)===n;
      panel('<div class="notr"><b style="font-size:22px;user-select:all">'+n+'</b><br><small>'+(mine?(fr?'Pas encore t\u00e9l\u00e9vers\u00e9, gard\u00e9 sur cet appareil.':'Not uploaded yet, kept on this device.'):(fr?'Gard\u00e9 sur cet appareil.':'Kept on this device.'))+'</small></div>',
        [[fr?'Relecture 3D':'3D Replay',()=>openTrip(n,'fly')],[fr?'Partager':'Share Card',()=>openTrip(n,'card')]].concat(mine?[['Upload it',()=>uploadTrip(s)]]:[],[['Back',showTrips],['Close',hide]]));return;}
    panel('Trip name:<br><b style="font-size:22px;user-select:all">'+n+'</b><br><small>Send this name to Claude.</small>',
      [['\u25b6 Replay',()=>replay(n)],['Phone QR',()=>showTripQR(n)],['Export diagnostics',()=>replay(n,undefined,true)],['Copy',()=>{try{navigator.clipboard.writeText(n).then(()=>panel('Copied:<br><b>'+n+'</b>',[['Close',hide]]),()=>{});}catch(e){}}],['Back',showTrips],['Close',hide]]);
  }
  /* ---------- Replay: play a recorded drive back on this screen (for videos, and to look at a moment again) ----------
     The recorded GPS goes through the same tracking, map and 3D as a live drive, so it looks like it did that day.
     Play / pause, a timeline to jump anywhere, 1x 2x 4x, and Film mode: every button hidden, only the map, car and
     buildings (tap the screen to bring the bar back for 3 s). The real GPS is ignored while replaying; X reloads the app. */
  /* a trip from the trips repository, unlocked with the trip password (asked for when it isn't known: again(password) starts over); null when it
     couldn't be opened, and then the panel says why */
  async function fetchTrip(n,passTry,again){
    {const s=TN.recs&&await TN.recs.data(n)||(rec.rec?null:rec.saved());if(s&&s.g&&TN.up.name(s)===n) return s;}   /* (a drive not uploaded yet: it is right here) */
    let pass=passTry||TN.up.get('pass');try{if(!pass) pass=sessionStorage.getItem('tn_rp_pass')||'';}catch(e){}
    if(!pass){
      panel('Trip password<br><small>The password the recordings are locked with (kept only until this page closes).</small><br><input id="tn-rpp" type="password" style="margin-top:10px;width:90%;font-size:18px;padding:10px;border-radius:10px;border:1px solid var(--tn-line);background:transparent;color:inherit">',
        [['Open',()=>{const v=($('tn-rpp')||{}).value||'';if(v) again(v);}],['Cancel',hide]]);
      setTimeout(()=>{try{$('tn-rpp').focus();}catch(e){}},50);return null;}
    panel('Loading '+n+'…',[]);
    let trip=null;
    try{const token=TN.up.get('token');const r=await fetch('https://api.github.com/repos/Tessynav/tessynav-trips/contents/trips/'+encodeURIComponent(n)+'.json',{cache:'no-store',headers:{Accept:'application/vnd.github.raw+json',...(token?{Authorization:'Bearer '+token}:{})}});
      if(!r.ok) throw new Error('not found ('+r.status+')');
      const e=await r.json(),b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
      const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
      const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b(e.salt),iterations:e.iter||200000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
      let d;try{d=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b(e.iv)},key,b(e.data)));}
      catch(x){try{sessionStorage.removeItem('tn_rp_pass');}catch(y){}panel('That password doesn’t open this trip.',[['Try again',()=>again('')],['Close',hide]]);return null;}
      if(e.gz) d=new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
      trip=JSON.parse(new TextDecoder().decode(d));
      try{sessionStorage.setItem('tn_rp_pass',pass);}catch(x){}
    }catch(err){panel('Couldn’t load this trip: '+String(err.message||err).replace(/[<>&]/g,''),[['Back',showTrips],['Close',hide]]);return null;}
    return trip;
  }
  /* 3D Replay / Share Card (trip3d.js): the trace kept here, else the trip downloaded once */
  async function openTrip(n,kind,passTry){
    if(kind==='fly'&&rec.rec){panel('Stop the recording first, then replay.',[['Close',hide]]);return;}
    const go=t=>{if(kind==='card'){TN.driveCard.open(t);return;}
      if(nav&&(nav.active||nav.route)){panel(TN.LANG==='fr'?'La relecture 3D terminera l\u2019itin\u00e9raire en cours.':'3D Replay will end your current route.',[[TN.LANG==='fr'?'Terminer et relire':'End route and replay',()=>{hide();nav.end('replay');TN.fly.open(t);}],['Cancel',hide]]);return;}
      TN.fly.open(t);};
    if(n===TN.trips.DEMO){go(TN.trips.demo());return;}
    let t=await TN.trips.get(n);
    if(!t&&TN.recs){const m=await TN.recs.find(n);if(m&&!m.up&&!(await TN.recs.data(n))){panel(TN.LANG==='fr'?'L\u2019enregistrement s\u2019est arr\u00eat\u00e9 avant que le GPS soit gard\u00e9. Sa vid\u00e9o est l\u00e0.':'This recording was cut off before its GPS was kept. Its video is here.',[['Back',showTrips],['Close',hide]]);return;}}
    if(!t){const trip=await fetchTrip(n,passTry,p=>openTrip(n,kind,p));if(!trip) return;t=await TN.trips.keep(n,trip);}
    if(!t){panel('This trip has no GPS to replay.',[['Back',showTrips],['Close',hide]]);return;}
    hide();go(t);
  }
  async function replay(n,passTry,exportOnly=false){
    if(rec.rec){panel('Stop the recording first, then replay.',[['Close',hide]]);return;}
    const trip=await fetchTrip(n,passTry,p=>replay(n,p,exportOnly));if(!trip) return;
    if(exportOnly){
      const data={v:trip.v,start:trip.start,dur:trip.dur,g:trip.g,f:trip.f,p:trip.p,e:trip.e,x:trip.x,n:trip.n,diag:trip.diag,video:trip.info?.video};
      const blob=new Blob([JSON.stringify(data)],{type:'application/json'});
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download=n+'-diagnostics.json';a.textContent='Download diagnostics JSON';
      panel('Diagnostics decrypted locally. This file contains private location data. Share only if you choose.',[['Download',()=>{document.body.appendChild(a);a.click();a.remove();}],['Back',()=>{URL.revokeObjectURL(url);showTrip(n); }]]);
      setTimeout(()=>URL.revokeObjectURL(url),300000);return;
    }
    const delivery=new Map((trip.diag?.fixes||[]).map(entry=>[entry[0],entry]));
    const g=(trip.g||[]).map((r,i)=>{
      if(!r)return r;
      const row=delivery.get(i),t=row?.[2],arrival=row?.[3]-trip.start;
      return Number.isFinite(arrival)&&Math.abs(arrival-r[0])<=100?[arrival,...r.slice(1),t??null]:r;
    }).filter(r=>r&&r[1]!=null&&r[2]!=null);
    if(g.length<10){panel('This trip has no GPS to replay.',[['Close',hide]]);return;}
    hide();startReplay(g,n,trip.start,trip.n||[],trip.diag?.initial);
  }
  function resetTrack(reason){
    const f=new TN.Track(net);for(const k of Object.keys(track)) delete track[k];Object.assign(track,f);
    lastObservation=-Infinity;
    if(TN.tunnel){TN.tunnel.fixes=[];TN.tunnel.observation=null;}
    wireDiagnostic();rec.event('pose-reset',reason);
  }
  /* 3D Replay takes the map over (trip3d.js TN.fly) and gives it back: the live GPS rests meanwhile, as in the other replay, and starts again after */
  let flyWas=null;
  TN.app.fly={
    begin(R){
      const old=document.querySelector('#tn-rp .x');if(old) old.click();
      flyWas={follow:follow,gps:watchId!==null&&watchId!==-1,view:{center:map.getCenter(),zoom:map.getZoom(),pitch:map.getPitch(),bearing:map.getBearing(),padding:map.getPadding()},status:$('status').innerHTML,speed:$('speed').innerHTML};
      stopGpsWatch();watchId=-1;follow=false;lastTouchT=0;if(TN.welcome) TN.welcome.done=true;TN.blink=0;TN.replay=R;resetTrack('fly-start');
      try{scene.sunT=0;if(TN.shadows) TN.shadows.sunT=0;night();}catch(e){}},
    ready:(lng,lat)=>!!idx&&net.packs.has(Math.floor(Math.floor(lng/idx.r3t)/idx.pack)+'_'+Math.floor(Math.floor(lat/idx.r3t)/idx.pack))&&!net.job,
    end(){
      const W=flyWas||{};flyWas=null;TN.replay=null;watchId=null;resetTrack('fly-end');
      dX=dZ=dH=null;dispHd=camHd=null;TN._ys=null;TN.aheadDir=null;brk.t=0;brk.h=[];brk.d=0;brk.moved=0;userZoom=0;lastFollowView=null;last=performance.now();
      /* (the car was left where the trip ended: it comes back with the first real position) */
      for(const c of [scene.car3d,scene.carOld]) if(c&&c.parent) c.parent.remove(c);
      try{scene.setBrake(0);scene.updateBeam(null);}catch(e){}
      follow=!!W.follow;$('btn').classList.toggle('free',!follow);setLite(follow);if(W.view){map.jumpTo(W.view);wantPacks(W.view.center.lng,W.view.center.lat);}
      if(W.status!=null){$('status').innerHTML=W.status;$('speed').innerHTML=W.speed;}
      if(W.gps) restartGps();
      try{scene.sunT=0;if(TN.shadows) TN.shadows.sunT=0;night();}catch(e){}}
  };
  function startReplay(g,n,t0,events=[],initial=null){
    const routes=events.filter(e=>e[1]==='route line'&&Array.isArray(e[2]?.c)&&e[2].c.length>1).sort((a,b)=>a[0]-b[0]);
    let shownRoute=null;
    let fittedRoute=null,fitVersion=null;
    const replayLine=()=>{
      if(!TN.replay||!map.isStyleLoaded()) return;
      const e=routes.filter(e=>e[0]<=TN.replay.t).pop();
      const version=net.ver+':'+(net.hVer||0);
      if(e===shownRoute&&fitVersion===version&&map.getSource('tn-replay-route')) return;
      try{
        if(e!==shownRoute||!fittedRoute){
          fittedRoute=null;
          if(e){const raw=e[2].c.map(c=>TN.toLocal(c[0],c[1])),pts=[raw[0]],cum=[0];
            for(let i=1;i<raw.length;i++){const a=raw[i-1],b=raw[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/5));for(let j=1;j<=n;j++){const p=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n],q=pts[pts.length-1];cum.push(cum[cum.length-1]+Math.hypot(p[0]-q[0],p[1]-q[1]));pts.push(p);}}
            fittedRoute={api:{net},route:{pts,cum,L:cum[cum.length-1]}};}
        }
        let coords=[];
        if(fittedRoute){const R=fittedRoute.route;TN.Nav.prototype.fitRange.call(fittedRoute,0,R.pts.length-1);
          coords=R.pts.map((p,i)=>{const a=R.pts[Math.max(0,i-1)],b=R.pts[Math.min(R.pts.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,m=R.sm[i]||[0,0,0,0];return TN.fromLocal(p[0]+m[1]-dz/len*m[0],p[1]+m[2]+dx/len*m[0]);});}
        const data={type:'FeatureCollection',features:coords.length>1?[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:coords}}]:[]};
        if(map.getSource('tn-replay-route')) map.getSource('tn-replay-route').setData(data);else{map.addSource('tn-replay-route',{type:'geojson',data});map.addLayer({id:'tn-replay-route',type:'line',source:'tn-replay-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#2684ff','line-width':7}});}
        shownRoute=e;fitVersion=version;
      }catch(err){console.warn('Replay route fit',err);}
    };
    const routeTimer=setInterval(replayLine,500);
    /* (the sky, sun and shadows are worked out again right away, for the replayed moment) */
    const sky=()=>{try{scene.sunT=0;if(TN.shadows) TN.shadows.sunT=0;night();}catch(e){}};
    stopGpsWatch();
    watchId=-1;   /* (the real GPS stays off; Recenter just recentres) */
    const FILM_G=[
      /* (Nov 21: Film chooses what stays on screen, for the videos; remembered on this device. The map credits always stay) */
      ['ui','Buttons & search','#tn-search,#status,#tag,#rec,#trips,#ver,#btn,#zin,#zout,#panel,#tn-viewbtn,#tn-compass,#tn-gear,#tn-set,#tn-fbbtn,#tn-mic,#tn-vpill,#tn-ask,#tn-report,#tn-mute,#tn-upd,#tn-updpill,#tn-updbar,#tn-savemenu,#tn-park,#tn-chgcard,#tn-garage',false],
      ['turn','Next turn (top card)','#tn-bar',true],
      ['dest','Destination & arrival time','#tn-ov,#tn-end,#tn-stopbtn',false],
      ['spd','Speed & speed limit','#speed,#tn-limit,#tn-roadname',false],
      ['rocco','Rocco messages & alerts','#tn-rbub,#tn-rarr,#tn-alert,#tn-jam,#tn-faster,#tn-wcard',true],
      ['mus','Music card','#tn-mus,#tn-mpan,#tn-mmsg',false],
      ['pins','Map pins','.maplibregl-marker',false]];
    const R=TN.replay={g:g,i:0,t:g[0][0],k:1,play:true,dur:g[g.length-1][0],n:n,film:false,t0:typeof t0==='number'?t0:0};
    sky();
    resetTrack('replay-start');
    if(track.isHybrid&&initial?.pose)track.replayInitial=initial;
    startFollow();
    const st=document.createElement('style');
    st.textContent='#tn-rp{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:50;display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:18px;background:rgba(20,22,26,.92);color:#fff;font:600 14px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.4);width:min(760px,calc(100vw - 32px));box-sizing:border-box;transition:opacity .4s}'+
      '#tn-rp button{background:rgba(255,255,255,.12);border:0;color:#fff;border-radius:12px;height:40px;min-width:44px;padding:0 10px;font:600 14px system-ui;cursor:pointer;flex:none}#tn-rp button.on{background:#2f6fe4}#tn-rp .tm{font-variant-numeric:tabular-nums;flex:none;min-width:92px;text-align:center}'+
      '#tn-rp input{flex:1;min-width:60px;accent-color:#2f6fe4}#tn-rp .nm{position:absolute;left:14px;top:-22px;font-size:12px;opacity:.8;text-shadow:0 1px 3px #000}'+
      FILM_G.map(g=>g[2].split(',').map(x=>'body.tn-film.tnh-'+g[0]+' '+x).join(',')+'{visibility:hidden!important}').join('')+
      'body.tn-film #tn-det,body.tn-film #tn-fb,body.tn-film #tn-fbn,body.tn-film #tn-res{visibility:hidden!important}body.tn-film #tn-rp.idle{opacity:0}'+
      '#tn-fpick{position:absolute;left:50%;bottom:62px;transform:translateX(-50%);display:none;flex-direction:column;gap:2px;padding:10px 12px;border-radius:14px;background:rgba(20,26,34,.94);color:#fff;font:500 14px system-ui;white-space:nowrap;box-shadow:0 6px 24px rgba(0,0,0,.4)}'+
      '#tn-clip{position:absolute;right:14px;bottom:62px;display:none;flex-direction:column;gap:10px;padding:14px;border-radius:14px;background:rgba(20,26,34,.96);color:#fff;font:500 15px system-ui;box-shadow:0 6px 24px rgba(0,0,0,.4);min-width:280px}'+
      '#tn-clip.on{display:flex}#tn-clip b{font-size:12px;opacity:.7}#tn-clip .row{display:flex;align-items:center;gap:8px}#tn-clip .row span{width:44px}'+
      '#tn-clip input{flex:1;width:90px;font:600 18px system-ui;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;text-align:center;font-variant-numeric:tabular-nums}'+
      '#tn-clip .go{background:#d33!important;height:46px;font-size:16px}#tn-clip .er{color:#ff9a9a;font-size:13px;min-height:1em}'+
      '#tn-fpick.on{display:flex}#tn-fpick b{font-size:12px;opacity:.7;margin-bottom:4px}#tn-fpick label{display:flex;align-items:center;gap:8px;padding:5px 2px;cursor:pointer}#tn-fpick input{width:18px;height:18px;flex:none}';
    document.head.appendChild(st);
    const bar=document.createElement('div');bar.id='tn-rp';
    bar.innerHTML='<span class="nm"></span><button class="pp" aria-label="Play or pause"></button><span class="tm">0:00 / 0:00</span><input type="range" min="0" max="1000" value="0" aria-label="Timeline">'+
      '<button data-k="1" class="on">1×</button><button data-k="2">2×</button><button data-k="4">4×</button><button class="cl">Clip</button><button class="fm">Film</button><button class="x" aria-label="End replay">✕</button>';
    document.body.appendChild(bar);
    bar.querySelector('.nm').textContent='Replay · '+n;
    const auditBtn=document.createElement('button');auditBtn.textContent='Test';auditBtn.title='Export replay tracking measurements';
    auditBtn.onclick=()=>{const data={trip:n,tracking:track.engine?48:46,engine:track.engine||'v2',samples:R.audit||[],telemetry:R.telemetry||null,duration:R.dur,complete:R.i>=g.length};
      const download=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=n+'-tracking-v'+data.tracking+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);};
      const name=n.replace(/[^a-zA-Z0-9_-]/g,'_')+'-tracking-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);
      let encrypted=null,busy=false;
      const upload=async()=>{if(busy)return;busy=true;panel('Encrypting and uploading replay diagnostics…',[]);
        try{const token=TN.up.get('token'),pass=TN.up.get('pass')||sessionStorage.getItem('tn_rp_pass');if(!token||!pass)throw Error('Pair this browser with your trips repository first.');
          if(!encrypted)encrypted=await TN.up.encrypt(data,pass);
          const url='https://api.github.com/repos/Tessynav/tessynav-trips/contents/diagnostics/'+name+'.json';
          const headers={Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'Content-Type':'application/json'};
          const res=await fetch(url,{method:'PUT',headers,body:JSON.stringify({message:'Replay diagnostics '+name,content:btoa(encrypted)})});
          if(!res.ok)throw Error('GitHub '+res.status);
          panel('Encrypted diagnostics uploaded successfully.<br><small>'+name+'.json</small>',[['Close',hide]]);
        }catch(e){panel('Diagnostics upload failed: '+String(e.message||e).replace(/[<>&]/g,'')+'<br><small>Keep this replay open to retry.</small>',[['Retry',upload],['Download JSON',download],['Close',hide]]);}finally{busy=false;}
      };
      panel('Replay diagnostics contain private route data. Upload encrypted to your existing private trips repository?', [['Upload encrypted',upload],['Download JSON',download],['Cancel',hide]]);
    };
    bar.appendChild(auditBtn);
    const fmt=ms=>{const s=Math.max(0,Math.floor(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
    const sl=bar.querySelector('input'),tm=bar.querySelector('.tm'),pp=bar.querySelector('.pp');
    let dragging=false;
    const ui=()=>{tm.textContent=fmt(R.t-g[0][0])+' / '+fmt(R.dur-g[0][0]);if(!dragging) sl.value=Math.round(1000*(R.t-g[0][0])/Math.max(1,R.dur-g[0][0]));pp.innerHTML=R.play?'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>':'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';};
    pp.onclick=()=>{if(R.i>=g.length) seek(0);R.play=!R.play;ui();};
    bar.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{R.k=+b.dataset.k;bar.querySelectorAll('[data-k]').forEach(o=>o.classList.toggle('on',o===b));});
    /* jumping on the timeline: the car starts fresh from there, like opening the app at that spot */
    const seek=f=>{R.audit=[];R.telemetry=null;R.telemetryState=null;R.telemetryBin=null;R.previousMainMs=null;R.t=g[0][0]+f*(R.dur-g[0][0]);let i=0;while(i<g.length&&g[i][0]<R.t) i++;R.i=i;resetTrack('replay-seek');if(i===0&&track.isHybrid&&initial?.pose)track.replayInitial=initial;frameBody.rpCar=null;
      if(!R.play){R.play=true;setTimeout(()=>{R.play=false;ui();},1200);}   /* (paused: play 1 s so the car appears at the new spot, then hold) */
      startFollow();ui();sky();};
    sl.oninput=()=>{dragging=true;tm.textContent=fmt(+sl.value/1000*(R.dur-g[0][0]))+' / '+fmt(R.dur-g[0][0]);};
    sl.onchange=()=>{dragging=false;seek(+sl.value/1000);};
    let idleT=null;const wake=()=>{bar.classList.remove('idle');clearTimeout(idleT);if(R.film) idleT=setTimeout(()=>{bar.classList.add('idle');const fp=document.getElementById('tn-fpick');if(fp) fp.classList.remove('on');},3000);};
    /* Film: on, with a small list of what to keep on screen (tick = shown) */
    let keep={};try{keep=JSON.parse(localStorage.getItem('tn2_filmkeep')||'{}')||{};}catch(e){}
    const pick=document.createElement('div');pick.id='tn-fpick';
    pick.innerHTML='<b>Show while filming</b>'+FILM_G.map(g=>'<label><input type="checkbox" data-g="'+g[0]+'">'+g[1]+'</label>').join('');
    bar.appendChild(pick);
    const applyKeep=()=>{for(const g of FILM_G){const on=keep[g[0]]!=null?keep[g[0]]:g[3];document.body.classList.toggle('tnh-'+g[0],!on);const cb=pick.querySelector('[data-g="'+g[0]+'"]');if(cb) cb.checked=on;}};
    pick.querySelectorAll('input').forEach(cb=>cb.onchange=()=>{keep[cb.dataset.g]=cb.checked;try{localStorage.setItem('tn2_filmkeep',JSON.stringify(keep));}catch(e){}applyKeep();});
    applyKeep();
    bar.querySelector('.fm').onclick=e=>{if(R.film&&!pick.classList.contains('on')){pick.classList.add('on');wake();return;}   /* (list hidden after a pause: show it again first) */
      R.film=!R.film;document.body.classList.toggle('tn-film',R.film);e.target.classList.toggle('on',R.film);pick.classList.toggle('on',R.film);wake();};
    document.addEventListener('pointerdown',wake,true);document.addEventListener('mousemove',wake,true);
    /* Clip (Nov 23): choose where a video starts and ends, then one button films it. The replay jumps to the start,
       Film turns on, the bar hides, it waits 3 s (time to start the screen recording), plays, and stops at the end.
       The start and end are remembered for each trip on this device. */
    const clip=document.createElement('div');clip.id='tn-clip';
    clip.innerHTML='<b>Clip to film</b><div class="row"><span>Start</span><input class="cs" inputmode="numeric" placeholder="13:00"><button class="cn" data-w="cs">Now</button></div>'+
      '<div class="row"><span>End</span><input class="ce" inputmode="numeric" placeholder="14:00"><button class="cn" data-w="ce">Now</button></div>'+
      '<div class="er"></div><button class="go">Film clip</button>';
    bar.appendChild(clip);
    const ck='tn2_clip_'+n,cs=clip.querySelector('.cs'),ce=clip.querySelector('.ce'),cer=clip.querySelector('.er');
    try{const sv=JSON.parse(localStorage.getItem(ck)||'null');if(sv){cs.value=sv[0]||'';ce.value=sv[1]||'';}}catch(e){}
    const toMs=v=>{v=String(v||'').trim().replace(/[.,h ]/g,':');if(!v) return null;const p=v.split(':').map(Number);if(p.some(isNaN)) return null;
      return (p.length===1?p[0]*60:p.length===2?p[0]*60+p[1]:p[0]*3600+p[1]*60+p[2])*1000;};
    clip.querySelectorAll('.cn').forEach(b=>b.onclick=()=>{clip.querySelector('.'+b.dataset.w).value=fmt(R.t-g[0][0]);});
    bar.querySelector('.cl').onclick=e=>{pick.classList.remove('on');clip.classList.toggle('on');cer.textContent='';e.stopPropagation();};
    clip.querySelector('.go').onclick=()=>{
      const a=toMs(cs.value),b=toMs(ce.value),total=R.dur-g[0][0];
      if(a==null||b==null){cer.textContent='Type a start and an end, like 13:00 and 14:00.';return;}
      if(b<=a){cer.textContent='The end has to come after the start.';return;}
      if(a>=total){cer.textContent='This trip is only '+fmt(total)+' long.';return;}
      try{localStorage.setItem(ck,JSON.stringify([cs.value,ce.value]));}catch(e){}
      clip.classList.remove('on');clearTimeout(R.clipT);
      R.film=true;document.body.classList.add('tn-film');bar.querySelector('.fm').classList.add('on');pick.classList.remove('on');
      R.clipEnd=g[0][0]+Math.min(b,total);
      R.play=false;seek(Math.max(0,a-1000)/total);          /* (a second early: the car settles in, then holds) */
      bar.classList.add('idle');
      R.clipT=setTimeout(()=>{R.play=true;ui();bar.classList.add('idle');},3000+1300);   /* 3 s to start recording */
    };
    /* X: back to the live drive right away (no reload): the bar goes, the real GPS comes back */
    bar.querySelector('.x').onclick=()=>{
      clearInterval(R.timer);clearTimeout(idleT);bar.remove();st.remove();document.body.classList.remove('tn-film');FILM_G.forEach(g=>document.body.classList.remove('tnh-'+g[0]));
      document.removeEventListener('pointerdown',wake,true);document.removeEventListener('mousemove',wake,true);
      clearInterval(routeTimer);try{if(map.getLayer('tn-replay-route')) map.removeLayer('tn-replay-route');if(map.getSource('tn-replay-route')) map.removeSource('tn-replay-route');}catch(e){} TN.replay=null;frameBody.rpCar=null;resetTrack('replay-end');restartGps();sky();
      $('speed').innerHTML='0 <small>'+TN.speedUnit()+'</small>';};
    /* the clock: recorded GPS fixes are given to the app at the moment they came in that day (times the speed) */
    let last=performance.now(),uiT=0;
    R.timer=setInterval(()=>{const now=performance.now(),dt=now-last;last=now;
      if(R.play&&!dragging){R.t+=dt*R.k;
        while(R.i<g.length&&g[R.i][0]<=R.t){const r=g[R.i++];
          onPos({timestamp:r[6]??null,replayTime:Date.now()-(R.t-r[0])/R.k,coords:{latitude:r[1],longitude:r[2],accuracy:r[3]==null?5:r[3],speed:r[4],heading:r[5]}});}
        if(R.i>=g.length){R.play=false;R.t=R.dur;}
        if(R.clipEnd&&R.t>=R.clipEnd){R.play=false;R.clipEnd=null;}}
      if(now-uiT>250){uiT=now;ui();}
    },33);
    ui();
  }
  async function showTrips(){
    let L=[];try{L=JSON.parse(localStorage.getItem('tn2_trips')||'[]');}catch(e){}
    let more=null,sync='',kept=[],recs=[],here=false,unsent=null;const shaOf={};   /* sync: '' fine or not known yet, 'off' no access, 'net' not reachable; here: the drives on this device are read */
    /* deleting a trip: from this car's list and from the trips repository (so it's gone everywhere) */
    const delTrip=async(n,row)=>{
      L=L.filter(x=>x.n!==n);try{localStorage.setItem('tn2_trips',JSON.stringify(L));}catch(e){}
      if(more) more=more.filter(m=>m!==n);
      kept=kept.filter(m=>m!==n);recs=recs.filter(r=>r.n!==n);try{await TN.trips.del(n);if(TN.recs) await TN.recs.del(n);const old=rec.rec?null:rec.saved();if(old&&TN.up.name(old)===n) localStorage.removeItem('tn2_rec');}catch(e){}if(unsent&&unsent.n===n) unsent=null;
      let ok=true;
      try{const tok=TN.up.get('token');
        if(tok){const h={'Accept':'application/vnd.github+json','Authorization':'Bearer '+tok};
          let sha=shaOf[n];
          if(!sha){const r=await fetch('https://api.github.com/repos/Tessynav/tessynav-trips/contents/trips/'+n+'.json?t='+Date.now(),{headers:h,cache:'no-store'});if(r.ok) sha=(await r.json()).sha;}
          if(sha){const r=await fetch('https://api.github.com/repos/Tessynav/tessynav-trips/contents/trips/'+n+'.json',{method:'DELETE',headers:h,body:JSON.stringify({message:'Delete '+n,sha:sha})});ok=r.ok;}}}
      catch(e){ok=false;}
      render();
      if(!ok) panel('Removed from this car\'s list.<br><small>It couldn\'t be removed from the trips repository right now (no connection?). Try again later.</small>',[['Back',showTrips],['Close',hide]]);
    };
    /* (v251) four buttons per recording; the sample drive has no recording behind it, so two */
    const fr=TN.LANG==='fr',acts=(n,o)=>'<div class="notr" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">'+[['fly','play',fr?'Voir la relecture':'Watch Replay'],...(o?[['video','video',fr?'T\u00e9l\u00e9charger la vid\u00e9o':'Download Video'],['qr','qr',fr?'Transfert QR':'QR Transfer']]:[]),['card','share',fr?'Partager':'Share Card']].map(([k,i,l])=>
      '<button data-act="'+k+'" data-n="'+n+'"'+(o&&o.up?' data-up="1"':'')+' style="min-width:0;height:48px;padding:0 8px;border:0;border-radius:12px;background:'+(k==='fly'?'var(--tn-accent);color:var(--tn-on-accent)':'var(--tn-btn);color:var(--tn-text)')+';'+(k==='video'&&!o.vid?'opacity:.5;':'')+'font:700 15px system-ui,sans-serif;display:flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap;cursor:pointer">'+TN.tripIcon(i,18)+l+'</button>').join('')+'</div>';
    /* the sample drive: always there, so both can be tried before the first recording */
    const demoRow=()=>'<div style="padding:10px;text-align:left"><span class="notr">'+TN.trips.demoName()+'</span><br><small class="notr" style="color:var(--tn-sub)">'+(fr?'Vieux-Port \u2192 Griffintown \u2192 rue Peel \u00b7 exemple':'Old Port \u2192 Griffintown \u2192 Rue Peel \u00b7 example')+'</small>'+acts(TN.trips.DEMO)+'</div>';
    /* the trips repository can't be read: one line above the list, the drives of this device stay */
    const note=()=>!sync?'':'<div id="tn-sync" class="notr" role="status" style="display:flex;align-items:center;gap:10px;margin:10px auto 0;padding:6px 6px 6px 12px;border-radius:12px;background:var(--tn-btn);text-align:left;font-size:14px;line-height:1.3;width:min(480px,72vw);box-sizing:border-box"><span style="flex:1;min-width:0">'+
      (sync==='off'?(fr?'Synchro GitHub d\u00e9connect\u00e9e':'GitHub sync disconnected'):(fr?'GitHub injoignable pour l\u2019instant':'GitHub can\u2019t be reached right now'))+'</span><button data-sync style="flex:none;height:44px;padding:0 14px;border:0;border-radius:10px;background:transparent;color:var(--tn-accent);font:700 15px system-ui,sans-serif;cursor:pointer">'+
      (sync==='off'?(fr?'Reconnecter':'Reconnect'):(fr?'R\u00e9essayer':'Try again'))+'</button></div>';
    const wire=()=>{document.querySelectorAll('#panel [data-act]').forEach(b=>b.onclick=()=>{const n=b.dataset.n,k=b.dataset.act;if(k==='video') showTripVideo(n);else if(k==='qr') qrTransfer(n,!!b.dataset.up);else openTrip(n,k);});
      const b=document.querySelector('#tn-sync [data-sync]');if(b) b.onclick=()=>sync==='off'?upCode(null):showTrips();};
    const render=()=>{
      /* the drives of this device first (all of them), then up to 30 more from the trips repository; the newest at the top */
      const mine=new Set(L.map(x=>x.n)),repo=new Set(more||[]),dev=kept.map(t=>({n:t.n,min:Math.round(t.dur/60000)})),byN=new Map(recs.map(r=>[r.n,r]));for(const r of recs) if(!dev.some(d=>d.n===r.n)) dev.push({n:r.n,min:Math.round(r.dur/60000)});if(unsent&&!dev.some(d=>d.n===unsent.n)) dev.push(unsent);const has=new Set(dev.map(d=>d.n));
      const rows=L.map(x=>({n:x.n,sub:tripLabel(x.n)+(x.d?' \u00b7 '+x.d+' min':'')+' \u00b7 this car'})).concat((more||[]).filter(n=>!mine.has(n)&&!has.has(n)).map(n=>({n:n,sub:tripLabel(n)})))
        .concat(dev.filter(d=>!mine.has(d.n)).map(d=>({n:d.n,local:!repo.has(d.n),sub:'<span class="notr">'+tripLabel(d.n)+(d.min?' \u00b7 '+d.min+' min':'')+((unsent&&unsent.n===d.n)||(byN.get(d.n)&&!byN.get(d.n).up)?(fr?' \u00b7 pas encore t\u00e9l\u00e9vers\u00e9':' \u00b7 not uploaded yet'):(fr?' \u00b7 sur cet appareil':' \u00b7 on this device'))+'</span>'}))).sort((a,b)=>a.n<b.n?1:a.n>b.n?-1:0);
      for(const r of rows){const m=byN.get(r.n),v=m&&m.video&&!m.video.gone&&m.video.bytes;r.vid=!!v;r.up=mine.has(r.n)||repo.has(r.n)||!!(m&&m.up);if(v) r.sub+=(fr?' \u00b7 vid\u00e9o ':' \u00b7 video ')+Math.max(1,Math.round(v/1e6))+(fr?' Mo':' MB');}
      if(!rows.length){panel((TN.roccoSVG?'<div style="text-align:center;margin-bottom:6px">'+TN.roccoSVG(64)+'</div>':'')+'<div id="tn-trips-empty">'+(more===null||!here?'Looking for your recordings…':'No recordings yet.')+'<br><small>'+(more===null||!here?'Checking the trips repository.':'Use Record on a drive, then they show up here. Rocco is waiting for your first one.')+'</small></div>'+note()+'<div style="margin-top:12px;border:1px solid var(--tn-line);border-radius:14px">'+demoRow()+'</div>',[['Private video',()=>TN.configurePrivateVideo()],['Close',hide]]);wire();return;}
      const bin='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
      const top=($('tn-trips')||{}).scrollTop||0;
      panel('<b>Recordings</b>'+note()+'<div id="tn-trips" style="max-height:50vh;overflow:auto;margin-top:10px;text-align:left;width:min(480px,72vw)">'+
        rows.map((r,i)=>'<div style="padding:8px 6px 12px 10px;border-bottom:1px solid var(--tn-line)"><div data-row="'+i+'" style="display:flex;align-items:center;gap:8px;border-radius:10px">'+
          '<div data-i="'+i+'" style="flex:1;min-width:0;padding:4px 0;cursor:pointer">'+r.n+'<br><small style="color:var(--tn-sub)">'+r.sub+'</small></div>'+
          '<button data-del="'+i+'" aria-label="Delete trip" style="flex:none;width:48px;height:48px;border:none;border-radius:10px;background:transparent;color:#e5534b;display:flex;align-items:center;justify-content:center;cursor:pointer">'+bin+'</button></div>'+acts(r.n,r)+'</div>').join('')+demoRow()+'</div>',[['Private video',()=>TN.configurePrivateVideo()],['Close',hide]]);wire();$('tn-trips').scrollTop=top;
      document.querySelectorAll('#tn-trips [data-i]').forEach(el=>el.onclick=()=>{const r=rows[+el.dataset.i];showTrip(r.n,r.local);});
      /* the trash button asks first, right in that row */
      document.querySelectorAll('#tn-trips [data-del]').forEach(el=>el.onclick=()=>{
        const i=+el.dataset.del,row=document.querySelector('#tn-trips [data-row="'+i+'"]');if(!row) return;
        row.style.background='rgba(229,83,75,.12)';
        row.innerHTML='<div style="flex:1;min-width:0;padding:4px 0;color:#e5534b">Delete '+rows[i].n+'?<br><small>This can\'t be undone.</small></div>'+
          '<button data-no style="flex:none;height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--tn-line);background:transparent;color:inherit;cursor:pointer">Cancel</button>'+
          '<button data-yes style="flex:none;height:44px;padding:0 14px;border-radius:10px;border:1px solid #e5534b;background:transparent;color:#e5534b;cursor:pointer">Delete</button>';
        row.querySelector('[data-no]').onclick=render;
        row.querySelector('[data-yes]').onclick=()=>{row.style.opacity='.5';delTrip(rows[i].n,row);};
      });
    };
    render();
    /* the traces kept here: a drive not uploaded yet (or saved when the app closed) can be replayed too */
    const open=()=>$('tn-trips')||$('tn-trips-empty');
    (async()=>{try{const old=rec.rec?null:rec.saved();
      if(old&&old.g&&old.g.length){const n=TN.up.name(old);unsent={n:n,min:Math.round((old.dur||0)/60000)};if(!(await TN.trips.get(n))) await TN.trips.keep(n,old);}
      if(TN.recs) recs=await TN.recs.list(rec.rec?rec.rec.start:null,old);
      kept=await TN.trips.list();}catch(e){}here=true;if(open()) render();})();
    /* also the latest ones in the trips repo (recordings from other devices) */
    const tok=TN.up.get('token');if(!tok){more=[];sync='off';if(open()) render();return;}   /* (a private repository: without a token there is nothing to ask) */
    try{const h={'Accept':'application/vnd.github+json',Authorization:'Bearer '+tok};
      const r=await fetch('https://api.github.com/repos/Tessynav/tessynav-trips/contents/trips?t='+Date.now(),{headers:h,cache:'no-store'});
      if(r.ok){const j=await r.json();for(const f of j) shaOf[f.name.replace(/\.json$/,'')]=f.sha;
        more=j.map(f=>f.name.replace(/\.json$/,'')).filter(n=>/^trip-/.test(n)).sort().reverse().slice(0,30);
        if(open()) render();}
      else{more=[];sync=(r.status===404||r.status===401||r.status===403)?'off':'net';if(open()) render();}}
    catch(e){more=[];sync='net';if(open()) render();}
  }
  if($('trips')) $('trips').onclick=showTrips;
  /* (v169) opened from the Phone QR: download this trip's diagnostics file straight to the phone */
  {const qs=new URLSearchParams(location.search),dl=qs.get('dltrip');
   if(dl&&/^[\w.\-]+$/.test(dl)){
     const hp=new URLSearchParams((location.hash||'').replace(/^#/,'')),tk=hp.get('t')||'',pw=hp.get('p')||'';
     try{qs.delete('dltrip');history.replaceState(null,'',location.pathname+(qs.toString()?'?'+qs:''));}catch(e){}   /* clears the link, the token and the password from the address */
     setTimeout(async()=>{
       if(!tk||!pw){panel('This link is missing its access. Make a new Phone QR.',[['Close',hide]]);return;}
       panel('Downloading '+dl+'…',[]);
       try{
         const r=await fetch('https://api.github.com/repos/Tessynav/tessynav-trips/contents/trips/'+encodeURIComponent(dl)+'.json',{cache:'no-store',headers:{'Accept':'application/vnd.github.raw',Authorization:'Bearer '+tk}});   /* (v205) raw file: the contents API's 1 MB limit applies only to the base64 form */
         if(!r.ok) throw new Error('not found ('+r.status+')');
         let rawText=await r.text();
         /* a long trip comes back as the file itself; if GitHub sent the base64 wrapper instead, unwrap it first */
         try{const w=JSON.parse(rawText);if(w&&typeof w.content==='string'&&w.encoding==='base64') rawText=new TextDecoder().decode(Uint8Array.from(atob(w.content.replace(/\s/g,'')),c=>c.charCodeAt(0)));
           else if(w&&w.encoding==='none'&&!w.content) throw new Error('too large for GitHub');}catch(e){if(/too large/.test(String(e&&e.message))) throw e;}
         const trip=await TN.up.decrypt(rawText,pw);   /* decrypt reads the JSON text itself */
         /* (v204) a small file for the phone, always under 90 000 bytes however long the trip: the last 300 notes (not the route
            line) and events, and the GPS (g) and tracked-car (f) rows one every 5 s with coordinates to 5 decimals. If that is still
            over 85 000 characters, the rows get coarser and the lists shorter until it fits. */
         const thin=(rows,step)=>{if(!Array.isArray(rows)||!rows.length) return [];
           const rd=r=>Array.isArray(r)?r.map((v,k)=>(k===1||k===2)&&typeof v==='number'?Math.round(v*1e5)/1e5:v):r;
           const out=[rd(rows[0])];let last=rows[0][0];
           for(let k=1;k<rows.length-1;k++){const r=rows[k];if(r&&r[0]-last>=step){out.push(rd(r));last=r[0];}}
           if(rows.length>1) out.push(rd(rows[rows.length-1]));return out;};
         const build=(step,nn,ne)=>({start:trip.start,dur:trip.dur,info:{app:trip.app,date:trip.info?.date,w:trip.info?.w,h:trip.info?.h},
           n:nn>0?(trip.n||[]).filter(e=>e[1]!=='route line').slice(-nn):[],events:ne>0?(trip.diag?.events||[]).slice(-ne):[],g:thin(trip.g,step),f:thin(trip.f,step)});
         let step=5000,nn=300,ne=300,json='';
         for(let k=0;k<60;k++){json=JSON.stringify(build(step,nn,ne));if(json.length<=85000) break;
           step=Math.round(step*1.5);if(k>=2){nn=Math.floor(nn*0.7);ne=Math.floor(ne*0.7);}}
         const blob=new Blob([json],{type:'application/json'});
         if(blob.size>=90000) throw new Error('the file is still too big ('+blob.size+' bytes)');
         const url=URL.createObjectURL(blob);
         const go=()=>{const a=document.createElement('a');a.href=url;a.download=dl+'-diagnostics.json';document.body.appendChild(a);a.click();a.remove();};
         go();
         panel('Downloaded! You can now share this file.<br><small>It holds private location data.</small>',[['Download again',go],['Close',hide]]);
         setTimeout(()=>URL.revokeObjectURL(url),600000);
       }catch(err){panel('Couldn’t download this trip: '+String((err&&err.message)||err).replace(/[<>&]/g,''),[['Close',hide]]);}
     },400);}}
  const saved=rec.saved();
  if(saved&&saved.g&&saved.g.length>50) setTimeout(()=>panel('A recording was saved before the app closed ('+Math.round((saved.dur||0)/60000)+' min).',
    [['Upload it',()=>uploadTrip(saved)],['Delete',()=>{try{localStorage.removeItem('tn2_rec');}catch(e){}hide();}]]),1500);

  /* ---------- version and updates ----------
     The development channel checks its own deployed HTML and module versions. */
  /* the files this page actually loaded (from the loader in index.html; older pages: the script tags) */
  const mine=(window.TN_FILES&&window.TN_FILES.length)?window.TN_FILES.slice():[...document.querySelectorAll('script[src]')].map(s=>s.getAttribute('src')).filter(s=>/^js\//.test(s));
  const revision=document.querySelector('meta[name="mapkoon-revision"]')?.content;
  if(/^[a-f0-9]{40}$/.test(revision||'')) mine.push('revision:'+revision);
  const label=s=>{if(s.startsWith('revision:')) return 'Deployment '+s.slice(9,16);const m=s.match(/js\/([\w-]+)\.js\?v=(\d+)/);return m?m[1]+' v'+m[2]:s;};
  /* the files as a tidy two-column table, sorted by name (instead of one long line) */
  const table=list=>{const it=list.filter(f=>!f.startsWith('revision:')).map(f=>{const m=f.match(/js\/([\w-]+)\.js\?v=(\d+)/);return m?[m[1],'v'+m[2]]:[f,''];}).sort((x,y)=>x[0].localeCompare(y[0]));
    /* (4 narrow columns, scrolling if needed: the list grew past the height of the Tesla screen and the Close button was cut off) */
    return '<div style="display:grid;grid-template-columns:repeat('+(innerWidth>620?4:2)+',minmax(0,1fr));gap:2px 12px;font-size:12.5px;text-align:left;margin:8px 0 2px;max-height:46vh;overflow:auto">'+
      it.map(x=>'<div style="display:flex;justify-content:space-between;gap:6px;border-bottom:1px solid rgba(127,127,127,.18);padding:1px 0;white-space:nowrap"><span>'+x[0]+'</span><span style="opacity:.6">'+x[1]+'</span></div>').join('')+'</div>';};
  async function latest(){
    const parse=html=>[...html.matchAll(/<script[^>]+src="(js\/[^"]+)"/g)].map(m=>m[1]);
    const check=new URL(location.pathname,location.origin);
    check.searchParams.set('check',Date.now());
    const response=await fetch(check,{cache:'no-store'});
    if(response.ok){
      const html=await response.text();
      if(/window\.TN_CHANNEL=['"]v2-first-dev['"]/.test(html)){
        const list=parse(html).filter(f=>/^js\/[\w-]+\.js\?v=\d+$/.test(f));
        if(list.length){const rev=html.match(/<meta name="mapkoon-revision" content="([a-f0-9]{40})">/);if(rev) list.push('revision:'+rev[1]);return list;}
      }
    }
    throw new Error('no connection');
  }
  function update(target,auto){
    if(rec.rec){if(!auto) panel('Stop the recording first, then update.',[['Close',hide]]);return;}
    try{if(auto) sessionStorage.setItem('tn2_autodone','1');else sessionStorage.removeItem('tn2_autodone');}catch(e){}
    try{sessionStorage.setItem('tn2_target',JSON.stringify(target));sessionStorage.setItem('tn2_tries','0');sessionStorage.setItem('tn2_prev',JSON.stringify(mine));}catch(e){}
    hide();
    if(!document.getElementById('tn-upd')){
      const d=document.createElement('div');d.id='tn-upd';d.style.opacity='0';
      d.innerHTML='<div class="t">Updating MapKoon</div><div class="bar"><div class="fill"></div></div><div class="s">Getting the new version… 0%</div>';
      document.body.appendChild(d);requestAnimationFrame(()=>{d.style.opacity='1';});
    }
    /* a snapshot of the map just before reloading, shown faded behind the progress bar on the new page */
    let gone=false;const go=()=>{if(gone) return;gone=true;location.replace(TN_HERE());};
    /* (v243) first the new version, whole, in place of the old one (sw.js); only then the reload */
    const get=n=>TN.stageUpdate(mine).then(r=>{if(r!=='wait') return true;
      const s=document.querySelector('#tn-upd .s');if(s) s.textContent='Waiting for the last new files…';
      if(n<8) return new Promise(ok=>setTimeout(ok,5000)).then(()=>get(n+1));
      try{sessionStorage.removeItem('tn2_target');}catch(e){}const u=document.getElementById('tn-upd');if(u) u.remove();
      panel('The new version isn’t all there yet, or the connection dropped. You’re still on the version you had; try again in a few minutes.',[['Close',hide]]);return false;});
    get(1).then(go1=>{if(!go1) return;
    try{
      map.once('render',()=>{
        try{const c=map.getCanvas(),t=document.createElement('canvas'),k=Math.min(1,1000/Math.max(1,c.width));
          t.width=Math.round(c.width*k);t.height=Math.round(c.height*k);t.getContext('2d').drawImage(c,0,0,t.width,t.height);
          sessionStorage.setItem('tn2_shot',t.toDataURL('image/jpeg',0.6));}catch(e){}
        setTimeout(go,300);});
      map.triggerRepaint();
    }catch(e){}
    setTimeout(go,1200);});
  }
  $('ver').onclick=async()=>{
    panel('Checking development updates…',[]);
    try{
      const now=await latest();
      if(now.join('|')!==mine.join('|')){
        const changed=now.filter(x=>mine.indexOf(x)<0).map(label).join(', ');
        if(TN.isPublic&&TN.isPublic()) panel('A new version of MapKoon is ready.',[['Update now',()=>update(now)],['Later',hide]]);   /* (v263: v2 drivers see no module list) */
        else panel('Update available: <b>'+changed+'</b><br><br>Running now:'+table(mine),[['Update now',()=>update(now)],['Later',hide]]);
      }else if(TN.isPublic&&TN.isPublic()) panel((TN.roccoSVG?'<div style="text-align:center;margin-bottom:4px">'+TN.roccoSVG(40)+'</div>':'')+'<b>MapKoon</b> · build '+TN.APPBUILD+'<br>You have the latest version.',[['Close',hide]]);
      else panel((TN.roccoSVG?'<div style="text-align:center;margin-bottom:4px">'+TN.roccoSVG(40)+'</div>':'')+'<b>MapKoon</b> · dev build '+TN.APPBUILD+'<br><span style="font-size:14px">Heights: '+(TN.HV2?'new':'current')+'</span>'+table(mine)+'<br>You have the latest version.',[['Close',hide]]);
    }catch(e){panel('Could not check: '+String(e.message||e),[['Close',hide]]);}
  };
  /* the app checks for updates by itself (20 s after opening, then every 10 minutes); a found update shows a dot on
     the gear and, only when the car is stopped, a small banner: Update now / Later */
  let pendingUpd=null,updDismissed=null;try{updDismissed=sessionStorage.getItem('tn2_upd_later');}catch(e){}
  const found=now=>{pendingUpd=now;
    const g=document.getElementById('tn-gear');if(g) g.classList.add('upd');
    const r=document.getElementById('tn-setver');if(r){r.textContent='Update available \u203a';r.style.color='#5fe0b0';}
    try{window.TN_updTick&&window.TN_updTick();}catch(e){}};
  async function bgCheck(){
    try{const now=await latest();
      if(now&&now.length&&now.join('|')!==mine.join('|')) found(now);
    }catch(e){}
  }
  setInterval(bgCheck,180000);   /* (every 3 minutes, while driving too: the dot and the pill) */
  /* (Dec 31) automatic updates, no Update button to tap: this page's build (<meta name="mapkoon-build">, written by tools/stamp-beta.js,
     copied to v2 by the promote) against build.json on this site, always from the internet (no-store). Checked as the app opens, when the
     screen wakes up (visibilitychange, focus) and every 60 s while parked. A new build is installed by itself (sw.js stages the whole new
     version and drops the old saved files, then one reload) when parked: under 1 km/h, no trip being guided, no recording or replay. While
     driving, the quiet pill waits and the update happens at the next stop. The new page must already be online with that same stamp
     (GitHub Pages and Cloudflare can lag a minute), and one build is tried twice at most, so a slow server can't cause a reload loop. */
  const myBuild=(document.querySelector('meta[name="mapkoon-build"]')||{}).content||'';
  TN.BUILD=myBuild;
  const parked=()=>{const L=track.last;if(!L) return true;const age=L.t>1e12?Date.now()-L.t:performance.now()-L.t;return age>120000||!(L.v>=0.28);};   /* (1 km/h = 0.28 m/s; no GPS for 2 min: parked) */
  const calm=()=>!rec.rec&&!TN.replay&&!(TN.nav&&TN.nav.active)&&!document.getElementById('tn-upd')&&!document.getElementById('tn-recpanel');
  let autoBusy=false,autoAt=0;
  async function autoCheck(why){
    if(autoBusy||Date.now()-autoAt<10000) return;autoBusy=true;autoAt=Date.now();
    try{let now=null;
      if(myBuild){
        const r=await fetch('build.json?b='+Date.now(),{cache:'no-store'});if(!r.ok) return;
        const b=await r.json();if(!b||!b.commit||b.commit===myBuild) return;
        const check=new URL(location.pathname,location.origin);check.searchParams.set('check',Date.now());
        const p=await fetch(check,{cache:'no-store'});if(!p.ok) return;const html=await p.text();
        const m=html.match(/<meta name="mapkoon-build" content="([0-9a-f]+)"/);if(!m||m[1]!==b.commit) return;   /* (the new page isn't online yet) */
        now=[...html.matchAll(/<script[^>]+src="(js\/[^"]+)"/g)].map(x=>x[1]).filter(f=>/^js\/[\w-]+\.js\?v=\d+$/.test(f));
        now.build=b.commit;
      }else{now=await latest();if(!now.length||now.join('|')===mine.join('|')) return;}   /* (a page from before the build stamp) */
      found(now);
      const key=now.build||now.join('|');let tried=0;try{const a=JSON.parse(sessionStorage.getItem('tn2_auto')||'null');if(a&&a.k===key) tried=a.n;}catch(e){}
      if(tried>=2||!parked()||!calm()) return;
      try{sessionStorage.setItem('tn2_auto',JSON.stringify({k:key,n:tried+1}));}catch(e){}
      if(TN.debugLog) try{TN.debugLog('auto update ('+why+'): '+myBuild+' -> '+(now.build||'new files'));}catch(e){}
      update(now,true);
    }catch(e){}finally{autoBusy=false;}
  }
  TN.autoCheck=autoCheck;
  setTimeout(()=>autoCheck('open'),2500);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible') autoCheck('wake');});
  window.addEventListener('focus',()=>autoCheck('focus'));
  setInterval(()=>{if(parked()) autoCheck('parked');},60000);
  try{const st=document.createElement('style');
   st.textContent='#tn-gear.upd:after{content:"";position:absolute;top:6px;right:6px;width:10px;height:10px;border-radius:50%;background:#ff5a4f;box-shadow:0 0 0 2px rgb(var(--tn-panel-rgb) / .9)}'+
     '#tn-updbar{position:absolute;left:50%;bottom:24px;transform:translateX(-50%);z-index:8;display:none;align-items:center;gap:12px;padding:8px 10px 8px 16px;border-radius:14px;background:rgb(var(--tn-panel-rgb) / .95);color:var(--tn-text);font:15px sans-serif}'+
     '#tn-updbar button{border:0;border-radius:9px;padding:7px 12px;font:600 14px sans-serif;cursor:pointer}#tn-updbar .u{background:var(--tn-accent);color:var(--tn-on-accent)}#tn-updbar .l{background:var(--tn-btn);color:var(--tn-text)}'+
     '#tn-updbar .i{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:var(--tn-accent);color:var(--tn-on-accent);font-size:15px}'+
     '#tn-updpill{position:absolute;left:50%;bottom:24px;transform:translateX(-50%);z-index:8;display:none;padding:6px 14px;border-radius:999px;background:rgb(var(--tn-panel-rgb) / .85);color:var(--tn-tip);font:13px sans-serif}';
   document.head.appendChild(st);
   const bar=document.createElement('div');bar.id='tn-updbar';bar.innerHTML='<span class="i"><svg width="16" height="16" viewBox="0 0 24 24"><path d="M12 4v13M6 11l6 6 6-6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="m">New update arrived</span><button class="u">Update now</button><button class="l">Later</button>';document.body.appendChild(bar);
   /* while driving: a quiet note without buttons */
   const pill=document.createElement('div');pill.id='tn-updpill';pill.textContent='New update ready \u00b7 it installs by itself at your next stop';document.body.appendChild(pill);
   bar.querySelector('.u').onclick=()=>{bar.style.display='none';if(pendingUpd) update(pendingUpd);};
   bar.querySelector('.l').onclick=()=>{bar.style.display='none';updDismissed=pendingUpd.join('|');try{sessionStorage.setItem('tn2_upd_later',updDismissed);}catch(e){}};
   const tick=()=>{
     if(!pendingUpd||updDismissed===pendingUpd.join('|')){bar.style.display='none';pill.style.display='none';return;}
     const L=track.last,stopped=!follow||!L||L.v<1.4;
     bar.style.display=stopped?'flex':'none';pill.style.display=stopped?'none':'block';
   };
   setInterval(tick,2000);window.TN_updTick=tick;
   TN.doUpdate=()=>{if(pendingUpd) update(pendingUpd);};   /* (the Update now button in Settings) */}catch(e){}
  /* after "Update now": did the new files arrive? */
  (function(){
    let target=null,tries=0,prev=null;
    try{target=JSON.parse(sessionStorage.getItem('tn2_target')||'null');tries=+sessionStorage.getItem('tn2_tries')||0;prev=JSON.parse(sessionStorage.getItem('tn2_prev')||'null');}catch(e){}
    if(!target) return;
    const legacyTarget=!target.some(x=>x.startsWith('revision:'));
    const installed=legacyTarget?mine.filter(x=>!x.startsWith('revision:')):mine;
    if(target.join('|')===installed.join('|')){
      try{sessionStorage.removeItem('tn2_target');}catch(e){}
      const changed=mine.filter(x=>!prev||prev.indexOf(x)<0).map(label).join(', ');
      let auto=false;try{auto=sessionStorage.getItem('tn2_autodone')==='1';sessionStorage.removeItem('tn2_autodone');}catch(e){}
      /* (Dec 31) updated by itself: a short note that goes away on its own, nothing to tap */
      if(auto){setTimeout(()=>{try{const w=document.createElement('div');w.className='hud notr';w.id='tn-autoupd';w.setAttribute('role','status');
        w.style.cssText='left:50%;top:'+(TN.toastTop?TN.toastTop():84)+'px;transform:translateX(-50%);z-index:9;font-size:15px;padding:10px 16px';
        w.textContent=TN.LANG==='fr'?'MapKoon est \u00e0 jour':'MapKoon updated to the latest version';document.body.appendChild(w);setTimeout(()=>w.remove(),4500);}catch(e){}},1500);return;}
      setTimeout(()=>panel('Updated: <b>'+(changed||mine.map(label).join(', '))+'</b>',[['Close',hide]]),800);
      return;
    }
    if(tries>=8){try{sessionStorage.removeItem('tn2_target');}catch(e){}
      setTimeout(()=>panel('Cloudflare is taking longer than usual to deliver the update. Try Version again in a few minutes.',[['Close',hide]]),800);return;}
    try{sessionStorage.setItem('tn2_tries',String(tries+1));}catch(e){}
    let left=20;
    const tick=()=>{panel('Finishing the update… Cloudflare is still delivering the new files.<br><small>Trying again in '+left+' s (try '+(tries+1)+' of 8)</small>',[['Cancel',()=>{try{sessionStorage.removeItem('tn2_target');}catch(e){}hide();clearInterval(iv2);}]]);
      if(left--<=0){clearInterval(iv2);TN.stageUpdate(null).then(()=>location.replace(TN_HERE()));}};
    const iv2=setInterval(tick,1000);setTimeout(tick,500);
  })();
  /* every 2 minutes, a quiet check: the Version button turns into "Update ready" (it never reloads by itself) */
  setInterval(async()=>{
    try{const now=await latest();const newer=now.join('|')!==mine.join('|');$('ver').textContent=newer?'↻ Update ready':'Version';$('ver').style.color=newer?'#7fe3d4':'';}catch(e){}
  },120000);

  /* ---------- night ---------- */
  let lastNt=0;
  function night(){
    const c=map.getCenter(),alt=TN.sunAlt(TN.clock(),c.lat,c.lng);
    let nt=Math.min(1,Math.max(0,(6-alt)/12));
    const mm=typeof location!=='undefined'&&(globalThis.TN_LAB&&TN_LAB())&&location.search.match(/[?&]night=([0-9.]+)/);
    if(mm){nt=Math.min(1,Math.max(0,parseFloat(mm[1])));scene.extraDark=0;}
    else if(TN.nightFrom){const nf=TN.nightFrom(nt);nt=nf.nt;scene.extraDark=nf.extra;}
    lastNt=nt;
    if(ready){scene.applyNight(nt);if(trees) trees.setNight(nt);if(buildings) buildings.setNight(nt);if(rem) rem.setNight(nt);if(season) season.setNight(nt);if(water) water.setNight(nt);}
  }
  setInterval(night,60000);
  setInterval(()=>{if(TN.replay&&TN.replay.t0) night();},15000);

  /* ---------- main loop ---------- */
  try{window.TN_PROGRESS&&window.TN_PROGRESS(75,'Preparing the map…');}catch(e){}
  /* ---- one engine while driving (Option B): while the camera follows the car, the base map stops drawing its labels,
     road lines, icons and its own 3D (the 3D scene draws the roads and buildings itself); it keeps only its flat
     colours (land, parks, water) and our route layers. Everything comes back when you look around the map yourself.
     ?lite=0 switches it off. */
  TN.liteOn=!/[?&]lite=0/.test(location.search);let liteIds=null,liteState=null,liteT=0,liteNext=null,liteTm=0;
  /* (v252 Dec 27, real drive: off, on and off again within 360 ms, a stutter each time) at most one switch every 3 seconds: a change asked for sooner waits,
     and is forgotten when it is taken back meanwhile */
  const setLite=on=>{if(!TN.liteOn) on=false;liteNext=on;if(on===liteState) return;
    if(liteState!==null){const wait=3000-(performance.now()-liteT);if(wait>0){if(!liteTm) liteTm=setTimeout(()=>{liteTm=0;setLite(liteNext);},wait);return;}liteT=performance.now();}
    try{if(!liteIds){liteIds=[];for(const L of map.getStyle().layers){if(/^tn-/.test(L.id)) continue;
          if(L.type==='symbol'||L.type==='line'||L.type==='fill-extrusion'||L.type==='circle'||L.type==='heatmap') liteIds.push([L.id,(L.layout&&L.layout.visibility)||'visible']);}}
      for(const [id,v0] of liteIds) if(map.getLayer(id)) map.setLayoutProperty(id,'visibility',on?'none':v0);
      liteState=on;try{if(rec&&rec.rec) rec.note('map lite',{on:on,layers:liteIds.length});}catch(e){}}catch(e){}};
  TN.setLite=setLite;
  /* ---- the 3D/2D button (above the compass): 3D is the normal tilted view; 2D is the calmer view (the old Clean camera, tilted 57°),
     a bit zoomed out, with a thicker route and no falling leaves. (It replaces Classic/Clean; a saved 'clean' becomes 3D.)
     TN.viewClean stays the name the other files check, now meaning 2D. */
  TN.viewClean=!!(TN.settings&&TN.settings.view==='2d');
  const applyView=()=>{try{const thick=['interpolate',['linear'],['zoom'],12,6,16,14,20,30];
      if(map.getLayer('tn-route-line')){if(!TN._rw0) TN._rw0=map.getPaintProperty('tn-route-line','line-width');map.setPaintProperty('tn-route-line','line-width',TN.viewClean?thick:TN._rw0);}
      const b=document.getElementById('tn-viewbtn');if(b){b.textContent=TN.viewClean?'2D':'3D';b.classList.toggle('on',TN.viewClean);}}catch(e){}};
  TN.applyView=applyView;
  {const st=document.createElement('style');st.textContent='#tn-viewbtn{position:absolute;right:24px;bottom:252px;z-index:5;width:48px;height:48px;padding:0;border-radius:50%;font:700 15px system-ui,sans-serif;cursor:pointer}#tn-viewbtn.on{background:#2f6fe4!important;color:#fff!important}body.tn-film #tn-viewbtn{visibility:hidden!important}@media (max-width:700px){#tn-viewbtn{bottom:256px;right:20px}}';document.head.appendChild(st);
   const b=document.createElement('button');b.id='tn-viewbtn';b.className='hud notr';b.setAttribute('aria-label','Switch between 3D and 2D');b.textContent=TN.viewClean?'2D':'3D';
   b.onclick=ev=>{ev.stopPropagation();TN.viewClean=!TN.viewClean;try{if(settings&&settings.set) settings.set('view',TN.viewClean?'2d':'3d');}catch(e){}applyView();
     try{if(rec&&rec.rec) rec.note('view',{d2:TN.viewClean});}catch(e){}};
   document.body.appendChild(b);}
  /* (Nov 24) the update marker (?r=, ?bust=) is taken out of the address once the app has started, so the next time the app
     is opened it is a normal start again (with the opening animation and the welcome flight); it stayed in the address
     bar and made every later start count as an update reload */
  setTimeout(()=>{try{if(/[?&](r|bust)=\d/.test(location.search)){const q=location.search.replace(/^\?/,'').split('&').filter(x=>x&&!/^(r|b|bust)=\d*$/.test(x)).join('&');history.replaceState(null,'',location.pathname+(q?'?'+q:'')+location.hash);}}catch(e){}},6000);
  /* (v264 Jan 1, Report #54) as soon as the map's style is in, not once every tile of the view has arrived ('load') */
  let begun=false;const begin=()=>{if(begun) return;begun=true;TN.mark('map-style');scene.styleMap();ready=true;TN.bootT=performance.now();if(nav) try{nav.resumeSession();}catch(e){}   /* (a trip was under way when the page was closed) */
    setTimeout(()=>{try{applyView();setLite(follow);}catch(e){}},500);if(settings){try{settings.applyAll();}catch(e){}}night();
    try{window.TN_PROGRESS&&window.TN_PROGRESS(90,'Building the streets…');}catch(e){}
    try{map.once('idle',()=>{try{window.TN_PROGRESS&&window.TN_PROGRESS(100,'Ready');}catch(e){}});}catch(e){try{window.TN_PROGRESS&&window.TN_PROGRESS(100,'Ready');}catch(e2){}}
    /* opening animation: the city in glowing lines with the MapKoon name, then real colours */
    let started=false;
    if(TN.Intro){try{started=new TN.Intro(scene,map).start(scene.pendingNt!=null?scene.pendingNt:lastNt);}catch(e){}}
    introOn=started;
  };
  let introOn=false;map.on('style.load',begin);map.on('load',begin);
  /* the welcome flight (see the follow camera): first start only, or ?welcome=1; ?welcome=0 never */
  try{const q=location.search;let first=false;try{first=!localStorage.getItem('tn2_welcomed');}catch(e){}
    /* (Nov 24) Settings -> Map and view -> Welcome flight: every start (default), first start only, or off.
       Not after an update reload. */
    const wm='first';   /* (v264 Jan 1, Report #54: only on the very first start; it was on every start, 6 s before the car and the road could be read) */
    const want=!(TN.driveCard&&TN.driveCard.shared)&&!(TN.readSession&&TN.readSession())&&(wm==='always'||(wm==='first'&&first));
    const forced=/[?&]welcome=1/.test(q);
    if(!/[?&]welcome=0/.test(q)&&!TN.ORBIT&&(forced||(want&&!/[?&]r=\d/.test(q)))){
      TN.welcome={t0:0,dur:6200,done:false,forced};
      const stop=()=>{if(TN.welcome&&!TN.welcome.done){TN.welcome.done=true;try{localStorage.setItem('tn2_welcomed','1');}catch(x){}}};
      map.getCanvasContainer().addEventListener('pointerdown',stop,{once:true});
      setTimeout(()=>{if(TN.welcome&&!TN.welcome.t0) TN.welcome.done=true;},30000);   /* (no car found in time: skipped) */
      TN.welcomeHello=()=>{
        const fr=TN.LANG==='fr',d=document.createElement('div');d.id='tn-hello';
        d.innerHTML=(TN.roccoSVG?TN.roccoSVG(54):'')+'<div><b>'+(fr?'Salut, moi c\u2019est Rocco !':'Hi, I\u2019m Rocco!')+'</b><span>'+(fr?'Bienvenue dans MapKoon. On roule ?':'Welcome to MapKoon. Ready to drive?')+'</span></div>';
        const st=document.createElement('style');st.textContent='#tn-hello{position:absolute;left:50%;top:22%;transform:translate(-50%,10px);display:flex;align-items:center;gap:14px;padding:14px 22px 14px 14px;border-radius:22px;'+
          'background:rgb(var(--tn-panel-rgb,24 26 30) / .94);color:var(--tn-text,#fff);font:16px system-ui,sans-serif;z-index:30;opacity:0;transition:opacity .6s,transform .6s;pointer-events:none;box-shadow:0 10px 30px rgba(0,0,0,.35)}'+
          '#tn-hello.on{opacity:1;transform:translate(-50%,0)}#tn-hello b{display:block;font-size:20px;margin-bottom:2px}#tn-hello span{opacity:.8}';
        document.head.appendChild(st);document.body.appendChild(d);
        requestAnimationFrame(()=>d.classList.add('on'));
        setTimeout(()=>d.classList.remove('on'),5200);setTimeout(()=>{d.remove();st.remove();},6000);
        try{if(TN.voice&&TN.voice.say&&!(TN.settings&&TN.settings.voice===false)) TN.voice.say(fr?'Salut, moi c\u2019est Rocco. Bienvenue dans MapKoon !':'Hi, I\u2019m Rocco. Welcome to MapKoon!');}catch(e){}};}}catch(e){}
  /* snapshots are taken right after the map is drawn (the picture is only complete at that moment) */
  map.on('render',()=>{if(rec.rec){const t=performance.now();rec.shoot(map.getCanvas(),map);TN.prof('recording',performance.now()-t);}});
  let limT=0;   /* (v264: the speed limit looked up 4 times a second, not on every frame) */
  let last=performance.now(),fpsN=0,fpsT=performance.now(),worst=0,lastRec=0,prevCar=null,lastFps=0,aaSlow=0;
  let loopErr=0;
  /* ---------- (v264 Jan 1, Report #54) the start in order ----------
     TN.bootK 0: only the roads around the car, the car, the route and the ground are made ready, with most of each frame for it, under the start screen. Roads in, car in and
     shaders ready (or 4 s after the map's style, whatever is missing): the city shows (TN.painted). Then one more kind of thing every 0.15 s: 1 buildings, 2 water, 3 trees,
     4 REM, 5 signs, 6 landmarks, 7 buses and gas stations, 8 chargers, alerts and parking, 9 Christmas, 10 shop signs */
  function bootStep(pnow){
    if(TN.bootK>=10) return;
    if(TN.bootK===0){const wait=pnow-TN.bootT,cell=scene.cells&&scene.cells.size>0;if(cell) TN.mark('roads');if(scene.body3d) TN.mark('car');
      let ok=wait>4000,sh=false;if(!ok) try{sh=scene.warm();}catch(e){sh=true;}
      if(!ok) ok=sh&&cell&&(!!scene.body3d||wait>2500);
      if(!ok) return;
      TN.bootK=1;bootAt=pnow;TN.painted=pnow;TN.mark('first-picture');
      if(!introOn){const b=document.getElementById('tn-boot');if(b){b.style.transition='opacity .25s';b.style.opacity='0';setTimeout(()=>b.remove(),260);}document.body.classList.remove('tn-intro');}
      requestAnimationFrame(()=>{firstPacks();TN.paintDrain();});return;}
    if(pnow-bootAt>=150&&!(net.job&&pnow-bootAt<600)){bootAt=pnow;TN.bootK++;if(TN.bootK===10) TN.mark('all-on');}
  }
  let bootAt=0;
  let displayFrameId=0;
  function loop(){
    requestAnimationFrame(loop);
    const measure=replayTelemetry&&TN.replay?.play;
    const record=!!rec.rec,start=measure||record?performance.now():0;displayFrameId++;
    try{frameBody();}catch(e){if(loopErr++<5) console.warn('frame',e);}
    finally{if(measure&&TN.replay)TN.replay.previousMainMs=performance.now()-start;if(record)rec.previousFrameMs=performance.now()-start;}
    /* (v251 Dec 27) the camera moved: the picture is drawn now, in this same frame. The map library waited for the next one, so only 2 of 3 screen frames
       (38 a second) showed a new picture, at uneven steps: at highway speed that was the stutter */
    if(TN._draw){TN._draw=false;if(map.redraw&&!/[?&]redraw=0/.test(location.search)) try{map.redraw();}catch(e){}}
  }
  const replayTelemetry=new URLSearchParams(location.search).has('replayTelemetry')&&TN.isAdmin();
  function appendReplayTelemetry(report,rows,row,limit){
    if(rows.length<limit)rows.push(row);else report.dropped++;
  }
  function recordReplayFrame(R,car,gap,trackingMs,renderedHeading,headlightHeading){
    const road=car.snapped?(car.w?.id??car.wid??null):null;
    const lane=road!==null&&Number.isInteger(car.lane)?car.lane:null;
    const worker=track.workerFailed?'fallback':!track.engine?'legacy':
      track.workerRequest||track.syncJob?'building':track.revision===undefined?'starting':'ready';
    const report=R.telemetry||(R.telemetry={schema:2,seconds:[],transitions:[],gaps:[],pose:[],dropped:0});
    const second=Math.floor(R.t/1000);
    let bin=R.telemetryBin;
    if(!bin||bin.second!==second){
      bin=R.telemetryBin={second,frames:0,maxGapMs:0,maxTrackingMs:0,over33Ms:0,over50Ms:0};
      appendReplayTelemetry(report,report.seconds,bin,3600);
    }
    bin.frames++;bin.maxGapMs=Math.max(bin.maxGapMs,Math.round(gap*10)/10);
    bin.maxTrackingMs=Math.max(bin.maxTrackingMs,Math.round(trackingMs*10)/10);
    if(gap>33.4)bin.over33Ms++;
    if(gap>50)bin.over50Ms++;
    const prev=R.telemetryState;
    if(!prev||prev.road!==road||prev.lane!==lane||prev.worker!==worker){
      const next={t:Math.round(R.t),road,lane,worker,net:net.ver};
      appendReplayTelemetry(report,report.transitions,next,4096);
      R.telemetryState=next;
    }
    const last=report.pose[report.pose.length-1];
    if(!last||R.t-last.t>=200){
      const finite=n=>Number.isFinite(n)?Math.round(n*100)/100:null;
      appendReplayTelemetry(report,report.pose,{t:Math.round(R.t),road,lane,
        rawHeading:finite(track.rawGpsHeading),matchedHeading:finite(car.matchedHeading),
        renderedHeading:finite(renderedHeading),rightOffsetM:finite(car.snapped?car.lat:null),
        direction:car.snapped?(car.dir??null):null,headlightHeading:finite(headlightHeading)},18000);
    }
    if(gap>50)appendReplayTelemetry(report,report.gaps,{t:Math.round(R.t),gapMs:Math.round(gap),road,worker,
      previousMainMs:R.previousMainMs==null?null:Math.round(R.previousMainMs*10)/10,
      mapNetworkBusy:!!net.job,mapWorkerReady:!!(TN.RW?.ready&&!TN.RW.failed)},1024);
  }
  function frameBody(){
    const pnow=performance.now(),gap=pnow-last,dt=Math.min(0.25,gap/1000);worst=Math.max(worst,gap);last=pnow;
    fpsN++;if(pnow-fpsT>=1000){rec.second(fpsN,worst);if(TN.fb) TN.fb.second(fpsN,worst);lastFps=Math.min(60,Math.round(fpsN*1.4));   /* (v251: every frame counted is now a drawn picture; before, about 1 in 1.4 was. The switches below for a slow screen keep their old meaning) */
      
      if(TN.AA&&ready&&follow){aaSlow=lastFps<30&&lastFps>2&&document.visibilityState==='visible'&&pnow-fpsT<1500?aaSlow+1:0;if(aaSlow===20) try{localStorage.setItem('tn2_aa','0');}catch(e){}}   /* (anti-aliasing off from the next start) */
      fpsN=0;worst=0;fpsT=pnow;}
    if(!ready) return;
    bootStep(pnow);const on=TN.bootK;
    try{if(TN.parkSync) TN.parkSync(net);}catch(e){}   /* (Dec 21) the parking lots the road tiles hold, for the shop signs: with or without a car */
    /* one shared budget for background work each frame (about 7 ms): the road network first, then roads,
       buildings and trees with what is left; whatever doesn't fit waits for the next frame (no stutter) */
    TN.frameT0=pnow;TN.frameNo++;
    /* (v251) driving: 3 ms of it at most, one builder a frame (TN.cellBud, roads.js); standing still 7 ms, so the map fills in fast */
    {const lv=track.last,mv=!!(lv&&(lv.v||0)>1.5);TN.carMov=mv;TN.carV=mv?lv.v:0;TN.WORK_MS=on===0?30:mv?TN.CELL_MS:7;}
    /* back after a pause (the browser was hidden, e.g. by the backup camera): the car jumps straight to where it
       is now, instead of sweeping across the map from where it was */
    if(dt>=0.25&&pnow-(frameBody.prev||pnow)>3000){dX=null;dispHd=null;camHd=null;if(nav){nav.ps=null;nav.relT=0;nav.offT=0;}track.hdRate=0;}
    frameBody.prev=pnow;
    if(net.job){const tn=performance.now();TN.cellTake('net');net.step(on===0?30:TN.carMov?TN.CELL_MS:Math.max(2,Math.min(6,TN.workLeft())));TN.prof('network',performance.now()-tn);}
    /* a safety net: the background builder was sent the new map but hasn't answered in 15 s (stuck or stopped): the
       roads are built here again, so they never stay missing */
    {const RW=TN.RW;if(RW&&!RW.failed&&RW.ready&&RW.syncVer===net.ver&&RW.ver!==net.ver&&RW.syncT&&performance.now()-RW.syncT>15000){if(RW.note) RW.note('no answer',{ver:net.ver});if(TN.RWfail) TN.RWfail();}}
    /* after a network rebuild: the background road builder gets the new packs and heights (worked out in slices) */
    /* (one map update at a time: the next one waits until the background builder has finished the last. On long
       highway drives new map arrived every few seconds and the updates queued up behind each other, each a full
       height calculation, so the requests for roads and buildings waited behind them: buildings didn't appear) */
    {const RW=TN.RW;if(RW&&RW.ready&&!RW.failed&&!net.job&&RW.syncVer!==net.ver&&!(RW.syncVer!==RW.ver&&RW.syncT&&performance.now()-RW.syncT<15000)){const tn=performance.now();
      TN.cellTake('net');if(!RW.sj){RW.sj=net.workerSyncJob();RW.sjVer=net.ver;}
      let r;do{r=RW.sj.next();}while(!r.done&&performance.now()-tn<Math.max(1,Math.min(3,TN.workLeft())));
      if(r.done){RW.sj=null;if(RW.sjVer===net.ver){try{r.value.msg.hVer=(net.hVer||0)+(r.value.msg.remote?1:0);RW.w.postMessage(r.value.msg,r.value.transfer);RW.note?.('requested',[net.ver,r.value.msg.hVer]);RW.syncVer=net.ver;RW.syncT=performance.now();}catch(e){if(TN.RWfail) TN.RWfail();}}}
      TN.prof('network',performance.now()-tn);}}
    if(TN.fly&&TN.fly.on){flyFrame(dt);return;}
    const t0=performance.now();
    /* (a paused replay: the car stays exactly where it is. The tracking otherwise kept moving it ahead on its last
       speed for a few seconds, like a car whose GPS dropped out, and wobbled while it gave up) */
    let car;
    if(TN.replay&&!TN.replay.play&&frameBody.rpCar) car=Object.assign({},frameBody.rpCar);
    else{car=track.frame(Date.now(),dt);if(TN.replay&&car) frameBody.rpCar=Object.assign({},car);}
    const rawDiagnostic=(rec.rec||replayTelemetry&&TN.replay?.play)&&car?{pose:[car.x,car.y,car.z,car.hd],id:car.wid??null,locked:!!car.snapped}:null;
    // Replay-only telemetry; never modifies tracking or sends location data.
    if(TN.replay?.play&&car&&Number.isFinite(car.x)&&Number.isFinite(car.z)){
      const R=TN.replay,A=R.audit||(R.audit=[]),p=A[A.length-1];
      if(!p||R.t<p.t||R.t-p.t>=100){
        if(p&&R.t<p.t) A.length=0;
        if(A.length<30000) A.push({t:R.t,x:car.x,z:car.z,hd:car.hd,lat:car.lat,w:car.w?.id??car.wid??null,on:!!car.snapped,engine:car.engine||'v2',net:net.ver});
      }
    }
    const replayTrackingMs=replayTelemetry&&TN.replay?.play?performance.now()-t0:0;
    if(garage&&car){try{car=garage.frame(car,track.last?track.last.v:0);}catch(e){}}
    TN.prof('track',performance.now()-t0);
    /* (Dec 22) no car position yet (no GPS fix, or browsing the map): bus stops and shelters are still drawn around the map centre */
    if(signs&&on>=5&&!(car&&car.x!=null)) try{signs.updateBus(Date.now());}catch(e){}
    if(TN.tunnel&&TN.tunnel.portalsTick) TN.tunnel.portalsTick();   /* (Dec 26: tunnel portals and the lid over tunnels, tunnel.js v5) */
    if(car&&car.x!=null){
      /* (v257 Dec 28) on a route the car is locked onto the blue line, place and direction (nav.place, nav.js); away from it (over 35 m, or driving another way) it
         follows the GPS as without a route */
      let lock=null;
      if(!track.engine&&nav&&nav.active&&!TN.inGarage){try{lock=nav.place(car,track.last,Date.now(),dt);}catch(e){if(loopErr++<5) console.warn('lock',e);}if(lock) car=lock;}
      else if(nav&&nav.ps!=null) nav.ps=null;
      /* (v245) the car on screen points where the car really drives (TN.noseHd, track.js), as in 3D Replay, and its place is corrected without turning it. Until
         now it was steered toward where it should be: catching up on its place turned the nose away, up to 95 degrees across the street in parking lots and after corners */
      if(track.isHybrid&&car.engine){dX=car.x;dZ=car.z;dH=car.hd;dispHd=car.hd;TN.drawnCar={x:dX,z:dZ};}
      else if(lock){dX=car.x;dZ=car.z;dV=track.last.v;dH=dispHd=TN.turnTo(car.fresh?null:dH,car.hd,dt);if(nav) nav.relAt=0;TN.drawnCar={x:dX,z:dZ};car.hd=dH;}
      else {const vT=track.last?track.last.v:0;
       /* (just released from the route after leaving it: placed straight at the real position if it's more than
          8 m away, rather than driving across a median to get there) */
       const justRel=nav&&nav.relAt&&Date.now()-nav.relAt<1500;
       const jump=dX==null||Math.hypot(car.x-dX,car.z-dZ)>(justRel?8:25);
       if(jump){dX=car.x;dZ=car.z;dH=null;dV=vT;if(justRel) nav.relAt=0;}
       dH=TN.noseHd(dH,car,track,Date.now(),dt);
       /* never inside a building (only off the roads: not while matched to a road or following the route; v206): GPS bouncing off shop walls drew the car inside them (DIX30 parking lot, Nov 25) */
       if(!(track.last&&track.last.dr)&&!TN.inGarage&&!car.snapped&&!(nav&&nav.active&&nav.ps!=null&&!nav.offHi)){try{const ob=TN.outOfBuilding&&TN.outOfBuilding(car.x,car.z);if(ob) car=Object.assign({},car,{x:ob[0],z:ob[1]});}catch(e){}}
       TN.drawnCar={x:dX,z:dZ};   /* (where the car is drawn, for the recording's checks) */
       const hr=dH*Math.PI/180,sx=Math.sin(hr),sz=-Math.cos(hr);
       const ex=car.x-dX,ez=car.z-dZ,along=ex*sx+ez*sz,side=ez*sx-ex*sz,dist=Math.hypot(ex,ez);
       /* stopped: eased into place (settling between the lines of a parking space, small corrections) */
       if(vT<=0.4&&dist<6){const k=Math.min(1,dt*1.5);dX+=ex*k;dZ+=ez*k;}
       else{
         /* along the nose at the real speed, a little faster or slower to catch up (backward only when reversing); to the side a quarter of the speed at most,
            quicker when it is more than 2.5 m out (just matched to another street) */
         const m=0.3+0.25*vT+Math.max(0,Math.abs(side)-2.5)*1.5,sv=Math.max(-m,Math.min(m,side*1.5));
         dV=Math.max(track.last&&track.last.rev?-vT-2:0,vT+Math.max(-3,Math.min(3,along*1.2)));if(track.last&&track.last.rev) dV=Math.max(-vT-2,Math.min(vT+2,along*1.5));
         dX+=(sx*dV-sz*sv)*dt;dZ+=(sz*dV+sx*sv)*dt;
       }
       car=Object.assign({},car,{x:dX,z:dZ,hd:dH});dispHd=dH;}
      /* the car's height changes at most 5 m per second: when it moves onto a road piece at another height (a ramp
         beside a raised highway, after navigation ends), it glides up or down instead of jumping 10 m at once */
      /* (the drawn car follows the tracking directly again: the extra sideways smoothing of builds 116 and 117 caused the
         stepping and the zigzag on screen, while the tracking itself, in the recordings, was smooth) */
      // Run the road scene before vehicle placement and guidance consume its triangles.
      const carLL=TN.fromLocal(car.x,car.z),v=track.last?.v||0;
      const head=car.hd*TN.R;
      TN.aheadDir=follow&&Number.isFinite(head)&&v>4?[Math.sin(head),Math.cos(head)]:null;
      const ac=follow?{lng:carLL[0],lat:carLL[1]}:map.getCenter();
      {const v2=track.last?track.last.v:0;TN.rear=follow&&v2>8&&Number.isFinite(head)&&!TN.replay&&map.getZoom()>15.2?{x:car.x,z:car.z,dx:Math.sin(head),dz:-Math.cos(head)}:null;}   /* (v252: see TN.behind in roads.js) */
      scene.update(ac.lng,ac.lat);
      if(TN.tunnel)try{TN.tunnel.update(dt,track.isHybrid?car:null,track.good);}catch(e){}
      let presentation=null;
      if(track.isHybrid&&!TN.inGarage){
        presentation=scene.vehicleSurface(car,track.good?.acc);
        if(track.presentationState==='gps-last-known'){
          const status=$('status');
          if(status)status.textContent='Last known position · waiting for GPS';
        }else if(presentation?.kind==='surface-pending'||presentation?.kind==='unsupported-near-road'){
          const status=$('status');
          if(status)status.textContent=presentation.kind==='surface-pending'?'Loading road surface…':'GPS position approximate · road uncertain';
        }
        if(presentation?.point){
          car=Object.assign({},car,{x:presentation.point[0],z:presentation.point[1]});
          TN.drawnCar={x:car.x,z:car.z};
        }
      }

      // A current triangle on the confirmed strip supplies presentation height.
      // The hybrid already manages uncertain vertical transitions. Applying a
      // second height filter here can leave the model and camera on different decks.
      const hybridPose=track.isHybrid&&!!car.engine;
      const yT=TN.tunnel?.vehicleHeight()??(hybridPose&&car.snapped?presentation?.hit?.h:null)??(car.y||0);
      if(hybridPose||TN._ys==null||car.groundReset||Math.abs(yT-TN._ys)>30)TN._ys=yT;
      else{const st=5*Math.min(0.1,dt||0.016);TN._ys+=Math.max(-st,Math.min(st,yT-TN._ys));}
      const cp=TN.carHeight(net,car,TN._ys,dispHd,dt);   /* (v251: on top of the road and the blue line, every frame: nav.js) */
      scene.placeCar(car.x,car.z,cp.y,dispHd,track.last?track.last.v:0,dt);
      if(ground){try{ground.update({x:car.x,z:car.z,hd:dispHd},dt);}catch(e){}}
      if(TN.shadows){try{const sl=TN.fromLocal(car.x,car.z);TN.shadows.update(sl[0],sl[1],{x:car.x,z:car.z,y:cp.shadow-0.24,hd:dispHd,br:car.br});}catch(e){}}
      let beamHeading;
      try{beamHeading=scene.updateBeam(hybridPose?{...car,y:TN._ys,hd:dispHd}:car);}catch(e){}
      if(replayTelemetry&&TN.replay?.play)recordReplayFrame(TN.replay,car,gap,replayTrackingMs,dispHd,beamHeading);
      if(nav){try{nav.update(dt,track.engine?car:null);}catch(e){}}
      /* without a route: the speed limit of the road the car is on (from the road tiles) */
      if(nav&&!nav.active&&pnow-limT>=250){limT=pnow;try{const rc=track.car;nav.showLimit(rc&&rc.w&&rc.snapped?(TN.limitFor?TN.limitFor(rc.w,rc.x,rc.z,0,net):(rc.w.lim||null)):null,(track.last?track.last.v:0)*3.6);}catch(e){}}
      /* live traffic lines when browsing the map or looking at a route overview (not while following the car) */
      if(nav&&follow!==lastFollowT){lastFollowT=follow;try{nav.traffic(!follow);}catch(e){}}
      if(chargers&&on>=8) try{chargers.update();}catch(e){}
      if(signs&&on>=5) try{signs.update();}catch(e){}
      if(fsigns&&on>=5) try{fsigns.update();fsigns.frame();}catch(e){}
      if(names&&on>=10) try{names.update();names.frame();}catch(e){}
      try{autoRecenter();}catch(e){}
      {const cc=track.car,lv=track.last;TN.carSlow=!lv||(lv.v||0)<3;TN.carOffRoad=!!(cc&&cc.x!=null&&!cc.snapped&&(!lv||(lv.v||0)<2.5));}   /* (not on a road, and slow: the x-ray bubble) */   /* (tunnel mode: the tunnel you're in, and the view dims) */
      if(incidents&&on>=8&&pnow-(incT||0)>250){incT=pnow;try{const il=TN.fromLocal(car.x,car.z);incidents.update(car,il[0],il[1]);}catch(e){}}
      if(weather){try{weather.carV=track.last?track.last.v:0;weather.carHd=dispHd;const wl=TN.fromLocal(car.x,car.z);weather.update(dt,wl[1],wl[0],car.x,car.y||0,car.z);}catch(e){}}
      const ll=TN.fromLocal(car.x,car.z);
      /* the car leaving the screen while the map isn't following it (at the start of a trip, or after looking around):
         driving off the edge brings the view back to the car right away, instead of after the usual wait */
      const viewBusy=(nav&&((nav.res&&nav.res.style.display!=='none'&&nav.res.childElementCount)||(nav.ov&&nav.ov.style.display!=='none')||(nav.lookAway&&Date.now()<nav.lookAway)))||(document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName));
      if(!follow&&ready&&!viewBusy&&performance.now()-lastTouchT>3000&&track.last&&(track.last.v||0)>2&&typeof startFollow==='function'){   /* (v252: not while a finger is on the map, nor in the 3 s after: it pulled the map back under the finger) */
        try{const pp=map.project([ll[0],ll[1]]),Wd=map.getContainer().clientWidth,Hd=map.getContainer().clientHeight;
          if(pp.y>Hd*0.93||pp.y<Hd*0.05||pp.x<Wd*0.03||pp.x>Wd*0.97){startFollow();try{if(rec&&rec.rec) rec.note('car off screen',{x:Math.round(pp.x),y:Math.round(pp.y)});}catch(e){}}}catch(e){}}
      if(follow){
        const kmh=(track.last?track.last.v:0)*3.6;
        /* heading-up, like Tesla's map: the car always points straight up the screen and in a turn the whole map
           turns around it (the camera is locked to the car's smooth on-screen direction, with only a very light
           smoothing against tiny jitters) */
        if(camHd===null) camHd=car.hd;
        /* (v246 Dec 27) smooth turning, always on: the map glides just behind the car's nose (TN.TURN_CAM, track.js), the same at any
           frame rate. Only Admin Mode has the switch (off: the map turns almost with the car, 12) */
        camHd=(camHd+TN.angDiff2(car.hd,camHd)*TN.ease(TN.settings&&TN.settings.smoothTurn2===false?12:TN.TURN_CAM,dt)+360)%360;
        /* Codriver-style view: higher and further back (camera about 40 m up), so the car is always well above
           any bridge deck and the road ahead is visible. A little more zoomed out at speed. */
        /* Codriver-style zoom: close to the car when stopped, zooming out smoothly as speed builds up (fully out
           from about 60 km/h). Never so close that the camera could reach a bridge deck. */
        /* matched to Codriver's screenshots: more top-down and close when stopped, more tilted (horizon in view)
           and moderately zoomed out at speed */
        sKmh+=(kmh-sKmh)*Math.min(1,dt*0.8);
        /* from Codriver on Tessy's screen: tilted enough to see the sky and the city ahead, close when slow,
           further back at speed */
        const sf=Math.pow(Math.min(1,sKmh/70),0.9),y=hybridPose?TN._ys:(car.y||0),pitch=66+3*sf;
        /* stopped: close on the car (it fills more of the screen), like Codriver at a light */
        let zoom=21.85-2.05*sf;
        {const Hc=map.transform.height||600,c=1.5*Hc*Math.cos(pitch*TN.R)*40075016.7*Math.cos(ll[1]*TN.R)/512;
         /* camera height at a zoom is c/2^zoom: keep it at least 8 m above the car */
         /* on raised roads keep the camera 8 m above the car (clear of any deck); on the ground 4.5 m is enough */
         zMaxNow=Math.log2(c/(y>0.5?y+8:3.5));if(zoom>zMaxNow) zoom=zMaxNow;}
        /* with a route: tilted a little more, so the sky shows below the navigation bar;
           before exits, forks and roundabouts: the bird's-eye view (higher and more from above) */
        let pitchT=pitch,zoomT=zoom;
        /* (Dec 23: 48 degrees and 1.2 zoom levels out, was 32 and 1.1: from straight above the green signs and the split were lost; at 48 you see all the lanes diverging and the signs over them) */
        if(nav&&nav.active){pitchT=Math.min(74,pitch+5);const b=nav.bird||0;if(b>0.01){pitchT=pitchT*(1-b)+48*b;zoomT=zoom-1.2*b;}}
        if(pitchT!==pitch){const Hc=map.transform.height||600,c2=1.5*Hc*Math.cos(pitchT*TN.R)*40075016.7*Math.cos(ll[1]*TN.R)/512;
          zMaxNow=Math.log2(c2/(y>0.5?y+8:3.5));if(zoomT>zMaxNow) zoomT=zMaxNow;}
        gZoom+=(zoomT-gZoom)*Math.min(1,dt*1.2);gPitch+=(pitchT-gPitch)*Math.min(1,dt*2.5);
        if(hybridPose)camY=y;
        else camY+=(y-camY)*Math.min(1,dt*4);
        const H=map.transform.height||800;
        /* the map can only aim at the ground. On a raised road the car is above the ground point, so it showed up
           too high on the screen (looking like it flies, or even off the top of the screen on the Champlain bridge).
           Aim at the ground point that lines up with the car instead: a little ahead, by height x tan(pitch). */
        /* (the 2D/3D camera angle, worked out here because the aim below needs the angle actually used: it used the
           Classic angle, up to 74° with a route, against 52° in Clean, so on raised roads like the Champlain bridge the
           aim went 30 m too far ahead and the car slid off the bottom of the screen) */
        {const want=TN.viewClean?1:0;TN._ck=(TN._ck==null?want:TN._ck)+(want-(TN._ck==null?want:TN._ck))*Math.min(1,(dt||0.016)*2.5);}
        const ck=TN._ck||0,pitchNow=gPitch+(57-gPitch)*ck;   /* (2D: the old Clean camera, 57°, tilted toward the horizon; flat from above was too much, Nov 17) */
        let aim=ll;
        if(camY>0.3){
          const d=camY*Math.tan(pitchNow*TN.R),hr=camHd*TN.R;
          aim=TN.fromLocal(car.x+Math.sin(hr)*d,car.z-Math.cos(hr)*d);
        }
        autoZoom=gZoom;
        /* 2D view: flat and a little zoomed out (was 2 levels: too far, Nov 17), the car a little lower than the middle so more road ahead shows */
        const view={center:aim,bearing:camHd,zoom:Math.min(gZoom+userZoom,zMaxNow)-0.35*ck,pitch:pitchNow,padding:{top:Math.round(H*(0.56-0.06*ck)),bottom:0,left:0,right:0}};   /* (Clean: a bit higher than Classic, not "from space": 0.9 zoom out, 50°; it was 1.7 and 45°, which also drew up to a million triangles) */
        /* (Nov 24) the welcome flight, on the very first start (and with ?welcome=1, for videos): the camera starts high
           above the city and sweeps down in a curve to the car, while Rocco says hello. About 6 s, right after the
           opening animation. Any tap ends it. */
        try{const W=TN.welcome;if(W&&!W.done){
          if(!W.forced&&kmh>=7.2&&track.last?.acc<=25)W.done=true;
          else if(document.body.classList.contains('tn-intro')||!ready){W.t0=0;}
          else{if(!W.t0){W.t0=performance.now();W.from={c:aim,z:Math.max(12.6,view.zoom-5),p:20,b:view.bearing-140};try{TN.welcomeHello&&TN.welcomeHello();}catch(e){}}
            const k=Math.min(1,(performance.now()-W.t0)/W.dur),e=k<0.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,F=W.from;
            const db=((view.bearing-F.b+540)%360)-180;
            view.zoom=F.z+(view.zoom-F.z)*e;view.pitch=F.p+(view.pitch-F.p)*e;view.bearing=F.b+db*e;
            view.padding={top:Math.round(view.padding.top*e),bottom:0,left:0,right:0};
            if(k>=1){W.done=true;try{localStorage.setItem('tn2_welcomed','1');}catch(x){}}}}}catch(e){}
        // Leave the WebGL and loader loops running, but avoid reopening a
        // MapLibre camera move for sub-pixel changes while the map settles.
        const prev=lastFollowView;
        if(!prev||Math.abs(view.center[0]-prev.center[0])>1e-7||Math.abs(view.center[1]-prev.center[1])>1e-7||
           Math.abs(TN.angDiff2(view.bearing,prev.bearing))>.001||Math.abs(view.zoom-prev.zoom)>.0001||
           Math.abs(view.pitch-prev.pitch)>.001||view.padding.top!==prev.padding.top){
          map.jumpTo(view);TN._draw=true;
          lastFollowView=view;
        }
        if(ready) setLite(true);
      }else lastFollowView=null;
      /* roads and trees are built around the car while following, and around what you look at when you browse */
      /* building ahead: while driving, the areas in the direction you're going are built first (roads), and trees,
         buildings and water are centred up to 200 m ahead, so what you're about to see is ready before you get there */
      let ahead=ac;
      {const v=track.last?track.last.v:0;
       if(follow&&car&&car.hd!=null&&v>4){const hr=car.hd*TN.R;   /* (east, north) */
         const d=Math.min(200,v*8),q=TN.fromLocal(car.x+Math.sin(hr)*d,car.z-Math.cos(hr)*d);ahead={lng:q[0],lat:q[1]};}
      }
      if(trees&&on>=3){try{trees.update(ahead.lng,ahead.lat,lastFps);}catch(e){}}
      if(buildings&&on>=1){try{buildings.update(ahead.lng,ahead.lat,lastFps);}catch(e){}}
      if(landmarks&&on>=6){try{landmarks.update(ac.lng,ac.lat);}catch(e){}}
      if(rem&&on>=4){try{const tr0=performance.now(),q=TN.toLocal(ac.lng,ac.lat);rem.update(dt,q[0],q[1]);TN.prof('rem',performance.now()-tr0);}catch(e){}}
      if(buses&&on>=7){try{const tb0=performance.now(),q=TN.toLocal(ac.lng,ac.lat);buses.update(dt,q[0],q[1]);TN.prof('buses',performance.now()-tb0);}catch(e){}}
      if(fuel&&on>=7){try{const q=TN.toLocal(ac.lng,ac.lat);fuel.update(dt,q[0],q[1]);}catch(e){}}
      if(chg3d&&on>=8){try{const q=TN.toLocal(ac.lng,ac.lat);chg3d.update(dt,q[0],q[1]);}catch(e){}}
      if(parking&&on>=8){try{parking.update(dt);}catch(e){}}
      if(water&&on>=2){try{water.update(dt,ahead.lng,ahead.lat);}catch(e){}}
      if(season){try{if(follow&&car&&car.x!=null) season.update(dt,car.x,car.y||0,car.z,lastFps);else{const q=TN.toLocal(ac.lng,ac.lat);season.update(dt,q[0],0,q[1],lastFps);}}catch(e){}}
      /* brake lights: on while slowing down clearly, and while stopped (like a held brake) */
      {const L=track.last;if(L&&L.t!==brk.t){
        brk.t=L.t;brk.v=L.v;
        /* the speed trend over the last 2 s (a straight-line fit): steady even with noisy readings */
        brk.h=(brk.h||[]).filter(q=>L.t-q[0]<2200);brk.h.push([L.t,L.v]);
        if(brk.h.length>=2){const n=brk.h.length,mt=brk.h.reduce((a,q)=>a+q[0],0)/n,mv=brk.h.reduce((a,q)=>a+q[1],0)/n;
          let num=0,den=0;for(const q of brk.h){num+=(q[0]-mt)*(q[1]-mv);den+=(q[0]-mt)**2;}brk.d=den>0?-num/den*1000:0;}}
       const v=track.last?track.last.v:0;
       /* braking: slowing down by more than 0.6 m/s per second, or creeping to a stop; stays on 0.8 s after */
       const braking=v>0.5&&(brk.d>0.6||(v<3&&brk.d>0.25));
       if(braking) brk.hold=Date.now();
       const on=braking||Date.now()-(brk.hold||0)<800||(!!track.last&&v<0.5);
       brk.k+=((on?1:0)-brk.k)*Math.min(1,dt*(on?12:5));try{scene.setBrake(Math.round(brk.k*20)/20);}catch(e){}}
      try{scene.blinkTick(performance.now());}catch(e){}
      if(replayTelemetry&&TN.replay?.play){
        const R=TN.replay,t=R.telemetry;
        if(t&&(!R.lastDisplay||R.t-R.lastDisplay>=200||gap>50)){
          R.lastDisplay=R.t;
          const model=scene.car3d,p=model?.position,center=map.getCenter();
          appendReplayTelemetry(t,t.display||(t.display=[]),{frame:displayFrameId,t:Math.round(R.t),
            raw:rawDiagnostic??null,draw:p?[p.x,p.y,p.z,-model.rotation.y/TN.R,model.visible]:null,
            camera:[center.lng,center.lat,map.getBearing(),map.getPitch(),map.getZoom()],
            revisions:[net.ver,net.hVer??0,track.revision??null,track.heightRevision??null],
            surface:presentation,association:track.surfaceState??null},4800);
        }
      }
      if(rec.rec){
        const model=scene.car3d,p=model?.position;
        rec.displayFrame(displayFrameId,gap,track,rawDiagnostic,p?{x:p.x,y:p.y,z:p.z,heading:-model.rotation.y/TN.R,visible:model.visible}:null,
          map,presentation,net,follow);
      }
      if(rec.rec&&Date.now()-lastRec>=500){
        lastRec=Date.now();rec.frame(car,map.getZoom(),follow);
        /* something looks wrong: take a snapshot right away */
        if(prevCar){
          const v=track.last?track.last.v:0,mv=Math.hypot(car.x-prevCar.x,car.z-prevCar.z);
          if(mv>Math.max(6,v*0.5*2)) rec.wantShot('jump');
          else if(Math.abs((car.y||0)-prevCar.y)>1.5) rec.wantShot('height');
          else if(!car.snapped&&v>5) rec.wantShot('off road');
          else if(lastFps&&lastFps<15) rec.wantShot('slow');
        }
        prevCar={x:car.x,z:car.z,y:car.y||0};
      }
    }else{

      if(rec.rec)rec.displayFrame(displayFrameId,gap,track,null,null,map,null,net,follow);
      const c=map.getCenter();TN.rear=null;scene.update(c.lng,c.lat);
      if(trees&&on>=3){try{trees.update(c.lng,c.lat,lastFps);}catch(e){}}
      if(buildings&&on>=1){try{buildings.update(c.lng,c.lat,lastFps);}catch(e){}}
      if(landmarks&&on>=6){try{landmarks.update(c.lng,c.lat);}catch(e){}}
      if(rem&&on>=4){try{const q=TN.toLocal(c.lng,c.lat);rem.update(dt,q[0],q[1]);}catch(e){}}
      if(buses&&on>=7){try{const q=TN.toLocal(c.lng,c.lat);buses.update(dt,q[0],q[1]);}catch(e){}}
      /* (Dec 21) no car yet (a computer without GPS, or before the first fix): the shop signs still run, around the map's centre */
      if(names&&on>=10){try{names.update();names.frame();}catch(e){}}
      if(fuel&&on>=7){try{const q=TN.toLocal(c.lng,c.lat);fuel.update(dt,q[0],q[1]);}catch(e){}}
      if(chg3d&&on>=8){try{const q=TN.toLocal(c.lng,c.lat);chg3d.update(dt,q[0],q[1]);}catch(e){}}
      if(season){try{const q=TN.toLocal(c.lng,c.lat);season.update(dt,q[0],0,q[1],lastFps);}catch(e){}}
      if(water&&on>=2){try{water.update(dt,c.lng,c.lat);}catch(e){}}
    }
  }
  /* one frame of the 3D replay (trip3d.js TN.fly): its car and camera, the city around them; no navigation, alerts, parking or live tracking */
  function flyFrame(dt){
    const F=TN.fly,p=F.step(dt),v=F.run?p.v:0,ll=TN.fromLocal(p.x,p.z),car={x:p.x,z:p.z,y:p.y,hd:p.hd,snapped:false,lat:0},go=f=>{try{f();}catch(e){if(loopErr++<5) console.warn('3D replay',e);}};
    track.car=car;track.last={x:p.x,z:p.z,v:v,hd:p.hd,t:Date.now(),acc:5};TN.drawnCar={x:p.x,z:p.z};TN.carSlow=v<3;TN.carOffRoad=false;
    TN.aheadDir=v>4?[Math.sin(p.hd*TN.R),Math.cos(p.hd*TN.R)]:null;
    TN.rear=null;scene.update(ll[0],ll[1]);scene.placeCar(p.x,p.z,p.y,p.hd,v,dt);TN._ys=p.y;
    if(ground) go(()=>ground.update({x:p.x,z:p.z,hd:p.hd},dt));
    if(TN.shadows) go(()=>TN.shadows.update(ll[0],ll[1],{x:p.x,z:p.z,y:p.y,hd:p.hd}));
    go(()=>scene.updateBeam(car));
    if(signs) go(()=>signs.update());if(fsigns) go(()=>{fsigns.update();fsigns.frame();});if(names) go(()=>{names.update();names.frame();});
    if(weather) go(()=>{weather.carV=v;weather.carHd=p.hd;weather.update(dt,ll[1],ll[0],p.x,p.y,p.z);});
    F.camera(map,dt);if(ready) setLite(true);
    /* what the car is about to reach is built first: further ahead the faster it plays */
    const q=F.path.at(p.s+Math.min(350,v*8*Math.sqrt(F.k))),a=TN.fromLocal(q[0],q[1]);
    if(trees) go(()=>trees.update(a[0],a[1],lastFps));if(buildings) go(()=>buildings.update(a[0],a[1],lastFps));if(landmarks) go(()=>landmarks.update(ll[0],ll[1]));
    for(const m of [rem,buses,fuel,chg3d]) if(m) go(()=>m.update(dt,p.x,p.z));
    if(water) go(()=>water.update(dt,a[0],a[1]));if(season) go(()=>season.update(dt,p.x,p.y,p.z,lastFps));
    go(()=>{scene.setBrake(Math.round(F.brk*20)/20);scene.blinkTick(performance.now());});
  }
  requestAnimationFrame(loop);
  /* when not following, still load roads where the map is looked at */
  let browsePackAt=0;
  map.on('move',()=>{if(!follow&&Date.now()-browsePackAt>350){browsePackAt=Date.now();const c=map.getCenter();wantPacks(c.lng,c.lat);}});
  map.on('moveend',()=>{if(!follow){const c=map.getCenter();wantPacks(c.lng,c.lat);}});
  const iv=setInterval(()=>{
    if(!idx)return;
    const fix=track.good||track.last;
    if(follow&&fix?.acc<=60&&Number.isFinite(fix.x)&&Number.isFinite(fix.z)){
      // A stationary first fix can arrive before the manifest.
      wantPacks(...TN.fromLocal(fix.x,fix.z));
    }else{
      const c=map.getCenter();wantPacks(c.lng,c.lat);
    }
    clearInterval(iv);
  },500);
})();
