/*!
 * claude-comments.js : calque de commentaires « à la Figma » pour pages HTML produites par Claude.
 * Intégration : une balise script src="claude-comments.js" juste avant la fin du body.
 * Le fichier ne contient volontairement aucune fermeture de balise script en
 * toutes lettres : il reste sûr à incorporer tel quel dans une balise script inline.
 * Options (avant le script) : window.CW_USER = { name:"Prénom", initial:"P" };
 * Données : bloc <script type="application/json" id="cw-data"> (créé automatiquement si absent),
 * avec repli localStorage (clé cw-store:<pathname>) pour les pages non re-publiées.
 */
(function(){
if(!document.getElementById("cw-style")){
var s=document.createElement("style");s.id="cw-style";
s.textContent="#cw-root{\n  --cw-blue:#009CFF;\n  --cw-orange:#E8704E;\n  --cw-claude:#FA6742;\n  --cw-green:#2BB673;\n  --cw-bar-bg:#222931;\n  --cw-bar-line:#37424B;\n  --cw-bar-hover:#2C343D;\n  --cw-bar-ink:#B9C2CB;\n  --cw-card:#23292F;\n  --cw-ink:#EDF1F4;\n  --cw-muted:#98A5AF;\n  --cw-line:#39424A;\n  --cw-field:#1A1F24;\n  --cw-shadow:0 10px 34px rgba(0,0,0,.5);\n  position:absolute;top:0;left:0;width:100%;height:0;\n  font-family:\"Public Sans\",system-ui,sans-serif;font-size:14px;line-height:1.45;\n  pointer-events:none;\n}\n#cw-root.cw-light{\n  --cw-card:#FFFFFF;--cw-ink:#1B2126;--cw-muted:#6C7A85;--cw-line:#E3E9EE;\n  --cw-field:#F0F4F7;--cw-shadow:0 8px 30px rgba(15,30,40,.18);\n}\n#cw-root *{box-sizing:border-box}\n#cw-root button{font:inherit;cursor:pointer}\n#cw-root [hidden]{display:none!important}\n#cw-root.cw-hidden .cw-bar,#cw-root.cw-hidden .cw-pin,#cw-root.cw-hidden .cw-zone,\n#cw-root.cw-hidden .cw-panel,#cw-root.cw-hidden .cw-card,#cw-root.cw-hidden .cw-menu{display:none!important}\n\n#cw-capture{position:fixed;inset:0;z-index:100001;display:none;pointer-events:auto;cursor:crosshair}\n#cw-root.cw-mode #cw-capture{display:block}\n\n.cw-zonedraft,.cw-zone{position:absolute;border:2px dashed var(--cw-blue);border-radius:4px;pointer-events:none}\n.cw-zonedraft{position:fixed;z-index:100002;background:rgba(0,156,255,.06)}\n.cw-zone{z-index:44;opacity:0;transition:opacity .15s}\n.cw-zone.cw-on{opacity:1}\n\n.cw-pin{position:absolute;z-index:45;width:32px;height:32px;\n  display:grid;place-items:center;filter:drop-shadow(0 3px 8px rgba(10,25,40,.3));\n  pointer-events:auto;cursor:pointer;transition:transform .1s, opacity .15s;margin:-29px 0 0 -3px;\n  opacity:.45}\n.cw-pin.cw-full{opacity:1}\n.cw-pin svg{width:32px;height:32px;display:block}\n.cw-pin:hover,.cw-pin.cw-active{transform:scale(1.1);opacity:1}\n/* en mode commentaire, les pins existants restent cliquables au-dessus de la couche de capture */\n#cw-root.cw-mode .cw-pin{z-index:100002;cursor:pointer}\n.cw-pin .cw-fold{position:absolute;top:-4px;right:-4px;width:16px;height:16px;border-radius:50%;\n  background:var(--cw-ink);color:var(--cw-card);font-size:10px;line-height:16px;text-align:center;font-weight:700}\n.cw-pin .cw-alert{position:absolute;top:-7px;right:-7px;width:16px;height:16px;border-radius:50%;\n  background:#E8483F;color:#fff;font-size:11px;line-height:16px;text-align:center;font-weight:800}\n.cw-pin .cw-alert + .cw-fold{right:12px}\n\n.cw-card{position:fixed;z-index:100005;background:var(--cw-card);color:var(--cw-ink);\n  border:1px solid var(--cw-line);border-radius:14px;box-shadow:var(--cw-shadow);pointer-events:auto}\n.cw-preview{width:300px;padding:12px 14px;pointer-events:none}\n.cw-preview .cw-who{display:flex;align-items:center;gap:8px;margin-bottom:6px}\n.cw-preview .cw-txt{color:var(--cw-ink);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}\n.cw-preview .cw-replies{margin-top:6px;font-size:12.5px;color:var(--cw-muted)}\n.cw-preview .cw-claude-line{margin-top:8px;padding:8px 10px;border-radius:8px;background:var(--cw-field);\n  font-size:12.5px;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}\n.cw-preview .cw-claude-line b{color:var(--cw-orange)}\n.cw-preview .cw-claude-line.cw-alert-line{border:1px solid #E8483F}\n\n.cw-av2{width:26px;height:26px;border-radius:50%;flex:none;display:grid;place-items:center;\n  font-weight:700;font-size:13px;color:#fff;background:var(--cw-blue)}\n.cw-av2.cw-claude{background:var(--cw-orange)}\n.cw-name{font-weight:600;font-size:13.5px}\n.cw-time{color:var(--cw-muted);font-size:12px;margin-left:4px}\n\n.cw-thread{width:380px;max-width:calc(100vw - 20px);display:flex;flex-direction:column;max-height:72vh}\n.cw-thread-head{display:flex;align-items:center;justify-content:space-between;\n  padding:12px 14px;border-bottom:1px solid var(--cw-line);font-weight:600;cursor:move;user-select:none}\n.cw-thread-head .cw-acts{display:flex;gap:4px}\n.cw-iconbtn{border:none;background:none;color:var(--cw-muted);width:30px;height:30px;border-radius:8px;display:grid;place-items:center}\n.cw-iconbtn:hover{background:var(--cw-field);color:var(--cw-ink)}\n.cw-msgs{overflow-y:auto;padding:6px 0}\n.cw-msg{display:flex;gap:10px;padding:10px 14px;position:relative}\n.cw-editmsg{border:none;background:none;color:var(--cw-muted);width:26px;height:26px;border-radius:6px;\n  display:grid;place-items:center;flex:none;opacity:0;transition:opacity .12s}\n.cw-msg:hover .cw-editmsg{opacity:1}\n.cw-editmsg:hover{background:var(--cw-field);color:var(--cw-ink)}\n.cw-editarea{width:100%;margin-top:4px;resize:vertical;border:1px solid var(--cw-blue);border-radius:8px;\n  background:var(--cw-field);color:var(--cw-ink);font:inherit;font-size:13.5px;padding:8px 10px;min-height:44px;outline:none}\n.cw-msg .cw-body{min-width:0;flex:1}\n.cw-msg .cw-text{white-space:pre-wrap;overflow-wrap:break-word;margin-top:2px}\n.cw-msg img.cw-msg-img{max-width:100%;border-radius:8px;margin-top:8px;border:1px solid var(--cw-line);display:block}\n.cw-msg .cw-prompt-chip{margin-top:8px;padding:8px 10px;border-radius:8px;background:var(--cw-field);font-size:12.5px}\n.cw-msg .cw-prompt-chip b{color:var(--cw-blue);font-weight:600}\n\n.cw-composebox{border-top:1px solid var(--cw-line)}\n.cw-composer .cw-composebox{border-top:none}\n.cw-imgprompt{display:flex;align-items:flex-start;gap:8px;margin:0 14px 12px;padding:8px 10px;\n  border:1px solid var(--cw-blue);border-radius:10px;background:var(--cw-field)}\n.cw-imgprompt .cw-cmd{color:var(--cw-blue);font-weight:600;font-size:12.5px;white-space:nowrap;padding-top:6px}\n.cw-imgprompt textarea{flex:1;border:none;outline:none;background:none;color:var(--cw-ink);\n  font:inherit;font-size:13px;resize:none;min-height:30px;max-height:90px;padding:4px 0}\n.cw-imgprompt .cw-iconbtn{width:24px;height:24px}\n.cw-apihint{margin:-6px 14px 12px;font-size:11.5px;color:var(--cw-muted)}\n.cw-attach{margin:10px 14px 0;position:relative;display:inline-block}\n.cw-attach img{max-height:72px;border-radius:8px;border:1px solid var(--cw-line);display:block}\n.cw-attach button{position:absolute;top:-8px;right:-8px;width:20px;height:20px;border-radius:50%;\n  border:none;background:var(--cw-ink);color:var(--cw-card);font-size:11px;line-height:20px;padding:0}\n.cw-autoc{margin:8px 14px 0;display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:8px;\n  background:var(--cw-field);border:1px solid var(--cw-line);font-size:12.5px;cursor:pointer}\n.cw-autoc b{color:var(--cw-blue);font-weight:600}\n.cw-autoc span{color:var(--cw-muted);font-size:11px}\n.cw-inputrow{display:flex;gap:8px;align-items:center;padding:12px 14px}\n.cw-inputrow.cw-tall{align-items:flex-end}\n.cw-inputrow.cw-tall .cw-av2{align-self:flex-start;margin-top:7px}\n.cw-inputrow textarea{flex:1;resize:none;border:none;outline:none;overflow-y:auto;\n  background:var(--cw-field);color:var(--cw-ink);border-radius:10px;padding:10px 12px;\n  font:inherit;max-height:160px;min-height:40px;height:40px}\n.cw-sendbtn{width:36px;height:36px;flex:none;border:none;border-radius:50%;\n  background:var(--cw-blue);color:#fff;display:grid;place-items:center}\n.cw-imgbtn{width:36px;height:36px;flex:none;border:none;border-radius:50%;\n  background:none;color:var(--cw-muted);display:grid;place-items:center}\n.cw-imgbtn:hover{background:var(--cw-field);color:var(--cw-ink)}\n\n.cw-composer{width:360px;max-width:calc(100vw - 20px);cursor:move}\n.cw-composer .cw-inputrow{cursor:auto}\n\n/* ---- barre (design Figma : fond #222931 fixe, quel que soit le th\u00e8me) ---- */\n.cw-bar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:100006;\n  display:flex;align-items:center;gap:12px;padding:8px 12px;border-radius:999px;\n  background:var(--cw-bar-bg);border:1px solid var(--cw-bar-line);\n  box-shadow:0 10px 34px rgba(0,0,0,.35);pointer-events:auto}\n.cw-tool{position:relative;border:none;background:transparent;color:var(--cw-bar-ink);\n  width:40px;height:40px;border-radius:50%;display:grid;place-items:center;flex:none}\n.cw-tool:hover{background:var(--cw-bar-hover);color:#fff}\n.cw-tool.cw-on{background:var(--cw-blue);color:#fff}\n.cw-tool.cw-api-ok{box-shadow:inset 0 0 0 2px var(--cw-green)}\n.cw-tool .cw-badge{position:absolute;top:-2px;right:-2px;min-width:16px;height:16px;border-radius:8px;\n  background:var(--cw-orange);color:#fff;font-size:10px;font-weight:700;line-height:16px;padding:0 4px}\n.cw-tool .cw-icon-check2{display:none}\n#cw-mode-btn.cw-done .cw-icon-check2{display:none}\n.cw-ring{display:none}\n.cw-restore{display:none;position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:100010;width:44px;height:44px;border-radius:50%;\n  background:var(--cw-bar-bg);border:1px solid var(--cw-bar-line);color:#B9C2CB;\n  place-items:center;pointer-events:auto;opacity:0;transition:opacity .15s}\n.cw-restore.cw-show{opacity:1}\n.cw-restore:hover{color:#fff;background:var(--cw-bar-hover)}\n.cw-hotzone{position:fixed;left:50%;transform:translateX(-50%);bottom:0;width:160px;height:90px;z-index:100009;pointer-events:auto;display:none}\n#cw-root.cw-hidden .cw-hotzone{display:block}\n#cw-root.cw-hidden .cw-restore{display:grid}\n.cw-claude-btn{border:none;border-radius:999px;background:var(--cw-claude);color:#fff;\n  display:flex;gap:6px;align-items:center;padding:10px 14px 10px 12px;\n  font-weight:500;font-size:14.5px;letter-spacing:-.02em;flex:none}\n.cw-claude-btn:hover{background:#F3512D}\n.cw-claude-btn svg{flex:none}\n.cw-claude-btn .cw-lbl-short{display:none}\n@media (max-width:760px){\n  .cw-claude-btn .cw-lbl-full{display:none}\n  .cw-claude-btn .cw-lbl-short{display:inline}\n}\n@media (max-width:520px){\n  .cw-claude-btn .cw-lbl-short{display:none}\n  .cw-claude-btn{width:40px;height:40px;padding:0;justify-content:center;border-radius:50%;gap:0}\n}\n\n/* menus contextuels */\n.cw-menu{position:fixed;z-index:100008;min-width:210px;background:#191F26;color:#F1F3F5;\n  border:1px solid #2A333B;border-radius:12px;box-shadow:0 10px 34px rgba(0,0,0,.5);padding:6px;pointer-events:auto}\n.cw-menu button{display:flex;align-items:center;gap:8px;width:100%;text-align:left;border:none;background:none;color:#F1F3F5;\n  padding:9px 12px;border-radius:8px;font-size:13.5px}\n.cw-menu button:hover{background:#009CFF;color:#fff}\n.cw-menu button .cw-dots{display:inline-flex;gap:3px;margin-left:auto}\n.cw-menu button.cw-disabled{opacity:.45;cursor:default}\n.cw-menu button.cw-disabled:hover{background:none;color:#F1F3F5}\n.cw-soon{margin-left:auto;font-size:10.5px;font-weight:600;letter-spacing:.02em;color:#98A5AF;\n  border:1px solid #39424A;border-radius:999px;padding:1px 7px;text-transform:uppercase}\n.cw-imgbtn.cw-disabled{opacity:.35;cursor:default}\n.cw-menu button .cw-dots i{width:7px;height:7px;border-radius:50%;background:var(--cw-green)}\n\n/* panneau cl\u00e9 API */\n.cw-api{position:fixed;z-index:100007;display:flex;gap:8px;align-items:center;padding:10px;\n  background:var(--cw-card);border:1px solid var(--cw-line);border-radius:12px;box-shadow:var(--cw-shadow);pointer-events:auto}\n.cw-api input{border:1px solid var(--cw-line);background:var(--cw-field);color:var(--cw-ink);\n  border-radius:8px;padding:8px 10px;font:inherit;font-size:13px;width:230px}\n.cw-api .cw-prov{position:relative}\n.cw-api .cw-prov select{appearance:none;-webkit-appearance:none;border:1px solid var(--cw-line);background:var(--cw-field);\n  color:var(--cw-ink);border-radius:8px;padding:8px 26px 8px 24px;font:inherit;font-size:13px;outline:none}\n.cw-api .cw-prov select:focus,.cw-api .cw-prov select:focus-visible{outline:none;box-shadow:none;border-color:var(--cw-line)}\n.cw-api input:focus,.cw-api input:focus-visible{outline:none}\n.cw-api .cw-prov::after{content:\"\";position:absolute;right:8px;top:50%;width:8px;height:8px;\n  border-right:2px solid var(--cw-muted);border-bottom:2px solid var(--cw-muted);\n  transform:translateY(-70%) rotate(45deg);pointer-events:none}\n.cw-api .cw-prov .cw-provdot{position:absolute;left:9px;top:50%;transform:translateY(-50%);width:8px;height:8px;\n  border-radius:50%;background:#fff;box-shadow:0 0 0 1px var(--cw-line);pointer-events:none}\n.cw-api .cw-prov .cw-provdot.cw-on{background:var(--cw-green);box-shadow:none}\n.cw-api .cw-ok{border:none;border-radius:8px;background:#fff;color:#1B2126;padding:8px 16px;font-weight:600;font-size:13px;\n  display:inline-flex;align-items:center;gap:6px;min-width:74px;justify-content:center}\n.cw-api .cw-ok.cw-okvalid{background:var(--cw-green);color:#fff}\n.cw-api .cw-ok svg{animation:cw-pop .3s ease}\n@keyframes cw-pop{from{transform:scale(.3);opacity:0}to{transform:scale(1);opacity:1}}\n\n/* panneau des r\u00e9solus */\n.cw-panel{position:fixed;right:18px;bottom:18px;width:400px;height:540px;z-index:100006;\n  display:none;flex-direction:column}\n.cw-panel.cw-open{display:flex}\n.cw-panel-head{padding:8px 10px 8px 14px;border-bottom:1px solid var(--cw-line);font-weight:600;display:flex;justify-content:space-between;align-items:center;cursor:auto}\n.cw-panel-head .cw-acts{display:flex;gap:2px}\n.cw-panel-tabs{display:flex;gap:4px;padding:8px 10px;border-bottom:1px solid var(--cw-line)}\n.cw-ptab{flex:1;border:none;background:none;color:var(--cw-muted);padding:7px 4px;border-radius:8px;font-size:12.5px;font-weight:600;\n  display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap}\n.cw-ptab-count{background:#fff;color:#1B2126;border-radius:99px;min-width:17px;height:17px;line-height:17px;\n  font-size:10px;font-weight:700;padding:0 5px;text-align:center;box-shadow:0 0 0 1px var(--cw-line)}\n.cw-ptab:hover{background:var(--cw-field)}\n.cw-ptab.cw-on{background:var(--cw-field);color:var(--cw-ink)}\n.cw-panel-list{overflow-y:auto;padding:6px;flex:1}\n.cw-panel-item{cursor:pointer}\n.cw-pi-replies{font-size:11.5px;color:var(--cw-muted);margin-top:3px}\n.cw-panel-item{padding:10px 10px;border-radius:10px;display:flex;gap:10px;align-items:flex-start}\n.cw-panel-item:hover{background:var(--cw-field)}\n.cw-panel-item .cw-pi-txt{flex:1;min-width:0}\n.cw-panel-item .cw-pi-snip{color:var(--cw-muted);font-size:12px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n.cw-reopen{border:1px solid var(--cw-line);background:none;color:var(--cw-ink);border-radius:8px;\n  padding:5px 10px;font-size:12.5px;font-weight:600;flex:none}\n.cw-reopen:hover{background:var(--cw-field)}\n.cw-empty{padding:20px;color:var(--cw-muted);text-align:center;font-size:13px}\n\n.cw-export{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:540px;max-width:calc(100vw - 24px);z-index:100008}\n.cw-exp-body{padding:12px 14px}\n.cw-exp-body p{margin:0 0 10px;font-size:13px;color:var(--cw-muted)}\n.cw-exp-body textarea{width:100%;height:220px;resize:vertical;border:1px solid var(--cw-line);border-radius:10px;\n  background:var(--cw-field);color:var(--cw-ink);font:12px/1.5 ui-monospace,monospace;padding:10px;box-sizing:border-box}\n\n.cw-toast{position:fixed;left:50%;bottom:78px;transform:translateX(-50%) translateY(8px);z-index:100009;\n  background:var(--cw-bar-bg);color:#fff;border:1px solid var(--cw-bar-line);border-radius:10px;padding:10px 16px;font-size:13.5px;\n  opacity:0;transition:opacity .2s, transform .2s;pointer-events:none;max-width:calc(100vw - 40px)}\n.cw-toast.cw-show{opacity:1;transform:translateX(-50%) translateY(0)}\n\n@media (prefers-reduced-motion:reduce){\n  #cw-root *{transition:none!important}\n}\n";
(document.head||document.documentElement).appendChild(s);
}
})();
(function(){
"use strict";
function __initCW(){

/* ================== données ================== */
var DB = {version:1,status:"draft",updatedAt:0,user:{name:"Utilisateur",initial:"U"},threads:[]};
var dataEl=document.getElementById("cw-data");
if(!dataEl){
  dataEl=document.createElement("script");
  dataEl.type="application/json"; dataEl.id="cw-data";
  dataEl.textContent=JSON.stringify(DB);
  document.body.appendChild(dataEl);
}
try{
  var parsed = JSON.parse(dataEl.textContent);
  if(parsed && typeof parsed==="object") DB = Object.assign(DB, parsed);
}catch(e){}
/* patchs légers écrits par Claude (économie de tokens : il ajoute un petit bloc
   .cw-patch au lieu de réécrire tout #cw-data) — fusion idempotente au chargement */
document.querySelectorAll('script.cw-patch[type="application/json"]').forEach(function(el){
  try{
    var pa=JSON.parse(el.textContent); if(!pa||typeof pa!=="object") return;
    (pa.threads||[]).forEach(function(nt){
      if(nt&&nt.id&&!DB.threads.some(function(t){return t.id===nt.id;})) DB.threads.push(nt);
    });
    (pa.replies||[]).forEach(function(r){
      if(!r||!r.id) return;
      var t=null; DB.threads.forEach(function(x){ if(x.id===r.id) t=x; });
      if(!t) return;
      t.messages=t.messages||[];
      (r.messages||[]).forEach(function(m){
        var dup=t.messages.some(function(x){return x.author===m.author&&x.text===m.text;});
        if(!dup) t.messages.push(m);
      });
      if(r.lu!==undefined) t.lu=r.lu;
      if(r.resolved!==undefined) t.resolved=r.resolved;
      if(r.alert!==undefined&&t.messages.length) t.messages[t.messages.length-1].alert=r.alert;
    });
    if(pa.status) DB.status=pa.status;
    if((pa.updatedAt||0)>(DB.updatedAt||0)) DB.updatedAt=pa.updatedAt;
    if((pa.lastNum||0)>(DB.lastNum||0)) DB.lastNum=pa.lastNum;
  }catch(e){}
});
if(window.CW_USER) DB.user=Object.assign({}, DB.user, window.CW_USER);
DB.threads.forEach(function(t,i){ if(!t.num) t.num=i+1; });
try{ dataEl.textContent=JSON.stringify(DB); }catch(e){}
/* persistance locale de secours (pages hors artefact claude.ai) */
var LS_KEY="cw-store:"+location.pathname;

var AI_ON=false; /* fonctions IA (images, clés API) désactivées : coming soon */
var THEME="dark";
try{ THEME=localStorage.getItem("cw-theme")||"dark"; }catch(e){}
var MODE=false, openThreadId=null, artifactNS=null, capReady=false;
var pinEls=new Map(), zoneEls=new Map();
var API={gemini:null, openai:null, provider:"gemini"};
try{
  var _a=JSON.parse(localStorage.getItem("cw-api")||"null");
  if(_a){
    if(_a.key){ API[_a.provider||"gemini"]=_a.key; API.provider=_a.provider||"gemini"; } /* migration ancien format */
    else API=Object.assign(API,_a);
  }
}catch(e){}
function apiConnected(p){ return !!API[p]; }
function apiActive(){ return API[API.provider] ? {fournisseur:API.provider, cle:API[API.provider]} : null; }
function saveAPI(){ try{ localStorage.setItem("cw-api",JSON.stringify(API)); }catch(e){} }

function pad3(n){ return ("00"+n).slice(-3); }
function nextNum(){
  var m=DB.lastNum||0;
  DB.threads.forEach(function(t){ if((t.num||0)>m) m=t.num; });
  DB.lastNum=m+1;
  return m+1;
}
function byId(id){ for(var i=0;i<DB.threads.length;i++) if(DB.threads[i].id===id) return DB.threads[i]; return null; }
function escapeHTML(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
function agoFR(ts){
  var d=Date.now()-ts;
  if(d<60000) return "à l'instant";
  if(d<3600000) return "il y a "+Math.floor(d/60000)+" min";
  if(d<86400000) return "il y a "+Math.floor(d/3600000)+" h";
  return "il y a "+Math.floor(d/86400000)+" j";
}
function lastClaudeMsg(t){
  for(var i=t.messages.length-1;i>=0;i--) if(t.messages[i].author==="claude") return t.messages[i];
  return null;
}
/* lu / non lu : ne concerne que les threads dont Claude a parlé en dernier. */
function isUnread(t){ return !t.resolved && lastAuthor(t)==="claude" && t.lu!==true; }
var COL={blue:"#009CFF", orange:"#E8704E", grey:"#2A333B"};
/* id du thread « actif » : mon dernier commentaire pas encore répondu par Claude */
function activeUserId(){
  var best=null;
  DB.threads.forEach(function(t){
    if(t.resolved) return;
    if(lastAuthor(t)==="user" && !t.messages.some(function(m){return m.author==="claude";})){
      if(!best || (t.createdAt||0)>(best.createdAt||0)) best=t;
    }
  });
  return best? best.id : null;
}
function pinState(t){
  if(lastAuthor(t)==="claude") return t.lu===true ? "claude-read" : "claude-unread";
  return t.id===activeUserId() ? "user-active" : "user-old";
}
function pinMarkup(t){
  switch(pinState(t)){
    case "claude-unread": return pinSVG40("#FA6742","#FA6742","star");
    case "claude-read":   return pinSVG40("#222931","#FA6742","star");
    case "user-active":   return pinSVG40("#009CFF","#009CFF","letter");
    default:              return pinSVG40("#222931","#009CFF","letter");
  }
}
function isAlert(m){ return !!m && (m.alert===true || /\?\s*$|\?[^)]*$/.test(m.text||"")); }
function lastAuthor(t){ return t.messages.length? t.messages[t.messages.length-1].author : "user"; }

/* ================== icônes ================== */
function claudeLogoSVG(sz,color){
  return '<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 24 24" fill="none" aria-hidden="true">'+
  '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6" stroke="'+(color||"#fff")+'" stroke-width="2.3" stroke-linecap="round"/></svg>';
}
var ICONS={
  bubble:'<svg class="cw-icon-bubble" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3.4c4.8 0 8.6 3.8 8.6 8.6 0 4.8-3.8 8.6-8.6 8.6H5.6c-1.2 0-2.2-1-2.2-2.2V12c0-4.8 3.8-8.6 8.6-8.6Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
  unread:'<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="8" r="2.2" fill="currentColor"/></svg>',
  check:'<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="7.4" stroke="currentColor" stroke-width="1.8"/><path d="m6.8 10.2 2.2 2.2 4.2-4.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  check2:'<svg class="cw-icon-check2" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 10.5 3.2 3.2L15.5 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  meatball:'<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="4.5" cy="10" r="1.7" fill="currentColor"/><circle cx="10" cy="10" r="1.7" fill="currentColor"/><circle cx="15.5" cy="10" r="1.7" fill="currentColor"/></svg>',
  close:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  arrow:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 13V3M4 7l4-4 4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  image:'<svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="2.8" y="3.8" width="14.4" height="12.4" rx="2.2" stroke="currentColor" stroke-width="1.7"/><circle cx="7.4" cy="8.2" r="1.5" fill="currentColor"/><path d="m4.5 15.2 4.1-4.1 2.6 2.6 2.2-2.2 3.6 3.7" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>'
};
/* pins officiels du calque (SVG) */
var TEAR_FILL="M36.7722 19.4083C36.772 10.5007 29.5509 3.27948 20.6433 3.27942C12.0969 3.27942 5.10395 9.92678 4.55049 18.3331L3.62921 34.265C3.5603 35.4565 4.54371 36.4428 5.73549 36.3774L21.7175 35.5001C30.1243 34.9472 36.7722 27.9551 36.7722 19.4083Z";
var TEAR_RING="M35.7724 19.4083C35.7723 11.053 28.9988 4.27961 20.6435 4.27942C12.6276 4.27942 6.06802 10.5144 5.54879 18.3986L4.62789 34.3224C4.59344 34.9182 5.08477 35.4117 5.68063 35.379L21.6523 34.5021L22.0205 34.4738C29.7302 33.7785 35.7724 27.2993 35.7724 19.4083ZM37.7666 19.8322C37.5508 28.7157 30.5727 35.9201 21.7832 36.4982L21.7724 36.4992V36.4982L5.79 37.3761C4.00247 37.474 2.52747 35.9944 2.63082 34.2072L3.55172 18.2755L3.5527 18.2677C4.14053 9.3393 11.5667 2.27942 20.6435 2.27942C30.1034 2.27961 37.7723 9.9485 37.7724 19.4083L37.7666 19.8322Z";
var PIN_STAR="M16.2463 21.81L19.0011 20.2653L19.0474 20.1311L19.0011 20.0565H18.8669L18.4065 20.0281L16.8324 19.9856L15.4673 19.9289L14.1447 19.8581L13.812 19.7872L13.5 19.3762L13.5321 19.1712L13.812 18.9832L14.2128 19.0182L15.0986 19.0786L16.4278 19.1703L17.3921 19.227L18.8205 19.3753H19.0474L19.0796 19.2836L19.0021 19.227L18.9416 19.1703L17.566 18.2387L16.0771 17.2542L15.2972 16.6873L14.8755 16.4001L14.6628 16.1309L14.5711 15.5432L14.954 15.1218L15.4683 15.1568L15.5997 15.1917L16.1206 15.5923L17.2333 16.453L18.6863 17.5225L18.899 17.6992L18.9841 17.6388L18.9945 17.5962L18.899 17.4366L18.1087 16.009L17.2654 14.5568L16.8901 13.955L16.7908 13.5941C16.7559 13.4457 16.7303 13.321 16.7303 13.1689L17.1661 12.5775L17.4072 12.5L17.9886 12.5775L18.2335 12.7901L18.5946 13.6158L19.1798 14.9158L20.0873 16.6836L20.353 17.2079L20.4948 17.6935L20.5477 17.8419H20.6394V17.7569L20.7141 16.761L20.8522 15.5385L20.9864 13.9654L21.0327 13.5223L21.252 12.9913L21.6879 12.7041L22.0282 12.8666L22.308 13.2672L22.2693 13.526L22.1029 14.6069L21.7767 16.3L21.564 17.4337H21.6879L21.8297 17.292L22.4035 16.5305L23.3678 15.3259L23.7932 14.8478L24.2895 14.3197L24.6081 14.0684H25.2103L25.6537 14.7269L25.4552 15.4071L24.835 16.1932L24.3207 16.8593L23.5833 17.8513L23.1229 18.645L23.1655 18.7083L23.2751 18.6979L24.9409 18.3436L25.8409 18.1811L26.9148 17.9968L27.4007 18.2236L27.4537 18.4541L27.2627 18.9256L26.1141 19.209L24.7669 19.4783L22.7609 19.9526L22.7363 19.9705L22.7646 20.0055L23.6684 20.0905L24.0551 20.1113H25.0014L26.7636 20.2426L27.224 20.5468L27.5 20.9191L27.4537 21.2025L26.7446 21.5634L25.7879 21.3367L23.555 20.8057L22.7892 20.6149H22.6833V20.6782L23.3215 21.3017L24.4909 22.3571L25.9553 23.7176L26.0299 24.0539L25.8418 24.3194L25.6433 24.2911L24.3566 23.3236L23.8603 22.888L22.7363 21.9423H22.6616V22.0415L22.9206 22.4204L24.2886 24.4753L24.3595 25.1055L24.2602 25.3105L23.9057 25.4343L23.5162 25.3634L22.7155 24.24L21.8892 22.975L21.2227 21.8412L21.1414 21.8875L20.7482 26.1211L20.5638 26.3375L20.1384 26.5L19.7839 26.2307L19.5958 25.7952L19.7839 24.9345L20.0108 23.8111L20.1951 22.9183L20.3615 21.8091L20.4608 21.4406L20.4542 21.416L20.3728 21.4264L19.5362 22.5744L18.2637 24.293L17.2569 25.37L17.0158 25.4654L16.598 25.2491L16.6367 24.8627L16.8702 24.5188L18.2637 22.7473L19.1042 21.6494L19.6468 21.0155L19.643 20.9238H19.6109L15.9098 23.3255L15.2508 23.4105L14.9672 23.145L15.0022 22.7095L15.1364 22.5678L16.2491 21.8025L16.2454 21.8062L16.2463 21.81Z";
var PIN_BUBBLE="M32.3254 19.2071C32.3253 12.7184 27.0646 7.45852 20.5759 7.45848C14.3536 7.45855 9.26008 12.2965 8.85348 18.4154L8.04348 31.7388L21.3661 30.928C27.486 30.5222 32.3254 25.43 32.3254 19.2071ZM35.0283 19.5649C34.8462 27.0629 28.9562 33.143 21.5375 33.6309L21.5311 33.6317L6.77254 34.5306H6.60673C5.81245 34.4891 5.20615 33.8025 5.25249 33.0129L5.25328 33.0097L6.15135 18.2511V18.2448C6.6475 10.7088 12.9149 4.75007 20.5759 4.75C28.5602 4.75005 35.0329 11.2229 35.0331 19.2071L35.0283 19.5649Z";
function pinSVG40(fill, ring, inner){
  var s='<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">'+
    '<path d="'+TEAR_FILL+'" fill="'+fill+'"/>';
  if(ring) s+='<path d="'+TEAR_RING+'" fill="'+ring+'"/>';
  if(inner==="star"){
    s+='<rect x="8" y="7" width="25" height="25" rx="12.5" fill="#FA6742"/>'+
       '<path d="'+PIN_STAR+'" fill="#fff"/>';
  }else if(inner==="letter"){
    s+='<rect x="8" y="7" width="25" height="25" rx="12.5" fill="#009CFF"/>'+
       '<text x="20.5" y="26.6" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="15" font-weight="700" fill="#fff">'+escapeHTML(DB.user.initial||"?")+'</text>';
  }else if(inner==="bubble"){
    s+='<path d="'+PIN_BUBBLE+'" fill="#fff"/>';
  }
  return s+'</svg>';
}
function pinSVG(bg, glyph){ return pinSVG40(bg, null, glyph? "bubble":null); } /* compat */
/* icône Claude exacte du Figma (barre + menu API) */
var CLAUDE_ICON='<svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.97351 12.82L8.25305 10.981L8.30819 10.8213L8.25305 10.7325H8.09323L7.54514 10.6987L5.67128 10.6481L4.04615 10.5806L2.47165 10.4963L2.0755 10.4119L1.7041 9.92264L1.74237 9.67857L2.0755 9.45474L2.55268 9.49635L3.60722 9.56834L5.18959 9.67744L6.33754 9.74493L8.03809 9.92151H8.30819L8.34646 9.81241L8.25417 9.74493L8.18214 9.67744L6.54463 8.56843L4.77206 7.39643L3.84357 6.72158L3.34162 6.37965L3.0884 6.05909L2.97923 5.3595L3.43503 4.85785L4.04727 4.89947L4.20371 4.94109L4.82383 5.41798L6.14847 6.44264L7.87828 7.71586L8.1315 7.92619L8.23279 7.85421L8.24517 7.80359L8.1315 7.61351L7.19063 5.914L6.18674 4.18525L5.73994 3.46878L5.62176 3.03912C5.58012 2.86253 5.54974 2.71406 5.54974 2.53298L6.06856 1.82888L6.35555 1.73665L7.0477 1.82888L7.33919 2.08195L7.76911 3.06499L8.46575 4.61266L9.54618 6.71708L9.86243 7.34132L10.0312 7.91944L10.0943 8.09603H10.2034V7.9948L10.2923 6.80931L10.4567 5.35387L10.6165 3.48115L10.6716 2.95364L10.9327 2.32152L11.4516 1.9796L11.8567 2.17306L12.1898 2.64995L12.1437 2.95814L11.9456 4.24486L11.5573 6.26043L11.3041 7.61014H11.4516L11.6204 7.44142L12.3035 6.53487L13.4515 5.1008L13.9579 4.53167L14.5488 3.90293L14.928 3.60375H15.6449L16.1728 4.3877L15.9364 5.19753L15.1981 6.13333L14.5859 6.92628L13.7081 8.10728L13.16 9.05208L13.2106 9.12743L13.3412 9.11506L15.3242 8.69328L16.3956 8.49982L17.6741 8.28049L18.2526 8.55043L18.3156 8.82487L18.0883 9.38613L16.7209 9.72356L15.1171 10.0441L12.7289 10.6087L12.6997 10.6301L12.7334 10.6717L13.8094 10.773L14.2697 10.7977H15.3962L17.494 10.954L18.0421 11.3162L18.3708 11.7594L18.3156 12.0968L17.4715 12.5265L16.3326 12.2565L13.6743 11.6244L12.7627 11.3972H12.6366V11.4726L13.3963 12.2149L14.7885 13.4712L16.5318 15.0909L16.6207 15.4913L16.3967 15.8074L16.1604 15.7736L14.6287 14.6219L14.0378 14.1034L12.6997 12.9775H12.6108V13.0956L12.9191 13.5466L14.5476 15.993L14.6321 16.7432L14.5139 16.9872L14.0918 17.1346L13.6282 17.0502L12.6749 15.7129L11.6913 14.2068L10.8978 12.8571L10.801 12.9122L10.3329 17.9523L10.1134 18.2099L9.60695 18.4033L9.18491 18.0828L8.96095 17.5642L9.18491 16.5396L9.45502 15.2023L9.67448 14.1394L9.87256 12.8189L9.99073 12.3802L9.98285 12.351L9.88606 12.3634L8.89005 13.7299L7.3752 15.7759L6.17661 17.0581L5.88962 17.1717L5.39217 16.9141L5.43832 16.4541L5.7163 16.0447L7.3752 13.9358L8.37572 12.6288L9.02172 11.8741L9.01722 11.765H8.97896L4.57285 14.6241L3.78842 14.7254L3.45079 14.4093L3.49243 13.8908L3.65224 13.7221L4.97689 12.811L4.97238 12.8155L4.97351 12.82Z" fill="currentColor"/></svg>';
/* curseur du mode commentaire : identique au pin placé (Pin_default_user) */
var CURSOR_CSS = (function(){
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 40 40" fill="none">'+
    '<path d="'+TEAR_FILL+'" fill="#009CFF"/>'+
    '<path d="'+PIN_BUBBLE+'" fill="#ffffff"/></svg>';
  return 'url("data:image/svg+xml;utf8,'+encodeURIComponent(svg)+'") 3 29, crosshair';
})();

/* ================== DOM du calque ================== */
var root=document.createElement("div"); root.id="cw-root";
if(THEME==="light") root.className="cw-light";
root.innerHTML=
 '<div id="cw-capture"></div>'+
 '<div class="cw-bar" role="toolbar" aria-label="Commentaires">'+
   '<button class="cw-tool" id="cw-mode-btn" title="Mode commentaire (C)">'+ICONS.bubble+'</button>'+
   '<button class="cw-tool" id="cw-resolved-btn" title="Commentaires résolus / réponses de Claude">'+ICONS.check+
     '<span class="cw-badge" id="cw-claude-badge" hidden></span></button>'+
   '<button class="cw-claude-btn" id="cw-send-btn" title="Copie le récap du batch : colle-le dans le chat Claude">'+CLAUDE_ICON+'<span class="cw-lbl-full">Copier dans Claude</span><span class="cw-lbl-short">Copier...</span></button>'+
   '<button class="cw-tool" id="cw-menu-btn" title="Options">'+ICONS.meatball+'</button>'+
 '</div>'+
 '<div class="cw-card cw-panel" id="cw-panel">'+
   '<div class="cw-panel-head"><span id="cw-panel-title">Commentaires</span><span class="cw-acts">'+
     '<button class="cw-iconbtn" id="cw-panel-sort" title="Classer">'+ICONS.meatball+'</button>'+
     '<button class="cw-iconbtn" id="cw-panel-close">'+ICONS.close+'</button></span></div>'+
   '<div class="cw-panel-tabs">'+
     '<button class="cw-ptab cw-on" data-tab="resolved">Résolus<span class="cw-ptab-count" data-count="resolved">0</span></button>'+
     '<button class="cw-ptab" data-tab="open">Non résolus<span class="cw-ptab-count" data-count="open">0</span></button>'+
     '<button class="cw-ptab" data-tab="alert">En alertes<span class="cw-ptab-count" data-count="alert">0</span></button>'+
   '</div>'+
   '<div class="cw-panel-list" id="cw-panel-list"></div>'+
 '</div>'+
 '<div class="cw-hotzone" id="cw-hotzone"></div>'+
 '<button class="cw-restore" id="cw-restore" title="Réafficher les commentaires">'+
   '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 3.4c4.8 0 8.6 3.8 8.6 8.6 0 4.8-3.8 8.6-8.6 8.6H5.6c-1.2 0-2.2-1-2.2-2.2V12c0-4.8 3.8-8.6 8.6-8.6Z" stroke="currentColor" stroke-width="1.9"/></svg>'+
 '</button>'+
 '<div class="cw-toast" id="cw-toast"></div>';
document.body.appendChild(root);

var cap=document.getElementById("cw-capture");
cap.style.cursor=CURSOR_CSS;
var bar=root.querySelector(".cw-bar");
var toastEl=document.getElementById("cw-toast");
var panel=document.getElementById("cw-panel");
var modeBtn=document.getElementById("cw-mode-btn");
var resolvedBtn=document.getElementById("cw-resolved-btn");

/* masquer / réafficher toute l'interface */
var hotzone=document.getElementById("cw-hotzone");
var restoreBtn=document.getElementById("cw-restore");
function hideUI(){ root.classList.add("cw-hidden"); try{sessionStorage.setItem("cw-ui-hidden","1");}catch(e){} }
function showUI(){ root.classList.remove("cw-hidden"); restoreBtn.classList.remove("cw-show"); try{sessionStorage.removeItem("cw-ui-hidden");}catch(e){} }
hotzone.addEventListener("mouseenter",function(){ restoreBtn.classList.add("cw-show"); });
hotzone.addEventListener("mouseleave",function(e){ if(e.relatedTarget!==restoreBtn) restoreBtn.classList.remove("cw-show"); });
restoreBtn.addEventListener("mouseenter",function(){ restoreBtn.classList.add("cw-show"); });
restoreBtn.addEventListener("mouseleave",function(){ restoreBtn.classList.remove("cw-show"); });
restoreBtn.addEventListener("click",function(e){ e.stopPropagation(); showUI(); });
try{ if(sessionStorage.getItem("cw-ui-hidden")==="1") root.classList.add("cw-hidden"); }catch(e){}

function toast(msg,ms){
  toastEl.textContent=msg; toastEl.classList.add("cw-show");
  clearTimeout(toast._t); toast._t=setTimeout(function(){toastEl.classList.remove("cw-show");}, ms||3200);
}

/* sauvegarde silencieuse : aucun retour visuel (jauge/check retirés) */
var saveKind="comment";
function saveUIStart(){}
function saveUIDone(){}
function saveUIFail(){}

/* ================== persistance ================== */
(function initCap(){
  if(window.claude && window.claude.use){
    window.claude.use("artifact").then(function(ns){
      artifactNS=ns; capReady=true;
      if(!ns) bar.classList.add("cw-local");
      var pending=null;
      try{ pending=sessionStorage.getItem("cw-pending"); }catch(e){}
      if(ns && pending){ clearTimeout(saveTimer); saveTimer=setTimeout(persist,900); }
    }).catch(function(){ capReady=true; bar.classList.add("cw-local"); });
  }else{ capReady=true; bar.classList.add("cw-local"); }
})();

var saveTimer=null;
function markDirty(fromSend){
  DB.updatedAt=Date.now();
  if(!fromSend && DB.status==="ready") DB.status="draft";
  try{ sessionStorage.setItem("cw-pending",JSON.stringify(DB)); }catch(e){}
  try{ localStorage.setItem(LS_KEY,JSON.stringify(DB)); }catch(e){}
  clearTimeout(saveTimer);
  /* fromSend : on laisse le retour visuel du bouton se jouer avant le rechargement */
  saveTimer=setTimeout(persist, fromSend?2600:2200);
  renderBadges();
}
function dataBlock(){
  return '<script type="application/json" id="cw-data">'+
    JSON.stringify(DB).replace(/</g,"\\u003c")+'<\/'+'script>';
}
function uiSnapshot(){
  var det=[],tabs=[];
  document.querySelectorAll("details[open]").forEach(function(d){ if(d.dataset.cid) det.push(d.dataset.cid); });
  document.querySelectorAll('[role="tab"][aria-selected="true"]').forEach(function(t){ if(t.id) tabs.push(t.id); });
  return {det:det,tabs:tabs};
}
function editingInProgress(){
  if(composer && composer.hasContent()) return true;
  if(threadUI && threadUI.compose && threadUI.compose.hasContent()) return true;
  return false;
}
function draftSnapshot(){
  var d={};
  if(composer){ d.composer=composer.serialize(); }
  if(threadUI && threadUI.compose && threadUI.compose.hasContent()){
    d.reply={threadId:openThreadId, state:threadUI.compose.serialize()};
  }
  return d;
}
function persist(){
  if(!artifactNS){ if(capReady) bar.classList.add("cw-local"); return; }
  /* ne jamais publier (donc recharger) pendant une rédaction, un thread
     ouvert ou un survol de pin : la synchro attend que tu aies fini */
  if(editingInProgress() || composer || threadUI || previewEl || drag || zoneDraftEl){
    clearTimeout(saveTimer); saveTimer=setTimeout(persist,1200); return;
  }
  fetch(location.href,{cache:"no-store"}).then(function(r){ return r.text(); }).then(function(src){
    var re=/<script[^>]*id="cw-data"[\s\S]*?<\/script>/;
    src = re.test(src) ? src.replace(re,dataBlock()) : src.replace(/<\/body>/i,dataBlock()+"\n</body>");
    try{
      sessionStorage.setItem("cw-restore",JSON.stringify({
        y:window.scrollY, mode:MODE, open:openThreadId, ui:uiSnapshot(),
        justSaved:true, saveKind:saveKind, drafts:draftSnapshot(),
        toast: DB.status==="ready" ? "Récap copié : colle-le dans le chat Claude et dis « corrige »." : null
      }));
    }catch(e){}
    return artifactNS.publish(src);
  }).then(function(){
    try{ sessionStorage.removeItem("cw-pending"); }catch(e){}
    /* la vue recharge juste après */
  }).catch(function(err){
    try{ sessionStorage.removeItem("cw-restore"); }catch(e){}
    if(err && err.code==="conflict"){ /* rechargement en cours vers la version gagnante */ }
    else if(err && (err.code==="not_granted"||err.code==="not_writer"||err.code==="capability_disabled")){ artifactNS=null; bar.classList.add("cw-local"); }
    else { toast("La sauvegarde a échoué : tes commentaires restent dans cet onglet, réessaie dans un instant."); }
  });
}

/* ================== ancres & visibilité ================== */
function resolveAnchor(a){
  var el=null;
  if(a.cid){ try{ el=document.querySelector('[data-cid="'+CSS.escape(a.cid)+'"]'); }catch(e){} }
  if(!el && a.sel){ try{ el=document.querySelector(a.sel); }catch(e){} }
  return el;
}
function isVisible(el){
  if(!el) return false;
  if(el.checkVisibility){ try{ return el.checkVisibility(); }catch(e){} }
  var r=el.getBoundingClientRect();
  return (r.width>0 || r.height>0);
}
function visibleContext(el){
  var n=el;
  while(n && n!==document.body && !isVisible(n)) n=n.parentElement;
  return n||document.body;
}
function elAt(x,y){
  var d1=cap.style.display, d2=root.style.display;
  cap.style.display="none"; root.style.display="none";
  var el=document.elementFromPoint(x,y)||document.body;
  cap.style.display=d1; root.style.display=d2;
  return el;
}
function nearestCid(el){
  var n=el;
  while(n && n!==document.documentElement){
    if(n.dataset && n.dataset.cid) return n;
    n=n.parentElement;
  }
  return document.body;
}
function cssPath(el){
  if(el===document.body) return "body";
  var parts=[],n=el,depth=0;
  while(n && n!==document.body && depth<6){
    var seg=n.tagName.toLowerCase();
    if(n.id){ parts.unshift(seg+"#"+n.id); break; }
    var p=n.parentElement;
    if(p){
      var sib=Array.prototype.filter.call(p.children,function(c){return c.tagName===n.tagName;});
      if(sib.length>1) seg+=":nth-of-type("+(sib.indexOf(n)+1)+")";
    }
    parts.unshift(seg); n=p; depth++;
  }
  return parts.join(" > ");
}
function makePinAnchor(vx,vy){
  var target=elAt(vx,vy), host=nearestCid(target), r=host.getBoundingClientRect();
  var tr=target.getBoundingClientRect();
  var a={
    cid: host===document.body?null:(host.dataset.cid||null),
    sel: cssPath(host),
    snippet: ((target.innerText||target.textContent||"").trim().replace(/\s+/g," ")).slice(0,90),
    rx: r.width? (vx-r.left)/r.width : 0,
    ry: r.height? (vy-r.top)/r.height : 0
  };
  /* ancrage fin : l'élément exact sous le clic, insensible aux reflows du resize */
  if(target!==document.body && tr.width>0 && tr.height>0){
    a.psel=cssPath(target);
    a.prx=(vx-tr.left)/tr.width;
    a.pry=(vy-tr.top)/tr.height;
  }
  return a;
}
function makeZoneAnchor(z){
  var host=nearestCid(elAt(z.x+z.w/2, z.y+z.h/2)), guard=0;
  function contains(hr){ return hr.left<=z.x+2 && hr.top<=z.y+2 && hr.right>=z.x+z.w-2 && hr.bottom>=z.y+z.h-2; }
  while(host!==document.body && !contains(host.getBoundingClientRect()) && guard++<15){
    var up=nearestCid(host.parentElement||document.body);
    if(up===host) break; host=up;
  }
  /* plus petit élément (même sans data-cid) contenant toute la zone */
  var deep=elAt(z.x+z.w/2, z.y+z.h/2);
  while(deep && deep!==document.body && !contains(deep.getBoundingClientRect())) deep=deep.parentElement;
  deep=deep||document.body;
  var dr=deep.getBoundingClientRect();
  var hr=host.getBoundingClientRect(), cids=[];
  document.querySelectorAll("[data-cid]").forEach(function(e){
    var r=e.getBoundingClientRect();
    if(r.width&&r.height && r.left<z.x+z.w && r.right>z.x && r.top<z.y+z.h && r.bottom>z.y && cids.length<25)
      cids.push(e.dataset.cid);
  });
  var a={
    cid: host===document.body?null:(host.dataset.cid||null),
    sel: cssPath(host), snippet:"",
    rx:(z.x-hr.left)/(hr.width||1), ry:(z.y-hr.top)/(hr.height||1),
    rw:z.w/(hr.width||1), rh:z.h/(hr.height||1),
    cids:cids
  };
  if(deep!==document.body && dr.width>0 && dr.height>0){
    a.zsel=cssPath(deep);
    a.zrx=(z.x-dr.left)/dr.width; a.zry=(z.y-dr.top)/dr.height;
    a.zrw=z.w/dr.width; a.zrh=z.h/dr.height;
  }
  return a;
}
function reveal(el){
  var chain=[],n=el;
  while(n && n!==document.body){ chain.unshift(n); n=n.parentElement; }
  chain.forEach(function(node){
    if(node.tagName==="DETAILS" && !node.open) node.open=true;
    var hiddenNow = node.hasAttribute("hidden") || getComputedStyle(node).display==="none";
    if(hiddenNow && node.id){
      var ctrl=document.querySelector('[aria-controls="'+CSS.escape(node.id)+'"]');
      if(ctrl) ctrl.click();
    }
    if(node.hasAttribute("hidden")) node.removeAttribute("hidden");
  });
  document.dispatchEvent(new CustomEvent("cw:reveal",{detail:{target:el}}));
}

/* ================== rendu pins & zones ================== */
function avatarHTML(author,cls){
  if(author==="claude") return '<span class="'+cls+' cw-claude" title="Claude">'+claudeLogoSVG(cls==="cw-av"?14:15)+'</span>';
  return '<span class="'+cls+'" title="'+escapeHTML(DB.user.name)+'">'+escapeHTML(DB.user.initial||"?")+'</span>';
}
function renderAll(){
  pinEls.forEach(function(el){el.remove();}); pinEls.clear();
  zoneEls.forEach(function(el){el.remove();}); zoneEls.clear();
  DB.threads.forEach(function(t){
    if(t.resolved) return;
    var pin=document.createElement("div");
    var cm=lastClaudeMsg(t);
    var isNew = !cm && lastAuthor(t)==="user"; /* mes nouveaux commentaires, pas encore traités */
    pin.className="cw-pin"+((isAlert(cm)||isNew)?" cw-full":"");
    pin.dataset.tid=t.id;
    pin.innerHTML=pinMarkup(t)+(isAlert(cm)?'<span class="cw-alert">!</span>':"");
    pin.addEventListener("mouseenter",function(){ if(openThreadId!==t.id) showPreview(t,pin); zoneOn(t.id,true); });
    pin.addEventListener("mouseleave",function(){ hidePreview(); if(openThreadId!==t.id) zoneOn(t.id,false); });
    pin.addEventListener("click",function(ev){
      ev.stopPropagation();
      var el=resolveAnchor(t.anchor);
      if(el && !isVisible(el)){ reveal(el); setTimeout(function(){ openThread(t); },200); }
      else openThread(t);
    });
    root.appendChild(pin); pinEls.set(t.id,pin);
    if(t.kind==="zone"){
      var zn=document.createElement("div"); zn.className="cw-zone";
      root.appendChild(zn); zoneEls.set(t.id,zn);
    }
  });
  reposition(); renderBadges();
}
function zoneOn(id,on){ var z=zoneEls.get(id); if(z) z.classList.toggle("cw-on",!!on); }
function safeQS(sel){ try{ return sel? document.querySelector(sel) : null; }catch(e){ return null; } }
function reposition(){
  var sx=window.scrollX, sy=window.scrollY;
  DB.threads.forEach(function(t){
    var pin=pinEls.get(t.id); if(!pin) return;
    var el=resolveAnchor(t.anchor);
    if(!el){ pin.style.display="none"; return; }
    pin.style.display="";
    var vis=isVisible(el);
    var host=vis? el : visibleContext(el);
    var r=host.getBoundingClientRect(), x,y;
    if(vis){
      x=r.left+(t.anchor.rx||0)*r.width; y=r.top+(t.anchor.ry||0)*r.height;
      /* ancre fine : suit l'élément exact malgré les reflows */
      var pel=safeQS(t.anchor.psel);
      if(pel && isVisible(pel)){
        var pr=pel.getBoundingClientRect();
        if(pr.width>0){ x=pr.left+(t.anchor.prx||0)*pr.width; y=pr.top+(t.anchor.pry||0)*pr.height; }
      }
      var f=pin.querySelector(".cw-fold"); if(f) f.remove();
    }else{
      x=r.right-14; y=r.top+14;
      if(!pin.querySelector(".cw-fold")){
        var fd=document.createElement("span"); fd.className="cw-fold"; fd.textContent="⊕";
        fd.title="Ce commentaire est dans un contenu replié : clique pour l'ouvrir";
        pin.appendChild(fd);
      }
    }
    pin.style.left=(x+sx)+"px"; pin.style.top=(y+sy)+"px";
    var zn=zoneEls.get(t.id);
    if(zn){
      if(vis && t.anchor.rw){
        var zx=r.left+(t.anchor.rx||0)*r.width, zy=r.top+(t.anchor.ry||0)*r.height;
        var zw=t.anchor.rw*r.width, zh=t.anchor.rh*r.height;
        var zel=safeQS(t.anchor.zsel);
        if(zel && isVisible(zel) && t.anchor.zrw){
          var zr=zel.getBoundingClientRect();
          if(zr.width>0){
            zx=zr.left+t.anchor.zrx*zr.width; zy=zr.top+t.anchor.zry*zr.height;
            zw=t.anchor.zrw*zr.width; zh=t.anchor.zrh*zr.height;
          }
        }
        zn.style.display="";
        zn.style.left=(zx+sx)+"px"; zn.style.top=(zy+sy)+"px";
        zn.style.width=zw+"px"; zn.style.height=zh+"px";
      } else zn.style.display="none";
    }
  });
  if(openThreadId && threadUI && !threadUI.card.dataset.dragged){ placeCardNearPin(threadUI.card,openThreadId); }
  placeMenu();
}
var rafPending=false;
function onScroll(){ if(!rafPending){ rafPending=true; requestAnimationFrame(function(){ rafPending=false; reposition(); }); } }
window.addEventListener("scroll",onScroll,{passive:true});
window.addEventListener("resize",onScroll);
setInterval(reposition,400);

function renderBadges(){
  var unread=DB.threads.filter(isUnread).length;
  var badge=document.getElementById("cw-claude-badge");
  badge.hidden = unread===0;
  badge.textContent = unread>9 ? "+9" : String(unread);
}

/* ================== aperçu au survol ================== */
var previewEl=null;
function showPreview(t,pin){
  hidePreview();
  var m=t.messages[0]; if(!m) return;
  var replies=t.messages.length-1;
  var cm=lastClaudeMsg(t);
  var claudeLine="";
  if(cm){
    claudeLine='<div class="cw-claude-line'+(isAlert(cm)?' cw-alert-line':'')+'"><b>Claude :</b> '+escapeHTML(cm.text)+'</div>';
  }
  previewEl=document.createElement("div");
  previewEl.className="cw-card cw-preview";
  previewEl.innerHTML=
    '<div class="cw-who">'+avatarHTML(m.author,"cw-av2")+
    '<span class="cw-name">'+escapeHTML(m.author==="claude"?"Claude":DB.user.name)+'</span>'+
    '<span class="cw-time">'+agoFR(m.ts)+'</span></div>'+
    '<div class="cw-txt">'+escapeHTML(m.text)+'</div>'+
    (replies>0?'<div class="cw-replies">'+replies+(replies>1?" réponses":" réponse")+'</div>':"")+
    claudeLine;
  root.appendChild(previewEl);
  placeCardNearRect(previewEl,pin.getBoundingClientRect());
}
function hidePreview(){ if(previewEl){ previewEl.remove(); previewEl=null; } }
function placeCardNearRect(card,r){
  var vw=window.innerWidth, vh=window.innerHeight;
  var cw=card.offsetWidth, ch=card.offsetHeight;
  var left=r.right+10, top=r.top-6;
  if(left+cw>vw-10) left=r.left-cw-10;
  if(left<10) left=Math.min(Math.max(10,r.left),vw-cw-10);
  if(top+ch>vh-10) top=vh-ch-10;
  if(top<10) top=10;
  card.style.left=left+"px"; card.style.top=top+"px";
}
function placeCardNearPin(card,tid){
  if(!card || card.dataset.dragged) return;
  var pin=pinEls.get(tid);
  if(pin) placeCardNearRect(card,pin.getBoundingClientRect());
}

/* ================== drag des fenêtres ================== */
function makeDraggable(card, handle){
  (handle||card).addEventListener("mousedown",function(e){
    if(e.target.closest("button,textarea,input,select,a,img")) return;
    closeMenus(); /* un menu ouvert ne doit pas rester flotter dans le vide */
    var r=card.getBoundingClientRect(), sx=e.clientX, sy=e.clientY, moved=false;
    function mv(ev){
      if(!moved && Math.hypot(ev.clientX-sx,ev.clientY-sy)<3) return;
      moved=true; card.dataset.dragged="1";
      card.style.left=Math.max(4,Math.min(window.innerWidth-60, r.left+ev.clientX-sx))+"px";
      card.style.top=Math.max(4,Math.min(window.innerHeight-40, r.top+ev.clientY-sy))+"px";
    }
    function up(){ window.removeEventListener("mousemove",mv); window.removeEventListener("mouseup",up); }
    window.addEventListener("mousemove",mv); window.addEventListener("mouseup",up);
    e.preventDefault();
  });
}

/* ================== menus contextuels flottants ================== */
var openMenu=null, openMenuAnchor=null;
function closeMenus(){ if(openMenu){ openMenu.remove(); openMenu=null; openMenuAnchor=null; } }
function placeMenu(){
  if(!openMenu) return;
  var anchorRect = openMenuAnchor && openMenuAnchor.getBoundingClientRect
    ? openMenuAnchor.getBoundingClientRect() : openMenuAnchor;
  if(!anchorRect) return;
  var m=openMenu, vw=window.innerWidth, vh=window.innerHeight;
  var left=Math.min(anchorRect.left, vw-m.offsetWidth-8);
  var top=anchorRect.bottom+6;
  if(top+m.offsetHeight>vh-8) top=anchorRect.top-m.offsetHeight-6;
  m.style.left=Math.max(8,left)+"px"; m.style.top=Math.max(8,top)+"px";
}
function showMenu(anchor, items){
  closeMenus();
  var m=document.createElement("div"); m.className="cw-menu";
  m.addEventListener("click",function(e){e.stopPropagation();});
  items.forEach(function(it){
    var b=document.createElement("button");
    b.innerHTML=it.label + (it.soon? ' <span class="cw-soon">coming soon</span>' : '');
    if(it.danger) b.classList.add("cw-danger");
    if(it.soon){ b.classList.add("cw-disabled"); b.disabled=true; }
    else b.addEventListener("click",function(){ it.action(b); });
    m.appendChild(b);
  });
  root.appendChild(m); openMenu=m; openMenuAnchor=anchor;
  placeMenu();
  return m;
}

/* ================== zone de saisie partagée (texte + image + /image_prompt) ================== */
function buildCompose(opts){
  var wrap=document.createElement("div");
  wrap.className="cw-composebox";
  wrap.innerHTML=
    '<div class="cw-autoc" hidden><b>/image_prompt</b></div>'+
    '<div class="cw-attach" hidden><img alt="Image jointe"><button title="Retirer l\u2019image">✕</button></div>'+
    '<div class="cw-inputrow">'+avatarHTML("user","cw-av2")+
      '<textarea rows="1" placeholder="'+escapeHTML(opts.placeholder||"Répondre")+'"></textarea>'+
      '<button class="cw-imgbtn" title="Joindre une image">'+ICONS.image+'</button>'+
      '<button class="cw-sendbtn" title="Publier">'+ICONS.arrow+'</button></div>'+
    '<div class="cw-imgprompt" hidden><span class="cw-cmd">/image_prompt</span>'+
      '<textarea rows="1" placeholder="Décris l\u2019image à générer"></textarea>'+
      '<button class="cw-iconbtn" title="Retirer">'+ICONS.close+'</button></div>'+
    '<div class="cw-apihint" hidden>Pour créer une image, renseigne une clé API Gemini ou ChatGPT via le menu ⋯ de la barre, en bas à droite.</div>';
  var ta=wrap.querySelector(".cw-inputrow textarea");
  var autoc=wrap.querySelector(".cw-autoc");
  var promptBox=wrap.querySelector(".cw-imgprompt");
  var promptTa=promptBox.querySelector("textarea");
  var hint=wrap.querySelector(".cw-apihint");
  var attach=wrap.querySelector(".cw-attach");
  var attachImg=attach.querySelector("img");
  var img=null;
  var fileInput=document.createElement("input");
  fileInput.type="file"; fileInput.accept="image/*"; fileInput.style.display="none";
  wrap.appendChild(fileInput);

  function openPrompt(){
    promptBox.hidden=false;
    hint.hidden = !!apiActive();
    promptTa.focus();
  }
  function closePrompt(){ promptBox.hidden=true; hint.hidden=true; promptTa.value=""; }
  promptBox.querySelector(".cw-iconbtn").addEventListener("click",closePrompt);

  function setImage(dataURL){
    img=dataURL;
    attach.hidden=!dataURL;
    if(dataURL) attachImg.src=dataURL;
  }
  attach.querySelector("button").addEventListener("click",function(){ setImage(null); });
  var imgBtn=wrap.querySelector(".cw-imgbtn");
  if(AI_ON){ imgBtn.addEventListener("click",function(){ fileInput.click(); }); }
  else{
    imgBtn.classList.add("cw-disabled"); imgBtn.disabled=true;
    imgBtn.title="Joindre une image : coming soon";
  }
  fileInput.addEventListener("change",function(){
    var f=fileInput.files && fileInput.files[0]; if(!f) return;
    var rd=new FileReader();
    rd.onload=function(){
      var im=new Image();
      im.onload=function(){
        var MAX=800, w=im.width, h=im.height;
        if(w>MAX||h>MAX){ var k=Math.min(MAX/w,MAX/h); w=Math.round(w*k); h=Math.round(h*k); }
        var c=document.createElement("canvas"); c.width=w; c.height=h;
        c.getContext("2d").drawImage(im,0,0,w,h);
        setImage(c.toDataURL("image/jpeg",0.85));
      };
      im.src=rd.result;
    };
    rd.readAsDataURL(f);
    fileInput.value="";
  });

  function autoGrow(){
    ta.style.height="auto";
    ta.style.height=Math.min(160, ta.scrollHeight)+"px";
    wrap.querySelector(".cw-inputrow").classList.toggle("cw-tall", ta.scrollHeight>62);
  }
  ta.addEventListener("input",autoGrow);
  var CMD_FULL=/^\/(img|image|image_prompt)(\s|$)/i;
  var CMD_PART=/^\/(i|im|img|ima|imag|image|image_|image_p|image_pr|image_pro|image_prom|image_promp|image_promp?t?)$/i;
  ta.addEventListener("input",function(){
    if(!AI_ON){ autoc.hidden=true; return; }
    var v=ta.value;
    if(CMD_FULL.test(v)){
      ta.value=v.replace(/^\/\S*\s?/,"");
      autoc.hidden=true; openPrompt(); return;
    }
    autoc.hidden = !(v.length>1 && CMD_PART.test(v));
  });
  autoc.addEventListener("click",function(){ ta.value=""; autoc.hidden=true; openPrompt(); ta.focus(); });
  ta.addEventListener("keydown",function(e){
    if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); escapeAll(); return; }
    if(!autoc.hidden && (e.key==="Enter"||e.key==="Tab")){
      e.preventDefault(); ta.value=""; autoc.hidden=true; openPrompt(); return;
    }
    if(e.key==="Enter"&&!e.shiftKey){ e.preventDefault(); opts.onSubmit(); }
    e.stopPropagation();
  });
  promptTa.addEventListener("keydown",function(e){
    if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); escapeAll(); return; }
    if(e.key==="Enter"&&!e.shiftKey){ e.preventDefault(); opts.onSubmit(); }
    e.stopPropagation();
  });
  wrap.querySelector(".cw-sendbtn").addEventListener("click",function(){ opts.onSubmit(); });

  return {
    el:wrap, ta:ta,
    focus:function(){ ta.focus(); },
    hasContent:function(){ return !!(ta.value.trim() || img || (!promptBox.hidden && promptTa.value.trim())); },
    getMessage:function(){
      var text=ta.value.trim();
      var p=(!promptBox.hidden && promptTa.value.trim()) ? promptTa.value.trim() : null;
      if(!text && !img && !p) return null;
      var m={author:"user", text:text, ts:Date.now()};
      if(img) m.img=img;
      if(p) m.img_prompt=p;
      return m;
    },
    clear:function(){ ta.value=""; setImage(null); closePrompt(); autoc.hidden=true; },
    openPrompt:openPrompt,
    serialize:function(){
      return { text:ta.value, img:img, prompt:(!promptBox.hidden? promptTa.value : null) };
    },
    restore:function(s){
      if(!s) return;
      ta.value=s.text||"";
      setTimeout(autoGrow,0);
      if(s.img) setImage(s.img);
      if(s.prompt!=null){ openPrompt(); promptTa.value=s.prompt; }
    }
  };
}
function renderMsgHTML(m, idx){
  var pencil = m.author==="user"
    ? '<button class="cw-editmsg" data-idx="'+idx+'" title="Modifier">'+
      '<svg width="14" height="14" viewBox="0 0 20 20" fill="none"><path d="M13.6 3.2a1.9 1.9 0 0 1 2.7 2.7l-8.6 8.6-3.6.9.9-3.6 8.6-8.6Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></button>'
    : "";
  return '<div class="cw-msg">'+avatarHTML(m.author,"cw-av2")+
    '<div class="cw-body"><span class="cw-name">'+escapeHTML(m.author==="claude"?"Claude":DB.user.name)+'</span>'+
    '<span class="cw-time">'+agoFR(m.ts)+'</span>'+
    (m.text?'<div class="cw-text">'+escapeHTML(m.text)+'</div>':"")+
    (m.img?'<img class="cw-msg-img" src="'+m.img+'" alt="Image jointe">':"")+
    (m.img_prompt?'<div class="cw-prompt-chip"><b>/image_prompt</b> '+escapeHTML(m.img_prompt)+'</div>':"")+
    '</div>'+pencil+'</div>';
}

