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
  const body=await req.json();
  if(body.action==="start"){
   const username=String(body.username||"").trim().toLowerCase();
   if(!/^[a-z0-9_]{3,24}$/.test(username))return reply({error:"اكتب اسم مستخدم صحيح"},400);
   const {data:target,error}=await admin.from("profiles").select("id,username,display_name").eq("username",username).maybeSingle();
   if(error||!target)return reply({error:"المستخدم غير موجود"},404);
   if(target.id===authData.user.id)return reply({error:"لا يمكنك بدء محادثة مع نفسك"},400);
   const {data:conversation,error:createError}=await admin.from("conversations").insert({}).select("id").single();
   if(createError)throw createError;
   const {error:membersError}=await admin.from("conversation_members").insert([{conversation_id:conversation.id,user_id:authData.user.id},{conversation_id:conversation.id,user_id:target.id}]);
   if(membersError)throw membersError;
   return reply({conversationId:conversation.id,otherName:target.display_name});
  }
  if(body.action==="send"){
   const conversationId=String(body.conversationId||""),message=String(body.message||"").trim();
   if(!conversationId||!message||message.length>2000)return reply({error:"الرسالة مطلوبة وبحد أقصى 2000 حرف"},400);
   const {data:member}=await admin.from("conversation_members").select("user_id").eq("conversation_id",conversationId).eq("user_id",authData.user.id).maybeSingle();
   if(!member)return reply({error:"غير مصرح لك بإرسال رسالة في هذه المحادثة"},403);
   const {error}=await admin.from("messages").insert({conversation_id:conversationId,sender_id:authData.user.id,body:message});
   if(error)throw error;
   return reply({sent:true});
  }
  return reply({error:"Unknown action"},400);
 }catch(error){console.error("messaging:",error);return reply({error:"تعذر تنفيذ طلب الرسائل حاليًا"},500);}
});