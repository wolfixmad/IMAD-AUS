export type Level = "have" | "partial" | "need";
export const LEVELS: Record<Level, string> = { have: "عندي", partial: "عندي جزئيا", need: "خاصني نطورها" };

type Info = { level: Level; mine: string; why: string; path: string; demo: string; materials: [string, string][] };

const DW: [string, string] = ["DW Deutsch lernen (Nicos Weg)", "https://learngerman.dw.com/de/nicos-weg/c-36519789"];
const SERLO: [string, string] = ["Serlo — Mathematik", "https://de.serlo.org/mathe"];
const LEIFI: [string, string] = ["LEIFIphysik", "https://www.leifiphysik.de"];
const SW: [string, string] = ["MySolidWorks", "https://my.solidworks.com"];

export const SKILL_INFO: Record<string, Info> = {
  "3D-CAD-Modellierung": { level: "partial", mine: "SolidWorks: أساس مدرسي (قطع بسيطة 3D).", why: "هي العمل اليومي ديال المهنة.", path: "تمارين قطع → تجميعات → رسومات، 3 مرات فالسيمانة.", demo: "Portfolio PDF فيه 5 ديال النماذج درتيهم بيدك.", materials: [SW] },
  "Technisches Zeichnen": { level: "partial", mine: "فهم الرسومات، 2D/3D والمقاطع.", why: "الرسم هو اللغة بين المكتب والورشة.", path: "راجع Ansichten و Schnitte و Bemaßung بالمصطلحات الألمانية.", demo: "رسم تقني كامل لقطعة من Portfolio.", materials: [["Technisches Zeichnen (Wikipedia DE)", "https://de.wikipedia.org/wiki/Technische_Zeichnung"]] },
  Baugruppen: { level: "partial", mine: "تجربة أساسية فالتجميع.", why: "الماكينات كلها تجميعات.", path: "دير تجميعات فيها 10+ قطع مع Stückliste.", demo: "تجميعة (مثلا Schraubstock) مع Explosionsansicht.", materials: [SW] },
  "Technische Dokumentation": { level: "need", mine: "ما عندكش تجربة موثقة.", why: "Stücklisten و Montagepläne من المهام المذكورة.", path: "تعلم Stückliste و Montageanleitung مع كل تجميعة.", demo: "زيد Stückliste لكل مشروع.", materials: [["Stückliste (Wikipedia DE)", "https://de.wikipedia.org/wiki/St%C3%BCckliste"]] },
  "Maße und Toleranzen": { level: "partial", mine: "معرفة أساسية.", why: "بلا Toleranzen القطعة ما كتتركبش.", path: "Passungen و Allgemeintoleranzen (ISO 2768).", demo: "رسومات بتفاوتات صحيحة.", materials: [["Toleranz (Wikipedia DE)", "https://de.wikipedia.org/wiki/Toleranz_(Technik)"]] },
  Werkstoffkunde: { level: "need", mine: "ما مذكورش فالبروفيل.", why: "اختيار المادة كيأثر على التصميم.", path: "الفولاد، الألومنيوم، البلاستيك: الخصائص الأساسية.", demo: "بين المادة ف كل رسم.", materials: [LEIFI] },
  Fertigungsverfahren: { level: "need", mine: "ما مذكورش فالبروفيل.", why: "التصميم خاصو يكون fertigungsgerecht.", path: "Drehen, Fräsen, Schweißen, Gießen.", demo: "شرح كيفاش تتصنع قطعة من Portfolio.", materials: [["Fertigungsverfahren (Wikipedia DE)", "https://de.wikipedia.org/wiki/Fertigungsverfahren"]] },
  Mathematik: { level: "partial", mine: "باك Sciences Mécaniques (معدل 11.73).", why: "مطلوبة فاختبارات القبول.", path: "Geometrie, Trigonometrie, Dreisatz، بالألمانية.", demo: "نقط الباك + تمارين Einstellungstest.", materials: [SERLO] },
  Physik: { level: "partial", mine: "مادة قريتيها فالباك.", why: "الميكانيك أساس المهنة.", path: "Kräfte, Hebel, Drehmoment.", demo: "نقط الباك.", materials: [LEIFI] },
  "Räumliches Vorstellungsvermögen": { level: "partial", mine: "تدربتي مع 3D و المقاطع.", why: "كيتختبر بزاف فالقبول.", path: "تمارين Würfel و Abwicklungen.", demo: "Portfolio + Einstellungstest.", materials: [["Übungen Raumvorstellung", "https://www.ausbildungspark.com/einstellungstest/"]] },
  Kommunikation: { level: "partial", mine: "تواصل فالعمل ديال WOLFIX DESIGN؛ الألمانية A2.", why: "العمل مع Konstrukteure والورشة.", path: "تمرن تقدم مشروع بالألمانية فـ 2 دقايق.", demo: "المقابلة.", materials: [DW] },
  Teamfähigkeit: { level: "partial", mine: "ما عندك دليل رسمي.", why: "مطلوبة فأغلب الإعلانات.", path: "وجد مثال حقيقي من الدراسة.", demo: "مثال فـ Anschreiben/المقابلة.", materials: [] },
  Deutschkenntnisse: { level: "need", mine: "A2 بلا شهادة؛ الهدف B2.", why: "المدرسة المهنية والعمل بالألمانية، والفيزا عادة B1.", path: "A2 → B1 (شهادة) → B2.", demo: "Goethe-Zertifikat ولا telc.", materials: [DW, ["Goethe-Institut Marokko", "https://www.goethe.de/ins/ma/de/index.html"]] },
  "EDV / digitale Kompetenz": { level: "have", mine: "Illustrator متقدم، Photoshop و PowerPoint مزيان، Word متوسط.", why: "الأساس الرقمي.", path: "طور Excel.", demo: "أعمال WOLFIX DESIGN (خبرة قابلة للنقل، ماشي هندسية).", materials: [] },
  "Sorgfalt / Genauigkeit": { level: "partial", mine: "التصميم الغرافيكي كيبين دقة بصرية.", why: "غلطة فالرسم = قطعة غالطة.", path: "راجع رسوماتك بـ checklist.", demo: "Portfolio نقي.", materials: [] },
  "Technisches Verständnis": { level: "partial", mine: "تكوين مدرسي ميكانيكي.", why: "الأساس ديال المهنة.", path: "فكك و حلل آليات بسيطة.", demo: "اشرح كيفاش خدامة تجميعة.", materials: [] },
  SolidWorks: { level: "partial", mine: "أساس مدرسي.", why: "مذكور فبعض الإعلانات.", path: "Tutorials الرسمية ثم CSWA كهدف اختياري.", demo: "Portfolio.", materials: [SW] },
  CATIA: { level: "need", mine: "ما عندك تجربة.", why: "مستعمل عند بعض الشركات.", path: "ماشي ضروري قبل القبول — المبادئ قريبة من SolidWorks.", demo: "ما تكتبوش فالـ CV قبل ما تخدم بيه.", materials: [] },
  "Siemens NX": { level: "need", mine: "ما عندك تجربة.", why: "مستعمل عند بعض الشركات.", path: "تعرف عليه، التكوين كيتعلمو فالشركة.", demo: "—", materials: [] },
  "Autodesk Inventor": { level: "need", mine: "ما عندك تجربة.", why: "منتشر فـ Maschinenbau.", path: "Autodesk كتعطي نسخة للطلبة حسب الشروط.", demo: "—", materials: [["Autodesk Education", "https://www.autodesk.com/education/home"]] },
  AutoCAD: { level: "need", mine: "ما عندك تجربة.", why: "للرسم 2D.", path: "أساسيات 2D.", demo: "—", materials: [["Autodesk Education", "https://www.autodesk.com/education/home"]] },
  "Creo / Pro-E": { level: "need", mine: "ما عندك تجربة.", why: "مستعمل عند بعض الشركات.", path: "يتعلم فالشركة.", demo: "—", materials: [] },
  "Solid Edge": { level: "need", mine: "ما عندك تجربة.", why: "مستعمل عند بعض الشركات.", path: "قريب من SolidWorks.", demo: "—", materials: [] },
  HiCAD: { level: "need", mine: "ما عندك تجربة.", why: "Anlagen-/Stahlbau.", path: "يتعلم فالشركة.", demo: "—", materials: [] },
  SAP: { level: "need", mine: "ما عندك تجربة.", why: "تسيير Stücklisten.", path: "ماشي مطلوب من متعلم.", demo: "—", materials: [] },
};
