"""Extra learning material merged into content.json by build_content.py.

USES: for each word — a colloquial (разговорный) and a formal/written
(письменный) example. Tuple order: ru, uz, en, tr, ar, arT, zh, zhT.
GRAMMAR: for each week and language — a short rule and examples
(text, transliteration or "", Russian translation).
"""

USES = {
    # ---- week 1 ----
    "здравствуйте": (
        ("Привет! Как дела?", "Salom! Qalaysan?", "Hi! How are you?", "Merhaba! Nasılsın?", "مرحبا! كيف حالك؟", "marḥaban! kayfa ḥāluk?", "你好！最近怎么样？", "Nǐ hǎo! Zuìjìn zěnmeyàng?"),
        ("Здравствуйте! Рад вас видеть.", "Assalomu alaykum! Sizni ko'rganimdan xursandman.", "Hello! It is a pleasure to see you.", "Merhaba! Sizi gördüğüme memnun oldum.", "السلام عليكم! سعيد برؤيتك.", "as-salāmu ʿalaykum! saʿīdun bi-ruʾyatik.", "您好！很高兴见到您。", "Nín hǎo! Hěn gāoxìng jiàndào nín."),
    ),
    "спасибо": (
        ("Спасибо большое!", "Katta rahmat!", "Thanks a lot!", "Çok sağ ol!", "شكرا جزيلا!", "shukran jazīlan!", "太谢谢了！", "Tài xièxie le!"),
        ("Благодарим вас за помощь.", "Yordamingiz uchun rahmat.", "Thank you for your help.", "Yardımınız için teşekkür ederiz.", "شكرا لكم على المساعدة.", "shukran lakum ʿalā l-musāʿada.", "感谢您的帮助。", "Gǎnxiè nín de bāngzhù."),
    ),
    "да": (
        ("Да, конечно!", "Ha, albatta!", "Yeah, sure!", "Evet, tabii!", "نعم، طبعا!", "naʿam, ṭabʿan!", "对，当然！", "Duì, dāngrán!"),
        ("Да, это верно.", "Ha, bu to'g'ri.", "Yes, that is correct.", "Evet, bu doğru.", "نعم، هذا صحيح.", "naʿam, hādhā ṣaḥīḥ.", "是的，这是对的。", "Shì de, zhè shì duì de."),
    ),
    "нет": (
        ("Нет, спасибо.", "Yo'q, rahmat.", "No, thanks.", "Hayır, teşekkürler.", "لا، شكرا.", "lā, shukran.", "不用了，谢谢。", "Bú yòng le, xièxie."),
        ("Нет, это не так.", "Yo'q, bunday emas.", "No, that is not the case.", "Hayır, öyle değil.", "لا، ليس كذلك.", "lā, laysa kadhālik.", "不，不是这样的。", "Bù, bú shì zhèyàng de."),
    ),
    "до свидания": (
        ("Пока, до завтра!", "Xayr, ertagacha!", "Bye, see you tomorrow!", "Hoşça kal, yarın görüşürüz!", "مع السلامة، إلى الغد!", "maʿa s-salāma, ilā l-ghad!", "再见，明天见！", "Zàijiàn, míngtiān jiàn!"),
        ("До свидания, всего доброго.", "Xayr, sizga omad tilayman.", "Goodbye, all the best.", "Hoşça kalın, iyi günler.", "مع السلامة، في أمان الله.", "maʿa s-salāma, fī amāni llāh.", "再见，祝您一切顺利。", "Zàijiàn, zhù nín yíqiè shùnlì."),
    ),
    "я": (
        ("Я Али.", "Men Aliman.", "I'm Ali.", "Ben Ali'yim.", "أنا علي.", "anā ʿAlī.", "我是阿里。", "Wǒ shì Ālǐ."),
        ("Я менеджер по производству.", "Men ishlab chiqarish menejeriman.", "I am a production manager.", "Ben üretim müdürüyüm.", "أنا مدير الإنتاج.", "anā mudīru l-intāj.", "我是生产经理。", "Wǒ shì shēngchǎn jīnglǐ."),
    ),
    "ты": (
        ("Ты откуда?", "Sen qayerdansan?", "Where are you from?", "Sen nerelisin?", "من أين أنت؟", "min ayna anta?", "你是哪里人？", "Nǐ shì nǎlǐ rén?"),
        ("Вы говорите по-английски?", "Siz inglizcha gapirasizmi?", "Do you speak English?", "İngilizce konuşuyor musunuz?", "هل تتكلم الإنجليزية؟", "hal tatakallamu l-injilīziyya?", "您会说英语吗？", "Nín huì shuō Yīngyǔ ma?"),
    ),
    "он / она": (
        ("Она моя сестра.", "U mening singlim.", "She's my sister.", "O benim kız kardeşim.", "هي أختي.", "hiya ukhtī.", "她是我妹妹。", "Tā shì wǒ mèimei."),
        ("Он работает в нашей компании.", "U bizning kompaniyamizda ishlaydi.", "He works at our company.", "O bizim şirketimizde çalışıyor.", "هو يعمل في شركتنا.", "huwa yaʿmalu fī sharikatinā.", "他在我们公司工作。", "Tā zài wǒmen gōngsī gōngzuò."),
    ),
    "мы": (
        ("Мы дома.", "Biz uydamiz.", "We're at home.", "Biz evdeyiz.", "نحن في البيت.", "naḥnu fī l-bayt.", "我们在家。", "Wǒmen zài jiā."),
        ("Мы рады сотрудничеству.", "Biz hamkorlikdan xursandmiz.", "We are glad to cooperate.", "İş birliğinden memnunuz.", "نحن سعداء بالتعاون.", "naḥnu suʿadāʾu bi-t-taʿāwun.", "我们很高兴合作。", "Wǒmen hěn gāoxìng hézuò."),
    ),
    "они": (
        ("Они мои друзья.", "Ular mening do'stlarim.", "They're my friends.", "Onlar benim arkadaşlarım.", "هم أصدقائي.", "hum aṣdiqāʾī.", "他们是我的朋友。", "Tāmen shì wǒ de péngyou."),
        ("Они прибудут завтра.", "Ular ertaga yetib kelishadi.", "They will arrive tomorrow.", "Onlar yarın gelecekler.", "هم سيصلون غدا.", "hum sa-yaṣilūna ghadan.", "他们明天到达。", "Tāmen míngtiān dàodá."),
    ),
    "один": (
        ("Один кофе, пожалуйста.", "Bitta kofe, iltimos.", "One coffee, please.", "Bir kahve, lütfen.", "قهوة واحدة من فضلك.", "qahwa wāḥida min faḍlik.", "一杯咖啡，谢谢。", "Yì bēi kāfēi, xièxie."),
        ("У нас один склад.", "Bizda bitta ombor bor.", "We have one warehouse.", "Bir depomuz var.", "لدينا مستودع واحد.", "ladaynā mustawdaʿ wāḥid.", "我们有一个仓库。", "Wǒmen yǒu yí ge cāngkù."),
    ),
    "два": (
        ("Два чая!", "Ikkita choy!", "Two teas!", "İki çay!", "كوبان من الشاي!", "kūbāni mina sh-shāy!", "两杯茶！", "Liǎng bēi chá!"),
        ("Встреча длится два часа.", "Uchrashuv ikki soat davom etadi.", "The meeting lasts two hours.", "Toplantı iki saat sürüyor.", "يستمر الاجتماع ساعتين.", "yastamirru l-ijtimāʿu sāʿatayn.", "会议持续两个小时。", "Huìyì chíxù liǎng ge xiǎoshí."),
    ),
    "три": (
        ("У меня три брата.", "Mening uchta akam bor.", "I've got three brothers.", "Üç kardeşim var.", "عندي ثلاثة إخوة.", "ʿindī thalāthatu ikhwa.", "我有三个兄弟。", "Wǒ yǒu sān ge xiōngdì."),
        ("Доставка занимает три дня.", "Yetkazib berish uch kun davom etadi.", "Delivery takes three days.", "Teslimat üç gün sürer.", "يستغرق التوصيل ثلاثة أيام.", "yastaghriqu t-tawṣīlu thalāthata ayyām.", "送货需要三天。", "Sònghuò xūyào sān tiān."),
    ),
    "четыре": (
        ("Нас четверо.", "Biz to'rt kishimiz.", "There are four of us.", "Dört kişiyiz.", "نحن أربعة.", "naḥnu arbaʿa.", "我们有四个人。", "Wǒmen yǒu sì ge rén."),
        ("Встреча в четыре часа.", "Uchrashuv soat to'rtda.", "The meeting is at four o'clock.", "Toplantı saat dörtte.", "الاجتماع في الساعة الرابعة.", "al-ijtimāʿu fī s-sāʿati r-rābiʿa.", "会议在四点。", "Huìyì zài sì diǎn."),
    ),
    "пять": (
        ("Дай пять минут.", "Besh daqiqa ber.", "Give me five minutes.", "Bana beş dakika ver.", "أعطني خمس دقائق.", "aʿṭinī khamsa daqāʾiq.", "给我五分钟。", "Gěi wǒ wǔ fēnzhōng."),
        ("Мы работаем пять дней в неделю.", "Biz haftada besh kun ishlaymiz.", "We work five days a week.", "Haftada beş gün çalışıyoruz.", "نعمل خمسة أيام في الأسبوع.", "naʿmalu khamsata ayyāmin fī l-usbūʿ.", "我们每周工作五天。", "Wǒmen měi zhōu gōngzuò wǔ tiān."),
    ),
    "шесть": (
        ("Встаю в шесть.", "Oltida turaman.", "I get up at six.", "Altıda kalkarım.", "أستيقظ في السادسة.", "astayqiẓu fī s-sādisa.", "我六点起床。", "Wǒ liù diǎn qǐchuáng."),
        ("Срок поставки — шесть недель.", "Yetkazib berish muddati — olti hafta.", "The delivery time is six weeks.", "Teslim süresi altı haftadır.", "مدة التسليم ستة أسابيع.", "muddatu t-taslīmi sittatu asābīʿ.", "交货期是六周。", "Jiāohuò qī shì liù zhōu."),
    ),
    "семь": (
        ("В неделе семь дней.", "Haftada yetti kun bor.", "There are seven days in a week.", "Haftada yedi gün var.", "في الأسبوع سبعة أيام.", "fī l-usbūʿi sabʿatu ayyām.", "一个星期有七天。", "Yí ge xīngqī yǒu qī tiān."),
        ("Заказ отправлен семь дней назад.", "Buyurtma yetti kun oldin jo'natilgan.", "The order was sent seven days ago.", "Sipariş yedi gün önce gönderildi.", "أُرسل الطلب قبل سبعة أيام.", "ursila ṭ-ṭalabu qabla sabʿati ayyām.", "订单七天前已发出。", "Dìngdān qī tiān qián yǐ fāchū."),
    ),
    "восемь": (
        ("Работаю до восьми.", "Sakkizgacha ishlayman.", "I work till eight.", "Sekize kadar çalışıyorum.", "أعمل حتى الثامنة.", "aʿmalu ḥattā th-thāmina.", "我工作到八点。", "Wǒ gōngzuò dào bā diǎn."),
        ("Рабочий день — восемь часов.", "Ish kuni sakkiz soat.", "The working day is eight hours.", "İş günü sekiz saattir.", "يوم العمل ثماني ساعات.", "yawmu l-ʿamali thamānī sāʿāt.", "工作日是八个小时。", "Gōngzuòrì shì bā ge xiǎoshí."),
    ),
    "девять": (
        ("Позвони в девять.", "Soat to'qqizda qo'ng'iroq qil.", "Call me at nine.", "Dokuzda ara.", "اتصل بي في التاسعة.", "ittaṣil bī fī t-tāsiʿa.", "九点给我打电话。", "Jiǔ diǎn gěi wǒ dǎ diànhuà."),
        ("Офис открывается в девять утра.", "Ofis ertalab soat to'qqizda ochiladi.", "The office opens at nine a.m.", "Ofis sabah dokuzda açılır.", "يفتح المكتب في التاسعة صباحا.", "yaftaḥu l-maktabu fī t-tāsiʿati ṣabāḥan.", "办公室早上九点开门。", "Bàngōngshì zǎoshang jiǔ diǎn kāimén."),
    ),
    "десять": (
        ("Ещё десять минут!", "Yana o'n daqiqa!", "Ten more minutes!", "On dakika daha!", "عشر دقائق أخرى!", "ʿashru daqāʾiqa ukhrā!", "再等十分钟！", "Zài děng shí fēnzhōng!"),
        ("Мы отгрузили десять тонн.", "Biz o'n tonna jo'natdik.", "We have shipped ten tonnes.", "On ton sevk ettik.", "شحنّا عشرة أطنان.", "shaḥannā ʿasharata aṭnān.", "我们已经发了十吨货。", "Wǒmen yǐjīng fā le shí dūn huò."),
    ),
    "человек": (
        ("Он хороший человек.", "U yaxshi odam.", "He's a good guy.", "O iyi bir insan.", "هو إنسان طيب.", "huwa insānun ṭayyib.", "他是个好人。", "Tā shì ge hǎo rén."),
        ("В команде двадцать человек.", "Jamoada yigirma kishi bor.", "There are twenty people on the team.", "Ekipte yirmi kişi var.", "في الفريق عشرون شخصا.", "fī l-farīqi ʿishrūna shakhṣan.", "团队有二十个人。", "Tuánduì yǒu èrshí ge rén."),
    ),
    "мужчина": (
        ("Этот мужчина — мой сосед.", "Bu erkak — qo'shnim.", "That guy is my neighbour.", "Bu adam komşum.", "هذا الرجل جاري.", "hādhā r-rajulu jārī.", "这个男人是我的邻居。", "Zhège nánrén shì wǒ de línjū."),
        ("Уважаемые дамы и господа!", "Hurmatli xonimlar va janoblar!", "Ladies and gentlemen!", "Sayın bayanlar ve baylar!", "سيداتي وسادتي!", "sayyidātī wa sādatī!", "女士们，先生们！", "Nǚshìmen, xiānshengmen!"),
    ),
    "женщина": (
        ("Эта женщина — врач.", "Bu ayol shifokor.", "That woman is a doctor.", "Bu kadın doktor.", "هذه المرأة طبيبة.", "hādhihi l-marʾatu ṭabība.", "这个女人是医生。", "Zhège nǚrén shì yīshēng."),
        ("Компанией руководит женщина.", "Kompaniyani ayol kishi boshqaradi.", "The company is run by a woman.", "Şirketi bir kadın yönetiyor.", "تدير الشركةَ امرأةٌ.", "tudīru sh-sharikata mraʾa.", "公司由一位女士管理。", "Gōngsī yóu yí wèi nǚshì guǎnlǐ."),
    ),
    "друг": (
        ("Это мой лучший друг.", "Bu mening eng yaqin do'stim.", "This is my best friend.", "Bu benim en iyi arkadaşım.", "هذا أعز أصدقائي.", "hādhā aʿazzu aṣdiqāʾī.", "这是我最好的朋友。", "Zhè shì wǒ zuì hǎo de péngyou."),
        ("Мы надёжные партнёры и друзья.", "Biz ishonchli hamkorlar va do'stlarmiz.", "We are reliable partners and friends.", "Biz güvenilir ortaklar ve dostlarız.", "نحن شركاء وأصدقاء موثوقون.", "naḥnu shurakāʾu wa aṣdiqāʾu mawthūqūn.", "我们是可靠的伙伴和朋友。", "Wǒmen shì kěkào de huǒbàn hé péngyou."),
    ),
    "имя": (
        ("Как тебя зовут?", "Isming nima?", "What's your name?", "Adın ne?", "ما اسمك؟", "mā smuk?", "你叫什么名字？", "Nǐ jiào shénme míngzi?"),
        ("Укажите ваше имя и фамилию.", "Ism va familiyangizni ko'rsating.", "Please state your first and last name.", "Lütfen adınızı ve soyadınızı yazın.", "يرجى كتابة الاسم واسم العائلة.", "yurjā kitābatu l-ismi wa smi l-ʿāʾila.", "请写上您的姓名。", "Qǐng xiěshang nín de xìngmíng."),
    ),
    "знать": (
        ("Не знаю.", "Bilmayman.", "I don't know.", "Bilmiyorum.", "لا أعرف.", "lā aʿrif.", "我不知道。", "Wǒ bù zhīdào."),
        ("Сообщите, пожалуйста, если знаете цену.", "Narxni bilsangiz, iltimos, xabar bering.", "Please let us know if you know the price.", "Fiyatı biliyorsanız lütfen bildirin.", "أخبرونا من فضلكم إذا كنتم تعرفون السعر.", "akhbirūnā min faḍlikum idhā kuntum taʿrifūna s-siʿr.", "如果您知道价格，请告诉我们。", "Rúguǒ nín zhīdào jiàgé, qǐng gàosu wǒmen."),
    ),
    "хотеть": (
        ("Хочу чай.", "Choy xohlayman.", "I want some tea.", "Çay istiyorum.", "أريد شايا.", "urīdu shāyan.", "我想喝茶。", "Wǒ xiǎng hē chá."),
        ("Мы хотели бы заказать ягоды.", "Biz rezavor mevalarga buyurtma bermoqchimiz.", "We would like to order berries.", "Orman meyvesi sipariş etmek istiyoruz.", "نودّ أن نطلب التوت.", "nawaddu an naṭluba t-tūt.", "我们想订购浆果。", "Wǒmen xiǎng dìnggòu jiāngguǒ."),
    ),
    "говорить": (
        ("Говори медленнее!", "Sekinroq gapir!", "Speak slower!", "Daha yavaş konuş!", "تكلّم ببطء!", "takallam bi-buṭʾ!", "说慢一点！", "Shuō màn yìdiǎn!"),
        ("Говорите, пожалуйста, медленнее.", "Iltimos, sekinroq gapiring.", "Could you please speak more slowly?", "Lütfen daha yavaş konuşur musunuz?", "من فضلك، تكلّم ببطء.", "min faḍlik, takallam bi-buṭʾ.", "请您说慢一点。", "Qǐng nín shuō màn yìdiǎn."),
    ),
    "понимать": (
        ("Понял!", "Tushundim!", "Got it!", "Anladım!", "فهمت!", "fahimt!", "明白了！", "Míngbai le!"),
        ("Я не совсем понимаю условия.", "Shartlarni to'liq tushunmayapman.", "I do not fully understand the terms.", "Şartları tam olarak anlamıyorum.", "لا أفهم الشروط تماما.", "lā afhamu sh-shurūṭa tamāman.", "我不太明白这些条件。", "Wǒ bú tài míngbai zhèxiē tiáojiàn."),
    ),
    "у меня есть": (
        ("У меня есть машина.", "Mening mashinam bor.", "I've got a car.", "Arabam var.", "عندي سيارة.", "ʿindī sayyāra.", "我有车。", "Wǒ yǒu chē."),
        ("У нашей компании есть склад в Бишкеке.", "Kompaniyamizning Bishkekda ombori bor.", "Our company has a warehouse in Bishkek.", "Şirketimizin Bişkek'te bir deposu var.", "لدى شركتنا مستودع في بيشكيك.", "ladā sharikatinā mustawdaʿun fī Bīshkīk.", "我们公司在比什凯克有仓库。", "Wǒmen gōngsī zài Bǐshíkǎikè yǒu cāngkù."),
    ),
    # ---- week 2 ----
    "семья": (
        ("Как семья?", "Oilang qalay?", "How's your family?", "Ailen nasıl?", "كيف العائلة؟", "kayfa l-ʿāʾila?", "家里人好吗？", "Jiālǐ rén hǎo ma?"),
        ("Это семейная компания.", "Bu oilaviy kompaniya.", "This is a family business.", "Bu bir aile şirketi.", "هذه شركة عائلية.", "hādhihi sharikatun ʿāʾiliyya.", "这是一家家族企业。", "Zhè shì yì jiā jiāzú qǐyè."),
    ),
    "мать": (
        ("Мама дома.", "Oyim uyda.", "Mom's at home.", "Annem evde.", "ماما في البيت.", "māmā fī l-bayt.", "妈妈在家。", "Māma zài jiā."),
        ("Моя мать — учитель.", "Onam o'qituvchi.", "My mother is a teacher.", "Annem öğretmendir.", "أمي معلّمة.", "ummī muʿallima.", "我母亲是老师。", "Wǒ mǔqīn shì lǎoshī."),
    ),
    "отец": (
        ("Папа на работе.", "Dadam ishda.", "Dad's at work.", "Babam işte.", "بابا في العمل.", "bābā fī l-ʿamal.", "爸爸在上班。", "Bàba zài shàngbān."),
        ("Мой отец работает инженером.", "Otam muhandis bo'lib ishlaydi.", "My father works as an engineer.", "Babam mühendis olarak çalışıyor.", "أبي يعمل مهندسا.", "abī yaʿmalu muhandisan.", "我父亲是工程师。", "Wǒ fùqīn shì gōngchéngshī."),
    ),
    "брат": (
        ("Мой младший брат учится.", "Ukam o'qiydi.", "My little brother is at school.", "Erkek kardeşim okuyor.", "أخي الصغير يدرس.", "akhī ṣ-ṣaghīru yadrus.", "我弟弟在上学。", "Wǒ dìdi zài shàngxué."),
        ("Мой старший брат работает в банке.", "Akam bankda ishlaydi.", "My elder brother works at a bank.", "Ağabeyim bankada çalışıyor.", "أخي الأكبر يعمل في البنك.", "akhī l-akbaru yaʿmalu fī l-bank.", "我哥哥在银行工作。", "Wǒ gēge zài yínháng gōngzuò."),
    ),
    "сестра": (
        ("Сестра звонит.", "Opam qo'ng'iroq qilyapti.", "My sis is calling.", "Ablam arıyor.", "أختي تتصل.", "ukhtī tattaṣil.", "姐姐打电话来了。", "Jiějie dǎ diànhuà lái le."),
        ("Моя сестра живёт в Ташкенте.", "Opam Toshkentda yashaydi.", "My sister lives in Tashkent.", "Ablam Taşkent'te yaşıyor.", "أختي تسكن في طشقند.", "ukhtī taskunu fī Ṭashqand.", "我姐姐住在塔什干。", "Wǒ jiějie zhù zài Tǎshígān."),
    ),
    "сын": (
        ("Сын, иди сюда!", "O'g'lim, bu yoqqa kel!", "Son, come here!", "Oğlum, buraya gel!", "يا ابني، تعال هنا!", "yā bnī, taʿāla hunā!", "儿子，过来！", "Érzi, guòlái!"),
        ("Наш сын учится в университете.", "O'g'limiz universitetda o'qiydi.", "Our son studies at university.", "Oğlumuz üniversitede okuyor.", "ابننا يدرس في الجامعة.", "ibnunā yadrusu fī l-jāmiʿa.", "我们的儿子在上大学。", "Wǒmen de érzi zài shàng dàxué."),
    ),
    "дочь": (
        ("Дочка рисует.", "Qizim rasm chizyapti.", "My daughter is drawing.", "Kızım resim yapıyor.", "ابنتي ترسم.", "ibnatī tarsum.", "女儿在画画。", "Nǚ'ér zài huàhuà."),
        ("У них две дочери.", "Ularning ikki qizi bor.", "They have two daughters.", "Onların iki kızı var.", "لديهم بنتان.", "ladayhim bintān.", "他们有两个女儿。", "Tāmen yǒu liǎng ge nǚ'ér."),
    ),
    "муж": (
        ("Муж на работе.", "Erim ishda.", "My husband's at work.", "Kocam işte.", "زوجي في العمل.", "zawjī fī l-ʿamal.", "我老公在上班。", "Wǒ lǎogōng zài shàngbān."),
        ("Мой муж — водитель.", "Turmush o'rtog'im haydovchi.", "My husband is a driver.", "Eşim şoför.", "زوجي سائق.", "zawjī sāʾiq.", "我丈夫是司机。", "Wǒ zhàngfu shì sījī."),
    ),
    "жена": (
        ("Жена готовит ужин.", "Xotinim kechki ovqat tayyorlayapti.", "My wife's making dinner.", "Karım akşam yemeği yapıyor.", "زوجتي تطبخ العشاء.", "zawjatī taṭbukhu l-ʿashāʾ.", "我老婆在做晚饭。", "Wǒ lǎopó zài zuò wǎnfàn."),
        ("Позвольте представить мою супругу.", "Rafiqamni tanishtirishga ijozat bering.", "Allow me to introduce my wife.", "Eşimi tanıtmama izin verin.", "اسمحوا لي أن أقدّم زوجتي.", "ismaḥū lī an uqaddima zawjatī.", "请允许我介绍一下我的妻子。", "Qǐng yǔnxǔ wǒ jièshào yíxià wǒ de qīzi."),
    ),
    "ребёнок": (
        ("Ребёнок спит.", "Bola uxlayapti.", "The baby's sleeping.", "Çocuk uyuyor.", "الطفل نائم.", "aṭ-ṭiflu nāʾim.", "孩子在睡觉。", "Háizi zài shuìjiào."),
        ("Сколько у вас детей?", "Nechta farzandingiz bor?", "How many children do you have?", "Kaç çocuğunuz var?", "كم طفلا عندكم؟", "kam ṭiflan ʿindakum?", "您有几个孩子？", "Nín yǒu jǐ ge háizi?"),
    ),
    "дом": (
        ("Я иду домой.", "Uyga ketyapman.", "I'm going home.", "Eve gidiyorum.", "أنا ذاهب إلى البيت.", "anā dhāhibun ilā l-bayt.", "我回家了。", "Wǒ huíjiā le."),
        ("Дом находится в центре города.", "Uy shahar markazida joylashgan.", "The house is located in the city centre.", "Ev şehir merkezinde bulunuyor.", "يقع البيت في وسط المدينة.", "yaqaʿu l-baytu fī wasaṭi l-madīna.", "房子位于市中心。", "Fángzi wèiyú shì zhōngxīn."),
    ),
    "комната": (
        ("Моя комната маленькая.", "Xonam kichkina.", "My room's small.", "Odam küçük.", "غرفتي صغيرة.", "ghurfatī ṣaghīra.", "我的房间很小。", "Wǒ de fángjiān hěn xiǎo."),
        ("Переговорная комната свободна.", "Muzokaralar xonasi bo'sh.", "The meeting room is available.", "Toplantı odası boş.", "غرفة الاجتماعات متاحة.", "ghurfatu l-ijtimāʿāti mutāḥa.", "会议室是空的。", "Huìyìshì shì kōng de."),
    ),
    "дверь": (
        ("Закрой дверь!", "Eshikni yop!", "Shut the door!", "Kapıyı kapat!", "أغلق الباب!", "aghliq al-bāb!", "关门！", "Guān mén!"),
        ("Пожалуйста, закрывайте дверь.", "Iltimos, eshikni yopib qo'ying.", "Please keep the door closed.", "Lütfen kapıyı kapalı tutun.", "يرجى إغلاق الباب.", "yurjā ighlāqu l-bāb.", "请随手关门。", "Qǐng suíshǒu guān mén."),
    ),
    "окно": (
        ("Открой окно, жарко.", "Derazani och, issiq.", "Open the window, it's hot.", "Pencereyi aç, sıcak.", "افتح النافذة، الجو حار.", "iftaḥ an-nāfidha, al-jawwu ḥārr.", "开窗吧，太热了。", "Kāi chuāng ba, tài rè le."),
        ("Окна выходят на улицу.", "Derazalar ko'chaga qaraydi.", "The windows face the street.", "Pencereler sokağa bakıyor.", "النوافذ تطل على الشارع.", "an-nawāfidhu tuṭillu ʿalā sh-shāriʿ.", "窗户朝着街道。", "Chuānghu cháozhe jiēdào."),
    ),
    "стол": (
        ("Еда на столе.", "Ovqat stolda.", "Food's on the table.", "Yemek masada.", "الأكل على الطاولة.", "al-aklu ʿalā ṭ-ṭāwila.", "饭在桌子上。", "Fàn zài zhuōzi shàng."),
        ("Забронируйте, пожалуйста, столик на двоих.", "Iltimos, ikki kishilik stol band qiling.", "Please book a table for two.", "Lütfen iki kişilik bir masa ayırtın.", "من فضلك، احجز طاولة لشخصين.", "min faḍlik, iḥjiz ṭāwilatan li-shakhṣayn.", "请预订一张两人桌。", "Qǐng yùdìng yì zhāng liǎng rén zhuō."),
    ),
    "кровать": (
        ("Я уже в кровати.", "Men allaqachon yotoqdaman.", "I'm already in bed.", "Ben zaten yataktayım.", "أنا في السرير الآن.", "anā fī s-sarīri l-ān.", "我已经在床上了。", "Wǒ yǐjīng zài chuáng shang le."),
        ("В номере две кровати.", "Xonada ikkita karavot bor.", "The room has two beds.", "Odada iki yatak var.", "في الغرفة سريران.", "fī l-ghurfati sarīrān.", "房间里有两张床。", "Fángjiān lǐ yǒu liǎng zhāng chuáng."),
    ),
    "кухня": (
        ("Чай на кухне.", "Choy oshxonada.", "Tea's in the kitchen.", "Çay mutfakta.", "الشاي في المطبخ.", "ash-shāyu fī l-maṭbakh.", "茶在厨房。", "Chá zài chúfáng."),
        ("Кухня оснащена всем необходимым.", "Oshxona barcha kerakli narsalar bilan jihozlangan.", "The kitchen is fully equipped.", "Mutfak tamamen donanımlı.", "المطبخ مجهز بالكامل.", "al-maṭbakhu mujahhazun bi-l-kāmil.", "厨房设备齐全。", "Chúfáng shèbèi qíquán."),
    ),
    "улица": (
        ("Какая улица?", "Qaysi ko'cha?", "Which street?", "Hangi sokak?", "أي شارع؟", "ayyu shāriʿ?", "哪条街？", "Nǎ tiáo jiē?"),
        ("Офис находится на улице Навои, дом 5.", "Ofis Navoiy ko'chasi, 5-uyda joylashgan.", "The office is at 5 Navoi Street.", "Ofis Navoi Caddesi, 5 numarada.", "المكتب في شارع نوائي، رقم ٥.", "al-maktabu fī shāriʿi Nawāʾī, raqm khamsa.", "办公室在纳沃伊街五号。", "Bàngōngshì zài Nàwòyī jiē wǔ hào."),
    ),
    "город": (
        ("Красивый город!", "Chiroyli shahar!", "What a beautiful city!", "Ne güzel bir şehir!", "مدينة جميلة!", "madīna jamīla!", "这个城市真漂亮！", "Zhège chéngshì zhēn piàoliang!"),
        ("Наш завод расположен за городом.", "Zavodimiz shahar tashqarisida joylashgan.", "Our plant is located outside the city.", "Fabrikamız şehir dışında.", "يقع مصنعنا خارج المدينة.", "yaqaʿu maṣnaʿunā khārija l-madīna.", "我们的工厂在城外。", "Wǒmen de gōngchǎng zài chéng wài."),
    ),
    "жить": (
        ("Где живёшь?", "Qayerda yashaysan?", "Where do you live?", "Nerede yaşıyorsun?", "أين تسكن؟", "ayna taskun?", "你住哪儿？", "Nǐ zhù nǎr?"),
        ("Я живу в Ташкенте уже пять лет.", "Men Toshkentda besh yildan beri yashayman.", "I have lived in Tashkent for five years.", "Beş yıldır Taşkent'te yaşıyorum.", "أسكن في طشقند منذ خمس سنوات.", "askunu fī Ṭashqand mundhu khamsi sanawāt.", "我在塔什干住了五年了。", "Wǒ zài Tǎshígān zhù le wǔ nián le."),
    ),
    "работа": (
        ("Я на работе.", "Men ishdaman.", "I'm at work.", "İşteyim.", "أنا في العمل.", "anā fī l-ʿamal.", "我在上班。", "Wǒ zài shàngbān."),
        ("Работа будет выполнена в срок.", "Ish o'z vaqtida bajariladi.", "The work will be completed on time.", "İş zamanında tamamlanacak.", "سيُنجز العمل في الوقت المحدد.", "sa-yunjazu l-ʿamalu fī l-waqti l-muḥaddad.", "工作将按时完成。", "Gōngzuò jiāng ànshí wánchéng."),
    ),
    "рабочий": (
        ("Рабочие на обеде.", "Ishchilar tushlikda.", "The workers are on lunch.", "İşçiler öğle yemeğinde.", "العمال في استراحة الغداء.", "al-ʿummālu fī stirāḥati l-ghadāʾ.", "工人们在吃午饭。", "Gōngrénmen zài chī wǔfàn."),
        ("На заводе работают пятьдесят рабочих.", "Zavodda ellikta ishchi ishlaydi.", "Fifty workers are employed at the plant.", "Fabrikada elli işçi çalışıyor.", "يعمل في المصنع خمسون عاملا.", "yaʿmalu fī l-maṣnaʿi khamsūna ʿāmilan.", "工厂有五十名工人。", "Gōngchǎng yǒu wǔshí míng gōngrén."),
    ),
    "врач": (
        ("Мне нужен врач.", "Menga shifokor kerak.", "I need a doctor.", "Doktora ihtiyacım var.", "أحتاج إلى طبيب.", "aḥtāju ilā ṭabīb.", "我要看医生。", "Wǒ yào kàn yīshēng."),
        ("Врач принимает с девяти до пяти.", "Shifokor to'qqizdan beshgacha qabul qiladi.", "The doctor sees patients from nine to five.", "Doktor dokuzdan beşe kadar hasta kabul ediyor.", "يستقبل الطبيب المرضى من التاسعة إلى الخامسة.", "yastaqbilu ṭ-ṭabību l-marḍā mina t-tāsiʿati ilā l-khāmisa.", "医生九点到五点接诊。", "Yīshēng jiǔ diǎn dào wǔ diǎn jiēzhěn."),
    ),
    "учитель": (
        ("Учитель добрый.", "O'qituvchi mehribon.", "The teacher's nice.", "Öğretmen çok iyi.", "المعلم لطيف.", "al-muʿallimu laṭīf.", "老师很好。", "Lǎoshī hěn hǎo."),
        ("Уважаемый учитель, благодарим вас.", "Hurmatli ustoz, sizga minnatdormiz.", "Dear teacher, we are grateful to you.", "Sayın öğretmenim, size teşekkür ederiz.", "أستاذنا الفاضل، نشكرك.", "ustādhunā l-fāḍil, nashkuruk.", "尊敬的老师，谢谢您。", "Zūnjìng de lǎoshī, xièxie nín."),
    ),
    "водитель": (
        ("Водитель ждёт.", "Haydovchi kutyapti.", "The driver's waiting.", "Şoför bekliyor.", "السائق ينتظر.", "as-sāʾiqu yantaẓir.", "司机在等。", "Sījī zài děng."),
        ("Водитель доставит груз завтра.", "Haydovchi yukni ertaga yetkazadi.", "The driver will deliver the cargo tomorrow.", "Şoför yükü yarın teslim edecek.", "سيوصل السائق الشحنة غدا.", "sa-yuwaṣṣilu s-sāʾiqu sh-shuḥnata ghadan.", "司机明天送货。", "Sījī míngtiān sònghuò."),
    ),
    "инженер": (
        ("Инженер уже тут.", "Muhandis shu yerda.", "The engineer's here.", "Mühendis burada.", "المهندس هنا.", "al-muhandisu hunā.", "工程师来了。", "Gōngchéngshī lái le."),
        ("Инженер проверит оборудование.", "Muhandis uskunani tekshiradi.", "The engineer will inspect the equipment.", "Mühendis ekipmanı kontrol edecek.", "سيفحص المهندس المعدات.", "sa-yafḥaṣu l-muhandisu l-muʿiddāt.", "工程师会检查设备。", "Gōngchéngshī huì jiǎnchá shèbèi."),
    ),
    "директор": (
        ("Шеф на месте?", "Boshliq joyidami?", "Is the boss in?", "Müdür burada mı?", "هل المدير موجود؟", "hal al-mudīru mawjūd?", "经理在吗？", "Jīnglǐ zài ma?"),
        ("Директор подпишет договор.", "Direktor shartnomani imzolaydi.", "The director will sign the contract.", "Müdür sözleşmeyi imzalayacak.", "سيوقّع المدير العقد.", "sa-yuwaqqiʿu l-mudīru l-ʿaqd.", "经理会签合同。", "Jīnglǐ huì qiān hétong."),
    ),
    "работать": (
        ("Сегодня работаю допоздна.", "Bugun kechgacha ishlayman.", "I'm working late today.", "Bugün geç saate kadar çalışıyorum.", "أعمل اليوم حتى وقت متأخر.", "aʿmalu l-yawma ḥattā waqtin mutaʾakhkhir.", "我今天加班。", "Wǒ jīntiān jiābān."),
        ("Мы работаем с клиентами из Европы.", "Biz Yevropadagi mijozlar bilan ishlaymiz.", "We work with clients from Europe.", "Avrupa'dan müşterilerle çalışıyoruz.", "نعمل مع عملاء من أوروبا.", "naʿmalu maʿa ʿumalāʾa min Ūrūbbā.", "我们与欧洲客户合作。", "Wǒmen yǔ Ōuzhōu kèhù hézuò."),
    ),
    "компания": (
        ("В какой компании работаешь?", "Qaysi kompaniyada ishlaysan?", "Which company do you work for?", "Hangi şirkette çalışıyorsun?", "في أي شركة تعمل؟", "fī ayyi sharikatin taʿmal?", "你在哪家公司工作？", "Nǐ zài nǎ jiā gōngsī gōngzuò?"),
        ("Наша компания экспортирует замороженные ягоды.", "Kompaniyamiz muzlatilgan rezavorlarni eksport qiladi.", "Our company exports frozen berries.", "Şirketimiz dondurulmuş meyve ihraç ediyor.", "تصدّر شركتنا التوت المجمّد.", "tuṣaddiru sharikatunā t-tūta l-mujammad.", "我们公司出口冷冻浆果。", "Wǒmen gōngsī chūkǒu lěngdòng jiāngguǒ."),
    ),
    "завод": (
        ("Я на заводе.", "Men zavoddaman.", "I'm at the plant.", "Fabrikadayım.", "أنا في المصنع.", "anā fī l-maṣnaʿ.", "我在工厂。", "Wǒ zài gōngchǎng."),
        ("Завод работает в две смены.", "Zavod ikki smenada ishlaydi.", "The plant operates in two shifts.", "Fabrika iki vardiya çalışıyor.", "يعمل المصنع بنظام نوبتين.", "yaʿmalu l-maṣnaʿu bi-niẓāmi nawbatayn.", "工厂实行两班制。", "Gōngchǎng shíxíng liǎng bān zhì."),
    ),
}

