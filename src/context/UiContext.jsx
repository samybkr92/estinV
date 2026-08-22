import { createContext, useContext, useLayoutEffect, useEffect, useState } from "react";

const UiContext  = createContext(null);
const THEME_KEY  = "estin_ui_theme";
const LANG_KEY   = "estin_ui_lang";
const ACCENT_KEY = "estin_ui_accent";

export const ACCENT_COLORS = {
  blue:   { name:"Blue",   fr:"Bleu",     ar:"أزرق",    hex:"#4C8DFF" },
  teal:   { name:"Teal",   fr:"Sarcelle", ar:"فيروزي",  hex:"#34E0D2" },
  green:  { name:"Green",  fr:"Vert",     ar:"أخضر",    hex:"#4FBF7B" },
  indigo: { name:"Indigo", fr:"Indigo",   ar:"نيلي",    hex:"#9B7BFF" },
  pink:   { name:"Pink",   fr:"Rose",     ar:"وردي",    hex:"#FF7BA8" },
  red:    { name:"Red",    fr:"Rouge",    ar:"أحمر",    hex:"#F2635C" },
  orange: { name:"Orange", fr:"Orange",   ar:"برتقالي", hex:"#FF9451" },
  amber:  { name:"Amber",  fr:"Ambre",    ar:"كهرماني", hex:"#E8B44C" },
  brown:  { name:"Brown",  fr:"Marron",   ar:"بني",     hex:"#A9825C" },
  silver: { name:"Silver", fr:"Argent",   ar:"فضي",     hex:"#C9CDD6" },
};

/* Theme palettes — exact values from the Estinvents Glass handoff */
export const THEMES = {
  light: { bg:"#E4E6EB", txt:"#0B0D12", txt2:"rgba(11,13,18,.60)",  txt3:"rgba(11,13,18,.40)",
           surf:"rgba(255,255,255,.44)", surf2:"rgba(255,255,255,.68)", brd:"rgba(255,255,255,.75)",
           chip:"rgba(255,255,255,.40)", spec:"rgba(255,255,255,1)",   grid:"rgba(11,13,18,.10)",
           shdw:"0 22px 48px rgba(16,20,34,.16)", header:"rgba(238,239,241,.62)", wall:"#EEEFF1",
           sheen:"rgba(255,255,255,.85)", edge:"rgba(255,255,255,.92)", underedge:"rgba(11,13,18,.06)" },
  dark:  { bg:"#000000", txt:"#F2F2F4", txt2:"rgba(242,242,244,.62)", txt3:"rgba(242,242,244,.36)",
           surf:"rgba(255,255,255,.07)", surf2:"rgba(255,255,255,.13)", brd:"rgba(255,255,255,.20)",
           chip:"rgba(255,255,255,.08)", spec:"rgba(255,255,255,.34)",  grid:"rgba(255,255,255,.05)",
           shdw:"0 26px 68px rgba(0,0,0,.55)", header:"rgba(0,0,0,.55)", wall:"#000000",
           sheen:"rgba(255,255,255,.16)", edge:"rgba(255,255,255,.30)", underedge:"rgba(255,255,255,.05)" },
  grey:  { bg:"#3C3C3C", txt:"#F7F7F7", txt2:"rgba(247,247,247,.66)", txt3:"rgba(247,247,247,.44)",
           surf:"rgba(255,255,255,.12)", surf2:"rgba(255,255,255,.19)", brd:"rgba(255,255,255,.26)",
           chip:"rgba(255,255,255,.13)", spec:"rgba(255,255,255,.38)",  grid:"rgba(255,255,255,.06)",
           shdw:"0 22px 54px rgba(0,0,0,.38)", header:"rgba(60,60,60,.58)", wall:"#3C3C3C",
           sheen:"rgba(255,255,255,.22)", edge:"rgba(255,255,255,.36)", underedge:"rgba(255,255,255,.06)" },
};

/* Session type tones, shared by Schedule / Dashboard / Attendance */
export const TONE = { cours:"#4C8DFF", td:"#8B7BFF", tp:"#F59E0B", cancelled:"#F04444" };