/* ================== pop-in de thread ================== */
var threadUI=null;
function closeThread(){
  if(threadUI){ threadUI.card.remove(); threadUI=null; }
  var prev=openThreadId; openThreadId=null;
  if(prev){ var p=pinEls.get(prev); if(p) p.classList.remove("cw-active"); zoneOn(prev,false); }
  closeMenus();
}
function threadRecapJSON(t){
  return JSON.stringify({
    outil:"calque-commentaires",
    page:location.href,
    api: apiActive() || undefined,
    /* manifeste : permet à Claude de savoir quels threads existent sur la page */
    etat_page: DB.threads.map(function(x){ return {n:x.num, id:x.id, resolu:!!x.resolved}; }),
    thread: exportThread(t)
  },null,1);
}
function openThread(t){
  closeThread(); closeComposer(); hidePreview();
  openThreadId=t.id;
  var pin=pinEls.get(t.id); if(pin) pin.classList.add("cw-active");
  zoneOn(t.id,true);
  if(lastAuthor(t)==="claude" && t.lu!==true){ t.lu=true; markDirty(); }
  var card=document.createElement("div");
  card.className="cw-card cw-thread";
  card.addEventListener("click",function(e){e.stopPropagation();});
  card.innerHTML=
    '<div class="cw-thread-head"><span>Commentaire n° <b>'+(t.num||0)+'</b></span><div class="cw-acts">'+
    '<button class="cw-iconbtn" id="cw-th-menu" title="Options">'+ICONS.meatball+'</button>'+
    '<button class="cw-iconbtn" id="cw-resolve-btn" title="Résoudre">'+ICONS.check+'</button>'+
    '<button class="cw-iconbtn" id="cw-close-btn" title="Fermer">'+ICONS.close+'</button></div></div>'+
    '<div class="cw-msgs">'+t.messages.map(renderMsgHTML).join("")+'</div>';
  var compose=buildCompose({
    placeholder:"Répondre",
    onSubmit:function(){
      var m=compose.getMessage(); if(!m) return;
      t.messages.push(m);
      compose.clear();
      markDirty(); renderAll(); openThread(t);
    }
  });
  card.appendChild(compose.el);
  root.appendChild(card);
  threadUI={card:card, compose:compose, thread:t};
  placeCardNearPin(card,t.id);
  var msgsEl=card.querySelector(".cw-msgs"); msgsEl.scrollTop=msgsEl.scrollHeight;
  card.querySelectorAll(".cw-editmsg").forEach(function(btn){
    btn.addEventListener("click",function(e){
      e.stopPropagation();
      var msg=t.messages[parseInt(btn.dataset.idx,10)]; if(!msg) return;
      var body=btn.parentElement.querySelector(".cw-body");
      var old=body.querySelector(".cw-text");
      var ta=document.createElement("textarea");
      ta.className="cw-editarea"; ta.value=msg.text||"";
      if(old) old.replaceWith(ta); else body.appendChild(ta);
      ta.focus(); ta.setSelectionRange(ta.value.length,ta.value.length);
      var done=false;
      function save(){
        if(done) return; done=true;
        var v=ta.value.trim();
        if(v){ msg.text=v; markDirty(); }
        renderAll(); openThread(t);
      }
      ta.addEventListener("keydown",function(ev){
        ev.stopPropagation();
        if(ev.key==="Enter"&&!ev.shiftKey){ ev.preventDefault(); save(); }
        if(ev.key==="Escape"){ ev.preventDefault(); renderAll(); openThread(t); }
      });
      ta.addEventListener("blur",save);
    });
  });
  makeDraggable(card, card.querySelector(".cw-thread-head"));
  card.querySelector("#cw-close-btn").addEventListener("click",closeThread);
  card.querySelector("#cw-resolve-btn").addEventListener("click",function(){
    t.resolved=true; t.resolvedAt=Date.now();
    saveKind="resolve";
    closeThread(); markDirty(); renderAll();
    saveUIStart();
    toast("Commentaire "+(t.num||0)+" résolu : retrouve-le via le bouton ✓ de la barre.");
  });
  card.querySelector("#cw-th-menu").addEventListener("click",function(e){
    e.stopPropagation();
    showMenu(e.currentTarget,[
      {label:"Marquer comme non lu", action:function(){
        closeMenus();
        t.lu=false; markDirty(); renderAll();
      }},
      {label:"Copier ce commentaire pour Claude", action:function(){
        closeMenus();
        copyText(threadRecapJSON(t)).then(function(ok){
          toast(ok? "Commentaire "+(t.num||0)+" copié : colle-le dans le chat Claude."
                  : "Copie bloquée : utilise « Copier dans Claude » de la barre.");
        });
      }},
      AI_ON? {label:"Générer une image avec un prompt", action:function(){
        closeMenus(); compose.openPrompt();
      }} : {label:"Générer une image avec un prompt", soon:true},
      {label:"Supprimer ce thread", action:function(){
        closeMenus();
        DB.deleted=(DB.deleted||[]); if(DB.deleted.indexOf(t.id)<0) DB.deleted.push(t.id);
        DB.threads=DB.threads.filter(function(x){return x.id!==t.id;});
        closeThread(); markDirty(); renderAll();
        toast("Commentaire "+(t.num||0)+" supprimé.");
      }}
    ]);
  });
}

