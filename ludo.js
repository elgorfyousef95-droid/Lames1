import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const SUPABASE_URL='https://ejmraawueuvfjiwoxmgm.supabase.co';
const SUPABASE_KEY='sb_publishable_imzPFzby1Qvb7GsNmBxJoA_Yz2wztpX';
const db=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const $=id=>document.getElementById(id), DEVICE='lames_guest_device_v1',PROFILE='lames_guest_profile_v1';
const colors=['red','blue','yellow','green'],colorNames={red:'الأحمر',blue:'الأزرق',yellow:'الأصفر',green:'الأخضر'};
const starts={red:0,blue:13,yellow:26,green:39};
const track=[[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]];
const lanes={red:[[7,1],[7,2],[7,3],[7,4],[7,5]],blue:[[1,7],[2,7],[3,7],[4,7],[5,7]],yellow:[[7,13],[7,12],[7,11],[7,10],[7,9]],green:[[13,7],[12,7],[11,7],[10,7],[9,7]]};
const yards={red:[[2,2],[2,4],[4,2],[4,4]],blue:[[2,10],[2,12],[4,10],[4,12]],yellow:[[9,10],[9,12],[11,10],[11,12]],green:[[9,2],[9,4],[11,2],[11,4]]};
let guest=null,device=null,roomCode=null,maxPlayers=2,latestState=null,pollTimer=null,chatTimer=null,voiceChannel=null,voiceStream=null,peers={},candidateQueues={},voiceEnabled=false,selectedCount=2;
function getGuest(){try{return JSON.parse(localStorage.getItem(PROFILE)||'null')}catch{return null}}
function getDevice(){let k=localStorage.getItem(DEVICE);if(!k){k=crypto.randomUUID()+crypto.randomUUID();localStorage.setItem(DEVICE,k)}return k}
async function ensureGuest(name){let g=getGuest();if(g?.guest_id&&localStorage.getItem(DEVICE))return g;if(!name)throw Error('اكتب اسمك الأول.');const{data,error}=await db.rpc('lames_register_guest',{p_display_name:name.trim(),p_device_key:getDevice()});if(error)throw error;const row=Array.isArray(data)?data[0]:data;if(!row?.guest_id)throw Error('تعذر إنشاء حساب الضيف.');g={guest_id:row.guest_id,display_name:row.display_name||name.trim()};localStorage.setItem(PROFILE,JSON.stringify(g));return g}
async function rpc(name,args){const{data,error}=await db.rpc(name,args);if(error)throw error;return data}
function message(id,msg,bad=false){const el=$(id);if(el){el.textContent=msg;el.classList.toggle('bad',bad)}}
function inviteUrl(){return location.origin+location.pathname+'?room='+encodeURIComponent(roomCode)}
async function copy(text){try{await navigator.clipboard.writeText(text)}catch{const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();document.execCommand('copy');t.remove()}}
function playerCountSetup(){document.querySelectorAll('.count-option').forEach(b=>b.onclick=()=>{selectedCount=Number(b.dataset.count);document.querySelectorAll('.count-option').forEach(x=>x.classList.toggle('active',x===b))})}
function showGame(){ $('lobby').hidden=true;$('game').hidden=false;$('roomCodeLabel').textContent=roomCode }
function baseCell(r,c){if(r<6&&c<6)return 'red';if(r<6&&c>8)return 'blue';if(r>8&&c>8)return 'yellow';if(r>8&&c<6)return 'green';return null}
function buildBoard(){
 const board=$('board');board.innerHTML='';
 const zones=[{color:'red',row:'1/7',col:'1/7'},{color:'blue',row:'1/7',col:'10/16'},{color:'green',row:'10/16',col:'1/7'},{color:'yellow',row:'10/16',col:'10/16'}];
 zones.forEach(z=>{const el=document.createElement('div');el.className='base-zone base-'+z.color;el.style.gridRow=z.row;el.style.gridColumn=z.col;board.append(el)});
 const cells=[];
 const trackMap=new Map(track.map((p,i)=>[p.join(','),i]));
 const homeMap=new Map();Object.entries(lanes).forEach(([color,arr])=>arr.forEach(p=>homeMap.set(p.join(','),color)));
 for(let r=0;r<15;r++)for(let c=0;c<15;c++){
  if(r>=6&&r<=8&&c>=6&&c<=8)continue;
  const el=document.createElement('div');el.className='board-cell';el.style.gridRow=String(r+1);el.style.gridColumn=String(c+1);el.dataset.cell=r+','+c;
  const key=r+','+c;const zone=baseCell(r,c);if(zone&&!trackMap.has(key)&&!homeMap.has(key))el.classList.add('yard-cell');
  if(trackMap.has(key)){const n=trackMap.get(key);el.classList.add('track');if([0,8,13,21,26,34,39,47].includes(n))el.classList.add('safe');for(const [color,start] of Object.entries(starts))if(n===start)el.classList.add('start-'+color)}
  if(homeMap.has(key))el.classList.add('home-'+homeMap.get(key));
  board.append(el);cells.push(el)
 }
 const center=document.createElement('div');center.className='center-finish';center.dataset.cell='7,7';center.innerHTML='<span></span>';board.append(center);
 board._cells=cells;
}
function cellAt(r,c){return $('board').querySelector('[data-cell="'+r+','+c+'"]')}
function positionFor(player,progress,pieceIndex){
 const color=player.color;
 if(progress<0){return yards[color][pieceIndex]}
 if(progress===56)return [7,7];
 if(progress>=51)return lanes[color][progress-51];
 return track[(starts[color]+progress)%52]
}
function renderPlayers(state){
 const bar=$('playersBar');bar.innerHTML='';
 state.players.forEach((p,i)=>{const el=document.createElement('div');el.className='player-chip'+(i===state.turn_index?' current':'');const dot=document.createElement('span');dot.className='player-dot';dot.style.background='var(--'+p.color+')';const txt=document.createElement('div');txt.style.minWidth='0';const b=document.createElement('b');b.textContent=p.name+(p.guest_id===guest.guest_id?' (أنت)':'');const small=document.createElement('small');small.textContent=colorNames[p.color]+' · '+p.pieces.filter(x=>x===56).length+'/4 في البيت';txt.append(b,small);el.append(dot,txt);bar.append(el)})
}
function renderPawns(state){
 document.querySelectorAll('.pawn').forEach(x=>x.remove());
 const myPlayer=state.players.find(p=>p.guest_id===guest.guest_id),myTurn=state.players[state.turn_index]?.guest_id===guest.guest_id;
 state.players.forEach(player=>player.pieces.forEach((progress,index)=>{
  const [r,c]=positionFor(player,progress,index);const cell=cellAt(r,c);if(!cell)return;
  const pawn=document.createElement('button');pawn.type='button';pawn.className='pawn '+player.color;pawn.dataset.token=player.guest_id+'-'+index;pawn.textContent=String(index+1);pawn.title=player.name+' — عسكري '+(index+1);
  const canMove=myTurn&&player.guest_id===guest.guest_id&&state.dice!==null&&(progress===-1?state.dice===6:progress+state.dice<=56);
  if(canMove){pawn.classList.add('selectable');pawn.onclick=()=>movePawn(index)}
  else pawn.disabled=true;
  const existing=cell.querySelectorAll('.pawn').length;if(existing){pawn.style.transform='translate('+(existing*15-8)+'%,'+(existing%2?12:-12)+'%) scale(.78)'}
  cell.append(pawn)
 }))
}
function renderChat(messages){
 const box=$('chatMessages');const sorted=[...(messages||[])].reverse();box.innerHTML='';
 if(!sorted.length){const e=document.createElement('div');e.className='chat-empty';e.textContent='رسائل الغرفة هتظهر هنا.';box.append(e);return}
 sorted.forEach(m=>{const item=document.createElement('div');item.className='chat-message'+(m.guest_id===guest.guest_id?' mine':'');const name=document.createElement('b');name.textContent=m.guest_id===guest.guest_id?'أنت':m.name;const body=document.createElement('p');body.textContent=m.body;item.append(name,body);box.append(item)});box.scrollTop=box.scrollHeight
}
function renderState(state){
 latestState=state;renderPlayers(state);renderPawns(state);renderChat(state.chat);
 const playing=state.status==='playing',waiting=state.status==='waiting',mine=state.current_player?.guest_id===guest.guest_id;
 $('waitingPanel').hidden=!waiting;
 if(waiting){$('waitingText').textContent='تم انشاء الغرفة. شارك الكود مع أصدقائك ('+state.players.length+'/'+state.max_players+').';$('turnName').textContent='في انتظار اللاعبين';$('turnLabel').textContent='الغرفة لم تبدأ بعد';$('rollDice').disabled=true;$('gameMessage').textContent='بمجرد اكتمال المقاعد تبدأ المباراة تلقائيًا.';return}
 if(state.status==='finished'){$('turnName').textContent='انتهت المباراة';$('turnLabel').textContent='الفائز: '+(state.players.find(p=>p.guest_id===state.winner_guest_id)?.name||'');$('rollDice').disabled=true;$('gameMessage').textContent=state.winner_guest_id===guest.guest_id?'مبروك! أنت ملك اللودو.':'انتهت المباراة. حظ أوفر في المرة القادمة.';return}
 $('turnName').textContent=state.current_player?.name||'—';$('turnLabel').textContent=mine?'دورك الآن':'الدور على '+(state.current_player?.name||'');const lastRoll=state.game_state?.last_roll;$('dice').textContent=state.dice??lastRoll??'—';$('dice').classList.toggle('ready',state.dice!==null);$('diceCaption').textContent=state.dice!==null?(mine?'اختار العسكري اللي هتحركه':'اللاعب بيختار العسكري'):(['no_legal_move','no_legal_move_bonus_roll','three_sixes_turn_lost'].includes(state.game_state?.last_action)?'آخر رمية':'بانتظار الرمية التالية');
 $('rollDice').disabled=!mine||state.dice!==null;$('rollDice').textContent=state.dice!==null?'اختر عسكريًا':'ارمِ النرد';
 if(!mine)$('gameMessage').textContent='انتظر دورك. تقدر تتكلم وتبعت رسائل أثناء اللعب.';
 else if(state.dice!==null)$('gameMessage').textContent='ظهر رقم '+state.dice+'. اضغط على العسكري المضيء لتحريكه.';
 else $('gameMessage').textContent='دورك! اضغط على زر النرد.';
}
async function refresh(){
 try{const s=await rpc('ludo_room_state',{p_room_code:roomCode,p_guest_id:guest.guest_id,p_device_key:device});renderState(s)}
 catch(e){message('gameMessage',e.message||'انقطع الاتصال بالغرفة.',true)}
}
async function createRoom(){
 const btn=$('createRoom');btn.disabled=true;message('lobbyMsg','جاري إنشاء غرفة اللودو...');
 try{guest=await ensureGuest($('playerName').value);device=getDevice();const r=await rpc('ludo_create_room',{p_guest_id:guest.guest_id,p_device_key:device,p_max_players:selectedCount});roomCode=r.room_code;history.replaceState(null,'','?room='+roomCode);showGame();buildBoard();await refresh();startPolling()}
 catch(e){message('lobbyMsg',e.message||'تعذر إنشاء الغرفة.',true)}finally{btn.disabled=false}
}
async function joinRoom(){
 const btn=$('joinRoom');btn.disabled=true;message('lobbyMsg','جاري الانضمام إلى الغرفة...');
 try{guest=await ensureGuest($('playerName').value);device=getDevice();roomCode=$('roomCode').value.trim().toUpperCase();if(!roomCode)throw Error('اكتب كود الغرفة.');await rpc('ludo_join_room',{p_room_code:roomCode,p_guest_id:guest.guest_id,p_device_key:device});history.replaceState(null,'','?room='+roomCode);showGame();buildBoard();await refresh();startPolling()}
 catch(e){message('lobbyMsg',e.message||'تعذر الانضمام للغرفة.',true)}finally{btn.disabled=false}
}
async function rollDice(){
 const btn=$('rollDice');btn.disabled=true;$('dice').classList.add('rolling');
 try{const r=await rpc('ludo_roll_dice',{p_room_code:roomCode,p_guest_id:guest.guest_id,p_device_key:device});$('dice').textContent=r.dice;$('diceCaption').textContent='نتيجة رمية النرد';if(r.three_sixes)$('gameMessage').textContent='ثلاث ستات متتالية! الدور انتقل للاعب التالي.';else if(r.no_moves)$('gameMessage').textContent=r.bonus_roll?'مفيش حركة متاحة، عندك رمية إضافية بسبب الستة.':'لا توجد حركة ممكنة. الدور انتقل.';await refresh()}
 catch(e){message('gameMessage',e.message||'تعذر رمي النرد.',true)}finally{setTimeout(()=>$('dice').classList.remove('rolling'),650)}
}
async function animatePiece(player,index,from,to){
 const board=$('board'),source=board.querySelector('[data-token="'+player.guest_id+'-'+index+'"]');if(!source)return;
 const startRect=source.getBoundingClientRect(),ghost=source.cloneNode(true);ghost.disabled=true;ghost.classList.remove('selectable');ghost.style.position='fixed';ghost.style.left=startRect.left+'px';ghost.style.top=startRect.top+'px';ghost.style.width=startRect.width+'px';ghost.style.height=startRect.height+'px';ghost.style.margin='0';ghost.style.inset='auto';ghost.style.zIndex='9999';ghost.style.transition='transform 105ms cubic-bezier(.2,.7,.3,1)';ghost.style.pointerEvents='none';document.body.append(ghost);source.style.visibility='hidden';
 const steps=[];if(from===-1)steps.push(0);else for(let n=from+1;n<=to;n++)steps.push(n);
 for(const progress of steps){const [r,c]=positionFor(player,progress,index),cell=cellAt(r,c);if(!cell)continue;const rect=cell.getBoundingClientRect();ghost.style.transform='translate('+(rect.left+rect.width/2-startRect.left-startRect.width/2)+'px,'+(rect.top+rect.height/2-startRect.top-startRect.height/2)+'px) scale(.9)';await new Promise(resolve=>setTimeout(resolve,115))}
 ghost.remove();source.style.visibility='';
}
async function movePawn(index){
 document.querySelectorAll('.pawn').forEach(p=>p.disabled=true);
 const old=latestState,player=old?.players?.find(p=>p.guest_id===guest.guest_id),from=player?.pieces?.[index],to=from===-1?0:from+old.dice;
 try{const r=await rpc('ludo_move_piece',{p_room_code:roomCode,p_guest_id:guest.guest_id,p_device_key:device,p_piece_index:index});if(player)await animatePiece(player,index,from,to);if(r.captured)$('gameMessage').textContent='قطعت '+r.captured+' من عساكر الخصم!';else if(r.bonus_roll)$('gameMessage').textContent='حركة ممتازة! عندك رمية إضافية.';await refresh()}
 catch(e){message('gameMessage',e.message||'الحركة غير متاحة.',true);await refresh()}
}
async function sendChat(body){await rpc('ludo_send_message',{p_room_code:roomCode,p_guest_id:guest.guest_id,p_device_key:device,p_body:body})}
function startPolling(){clearInterval(pollTimer);clearInterval(chatTimer);pollTimer=setInterval(refresh,1100);chatTimer=setInterval(refresh,3200)}
async function setupVoice(){
 if(voiceEnabled){await stopVoice();return}
 if(!navigator.mediaDevices?.getUserMedia){message('voiceState','المتصفح لا يدعم الميكروفون.',true);return}
 try{
  voiceStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
  voiceChannel=db.channel('ludo-voice-'+roomCode,{config:{broadcast:{self:false},presence:{key:guest.guest_id}}});
  voiceChannel.on('broadcast',{event:'signal'},async({payload})=>handleSignal(payload));
  voiceChannel.on('presence',{event:'sync'},()=>syncPeers());
  await new Promise((resolve,reject)=>voiceChannel.subscribe(status=>{if(status==='SUBSCRIBED')resolve();if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')reject(new Error('تعذر فتح قناة الصوت.'))}));
  voiceEnabled=true;$('voiceButton').classList.add('active');$('voiceButton').querySelector('b').textContent='إيقاف المايك';$('voiceState').textContent='الميكروفون يعمل';
  await voiceChannel.track({guest_id:guest.guest_id,name:guest.display_name});
  await syncPeers();
 }catch(e){await stopVoice();message('voiceState',e.message||'لم يتم السماح بالميكروفون.',true)}
}
function sendSignal(to,payload){return voiceChannel?.send({type:'broadcast',event:'signal',payload:{...payload,from:guest.guest_id,to}})}
async function syncPeers(){
 if(!voiceChannel||!voiceStream)return;
 const presence=voiceChannel.presenceState();
 for(const [key,items] of Object.entries(presence)){
  const remote=items?.[0]?.guest_id||key;if(!remote||remote===guest.guest_id)continue;
  const existed=!!peers[remote],pc=await createPeer(remote),senders=pc.getSenders().map(s=>s.track?.id);let added=false;
  voiceStream.getTracks().forEach(t=>{if(!senders.includes(t.id)){pc.addTrack(t,voiceStream);added=true}});
  if(existed&&added&&guest.guest_id.localeCompare(remote)>0)await sendSignal(remote,{type:'renegotiate'});
  else if(existed&&added&&guest.guest_id.localeCompare(remote)<0&&pc.signalingState==='stable'){const offer=await pc.createOffer();await pc.setLocalDescription(offer);await sendSignal(remote,{type:'offer',sdp:pc.localDescription})}
 }
}
async function createPeer(remote){
 if(peers[remote])return peers[remote];
 const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}]});
 peers[remote]=pc;candidateQueues[remote]=[];
 voiceStream?.getTracks().forEach(track=>pc.addTrack(track,voiceStream));
 pc.onicecandidate=e=>{if(e.candidate)sendSignal(remote,{type:'candidate',candidate:e.candidate})};
 pc.ontrack=e=>{let audio=document.getElementById('voice-'+remote);if(!audio){audio=document.createElement('audio');audio.id='voice-'+remote;audio.autoplay=true;audio.playsInline=true;document.body.append(audio)}audio.srcObject=e.streams[0];audio.play().catch(()=>{})};
 pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))removePeer(remote)};
 if(guest.guest_id.localeCompare(remote)<0){const offer=await pc.createOffer();await pc.setLocalDescription(offer);await sendSignal(remote,{type:'offer',sdp:pc.localDescription})}
 return pc
}
async function handleSignal(p){
 if(!p||p.to!==guest.guest_id||p.from===guest.guest_id)return;
 let pc=peers[p.from];
 if(p.type==='offer'){
  if(!pc)pc=await createPeerPassive(p.from);
  await pc.setRemoteDescription(new RTCSessionDescription(p.sdp));
  for(const c of candidateQueues[p.from]||[])await pc.addIceCandidate(c);candidateQueues[p.from]=[];
  const answer=await pc.createAnswer();await pc.setLocalDescription(answer);await sendSignal(p.from,{type:'answer',sdp:pc.localDescription});
 }else if(p.type==='answer'&&pc){await pc.setRemoteDescription(new RTCSessionDescription(p.sdp));for(const c of candidateQueues[p.from]||[])await pc.addIceCandidate(c);candidateQueues[p.from]=[]}
 else if(p.type==='candidate'){const c=new RTCIceCandidate(p.candidate);if(pc?.remoteDescription)await pc.addIceCandidate(c);else(candidateQueues[p.from]||=[]).push(c)}
 else if(p.type==='renegotiate'&&pc&&guest.guest_id.localeCompare(p.from)<0){const offer=await pc.createOffer();await pc.setLocalDescription(offer);await sendSignal(p.from,{type:'offer',sdp:pc.localDescription})}
}
async function createPeerPassive(remote){
 const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}]});peers[remote]=pc;candidateQueues[remote]=[];
 voiceStream?.getTracks().forEach(t=>pc.addTrack(t,voiceStream));
 pc.onicecandidate=e=>{if(e.candidate)sendSignal(remote,{type:'candidate',candidate:e.candidate})};
 pc.ontrack=e=>{let a=document.getElementById('voice-'+remote);if(!a){a=document.createElement('audio');a.id='voice-'+remote;a.autoplay=true;a.playsInline=true;document.body.append(a)}a.srcObject=e.streams[0];a.play().catch(()=>{})};
 return pc
}
function removePeer(id){peers[id]?.close();delete peers[id];delete candidateQueues[id];document.getElementById('voice-'+id)?.remove()}
async function stopVoice(){
 voiceEnabled=false;voiceStream?.getTracks().forEach(t=>t.stop());voiceStream=null;Object.keys(peers).forEach(removePeer);if(voiceChannel){try{await voiceChannel.untrack();await db.removeChannel(voiceChannel)}catch{}voiceChannel=null}
 $('voiceButton')?.classList.remove('active');if($('voiceButton'))$('voiceButton').querySelector('b').textContent='تشغيل المايك';if($('voiceState'))$('voiceState').textContent='الميكروفون مغلق'
}
function boot(){
 playerCountSetup();guest=getGuest();device=getDevice();if(guest)$('playerName').value=guest.display_name||'';
 $('createRoom').onclick=createRoom;$('joinRoom').onclick=joinRoom;$('roomCode').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''));
 $('rollDice').onclick=rollDice;$('voiceButton').onclick=setupVoice;
 $('chatForm').onsubmit=async e=>{e.preventDefault();const input=$('chatInput'),body=input.value.trim();if(!body)return;input.disabled=true;try{await sendChat(body);input.value='';await refresh()}catch(err){message('gameMessage',err.message||'تعذر إرسال الرسالة.',true)}finally{input.disabled=false;input.focus()}};
 $('copyInvite').onclick=()=>copy(inviteUrl()).then(()=>message('gameMessage','تم نسخ رابط الدعوة.'));
 $('leaveGame').onclick=async()=>{await stopVoice();clearInterval(pollTimer);clearInterval(chatTimer);location.href='./ludo.html'};
 const params=new URLSearchParams(location.search);const code=params.get('room');
 if(code){roomCode=code.toUpperCase();$('roomCode').value=roomCode;if(!guest?.guest_id||!localStorage.getItem(DEVICE)){message('lobbyMsg','اكتب اسمك ثم اضغط انضمام لإكمال الدعوة.');return}(async()=>{try{await rpc('ludo_room_state',{p_room_code:roomCode,p_guest_id:guest.guest_id,p_device_key:device})}catch(e){if((e.message||'').includes('not_a_room_member'))await rpc('ludo_join_room',{p_room_code:roomCode,p_guest_id:guest.guest_id,p_device_key:device});else throw e}showGame();buildBoard();await refresh();startPolling()})().catch(e=>message('lobbyMsg',e.message||'تعذر فتح الدعوة.',true))}
 window.addEventListener('pagehide',()=>{clearInterval(pollTimer);clearInterval(chatTimer);stopVoice()});
}
boot();
