export const pageMap = {
 home:["الرئيسية","لوحة تعلمك الشخصية"],
 academies:["الأكاديميات","مسارات تخصصية بمستويات متدرجة"],\n level:["المستوى التعليمي","وحدات ودروس وتقدم محفوظ"],
 courses:["الدروس والمحاضرات","محتوى تعليمي منظم وتقدم محفوظ"],
 labs:["المعامل","تجارب ومحاكاة تعليمية آمنة"],
 exams:["الامتحانات","اختبر فهمك وراجع نتائجك"],
 challenges:["التحديات والمسابقات","حوّل المعرفة إلى تطبيق"],
 leaderboard:["المتصدرون","ترتيب المتعلمين حسب نقاط الخبرة"],
 library:["المكتبة","مراجع وأدلة تعليمية"],
 admin:["إدارة المحتوى","بناء الأكاديميات والمستويات والدروس"],
 certificates:["الشهادات","شهادات الإنجاز"],
 messages:["الرسائل","تواصل تعليمي"],
 notifications:["الإشعارات","تنبيهات حسابك وتقدمك"],
 profile:["حسابي","ملفك ومستواك وإنجازاتك"],
 settings:["الإعدادات","إعدادات الحساب والخصوصية"]
};
export function currentRoute(){return location.hash.replace(/^#\/?/,"").split(/[/?]/)[0]||"home"}
export function navigate(page){location.hash="/"+(pageMap[page]?page:"home")}
export function routeDetails(){return pageMap[currentRoute()]||pageMap.home}