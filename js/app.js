import { db, SUPABASE_FUNCTIONS_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase.js";
import { currentRoute, navigate, routeDetails } from "./router.js";
import * as Pages from "./pages.js";
const $=s=>document.querySelector(s), view=$("#view"), splash=$("#splash"), splashStartedAt=Date.now();
const introFinished=new Promise(resolve=>setTimeout(resolve,5000));
const splashClock=setInterval(()=>{
 const left=Math.max(0,Math.ceil((5000-(Date.now()-splashStartedAt))/1000));
 const counter=document.querySelector("#splash-count");
 if(counter)counter.textContent=String(left).padStart(2,"0");
 if(left===0)clearInterval(splashClock);
},100);
let user=null,profile=null,cache={courses:[],academies:[],levels:[],lessons:[],exams:[],labs:[],completed:0},examTimer=null;
const toast=msg=>{const el=document.createElement("div");el.className="toast";el.textContent=msg;$("#toast-root").append(el);setTimeout(()=>el.remove(),3600)};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function authView(mode="login",stage="form",phoneValue=""){
 const reg=mode==="register";
 const phoneOf=value=>{
  let digits=String(value||"").replace(/\D/g,"");
  if(digits.startsWith("00"))digits=digits.slice(2);
  if(digits.startsWith("0"))digits="20"+digits.slice(1);
  if(!digits.startsWith("20"))digits="20"+digits;
  return /^201[0125]\d{8}$/.test(digits)?"+"+digits:null;
 };
 const logo='<img class="brand-logo-img" src="./assets/yousef-joaker-mark.svg" alt="شعار يوسف الجوكر">';
 const say=(message,bad=false)=>{const node=$("#auth-message");if(node){node.textContent=message;node.className="auth-message "+(bad?"is-error":"is-success")}};
 const requestAuth=async(action,payload)=>{
  const response=await fetch(SUPABASE_FUNCTIONS_URL+"/phone-password-auth",{
   method:"POST",
   headers:{"Content-Type":"application/json","apikey":SUPABASE_PUBLISHABLE_KEY},
   body:JSON.stringify({action,...payload})
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||"تعذر تنفيذ عملية الحساب.");
  const {error}=await db.auth.setSession(result.session);
  if(error)throw error;
  return (await db.auth.getUser()).data.user;
 };
 view.hidden=false;
 const gov=["القاهرة","الجيزة","الإسكندرية","القليوبية","الغربية","المنوفية","الدقهلية","الشرقية","البحيرة","كفر الشيخ","دمياط","بورسعيد","الإسماعيلية","السويس","شمال سيناء","جنوب سيناء","الفيوم","بني سويف","المنيا","أسيوط","سوهاج","قنا","الأقصر","أسوان","البحر الأحمر","الوادي الجديد","مطروح"];
 let fields="";
 if(reg){
  fields+='<div class="field"><label>الاسم بالكامل</label><input name="display_name" required minlength="2" maxlength="60" autocomplete="name" placeholder="اكتب اسمك اللي هيظهر على المنصة"></div>';
 }
 fields+='<div class="field"><label>رقم الموبايل المصري</label><input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" required placeholder="01xxxxxxxxx" value="'+esc(phoneValue)+'"><small class="field-note">رقم الموبايل هيكون اسم الدخول لحسابك، من غير رسائل أو أكواد تحقق.</small></div>';
 if(reg){
  fields+='<div class="field-row auth-field-grid"><div class="field"><label>المحافظة</label><select name="governorate" required><option value="">اختار محافظتك</option>'+gov.map(x=>'<option>'+x+'</option>').join("")+'</select></div><div class="field"><label>مستواك الحالي</label><select name="learning_level" required><option value="">اختار مستواك</option><option value="beginner">مبتدئ — لسه ببدأ</option><option value="intermediate">متوسط — عندي أساسيات</option><option value="advanced">متقدم — عندي خبرة</option></select></div></div>';
  fields+='<div class="field"><label>مجال التعلم الأساسي</label><select name="learning_track" required><option value="">اختار المجال الأقرب ليك</option><option value="programming">البرمجة وتطوير المواقع والتطبيقات</option><option value="cybersecurity">الأمن السيبراني وحماية الأنظمة</option><option value="ethical-pentesting">اختبار الاختراق الأخلاقي</option><option value="networking">الشبكات وحماية البيانات</option><option value="artificial-intelligence">الذكاء الاصطناعي والتقنيات الحديثة</option><option value="all">عايز أتعلم كل المجالات</option></select></div>';
  fields+='<div class="field"><label>هدفك من المنصة</label><select name="learning_goal" required><option value="">اختار هدفك</option><option value="start-from-zero">أبدأ من الصفر وأبني أساس قوي</option><option value="practical-projects">أنفذ مشاريع وتطبيقات عملية</option><option value="develop-skills">أطور مهاراتي وأحل تحديات</option><option value="career-ready">أجهز نفسي لسوق العمل</option><option value="explore-fields">أستكشف المجالات وأحدد تخصصي</option></select></div>';
  fields+='<div class="field"><label>صورتك الشخصية <span class="optional-label">اختياري</span></label><label class="avatar-upload" for="avatar-file"><span class="avatar-preview" id="avatar-preview">＋</span><span><b>اختار صورة من جهازك</b><small>JPG أو PNG أو WEBP · حتى 5 ميجابايت</small></span><input id="avatar-file" name="avatar" type="file" accept="image/png,image/jpeg,image/webp" hidden></label></div>';
 }
 fields+='<div class="field"><label>كلمة السر</label><input name="password" type="password" required minlength="8" maxlength="128" autocomplete="'+(reg?"new-password":"current-password")+'" placeholder="8 أحرف على الأقل"></div>';
 if(reg)fields+='<div class="field"><label>تأكيد كلمة السر</label><input name="confirm_password" type="password" required minlength="8" maxlength="128" autocomplete="new-password" placeholder="اكتب كلمة السر مرة تانية"></div>';
 const submit=reg?"إنشاء حسابك والبدء":"تسجيل الدخول";
 view.innerHTML='<div class="auth-screen '+(reg?"auth-register":"auth-login")+'"><section class="auth-art"><div class="auth-brand">'+logo+'<span>يوسف <b>الجوكر</b><small>CYBER · CODE · CREATE</small></span></div><div class="auth-art-copy"><span class="eyebrow">'+(reg?"YOUR JOURNEY STARTS NOW":"WELCOME BACK TO THE ARENA")+'</span><h1>'+(reg?"ابدأ رحلتك<br>وابنِ مستقبلك":"رجعت لمكانك<br>كمل طريقك")+'<br><em>في عالم التقنية</em></h1><p>'+(reg?"تعلم البرمجة والأمن السيبراني واختبار الاختراق الأخلاقي بخطوات عملية ومسار واضح.":"مساحتك للتعلم والتجربة وبناء مهارات تقنية حقيقية.")+'</p></div><div class="auth-art-foot">LEARN · BUILD · PROTECT</div></section><section class="auth-form-wrap"><form class="auth-card" id="auth-form"><div class="auth-card-top"><span class="auth-kicker">'+(reg?"CREATE YOUR ACCOUNT":"YOUR ACCOUNT")+'</span><span class="auth-secure-mark">● دخول آمن</span></div><h2>'+(reg?"أنشئ حسابك":"أهلاً بعودتك")+'</h2><p class="auth-hint">'+(reg?"جهّز حسابك في دقيقة، وحدد المجال اللي حابب تبدأ منه.":"اكتب رقم موبايلك وكلمة السر للمتابعة.")+'</p>'+fields+'<button class="btn btn-primary btn-block auth-submit" type="submit">'+submit+'</button><div id="auth-message" class="auth-message" role="status" aria-live="polite"></div><div class="auth-switch"><span>'+(reg?"عندك حساب بالفعل؟":"أول مرة هنا؟")+'</span><button class="auth-link" type="button" id="switch-auth">'+(reg?"تسجيل الدخول":"إنشاء حساب جديد")+'</button></div><p class="auth-privacy">رقم الموبايل اسم دخول فقط، ولا نتحقق من ملكيته لأننا لا نرسل أكوادًا. استخدم رقمك أنت، واحتفظ بكلمة السر؛ استعادة الحساب تتم عبر إدارة المنصة.</p></form></section></div>';
 $("#switch-auth").onclick=()=>authView(reg?"login":"register");
 const avatarInput=$("#avatar-file");
 if(avatarInput)avatarInput.onchange=()=>{
  const file=avatarInput.files?.[0];if(!file)return;
  if(file.size>5242880){avatarInput.value="";return say("حجم الصورة أكبر من 5 ميجابايت.",true)}
  const reader=new FileReader();reader.onload=()=>$("#avatar-preview").innerHTML='<img src="'+reader.result+'" alt="معاينة الصورة">';reader.readAsDataURL(file);
 };
 const forgot=document.createElement("button");
 forgot.type="button";forgot.className="auth-link auth-forgot-link";forgot.textContent="نسيت كلمة السر؟";
 forgot.onclick=()=>say("لا نستخدم رسائل SMS أو البريد لاستعادة الحساب. تواصل مع إدارة المنصة لاستعادة الوصول بعد التحقق من ملكية الحساب.",true);
 if(!reg){const switchNode=$("#switch-auth");switchNode?.parentElement?.before(forgot)}
 $("#auth-form").onsubmit=async e=>{
  e.preventDefault();
  const form=e.currentTarget,fd=new FormData(form),raw=String(fd.get("phone")||""),phone=phoneOf(raw),password=String(fd.get("password")||""),button=form.querySelector('[type="submit"]');
  if(!phone)return say("اكتب رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015.",true);
  if(password.length<8)return say("كلمة السر لازم تكون 8 أحرف على الأقل.",true);
  if(reg&&password!==fd.get("confirm_password"))return say("كلمتا السر مش متطابقتين.",true);
  button.disabled=true;button.textContent=reg?"جارٍ تجهيز حسابك...":"جارٍ تسجيل الدخول...";
  try{
   if(reg){
    const details={
     display_name:String(fd.get("display_name")||"").trim(),
     governorate:String(fd.get("governorate")||""),
     learning_goal:String(fd.get("learning_goal")||""),
     learning_track:String(fd.get("learning_track")||""),
     learning_level:String(fd.get("learning_level")||""),
     avatar:avatarInput?.files?.[0]||null
    };
    user=await requestAuth("signup",{phone,password,display_name:details.display_name});
    await ensureProfile(user,details.display_name,null,{phone_e164:phone,governorate:details.governorate,learning_goal:details.learning_goal,learning_track:details.learning_track,learning_level:details.learning_level});
    if(details.avatar)await uploadAvatar(details.avatar);
    await enterApp();
   }else{
    user=await requestAuth("login",{phone,password});
    await ensureProfile(user,null,null,{phone_e164:phone});
    await enterApp();
   }
  }catch(error){say(error.message||"حصل خطأ. راجع البيانات وحاول تاني.",true)}
  finally{button.disabled=false;button.textContent=submit}
 };
}
async function uploadProfileImage(file,column,prefix){
 if(!file||!user)return;
 if(file.size>5*1024*1024)throw new Error("حجم الصورة يجب ألا يتجاوز 5 ميجابايت.");
 const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
 const path=user.id+"/"+prefix+"-"+Date.now()+"."+ext;
 const {error}=await db.storage.from("avatars").upload(path,file,{upsert:true,contentType:file.type});
 if(error)throw error;
 const {data}=db.storage.from("avatars").getPublicUrl(path);
 const {error:pe}=await db.from("profiles").update({[column]:data.publicUrl,updated_at:new Date().toISOString()}).eq("id",user.id);
 if(pe)throw pe;
}
async function uploadAvatar(file){await uploadProfileImage(file,"avatar_url","profile");await ensureProfile(user)}
async function ensureProfile(u,name,username,extra={}){user=u;const {data,error}=await db.from("profiles").select("*").eq("id",u.id).maybeSingle();if(error)throw error;const details={...extra};delete details.phone;delete details.phone_e164;if(!data){const {error:e}=await db.from("profiles").upsert({id:u.id,display_name:name||u.user_metadata?.display_name||"متعلم جديد",username:username||u.user_metadata?.username||null,governorate:details.governorate||u.user_metadata?.governorate||null,learning_goal:details.learning_goal||u.user_metadata?.learning_goal||null,learning_track:details.learning_track||u.user_metadata?.learning_track||null,learning_level:details.learning_level||u.user_metadata?.learning_level||null,locale:"ar" ,bio:""},{onConflict:"id"});if(e)throw e}else if(Object.keys(details).length){const {error:e}=await db.from("profiles").update({...details,updated_at:new Date().toISOString()}).eq("id",u.id);if(e)throw e}const {data:p,error:pe}=await db.from("profiles").select("*").eq("id",u.id).single();if(pe)throw pe;profile=p}
async function loadData(){
 const jobs=await Promise.all([
  db.from("academies").select("*").order("sort_order"),
  db.from("academy_levels").select("*").order("level_number"),
  db.from("courses").select("*").order("created_at",{ascending:false}),
  db.from("lessons").select("id,status"),
  db.from("lesson_progress").select("id,lesson_id,completed").eq("user_id",user.id),
  db.from("exams").select("*").order("created_at",{ascending:false}),
  db.from("labs").select("*").order("created_at",{ascending:false})
 ]);
 cache.academies=jobs[0].data||[];cache.levels=jobs[1].data||[];cache.courses=jobs[2].data||[];
 cache.lessons=jobs[3].data||[];cache.progress=jobs[4].data||[];cache.completed=cache.progress.filter(x=>x.completed).length;
 cache.exams=jobs[5].data||[];cache.labs=jobs[6].data||[];
}
async function enterApp(){const currentUser=user||(await db.auth.getUser()).data.user;if(!currentUser)throw new Error("مفيش جلسة دخول نشطة.");user=currentUser;await ensureProfile(currentUser);await loadData();splash?.remove();render()}
function pageHead(){const [t,d]=routeDetails();return [t,d]}
async function render(){
 if(!user){authView();return}
 const route=currentRoute();let body="";
 try{
  switch(route){
   case"home":body=Pages.homePage(profile,{academies:cache.academies.filter(x=>x.status==="published"),levels:cache.levels,courses:cache.courses.filter(x=>x.status==="published"),lessons:cache.lessons.filter(x=>x.status==="published").length,completed:cache.completed});break;
   case"academies":{
    const publishedCourses=cache.courses.filter(x=>x.status==="published");
    const {data:allLessons}=await db.from("lessons").select("id,course_id,status");
    const lessonRows=allLessons||[];
    const courseMap={};cache.levels.forEach(l=>courseMap[l.id]=publishedCourses.filter(c=>c.level_id===l.id).flatMap(c=>lessonRows.filter(x=>x.course_id===c.id).map(x=>x.id)));
    window.__academyLessonMap=courseMap;
    body=Pages.academiesPage(cache.academies.filter(x=>x.status==="published"),cache.levels,cache.courses,cache.progress||[]);break;
   }
   case"level":{
    const levelId=new URLSearchParams(location.hash.split("?")[1]||"").get("id");
    const selected=cache.levels.find(x=>x.id===levelId);
    if(!selected){body=Pages.lockedPage();break}
    const units=cache.courses.filter(x=>x.level_id===selected.id);
    const [{data:lessonRows},{data:allPublishedCourses},{data:unitExams},{data:attemptRows}]=await Promise.all([
     db.from("lessons").select("id,course_id,status").eq("status","published"),
     db.from("courses").select("id,level_id,status"),
     db.from("exams").select("id,course_id,level_id,exam_scope,status,pass_percent").eq("status","published"),
     db.from("exam_attempts").select("exam_id,score,max_score,submitted_at").eq("user_id",user.id)
    ]);
    window.__academyLessons=lessonRows||[];window.__academyCourses=allPublishedCourses||[];
    const previous=cache.levels.find(x=>x.academy_id===selected.academy_id&&x.level_number===selected.level_number-1);
    const prevCourses=(allPublishedCourses||[]).filter(x=>x.level_id===previous?.id);
    const prevLessons=(lessonRows||[]).filter(x=>prevCourses.some(c=>c.id===x.course_id));
    const done=new Set((cache.progress||[]).filter(x=>x.completed).map(x=>x.lesson_id));
    const previousFinal=(unitExams||[]).find(e=>e.level_id===previous?.id&&e.exam_scope==="final");
    const previousFinalPassed=selected.level_number===1||(previousFinal&&(attemptRows||[]).some(a=>a.exam_id===previousFinal.id&&a.submitted_at&&Number(a.max_score)>0&&(Number(a.score)/Number(a.max_score))*100>=previousFinal.pass_percent));
    const prevComplete=selected.level_number===1||(prevLessons.length>0&&prevLessons.every(x=>done.has(x.id))&&previousFinalPassed);
    const ordered=[...units].sort((a,b)=>a.unit_order-b.unit_order);
    const firstUnitOrder=ordered.length?ordered[0].unit_order:1;
    const unitUnlocks={};
    ordered.forEach(unit=>{
     if(unit.unit_order===firstUnitOrder){unitUnlocks[unit.id]=true;return;}
     const previousOrder=ordered.filter(x=>x.unit_order<unit.unit_order).reduce((max,x)=>Math.max(max,x.unit_order),-1);
     const candidates=ordered.filter(x=>x.unit_order===previousOrder).sort((a,b)=>(a.status==="published"?1:0)-(b.status==="published"?1:0));
     const prior=candidates[candidates.length-1];
     const priorLessons=(lessonRows||[]).filter(x=>x.course_id===prior?.id);
     const priorExam=(unitExams||[]).find(e=>e.course_id===prior?.id&&e.exam_scope==="unit");
     const lessonsPassed=priorLessons.length>0&&priorLessons.every(x=>done.has(x.id));
     const examPassed=priorExam&&(attemptRows||[]).some(a=>a.exam_id===priorExam.id&&a.submitted_at&&Number(a.max_score)>0&&(Number(a.score)/Number(a.max_score))*100>=priorExam.pass_percent);
     unitUnlocks[unit.id]=Boolean(lessonsPassed&&examPassed);
    });
    body=Pages.levelPage(prevComplete?selected:{...selected,_locked:true},units,cache.levels,cache.progress||[],lessonRows||[],unitUnlocks);
    break;
   }
   case"courses":{const levelId=new URLSearchParams(location.hash.split("?")[1]||"").get("level");const selectedLevel=cache.levels.find(x=>x.id===levelId)||null;const rows=cache.courses.filter(x=>x.status==="published"&&(!levelId||x.level_id===levelId));body=Pages.coursesPage(rows,selectedLevel);break;}
   case"labs":body=Pages.labsPage(cache.labs.filter(x=>x.status==="published"));break;
   case"exams":body=Pages.examsPage(cache.exams.filter(x=>x.status==="published"));break;
   case"profile":body=Pages.profilePage(user,profile);break;
   case"admin":body=profile?.role==="admin"?Pages.adminPage(cache.academies,cache.levels,cache.courses,cache.exams,cache.lessons,cache.labs):Pages.lockedPage("admin",99);break;
   case"settings":case"library":body=Pages.genericPage(route);break;
   case"leaderboard":{const {data}=await db.from("profiles").select("id,display_name,avatar_url,xp,level").order("xp",{ascending:false}).limit(25);body=Pages.leaderboardPage(data||[]);break}
   case"notifications":{const {data}=await db.from("notifications").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(40);body=Pages.notificationsPage(data||[]);break}
   case"certificates":{const {data}=await db.from("certificates").select("*").eq("user_id",user.id).order("issued_at",{ascending:false});body=Pages.certificatesPage(data||[]);break}
   case"challenges":{const [{data:competitions},{data:entries}]=await Promise.all([db.from("competitions").select("*").eq("status","published").order("starts_at"),db.from("competition_entries").select("competition_id").eq("user_id",user.id)]);body=Pages.challengesPage(competitions||[],(entries||[]).map(x=>x.competition_id));break}
   case"messages":body=await messagesBody();break;
   default:body=Pages.homePage(profile,{academies:cache.academies.filter(x=>x.status==="published"),levels:cache.levels,courses:cache.courses.filter(x=>x.status==="published"),lessons:cache.lessons.length,completed:cache.completed});
  }
 }catch(e){body='<div class="empty-state"><strong>تعذر تحميل الصفحة</strong>'+esc(e.message)+'</div>'}
 const {count}=await db.from("notifications").select("id",{count:"exact",head:true}).eq("user_id",user.id).is("read_at",null);
 view.hidden=false;view.innerHTML=Pages.shell(user,profile,route,body,count||0);bindPage(route)
}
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
 if(route==="profile"){
 const form=$("#profile-form");
 if(form)form.onsubmit=async e=>{
  e.preventDefault();const f=new FormData(form);
  const updates={display_name:f.get("display_name"),bio:f.get("bio"),learning_track:f.get("learning_track")||null,governorate:f.get("governorate")||null,updated_at:new Date().toISOString()};
  const {error}=await db.from("profiles").update(updates).eq("id",user.id);
  if(error){toast(error.message);return}
  try{const avatar=$("#profile-avatar-file")?.files?.[0],cover=$("#profile-cover-file")?.files?.[0];if(avatar)await uploadProfileImage(avatar,"avatar_url","profile");if(cover)await uploadProfileImage(cover,"cover_url","cover");await ensureProfile(user);toast("تم تحديث ملفك الشخصي");render()}catch(err){toast(err.message)}
 };
}
if(route==="admin"&&profile?.role==="admin"){
 const uploadMedia=async(file,folder)=>{
  if(!file||!file.name)return null;
  if(file.size>10*1024*1024)throw new Error("الصورة أكبر من 10 ميجابايت.");
  const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
  const path=folder+"/"+user.id+"/"+Date.now()+"-"+Math.random().toString(36).slice(2)+"."+ext;
  const {error}=await db.storage.from("academy-media").upload(path,file,{upsert:true,contentType:file.type});
  if(error)throw error;
  return db.storage.from("academy-media").getPublicUrl(path).data.publicUrl;
 };
 const bindCreate=async(id,build,success)=>{
  const form=$("#"+id);if(!form)return;
  form.onsubmit=async e=>{
   e.preventDefault();const fd=new FormData(form),button=form.querySelector("button[type=submit],button");
   if(button){button.disabled=true;button.textContent="جارٍ الحفظ..."}
   try{const row=await build(fd);const {error}=await db.from(row.table).insert(row.data);if(error)throw error;toast(success);await loadData();render()}
   catch(err){toast(err.message||"تعذر الحفظ")}
   finally{if(button){button.disabled=false;button.textContent=button.dataset.label||"حفظ"}}
  };
 };
 const academyForm=$("#academy-create-form");
 if(academyForm)academyForm.onsubmit=async e=>{
  e.preventDefault();const fd=new FormData(academyForm),button=academyForm.querySelector("button");
  button.disabled=true;button.textContent="جارٍ إنشاء الأكاديمية والمستويات...";
  try{
   const cover=await uploadMedia(fd.get("cover"),"academies")||String(fd.get("cover_url")||"").trim()||null;
   const title=String(fd.get("title_ar")||"").trim();
   const {error}=await db.from("academies").insert({slug:"academy-"+Date.now(),title_ar:title,title_en:title,description_ar:String(fd.get("description_ar")||""),description_en:"",cover_url:cover,sort_order:cache.academies.length+1,status:fd.get("status"),required_level:1});
   if(error)throw error;
   toast("تم إنشاء الأكاديمية وتجهيز 100 مستوى كمسودات");
   await loadData();render();
  }catch(err){toast(err.message||"تعذر إنشاء الأكاديمية")}
  finally{button.disabled=false;button.textContent="إنشاء الأكاديمية + 100 مستوى"}
 };
 bindCreate("level-create-form",async fd=>{
  const cover=await uploadMedia(fd.get("cover"),"levels")||String(fd.get("cover_url")||"").trim()||null;
  return {table:"academy_levels",data:{academy_id:fd.get("academy_id"),level_number:Number(fd.get("level_number")),title_ar:String(fd.get("title_ar")||"").trim(),description_ar:String(fd.get("description_ar")||""),cover_url:cover,status:fd.get("status"),sort_order:Number(fd.get("level_number"))}};
 },"تم حفظ المستوى");
 bindCreate("course-create-form",async fd=>{
  const parent=cache.levels.find(x=>x.id===fd.get("level_id"));if(!parent)throw new Error("اختار مستوى صحيحًا.");
  const cover=await uploadMedia(fd.get("cover"),"courses")||null;
  const title=String(fd.get("title_ar")||"").trim();
  return {table:"courses",data:{academy_id:parent.academy_id,level_id:parent.id,slug:"course-"+Date.now(),title_ar:title,title_en:title,description_ar:String(fd.get("description_ar")||""),description_en:"",cover_url:cover,difficulty:fd.get("difficulty"),estimated_minutes:Number(fd.get("estimated_minutes")||60),status:fd.get("status"),required_level:1}};
 },"تم حفظ الوحدة التعليمية");
 bindCreate("lesson-create-form",async fd=>{
  const title=String(fd.get("title_ar")||"").trim();
  return {table:"lessons",data:{course_id:fd.get("course_id"),title_ar:title,title_en:title,body_ar:String(fd.get("body_ar")||""),body_en:"",video_url:String(fd.get("video_url")||"").trim()||null,duration_seconds:Number(fd.get("duration_seconds")||0),status:fd.get("status"),sort_order:0,required_level:1}};
 },"تم حفظ الدرس");
 bindCreate("exam-create-form",async fd=>{
  const title=String(fd.get("title_ar")||"").trim();
  return {table:"exams",data:{course_id:fd.get("course_id")||null,title_ar:title,title_en:title,description_ar:String(fd.get("description_ar")||""),description_en:"",duration_minutes:Number(fd.get("duration_minutes")||30),pass_percent:Number(fd.get("pass_percent")||60),status:fd.get("status"),required_level:1}};
 },"تم حفظ الامتحان");
 bindCreate("lab-create-form",async fd=>{
  const title=String(fd.get("title_ar")||"").trim();
  return {table:"labs",data:{slug:"lab-"+Date.now(),title_ar:title,title_en:title,description_ar:String(fd.get("description_ar")||""),description_en:"",lab_type:fd.get("lab_type"),config:{},status:fd.get("status"),required_level:1}};
 },"تم حفظ المعمل التدريبي");
 bindCreate("question-create-form",async fd=>{
  const options=["a","b","c","d"].map(k=>({value:k.toUpperCase(),label:String(fd.get(k)||"")}));
  return {table:"exam_questions",data:{exam_id:fd.get("exam_id"),question_ar:String(fd.get("question_ar")||""),question_en:"",options,answer_key:fd.get("answer_key"),explanation_ar:String(fd.get("explanation_ar")||""),explanation_en:"",points:1,sort_order:0}};
 },"تمت إضافة السؤال لبنك الامتحان");
 bindCreate("lesson-section-form",async fd=>({table:"lesson_sections",data:{lesson_id:fd.get("lesson_id"),section_type:fd.get("section_type"),title_ar:String(fd.get("title_ar")||"").trim(),body_ar:String(fd.get("body_ar")||""),section_order:Number(fd.get("section_order")||0)}}),"تمت إضافة صفحة الشرح");
 bindCreate("lesson-question-form",async fd=>({table:"lesson_question_bank",data:{lesson_id:fd.get("lesson_id"),difficulty:fd.get("difficulty"),question_ar:String(fd.get("question_ar")||""),options:["a","b","c","d"].map(k=>({value:k.toUpperCase(),label:String(fd.get(k)||"")})),answer_key:fd.get("answer_key"),explanation_ar:String(fd.get("explanation_ar")||""),sort_order:0}}),"تمت إضافة سؤال التدريب");
 bindCreate("lab-step-form",async fd=>({table:"lab_steps",data:{lab_id:fd.get("lab_id"),title_ar:String(fd.get("title_ar")||""),instructions_ar:String(fd.get("instructions_ar")||""),starter_code:String(fd.get("starter_code")||""),expected_result_ar:String(fd.get("expected_result_ar")||""),step_order:Number(fd.get("step_order")||0)}}),"تمت إضافة خطوة المعمل");
}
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
async function openLesson(id){const [{data:lesson,error},{data:sections},{data:materials},{data:questions}]=await Promise.all([db.from("lessons").select("*").eq("id",id).single(),db.from("lesson_sections").select("*").eq("lesson_id",id).order("section_order"),db.from("lesson_materials").select("*").eq("lesson_id",id).order("sort_order"),db.from("lesson_question_bank").select("*").eq("lesson_id",id).order("sort_order")]);if(error){toast(error.message);return}view.innerHTML=Pages.shell(user,profile,"courses",Pages.lessonPage(lesson,sections||[],materials||[],questions||[]));bindPage("courses")}
async function completeLesson(id){if(!id)return;try{const result=await callFunction("learning-progress",{lessonId:id});toast(result.xp_awarded?`تم إتمام الدرس وإضافة ${result.xp_awarded} نقطة خبرة`:"الدرس مكتمل بالفعل");await ensureProfile(user);render()}catch(error){toast(error.message)}}
async function openExam(id){clearInterval(examTimer);const exam=cache.exams.find(x=>x.id===id);if(!exam)return;try{const token=(await db.auth.getSession()).data.session.access_token;const res=await fetch(SUPABASE_FUNCTIONS_URL+"/exam-engine",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token,"apikey":SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify({action:"start",examId:id})});const data=await res.json();if(!res.ok)throw new Error(data.error||"تعذر بدء الاختبار");view.innerHTML=Pages.shell(user,profile,"exams",Pages.examRunner(exam,data.questions));bindExamSubmit(exam,data.questions)}catch(e){toast(e.message)}}
function bindExamSubmit(exam,questions){let left=exam.duration_minutes*60;const clock=$("#exam-clock");const paint=()=>{clock.textContent=String(Math.floor(left/60)).padStart(2,"0")+":"+String(left%60).padStart(2,"0")};paint();examTimer=setInterval(()=>{left--;paint();if(left<=0){clearInterval(examTimer);$("#exam-form")?.requestSubmit()}},1000);$("#exam-form").onsubmit=async e=>{e.preventDefault();clearInterval(examTimer);const fd=new FormData(e.currentTarget),answers={};questions.forEach(q=>answers[q.id]=fd.get("q_"+q.id));const token=(await db.auth.getSession()).data.session.access_token;try{const res=await fetch(SUPABASE_FUNCTIONS_URL+"/exam-engine",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},body:JSON.stringify({action:"submit",examId:exam.id,answers})});const result=await res.json();if(!res.ok)throw new Error(result.error||"تعذر تسليم الاختبار");await ensureProfile(user);view.innerHTML=Pages.shell(user,profile,"exams",Pages.resultPage(result));bindPage("exams")}catch(err){toast(err.message)}}}
window.addEventListener("hashchange",()=>{clearInterval(examTimer);render()});
(async()=>{
 await introFinished;
 splash?.remove();
 view.hidden=false;
 view.innerHTML=`<section class="auth-screen"><div class="auth-card" role="status" aria-live="polite"><h2>بنجهّز مساحتك التعليمية</h2><p class="auth-hint">جاري استعادة حسابك وتحميل بياناتك...</p><div class="splash-loader" aria-label="جاري التحميل"><svg viewBox="0 0 72 72"><circle class="loader-track" cx="36" cy="36" r="30"></circle><circle class="loader-progress" cx="36" cy="36" r="30"></circle></svg></div></div></section>`;
 try{
  const {data:{session},error}=await db.auth.getSession();
  if(error)throw error;
  if(session){user=session.user;await enterApp()}
  else authView("login");
 }catch(error){
  authView("login");
  toast("تعذر استعادة الجلسة: "+(error.message||"سجّل الدخول من جديد."));
 }
})();
