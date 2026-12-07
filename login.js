import {supabase} from './supabase.js';import {requestAuth} from './auth.js';
const $=id=>document.getElementById(id),form=$('loginForm'),message=$('loginMessage'),button=$('loginButton');
function say(t,bad=true){message.textContent=t;message.className='form-message '+(bad?'error':'success')}
$('revealPassword').onclick=()=>{const p=$('password');p.type=p.type==='password'?'text':'password';$('revealPassword').textContent=p.type==='password'?'إظهار':'إخفاء'};
const {data}=await supabase.auth.getSession();if(data.session)location.replace('./home.html');
form.addEventListener('submit',async e=>{e.preventDefault();button.disabled=true;button.textContent='جارٍ تسجيل الدخول...';message.textContent='';try{await requestAuth('signin',$('identifier').value,$('password').value);location.replace('./home.html')}catch(err){say(err.message||'تعذر تسجيل الدخول.')}finally{button.disabled=false;button.textContent='تسجيل الدخول'}});