def g(rule, *examples):
    return {"rule": rule, "ex": [{"t": t, "tr": tr, "ru": ru} for t, tr, ru in examples]}

GRAMMAR = {
    1: {
        "en": g("am — с I, is — с he / she / it, are — с you / we / they. В разговоре сокращают: I'm, he's, they're; в письме — полная форма: I am, he is.",
                ("I am a manager.", "", "Я менеджер."), ("She's my sister.", "", "Она моя сестра."), ("We are not ready.", "", "Мы не готовы.")),
        "tr": g("Гласные в аффиксах подстраиваются под корень (сингармонизм). «Я есть» — -(y)ım / -im / -um / -üm: öğretmenim, doktorum. «Ты есть» — -sın / -sin.",
                ("Ben öğretmenim.", "", "Я учитель."), ("Sen doktorsun.", "", "Ты врач."), ("Biz hazırız.", "", "Мы готовы.")),
        "ar": g("Пишут справа налево, буквы соединяются и меняют форму. Короткие гласные — огласовки, в обычных текстах их не пишут. Глагола «быть» в настоящем нет: «я учитель» = أنا معلّم.",
                ("أنا طالب.", "anā ṭālib.", "Я студент."), ("هو مهندس.", "huwa muhandis.", "Он инженер."), ("البيت كبير.", "al-baytu kabīr.", "Дом большой.")),
        "zh": g("Тон меняет смысл: mā мать, má конопля, mǎ лошадь, mà ругать. Два 3-х тона подряд: первый читается как 2-й (nǐ hǎo → ní hǎo). 不 перед 4-м тоном читается bú.",
                ("妈妈骂马吗？", "Māma mà mǎ ma?", "Мама ругает лошадь?"), ("我很好。", "Wǒ hěn hǎo.", "У меня всё хорошо."), ("不是。", "Bú shì.", "Нет, не так.")),
    },
    2: {
        "en": g("Present Simple — привычные действия: I work, he works (+s в 3-м лице). Вопрос и отрицание с do / does. a / an — «какой-то», the — «тот самый, известный».",
                ("I work at a factory.", "", "Я работаю на заводе."), ("She doesn't live here.", "", "Она здесь не живёт."), ("The director is in the office.", "", "Директор в офисе.")),
        "tr": g("Множественное число -lar / -ler: ev → evler, oda → odalar. Притяжательные: evim (мой дом), evin (твой), evi (его). В разговоре местоимение опускают.",
                ("Evim büyük.", "", "Мой дом большой."), ("Kardeşlerim var.", "", "У меня есть братья и сёстры."), ("Babanın adı ne?", "", "Как зовут твоего отца?")),
        "ar": g("Женский род обычно с ة: معلّم → معلّمة. Артикль ال: перед «солнечными» буквами (т, д, р, з, с, ш, н…) л не читается — الشارع ash-shāriʿ; перед «лунными» читается — القلم al-qalam.",
                ("المعلّمة في الصف.", "al-muʿallimatu fī ṣ-ṣaff.", "Учительница в классе."), ("الشارع طويل.", "ash-shāriʿu ṭawīl.", "Улица длинная."), ("القلم على الطاولة.", "al-qalamu ʿalā ṭ-ṭāwila.", "Ручка на столе.")),
        "zh": g("是 связывает два существительных: 我是老师. С прилагательными 是 не нужен: 我很忙. 的 — «чей»: 我的家. Порядок: кто — когда — где — что делает.",
                ("我是工程师。", "Wǒ shì gōngchéngshī.", "Я инженер."), ("这是我的房间。", "Zhè shì wǒ de fángjiān.", "Это моя комната."), ("我在工厂工作。", "Wǒ zài gōngchǎng gōngzuò.", "Я работаю на заводе.")),
    },
    3: {
        "en": g("there is — с ед. ч., there are — с мн. ч. much — с неисчисляемыми (much water), many — с исчисляемыми (many boxes). В разговоре чаще a lot of.",
                ("There are ten boxes in the truck.", "", "В грузовике десять ящиков."), ("How much is it?", "", "Сколько это стоит?"), ("We don't have many apples.", "", "У нас немного яблок.")),
        "tr": g("-da / -de — где (evde), -dan / -den — откуда (evden), -(y)a / -(y)e — куда (eve). var — есть, yok — нет.",
                ("Depoda elma var.", "", "На складе есть яблоки."), ("Çilek yok.", "", "Клубники нет."), ("Pazardan geliyorum.", "", "Я иду с рынка.")),
        "ar": g("Именное предложение без глагола: الكرز لذيذ «вишня вкусная». هذا — «этот», هذه — «эта». Числа 3–10 согласуются «наоборот»: ثلاثة رجال, ثلاث نساء.",
                ("هذا تفاح.", "hādhā tuffāḥ.", "Это яблоки."), ("هذه فراولة طازجة.", "hādhihi farāwila ṭāzija.", "Это свежая клубника."), ("كم السعر؟", "kam as-siʿr?", "Какая цена?")),
        "zh": g("Между числом и предметом — счётное слово: 一个人, 两斤苹果. 有 — есть, 没有 — нет (не 不有). 多少钱 — сколько стоит.",
                ("这个多少钱？", "Zhège duōshao qián?", "Сколько это стоит?"), ("我要两公斤樱桃。", "Wǒ yào liǎng gōngjīn yīngtáo.", "Мне два килограмма вишни."), ("仓库里没有草莓。", "Cāngkù lǐ méiyǒu cǎoméi.", "На складе нет клубники.")),
    },
    4: {
        "en": g("Present Continuous: am / is / are + -ing — действие сейчас. Предлоги: at — время (at 5), on — дни (on Monday), in — месяцы, годы, части дня (in the morning).",
                ("I'm driving to the plant now.", "", "Я сейчас еду на завод."), ("The meeting is on Monday at ten.", "", "Встреча в понедельник в десять."), ("We start work in the morning.", "", "Мы начинаем работу утром.")),
        "tr": g("Настоящее время -(ı)yor: geliyorum, çalışıyorsun. Отрицание -mi-: gelmiyorum. Вопрос — отдельная частица mı: Geliyor musun?",
                ("Şimdi çalışıyorum.", "", "Я сейчас работаю."), ("Bugün gelmiyor.", "", "Он сегодня не придёт."), ("Kahve içiyor musun?", "", "Ты пьёшь кофе?")),
        "ar": g("Настоящее время: приставка показывает лицо — أ я (أعمل), ت ты (تعمل), ي он (يعمل), ن мы (نعمل).",
                ("أعمل في الصباح.", "aʿmalu fī ṣ-ṣabāḥ.", "Я работаю утром."), ("متى تذهب إلى المصنع؟", "matā tadhhabu ilā l-maṣnaʿ?", "Когда ты едешь на завод?"), ("نشرب الشاي معا.", "nashrabu sh-shāya maʿan.", "Мы пьём чай вместе.")),
        "zh": g("Время ставят в начало, перед глаголом: 我八点上班. 在 + глагол — «сейчас делаю»: 我在吃饭.",
                ("我早上七点起床。", "Wǒ zǎoshang qī diǎn qǐchuáng.", "Я встаю в семь утра."), ("他在开会。", "Tā zài kāihuì.", "Он сейчас на совещании."), ("我们明天去比什凯克。", "Wǒmen míngtiān qù Bǐshíkǎikè.", "Завтра мы едем в Бишкек.")),
    },
    5: {
        "en": g("Past Simple: правильные глаголы + -ed (ordered), неправильные — своя форма (buy → bought, send → sent). Вопрос и отрицание с did.",
                ("We bought five tonnes.", "", "Мы купили пять тонн."), ("Did you send the invoice?", "", "Ты отправил счёт?"), ("They didn't pay yesterday.", "", "Вчера они не заплатили.")),
        "tr": g("Прошедшее -dı / -di / -du / -dü (после глухих -tı): aldım — я купил, sattık — мы продали. Отрицание: almadım.",
                ("Dün çilek aldık.", "", "Вчера мы купили клубнику."), ("Faturayı gönderdin mi?", "", "Ты отправил счёт?"), ("Müşteri ödemedi.", "", "Клиент не заплатил.")),
        "ar": g("Прошедшее время — окончания: باع «он продал», بعتُ «я продал», اشترينا «мы купили». Корень из трёх согласных даёт семью слов: ب-ي-ع — продавать, بائع — продавец.",
                ("اشترينا التوت أمس.", "ishtaraynā t-tūta ams.", "Вчера мы купили ягоды."), ("باع التاجر الكرز.", "bāʿa t-tājiru l-karaz.", "Торговец продал вишню."), ("هل دفعت الفاتورة؟", "hal dafaʿta l-fātūra?", "Ты оплатил счёт?")),
        "zh": g("了 после глагола — действие завершено: 我买了. 过 — «был опыт»: 我去过中国. Отрицание прошлого — 没(有): 他没来.",
                ("我们买了五吨。", "Wǒmen mǎi le wǔ dūn.", "Мы купили пять тонн."), ("你去过中国吗？", "Nǐ qù guo Zhōngguó ma?", "Ты бывал в Китае?"), ("客户还没付款。", "Kèhù hái méi fùkuǎn.", "Клиент ещё не заплатил.")),
    },
    6: {
        "en": g("will — решение или прогноз (I'll call you), going to — план (We're going to open a line). Пассив: be + 3-я форма — The goods were loaded.",
                ("I'll call you back.", "", "Я перезвоню."), ("We're going to open a new line.", "", "Мы собираемся открыть новую линию."), ("The goods were loaded yesterday.", "", "Товар погрузили вчера.")),
        "tr": g("Будущее -(y)acak / -(y)ecek: geleceğim — я приду, yükleyeceğiz — мы погрузим. Отрицание: gelmeyecek.",
                ("Yarın yükleyeceğiz.", "", "Завтра погрузим."), ("Kamyon saat beşte gelecek.", "", "Грузовик придёт в пять."), ("Fiyat değişmeyecek.", "", "Цена не изменится.")),
        "ar": g("Будущее: سـ или سوف + настоящее: سأتصل «я позвоню». Отрицания: لا — сейчас (لا أعرف), لم — в прошлом (لم أذهب), لن — в будущем (لن نتأخر).",
                ("سأتصل بك غدا.", "sa-attaṣilu bika ghadan.", "Я позвоню тебе завтра."), ("لن نتأخر.", "lan nataʾakhkhar.", "Мы не опоздаем."), ("لم يصل الشحن بعد.", "lam yaṣili sh-shaḥnu baʿd.", "Груз ещё не прибыл.")),
        "zh": g("Будущее: 会 — прогноз, 要 / 打算 — план. Пассив — 被: 货被装好了 «груз погружен».",
                ("明天会下雨。", "Míngtiān huì xià yǔ.", "Завтра будет дождь."), ("我们打算扩建仓库。", "Wǒmen dǎsuan kuòjiàn cāngkù.", "Мы планируем расширить склад."), ("货已经被装好了。", "Huò yǐjīng bèi zhuānghǎo le.", "Груз уже погружен.")),
    },
    7: {
        "en": g("can — могу, must — обязан, should — стоит (совет). Вежливо: Could you…? В деловом письме: We would like to… вместо We want…",
                ("Could you send the price list?", "", "Не могли бы вы прислать прайс?"), ("We must sign by Friday.", "", "Мы должны подписать до пятницы."), ("You should check the contract.", "", "Вам стоит проверить договор.")),
        "tr": g("-(y)abil — «мочь»: gelebilirim. -malı / -meli — «должен»: imzalamalıyız. Вежливая просьба: …ebilir misiniz?",
                ("Fiyat listesini gönderebilir misiniz?", "", "Не могли бы вы прислать прайс?"), ("Cuma'ya kadar imzalamalıyız.", "", "Мы должны подписать до пятницы."), ("Yarın görüşebiliriz.", "", "Мы можем встретиться завтра.")),
        "ar": g("Местоимения-суффиксы: كتابي «моя книга», شركتنا «наша компания», عقدكم «ваш договор». Вежливо: من فضلك — пожалуйста, هل يمكنكم…؟ — не могли бы вы…?",
                ("هل يمكنكم إرسال قائمة الأسعار؟", "hal yumkinukum irsālu qāʾimati l-asʿār?", "Не могли бы вы прислать прайс?"), ("شركتنا مستعدة للتعاون.", "sharikatunā mustaʿiddatun li-t-taʿāwun.", "Наша компания готова к сотрудничеству."), ("من فضلك، وقّع هنا.", "min faḍlik, waqqiʿ hunā.", "Пожалуйста, подпишите здесь.")),
        "zh": g("可以 — можно, 能 — могу (есть возможность), 会 — умею, 应该 — следует. Вежливо: 请… и 能不能…?",
                ("能不能便宜一点？", "Néng bu néng piányi yìdiǎn?", "Можно немного дешевле?"), ("我们应该周五前签合同。", "Wǒmen yīnggāi zhōuwǔ qián qiān hétong.", "Нам следует подписать договор до пятницы."), ("请把报价发给我们。", "Qǐng bǎ bàojià fā gěi wǒmen.", "Пожалуйста, пришлите нам предложение.")),
    },
    8: {
        "en": g("Present Perfect: have / has + 3-я форма — результат к настоящему: I have booked a hotel. Сравнение: cheap → cheaper → the cheapest; expensive → more expensive.",
                ("I have already booked the tickets.", "", "Я уже забронировал билеты."), ("The train is cheaper than the plane.", "", "Поезд дешевле самолёта."), ("This is the best hotel in town.", "", "Это лучший отель в городе.")),
        "tr": g("Условие -sa / -se: gelirsen — если придёшь, ucuzsa — если дёшево. Нереальное желание: vaktim olsa — будь у меня время.",
                ("Erken gelirsen, birlikte gideriz.", "", "Если придёшь рано, поедем вместе."), ("Bilet ucuzsa, alalım.", "", "Если билет дешёвый, давай купим."), ("Vaktim olsa, İstanbul'a giderim.", "", "Будь у меня время, я бы поехал в Стамбул.")),
        "ar": g("Масдар — отглагольное существительное: سافر «путешествовал» → سفر «поездка». Сравнение по модели أفعل: كبير → أكبر, رخيص → أرخص + من «чем».",
                ("السفر بالقطار أرخص من الطائرة.", "as-safaru bi-l-qiṭāri arkhaṣu mina ṭ-ṭāʾira.", "Поездом дешевле, чем самолётом."), ("دبي أكبر من الشارقة.", "Dubayy akbaru mina sh-Shāriqa.", "Дубай больше Шарджи."), ("أحبّ السفر.", "uḥibbu s-safar.", "Я люблю путешествовать.")),
        "zh": g("Сравнение: A 比 B + прилагательное: 火车比飞机便宜. 最 — самый: 最好. 过 — опыт: 我坐过高铁.",
                ("火车比飞机便宜。", "Huǒchē bǐ fēijī piányi.", "Поезд дешевле самолёта."), ("这是最好的酒店。", "Zhè shì zuì hǎo de jiǔdiàn.", "Это лучший отель."), ("我坐过高铁。", "Wǒ zuò guo gāotiě.", "Я ездил на скоростном поезде.")),
    },
}