/* ── colour maths ───────────────────────────────────────────── */
const toRgb = (h) => {
  const s = String(h).replace("#", "");
  const n = parseInt(s.length === 3 ? s.split("").map(c => c + c).join("") : s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const rgba = (h, a) => { const c = toRgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
const relLum = (h) => {
  const c = toRgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
export const onText = (h) => { const l = relLum(h); return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "#0A0B0E" : "#FFFFFF"; };
const mix = (h, target, t) => {
  const a = toRgb(h), b = toRgb(target);
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
};

const T = {
  en: {
    nav:{ events:"Events", professors:"Professors", news:"News", about:"About", login:"Log in", dashboard:"Dashboard", backToSite:"Back to site", mainMenu:"Main Menu", lostFound:"Lost & Found", schedule:"Schedule", profile:"Profile", admin:"Admin Panel", attendance:"Attendance" },
    layout:{ searchPlaceholder:"Search events, schedules, news…", topbarWelcome:"Hello, {name}", topbarSubtitle:"ESTIN Campus Platform" },
    dashboard:{ greeting_morning:"Good morning", greeting_afternoon:"Good afternoon", greeting_evening:"Good evening", todaySchedule:"Today's Schedule", upcomingEvents:"Upcoming Events", facultyStatus:"Faculty Status", noClasses:"No classes today.", noEvents:"No upcoming events.", noAttendance:"No attendance records yet.", lostFoundBanner:"Lost something on campus?", lostFoundBannerSub:"Browse found items or report a loss.", goToLostFound:"Lost & Found", liveLabel:"Live" },
    events:{ title:"Campus Calendar", noEvents:"No events yet. Check back soon.", noResults:"No results for", createEvent:"New Event", register:"Register", registered:"✓ Registered", deleteConfirm:"Delete this event?", deleteMsg:"This will permanently remove the event.", editEvent:"Edit Event" },
    attendance:{ title:"Professor Attendance", addRecord:"Add Record", updateStatus:"Update Status", noRecords:"No attendance records for this date.", present:"Present", delayed:"Delayed", cancelled:"Cancelled", editRecord:"Edit", professor:"Professor", choose:"Choose…", delay:"Delay (min)", notes:"Notes", reason:"Optional reason…", department:"Department", course:"Course", room:"Room", start:"Start", status:"Status", today:"Today's Summary", activity:"Recent Activity", free:"Free" },
    lostFound:{ title:"Lost & Found", reportItem:"Report Item", noItems:"No items match your filters.", markResolved:"Mark Resolved", editItem:"Edit", contactReporter:"Contact", lost:"LOST", found:"FOUND", type:"Type", category:"Category", location:"Location", photo:"Photo", optional:"(optional)", yourName:"Your name", contactEmail:"Contact email", description:"Description", report:"Report item", submit:"Submit", iLost:"🔴 I lost", iFound:"🟢 I found", statsLost:"Lost", statsFound:"Found", all:"All", categories:{ all:"All", electronics:"Electronics", clothing:"Clothing", documents:"Documents", keys:"Keys", bag:"Bag", other:"Other", workshop:"Workshop", conference:"Conference", sports:"Sports", cultural:"Cultural", academic:"Academic", club:"Club", announcement:"Announcement" } },
    news:{ title:"Campus News", postArticle:"Post Article", noArticles:"No articles yet.", trending:"Trending", subscribe:"Subscribe", weeklyBriefing:"Weekly Briefing", editArticle:"Edit", recentArticles:"Recent Articles", featured:"Featured", category:"Category", summary:"Summary", content:"Content", title2:"Title", noCategory:"No articles in this category.", firstArticle:"First article", publish:"Publish", receiveNews:"Receive campus news every Monday morning.", yourEmail:"your@estin.dz", subscribed:"✓ Subscribed!" },
    schedule:{ title:"Weekly Schedule", addSession:"Add Session", noSlots:"No sessions found.", cancelSession:"Cancel Session", restoreSession:"Restore", editSession:"Edit Session", deleteConfirm:"Delete this session?", course:"Course", code:"Code", professor:"Professor", room:"Room", day:"Day", start:"Start", end:"End", type:"Type", year:"Year", group:"Group", speciality:"Speciality", reason:"Reason (optional)…", confirm:"Confirm Cancellation", free:"Free", legend:"Legend", cancelled:"CANCELLED", semester:"Semester", days:["Sunday","Monday","Tuesday","Wednesday","Thursday"], specs:{ CS:"Cybersecurity", AI:"Artificial Intelligence", IOT:"Internet of Things" }, coursePlaceholder:"e.g. Linear Algebra", cancelNotify:"Students will be notified of this cancellation." },
    profile:{ title:"My Profile", editProfile:"Edit Profile", save:"Save Changes", saving:"Saving…", saved:"Profile saved successfully!", permissions:"Your Permissions", account:"Account", personalInfo:"Personal Information", updateDetails:"Update your campus profile details.", fullName:"Full Name", email:"Email", academicYear:"Academic Year", section:"Section", studentId:"Student ID", studentIdOptional:"Student ID (optional)", department:"Department", titleLabel:"Title", linkedAccount:"Linked Google account and permissions.", googleAccount:"Google Account", connected:"Connected", viewEvents:"View Events", viewSchedule:"View Schedule", reportLostFound:"Report Lost & Found", createEvents:"Create Events", manageAttendance:"Manage Attendance", editSchedule:"Edit Schedule", adminPanel:"Admin Panel" },
    about:{ title:"About ESTIN", badge:"About ESTIN", heroTitle:"Higher School of Information and Digital Technologies", heroSub:"Located in Amizour, Béjaïa — ESTIN is Algeria's leading engineering school dedicated to information technology, training innovators since 2018.", visitSite:"Visit estin.dz ↗", mission:"Our Mission", missionText:"Train highly qualified engineers in computer science and information technology, capable of innovating and contributing to Algeria's digital transformation.", vision:"Our Vision", visionText:"Become a nationally and internationally recognised excellence centre for research, technology transfer and the training of digital engineers.", specialities:"Our 3 Specialities", students:"Students", classrooms:"Classrooms", labs:"Research Labs", specs:"Specialities", madeWith:"Made with love by", teamSub:"A team of six ESTIN students who built this platform from scratch.", contactInfo:"Contact Information", address:"Address", administration:"Administration", academic:"Academic Office", clubs:"Student Clubs" },
    admin:{ title:"Admin Panel", loggedAs:"Logged in as", overview:"Overview", events:"Events", lostFound:"Lost & Found", news:"News", totalUsers:"Total Users", attendanceLogs:"Attendance Logs", recentEvents:"Recent Events", openLostFound:"Open Lost & Found", allEvents:"All Events", allLostFound:"All Lost & Found Items", allNews:"All News Articles", noEvents:"No events.", noItems:"No items.", noArticles:"No articles.", title2:"Title", kind:"Kind", location:"Location", date:"Date", registered:"Registered", type:"Type", category:"Category", reporter:"Reporter", status:"Status", author:"Author", featured:"Featured", published:"Published", actions:"Actions", loading:"Loading admin data…" },
    roles:{ student:"Student", professor:"Professor/Administration", club_member:"Club Member", administration:"Administration", admin:"Admin" },
    common:{ cancel:"Cancel", delete:"Delete", edit:"Edit", save:"Save", loading:"Loading…", confirm:"Confirm", back:"← Back", all:"All", week:"Week", list:"List", search:"Search…", signOut:"Sign Out", viewAll:"View all", today:"today", upcoming:"upcoming", loadingWorkspace:"Loading your campus workspace…", fullBoard:"Full board" },
    themes:{ light:"Light", dark:"Dark", grey:"Grey", color:"Interface Color" },
    roleSelect:{ hello:"Hello, {name}!", subtitle:"Tell us your role to access the ESTIN platform.", iAmStudent:"I am a student", studentDesc:"Schedule, events, lost & found and news.", iAmProfessor:"I am a teacher/administration", professorDesc:"Attendance, schedules, events and news.", back:"← Back", detected:"Detected from your email — please verify.", academicYear:"Academic year", speciality:"Speciality", group:"Group", studentId:"Student ID", matricule:"e.g. 230012", title:"Title", dept:"Department", clubQuestion:"Are you a member of a club?", clubDesc:"If you belong to an ESTIN club, you can link your club account to post events.", inClub:"Yes, I'm in a club", inClubDesc:"I want to link my club account", noClub:"No, I'm just a student", noClubDesc:"Standard campus access", clubEmailTitle:"Your club's email address", clubEmailDesc:"Enter the official club address (format: clubname@estin.dz). It must be different from your personal address.", clubEmailPlaceholder:"e.g. soai@estin.dz", skip:"Skip this step", saving:"Saving…", next:"Next →", continue:"Continue →", finish:"Finish →" },
    login:{ title:"Estinvents", subtitle:"ESTIN Campus Platform", portal:"Student & Faculty Portal", serverOnline:"Server connected", serverOffline:"Server offline — start the backend", authenticating:"Authenticating…", footerNote:"Sign in with your @estin.dz address. All ESTIN students and faculty can access the platform.", returnHome:"Back to homepage", continueGoogle:"Continue with Google" },
    landing:{ heroKicker:"Estinvents Platform · ESTIN Béjaïa", heroTitle:"Your campus,", heroTitleSpan:"centralized.", heroSub:"Schedules, faculty attendance, events, lost & found and campus news — all in one place.", getStarted:"Get started", learnMore:"Learn More", ecosystem:"Ecosystem", ecosystemTitle:"Everything you need", ecosystemSub:"Campus modules designed for the modern ESTIN student academic experience.", privacy:"Privacy", terms:"Terms" },
  },
  fr: {
    nav:{ events:"Événements", professors:"Professeurs", news:"Actualités", about:"À propos", login:"Connexion", dashboard:"Tableau de bord", backToSite:"Retour au site", mainMenu:"Menu principal", lostFound:"Objets perdus", schedule:"Emploi du temps", profile:"Mon profil", admin:"Administration système", attendance:"Présences" },
    layout:{ searchPlaceholder:"Rechercher événements, cours, actualités…", topbarWelcome:"Bonjour, {name}", topbarSubtitle:"Plateforme Campus ESTIN" },
    dashboard:{ greeting_morning:"Bonjour", greeting_afternoon:"Bon après-midi", greeting_evening:"Bonsoir", todaySchedule:"Emploi du temps du jour", upcomingEvents:"Événements à venir", facultyStatus:"Présence des enseignants", noClasses:"Aucun cours prévu aujourd'hui.", noEvents:"Aucun événement à venir.", noAttendance:"Aucune présence enregistrée aujourd'hui.", lostFoundBanner:"Vous avez perdu quelque chose sur le campus ?", lostFoundBannerSub:"Consultez les objets trouvés ou signalez une perte.", goToLostFound:"Objets perdus", liveLabel:"En direct" },
    events:{ title:"Calendrier du campus", noEvents:"Aucun événement pour le moment.", noResults:"Aucun résultat pour", createEvent:"Nouvel événement", register:"S'inscrire", registered:"✓ Inscrit(e)", deleteConfirm:"Supprimer cet événement ?", deleteMsg:"Cette action est irréversible.", editEvent:"Modifier l'événement" },
    attendance:{ title:"Présences des professeurs", addRecord:"Ajouter un enregistrement", updateStatus:"Mettre à jour le statut", noRecords:"Aucune présence pour cette date.", present:"Présent", delayed:"En retard", cancelled:"Annulé", editRecord:"Modifier", professor:"Professeur", choose:"Choisir…", delay:"Retard (min)", notes:"Notes", reason:"Motif optionnel…", department:"Département", course:"Matière", room:"Salle", start:"Heure début", status:"Statut", today:"Résumé du jour", activity:"Activité récente", free:"Libre" },
    lostFound:{ title:"Objets perdus & trouvés", reportItem:"Signaler un objet", noItems:"Aucun objet correspondant.", markResolved:"Marquer comme résolu", editItem:"Modifier", contactReporter:"Contacter", lost:"PERDU", found:"TROUVÉ", type:"Type", category:"Catégorie", location:"Lieu", photo:"Photo", optional:"(optionnel)", yourName:"Votre nom", contactEmail:"E-mail de contact", description:"Description", report:"Signaler un objet", submit:"Soumettre", iLost:"🔴 J'ai perdu", iFound:"🟢 J'ai trouvé", statsLost:"Perdus", statsFound:"Trouvés", all:"Tout", categories:{ all:"Tous", electronics:"Électronique", clothing:"Vêtements", documents:"Documents", keys:"Clés", bag:"Sac", other:"Autre", workshop:"Atelier", conference:"Conférence", sports:"Sports", cultural:"Culturel", academic:"Académique", club:"Club", announcement:"Annonce" } },
    news:{ title:"Actualités du campus", postArticle:"Publier un article", noArticles:"Aucun article pour le moment.", trending:"Tendances", subscribe:"S'abonner", weeklyBriefing:"Bulletin hebdomadaire", editArticle:"Modifier l'article", recentArticles:"Articles récents", featured:"À la une", category:"Catégorie", summary:"Résumé", content:"Contenu", title2:"Titre", noCategory:"Aucun article dans cette catégorie.", firstArticle:"Premier article", publish:"Publier", receiveNews:"Recevez les actualités du campus chaque lundi matin.", yourEmail:"votre@estin.dz", subscribed:"✓ Abonné !" },
    schedule:{ title:"Emploi du temps", addSession:"Ajouter une séance", noSlots:"Aucune séance trouvée.", cancelSession:"Annuler la séance", restoreSession:"Rétablir", editSession:"Modifier la séance", deleteConfirm:"Supprimer cette séance ?", course:"Matière", code:"Code", professor:"Professeur", room:"Salle", day:"Jour", start:"Début", end:"Fin", type:"Type", year:"Année", group:"Groupe", speciality:"Spécialité", reason:"Motif (optionnel)…", confirm:"Confirmer l'annulation", free:"Libre", legend:"Légende", cancelled:"ANNULÉ", semester:"Semestre", days:["Dimanche","Lundi","Mardi","Mercredi","Jeudi"], specs:{ CS:"Cybersécurité", AI:"Intelligence Artificielle", IOT:"Internet des Objets" }, coursePlaceholder:"ex. Algèbre linéaire", cancelNotify:"Les étudiants seront notifiés de cette annulation." },
    profile:{ title:"Mon profil", editProfile:"Modifier le profil", save:"Enregistrer", saving:"Enregistrement…", saved:"Profil enregistré !", permissions:"Mes permissions", account:"Compte", personalInfo:"Informations personnelles", updateDetails:"Mettez à jour les détails de votre profil campus.", fullName:"Nom complet", email:"E-mail", academicYear:"Année académique", section:"Section", studentId:"Matricule", studentIdOptional:"Matricule (optionnel)", department:"Département", titleLabel:"Titre", linkedAccount:"Compte Google lié et permissions.", googleAccount:"Compte Google", connected:"Connecté", viewEvents:"Voir les événements", viewSchedule:"Voir l'emploi du temps", reportLostFound:"Signaler objet perdu", createEvents:"Créer des événements", manageAttendance:"Gérer les présences", editSchedule:"Modifier l'emploi du temps", adminPanel:"Panneau d'administration" },
    about:{ title:"À propos d'ESTIN", badge:"À propos d'ESTIN", heroTitle:"École Supérieure en Technologies de l'Information et du Numérique", heroSub:"Située à Amizour, Béjaïa — ESTIN est la grande école algérienne dédiée aux technologies de l'information, formant depuis 2018 la prochaine génération d'ingénieurs innovants.", visitSite:"Visiter estin.dz ↗", mission:"Notre Mission", missionText:"Former des ingénieurs hautement qualifiés en informatique et technologies de l'information, capables d'innover et de contribuer à la transformation numérique de l'Algérie.", vision:"Notre Vision", visionText:"Devenir un centre d'excellence reconnu nationalement et internationalement pour la recherche, le transfert de technologie et la formation d'ingénieurs du numérique.", specialities:"Nos 3 Spécialités", students:"Étudiants", classrooms:"Salles de cours", labs:"Labos de recherche", specs:"Spécialités", madeWith:"Fait avec amour par", teamSub:"Une équipe de six étudiants ESTIN qui ont construit cette plateforme de zéro.", contactInfo:"Informations de contact", address:"Adresse", administration:"Administration", academic:"Scolarité", clubs:"Clubs étudiants" },
    admin:{ title:"Panneau d'administration", loggedAs:"Connecté en tant que", overview:"Aperçu", events:"Événements", lostFound:"Objets perdus", news:"Actualités", totalUsers:"Utilisateurs totaux", attendanceLogs:"Enregistrements de présence", recentEvents:"Événements récents", openLostFound:"Objets perdus ouverts", allEvents:"Tous les événements", allLostFound:"Tous les objets perdus", allNews:"Tous les articles", noEvents:"Aucun événement.", noItems:"Aucun objet.", noArticles:"Aucun article.", title2:"Titre", kind:"Type", location:"Lieu", date:"Date", registered:"Inscrits", type:"Type", category:"Catégorie", reporter:"Rapporteur", status:"Statut", author:"Auteur", featured:"À la une", published:"Publié", actions:"Actions", loading:"Chargement des données admin…" },
    roles:{ student:"Étudiant(e)", professor:"Professeur(e)/Administration", club_member:"Membre de club", administration:"Administration", admin:"Admin" },
    common:{ cancel:"Annuler", delete:"Supprimer", edit:"Modifier", save:"Enregistrer", loading:"Chargement…", confirm:"Confirmer", back:"← Retour", all:"Tous", week:"Semaine", list:"Liste", search:"Rechercher…", signOut:"Déconnexion", viewAll:"Voir tout", today:"aujourd'hui", upcoming:"à venir", loadingWorkspace:"Chargement de votre espace campus…", fullBoard:"Tableau complet" },
    themes:{ light:"Clair", dark:"Sombre", grey:"Gris", color:"Couleur d'interface" },
    roleSelect:{ hello:"Bonjour, {name} !", subtitle:"Dites-nous votre rôle pour accéder à la plateforme ESTIN.", iAmStudent:"Je suis étudiant(e)", studentDesc:"Emploi du temps, événements, objets perdus et actualités.", iAmProfessor:"Je suis enseignant(e)/administration", professorDesc:"Présences, emplois du temps, événements et actualités.", back:"← Retour", detected:"Détecté depuis votre adresse e-mail — veuillez vérifier.", academicYear:"Année académique", speciality:"Spécialité", group:"Groupe", studentId:"Matricule", matricule:"ex. 230012", title:"Titre", dept:"Département", clubQuestion:"Êtes-vous membre d'un club ?", clubDesc:"Si vous faites partie d'un club ESTIN, vous pouvez lier votre compte club pour publier des événements.", inClub:"Oui, je suis dans un club", inClubDesc:"Je veux lier mon compte club", noClub:"Non, je suis simple étudiant(e)", noClubDesc:"Accès standard au campus", clubEmailTitle:"Adresse e-mail de votre club", clubEmailDesc:"Entrez l'adresse officielle de votre club (format: nomclub@estin.dz). Elle doit être différente de votre adresse personnelle.", clubEmailPlaceholder:"ex. soai@estin.dz", skip:"Ignorer cette étape", saving:"Enregistrement…", next:"Suivant →", continue:"Continuer →", finish:"Terminer →" },
    login:{ title:"Estinvents", subtitle:"Plateforme Campus ESTIN", portal:"Portail étudiant & enseignant", serverOnline:"Serveur connecté", serverOffline:"Serveur hors ligne — démarrez le backend", authenticating:"Authentification en cours…", footerNote:"Connectez-vous avec votre adresse @estin.dz. Tous les étudiants et enseignants ESTIN peuvent accéder à la plateforme.", returnHome:"Retour à l'accueil", continueGoogle:"Continuer avec Google" },
    landing:{ heroKicker:"Plateforme Estinvents · ESTIN Béjaïa", heroTitle:"Votre campus,", heroTitleSpan:"centralisé.", heroSub:"Emplois du temps, présences des enseignants, événements, objets perdus et actualités — un seul endroit.", getStarted:"Commencer", learnMore:"En savoir plus", ecosystem:"Écosystème", ecosystemTitle:"Tout ce dont vous avez besoin", ecosystemSub:"Des modules campus conçus pour l'expérience académique moderne de l'étudiant ESTIN.", privacy:"Confidentialité", terms:"Conditions" },
  },
  ar: {
    nav:{ events:"الفعاليات", professors:"الأساتذة", news:"الأخبار", about:"حول", login:"تسجيل الدخول", dashboard:"لوحة التحكم", backToSite:"العودة للموقع", mainMenu:"القائمة الرئيسية", lostFound:"المفقودات والمكتشفات", schedule:"الجدول الزمني", profile:"ملفي الشخصي", admin:"لوحة الإدارة", attendance:"الحضور" },
    layout:{ searchPlaceholder:"بحث في الفعاليات والجداول والأخبار...", topbarWelcome:"مرحباً، {name}", topbarSubtitle:"منصة حرم ESTIN" },
    dashboard:{ greeting_morning:"صباح الخير", greeting_afternoon:"مساء الخير", greeting_evening:"مساء النور", todaySchedule:"جدول اليوم", upcomingEvents:"الفعاليات القادمة", facultyStatus:"حضور الأساتذة", noClasses:"لا توجد حصص اليوم.", noEvents:"لا توجد فعاليات قادمة.", noAttendance:"لا توجد سجلات حضور اليوم.", lostFoundBanner:"هل فقدت شيئاً في الحرم الجامعي؟", lostFoundBannerSub:"تصفح الأشياء الموجودة أو أبلغ عن فقدان.", goToLostFound:"المفقودات والمكتشفات", liveLabel:"مباشر" },
    events:{ title:"تقويم الحرم الجامعي", noEvents:"لا توجد فعاليات حتى الآن.", noResults:"لا نتائج لـ", createEvent:"فعالية جديدة", register:"تسجيل", registered:"✓ مسجل", deleteConfirm:"حذف هذه الفعالية؟", deleteMsg:"لا يمكن التراجع عن هذا الإجراء.", editEvent:"تعديل الفعالية" },
    attendance:{ title:"حضور الأساتذة", addRecord:"إضافة سجل", updateStatus:"تحديث الحالة", noRecords:"لا توجد سجلات حضور لهذا التاريخ.", present:"حاضر", delayed:"متأخر", cancelled:"ملغى", editRecord:"تعديل", professor:"الأستاذ", choose:"اختر...", delay:"التأخير (دقيقة)", notes:"ملاحظات", reason:"سبب اختياري...", department:"القسم", course:"المادة", room:"القاعة", start:"بداية", status:"الحالة", today:"ملخص اليوم", activity:"النشاط الأخير", free:"حر" },
    lostFound:{ title:"المفقودات والمكتشفات", reportItem:"الإبلاغ عن عنصر", noItems:"لا توجد عناصر تطابق بحثك.", markResolved:"تحديد كمحلول", editItem:"تعديل", contactReporter:"تواصل", lost:"مفقود", found:"موجود", type:"النوع", category:"الفئة", location:"الموقع", photo:"صورة", optional:"(اختياري)", yourName:"اسمك", contactEmail:"بريد التواصل", description:"وصف", report:"الإبلاغ عن عنصر", submit:"إرسال", iLost:"🔴 لقد فقدت", iFound:"🟢 لقد وجدت", statsLost:"مفقودة", statsFound:"موجودة", all:"الكل", categories:{ all:"الكل", electronics:"إلكترونيات", clothing:"ملابس", documents:"وثائق", keys:"مفاتيح", bag:"حقيبة", other:"أخرى", workshop:"ورشة عمل", conference:"مؤتمر", sports:"رياضة", cultural:"ثقافي", academic:"أكاديمي", club:"نادي", announcement:"إعلان" } },
    news:{ title:"أخبار الحرم الجامعي", postArticle:"نشر مقال", noArticles:"لا توجد مقالات حتى الآن.", trending:"الأكثر انتشاراً", subscribe:"اشتراك", weeklyBriefing:"النشرة الأسبوعية", editArticle:"تعديل المقال", recentArticles:"المقالات الأخيرة", featured:"مميز", category:"الفئة", summary:"ملخص", content:"المحتوى", title2:"العنوان", noCategory:"لا توجد مقالات في هذه الفئة.", firstArticle:"أول مقال", publish:"نشر", receiveNews:"تلقّ أخبار الحرم كل يوم اثنين صباحاً.", yourEmail:"بريدك@estin.dz", subscribed:"✓ مشترك!" },
    schedule:{ title:"الجدول الزمني الأسبوعي", addSession:"إضافة حصة", noSlots:"لا توجد حصص.", cancelSession:"إلغاء الحصة", restoreSession:"استعادة", editSession:"تعديل الحصة", deleteConfirm:"حذف هذه الحصة؟", course:"المادة", code:"الرمز", professor:"الأستاذ", room:"القاعة", day:"اليوم", start:"البداية", end:"النهاية", type:"النوع", year:"السنة", group:"المجموعة", speciality:"التخصص", reason:"سبب (اختياري)...", confirm:"تأكيد الإلغاء", free:"حر", legend:"مفتاح الألوان", cancelled:"ملغى", semester:"الفصل", days:["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس"], specs:{ CS:"الأمن السيبراني", AI:"الذكاء الاصطناعي", IOT:"إنترنت الأشياء" }, coursePlaceholder:"مثال: الجبر الخطي", cancelNotify:"سيتم إخطار الطلاب بهذا الإلغاء." },
    profile:{ title:"ملفي الشخصي", editProfile:"تعديل الملف", save:"حفظ التغييرات", saving:"جارٍ الحفظ...", saved:"تم حفظ الملف بنجاح!", permissions:"صلاحياتي", account:"الحساب", personalInfo:"المعلومات الشخصية", updateDetails:"حدّث بيانات ملفك الجامعي.", fullName:"الاسم الكامل", email:"البريد الإلكتروني", academicYear:"السنة الدراسية", section:"الشعبة", studentId:"رقم التسجيل", studentIdOptional:"رقم التسجيل (اختياري)", department:"القسم", titleLabel:"اللقب", linkedAccount:"حساب Google المرتبط والصلاحيات.", googleAccount:"حساب Google", connected:"متصل", viewEvents:"عرض الفعاليات", viewSchedule:"عرض الجدول الزمني", reportLostFound:"الإبلاغ عن مفقودات", createEvents:"إنشاء فعاليات", manageAttendance:"إدارة الحضور", editSchedule:"تعديل الجدول", adminPanel:"لوحة الإدارة" },
    about:{ title:"حول ESTIN", badge:"حول ESTIN", heroTitle:"المدرسة العليا لتكنولوجيات المعلومات والرقمنة", heroSub:"تقع في أميزور، بجاية — ESTIN هي المدرسة العليا الجزائرية المتخصصة في تكنولوجيا المعلومات، تُخرّج جيل المبتكرين منذ 2018.", visitSite:"زيارة estin.dz ↗", mission:"مهمتنا", missionText:"تكوين مهندسين متخصصين في علوم الحاسوب وتكنولوجيا المعلومات، قادرين على الابتكار والمساهمة في التحول الرقمي للجزائر.", vision:"رؤيتنا", visionText:"أن نصبح مركزاً متميزاً معترفاً به وطنياً ودولياً في البحث العلمي ونقل التكنولوجيا وتكوين مهندسي الرقمنة.", specialities:"تخصصاتنا الثلاثة", students:"طالب", classrooms:"قاعة دراسية", labs:"مخبر بحث", specs:"تخصص", madeWith:"صُنع بمحبة من", teamSub:"فريق من ستة طلاب ESTIN بنوا هذه المنصة من الصفر.", contactInfo:"معلومات الاتصال", address:"العنوان", administration:"الإدارة", academic:"شؤون الطلبة", clubs:"أندية الطلبة" },
    admin:{ title:"لوحة الإدارة", loggedAs:"تسجيل الدخول بـ", overview:"نظرة عامة", events:"الفعاليات", lostFound:"المفقودات", news:"الأخبار", totalUsers:"مجموع المستخدمين", attendanceLogs:"سجلات الحضور", recentEvents:"الفعاليات الأخيرة", openLostFound:"المفقودات المفتوحة", allEvents:"كل الفعاليات", allLostFound:"كل عناصر المفقودات", allNews:"كل المقالات", noEvents:"لا توجد فعاليات.", noItems:"لا توجد عناصر.", noArticles:"لا توجد مقالات.", title2:"العنوان", kind:"النوع", location:"الموقع", date:"التاريخ", registered:"مسجل", type:"النوع", category:"الفئة", reporter:"المُبلّغ", status:"الحالة", author:"الكاتب", featured:"مميز", published:"منشور", actions:"إجراءات", loading:"جارٍ تحميل بيانات الإدارة..." },
    roles:{ student:"طالب/ة", professor:"أستاذ/ة / إدارة", club_member:"عضو نادي", administration:"الإدارة", admin:"مدير" },
    common:{ cancel:"إلغاء", delete:"حذف", edit:"تعديل", save:"حفظ", loading:"جارٍ التحميل...", confirm:"تأكيد", back:"رجوع →", all:"الكل", week:"أسبوع", list:"قائمة", search:"بحث...", signOut:"تسجيل الخروج", viewAll:"عرض الكل", today:"اليوم", upcoming:"قادمة", loadingWorkspace:"جارٍ تحميل مساحة العمل الخاصة بك...", fullBoard:"اللوحة الكاملة" },
    themes:{ light:"فاتح", dark:"داكن", grey:"رمادي", color:"لون الواجهة" },
    roleSelect:{ hello:"مرحباً، {name}!", subtitle:"أخبرنا بدورك للوصول إلى منصة ESTIN.", iAmStudent:"أنا طالب/ة", studentDesc:"الجدول الزمني، الفعاليات، المفقودات والأخبار.", iAmProfessor:"أنا أستاذ/ة / إدارة", professorDesc:"الحضور، الجداول الزمنية، الفعاليات والأخبار.", back:"رجوع →", detected:"تم الكشف من بريدك الإلكتروني — يرجى التحقق.", academicYear:"السنة الدراسية", speciality:"التخصص", group:"المجموعة", studentId:"رقم التسجيل", matricule:"مثال: 230012", title:"اللقب", dept:"القسم", clubQuestion:"هل أنت عضو في نادٍ؟", clubDesc:"إذا كنت عضواً في نادٍ ESTIN، يمكنك ربط حسابك بحساب النادي لنشر الفعاليات.", inClub:"نعم، أنا في نادٍ", inClubDesc:"أريد ربط حساب النادي", noClub:"لا، أنا طالب عادي", noClubDesc:"الوصول القياسي للحرم", clubEmailTitle:"بريد ناديك الإلكتروني", clubEmailDesc:"أدخل العنوان الرسمي لناديك (صيغة: اسم_النادي@estin.dz). يجب أن يكون مختلفاً عن عنوانك الشخصي.", clubEmailPlaceholder:"مثال: soai@estin.dz", skip:"تخطي هذه الخطوة", saving:"جارٍ الحفظ...", next:"التالي →", continue:"متابعة →", finish:"إنهاء →" },
    login:{ title:"Estinvents", subtitle:"منصة حرم ESTIN", portal:"بوابة الطلاب والأساتذة", serverOnline:"الخادم متصل", serverOffline:"الخادم غير متصل — شغّل الخادم الخلفي", authenticating:"جارٍ المصادقة...", footerNote:"سجّل الدخول بعنوان @estin.dz. يمكن لجميع طلاب وأساتذة ESTIN الوصول إلى المنصة.", returnHome:"العودة للصفحة الرئيسية", continueGoogle:"المتابعة مع Google" },
    landing:{ heroKicker:"منصة Estinvents · ESTIN بجاية", heroTitle:"حرمك الجامعي،", heroTitleSpan:"في مكان واحد.", heroSub:"الجداول وحضور الأساتذة والفعاليات والمفقودات وأخبار الحرم — كل ذلك في منصة واحدة.", getStarted:"ابدأ الآن", learnMore:"اعرف أكثر", ecosystem:"النظام البيئي", ecosystemTitle:"كل ما تحتاجه", ecosystemSub:"وحدات الحرم الجامعي مصممة لتجربة طالب ESTIN الأكاديمية الحديثة.", privacy:"الخصوصية", terms:"الشروط" },
  },
};


/* ── Copy added by the Glass redesign (merged into T below) ──── */
const UI_EXTRA = {
  en: { ui: {
    campus:"Campus", academic:"Academic", services:"Services",
    home:"Home", boardTag:"Campus board", campusOpen:"Campus open",
    facultyNow:"Faculty right now", boardToday:"Today on campus", rightNow:"On campus now",
    thisWeek:"This week", pulse:"Campus pulse", upNext:"Up next", startsIn:"until start",
    join:"Join room", semester:"Semester", weekLoad:"Week load", clubs:"Active clubs",
    live:"Live", next:"Up next", done:"Done", enter:"Enter", signup:"Sign up",
    color:"Interface color", language:"Language", appearance:"Appearance",
    appearanceNote:"Three themes, one accent color.", close:"Close",
    notifications:"Notifications", noNotifications:"No notifications",
    tapToCycle:"Click to change", byCategory:"By category", activity:"Recent activity",
    moderation:"Moderation queue", health:"Platform health", lastUpdate:"Updated at",
    export:"Export", readMore:"Read", reads:"reads", trending:"Trending", featured:"Featured",
    briefing:"Weekly briefing", receiveNews:"Campus news every Monday morning.",
    ctaTitle:"Ready to join the campus?",
    ctaSub:"Sign in with your @estin.dz address and find everything in one place.",
    adminSub:"Manage campus events, lost & found and announcements.",
    attendanceSub:"Live tracking of faculty, delays and cancellations.",
    lostSub:"Report a loss or recover what was handed in.",
    newsSub:"Announcements, results and official campus news.",
    eventsSub:"Workshops, conferences, clubs and competitions.",
    scheduleSub:"Your weekly sessions, live.",
    dashSub:"Everything happening on campus today.",
    profileSub:"Your account, appearance and campus details.",
    stats:{ faculty:"Faculty present", clubs:"Active clubs", events:"Events", lost:"Lost & found" },
    rate:"present", none:"Nothing yet", searchHint:"Search a course, room or event…",
    resolvedShort:"Resolved", contact:"Contact", newEvent:"New event", days:"days",
    dayShort:["Sun","Mon","Tue","Wed","Thu"],
  }},
  fr: { ui: {
    campus:"Campus", academic:"Académique", services:"Services",
    home:"Accueil", boardTag:"Tableau du campus", campusOpen:"Campus ouvert",
    facultyNow:"Enseignants maintenant", boardToday:"Séances du jour", rightNow:"Sur le campus maintenant",
    thisWeek:"Cette semaine", pulse:"Activité du campus", upNext:"Prochaine séance", startsIn:"avant le début",
    join:"Rejoindre la salle", semester:"Semestre", weekLoad:"Charge de la semaine", clubs:"Clubs actifs",
    live:"En cours", next:"À suivre", done:"Terminé", enter:"Entrer", signup:"S'inscrire",
    color:"Couleur d'interface", language:"Langue", appearance:"Apparence",
    appearanceNote:"Trois thèmes, une seule couleur d'accent.", close:"Fermer",
    notifications:"Notifications", noNotifications:"Aucune notification",
    tapToCycle:"Cliquez pour changer", byCategory:"Par catégorie", activity:"Activité récente",
    moderation:"File de modération", health:"État de la plateforme", lastUpdate:"Mis à jour à",
    export:"Exporter", readMore:"Lire", reads:"lectures", trending:"Tendances", featured:"À la une",
    briefing:"Bulletin hebdo", receiveNews:"Les actualités du campus chaque lundi matin.",
    ctaTitle:"Prêt à rejoindre le campus ?",
    ctaSub:"Connectez-vous avec votre adresse @estin.dz et retrouvez tout au même endroit.",
    adminSub:"Gérez les événements, les objets perdus et les actualités du campus.",
    attendanceSub:"Suivi en direct des enseignants, retards et annulations.",
    lostSub:"Signalez une perte ou retrouvez ce qui a été déposé.",
    newsSub:"Annonces, résultats et actualités officielles du campus.",
    eventsSub:"Ateliers, conférences, clubs et compétitions.",
    scheduleSub:"Vos séances de la semaine, en direct.",
    dashSub:"Tout ce qui se passe aujourd'hui sur le campus.",
    profileSub:"Votre compte, votre apparence et vos informations campus.",
    stats:{ faculty:"Enseignants présents", clubs:"Clubs actifs", events:"Événements", lost:"Objets perdus" },
    rate:"présence", none:"Rien pour l'instant", searchHint:"Rechercher un cours, une salle, un événement…",
    resolvedShort:"Résolu", contact:"Contacter", newEvent:"Nouvel événement", days:"jours",
    dayShort:["Dim","Lun","Mar","Mer","Jeu"],
  }},
  ar: { ui: {
    campus:"الحرم", academic:"الدراسة", services:"الخدمات",
    home:"الرئيسية", boardTag:"لوحة الحرم", campusOpen:"الحرم مفتوح",
    facultyNow:"الأساتذة الآن", boardToday:"حصص اليوم", rightNow:"في الحرم الآن",
    thisWeek:"هذا الأسبوع", pulse:"نشاط الحرم", upNext:"الحصة القادمة", startsIn:"حتى البداية",
    join:"انضم إلى القاعة", semester:"السداسي", weekLoad:"حجم الأسبوع", clubs:"أندية نشطة",
    live:"جارية", next:"قادمة", done:"انتهت", enter:"ادخل", signup:"إنشاء حساب",
    color:"لون الواجهة", language:"اللغة", appearance:"المظهر",
    appearanceNote:"ثلاثة أنماط، لون واحد.", close:"إغلاق",
    notifications:"الإشعارات", noNotifications:"لا توجد إشعارات",
    tapToCycle:"اضغط للتغيير", byCategory:"حسب الفئة", activity:"النشاط الأخير",
    moderation:"قائمة المراجعة", health:"حالة المنصة", lastUpdate:"آخر تحديث",
    export:"تصدير", readMore:"اقرأ", reads:"قراءة", trending:"الأكثر قراءة", featured:"مميز",
    briefing:"النشرة الأسبوعية", receiveNews:"أخبار الحرم كل يوم اثنين صباحاً.",
    ctaTitle:"جاهز للانضمام؟",
    ctaSub:"سجّل الدخول بعنوان @estin.dz وستجد كل شيء في مكان واحد.",
    adminSub:"إدارة الفعاليات والمفقودات وأخبار الحرم.",
    attendanceSub:"متابعة مباشرة للأساتذة والتأخير والإلغاء.",
    lostSub:"أبلغ عن فقدان أو استرجع ما تم إيداعه.",
    newsSub:"إعلانات ونتائج وأخبار الحرم الرسمية.",
    eventsSub:"ورش، مؤتمرات، أندية ومسابقات.",
    scheduleSub:"حصص أسبوعك، مباشرة.",
    dashSub:"كل ما يحدث اليوم في الحرم.",
    profileSub:"حسابك ومظهرك ومعلوماتك الجامعية.",
    stats:{ faculty:"أساتذة حاضرون", clubs:"أندية نشطة", events:"فعاليات", lost:"مفقودات" },
    rate:"حضور", none:"لا شيء بعد", searchHint:"ابحث عن مقياس أو قاعة أو فعالية…",
    resolvedShort:"حُلّت", contact:"تواصل", newEvent:"فعالية جديدة", days:"أيام",
    dayShort:["أحد","اثنين","ثلاثاء","أربعاء","خميس"],
  }},
};
for (const l of ["en","fr","ar"]) Object.assign(T[l], UI_EXTRA[l]);

function getStored(key, fallback, valid) {
  if (typeof window === "undefined") return fallback;
  try {
    const v = window.localStorage.getItem(key);
    return valid.includes(v) ? v : fallback;
  } catch (e) {
    console.warn("localStorage is restricted:", e);
    return fallback;
  }
}

function applyThemeVars(accentKey, mode) {
  const A  = ACCENT_COLORS[accentKey] || ACCENT_COLORS.teal;
  const P  = THEMES[mode] || THEMES.dark;
  const accent = A.hex;
  const onac   = onText(accent);
  const root   = document.documentElement;

  const V = {
    "--bg": P.bg, "--txt": P.txt, "--txt2": P.txt2, "--txt3": P.txt3,
    "--surf": P.surf, "--surf2": P.surf2, "--brd": P.brd, "--chip": P.chip,
    "--spec": P.spec, "--grid": P.grid, "--gshadow": P.shdw,
    "--glass-sheen": P.sheen, "--glass-edge": P.edge, "--glass-underedge": P.underedge,
    "--headerBg": P.header, "--wall": P.wall, "--gb": "40px",

    "--accent": accent, "--onac": onac,
    "--accent2":    mix(accent, "#FFFFFF", 0.30),
    "--accentSoft": mix(accent, "#000000", 0.32),
    "--accentDark": mix(accent, "#000000", 0.62),
    "--accentDark2":mix(accent, "#000000", 0.28),
    "--acsoft":  rgba(accent, mode === "light" ? 0.15 : 0.17),
    "--b1":      rgba(accent, mode === "light" ? 0.85 : 0.30),
    "--b2":      rgba(accent, mode === "light" ? 0.70 : 0.22),
    "--b3":      rgba(accent, mode === "light" ? 0.55 : 0.17),
    "--b4":      rgba(accent, mode === "light" ? 0.42 : 0.13),
    "--vig": mode === "light" ? "rgba(14,17,24,.05)" : "rgba(0,0,0,.30)",

    "--gap": "clamp(10px,1.5vw,18px)",

    /* legacy aliases kept so any un-migrated markup still renders */
    "--primary": accent, "--primary-soft": rgba(accent, 0.15),
    "--primary-shadow": rgba(accent, 0.35),
    "--text": P.txt, "--text-muted": P.txt2, "--border": P.brd, "--surface": P.surf,
  };
  for (const k in V) root.style.setProperty(k, V[k]);
  root.style.colorScheme = mode === "light" ? "light" : "dark";
}

export function UiProvider({ children }) {
  const [theme,  setThemeState]  = useState(() => getStored(THEME_KEY,  "dark", ["light","dark","grey"]));
  const [lang,   setLangState]   = useState(() => getStored(LANG_KEY,   "fr",    ["en","fr","ar"]));
  const [accent, setAccentState] = useState(() => getStored(ACCENT_KEY, "teal",  Object.keys(ACCENT_COLORS)));

  useLayoutEffect(() => {
    const html = document.documentElement;
    html.classList.remove("dark","grey");
    html.removeAttribute("data-theme");
    if (theme === "dark") { html.classList.add("dark"); html.setAttribute("data-theme","dark"); }
    else if (theme === "grey") { html.classList.add("grey"); html.setAttribute("data-theme","grey"); }
    else { html.setAttribute("data-theme","light"); }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}
  }, [theme]);

  useLayoutEffect(() => {
    applyThemeVars(accent, theme);
    try {
      localStorage.setItem(ACCENT_KEY, accent);
    } catch (e) {}
  }, [accent, theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir  = lang === "ar" ? "rtl" : "ltr";
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch (e) {}
  }, [lang]);

  const setTheme  = (v) => setThemeState(["light","dark","grey"].includes(v) ? v : "light");
  const setLang   = (v) => setLangState(["en","fr","ar"].includes(v) ? v : "fr");
  const setAccent = (v) => setAccentState(ACCENT_COLORS[v] ? v : "teal");
  const toggleTheme = () => setThemeState(p => p === "light" ? "dark" : p === "dark" ? "grey" : "light");

  function t(key, vars) {
    const parts   = key.split(".");
    const resolve = (obj) => parts.reduce((acc, p) => acc?.[p], obj);
    let value = resolve(T[lang]) ?? resolve(T.fr) ?? resolve(T.en) ?? key;
    if (vars && typeof value === "string") {
      value = value.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
    }
    return value;
  }

  const isRTL = lang === "ar";
  const accentHex  = (ACCENT_COLORS[accent] || ACCENT_COLORS.teal).hex;
  const accentName = (() => {
    const a = ACCENT_COLORS[accent] || ACCENT_COLORS.teal;
    return lang === "fr" ? a.fr : lang === "ar" ? a.ar : a.name;
  })();

  return (
    <UiContext.Provider value={{ theme, setTheme, toggleTheme, lang, setLang, accent, setAccent, t, ACCENT_COLORS, THEMES, TONE, accentHex, accentName, isRTL, dir: isRTL ? "rtl" : "ltr" }}>
      {children}
    </UiContext.Provider>
  );
}

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error("useUi must be used within UiProvider");
  return ctx;
}
