import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 const token=(req.headers.get("Authorization")||"").replace(/^Bearer\\s+/i,"");
 if(!token)return reply({error:"Authentication required"},401);
 const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
 const authClient=createClient(url,anon,{auth:{persistSession:false},global:{headers:{Authorization:`Bearer ${token}`}}});
 const {data:authData,error:authError}=await authClient.auth.getUser(token);
 if(authError||!authData.user)return reply({error:"Invalid session"},401);
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 try{
  const body=await req.json(),examId=String(body.examId||"");
  if(!examId)return reply({error:"examId is required"},400);
  const {data:accessLevel,error:accessError}=await admin.schema("private").rpc("user_access_level",{target_user:authData.user.id});
  if(accessError)throw accessError;
  const {data:exam,error:examError}=await admin.from("exams").select("id,title_ar,duration_minutes,pass_percent,status,required_level").eq("id",examId).eq("status","published").maybeSingle();
  if(exam && Number(accessLevel||0)<Number(exam.required_level||2))return reply({error:"هذا الاختبار يحتاج مستوى اشتراك أعلى."},403);
  if(examError||!exam)return reply({error:"الاختبار غير متاح"},404);
  const {data:questions,error:qError}=await admin.from("exam_questions").select("id,question_ar,options,points,sort_order,answer_key,explanation_ar").eq("exam_id",examId).order("sort_order");
  if(qError)throw qError;
  if(!questions?.length)return reply({error:"لا توجد أسئلة منشورة لهذا الاختبار"},409);
  if(body.action==="start")return reply({exam:{id:exam.id,title_ar:exam.title_ar,duration_minutes:exam.duration_minutes,pass_percent:exam.pass_percent},questions:questions.map(({id,question_ar,options,points,sort_order})=>({id,question_ar,options,points,sort_order}))});
  if(body.action!=="submit")return reply({error:"Unknown action"},400);
  const answers=body.answers&&typeof body.answers==="object"?body.answers:{};
  let score=0,maxScore=0;
  const explanations=questions.map(q=>{const points=Number(q.points||1);maxScore+=points;const correct=String(answers[q.id]??"")===String(q.answer_key);if(correct)score+=points;return{question:q.question_ar,correct,explanation:q.explanation_ar};});
  const percent=maxScore?Math.round(score/maxScore*100):0,passed=percent>=Number(exam.pass_percent||50),xpAwarded=Math.max(0,Math.round(score*10));
  const {error:insertError}=await admin.from("exam_attempts").insert({exam_id:examId,user_id:authData.user.id,answers,score,max_score:maxScore,submitted_at:new Date().toISOString()});
  if(insertError)throw insertError;
  const {data:profile}=await admin.from("profiles").select("xp").eq("id",authData.user.id).single();
  if(profile){const xp=Number(profile.xp||0)+xpAwarded;await admin.from("profiles").update({xp,level:Math.floor(xp/500)+1,updated_at:new Date().toISOString()}).eq("id",authData.user.id);}
  return reply({score,max_score:maxScore,percent,passed,xp_awarded:xpAwarded,explanations});
 }catch(error){console.error("exam-engine:",error);return reply({error:"تعذر تنفيذ الاختبار حاليًا"},500);}
});