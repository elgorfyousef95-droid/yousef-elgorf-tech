insert into public.academies (slug,title_ar,title_en,description_ar,description_en,sort_order,status)
values
('programming','أكاديمية البرمجة','Programming Academy','ابدأ من أساسيات البرمجة وانتقل إلى بناء تطبيقات ومشروعات حقيقية.','Learn programming fundamentals and build real applications.',1,'published'),
('cybersecurity','أكاديمية الأمن السيبراني','Cybersecurity Academy','تعلم حماية الأنظمة والشبكات وفهم الأمن الرقمي بصورة مسؤولة وقانونية.','Learn defensive security and responsible cybersecurity.',2,'published'),
('technology','أكاديمية التقنية','Technology Academy','افهم الأنظمة الرقمية والذكاء الاصطناعي والشبكات وأدوات المستقبل.','Explore digital systems, AI, networks and modern technology.',3,'published')
on conflict (slug) do update set title_ar=excluded.title_ar,title_en=excluded.title_en,description_ar=excluded.description_ar,description_en=excluded.description_en,status='published';

insert into public.courses (academy_id,slug,title_ar,title_en,description_ar,description_en,difficulty,estimated_minutes,status)
select a.id,v.slug,v.title_ar,v.title_en,v.description_ar,v.description_en,v.difficulty,v.minutes,'published'
from (values
('programming','web-foundations','أساسيات تطوير الويب','Web Development Foundations','ابدأ بفهم HTML وCSS وJavaScript وابنِ أول صفحة ويب تفاعلية.','Learn HTML, CSS and JavaScript and build your first interactive page.','beginner',180),
('programming','python-start','مدخل إلى Python','Python Essentials','تعلم المتغيرات والشروط والحلقات والدوال من خلال أمثلة عملية.','Learn variables, conditions, loops and functions with practical examples.','beginner',210),
('cybersecurity','cyber-foundations','مبادئ الأمن السيبراني','Cybersecurity Fundamentals','افهم التهديدات الرقمية ومبادئ الحماية وإدارة كلمات المرور والتصفح الآمن.','Understand digital threats, protection basics and safe browsing.','beginner',150),
('technology','network-basics','أساسيات الشبكات','Networking Basics','تعرف على IP وDNS وHTTP وكيف تنتقل البيانات عبر الشبكات.','Understand IP, DNS, HTTP and how data travels across networks.','beginner',160)
) as v(academy_slug,slug,title_ar,title_en,description_ar,description_en,difficulty,minutes)
join public.academies a on a.slug=v.academy_slug
on conflict (slug) do update set title_ar=excluded.title_ar,title_en=excluded.title_en,description_ar=excluded.description_ar,description_en=excluded.description_en,status='published';

insert into public.lessons (course_id,title_ar,title_en,body_ar,body_en,sort_order,duration_seconds,status)
select c.id,v.title_ar,v.title_en,v.body_ar,v.body_en,v.n,v.duration,'published'
from (values
('web-foundations',1,'كيف يعمل الويب؟','How the Web Works','الويب نظام من أجهزة وخوادم ومتصفحات تتبادل البيانات عبر بروتوكولات. المتصفح يرسل طلب HTTP إلى الخادم، والخادم يعيد استجابة تحتوي على HTML وCSS وJavaScript أو بيانات.\n\nالفكرة الأساسية: HTML يحدد بنية الصفحة، وCSS يحدد شكلها، وJavaScript يضيف التفاعل.','The web connects browsers and servers through protocols. Browsers send HTTP requests and receive HTML, CSS, JavaScript or data.',600),
('web-foundations',2,'أول صفحة HTML','Your First HTML Page','ابدأ بوسم doctype ثم html وhead وbody. ضع عنوان الصفحة داخل title، والمحتوى المرئي داخل body. استخدم العناوين والفقرات والروابط بطريقة دلالية.','Start with doctype, html, head and body. Use semantic headings, paragraphs and links.',720),
('python-start',1,'المتغيرات وأنواع البيانات','Variables and Data Types','المتغير اسم يشير إلى قيمة. في Python يمكنك كتابة name = "Ali" أو age = 17. الأنواع الأساسية تشمل النصوص والأعداد الصحيحة والعشرية والقيم المنطقية.','A variable is a name that refers to a value. Python has strings, integers, floats and booleans.',600),
('python-start',2,'الشروط واتخاذ القرار','Conditions','تستخدم if وelif وelse لتنفيذ كود مختلف حسب تحقق شرط. المسافات البادئة في Python جزء أساسي من بنية البرنامج.','Use if, elif and else to branch based on conditions. Indentation defines blocks.',720),
('cyber-foundations',1,'مبادئ الحماية الرقمية','Digital Safety Basics','ابدأ بكلمات مرور طويلة وفريدة، واستخدم المصادقة متعددة العوامل، وحدّث نظام التشغيل والتطبيقات. لا تفتح مرفقات مجهولة ولا تشارك رموز التحقق.','Use long unique passwords, multi-factor authentication and timely updates. Never share verification codes.',600),
('cyber-foundations',2,'فهم التهديدات الشائعة','Common Threats','التصيد يحاول خداع المستخدم لإفشاء بياناته. البرمجيات الخبيثة قد تسرق المعلومات أو تعطل الأجهزة. تحقق من عنوان الموقع والمرسل، واستخدم نسخًا احتياطية موثوقة.','Phishing tricks users into revealing data. Malware may steal information or disrupt systems.',720),
('network-basics',1,'ما عنوان IP؟','What Is an IP Address?','عنوان IP هو معرّف منطقي لواجهة جهاز على شبكة. يساعد في توجيه الحزم إلى الوجهة الصحيحة. توجد عناوين IPv4 وعناوين IPv6.','An IP address identifies a network interface and helps route packets to the right destination.',600),
('network-basics',2,'DNS واسم النطاق','DNS and Domain Names','يحوّل DNS أسماء النطاقات المقروءة مثل example.com إلى عناوين IP يمكن للأجهزة استخدامها للوصول إلى الخوادم.','DNS translates readable domain names into IP addresses used by devices.',720)
) as v(course_slug,n,title_ar,title_en,body_ar,body_en,duration)
join public.courses c on c.slug=v.course_slug
where not exists (select 1 from public.lessons l where l.course_id=c.id and l.sort_order=v.n);

