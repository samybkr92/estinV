/**
 * Privacy policy and Terms of use.
 *
 * Google requires both to be reachable without signing in before an OAuth app
 * can leave "Testing", so these live on public routes rather than inside the
 * protected shell. The text describes what the code actually stores — see the
 * schemas in server.js. Keep the two in step when the schemas change.
 */

export const LAST_UPDATED = { fr: "23 août 2026", en: "23 August 2026", ar: "23 أغسطس 2026" };

export const CONTACT_EMAIL = "s_boubekeur@estin.dz";

export const LEGAL = {
  privacy: {
    title:   { fr: "Politique de confidentialité", en: "Privacy Policy", ar: "سياسة الخصوصية" },
    intro:   {
      fr: "Estinvents est une plateforme de campus développée par des étudiants de l'ESTIN (Béjaïa). Cette page explique quelles données nous conservons, pourquoi, et comment les faire supprimer.",
      en: "Estinvents is a campus platform built by students of ESTIN (Béjaïa). This page explains what data we keep, why we keep it, and how to have it removed.",
      ar: "Estinvents منصة جامعية طوّرها طلاب المدرسة العليا ESTIN (بجاية). توضّح هذه الصفحة البيانات التي نحتفظ بها وسببها وكيفية حذفها.",
    },
    sections: [
      {
        h: { fr: "Données que nous collectons", en: "What we collect", ar: "البيانات التي نجمعها" },
        p: {
          fr: "Lors de la connexion avec Google, nous recevons votre nom, votre adresse @estin.dz et l'adresse de votre photo de profil Google. Vous pouvez ensuite renseigner votre rôle, votre année, votre section, votre spécialité, votre matricule, votre département, votre titre ou l'adresse de votre club. Nous enregistrons également ce que vous publiez sur la plateforme — événements, actualités, objets perdus et leurs photos, créneaux d'emploi du temps et présences — ainsi que la date de création de votre compte et celle de votre dernière connexion.",
          en: "When you sign in with Google we receive your name, your @estin.dz address and the URL of your Google profile picture. You may then add your role, year, section, speciality, student ID, department, title or club address. We also store what you publish on the platform — events, news, lost & found posts and their photos, timetable slots and attendance records — along with the date your account was created and the date you last signed in.",
          ar: "عند تسجيل الدخول عبر Google نتلقّى اسمك وعنوان بريدك @estin.dz ورابط صورة ملفك الشخصي. يمكنك بعد ذلك إضافة دورك وسنتك وفوجك وتخصصك ورقم تسجيلك وقسمك ولقبك أو بريد ناديك. كما نحفظ ما تنشره على المنصة — الفعاليات والأخبار والمفقودات وصورها وحصص الجدول الزمني وسجلات الحضور — إضافة إلى تاريخ إنشاء حسابك وتاريخ آخر تسجيل دخول.",
        },
      },
      {
        h: { fr: "Pourquoi nous les utilisons", en: "Why we use it", ar: "لماذا نستخدمها" },
        p: {
          fr: "Votre adresse @estin.dz sert à réserver l'accès à la communauté ESTIN. Votre nom et votre photo apparaissent à côté de ce que vous publiez afin que les autres membres sachent qui a écrit quoi. Les autres informations servent à afficher le bon emploi du temps et les bonnes présences. Nous n'utilisons aucune de ces données à des fins publicitaires et nous ne les vendons à personne.",
          en: "Your @estin.dz address restricts access to the ESTIN community. Your name and picture appear next to what you publish so other members know who wrote what. The remaining details are used to show you the right timetable and attendance records. None of this is used for advertising and none of it is sold to anyone.",
          ar: "يُستخدم عنوان @estin.dz لحصر الوصول في مجتمع ESTIN. يظهر اسمك وصورتك إلى جانب ما تنشره ليعرف الأعضاء الآخرون صاحب المنشور. تُستخدم بقية المعلومات لعرض الجدول الزمني وسجلات الحضور الصحيحة. لا نستخدم أياً من هذه البيانات للإعلانات ولا نبيعها لأي جهة.",
        },
      },
      {
        h: { fr: "Qui peut les voir", en: "Who can see it", ar: "من يمكنه الاطلاع عليها" },
        p: {
          fr: "Les membres connectés voient votre nom, votre photo et vos publications. Les administrateurs de la plateforme peuvent consulter la liste des comptes. Personne d'autre n'y a accès.",
          en: "Signed-in members see your name, your picture and your posts. Platform administrators can view the list of accounts. Nobody else has access.",
          ar: "يرى الأعضاء المسجّلون اسمك وصورتك ومنشوراتك. يمكن لمسؤولي المنصة الاطلاع على قائمة الحسابات. لا يملك أحد غيرهم صلاحية الوصول.",
        },
      },
      {
        h: { fr: "Où elles sont stockées", en: "Where it is stored", ar: "أين تُخزَّن" },
        p: {
          fr: "Les données sont conservées dans une base MongoDB Atlas. Le serveur est hébergé chez Render et le site chez Vercel. Les photos des objets perdus sont hébergées chez Cloudinary. La connexion se fait via Google Identity Services.",
          en: "Data is kept in a MongoDB Atlas database. The server is hosted on Render and the site on Vercel. Lost & found photos are hosted on Cloudinary. Sign-in goes through Google Identity Services.",
          ar: "تُحفظ البيانات في قاعدة بيانات MongoDB Atlas. يُستضاف الخادم على Render والموقع على Vercel. تُستضاف صور المفقودات على Cloudinary. يتم تسجيل الدخول عبر Google Identity Services.",
        },
      },
      {
        h: { fr: "Durée de conservation", en: "How long we keep it", ar: "مدة الاحتفاظ" },
        p: {
          fr: "Votre compte est conservé tant que vous ne demandez pas sa suppression. Les événements sont automatiquement supprimés une semaine après leur date et les actualités quinze jours après leur publication.",
          en: "Your account is kept until you ask us to delete it. Events are automatically removed a week after they take place, and news articles fifteen days after publication.",
          ar: "يُحفظ حسابك إلى أن تطلب حذفه. تُحذف الفعاليات تلقائياً بعد أسبوع من موعدها، والأخبار بعد خمسة عشر يوماً من نشرها.",
        },
      },
      {
        h: { fr: "Votre session", en: "Your session", ar: "جلستك" },
        p: {
          fr: "À la connexion, un jeton de session est enregistré dans le stockage local de votre navigateur et reste valable trente jours. Il ne contient ni mot de passe ni donnée sensible. Vous pouvez l'effacer en vous déconnectant ou en vidant les données du site.",
          en: "When you sign in, a session token is saved in your browser's local storage and stays valid for thirty days. It holds no password and no sensitive data. Signing out or clearing the site's data removes it.",
          ar: "عند تسجيل الدخول يُحفظ رمز جلسة في التخزين المحلي لمتصفحك ويبقى صالحاً ثلاثين يوماً. لا يحتوي على كلمة مرور ولا على بيانات حساسة. يمكنك إزالته بتسجيل الخروج أو بمسح بيانات الموقع.",
        },
      },
      {
        h: { fr: "Vos droits", en: "Your rights", ar: "حقوقك" },
        p: {
          fr: "Vous pouvez demander à consulter, corriger ou supprimer les données qui vous concernent. Écrivez-nous et nous traiterons votre demande. La suppression de votre compte entraîne celle de votre profil et de vos publications.",
          en: "You may ask to see, correct or delete the data we hold about you. Write to us and we will act on it. Deleting your account also deletes your profile and your posts.",
          ar: "يمكنك طلب الاطّلاع على بياناتك أو تصحيحها أو حذفها. راسلنا وسنستجيب لطلبك. يؤدي حذف حسابك إلى حذف ملفك الشخصي ومنشوراتك.",
        },
      },
    ],
  },

  terms: {
    title: { fr: "Conditions d'utilisation", en: "Terms of Use", ar: "شروط الاستخدام" },
    intro: {
      fr: "En vous connectant à Estinvents, vous acceptez les conditions ci-dessous. Elles sont volontairement courtes et directes.",
      en: "By signing in to Estinvents you accept the terms below. They are deliberately short and direct.",
      ar: "بتسجيل دخولك إلى Estinvents فإنك توافق على الشروط أدناه. وهي مختصرة وواضحة عن قصد.",
    },
    sections: [
      {
        h: { fr: "Qui peut utiliser la plateforme", en: "Who may use the platform", ar: "من يحق له الاستخدام" },
        p: {
          fr: "L'accès est réservé aux titulaires d'une adresse @estin.dz : étudiants, enseignants, clubs et personnel administratif de l'ESTIN.",
          en: "Access is limited to holders of an @estin.dz address: ESTIN students, teaching staff, clubs and administrative staff.",
          ar: "الوصول مقتصر على أصحاب عناوين @estin.dz: طلاب ESTIN وأساتذتها ونواديها وموظفوها الإداريون.",
        },
      },
      {
        h: { fr: "Votre compte", en: "Your account", ar: "حسابك" },
        p: {
          fr: "Votre compte est personnel. Ne le partagez pas et ne vous connectez pas avec l'adresse d'une autre personne. Vous répondez de ce qui est publié depuis votre compte.",
          en: "Your account is personal. Do not share it and do not sign in with somebody else's address. You are answerable for whatever is published from your account.",
          ar: "حسابك شخصي. لا تشاركه ولا تسجّل الدخول بعنوان شخص آخر. أنت مسؤول عن كل ما يُنشر من حسابك.",
        },
      },
      {
        h: { fr: "Ce que vous publiez", en: "What you publish", ar: "ما تنشره" },
        p: {
          fr: "Publiez des informations exactes. Sont interdits : le harcèlement, les propos haineux, les contenus illégaux, l'usurpation d'identité et la publication de données personnelles d'autrui. Pour les objets perdus, ne mettez pas en ligne de photo d'une personne sans son accord.",
          en: "Publish accurate information. Harassment, hate speech, illegal content, impersonation and posting other people's personal data are not allowed. For lost & found, do not upload a photograph of a person without their agreement.",
          ar: "انشر معلومات دقيقة. يُمنع التحرّش وخطاب الكراهية والمحتوى غير القانوني وانتحال الصفة ونشر البيانات الشخصية للآخرين. في قسم المفقودات، لا ترفع صورة شخص دون موافقته.",
        },
      },
      {
        h: { fr: "Modération", en: "Moderation", ar: "الإشراف" },
        p: {
          fr: "Les administrateurs peuvent modifier ou retirer une publication contraire à ces conditions et suspendre un compte en cas d'abus répété.",
          en: "Administrators may edit or remove any post that breaks these terms, and may suspend an account after repeated abuse.",
          ar: "يجوز للمسؤولين تعديل أو إزالة أي منشور يخالف هذه الشروط، وتعليق الحساب عند تكرار المخالفات.",
        },
      },
      {
        h: { fr: "Disponibilité", en: "Availability", ar: "توفّر الخدمة" },
        p: {
          fr: "Estinvents est un projet étudiant fourni en l'état, sans garantie de disponibilité. Le service peut être interrompu, modifié ou arrêté. Conservez vos documents importants ailleurs.",
          en: "Estinvents is a student project provided as is, with no guarantee of availability. The service may be interrupted, changed or discontinued. Keep your important documents elsewhere.",
          ar: "Estinvents مشروع طلابي يُقدَّم كما هو دون ضمان للتوفّر. قد تتوقف الخدمة أو تتغيّر أو تُلغى. احتفظ بمستنداتك المهمة في مكان آخر.",
        },
      },
      {
        h: { fr: "Modification des conditions", en: "Changes to these terms", ar: "تعديل الشروط" },
        p: {
          fr: "Ces conditions peuvent évoluer. La date de dernière mise à jour figure en bas de cette page.",
          en: "These terms may change. The date of the last update appears at the bottom of this page.",
          ar: "قد تتغيّر هذه الشروط. يظهر تاريخ آخر تحديث أسفل هذه الصفحة.",
        },
      },
    ],
  },
};