/* ================== composer (nouveau commentaire) ================== */
var composer=null, draftPin=null, draftZoneEl=null;
function closeComposer(){
  if(composer){ composer.card.remove(); composer=null; }
  if(draftPin){ draftPin.remove(); draftPin=null; }
  if(draftZoneEl){ draftZoneEl.remove(); draftZoneEl=null; }
}
function openComposer(vx,vy,zone,restoreState){
  closeComposer(); closeThread();
  var docX=vx+window.scrollX, docY=vy+window.scrollY;
  draftPin=document.createElement("div");
  draftPin.className="cw-pin cw-draft cw-full";
  draftPin.style.pointerEvents="none";
  draftPin.innerHTML=pinSVG40("#009CFF",null,"bubble");
  draftPin.style.left=docX+"px"; draftPin.style.top=docY+"px";
  root.appendChild(draftPin);
  var zoneDoc=null;
  if(zone){
    zoneDoc={x:zone.x+window.scrollX, y:zone.y+window.scrollY, w:zone.w, h:zone.h};
    draftZoneEl=document.createElement("div");
    draftZoneEl.className="cw-zone cw-on";
    draftZoneEl.style.left=zoneDoc.x+"px"; draftZoneEl.style.top=zoneDoc.y+"px";
    draftZoneEl.style.width=zone.w+"px"; draftZoneEl.style.height=zone.h+"px";
    draftZoneEl.style.display="";
    root.appendChild(draftZoneEl);
  }
  /* l'ancre est calculée à l'ouverture (coords viewport encore valides) */
  var anchor= zone? makeZoneAnchor(zone) : makePinAnchor(vx,vy);
  var card=document.createElement("div");
  card.className="cw-card cw-composer";
  card.addEventListener("click",function(e){e.stopPropagation();});
  var compose=buildCompose({
    placeholder:"Ajouter un commentaire",
    onSubmit:function(){
      var m=compose.getMessage(); if(!m) return;
      DB.threads.push({
        id:"c"+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36),
        num:nextNum(),
        kind: zone?"zone":"pin",
        anchor:anchor, resolved:false, createdAt:Date.now(),
        messages:[m]
      });
      closeComposer(); markDirty(); renderAll();
    }
  });
  card.appendChild(compose.el);
  root.appendChild(card);
  composer={card:card, compose:compose, anchor:anchor, zoneDoc:zoneDoc, docX:docX, docY:docY, isZone:!!zone,
    hasContent:function(){ return compose.hasContent(); },
    serialize:function(){
      return {docX:docX, docY:docY, zoneDoc:zoneDoc, anchor:anchor, isZone:!!zone, state:compose.serialize()};
    }
  };
  makeDraggable(card);
  placeCardNearRect(card,{left:vx,right:vx+34,top:vy,bottom:vy+8});
  if(restoreState) compose.restore(restoreState);
  compose.focus();
}
function restoreComposerFromDraft(d){
  if(!d) return;
  var vx=d.docX-window.scrollX, vy=d.docY-window.scrollY;
  var zone=null;
  if(d.isZone && d.zoneDoc){
    zone={x:d.zoneDoc.x-window.scrollX, y:d.zoneDoc.y-window.scrollY, w:d.zoneDoc.w, h:d.zoneDoc.h};
  }
  openComposer(vx,vy,zone,d.state);
  if(d.anchor && composer) composer.anchor=d.anchor;
}