# ---- Scratch for children: narration (recorded in Russian) and demo programs ----
def blk(op, body=None, **a):
    b = {"op": op, "a": a}
    if body is not None:
        b["body"] = body
    return b

SCRATCH = {
    "intro": {
        "title": "Что такое Scratch",
        "text": "Scratch — это язык программирования для детей и для всех, кто начинает с нуля. Его придумали в лаборатории Массачусетского технологического института. Здесь не нужно печатать сложные команды: программу собирают из цветных блоков, как из конструктора. Блоки управляют героем на сцене: двигают его, поворачивают, заставляют говорить и рисовать. На Scratch делают мультфильмы, игры и открытки, а заодно учатся главным идеям программирования: порядку команд, циклам, условиям и переменным. Потом эти идеи легко перенести в Python и JavaScript.",
    },
    "concepts": [
        {"id": "seq", "title": "Последовательность",
         "text": "Компьютер выполняет команды строго по порядку, сверху вниз. Поменяете блоки местами — изменится и результат. Робот сначала идёт, потом здоровается, поворачивается и идёт дальше.",
         "program": [blk("move", n=100), blk("say", t="Привет!", s=1), blk("turnR", d=90), blk("move", n=80)]},
        {"id": "loop", "title": "Цикл «повторить»",
         "text": "Цикл повторяет блоки внутри себя нужное число раз. Вместо того чтобы восемь раз писать «иди» и «повернись», пишем один цикл на четыре повтора — и робот рисует квадрат.",
         "program": [blk("goto", x=-60, y=-60), blk("point", d=0), blk("penDown"), blk("repeat", [blk("move", n=120), blk("turnR", d=90)], n=4), blk("penUp")]},
        {"id": "forever", "title": "Бесконечный цикл и отскок",
         "text": "Блок «повторять всегда» работает, пока вы не нажмёте «Стоп». Внутри робот делает маленький шаг и, если упёрся в край сцены, отталкивается. Так делают анимации и игры.",
         "program": [blk("point", d=45), blk("forever", [blk("move", n=8), blk("bounce")])]},
        {"id": "cond", "title": "Условие «если»",
         "text": "Условие проверяет вопрос: правда или нет? Если робот касается края, он говорит «Ой, стена!» и разворачивается. Если не касается — просто идёт дальше.",
         "program": [blk("point", d=90), blk("forever", [blk("move", n=10), blk("ifEdge", [blk("say", t="Ой, стена!", s=0.6), blk("turnR", d=180)])])]},
        {"id": "var", "title": "Переменная «счёт»",
         "text": "Переменная — это коробочка с числом, у которой есть имя. Робот кладёт в коробочку ноль, а потом пять раз прибавляет единицу и называет новое число. Так в играх считают очки.",
         "program": [blk("goto", x=-180, y=0), blk("setVar", n=0), blk("repeat", [blk("changeVar", n=1), blk("sayVar", s=0.6), blk("move", n=60)], n=5)]},
        {"id": "star", "title": "Рисуем звезду",
         "text": "Опустим перо — робот оставляет след. Пять раз идём вперёд и поворачиваемся на сто сорок четыре градуса, и получается звезда. Попробуйте поменять числа и нарисовать свою фигуру.",
         "program": [blk("goto", x=-70, y=20), blk("point", d=90), blk("penDown"), blk("repeat", [blk("move", n=150), blk("turnR", d=144), blk("color", n=40)], n=5), blk("penUp"), blk("say", t="Звезда!", s=1.5)]},
        {"id": "music", "title": "Музыка",
         "text": "Каждая нота — это число: шестьдесят — нота до, шестьдесят четыре — ми, шестьдесят семь — соль. Цикл трижды играет короткую мелодию, а робот меняет цвет в такт.",
         "program": [blk("repeat", [blk("note", n=60, s=0.25), blk("color", n=30), blk("note", n=64, s=0.25), blk("color", n=30), blk("note", n=67, s=0.4)], n=3)]},
    ],
}
