import {supabase} from './supabase.js';import {requestAuth} from './auth.js';
const $=id=>document.getElementById(id),form=$('registerForm'),button=$('registerButton'),message=$('registerMessage');let createdUserId=null;
function say(t,bad=true){message.textContent=t;message.className='form-message '+(bad?'error':'success')}
function preview(input,box,name){input.addEventListener('change',()=>{const file=input.files?.[0];if(!file)return;if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>5*1024*1024){input.value='';say('الصورة يجب أن تكون JPG أو PNG أو WEBP وبحد أقصى 5MB.');return}const url=URL.createObjectURL(file);if(box.tagName==='IMG'){box.src=url}else{box.textContent='';box.style.backgroundImage='url("'+url+'")';box.style.backgroundSize='cover';box.style.backgroundPosition='center'}name.textContent=file.name})}
preview($('avatarFile'),$('avatarPreview'),$('avatarName'));preview($('coverFile'),$('coverPreview'),$('coverName'));
async function upload(userId,file,prefix){const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';const path=userId+'/'+prefix+'-'+Date.now()+'.'+ext;const {data,error}=await supabase.storage.from('avatars').upload(path,file,{cacheControl:'3600',upsert:false,contentType:file.type});if(error)throw error;return data.path}
form.addEventListener('submit',async e=>{e.preventDefault();button.disabled=true;button.textContent=createdUserId?'جارٍ استكمال الملف الشخصي...':'جارٍ إنشاء الحساب...';message.textContent='';try{
 const username=$('username').value.trim().toLowerCase(),phone=$('phone').value,age=Number($('age').value),password=$('password').value;
 if(!/^[a-z0-9_]{3,24}$/.test(username))throw new Error('اسم المستخدم غير صحيح. استخدم الحروف الإنجليزية والأرقام و _.');
 if(age<13||age>120)throw new Error('السن يجب أن يكون 13 سنة أو أكثر.');
 if(password!==$('confirmPassword').value)throw new Error('كلمتا المرور غير متطابقتين.');
 if(!$('avatarFile').files[0]||!$('coverFile').files[0])throw new Error('اختر الصورة الشخصية وصورة الغلاف أولًا.');
 if(!createdUserId){const auth=await requestAuth('signup',username,password,{phone});createdUserId=auth.user.id;}
 const avatar=await upload(createdUserId,$('avatarFile').files[0],'avatar');
 const cover=await upload(createdUserId,$('coverFile').files[0],'cover');
 const patch={full_name:$('fullName').value.trim(),nickname:$('nickname').value.trim(),username,age,avatar_path:avatar,cover_path:cover};
 const {error}=await supabase.from('profiles').update(patch).eq('id',createdUserId);if(error)throw error;
 const {data:profile,error:readError}=await supabase.from('profiles').select('profile_completed').eq('id',createdUserId).single();if(readError)throw readError;if(!profile?.profile_completed)throw new Error('تم إنشاء الحساب لكن الملف الشخصي لم يكتمل بعد. راجع الصور والبيانات وحاول مرة أخرى.');
 say('تم إنشاء حسابك بنجاح. جاري فتح Lames...',false);setTimeout(()=>location.replace('./home.html'),700);
 }catch(err){say(err.message||'تعذر إنشاء الحساب.')}finally{button.disabled=false;button.textContent=createdUserId?'إعادة محاولة إكمال الحساب':'إنشاء حساب Lames'}});