insert into public.labs (slug,title_ar,title_en,description_ar,description_en,lab_type,config,status)
values
('html-playground','مختبر HTML','HTML Playground','اكتب HTML وشاهد معاينة آمنة داخل المتصفح.','Write HTML and preview it safely in your browser.','browser','{"mode":"sandboxed-html"}'::jsonb,'published'),
('logic-lab','مختبر التفكير المنطقي','Logic Lab','تدرب على الشروط والتفكير المنطقي من خلال أمثلة تعليمية.','Practice conditions and logical thinking with guided examples.','interactive','{"mode":"guided-exercises"}'::jsonb,'published'),
('network-basics','محاكي الشبكات','Network Simulator','افهم مفاهيم IP وDNS والطلب والاستجابة في سيناريوهات مبسطة.','Explore IP, DNS and request-response concepts in guided scenarios.','simulation','{"mode":"network-concepts"}'::jsonb,'published')
on conflict (slug) do update set title_ar=excluded.title_ar,title_en=excluded.title_en,description_ar=excluded.description_ar,description_en=excluded.description_en,status='published';

insert into public.exams (course_id,title_ar,title_en,description_ar,description_en,duration_minutes,pass_percent,status)
select c.id,v.title_ar,v.title_en,v.description_ar,v.description_en,v.duration,60,'published'
from (values
('web-foundations','اختبار أساسيات الويب','Web Foundations Quiz','اختبر فهمك لبنية صفحات الويب وأدوار HTML وCSS وJavaScript.','Check your understanding of web structure and core technologies.',10),
('cyber-foundations','اختبار الوعي بالأمن الرقمي','Digital Security Quiz','أسئلة أساسية عن كلمات المرور والتصيد والحماية الرقمية.','Test your knowledge of passwords, phishing and digital safety.',10)
) as v(course_slug,title_ar,title_en,description_ar,description_en,duration)
join public.courses c on c.slug=v.course_slug
where not exists (select 1 from public.exams e where e.title_ar=v.title_ar);