/* ================== mode commentaire : clic = pin, glisser = zone ================== */
var drag=null, zoneDraftEl=null;
cap.addEventListener("mousedown",function(e){
  if(e.button!==0) return;
  drag={sx:e.clientX,sy:e.clientY,zone:false};
  e.preventDefault();
});
window.addEventListener("mousemove",function(e){
  if(!drag) return;
  var dx=e.clientX-drag.sx, dy=e.clientY-drag.sy;
  if(!drag.zone && Math.hypot(dx,dy)>8){
    drag.zone=true;
    zoneDraftEl=document.createElement("div");
    zoneDraftEl.className="cw-zonedraft";
    root.appendChild(zoneDraftEl);
  }
  if(drag.zone && zoneDraftEl){
    var x=Math.min(drag.sx,e.clientX), y=Math.min(drag.sy,e.clientY);
    var w=Math.abs(dx), h=Math.abs(dy);
    zoneDraftEl.style.left=x+"px"; zoneDraftEl.style.top=y+"px";
    zoneDraftEl.style.width=w+"px"; zoneDraftEl.style.height=h+"px";
    drag.rect={x:x,y:y,w:w,h:h};
  }
});
window.addEventListener("mouseup",function(e){
  if(!drag) return;
  var d=drag; drag=null;
  if(zoneDraftEl){ zoneDraftEl.remove(); zoneDraftEl=null; }
  if(!MODE) return;
  /* un clic dans le vide pendant une rédaction ferme le brouillon sans en rouvrir */
  if(composer){ closeComposer(); return; }
  if(d.zone && d.rect && d.rect.w>12 && d.rect.h>12){
    openComposer(d.rect.x+d.rect.w, d.rect.y+d.rect.h, d.rect);
  }else{
    openComposer(e.clientX, e.clientY, null);
  }
});

