import {supabase} from './supabase.js';
const $=id=>document.getElementById(id);
const {data:session}=await supabase.auth.getSession();if(!session.session){location.replace('./login.html?next=communities.html');throw new Error('Authentication required')}
const user=(await supabase.auth.getUser()).data.user;if(!user){location.replace('./login.html');throw new Error('Authentication required')}
try{
 const {data:members,error:mErr}=await supabase.from('conversation_members').select('conversation_id').eq('user_id',user.id);if(mErr)throw mErr;
 const ids=[...new Set((members||[]).map(x=>x.conversation_id))];
 if(!ids.length){$('communityGrid').innerHTML='<div class="community-empty"><b>لسه مفيش مجموعات عندك</b>ابدأ مجموعة جديدة أو انضم لمجموعة من شاشة المحادثات.<br><a class="btn btn-primary" style="margin-top:12px" href="./chat.html?new_group=1">إنشاء أول مجموعة</a></div>'}
 else{
  const {data:groups,error:gErr}=await supabase.from('conversations').select('id,title,description,avatar_path,created_by,updated_at,conversation_type').in('id',ids).eq('conversation_type','group').order('updated_at',{ascending:false});if(gErr)throw gErr;
  const groupIds=(groups||[]).map(x=>x.id);
  let all=[];if(groupIds.length){const r=await supabase.from('conversation_members').select('conversation_id,user_id').in('conversation_id',groupIds);if(r.error)throw r.error;all=r.data||[]}
  const counts=new Map();for(const x of all)counts.set(x.conversation_id,(counts.get(x.conversation_id)||0)+1);
  const grid=$('communityGrid');grid.innerHTML='';
  if(!groups?.length){grid.innerHTML='<div class="community-empty"><b>لم تنضم لأي مجموعة بعد</b>أنشئ مجموعتك الأولى وادعُ أصحابك.<br><a class="btn btn-primary" style="margin-top:12px" href="./chat.html?new_group=1">إنشاء مجموعة</a></div>'}
  else for(const g of groups){const a=document.createElement('a');a.className='community-card';a.href='./chat.html?conversation_id='+encodeURIComponent(g.id);const h=document.createElement('h3');h.textContent=g.title||'مجموعة Lames';const p=document.createElement('p');p.textContent=g.description||'مجتمع خاص للتواصل ومشاركة الاهتمامات';const meta=document.createElement('div');meta.className='community-meta';const n=document.createElement('span');n.textContent=(counts.get(g.id)||1)+' أعضاء';const date=document.createElement('span');date.textContent=new Date(g.updated_at).toLocaleDateString('ar-EG');meta.append(n,date);a.append(h,p,meta);grid.append(a)}
 }
}catch(e){console.error(e);$('communityGrid').innerHTML='<div class="community-empty">تعذر تحميل المجموعات. حدّث الصفحة وحاول مرة أخرى.</div>';$('communityError').textContent=e.message||'';$('communityError').className='form-message error'}
