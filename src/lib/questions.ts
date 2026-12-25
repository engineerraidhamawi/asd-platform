// --- Question definitions (bilingual) ---

interface Question {
  ar: string;
  en: string;
}

// Step 0: M-CHAT-R/F — 20 questions, 3 options: No(0), Sometimes(1), Yes(2)
const MCHAT_QUESTIONS: Question[] = [
  { ar: 'هل يبدو طفلك مهتماً بالأطفال الآخرين؟', en: 'Does your child seem interested in other children?' },
  { ar: 'هل يشير طفلك لإظهار الأشياء التي تعجبه؟', en: 'Does your child point to show you things they like?' },
  { ar: 'هل يجلب طفلك الأشياء إليك ليُريكها؟', en: 'Does your child bring things to you to show you?' },
  { ar: 'هل يُقلّد طفلك ما تفعله أنت أو آخرون؟', en: 'Does your child imitate what you or others do?' },
  { ar: 'هل يستجيب طفلك عندما تناديه باسمه؟', en: 'Does your child respond when you call their name?' },
  { ar: 'هل يُشير طفلك بيدك لطلب المساعدة؟', en: 'Does your child take your hand to get help?' },
  { ar: 'هل يلوّح طفلك بالوداع؟', en: 'Does your child wave goodbye?' },
  { ar: 'هل يُظهر طفلك اهتماماً بالألعاب المناسبة لعمره؟', en: 'Does your child show interest in age-appropriate toys?' },
  { ar: 'هل يحرك طفلك الأشياء ذهاباً وإياباً بشكل متكرر؟', en: 'Does your child move objects back and forth repeatedly?' },
  { ar: 'هل يستجيب طفلك للأصوات العالية أو المفاجئة؟', en: 'Does your child respond to loud or sudden sounds?' },
  { ar: 'هل ينظر طفلك مباشرةً إلى عينيك عند الحديث معه؟', en: 'Does your child look directly into your eyes when talking?' },
  { ar: 'هل يبتسم طفلك عندما تبتسم له؟', en: 'Does your child smile back when you smile at them?' },
  { ar: 'هل يبادر طفلك باللعب معك أو اللعب به؟', en: 'Does your child initiate play with you or want you to play?' },
  { ar: 'هل يُظهر طفلك اهتماماً بأشياء غير عادية مقارنة بألعاب الأطفال؟', en: 'Does your child show interest in unusual items vs. typical toys?' },
  { ar: 'هل يستجيب طفلك لاسمه عندما لا يراك؟', en: 'Does your child respond to their name when they cannot see you?' },
  { ar: 'هل يستخدم طفلك أصابعه للإشارة إلى الأشياء؟', en: 'Does your child use fingers to point at things?' },
  { ar: 'هل يحاول طفلك جذب انتباهك لسلوك معين؟', en: 'Does your child try to get your attention to a specific behavior?' },
  { ar: 'هل يتجنب طفلك التواصل البصري المباشر؟', en: 'Does your child avoid direct eye contact?' },
  { ar: 'هل يستطيع طفلك ترتيب مكعبات أو ألعاب بشكل مناسب؟', en: 'Can your child stack blocks or toys appropriately?' },
  { ar: 'هل يُظهر طفلك سلوكيات متكررة أو غير عادية؟', en: 'Does your child display repetitive or unusual behaviors?' },
];