/* ================== barre ================== */
bar.addEventListener("click",function(e){e.stopPropagation();});
panel.addEventListener("click",function(e){e.stopPropagation();});

function setMode(on){
  MODE=!!on;
  root.classList.toggle("cw-mode",MODE);
  if(!bar.classList.contains("cw-just-saved")){
    modeBtn.classList.toggle("cw-on",MODE);
  }
  if(!MODE) closeComposer();
}
modeBtn.addEventListener("click",function(){ setMode(!MODE); });

function syncPanelBtn(){ resolvedBtn.classList.toggle("cw-on", panel.classList.contains("cw-open")); }
resolvedBtn.addEventListener("click",function(e){
  e.stopPropagation();
  panel.classList.toggle("cw-open");
  if(panel.classList.contains("cw-open")) renderPanel();
  syncPanelBtn();
});
document.getElementById("cw-panel-close").addEventListener("click",function(){ panel.classList.remove("cw-open"); syncPanelBtn(); });
var panelTab="resolved", panelSort="date-desc";
document.getElementById("cw-panel-sort").addEventListener("click",function(e){
  e.stopPropagation();
  var r=e.currentTarget;
  function opt(label,val){ return {label:label+(panelSort===val?"  ✓":""), action:function(){ closeMenus(); panelSort=val; renderPanel(); }}; }
  showMenu(r,[
    opt("Classer par numéro croissant","num-asc"),
    opt("Classer par numéro décroissant","num-desc"),
    opt("Classer par dates récentes","date-desc"),
    opt("Classer par dates anciennes","date-asc")
  ]);
});
function panelCounts(){
  var c={resolved:0,open:0,alert:0};
  DB.threads.forEach(function(t){
    var al=isAlert(lastClaudeMsg(t));
    if(t.resolved) c.resolved++;
    else if(al) c.alert++;
    else c.open++;
  });
  ["resolved","open","alert"].forEach(function(k){
    var el=panel.querySelector('[data-count="'+k+'"]'); if(el) el.textContent=c[k];
  });
}
root.querySelectorAll(".cw-ptab").forEach(function(b){
  b.addEventListener("click",function(e){
    e.stopPropagation();
    panelTab=b.dataset.tab;
    root.querySelectorAll(".cw-ptab").forEach(function(x){ x.classList.toggle("cw-on", x===b); });
    renderPanel();
  });
});
function openThreadLeftOfPanel(t){
  var pr=panel.getBoundingClientRect();
  openThread(t);
  if(threadUI){
    var card=threadUI.card;
    card.dataset.dragged="1"; /* fige la position : ne suit pas le pin */
    card.style.left=Math.max(8, pr.left - card.offsetWidth - 12)+"px";
    card.style.top=Math.max(8, Math.min(window.innerHeight-card.offsetHeight-8, pr.top))+"px";
  }
}
function renderPanel(){
  var list=document.getElementById("cw-panel-list");
  var items=DB.threads.filter(function(t){
    var al=isAlert(lastClaudeMsg(t));
    if(panelTab==="resolved") return t.resolved;
    if(panelTab==="alert") return !t.resolved && al;
    return !t.resolved && !al;
  });
  panelCounts();
  if(!items.length){
    var vide={resolved:"Aucun commentaire résolu.", open:"Aucun commentaire non résolu.", alert:"Aucun commentaire en alerte."};
    list.innerHTML='<div class="cw-empty">'+vide[panelTab]+'</div>'; return;
  }
  list.innerHTML="";
  items.sort(function(a,b){
    if(panelSort==="num-asc") return (a.num||0)-(b.num||0);
    if(panelSort==="num-desc") return (b.num||0)-(a.num||0);
    if(panelSort==="date-asc") return (a.resolvedAt||a.createdAt||0)-(b.resolvedAt||b.createdAt||0);
    return (b.resolvedAt||b.createdAt||0)-(a.resolvedAt||a.createdAt||0);
  }).forEach(function(t){
    var m=t.messages[0]||{author:"user",text:"",ts:t.createdAt};
    var replies=t.messages.length-1;
    var item=document.createElement("div");
    item.className="cw-panel-item";
    item.innerHTML=avatarHTML(m.author,"cw-av2")+
      '<div class="cw-pi-txt"><span class="cw-name"><b>'+(t.num||0)+'</b> · '+escapeHTML(m.author==="claude"?"Claude":DB.user.name)+'</span>'+
      '<span class="cw-time">'+agoFR(m.ts)+'</span>'+
      '<div class="cw-pi-snip">'+escapeHTML(m.text)+'</div>'+
      '<div class="cw-pi-replies">'+(replies===0?"Aucune réponse":replies+(replies>1?" réponses":" réponse"))+'</div></div>'+
      (t.resolved?'<button class="cw-reopen">Rouvrir</button>':"");
    item.addEventListener("click",function(ev){
      ev.stopPropagation();
      openThreadLeftOfPanel(t);
    });
    var ro=item.querySelector(".cw-reopen");
    if(ro) ro.addEventListener("click",function(ev){
      ev.stopPropagation();
      t.resolved=false; delete t.resolvedAt;
      markDirty(); renderAll(); renderPanel();
      var el=resolveAnchor(t.anchor);
      if(el){ reveal(el); el.scrollIntoView({behavior:"smooth",block:"center"}); }
      setTimeout(function(){ openThread(t); },400);
    });
    list.appendChild(item);
  });
}

