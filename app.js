import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL='https://ejmraawueuvfjiwoxmgm.supabase.co';
const SUPABASE_KEY='sb_publishable_imzPFzby1Qvb7GsNmBxJoA_Yz2wztpX';
const db=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
function applyTheme(theme){document.body.dataset.theme=['royal','neon','classic'].includes(theme)?theme:'royal';}
const $=id=>document.getElementById(id);
const DEVICE='lames_guest_device_v1', PROFILE='lames_guest_profile_v1';
const prizes=['١٬٠٠٠','٢٬٠٠٠','٥٬٠٠٠','١٠٬٠٠٠','٢٠٬٠٠٠','٣٠٬٠٠٠','٥٠٬٠٠٠','٧٥٬٠٠٠','١٠٠٬٠٠٠','١٥٠٬٠٠٠','٢٥٠٬٠٠٠','٥٠٠٬٠٠٠','٧٥٠٬٠٠٠','١٬٠٠٠٬٠٠٠','١٬٠٠٠٬٠٠٠'];
function getGuest(){try{return JSON.parse(localStorage.getItem(PROFILE)||'null')}catch{return null}}
function getDevice(){let k=localStorage.getItem(DEVICE);if(!k){k=crypto.randomUUID()+crypto.randomUUID();localStorage.setItem(DEVICE,k)}return k}
async function ensureGuest(name){
 let g=getGuest(); if(g?.guest_id&&localStorage.getItem(DEVICE))return g;
 if(!name)throw Error('اكتب اسم اللاعب الأول.');
 const{data,error}=await db.rpc('lames_register_guest',{p_display_name:name.trim(),p_device_key:getDevice()});
 if(error)throw error;const row=Array.isArray(data)?data[0]:data;
 if(!row?.guest_id)throw Error('تعذر إنشاء حساب الضيف.');
 g={guest_id:row.guest_id,display_name:row.display_name||name.trim()};localStorage.setItem(PROFILE,JSON.stringify(g));return g;
}
async function rpc(name,args){const{data,error}=await db.rpc(name,args);if(error)throw error;return data}
function setMsg(id,msg,bad=false){const el=$(id);if(el){el.textContent=msg;el.classList.toggle('bad',bad)}}
function copyText(text){if(navigator.clipboard?.writeText)return navigator.clipboard.writeText(text);const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();document.execCommand('copy');t.remove();return Promise.resolve()}

if($('createRoom')){
 const nameInput=$('playerName'), saved=getGuest();if(saved)nameInput.value=saved.display_name||'';
 $('createRoom').onclick=async()=>{
  const btn=$('createRoom');btn.disabled=true;setMsg('homeMsg','جاري تجهيز الغرفة...');
  try{const g=await ensureGuest(nameInput.value);const room=await rpc('millionaire_create_room',{p_guest_id:g.guest_id,p_device_key:getDevice(),p_timer_seconds:Number($('timerSetting').value),p_theme:$('themeSetting').value});location.href='./game.html?room='+encodeURIComponent(room.room_code)}
  catch(e){setMsg('homeMsg',e.message||'تعذر إنشاء الغرفة.',true)}finally{btn.disabled=false}
 };
 $('joinRoom').onclick=async()=>{
  const btn=$('joinRoom');btn.disabled=true;setMsg('homeMsg','جاري الانضمام...');
  try{const g=await ensureGuest(nameInput.value);const code=$('roomCode').value.trim().toUpperCase();if(!code)throw Error('اكتب كود الغرفة.');await rpc('millionaire_join_room',{p_room_code:code,p_guest_id:g.guest_id,p_device_key:getDevice()});location.href='./game.html?room='+encodeURIComponent(code)}
  catch(e){setMsg('homeMsg',e.message||'تعذر الانضمام.',true)}finally{btn.disabled=false}
 };
 $('roomCode')?.addEventListener('input',e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''));
 $('roomCode')?.addEventListener('keydown',e=>{if(e.key==='Enter')$('joinRoom').click()});
}