// Step 1: SRS-2 — 10 questions, 5-point: Never(1), Rarely(2), Sometimes(3), Often(4), Always(5)
const SRS_QUESTIONS: Question[] = [
  { ar: 'يُظهر طفلك مهارات اجتماعية مناسبة لعمره', en: 'My child shows age-appropriate social skills' },
  { ar: 'يلتقي طفلك بنظرة الآخرين أثناء الحديث', en: 'My child makes eye contact during conversation' },
  { ar: 'يفهم طفلك نكات الآخرين أو نواياهم الكامنة', en: 'My child understands jokes or hidden intentions of others' },
  { ar: 'يبدو طفلك مرتاحاً في المواقف الاجتماعية الجديدة', en: 'My child seems comfortable in new social situations' },
  { ar: 'يتفاعل طفلك بشكل طبيعي مع أقرانه', en: 'My child interacts naturally with peers' },
  { ar: 'يستطيع طفلك التعبير عن مشاعره بشكل واضح', en: 'My child can express their feelings clearly' },
  { ar: 'يُظهر طفلك مرونة عند تغيير الروتين', en: 'My child shows flexibility when routines change' },
  { ar: 'يُحب طفلك الأنشطة الجماعية أو اللعب مع الآخرين', en: 'My child enjoys group activities or playing with others' },
  { ar: 'يُظهر طفلك تعاطفاً مع مشاعر الآخرين', en: 'My child shows empathy for others\' feelings' },
  { ar: 'يُميّز طفلك التعبيرات الوجهية المختلفة بدقة', en: 'My child can distinguish different facial expressions accurately' },
];

// Step 2: RBS-R — 10 questions, 4-point: Never(0), Rarely(1), Sometimes(2), Often(3)
const RBSR_QUESTIONS: Question[] = [
  { ar: 'يتكرر ترديد طفلك للكلمات أو العبارات', en: 'My child repeats words or phrases repeatedly' },
  { ar: 'يقوم طفلك بحركات يدية متكررة (مثل التلويت أو الطبطبة)', en: 'My child makes repetitive hand movements (flapping, tapping)' },
  { ar: 'يلتفت طفلك أو يهز جسمه بشكل متكرر', en: 'My child rocks or sways body repeatedly' },
  { ar: 'يُصر طفلك على ترتيب الأشياء بطريقة معينة', en: 'My child insists on arranging objects in a specific order' },
  { ar: 'يُظهر طفلك اهتماماً شديداً بأجزاء معينة من الأشياء', en: 'My child shows intense interest in specific parts of objects' },
  { ar: 'يتنفس طفلك أو يشم الأشياء بشكل متكرر', en: 'My child sniffs or smells objects frequently' },
  { ar: 'يُظهر طفلك حساسية عالية للأصوات أو الأضواء', en: 'My child shows high sensitivity to sounds or lights' },
  { ar: 'يمشي طفلك على أطراف أصابعه بشكل متكرر', en: 'My child frequently walks on tiptoes' },
  { ar: 'يُكرر طفلك مشاهدة نفس الفيديو أو الصورة', en: 'My child repeatedly watches the same video or image' },
  { ar: 'يُظهر طفلك انزعاجاً شديداً عند تغيير الروتين اليومي', en: 'My child shows severe distress when changing daily routine' },
];

type StepConfig = {
  key: string;
  titleKey: string;
  questions: Question[];
  scaleValues: number[];
  scaleLabels: { ar: string; en: string }[];
};

export const STEPS: StepConfig[] = [
  {
    key: 'mchat',
    titleKey: 'mchatTitle',
    questions: MCHAT_QUESTIONS,
    scaleValues: [0, 1, 2],
    scaleLabels: [
      { ar: 'لا', en: 'No' },
      { ar: 'أحياناً', en: 'Sometimes' },
      { ar: 'نعم', en: 'Yes' },
    ],
  },
  {
    key: 'srs',
    titleKey: 'srsTitle',
    questions: SRS_QUESTIONS,
    scaleValues: [1, 2, 3, 4, 5],
    scaleLabels: [
      { ar: 'أبداً', en: 'Never' },
      { ar: 'نادراً', en: 'Rarely' },
      { ar: 'أحياناً', en: 'Sometimes' },
      { ar: 'غالباً', en: 'Often' },
      { ar: 'دائماً', en: 'Always' },
    ],
  },
  {
    key: 'rbsr',
    titleKey: 'rbsrTitle',
    questions: RBSR_QUESTIONS,
    scaleValues: [0, 1, 2, 3],
    scaleLabels: [
      { ar: 'أبداً', en: 'Never' },
      { ar: 'نادراً', en: 'Rarely' },
      { ar: 'أحياناً', en: 'Sometimes' },
      { ar: 'غالباً', en: 'Often' },
    ],
  },
];