with e as (select id from public.exams where title_ar='اختبار أساسيات الويب')
insert into public.exam_questions (exam_id,question_ar,question_en,options,answer_key,explanation_ar,explanation_en,points,sort_order)
select e.id,v.q,v.qen,v.options::jsonb,v.answer,v.explain,v.explain_en,1,v.n from e cross join (values
(1,'ما اللغة المسؤولة عن تحديد بنية ومحتوى صفحة الويب؟','Which language defines web page structure?','[{"value":"HTML","label":"HTML"},{"value":"CSS","label":"CSS"},{"value":"SQL","label":"SQL"},{"value":"Bash","label":"Bash"}]','HTML','HTML تحدد العناصر والبنية الدلالية للصفحة.','HTML defines page elements and semantic structure.'),
(2,'ما الدور الأساسي لـ CSS؟','What is the main role of CSS?','[{"value":"تصميم الصفحة","label":"تصميم الصفحة"},{"value":"إدارة قاعدة البيانات","label":"إدارة قاعدة البيانات"},{"value":"إرسال البريد","label":"إرسال البريد"},{"value":"تشغيل الخادم","label":"تشغيل الخادم"}]','تصميم الصفحة','CSS تتحكم في الألوان والتنسيق والتخطيط وطريقة العرض.','CSS controls colors, layout and presentation.'),
(3,'أي تقنية تضيف التفاعل إلى صفحة الويب؟','Which technology adds interactivity to a web page?','[{"value":"JavaScript","label":"JavaScript"},{"value":"HTML فقط","label":"HTML فقط"},{"value":"DNS","label":"DNS"},{"value":"PNG","label":"PNG"}]','JavaScript','JavaScript تضيف السلوك والتفاعل إلى صفحات الويب.','JavaScript adds behavior and interactivity to web pages.')
) v(n,q,qen,options,answer,explain,explain_en)
where not exists (select 1 from public.exam_questions q where q.exam_id=e.id and q.sort_order=v.n);

with e as (select id from public.exams where title_ar='اختبار الوعي بالأمن الرقمي')
insert into public.exam_questions (exam_id,question_ar,question_en,options,answer_key,explanation_ar,explanation_en,points,sort_order)
select e.id,v.q,v.qen,v.options::jsonb,v.answer,v.explain,v.explain_en,1,v.n from e cross join (values
(1,'ما أفضل ممارسة لكلمات المرور؟','What is a good password practice?','[{"value":"كلمة طويلة وفريدة لكل حساب","label":"كلمة طويلة وفريدة لكل حساب"},{"value":"نفس الكلمة في كل المواقع","label":"نفس الكلمة في كل المواقع"},{"value":"مشاركة كلمة المرور","label":"مشاركة كلمة المرور"},{"value":"كتابة كلمة المرور في منشور عام","label":"كتابة كلمة المرور في منشور عام"}]','كلمة طويلة وفريدة لكل حساب','استخدم كلمة طويلة وفريدة لكل حساب، ويفضل مدير كلمات مرور موثوق.','Use a long unique password for every account.'),
(2,'ما علامة شائعة لمحاولة التصيد؟','What is a common sign of phishing?','[{"value":"رسالة مستعجلة تطلب كلمة المرور أو رمز التحقق","label":"رسالة مستعجلة تطلب كلمة المرور أو رمز التحقق"},{"value":"تحديث رسمي من متجر التطبيقات","label":"تحديث رسمي من متجر التطبيقات"},{"value":"نسخة احتياطية مشفرة","label":"نسخة احتياطية مشفرة"},{"value":"إعدادات الخصوصية","label":"إعدادات الخصوصية"}]','رسالة مستعجلة تطلب كلمة المرور أو رمز التحقق','التصيد يعتمد كثيرًا على الاستعجال وانتحال جهة موثوقة لسرقة البيانات.','Phishing often uses urgency and impersonation to steal data.'),
(3,'ما فائدة المصادقة متعددة العوامل؟','What is the benefit of multi-factor authentication?','[{"value":"إضافة طبقة تحقق أخرى للحساب","label":"إضافة طبقة تحقق أخرى للحساب"},{"value":"إلغاء الحاجة لكلمة مرور قوية","label":"إلغاء الحاجة لكلمة مرور قوية"},{"value":"مشاركة الحساب بسهولة","label":"مشاركة الحساب بسهولة"},{"value":"تعطيل التحديثات","label":"تعطيل التحديثات"}]','إضافة طبقة تحقق أخرى للحساب','تضيف عامل تحقق آخر، فتجعل اختراق الحساب أصعب حتى لو تسربت كلمة المرور.','It adds another verification factor, making account compromise harder.')
) v(n,q,qen,options,answer,explain,explain_en)
where not exists (select 1 from public.exam_questions q where q.exam_id=e.id and q.sort_order=v.n);

insert into public.competitions (title_ar,title_en,description_ar,description_en,starts_at,ends_at,status)
select v.title_ar,v.title_en,v.description_ar,v.description_en,now(),now()+interval '30 days','published'
from (values
('تحدي أول صفحة ويب','First Web Page Challenge','أنشئ صفحة تعريفية بسيطة باستخدام HTML وCSS، وشارك مشروعك في التحدي.','Build a simple profile page with HTML and CSS and submit your project.'),
('تحدي الوعي الرقمي','Digital Safety Challenge','راجع ممارساتك اليومية في حماية الحسابات والبيانات، واختبر معلوماتك.','Review your account security habits and test your knowledge.')
) v(title_ar,title_en,description_ar,description_en)
where not exists (select 1 from public.competitions c where c.title_ar=v.title_ar);