if($('questionText')){
 const code=new URLSearchParams(location.search).get('room')?.toUpperCase();
 let guest=getGuest(),device=localStorage.getItem(DEVICE),poll=null,tick=null,lastQuestion=0,answered=false,hiddenOptions=[],lifelinesUsed={fifty_fifty:false,audience:false};
 const ladder=$('ladder');
 if(!guest?.guest_id||!device){location.replace('./index.html');}
 if(!code){location.replace('./index.html');}
 function renderLadder(current){
  ladder.innerHTML=Array.from({length:15},(_,i)=>{const n=15-i,active=n===current,checkpoint=[5,10,15].includes(n);return '<div class="step '+(active?'active ':'')+(checkpoint?'safe':'')+'"><span>'+n+'</span><b>'+prizes[n-1]+'</b></div>'}).join('');
 }
 function renderQuestion(q,state){
  if(!q){$('questionText').textContent=state.status==='waiting'?'في انتظار انضمام اللاعب الثاني...':'انتهت المسابقة';$('options').innerHTML='';return}
  if(lastQuestion!==q.question_no){lastQuestion=q.question_no;answered=false;hiddenOptions=[];$('feedback').textContent='';$('audienceBox').hidden=true}
  $('questionNo').textContent='السؤال '+q.question_no+' من 15';
  $('category').textContent=q.category;
  $('questionText').textContent=q.prompt_ar;
  $('options').innerHTML=q.options.map((v,i)=>'<button class="option '+(hiddenOptions.includes(i)?'eliminated':'')+'" data-index="'+i+'" '+((hiddenOptions.includes(i)||answered)?'disabled':'')+'><span class="letter">'+['أ','ب','ج','د'][i]+'</span><span>'+v+'</span></button>').join('');
  document.querySelectorAll('.option').forEach(b=>b.onclick=()=>answer(Number(b.dataset.index)));
  renderLadder(q.question_no);
  if(state.my_answer){answered=true;document.querySelectorAll('.option').forEach(b=>b.disabled=true);$('feedback').textContent='تم تسجيل إجابتك. في انتظار المنافس...'}
 }
 async function answer(index){
  if(answered)return;answered=true;document.querySelectorAll('.option').forEach(b=>b.disabled=true);
  try{const r=await rpc('millionaire_submit_answer',{p_room_code:code,p_guest_id:guest.guest_id,p_device_key:device,p_selected_index:index});$('feedback').textContent=r.is_correct?'إجابة صحيحة. أحسنت!':'إجابة غير صحيحة. استنى نتيجة الجولة.';$('feedback').className=r.is_correct?'good':'bad'}
  catch(e){answered=false;$('feedback').textContent=e.message||'لم يتم تسجيل الإجابة.';$('feedback').className='bad';document.querySelectorAll('.option').forEach(b=>b.disabled=false)}
 }
 async function useLife(kind){
  const btn=kind==='fifty_fifty'?$('fifty'):$('audience');btn.disabled=true;
  try{const r=await rpc('millionaire_use_lifeline',{p_room_code:code,p_guest_id:guest.guest_id,p_device_key:device,p_kind:kind});
   if(kind==='fifty_fifty'){hiddenOptions=r.hidden_options||[];document.querySelectorAll('.option').forEach(b=>{if(hiddenOptions.includes(Number(b.dataset.index)))b.classList.add('eliminated')});}
   else if(kind==='extra_time'){$('feedback').textContent='تمت إضافة 15 ثانية إلى الوقت!';$('feedback').className='good';}
   else{$('audienceBox').hidden=false;$('audienceBars').innerHTML=r.percentages.map((v,i)=>'<div class="barrow"><span>'+['أ','ب','ج','د'][i]+'</span><div><i style="width:'+v+'%"></i></div><b>'+v+'%</b></div>').join('');$('audienceBox').querySelector('b').textContent=kind==='expert'?'ترشيح الخبير':'تصويت الجمهور';}
  }catch(e){btn.disabled=false;$('feedback').textContent=e.message||'المساعدة غير متاحة.'}
 }
 $('fifty').onclick=()=>useLife('fifty_fifty');$('audience').onclick=()=>useLife('audience');$('expert').onclick=()=>useLife('expert');$('extraTime').onclick=()=>useLife('extra_time');
 async function refresh(){
  try{
   const s=await rpc('millionaire_room_state',{p_room_code:code,p_guest_id:guest.guest_id,p_device_key:device});
   applyTheme(s.theme);
   $('roomCodeLabel').textContent=code;$('hostName').textContent=s.host_name||'المضيف';$('guestName').textContent=s.guest_name||'في انتظار الضيف';
   $('hostScore').textContent=s.host_score??0;$('guestScore').textContent=s.guest_score??0;
   const isHost=!!s.is_host;
   $('mySide').textContent=isHost?'أنت المضيف':'أنت الضيف';
   if(s.status==='waiting'){$('waiting').hidden=false;$('gameArea').hidden=true;$('waitingText').textContent='شارك كود الغرفة مع صديقك. بمجرد انضمامه تبدأ المسابقة.';return}
   $('waiting').hidden=true;
   if(s.status==='finished'){$('gameArea').hidden=true;$('finish').hidden=false;const win=s.winner_guest_id;$('finishTitle').textContent=win?(win===guest.guest_id?'مبروك! أنت الفائز':'انتهت المسابقة، فاز منافسك'):'تعادل!';$('finishScores').textContent='نتيجتك '+s.host_score+' — '+s.guest_score;return}
   $('gameArea').hidden=false;$('finish').hidden=true;
   const deadline=s.question_deadline?new Date(s.question_deadline).getTime():Date.now();const seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));$('timer').textContent=seconds;$('timer').classList.toggle('urgent',seconds<=8);
   renderQuestion(s.question,s);
   const used=s.used_lifelines||[];$('fifty').disabled=used.includes('fifty_fifty')||!!s.my_answer;$('audience').disabled=used.includes('audience')||!!s.my_answer;$('expert').disabled=used.includes('expert')||!!s.my_answer;$('extraTime').disabled=used.includes('extra_time')||!!s.my_answer;
   $('answersStatus').textContent=(s.answers?.length||0)+' / 2 إجابات تم تسجيلها';
  }catch(e){setMsg('gameMsg',e.message||'تعذر تحديث حالة الغرفة.',true)}
 }
 $('copyCode').onclick=()=>copyText(code).then(()=>setMsg('gameMsg','تم نسخ كود الغرفة.'));
 $('copyLink').onclick=()=>copyText(location.href).then(()=>setMsg('gameMsg','تم نسخ رابط الدعوة.'));
 $('leave').onclick=()=>location.href='./index.html';
 $('share').onclick=()=>{const url=location.href;if(navigator.share)navigator.share({title:'من سيربح المليار',text:'انضم إلى المسابقة بالكود '+code,url}).catch(()=>{});else copyText(url).then(()=>setMsg('gameMsg','تم نسخ رابط الدعوة.'))};
 refresh();poll=setInterval(refresh,1500);
 window.addEventListener('pagehide',()=>{clearInterval(poll);clearInterval(tick)});
}
