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
function authView(mode="login"){
 const reg=mode==="register";
 view.hidden=false;view.innerHTML=`<div class="auth-screen ${reg?"auth-register":"auth-login"}"><section class="auth-art ${reg?"register-art":""}"><div class="logo"><span class="brand-mark">YE</span><span>YOUSEF <b style="color:var(--gold)">ELGORF</b></span></div><div><span class="eyebrow">YOUR NEXT CHAPTER</span><h1>${reg?"ابدأ من هنا.":"خلّي عندك أثر."}<br><span style="color:var(--gold)">تعلّم التقنية. واصنع المستقبل.</span></h1><p>${reg?"أنشئ حسابك وافتح طريقك إلى البرمجة والأمن السيبراني والتقنية.":"ارجع لمسارك، وتابع تعلمك وإنجازاتك من مكان واحد."}</p></div><small class="muted">LEARN · BUILD · PROVE</small></section><section class="auth-form-wrap"><form class="auth-card" id="auth-form"><span class="eyebrow">${reg?"CREATE YOUR ACCOUNT":"WELCOME BACK"}</span><h2>${reg?"إنشاء حساب جديد":"تسجيل الدخول"}</h2><p class="muted" style="font-size:12px">${reg?"بياناتك هتكون مرتبطة بتقدمك ونتائجك.":"ادخل لحسابك لمتابعة التعلم والاختبارات."}</p>${reg?`<div class="field"><label>الاسم الكامل</label><input name="display_name" required minlength="2" maxlength="60" placeholder="اكتب اسمك"></div><div class="field"><label>اسم المستخدم</label><input name="username" required minlength="3" maxlength="24" pattern="[A-Za-z0-9_]+" placeholder="username"></div>`:""}<div class="field"><label>البريد الإلكتروني</label><input type="email" name="email" required autocomplete="email" placeholder="name@example.com"></div><div class="field"><label>كلمة المرور</label><input type="password" name="password" required minlength="8" autocomplete="${reg?"new-password":"current-password"}" placeholder="8 أحرف على الأقل"></div><button class="btn btn-primary btn-block" type="submit">${reg?"إنشاء الحساب":"دخول إلى المنصة"}</button><div class="auth-switch"><span>${reg?"عندك حساب بالفعل؟":"لسه معندكش حساب؟"}</span><button class="text-button" type="button" id="switch-auth">${reg?"تسجيل الدخول":"إنشاء حساب"}</button></div><div id="auth-message" class="muted" style="font-size:12px;margin-top:12px"></div></form></section></div>`;
 $("#switch-auth").onclick=()=>authView(reg?"login":"register");
 $("#auth-form").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget),email=f.get("email").trim(),password=f.get("password"),msg=$("#auth-message"),btn=e.currentTarget.querySelector("button[type=submit]");btn.disabled=true;btn.textContent="جارٍ التحقق...";
 try{if(reg){const username=f.get("username").toLowerCase();const {data,error}=await db.auth.signUp({email,password,options:{data:{display_name:f.get("display_name"),username},emailRedirectTo:"https://yousef-elgorf-tech.vercel.app"}});if(error)throw error;if(data.session){await ensureProfile(data.user,f.get("display_name"),username);await enterApp()}else{msg.textContent="تم إنشاء الحساب. راجع بريدك الإلكتروني لتأكيده، ثم سجّل الدخول."}}else{const {data,error}=await db.auth.signInWithPassword({email,password});if(error)throw error;user=data.user;await ensureProfile(user);await enterApp()}}catch(err){msg.textContent=err.message||"حصل خطأ. حاول مرة أخرى."}finally{btn.disabled=false;btn.textContent=reg?"إنشاء الحساب":"دخول إلى المنصة"}};
}
async function ensureProfile(u,name,username){user=u;const {data,error}=await db.from("profiles").select("*").eq("id",u.id).maybeSingle();if(error)throw error;if(!data){const {error:e}=await db.from("profiles").upsert({id:u.id,display_name:name||u.user_metadata?.display_name||"متعلم جديد",username:username||u.user_metadata?.username||null,locale:"ar",bio:"",role:"student",xp:0,level:1},{onConflict:"id"});if(e)throw e}const {data:p,error:pe}=await db.from("profiles").select("*").eq("id",u.id).single();if(pe)throw pe;profile=p}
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
const introFinished=new Promise(resolve=>setTimeout(resolve,7000));
const splashClock=setInterval(()=>{const left=Math.max(0,7-Math.floor((Date.now()-splashStartedAt)/1000));const el=document.querySelector("#splash-count");if(el)el.textContent=String(left).padStart(2,"0");if(left===0)clearInterval(splashClock)},200);
(async()=>{try{const {data:{session}}=await db.auth.getSession();if(session){user=session.user;await enterApp()}else{await introFinished;splash?.remove();authView("login")}}catch(error){await introFinished;splash?.remove();authView("login");toast("تعذر استعادة الجلسة. سجّل الدخول من جديد.")}})();
