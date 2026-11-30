import { db, SUPABASE_FUNCTIONS_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase.js";
import { currentRoute, navigate, routeDetails } from "./router.js";
import * as Pages from "./pages.js";
const $=s=>document.querySelector(s), view=$("#view"), splash=$("#splash"), splashStartedAt=Date.now();
const introFinished=new Promise(resolve=>setTimeout(resolve,7000));
const splashClock=setInterval(()=>{
 const left=Math.max(0,7-Math.floor((Date.now()-splashStartedAt)/1000));
 const counter=document.querySelector("#splash-count");
 if(counter)counter.textContent=String(left).padStart(2,"0");
 if(left===0)clearInterval(splashClock);
},100);
let user=null,profile=null,cache={courses:[],academies:[],exams:[],labs:[]},examTimer=null;
const toast=msg=>{const el=document.createElement("div");el.className="toast";el.textContent=msg;$("#toast-root").append(el);setTimeout(()=>el.remove(),3600)};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function authView(mode="login",stage="form",phoneValue=""){
 const reg=mode==="register",recovery=mode==="recovery";
 const phoneOf=v=>{let d=String(v||"").replace(/[^\d+]/g,"");if(d.startsWith("+"))return d;d=d.replace(/\D/g,"");if(d.startsWith("00"))d=d.slice(2);if(d.startsWith("0"))d="20"+d.slice(1);return "+"+(d.startsWith("20")?d:"20"+d)};
 const logo='<img class="brand-logo-img" src="./assets/yousef-joaker-mark.svg" alt="شعار يوسف الجوكر">';
 const say=(s,bad)=>{const n=$("#auth-message");if(n){n.textContent=s;n.className="auth-message "+(bad?"is-error":"is-success")}};
 view.hidden=false;
 if(stage==="otp"){
  view.innerHTML='<div class="auth-screen auth-login"><section class="auth-art"><div class="auth-brand">'+logo+'<span>يوسف <b>الجوكر</b></span></div><div class="auth-art-copy"><span class="eyebrow">SECURE VERIFICATION</span><h1>خطوة أمان<br><em>لحسابك</em></h1><p>تأكيد رقم الموبايل بيحمي حسابك.</p></div></section><section class="auth-form-wrap"><form class="auth-card" id="otp-form"><span class="auth-kicker">PHONE VERIFICATION</span><h2>اكتب كود التحقق</h2><p class="auth-hint">كود SMS اتبعت إلى <b dir="ltr">'+esc(phoneValue)+'</b></p><div class="field"><label>كود التحقق</label><input name="token" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required placeholder="••••••" class="otp-input"></div><button class="btn btn-primary btn-block" type="submit">تأكيد ومتابعة</button><div id="auth-message" class="auth-message"></div><button class="auth-link" type="button" id="back-auth">رجوع</button></form></section></div>';
  $("#back-auth").onclick=()=>authView(reg?"register":recovery?"recovery":"login","form",phoneValue);
  $("#otp-form").onsubmit=async e=>{e.preventDefault();const token=new FormData(e.currentTarget).get("token").trim(),btn=e.currentTarget.querySelector('[type="submit"]');btn.disabled=true;try{const {data,error}=await db.auth.verifyOtp({phone:phoneValue,token,type:"sms"});if(error)throw error;if(reg){const p=window.__pendingSignup||{};user=data.user;await ensureProfile(user,p.display_name,null,{phone:phoneValue,governorate:p.governorate,learning_goal:p.learning_goal});if(p.avatar)await uploadAvatar(p.avatar);window.__pendingSignup=null;await enterApp()}else if(recovery){authView("recovery","new-password",phoneValue)}else{user=data.user;await ensureProfile(user);await enterApp()}}catch(err){say(err.message||"الكود غير صحيح أو انتهت صلاحيته.",true)}finally{btn.disabled=false}};
  return;
 }
 if(stage==="new-password"){
  view.innerHTML='<div class="auth-screen auth-login"><section class="auth-art"><div class="auth-brand">'+logo+'<span>يوسف <b>الجوكر</b></span></div><div class="auth-art-copy"><span class="eyebrow">ACCOUNT RECOVERY</span><h1>ارجع أقوى<br><em>من الأول</em></h1></div></section><section class="auth-form-wrap"><form class="auth-card" id="new-password-form"><h2>تغيير كلمة السر</h2><div class="field"><label>كلمة السر الجديدة</label><input name="password" type="password" minlength="8" autocomplete="new-password" required></div><div class="field"><label>تأكيد كلمة السر</label><input name="confirm" type="password" minlength="8" required></div><button class="btn btn-primary btn-block" type="submit">حفظ كلمة السر</button><div id="auth-message" class="auth-message"></div></form></section></div>';
  $("#new-password-form").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget),p=f.get("password");if(p!==f.get("confirm"))return say("كلمتا السر مش متطابقتين.",true);const btn=e.currentTarget.querySelector('[type="submit"]');btn.disabled=true;try{const {error}=await db.auth.updateUser({password:p});if(error)throw error;user=(await db.auth.getUser()).data.user;await ensureProfile(user);await enterApp()}catch(err){say(err.message,true)}finally{btn.disabled=false}};
  return;
 }
 let fields='';
 if(reg)fields+='<div class="field"><label>الاسم بالكامل</label><input name="display_name" required minlength="2" maxlength="60" autocomplete="name" placeholder="اسمك اللي هيظهر على المنصة"></div>';
 fields+='<div class="field"><label>رقم الموبايل</label><input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" required placeholder="01xxxxxxxxx" value="'+esc(phoneValue)+'"></div>';
 if(reg){
  const gov=["القاهرة","الجيزة","الإسكندرية","القليوبية","الغربية","المنوفية","الدقهلية","الشرقية","البحيرة","كفر الشيخ","دمياط","بورسعيد","الإسماعيلية","السويس","شمال سيناء","جنوب سيناء","الفيوم","بني سويف","المنيا","أسيوط","سوهاج","قنا","الأقصر","أسوان","البحر الأحمر","الوادي الجديد","مطروح"];
  fields+='<div class="field-row"><div class="field"><label>المحافظة</label><select name="governorate" required><option value="">اختر محافظتك</option>'+gov.map(x=>'<option>'+x+'</option>').join("")+'</select></div><div class="field"><label>هدفك من المنصة</label><select name="learning_goal" required><option value="">اختار هدفك</option><option>تعلم البرمجة</option><option>الأمن السيبراني</option><option>الهاكينج الأخلاقي</option><option>تطوير مهاراتي التقنية</option><option>كل المجالات</option></select></div></div>';
  fields+='<div class="field"><label>صورتك الشخصية <span class="optional-label">اختياري</span></label><label class="avatar-upload" for="avatar-file"><span class="avatar-preview" id="avatar-preview">＋</span><span><b>اختار صورة من جهازك</b><small>JPG أو PNG أو WEBP · حتى 5 ميجابايت</small></span><input id="avatar-file" name="avatar" type="file" accept="image/png,image/jpeg,image/webp" hidden></label></div>';
 }
 if(!recovery)fields+='<div class="field"><label>كلمة السر</label><input name="password" type="password" required minlength="8" autocomplete="'+(reg?"new-password":"current-password")+'" placeholder="8 أحرف على الأقل"></div>';
 if(reg)fields+='<div class="field"><label>تأكيد كلمة السر</label><input name="confirm_password" type="password" required minlength="8" autocomplete="new-password" placeholder="اكتب كلمة السر مرة تانية"></div>';
 if(!reg&&!recovery)fields+='<div class="auth-forgot"><button type="button" class="auth-link" id="forgot-password">نسيت كلمة السر؟</button></div>';
 const submit=reg?"إنشاء حساب جديد":recovery?"إرسال كود الاستعادة":"تسجيل الدخول";
 view.innerHTML='<div class="auth-screen '+(reg?"auth-register":"auth-login")+'"><section class="auth-art"><div class="auth-brand">'+logo+'<span>يوسف <b>الجوكر</b></span></div><div class="auth-art-copy"><span class="eyebrow">THE NEXT LEVEL STARTS HERE</span><h1>'+(reg?"ابدأ رحلتك في عالم":"خليك سابق بخطوة في")+'<br><em>التقنية والهاكر</em></h1><p>'+(reg?"اتعلم، جرّب، وخلّي عندك مهارة حقيقية.":"ارجع لمكانك وكمل طريقك في البرمجة والأمن السيبراني.")+'</p></div><div class="auth-art-foot">LEARN · BUILD · BREAK LIMITS</div></section><section class="auth-form-wrap"><form class="auth-card" id="auth-form"><span class="auth-kicker">'+(reg?"CREATE YOUR ACCOUNT":"WELCOME BACK")+'</span><h2>'+(reg?"إنشاء حساب جديد":recovery?"نسيت كلمة السر؟":"تسجيل الدخول")+'</h2><p class="auth-hint">'+(reg?"بيانات بسيطة ونجهزلك مساحة تعلمك.":recovery?"هنبعت كود تحقق على رقم موبايلك.":"سجّل برقم موبايلك وكلمة السر.")+'</p>'+fields+'<button class="btn btn-primary btn-block auth-submit" type="submit">'+submit+'</button><div id="auth-message" class="auth-message"></div><div class="auth-switch"><span>'+(reg?"عندك حساب بالفعل؟":recovery?"افتكرت كلمة السر؟":"لسه معندكش حساب؟")+'</span><button class="auth-link" type="button" id="switch-auth">'+(reg||recovery?"تسجيل الدخول":"إنشاء حساب جديد")+'</button></div><p class="auth-privacy">بياناتك وصورتك بتُستخدم لتجهيز حسابك وتجربة التعلم داخل المنصة.</p></form></section></div>';
 $("#switch-auth").onclick=()=>authView(reg||recovery?"login":"register");
 const avatarInput=$("#avatar-file");if(avatarInput)avatarInput.onchange=()=>{const file=avatarInput.files?.[0];if(!file)return;if(file.size>5242880){avatarInput.value="";return say("حجم الصورة أكبر من 5 ميجابايت.",true)}const reader=new FileReader();reader.onload=()=>{$("#avatar-preview").innerHTML='<img src="'+reader.result+'" alt="معاينة الصورة">'};reader.readAsDataURL(file)};
 const forgot=$("#forgot-password");if(forgot)forgot.onclick=async()=>{const raw=$("#auth-form").elements.phone.value.trim();if(!raw)return say("اكتب رقم الموبايل الأول.",true);const phone=phoneOf(raw);try{const {error}=await db.auth.signInWithOtp({phone,options:{shouldCreateUser:false}});if(error)throw error;authView("recovery","otp",phone)}catch(err){say(err.message||"تعذر إرسال كود الاستعادة.",true)}};
 $("#auth-form").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget),phone=phoneOf(f.get("phone")),btn=e.currentTarget.querySelector('[type="submit"]');if(!/^\+201[0125]\d{8}$/.test(phone))return say("اكتب رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015.",true);if(recovery){btn.disabled=true;try{const {error}=await db.auth.signInWithOtp({phone,options:{shouldCreateUser:false}});if(error)throw error;authView("recovery","otp",phone)}catch(err){say(err.message||"تعذر إرسال كود الاستعادة.",true)}finally{btn.disabled=false}return}const password=String(f.get("password")||"");if(password.length<8)return say("كلمة السر لازم تكون 8 أحرف على الأقل.",true);if(reg&&password!==f.get("confirm_password"))return say("كلمتا السر مش متطابقتين.",true);btn.disabled=true;btn.textContent="جارٍ التحقق...";try{if(reg){const details={display_name:String(f.get("display_name")).trim(),governorate:String(f.get("governorate")),learning_goal:String(f.get("learning_goal")),avatar:avatarInput?.files?.[0]||null};const {data,error}=await db.auth.signUp({phone,password,options:{data:{display_name:details.display_name,governorate:details.governorate,learning_goal:details.learning_goal}}});if(error)throw error;window.__pendingSignup=details;if(data.session){user=data.user;await ensureProfile(user,details.display_name,null,{phone,governorate:details.governorate,learning_goal:details.learning_goal});if(details.avatar)await uploadAvatar(details.avatar);window.__pendingSignup=null;await enterApp()}else authView("register","otp",phone)}else{const {data,error}=await db.auth.signInWithPassword({phone,password});if(error)throw error;user=data.user;await ensureProfile(user);await enterApp()}}catch(err){say(err.message||"حصل خطأ. راجع البيانات وحاول تاني.",true)}finally{btn.disabled=false;btn.textContent=submit}};
}
async function uploadAvatar(file){
 if(!file||!user)return;
 const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg",path=user.id+"/profile-"+Date.now()+"."+ext;
 const {error}=await db.storage.from("avatars").upload(path,file,{upsert:true,contentType:file.type});if(error)throw error;
 const {data}=db.storage.from("avatars").getPublicUrl(path);
 const {error:pe}=await db.from("profiles").update({avatar_url:data.publicUrl,updated_at:new Date().toISOString()}).eq("id",user.id);if(pe)throw pe;
 await ensureProfile(user);
}
async function ensureProfile(u,name,username,extra={}){user=u;const {data,error}=await db.from("profiles").select("*").eq("id",u.id).maybeSingle();if(error)throw error;const details={...extra};if(!data){const {error:e}=await db.from("profiles").upsert({id:u.id,display_name:name||u.user_metadata?.display_name||"متعلم جديد",username:username||u.user_metadata?.username||null,phone:u.phone||details.phone||null,governorate:details.governorate||u.user_metadata?.governorate||null,learning_goal:details.learning_goal||u.user_metadata?.learning_goal||null,locale:"ar",bio:"",role:"student",xp:0,level:1},{onConflict:"id"});if(e)throw e}else if(Object.keys(details).length){const {error:e}=await db.from("profiles").update({...details,updated_at:new Date().toISOString()}).eq("id",u.id);if(e)throw e}const {data:p,error:pe}=await db.from("profiles").select("*").eq("id",u.id).single();if(pe)throw pe;profile=p}
async function loadData(){const jobs=await Promise.all([db.from("academies").select("*").eq("status","published").order("sort_order"),db.from("courses").select("*").eq("status","published").order("created_at",{ascending:false}),db.from("exams").select("*").eq("status","published").order("created_at",{ascending:false}),db.from("labs").select("*").eq("status","published").order("created_at",{ascending:false})]);cache.academies=jobs[0].data||[];cache.courses=jobs[1].data||[];cache.exams=jobs[2].data||[];cache.labs=jobs[3].data||[]}
async function enterApp(){const currentUser=user||(await db.auth.getUser()).data.user;await Promise.all([ensureProfile(currentUser),loadData(),introFinished]);splash?.remove();render()}
function pageHead(){const [t,d]=routeDetails();return [t,d]}
async function render(){if(!user){authView();return}const route=currentRoute(),[title,desc]=pageHead();let body="";
 try{switch(route){
 case"home":body=Pages.homePage(profile,{courses:cache.courses.length,exams:cache.exams.length});break;
 case"academies":body=Pages.academiesPage(cache.academies);break;
 case"courses":body=Pages.coursesPage(cache.courses);break;
 case"labs":body=Pages.labsPage(cache.labs);break;
 case"exams":body=Pages.examsPage(cache.exams);break;
 case"profile":body=Pages.profilePage(user,profile);break;
 case"settings":case"library":body=Pages.genericPage(route);break;
 case"leaderboard":{const {data}=await db.from("profiles").select("id,display_name,xp,level").order("xp",{ascending:false}).limit(25);body=Pages.leaderboardPage(data||[]);break}
 case"notifications":{const {data}=await db.from("notifications").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(40);body=Pages.notificationsPage(data||[]);break}
 case"certificates":{const {data}=await db.from("certificates").select("*").eq("user_id",user.id).order("issued_at",{ascending:false});body=Pages.certificatesPage(data||[]);break}
 case"challenges":{const [{data:competitions},{data:entries}]=await Promise.all([db.from("competitions").select("*").eq("status","published").order("starts_at"),db.from("competition_entries").select("competition_id").eq("user_id",user.id)]);body=Pages.challengesPage(competitions||[],(entries||[]).map(x=>x.competition_id));break}
 case"messages":body=await messagesBody();break;
 default:body=Pages.homePage(profile,{courses:cache.courses.length,exams:cache.exams.length})
 }}catch(e){body=`<div class="empty-state"><strong>تعذر تحميل الصفحة</strong>${esc(e.message)}</div>`}
 view.hidden=false;view.innerHTML=Pages.shell(user,profile,route,body);bindPage(route)}