/* menu ⋯ de la barre + panneau clé API */
var apiPanel=null;
function refreshApiRing(){
  document.getElementById("cw-menu-btn").classList.toggle("cw-api-ok",
    AI_ON && (apiConnected("gemini")||apiConnected("openai")));
}
function closeApiPanel(){ if(apiPanel){ apiPanel.remove(); apiPanel=null; } }
function keyLooksValid(prov,key){
  if(prov==="gemini") return /^AQ\.|^AIza/.test(key) && key.length>=30;
  return /^sk-/.test(key) && key.length>=40;
}
function openApiPanel(){
  closeApiPanel(); closeMenus();
  apiPanel=document.createElement("div");
  apiPanel.className="cw-api";
  apiPanel.addEventListener("click",function(e){e.stopPropagation();});
  apiPanel.innerHTML=
    '<span class="cw-prov">'+
      '<span class="cw-provdot"></span>'+
      '<select><option value="gemini">Gemini</option><option value="openai">ChatGPT</option></select>'+
    '</span>'+
    '<input type="password" placeholder="Cl\u00e9 API" autocomplete="off">'+
    '<button class="cw-ok">Valider</button>';
  root.appendChild(apiPanel);
  var barR=bar.getBoundingClientRect();
  apiPanel.style.left=Math.max(8, Math.min(window.innerWidth-apiPanel.offsetWidth-8,
    barR.left + barR.width/2 - apiPanel.offsetWidth/2))+"px";
  apiPanel.style.top=(barR.top-apiPanel.offsetHeight-10)+"px";
  var sel=apiPanel.querySelector("select"), inp=apiPanel.querySelector("input");
  var dot=apiPanel.querySelector(".cw-provdot"), okBtn=apiPanel.querySelector(".cw-ok");
  function syncDot(){ dot.classList.toggle("cw-on", apiConnected(sel.value)); inp.value=API[sel.value]||""; }
  sel.value=API.provider||"gemini"; syncDot();
  sel.addEventListener("change",syncDot);
  okBtn.addEventListener("click",function(){
    var key=inp.value.trim(), prov=sel.value;
    if(!key){ API[prov]=null; if(API.provider===prov){} saveAPI(); syncDot(); refreshApiRing(); toast("Cl\u00e9 "+(prov==="gemini"?"Gemini":"ChatGPT")+" retir\u00e9e."); return; }
    API[prov]=key; API.provider=prov; saveAPI();
    syncDot(); refreshApiRing();
    if(keyLooksValid(prov,key)){
      okBtn.classList.add("cw-okvalid");
      okBtn.innerHTML='<svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="m4.5 10.5 3.6 3.6L15.8 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      setTimeout(function(){ closeApiPanel(); },900);
    }else{
      toast("Cl\u00e9 enregistr\u00e9e, mais son format ne ressemble pas \u00e0 une cl\u00e9 "+(prov==="gemini"?"Gemini":"ChatGPT")+".",5000);
    }
  });
  inp.focus();
}

