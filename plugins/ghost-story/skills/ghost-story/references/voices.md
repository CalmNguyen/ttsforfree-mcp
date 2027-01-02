# Voices and cost

The narrator is the film. Take a low, slow, close voice; the characters must be easy to tell apart from it.

- Names go into `voices[lang]` as in the Voice Library (`list_voices` in the connector, or ttsforfree.com/en/voice-library). Who has none speaks with the narrator's voice.
- Fine-tune with an object: `"ghost": { "name": "...", "pitch": 0.95, "speed": 0.95, "far": true }`. `far` gives a voice the echo of another room; use it for the dead only. Pitch between 0.88 and 1.18 still sounds natural.
- Children: a young woman's voice with `"pitch": 1.12`.

Our sample film:

| | English | Vietnamese |
|---|---|---|
| Narrator, and the old man he is | Storyteller 4 Gemini (Bristol English) | Nam miền Nam trầm ấm Gemini (Kể chuyện) |
| The mother (`far`) | Achernar Gemini (Multi Lang) | Ngọc Anh Gemini (Kể chuyện) |
| Old Tu | Florence Gemini (Storyteller) | Bảo Trân Gemini (Kể chuyện) |
| Bay | Algenib Gemini (Multi Lang) | Nam miền Nam đời thường Gemini (Trợ lý) |
| The boy | Rosie Gemini (Storyteller), pitch 1.12 | Nữ miền Nam ngọt ngào Gemini (Người kể chuyện), pitch 1.16 |

## A narrator of your own

Paste one of these into Voice Design (ttsforfree.com/en/voice-design), or use the tool `design_custom_voice` after the user agreed (it uses one of the plan's voice slots). Six things make a scary narrator: age and home, sound of the voice, rhythm and silence, attitude, where they sit, and what they must never do. Describe a kind of person, never a real one.

**The lighthouse keeper** (male, en-GB): *A British man in his 60s, weathered and gravelly, with a faint northern coastal accent. He tells ghost stories as if confessing something he has kept for forty years: slow, low, close to the microphone, dry and matter-of-fact, with long silences after short sentences. Fear shows only in how quiet he becomes. Never theatrical, no evil laugh, no movie-trailer growl.*

**Midnight radio** (female, en-US): *An American woman in her late 30s with a dark, velvety alto voice, hosting a late-night horror radio show. Intimate close-mic sound, slow and steady enough to fall asleep to, soft consonants, a slight smile that never feels safe. She lowers her volume for the frightening parts and lets the last word of a sentence hang.*

**Campfire friend** (male, en-US): *A regular American guy around 30 telling a true scary story to friends at a campfire. Natural, slightly shaky, casual rhythm with small hesitations and breaths, starting relaxed and getting quieter and faster as he remembers it. Honest and a little embarrassed to admit he was scared. Not a narrator, no dramatic acting.*

**The retired sheriff** (male, en-US): *A retired small-town American sheriff in his late 60s, tired baritone with a dry rasp. He reads the facts of an unexplained case: dates, distances, names, no opinion. Slow, flat and controlled, with a pause before the one detail he cannot explain, where his voice drops almost to nothing.*

**Irish grandmother** (female, en-IE): *An Irish grandmother in her 70s from the rural west, warm, musical and slightly cracked voice, telling old folk tales of spirits by a turf fire. Unhurried, with a lilting rhythm that turns still and hushed when the dead arrive. She is kind, amused, and completely certain it is true.*

**Bà ngoại đêm mưa** (nữ, vi-VN, miền Tây): *Bà cụ khoảng 75 tuổi, giọng miền Tây Nam Bộ chân chất, hơi run và khàn nhẹ vì tuổi già. Kể chuyện ma cho cháu nghe trên bộ ván trong đêm mưa: chậm, nhỏ, thân mật như đang nói sát tai, thỉnh thoảng hạ xuống thì thầm rồi ngừng thật lâu trước chi tiết đáng sợ. Hiền hậu nhưng tin chắc chuyện mình kể là thật. Không cười, không diễn kịch, không đọc nhanh.*

**Người gác đêm** (nam, vi-VN, miền Nam): *Giọng nam miền Nam khoảng 50 tuổi, rất trầm, dày, hơi khàn khói thuốc, micro sát miệng nghe rõ hơi thở. Kể lại đúng những gì mình thấy trong ca trực đêm: nhịp đều, chậm, lạnh, gần như không cảm xúc, càng tới đoạn đáng sợ càng nói nhỏ và chậm lại. Ngắt câu dứt khoát, để khoảng lặng dài sau mỗi câu ngắn. Không gằn giọng, không la hét.*

**Cụ đồ xứ Bắc** (nam, vi-VN, miền Bắc): *Cụ ông khoảng 72 tuổi, giọng làng quê Bắc Bộ, trầm, khàn, từ tốn, câu chữ xưa. Kể tích cũ trong làng như người từng chứng kiến: mở đầu điềm đạm, nhấn vào tên đất và năm tháng, tới chỗ rùng rợn thì hạ giọng, kéo dài chữ cuối rồi im lặng. Uy nghiêm, bí hiểm, không giảng đạo lý.*

**Người chèo ghe** (nam, vi-VN, miền Tây): *Người đàn ông miền Tây khoảng 45 tuổi, quen sống trên ghe, giọng Nam Bộ mộc, hơi khàn gió sông. Kể chuyện ma sông nước kiểu nói chuyện bên bếp lửa: bắt đầu tưng tửng, đời thường, rồi giọng chùng xuống, chậm dần, cuối cùng chỉ còn thì thầm. Chân thật như kể chuyện của chính mình.*

Another language: keep the six things, change the home and write it in that language plus one line in English.

## Cost

| Film | Characters | Azure (0.5) | Gemini (8) |
|---|---|---|---|
| 1 minute | about 550 | about 300 credits | about 4,400 credits |
| Our sample, 4 minutes | 2,050-2,550 | about 1,200 | 16,400-20,300 |
| 10 minutes | about 6,000 | about 3,000 | about 48,000 |

Plan prices: ttsforfree.com/en/pricing. Lines whose words did not change keep their clip, so fixing one sentence costs one sentence.

The scripts trim silence, shorten pauses longer than `pause` seconds (story, default 0.3; ghost stories want 0.6-0.8), even the loudness, and move the mouths.
