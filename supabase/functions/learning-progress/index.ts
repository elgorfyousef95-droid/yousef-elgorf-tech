import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 const token=(req.headers.get("Authorization")||"").replace(/^Bearer\\s+/i,"");
 if(!token)return reply({error:"Authentication required"},401);
 const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
 const auth=createClient(url,anon,{auth:{persistSession:false},global:{headers:{Authorization:`Bearer ${token}`}}});
 const {data:authData,error:authError}=await auth.auth.getUser(token);
 if(authError||!authData.user)return reply({error:"Invalid session"},401);
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 try{
  const body=await req.json(),lessonId=String(body.lessonId||"");
  if(!lessonId)return reply({error:"lessonId is required"},400);
  const {data:lesson,error:lessonError}=await admin.from("lessons").select("id,course_id,status,courses!inner(status,required_level)").eq("id",lessonId).eq("status","published").eq("courses.status","published").maybeSingle();
  if(lessonError||!lesson)return reply({error:"الدرس غير متاح"},404);
  const {data:accessLevel,error:accessError}=await admin.schema("private").rpc("user_access_level",{target_user:authData.user.id});
  if(accessError)throw accessError;
  if(Number(accessLevel||0)<Number(lesson.courses?.required_level||1))return reply({error:"هذا الدرس يحتاج مستوى اشتراك أعلى."},403);
  const {data:previous}=await admin.from("lesson_progress").select("completed").eq("user_id",authData.user.id).eq("lesson_id",lessonId).maybeSingle();
  if(previous?.completed)return reply({completed:true,xp_awarded:0,already_completed:true});
  const {error:progressError}=await admin.from("lesson_progress").upsert({user_id:authData.user.id,lesson_id:lessonId,completed:true,watched_seconds:0,updated_at:new Date().toISOString()},{onConflict:"user_id,lesson_id"});
  if(progressError)throw progressError;
  const xpAwarded=20;
  const {data:profile,error:profileError}=await admin.from("profiles").select("xp").eq("id",authData.user.id).single();
  if(profileError)throw profileError;
  const xp=Number(profile.xp||0)+xpAwarded;
  const {error:updateError}=await admin.from("profiles").update({xp,level:Math.floor(xp/500)+1,updated_at:new Date().toISOString()}).eq("id",authData.user.id);
  if(updateError)throw updateError;
  return reply({completed:true,xp_awarded:xpAwarded,xp,level:Math.floor(xp/500)+1});
 }catch(error){console.error("learning-progress:",error);return reply({error:"تعذر حفظ تقدم الدرس حاليًا"},500);}
});