document.getElementById("cw-menu-btn").addEventListener("click",function(e){
  e.stopPropagation();
  if(apiPanel){ closeApiPanel(); return; }
  var r=e.currentTarget;
  var dots="";
  if(AI_ON){
    var nCo=(apiConnected("gemini")?1:0)+(apiConnected("openai")?1:0);
    if(nCo>0){ dots='<span class="cw-dots">'; for(var i=0;i<nCo;i++) dots+='<i></i>'; dots+='</span>'; }
  }
  showMenu(r,[
    AI_ON? {label:"API Images"+dots, action:function(){ openApiPanel(); }}
         : {label:"API Images", soon:true},
    {label: THEME==="light"? "Passer en dark mode" : "Passer en light mode", action:function(){
      closeMenus();
      THEME = (THEME==="light")? "dark" : "light";
      try{ localStorage.setItem("cw-theme",THEME); }catch(e){}
      root.classList.toggle("cw-light", THEME==="light");
    }},
    {label:"Marquer les résolus en lus", action:function(){
      closeMenus();
      DB.threads.forEach(function(t){
        var cm=lastClaudeMsg(t);
        if(cm && !isAlert(cm)){ /* les commentaires (!) ne sont jamais touchés */
          t.lu=true;
          if(!t.resolved){ t.resolved=true; t.resolvedAt=Date.now(); }
        }
      });
      markDirty(); renderAll();
    }},
    {label:"Masquer l'interface", action:function(){ closeMenus(); closeThread(); closeComposer(); panel.classList.remove("cw-open"); setMode(false); hideUI(); }}
  ]);
});