async function messagesBody(){
 const {data:memberships}=await db.from("conversation_members").select("conversation_id").eq("user_id",user.id);
 const ids=[...new Set((memberships||[]).map(x=>x.conversation_id))];
 let conversations=[],activeId=new URLSearchParams(location.hash.split("?")[1]||"").get("c");
 if(ids.length){
  const [{data:convRows},{data:memberRows}]=await Promise.all([db.from("conversations").select("id,created_at").in("id",ids).order("created_at",{ascending:false}),db.from("conversation_members").select("conversation_id,user_id").in("conversation_id",ids)]);
  const otherIds=[...new Set((memberRows||[]).filter(x=>x.user_id!==user.id).map(x=>x.user_id))];
  const {data:people}=otherIds.length?await db.from("profiles").select("id,display_name,username").in("id",otherIds):{data:[]};
  conversations=(convRows||[]).map(x=>({ ...x,otherName:(people||[]).find(p=>(memberRows||[]).some(m=>m.conversation_id===x.id&&m.user_id===p.id))?.display_name||"محادثة"}));
 }
 if(!activeId&&conversations.length)activeId=conversations[0].id;
 let messages=[];
 if(activeId&&ids.includes(activeId)){
  const {data}=await db.from("messages").select("id,sender_id,body,created_at").eq("conversation_id",activeId).order("created_at");
  messages=(data||[]).map(m=>({...m,mine:m.sender_id===user.id}));
 }
 return Pages.messagesPage(conversations,activeId,messages);
}
function bindPage(route){
 document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.go)));
 document.querySelectorAll("[data-course]").forEach(b=>b.addEventListener("click",()=>openCourse(b.dataset.course)));
 document.querySelectorAll("[data-lesson]").forEach(b=>b.addEventListener("click",()=>openLesson(b.dataset.lesson)));
 document.querySelectorAll("[data-exam]").forEach(b=>b.addEventListener("click",()=>openExam(b.dataset.exam)));
 document.querySelectorAll("[data-complete-lesson]").forEach(b=>b.addEventListener("click",()=>completeLesson(b.dataset.completeLesson)));
 if(route==="labs"){document.querySelectorAll("[data-lab]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-lab]").forEach(x=>x.classList.remove("active"));b.classList.add("active");$("#lab-output").textContent="تم فتح: "+b.textContent+"\n\nاستخدم المحرر لتجربة HTML آمن."});$("#run-lab").onclick=()=>{const code=$("#lab-code").value;const frame=document.createElement("iframe");frame.setAttribute("sandbox","");frame.style.cssText="width:100%;height:180px;border:0;background:white";frame.srcdoc=code;$("#lab-preview").replaceChildren(frame)}}
 if(route==="profile")$("#profile-form").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const {error}=await db.from("profiles").update({display_name:f.get("display_name"),bio:f.get("bio"),updated_at:new Date().toISOString()}).eq("id",user.id);if(error)toast(error.message);else{await ensureProfile(user);toast("تم حفظ بياناتك");render()}};
 if(route==="notifications")document.querySelectorAll("[data-read-notification]").forEach(b=>b.onclick=async()=>{const {error}=await db.from("notifications").update({read_at:new Date().toISOString()}).eq("id",b.dataset.readNotification).eq("user_id",user.id);if(error)toast(error.message);else render()});
 if(route==="challenges")document.querySelectorAll("[data-join-competition]").forEach(b=>b.onclick=async()=>{const {error}=await db.from("competition_entries").insert({competition_id:b.dataset.joinCompetition,user_id:user.id,score:0});if(error)toast(error.message);else{toast("تم تسجيل اشتراكك في التحدي");render()}});
 if(route==="messages"){
  const start=$("#new-conversation");if(start)start.onsubmit=async e=>{e.preventDefault();const username=new FormData(start).get("username");try{const result=await callFunction("messaging",{action:"start",username});location.hash="/messages?c="+result.conversationId}catch(err){toast(err.message)}};
  const send=$("#send-message");if(send)send.onsubmit=async e=>{e.preventDefault();const message=new FormData(send).get("body");try{await callFunction("messaging",{action:"send",conversationId:send.dataset.conversation,message});render()}catch(err){toast(err.message)}};
 }
 if(route==="settings"){const s=$("#signout");if(s)s.onclick=async()=>{await db.auth.signOut();user=null;profile=null;authView()};const l=$("#toggle-language");if(l)l.onclick=()=>toast("إعداد اللغة المتعددة هيتفعّل مع اكتمال ملفات الترجمة.")}
}
async function callFunction(name,payload){const token=(await db.auth.getSession()).data.session.access_token;const res=await fetch(SUPABASE_FUNCTIONS_URL+"/"+name,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token,"apikey":SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify(payload)});const data=await res.json();if(!res.ok)throw new Error(data.error||"تعذر تنفيذ العملية");return data}
async function openCourse(id){const course=cache.courses.find(x=>x.id===id);const {data,error}=await db.from("lessons").select("*").eq("course_id",id).eq("status","published").order("sort_order");if(error){toast(error.message);return}view.innerHTML=Pages.shell(user,profile,"courses",Pages.courseLessons(course,data||[]));bindPage("courses")}
async function openLesson(id){const {data,error}=await db.from("lessons").select("*").eq("id",id).single();if(error){toast(error.message);return}view.innerHTML=Pages.shell(user,profile,"courses",Pages.lessonPage(data));bindPage("courses")}
async function completeLesson(id){if(!id)return;try{const result=await callFunction("learning-progress",{lessonId:id});toast(result.xp_awarded?`تم إتمام الدرس وإضافة ${result.xp_awarded} نقطة خبرة`:"الدرس مكتمل بالفعل");await ensureProfile(user);render()}catch(error){toast(error.message)}}
async function openExam(id){clearInterval(examTimer);const exam=cache.exams.find(x=>x.id===id);if(!exam)return;try{const token=(await db.auth.getSession()).data.session.access_token;const res=await fetch(SUPABASE_FUNCTIONS_URL+"/exam-engine",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token,"apikey":SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify({action:"start",examId:id})});const data=await res.json();if(!res.ok)throw new Error(data.error||"تعذر بدء الاختبار");view.innerHTML=Pages.shell(user,profile,"exams",Pages.examRunner(exam,data.questions));bindExamSubmit(exam,data.questions)}catch(e){toast(e.message)}}
function bindExamSubmit(exam,questions){let left=exam.duration_minutes*60;const clock=$("#exam-clock");const paint=()=>{clock.textContent=String(Math.floor(left/60)).padStart(2,"0")+":"+String(left%60).padStart(2,"0")};paint();examTimer=setInterval(()=>{left--;paint();if(left<=0){clearInterval(examTimer);$("#exam-form")?.requestSubmit()}},1000);$("#exam-form").onsubmit=async e=>{e.preventDefault();clearInterval(examTimer);const fd=new FormData(e.currentTarget),answers={};questions.forEach(q=>answers[q.id]=fd.get("q_"+q.id));const token=(await db.auth.getSession()).data.session.access_token;try{const res=await fetch(SUPABASE_FUNCTIONS_URL+"/exam-engine",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},body:JSON.stringify({action:"submit",examId:exam.id,answers})});const result=await res.json();if(!res.ok)throw new Error(result.error||"تعذر تسليم الاختبار");await ensureProfile(user);view.innerHTML=Pages.shell(user,profile,"exams",Pages.resultPage(result));bindPage("exams")}catch(err){toast(err.message)}}}
window.addEventListener("hashchange",()=>{clearInterval(examTimer);render()});
(async()=>{try{const {data:{session}}=await db.auth.getSession();if(session){user=session.user;await enterApp()}else{await introFinished;splash?.remove();authView("login")}}catch(error){await introFinished;splash?.remove();authView("login");toast("تعذر استعادة الجلسة. سجّل الدخول من جديد.")}})();
