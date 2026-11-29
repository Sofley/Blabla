// Interface strings. Learning content stays in Russian as the base language.
const S = {
  ru: {
    home: 'Главная', langs: 'Языки', it: 'IT', tests: 'Тесты', profile: 'Профиль',
    morning: 'Доброе утро', day: 'Добрый день', evening: 'Добрый вечер',
    online: 'онлайн', offline: 'офлайн', dayOf: 'День {n} из 60', series: 'Серия: {n} дн.',
    concepts: 'понятий', itTopics: 'тем по коду', secLessons: 'уроков защиты',
    wordOfDay: 'Слово дня', tapToLearn: 'нажмите, чтобы учить', todayPlan: 'План на сегодня',
    planLang: 'Языки: новые понятия', planIt: 'IT: тема дня на 4 языках', planReview: 'Повторение карточек',
    planSec: 'Урок кибербезопасности', console: 'IT-консоль', safeTip: 'Совет по безопасности',
    settings: 'Настройки', screen: 'Экран и виджеты', back: 'Назад', next: 'Дальше', know: 'Знаю', repeat: 'Повторить',
    start: 'Начать', replay: 'Повторить', create: 'Создать аккаунт', name: 'Ваше имя', email: 'Email (необязательно)',
    uiLang: 'Язык интерфейса', restore: 'Восстановить из резервной копии', update: 'Доступна версия {v}', download: 'Скачать',
    allPlan: 'План на 60 дней', review: 'Повторение', security: 'Кибербезопасность', project: 'Проект: сайт-визитка',
    theme: 'Тема', light: 'Светлая', dark: 'Тёмная', auto: 'Авто (по фону)', background: 'Фон', themes: 'Фоны по языкам',
    widgets: 'Виджеты на главной', offlineSync: 'Офлайн и обновления', avatar: 'Аватар', status: 'Статус', logout: 'Сбросить аккаунт',
    checkUpdates: 'Проверить обновления', backup: 'Резервная копия', run: 'Запустить', hint: 'Подсказка', done: 'Готово',
  },
  en: {
    home: 'Home', langs: 'Languages', it: 'IT', tests: 'Tests', profile: 'Profile',
    morning: 'Good morning', day: 'Good afternoon', evening: 'Good evening',
    online: 'online', offline: 'offline', dayOf: 'Day {n} of 60', series: 'Streak: {n} d',
    concepts: 'concepts', itTopics: 'code topics', secLessons: 'security lessons',
    wordOfDay: 'Word of the day', tapToLearn: 'tap to learn', todayPlan: "Today's plan",
    planLang: 'Languages: new concepts', planIt: 'IT: topic in 4 languages', planReview: 'Flashcard review',
    planSec: 'Cybersecurity lesson', console: 'IT console', safeTip: 'Security tip',
    settings: 'Settings', screen: 'Screen & widgets', back: 'Back', next: 'Next', know: 'I know', repeat: 'Again',
    start: 'Start', replay: 'Replay', create: 'Create account', name: 'Your name', email: 'Email (optional)',
    uiLang: 'Interface language', restore: 'Restore from backup', update: 'Version {v} is available', download: 'Download',
    allPlan: '60-day plan', review: 'Review', security: 'Cybersecurity', project: 'Project: business card site',
    theme: 'Theme', light: 'Light', dark: 'Dark', auto: 'Auto (by background)', background: 'Background', themes: 'Language backgrounds',
    widgets: 'Home widgets', offlineSync: 'Offline & updates', avatar: 'Avatar', status: 'Status', logout: 'Reset account',
    checkUpdates: 'Check for updates', backup: 'Backup', run: 'Run', hint: 'Hint', done: 'Done',
  },
  ar: {
    home: 'الرئيسية', langs: 'اللغات', it: 'البرمجة', tests: 'الاختبارات', profile: 'الملف',
    morning: 'صباح الخير', day: 'نهارك سعيد', evening: 'مساء الخير',
    online: 'متصل', offline: 'غير متصل', dayOf: 'اليوم {n} من 60', series: 'متتالية: {n}',
    concepts: 'مفهوم', itTopics: 'موضوع برمجة', secLessons: 'درس أمان',
    wordOfDay: 'كلمة اليوم', tapToLearn: 'اضغط للتعلّم', todayPlan: 'خطة اليوم',
    planLang: 'اللغات: مفاهيم جديدة', planIt: 'البرمجة: موضوع اليوم', planReview: 'مراجعة البطاقات',
    planSec: 'درس الأمن السيبراني', console: 'وحدة البرمجة', safeTip: 'نصيحة أمان',
    settings: 'الإعدادات', screen: 'الشاشة والأدوات', back: 'رجوع', next: 'التالي', know: 'أعرف', repeat: 'كرّر',
    start: 'ابدأ', replay: 'أعِد', create: 'إنشاء حساب', name: 'اسمك', email: 'البريد (اختياري)',
    uiLang: 'لغة الواجهة', restore: 'استعادة من نسخة احتياطية', update: 'الإصدار {v} متاح', download: 'تنزيل',
    allPlan: 'خطة 60 يومًا', review: 'مراجعة', security: 'الأمن السيبراني', project: 'مشروع: موقع بطاقة',
    theme: 'المظهر', light: 'فاتح', dark: 'داكن', auto: 'تلقائي (حسب الخلفية)', background: 'الخلفية', themes: 'خلفيات اللغات',
    widgets: 'أدوات الرئيسية', offlineSync: 'بدون اتصال والتحديثات', avatar: 'الصورة الرمزية', status: 'الحالة', logout: 'إعادة ضبط الحساب',
    checkUpdates: 'التحقق من التحديثات', backup: 'نسخة احتياطية', run: 'تشغيل', hint: 'تلميح', done: 'تم',
  },
};

let lang = 'ru';
export function setLang(l) {
  lang = S[l] ? l : 'ru';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
export function t(key, vars) {
  let s = (S[lang] && S[lang][key]) || S.ru[key] || key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
  return s;
}