/* ================== export vers Claude ================== */
function exportThread(t){
  var o={n:t.num||0, id:t.id, type:t.kind, cible:t.anchor.cid||t.anchor.sel||"page", resolu:!!t.resolved, lu:t.lu===true};
  if(t.anchor.cids && t.anchor.cids.length) o.zone_couvre=t.anchor.cids;
  if(t.anchor.snippet) o.extrait=t.anchor.snippet;
  o.anchor=t.anchor; /* ancre exacte : à reporter telle quelle dans #cw-data au rebuild */
  o.messages=t.messages.map(function(m){
    var mm={de:(m.author==="claude"?"claude":DB.user.name), texte:m.text};
    if(m.img) mm.image=m.img;
    if(m.img_prompt) mm.image_prompt=m.img_prompt;
    if(m.alert) mm.alerte=true;
    return mm;
  });
  return o;
}
function exportForClaude(){
  return JSON.stringify({
    outil:"calque-commentaires",
    page:location.href,
    api: apiActive() || undefined,
    threads:DB.threads.map(exportThread)
  },null,1);
}
function fallbackCopy(t){
  try{
    var ta=document.createElement("textarea"); ta.value=t;
    ta.style.position="fixed"; ta.style.opacity="0";
    document.body.appendChild(ta); ta.focus(); ta.select();
    var ok=document.execCommand("copy"); ta.remove(); return ok;
  }catch(e){ return false; }
}
function copyText(t){
  return new Promise(function(res){
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(t).then(function(){res(true);},function(){res(fallbackCopy(t));});
    } else res(fallbackCopy(t));
  });
}
function showExportModal(txt,onclose){
  var m=document.createElement("div");
  m.className="cw-card cw-export";
  m.addEventListener("click",function(e){e.stopPropagation();});
  m.innerHTML='<div class="cw-thread-head" style="cursor:auto"><span>Récap pour Claude</span>'+
    '<button class="cw-iconbtn" title="Fermer">'+ICONS.close+'</button></div>'+
    '<div class="cw-exp-body"><p>La copie automatique a été bloquée par le navigateur. Sélectionne tout (Cmd/Ctrl+A) puis copie (Cmd/Ctrl+C), et colle dans le chat Claude :</p>'+
    '<textarea readonly spellcheck="false"></textarea></div>';
  m.querySelector("textarea").value=txt;
  root.appendChild(m);
  var t2=m.querySelector("textarea"); t2.focus(); t2.select();
  m.querySelector(".cw-iconbtn").addEventListener("click",function(){ m.remove(); if(onclose) onclose(); });
}
var sendBtnEl=document.getElementById("cw-send-btn");
var SEND_BTN_HTML=sendBtnEl.innerHTML;
function sendBtnFeedback(){
  sendBtnEl.classList.add("cw-copied");
  sendBtnEl.innerHTML='<svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="m4.5 10.5 3.6 3.6L15.8 6" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>Code copié dans le presse-papier';
  clearTimeout(sendBtnFeedback._t);
  sendBtnFeedback._t=setTimeout(function(){
    sendBtnEl.classList.remove("cw-copied");
    sendBtnEl.innerHTML=SEND_BTN_HTML;
  },2400);
}
sendBtnEl.addEventListener("click",function(){
  var open=DB.threads.filter(function(t){return !t.resolved;}).length;
  if(!open){ toast("Aucun commentaire ouvert à envoyer."); return; }
  var recap=exportForClaude();
  var finish=function(copied){
    if(copied) sendBtnFeedback();
    DB.status="ready"; DB.readyAt=Date.now();
    markDirty(true);
    if(!artifactNS) toast(copied
      ? "Récap copié ✓ : colle-le dans le chat Claude et dis « corrige »."
      : "Batch prêt : dis à Claude dans le chat « j'ai posé mes commentaires, corrige ».",6000);
  };
  copyText(recap).then(function(ok){
    if(ok) finish(true);
    else showExportModal(recap,function(){ finish(false); });
  });
});

/* ================== clavier & clics globaux ================== */
function escapeAll(){
  /* un seul ESC quitte tout : composer, thread, menus, panneau ET le mode */
  closeComposer(); closeThread(); closeMenus(); closeApiPanel();
  panel.classList.remove("cw-open"); syncPanelBtn();
  setMode(false);
}
document.addEventListener("keydown",function(e){
  var tag=(e.target.tagName||"").toLowerCase();
  if(tag==="input"||tag==="textarea"||e.target.isContentEditable){
    if(e.key==="Escape"){ escapeAll(); }
    return;
  }
  if(e.key==="c"||e.key==="C"){
    if(root.classList.contains("cw-hidden")){ showUI(); return; }
    setMode(!MODE);
  }
  if(e.key==="Escape"){ escapeAll(); }
});
document.addEventListener("click",function(){
  if(threadUI) closeThread();
  closeMenus(); closeApiPanel();
  if(panel.classList.contains("cw-open")){ panel.classList.remove("cw-open"); syncPanelBtn(); }
});

/* ================== restauration (exécutée en FIN d'init) ================== */
(function restore(){
  try{
    var r=null,p=null;
    try{ r=JSON.parse(sessionStorage.getItem("cw-restore")||"null"); sessionStorage.removeItem("cw-restore"); }catch(e){}
    try{ p=JSON.parse(sessionStorage.getItem("cw-pending")||"null"); }catch(e){}
    var ls=null; try{ ls=JSON.parse(localStorage.getItem(LS_KEY)||"null"); }catch(e){}
    /* on prend l'état le plus récent : bloc embarqué, session, ou stockage local */
    /* fusion fil par fil : union des threads (aucune source n'en fait perdre),
       le doublon le plus complet gagne, tombstones pour les suppressions */
    function tsOf(t){ var v=t.createdAt||0;
      (t.messages||[]).forEach(function(m){ if((m.ts||0)>v) v=m.ts; });
      if((t.resolvedAt||0)>v) v=t.resolvedAt; return v; }
    function mergeDB(a,b){
      if(!b||typeof b!=="object") return a;
      var newest=(b.updatedAt||0)>(a.updatedAt||0)?b:a;
      var dead={};
      (a.deleted||[]).concat(b.deleted||[]).forEach(function(id){ dead[id]=1; });
      var map={}, order=[];
      (a.threads||[]).concat(b.threads||[]).forEach(function(t){
        if(!t||!t.id||dead[t.id]) return;
        var prev=map[t.id];
        if(!prev){ map[t.id]=t; order.push(t.id); return; }
        var la=(prev.messages||[]).length, lb=(t.messages||[]).length;
        map[t.id]=(lb>la)?t:(lb<la)?prev:(tsOf(t)>tsOf(prev)?t:prev);
      });
      var out=Object.assign({},a,newest);
      out.threads=order.map(function(id){return map[id];});
      out.deleted=Object.keys(dead);
      out.lastNum=Math.max(a.lastNum||0,b.lastNum||0,
        out.threads.reduce(function(m,t){return Math.max(m,t.num||0);},0));
      return out;
    }
    var before=JSON.stringify(DB);
    DB=mergeDB(mergeDB(DB,ls),p);
    if(JSON.stringify(DB)!==before){ markDirty(); }
    else { try{ sessionStorage.removeItem("cw-pending"); }catch(e){} }
    try{ dataEl.textContent=JSON.stringify(DB); }catch(e){}
    if(r){
      if(r.ui){
        (r.ui.det||[]).forEach(function(cid){ var d=document.querySelector('details[data-cid="'+CSS.escape(cid)+'"]'); if(d) d.open=true; });
        (r.ui.tabs||[]).forEach(function(id){ var t=document.getElementById(id); if(t) t.click(); });
      }
      if(r.mode) setMode(true);
      requestAnimationFrame(function(){ window.scrollTo(0,r.y||0); });
      if(r.justSaved) setTimeout(function(){ if(r.saveKind) saveKind=r.saveKind; saveUIStart(); saveUIDone(); },300);
      if(r.toast) setTimeout(function(){ toast(r.toast,5000); },500);
      if(r.drafts && r.drafts.composer) setTimeout(function(){ restoreComposerFromDraft(r.drafts.composer); },350);
      else if(r.drafts && r.drafts.reply) setTimeout(function(){
        var t=byId(r.drafts.reply.threadId);
        if(t && !t.resolved){ openThread(t); if(threadUI) threadUI.compose.restore(r.drafts.reply.state); }
      },350);
      else if(r.open) setTimeout(function(){ var t=byId(r.open); if(t&&!t.resolved) openThread(t); },350);
    }
  }catch(e){ /* jamais bloquer l'init du calque */ }
})();

refreshApiRing();
renderAll();

}
if(document.body){ __initCW(); }
else{ document.addEventListener("DOMContentLoaded", __initCW); }
})();
