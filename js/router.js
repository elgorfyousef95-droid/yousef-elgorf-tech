export const pageMap = {
 home:["الرئيسية","نظرة شاملة على رحلتك التعليمية"],
 academies:["الأكاديميات","مسارات متخصصة تبني مهاراتك خطوة بخطوة"],
 courses:["الكورسات","تعلم منظم بدروس ومشروعات تطبيقية"],
 labs:["المعامل التفاعلية","جرّب المفاهيم داخل بيئة تدريب آمنة"],
 exams:["الاختبارات","اختبر مستواك وتابع نتائجك وتطورك"],
 challenges:["التحديات والمسابقات","حوّل التعلم إلى إنجازات عملية"],
 leaderboard:["لوحة المتصدرين","تابع ترتيبك ونقاط الخبرة"],
 library:["مكتبة المعرفة","مراجع وأدلة وأدوات منتقاة"],
 certificates:["الشهادات","شهادات إنجاز قابلة للتحقق"],
 messages:["الرسائل","تواصل مع مجتمع التعلم"],
 notifications:["الإشعارات","كل جديد يخص حسابك ورحلتك"],
 profile:["ملفي الشخصي","بياناتك ومستواك وإنجازاتك"],
 settings:["الإعدادات","تحكم في تجربتك وخصوصيتك"],\n subscriptions:["الاشتراكات","مستويات العضوية وتفعيل الأكواد"]
};
export function currentRoute(){return location.hash.replace(/^#\/?/,"").split(/[/?]/)[0]||"home"}
export function navigate(page){location.hash="/"+(pageMap[page]?page:"home")}
export function routeDetails(){return pageMap[currentRoute()]||pageMap.home}