# من سيربح المليار — LAMES

لعبة مسابقات مباشرة للاعبين اثنين، بواجهة عربية RTL.

## التشغيل
- افتح `index.html` عبر الاستضافة.
- اللاعب يدخل باسم ضيف، ينشئ غرفة ويحدد مدة السؤال والثيم، ثم يرسل كود الغرفة أو رابط الدعوة إلى منافس واحد.
- تبدأ المواجهة بعد انضمام الضيف: 15 سؤالًا مختلفًا يتم اختيارها عشوائيًا من بنك الأسئلة، مع أربع اختيارات لكل سؤال.
- مدد السؤال المتاحة: 15 أو 30 أو 45 أو 60 ثانية.

## وسائل المساعدة
- حذف إجابتين (50:50).
- اسأل الجمهور.
- رأي الخبير.
- وقت إضافي (+15 ثانية).
- لكل لاعب استخدام واحد من كل وسيلة خلال المباراة.

## بنك الأسئلة
بنك متنوع يضم 60 سؤالًا نشطًا في 17 تصنيفًا، ويتم اختيار 15 سؤالًا فريدًا لكل غرفة. لا يُعاد استخدام نفس السؤال مرتين داخل المباراة الواحدة.

## قاعدة البيانات
متصلة بمشروع Supabase الحالي الخاص بـ LAMES. الجداول: `millionaire_questions`, `millionaire_rooms`, `millionaire_answers`, `millionaire_lifelines`.
تتم عمليات الغرف والإجابات والمساعدات عبر RPC مع التحقق من هوية الضيف والجهاز. لا يتم إرجاع الإجابة الصحيحة ضمن RPC حالة الغرفة.

## الصفحات
- `index.html`: البداية وإعداد المباراة وإنشاء/الانضمام للغرف.
- `game.html`: غرفة اللعب المباشر.
- `rules.html`: القواعد.

المؤقت يبدأ من الخادم عند انضمام اللاعب الثاني. مزامنة حالة الغرفة تتم باستطلاع دوري قصير.


## Ludo Arena
- Open `ludo.html` for a separate 2- or 4-player private Ludo room.
- Each player has four pieces; server-side dice rolls, move validation, safe squares, captures, bonus rolls, three consecutive sixes, and exact home entry are enforced by Supabase RPC.
- Live room state and chat are stored in Supabase. Microphone voice chat uses browser WebRTC with Supabase Realtime broadcast signaling and requires HTTPS plus microphone permission.
- Files: `ludo.html`, `ludo.css`, `ludo.js`. Ludo has its own visual system and does not replace the Millionaire game.
