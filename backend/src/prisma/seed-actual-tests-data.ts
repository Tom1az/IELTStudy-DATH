// Full IELTS practice tests from the "IELTS Actual Test" collection the team shared in
// docs/report/đề (VOL 1). Each course is one complete test: Listening Parts 1–4 with their
// recordings, Reading Passages 1–3, and Writing Tasks 1–2 with a sample answer.
//
// The question papers are scanned PDFs; they were read with OCR and checked by eye against the
// page. Answers follow the answer key printed at the end of each test, with obvious typos in
// the key fixed ("theather" → theatre) and common spellings accepted for gap fills.
//
// Source: the collection is watermarked "Original IELTS Papers – Real IELTS Exams". The papers
// are used for study in this course project only; the copyright stays with the original
// authors and publishers.
//
// The recordings are in frontend/public/media/seed/actual-tests/ (re-encoded to mono MP3).
import type { MockCourse, MockLesson } from "./seed-mock-tests-data.ts";
import type { QuestionGroup, SeedQuestion, SkillWeights } from "./seed-data.ts";

const SOURCE =
  "Source: IELTS Actual Test collection (Original IELTS Papers, Real IELTS Exams), used for study only.";

// ----- Question builders -----

const LETTERS = "ABCDEFGHIJKLMNOP";
const choices = (texts: string[]) => texts.map((text, i) => ({ id: LETTERS[i], text }));

const gap = (
  text: string,
  answer: string[],
  skills: SkillWeights,
  difficulty = 3,
): SeedQuestion => ({
  type: "gap_fill",
  text,
  answer,
  difficulty,
  skills,
});

const pick = (
  text: string,
  options: string[],
  answer: string,
  skills: SkillWeights,
  difficulty = 3,
): SeedQuestion => ({
  type: "multiple_choice",
  text,
  options: choices(options),
  answer,
  difficulty,
  skills,
});

const trueFalse = (text: string, answer: "true" | "false" | "not_given"): SeedQuestion => ({
  type: "true_false_not_given",
  text,
  answer,
  difficulty: 3,
  skills: { R_TFNG: 1 },
});

// YES / NO / NOT GIVEN (the writer's claims) has no question type of its own: a three-way choice
const YES_NO = ["YES", "NO", "NOT GIVEN"];
const yesNo = (text: string, answer: "YES" | "NO" | "NOT GIVEN"): SeedQuestion =>
  pick(text, YES_NO, LETTERS[YES_NO.indexOf(answer)], { R_TFNG: 0.6, R_INFERENCE: 0.4 }, 4);

// "Choose TWO/THREE letters": every option is marked Y or N, so the order doesn't matter
const chooseSeveral = (
  text: string,
  options: string[],
  correct: string[],
  skills: SkillWeights,
  // The letters printed on the paper, when they aren't simply A, B, C, ...
  ids?: string[],
): SeedQuestion => {
  const items = options.map((option, i) => ({ id: ids?.[i] ?? LETTERS[i], text: option }));
  const answer: Record<string, string> = {};
  for (const item of items) answer[item.id] = correct.includes(item.id) ? "Y" : "N";
  return {
    type: "matching",
    text: `${text}\nMark each option Y (the speaker mentions it) or N.`,
    options: {
      items,
      choices: [
        { id: "Y", text: "Yes" },
        { id: "N", text: "No" },
      ],
    },
    answer,
    difficulty: 4,
    skills,
  };
};

// ----- Skill mixes -----

const FORM: SkillWeights = { L_FORM_COMPLETION: 1 };
const NOTES: SkillWeights = { L_SPECIFIC_DETAIL: 0.7, L_GIST: 0.3 };
const LISTEN_MC: SkillWeights = { L_SPECIFIC_DETAIL: 0.6, L_DISTRACTORS: 0.4 };
const READ_GAP: SkillWeights = { R_SCAN_DETAIL: 0.7, R_VOCAB_CONTEXT: 0.3 };
const PARAGRAPH: SkillWeights = { R_SKIM_HEADINGS: 0.6, R_SCAN_DETAIL: 0.4 };
const WHO_SAID: SkillWeights = { R_SCAN_DETAIL: 0.6, R_INFERENCE: 0.4 };
const READ_MC: SkillWeights = { R_INFERENCE: 0.6, R_SCAN_DETAIL: 0.4 };
const SUMMARY: SkillWeights = { R_VOCAB_CONTEXT: 0.5, R_SCAN_DETAIL: 0.5 };

const LISTENING_TAGS: SkillWeights = {
  L_FORM_COMPLETION: 1,
  L_SPECIFIC_DETAIL: 1,
  L_DISTRACTORS: 1,
  L_GIST: 1,
};
const READING_TAGS: SkillWeights = {
  R_SKIM_HEADINGS: 1,
  R_SCAN_DETAIL: 1,
  R_TFNG: 1,
  R_INFERENCE: 1,
  R_VOCAB_CONTEXT: 1,
};
const WRITING_TAGS: SkillWeights = { W_COHESION: 1, W_COLLOCATIONS: 1, W_TENSES: 1 };

// ----- Lesson builders -----

const listeningPart = (
  test: string,
  part: number,
  topic: string,
  sheet: string,
  questions: SeedQuestion[],
): MockLesson => {
  const recording = `Recording: /media/seed/actual-tests/${test}-part-${part}.mp3`;
  return {
    title: `Listening Part ${part}`,
    content: `${recording}\nRead the question sheet below, play the recording once and answer as you listen, then start the quiz.`,
    skills: LISTENING_TAGS,
    quiz: {
      title: `Listening Part ${part}: questions`,
      groups: [
        {
          passage: {
            type: "reading_text",
            title: `Listening Part ${part} – ${topic}`,
            content: `${recording}\n${sheet}`,
          },
          questions,
        },
      ],
    },
  };
};

const readingPassage = (
  number: number,
  range: string,
  title: string,
  text: string,
  groups: { questions: SeedQuestion[] }[],
): MockLesson => {
  const passage = {
    type: "reading_text" as const,
    title: `Reading Passage ${number} – ${title}`,
    content: text,
  };
  const quizGroups: QuestionGroup[] = groups.map((group, i) =>
    i === 0 ? { passage, questions: group.questions } : { questions: group.questions },
  );
  return {
    title: `Reading Passage ${number}`,
    content: `You should spend about 20 minutes on Questions ${range}, which are based on Reading Passage ${number}.`,
    skills: READING_TAGS,
    quiz: {
      title: `Reading Passage ${number}: questions`,
      timeLimitSeconds: 1200,
      groups: quizGroups,
    },
  };
};

const writingTask = (task: 1 | 2, prompt: string, sample: string): MockLesson => ({
  title: `Writing Task ${task}`,
  content: `You should spend about ${task === 1 ? 20 : 40} minutes on this task.

${prompt}

Write at least ${task === 1 ? 150 : 250} words. Plan, write and check your answer, then compare it with the sample below.

Sample answer
${sample}`,
  skills: WRITING_TAGS,
});

// =================================================================================================
// VOL 1 – Test 1
// =================================================================================================

const vol1test1: MockCourse = {
  title: "IELTS Actual Test – Vol 1, Test 1",
  level: "intermediate",
  description:
    "A complete IELTS Academic test: four Listening parts with their recordings, three Reading passages and both Writing tasks. " +
    SOURCE,
  lessons: [
    listeningPart(
      "vol1-test1",
      1,
      "Beechen Festival",
      `Questions 1–6
Complete the table below. Write ONE WORD AND/OR A NUMBER for each answer.

Beechen Festival
• June 19th, 7 p.m. – Concert (example) – Place: the 1 ______
• June 20th, 2 ______ p.m. – tour – Place: meet at the 3 ______ – includes a visit to an old flour mill
• June 21st, all day – children's 4 ______ competition – Place: Beechen Community Centre – bring a 5 ______
• June 21st, evening – fireworks – Place: by the 6 ______

Questions 7–10
Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.
• This year, activities end by 7 ______ p.m.
• There won't be any 8 ______ in the town centre this year.
• The festival's web address is www. 9 ______ .com.
• Festival organisers would like to receive 10 ______ online.`,
      [
        gap("June 19th, 7 p.m. concert. Place: the 1 ______", ["theatre", "theater"], FORM),
        gap("June 20th tour. Time: 2 ______ p.m.", ["4.30", "4:30", "half past four"], FORM),
        gap("June 20th tour. Place: meet at the 3 ______", ["station"], FORM),
        gap("June 21st, all day. Activity: children's 4 ______ competition", ["cooking"], FORM),
        gap("June 21st children's competition. Comments: bring a 5 ______", ["plate"], FORM),
        gap("June 21st, evening fireworks. Place: by the 6 ______", ["river"], FORM),
        gap("This year, activities end by 7 ______ p.m.", ["11.15", "11:15"], FORM),
        gap("There won't be any 8 ______ in the town centre this year.", ["parking"], FORM),
        gap("The festival's web address is www. 9 ______ .com", ["events"], FORM),
        gap("Festival organisers would like to receive 10 ______ online.", ["feedback"], FORM),
      ],
    ),
    listeningPart(
      "vol1-test1",
      2,
      "Walking Holiday",
      `Questions 11–14
Choose the correct letter, A, B or C.

Questions 15–17
Complete the notes below. Write NO MORE THAN THREE WORDS for each answer.
Clothes and equipment
Bring:
• boots with thick soles
• spare 15 ______
• light waterproofs
• suncream: strength – 16 ______
• a 17 ______ folder for map, etc.

Questions 18–20
Choose THREE letters, A–G. (The question paper has no option D.)
Which THREE of the following features of the area in Spain does the speaker talk about?
A altitude   B coastline   C economy   E temperatures   F vegetation   G wildlife`,
      [
        pick(
          "11 Approximately how many passengers does the ferry hold?",
          ["160", "600", "2000"],
          "C",
          LISTEN_MC,
        ),
        pick(
          "12 Which items should the tourists pack in a separate bag?",
          ["food", "reading material", "medicines"],
          "B",
          LISTEN_MC,
        ),
        pick(
          "13 The hostel in La Vega de Liebana has",
          ["good washing facilities.", "a games room.", "a number of single bedrooms."],
          "A",
          LISTEN_MC,
        ),
        pick(
          "14 Residents at the hostel are not allowed to",
          [
            "take furniture out of the hostel building.",
            "enter the hostel after a certain time.",
            "smoke in the hostel gardens.",
          ],
          "B",
          LISTEN_MC,
        ),
        gap("Clothes and equipment. Bring: spare 15 ______", ["socks"], NOTES),
        gap("Clothes and equipment. Suncream: strength – 16 ______", ["total block"], NOTES),
        gap("Clothes and equipment. A 17 ______ folder for map, etc.", ["plastic"], NOTES),
        chooseSeveral(
          "18–20 Which THREE of the following features of the area in Spain does the speaker talk about?",
          ["altitude", "coastline", "economy", "temperatures", "vegetation", "wildlife"],
          ["A", "F", "G"],
          { L_SPECIFIC_DETAIL: 0.6, L_DISTRACTORS: 0.4 },
          // The paper skips D
          ["A", "B", "C", "E", "F", "G"],
        ),
      ],
    ),
    listeningPart(
      "vol1-test1",
      3,
      "Peer Assessment",
      `Questions 21–24
Choose the correct letter, A, B or C.

Questions 25–30
How did the following categories of student markers compare with the rest of the group when marking student presentations?
A They gave higher marks.
B They gave lower marks.
C Their marks were not significantly different.

Categories of student markers
25 male students marking female presenters
26 female students marking male presenters
27 female students marking female presenters
28 younger students marking older presenters
29 students marking presenters from a different university
30 students who had helped set criteria`,
      [
        pick(
          "21 Sally says many students see peer assessment as",
          [
            "a way for tutors to save time.",
            "a useful learning tool.",
            "a valuable form of assessment.",
          ],
          "A",
          LISTEN_MC,
        ),
        pick(
          "22 What do Steve and Sally agree is an advantage of peer assessment?",
          [
            "It's more reliable than self-assessment.",
            "It increases students' self-awareness.",
            "It builds rapport between students.",
          ],
          "B",
          LISTEN_MC,
        ),
        pick(
          "23 If the peer assessment marks seem incorrect,",
          [
            "students should mark the assignments again.",
            "the tutor should check those assignments.",
            "the marking criteria should be rewritten.",
          ],
          "B",
          LISTEN_MC,
        ),
        pick(
          "24 How were the presentations in the research project marked?",
          [
            "Students and lecturers marked all the presentations.",
            "Students chose which presentations they wanted to mark.",
            "Lecturers marked a selection of presentations.",
          ],
          "A",
          LISTEN_MC,
        ),
        ...(
          [
            ["25 male students marking female presenters", "B"],
            ["26 female students marking male presenters", "C"],
            ["27 female students marking female presenters", "C"],
            ["28 younger students marking older presenters", "A"],
            ["29 students marking presenters from a different university", "C"],
            ["30 students who had helped set criteria", "B"],
          ] as const
        ).map(([text, answer]) =>
          pick(
            text,
            [
              "They gave higher marks.",
              "They gave lower marks.",
              "Their marks were not significantly different.",
            ],
            answer,
            LISTEN_MC,
          ),
        ),
      ],
    ),
    listeningPart(
      "vol1-test1",
      4,
      "Bislama, the Pidgin English language of Vanuatu",
      `Questions 31–40
Complete the notes below. Write ONE WORD ONLY for each answer.

Bislama – The Pidgin English Language of Vanuatu
Languages in Vanuatu
• Local languages: actively spoken languages 81; declining languages 17; 31 ______ languages 8; total 106
• Foreign languages: English is used in the 32 ______ system
Bislama
• It is spoken by 90% of the population today.
• In the past this language was described as 33 ______ English.
History of Bislama
• Around 1800 it was used as a common language on many ships.
• After 1860 Vanuatu people worked in Australian 34 ______ .
• After 1950 people moved to the 35 ______ .
Description of Bislama
General
• Bislama should be called a 36 ______ pidgin.
Vocabulary
• Most words come from English.
• Words such as "from" may have more 37 ______ in Bislama.
• Less than 10% of words are of 38 ______ origin.
• Pacific words describe the natural world and also local 39 ______ .
Grammar
• It is based on Vanuatu languages.
• The word "long" acts as an important 40 ______ in Bislama.`,
      [
        gap("Local languages: 31 ______ languages: 8", ["extinct"], NOTES),
        gap("Foreign languages: English is used in the 32 ______ system", ["education"], NOTES),
        gap("In the past this language was described as 33 ______ English", ["broken"], NOTES),
        gap(
          "After 1860 Vanuatu people worked in Australian 34 ______",
          ["plantations", "plantation"],
          NOTES,
        ),
        gap("After 1950 people moved to the 35 ______", ["city", "cities"], NOTES),
        gap("Bislama should be called a 36 ______ pidgin", ["developed"], NOTES),
        gap('Words such as "from" may have more 37 ______ in Bislama', ["meanings"], NOTES),
        gap("Less than 10% of words are of 38 ______ origin", ["French"], NOTES),
        gap(
          "Pacific words describe the natural world and also local 39 ______",
          ["culture"],
          NOTES,
        ),
        gap('The word "long" acts as an important 40 ______ in Bislama', ["preposition"], NOTES),
      ],
    ),
    readingPassage(
      1,
      "1–13",
      "The development of the silk industry",
      `The development of the silk industry
Silk, a natural fibre produced by a particular worm called a silkworm, has been used in clothing for many centuries.

When silk was first discovered in China over 4,500 years ago, it was reserved exclusively for the use of the emperor, his close relations and the very highest of his dignitaries. Within the palace, the emperor is believed to have worn a robe of white silk; outside, he, his principal wife, and the heir to the throne wore yellow, the colour of the earth.

Gradually silk came into more general use, and the various classes of Chinese society began wearing tunics of silk. As well as being used for clothing and decoration, silk was quite quickly put to industrial use, and rapidly became one of the principal elements of the Chinese economy. It was used in the production of musical instruments, as string for fishing, and even as the world's first luxury paper. Eventually even the common people were able to wear garments of silk.

During the Han dynasty (206 BC–220 AD), silk ceased to be a mere fabric and became a form of currency. Farmers paid their taxes in grain and silk, and silk was used to pay civil servants and to reward subjects for outstanding services. Values were calculated in lengths of silk as they had previously been calculated in weight of gold. Before long, silk became a currency used in trade with foreign countries, which continued into the Tang dynasty (618–907 AD). It is possible that this added importance was the result of a major increase in production. Silk also found its way so thoroughly into the Chinese language that 230 of the 5,000 most common characters of Mandarin* have 'silk' as their key component.

Silk became a precious commodity, highly sought after by other countries from an early date, and it is believed that the silk trade actually existed before the Silk Road** was officially opened in the second century BC. An Egyptian mummy with a silk thread in her hair, dating from 1070 BC, has been discovered in the village of Deir el Medina near the Valley of the Kings, and is probably the earliest evidence of the silk trade. During the second century BC, the Chinese emperor Han Wu Di's ambassadors travelled as far west as Persia and Mesopotamia, bearing gifts including silks. A range of important finds of Chinese silks have also been made along the Silk Road. One of the most dramatic of these finds was some Tang silk discovered in 1900. It is believed that around 1015 AD Buddhist monks, possibly alarmed by the threat of invasion by Tibetan people, had sealed more than ten thousand manuscripts and silk paintings, silk banners and textiles in caves near Dunhuang, a trading station on the Silk Road in north-west China.

Some historians believe the first Europeans to set eyes upon the fabulous fabric were the Roman legions of Marcus Licinius Crassus, Governor of Syria. According to certain accounts of the period, at an important battle near the Euphrates River in 53 BC, the Roman soldiers were so startled by the bright silken banners of the enemy that they fled in panic. Yet, within decades Chinese silks were widely worn by the rich and noble families of Rome. The Roman Emperor Heliogabalus (218–222 AD) wore nothing but silk. By 380 AD, the Roman historian Marcellinus Ammianus reported that 'the use of silk, which was once confined to the nobility, has now spread to all classes without distinction – even to the lowest'. The desire for silk continued to increase over the centuries. Despite this demand, the price of silk remained very high.

In spite of their secrecy about production methods, the Chinese eventually lost their monopoly on silk production. Knowledge of silk production methods reached Korea around 200 BC, when waves of Chinese immigrants arrived there. Shortly after 300 AD, it travelled westward, and the cultivation of the silkworm was established in India.

Around 550 AD silk production reached the Middle East. Records indicate that two monks from Constantinople (modern-day Istanbul), capital of the Byzantine Empire, appeared at their emperor's court with silkworm eggs which they had obtained secretly, and hidden in their hollow bamboo walking sticks. Under their supervision the eggs hatched into worms, and the worms spun silk threads. Byzantium was in the silk business at last. The Byzantine church and state created imperial workshops, monopolising production and keeping the secret to themselves. This allowed a silk industry to be established, undercutting the market for ordinary-grade Chinese silk. However, high quality silk textiles, woven in China especially for the Middle Eastern market, continued to achieve high prices in the West, and trade along the Silk Road continued as before. By the sixth century the Persians, too, had mastered the art of silk weaving, developing their own rich patterns and techniques. But it wasn't until the 13th century that Italy began silk production, with the introduction of 2,000 skilled silk weavers from Constantinople. Eventually, silk production became widespread throughout Europe.

World silk production has approximately doubled during the last 30 years in spite of man-made fibres replacing certain uses of silk. Before this period, China and Japan were the two main producers, together manufacturing more than 50 per cent of world production each year. After the late 1970s, however, China dramatically increased its silk production, and once again became the world's leading producer.

* Mandarin: a group of related Chinese dialects which have been recognised as the 'national language' since the early 20th century
** Silk Road: an ancient trade route between China and the Mediterranean Sea`,
      [
        {
          questions: [
            gap(
              "Chinese silk – Early uses, clothing: emperor wore 1 ______ silk indoors (ONE WORD)",
              ["white"],
              READ_GAP,
            ),
            gap(
              "In industry: silk items included parts of musical instruments, fishing strings and 2 ______",
              ["paper"],
              READ_GAP,
            ),
            gap(
              "Currency: silk was used as payment of 3 ______ as well as for wages and rewards",
              ["taxes"],
              READ_GAP,
            ),
            gap("Currency: silk replaced 4 ______ as a unit of value", ["gold"], READ_GAP),
            gap("Currency: silk soon used as payment in 5 ______ trade", ["foreign"], READ_GAP),
            gap(
              "Evidence of silk trade – 1070 BC, Egypt: hair of a 6 ______ contained silk",
              ["mummy"],
              READ_GAP,
            ),
            gap(
              "1015 AD, north-west China: silk objects were hidden inside 7 ______",
              ["caves"],
              READ_GAP,
            ),
          ],
        },
        {
          questions: [
            trueFalse("8 Their first sight of silk created fear among Roman soldiers.", "true"),
            trueFalse(
              "9 The quality of Chinese silk imported by the early Romans varied widely.",
              "not_given",
            ),
            trueFalse(
              "10 The Byzantine emperor first acquired silkworm eggs from the Chinese emperor.",
              "false",
            ),
            trueFalse(
              "11 The price of high-grade Chinese silk fell due to competition from Middle-Eastern producers.",
              "false",
            ),
            trueFalse(
              "12 Silk was produced in the Middle East several centuries before it was produced in Europe.",
              "true",
            ),
            trueFalse("13 Global silk production has declined in recent years.", "false"),
          ],
        },
      ],
    ),
    readingPassage(
      2,
      "14–26",
      "The discovery of a baby mammoth",
      `The discovery of a baby mammoth
A near-perfect frozen mammoth offers clues to a great vanished species

A On a May morning in 2007, on the Yamal Peninsula in northwestern Siberia, a Nenets reindeer herder named Yuri Khudi stood on a sandbar on the Yuribey River, looking carefully at a diminutive corpse. Although he'd never seen such an animal before, Khudi had seen many mammoth tusks, the thick corkscrew shafts that his people found each summer, and this persuaded him the corpse was a baby mammoth. It was eerily well preserved. Apart from its missing hair and toenails, it was perfectly intact. Khudi realised the find might be significant and he knew he couldn't just return home and forget all about it. He therefore decided to travel to the small town of Yar Sale to consult an old friend named Kirill Serotetto. His friend took him to meet the director of the local museum, who persuaded the local authorities to fly Khudi and Serotetto back to the Yuribey River to collect the baby mammoth.

B Mammoths became extinct between 14,000 and 10,000 years ago and since the extinctions coincided with the end of the most recent Ice Age, many researchers believe that the primary cause of the great die-off was the sharp rise in temperature, which dramatically altered the vegetation. 'We have strong evidence that the temperature rise played a significant part in their extinction,' says Adrian Lister, a palaeontologist and mammoth expert at London's Natural History Museum. 'In Eurasia, the timing of the two events matches closely.' The extinctions also coincided, however, with the arrival of modern humans. In addition to exploiting mammoths for food, they used their bones and tusks to make weapons, tools, and even dwellings. Some scientists believe humans were as much to blame as the temperature rise for the great die-off. Some say they caused it.

C The body of the baby mammoth was eventually sent to the St Petersburg Zoological Museum in Russia. Alexei Tikhonov, the museum's director, was one of the first scientists to view the baby, a female. According to Tikhonov, Khudi had rescued 'the best preserved mammoth to come down to us from the Ice Age', and he gratefully named her Lyuba, after Khudi's wife. Tikhonov knew that no-one would be more excited by the find than Dan Fisher, an American colleague at the University of Michigan who had spent 30 years researching the lives of mammoths. Tikhonov invited Fisher, along with Bernard Buigues, a French mammoth hunter, to come and view the baby mammoth. Fisher and Buigues had examined other specimens together, including infants, but these had been in a relatively poor state. Lyuba was another story entirely. Other than the missing hair and toenails, the only flaw in her pristine appearance was a curious dent above the trunk.

D Fisher was particularly excited about one specific part of Lyuba's anatomy: her milk tusks. Through his career, Fisher has taken hundreds of tusk samples. Most of these came from the Great Lakes region of North America, and his research showed that these animals continued to thrive, despite the late Pleistocene* temperature change. On the other hand, to Fisher the tusks often revealed telltale evidence of human hunting. His samples frequently came from animals that had died in the autumn, when they should have been at their peak after summer grazing, and less likely to die of natural causes, but also when humans would have been most eager to stockpile meat for the coming winter. He has done limited work in Siberia, but his analysis of tusks from Wrangel Island, off the coast of Siberia, suggests the same conclusion.

E In December 2007, Buigues arranged for the specimen to be transported to Japan to undergo a CT scan by Naoki Suzuki of the Jikei University School of Medicine. The test confirmed her skeleton was undamaged, and her internal organs seemed largely intact. It also showed that the end of her trunk, and her throat, mouth, and windpipe were filled with dense sediment. Six months later, in a laboratory in St Petersburg, Fisher, Buigues, Suzuki, Tikhonov and other colleagues began a three-day series of tests on Lyuba. During these, Fisher noted a dense mix of clay and sand in her trunk, mouth and throat, which had been indicated earlier by the scan. In fact, the sediment in Lyuba's trunk was packed so tightly that Fisher saw it as a possible explanation for the dent above her trunk. If she was frantically fighting for breath and inhaled convulsively, perhaps a partial vacuum was created in the base of her trunk, which would have flattened surrounding soft tissue. To Fisher, the circumstances of Lyuba's death were clear: she had asphyxiated. Suzuki, however, proposed a different interpretation, seeing more evidence for drowning than asphyxiation.

F Studies are ongoing, but Lyuba has begun to shed the secrets of her short life and some clues to the fate of her kind. Her good general health was shown in the record of her dental development, a confirmation for Fisher that dental research is useful for evaluating health and thus key to investigating the causes of mammoth extinction. Analysis of her well-preserved DNA has revealed that she belonged to a distinct population of Mammuthus primigenius and that, soon after her time, another population migrating to Siberia from North America would take their place. Finally, Lyuba's premolars and tusks revealed that she had been born in late spring and was only a month old when she died.

* Pleistocene era: the time between roughly 2.6 million years ago and 10,000 years ago`,
      [
        {
          questions: (
            [
              [
                "14 Similarities between studies of mammoth remains from different parts of the world",
                "D",
              ],
              ["15 Details of the uses to which mammoth body parts were put", "B"],
              ["16 A theory that accounts for the damage to Lyuba's face", "E"],
              ["17 An explanation of how an individual was able to identify a small corpse", "A"],
              ["18 A comparison between Lyuba and other young mammoth corpses", "C"],
            ] as const
          ).map(([text, answer]) =>
            pick(
              `Which paragraph contains the following information? ${text}`,
              [
                "Paragraph A",
                "Paragraph B",
                "Paragraph C",
                "Paragraph D",
                "Paragraph E",
                "Paragraph F",
              ],
              answer,
              PARAGRAPH,
            ),
          ),
        },
        {
          questions: (
            [
              ["19 The indications are that mammoths died as a result of climate change.", "C"],
              ["20 Teeth analysis is important in discovering why mammoths died out.", "E"],
              [
                "21 The corpse of the baby mammoth is in better condition than any other that has been discovered.",
                "D",
              ],
              [
                "22 It would be a mistake to ignore the baby mammoth's discovery, because of its potential importance.",
                "A",
              ],
              [
                "23 Mammoths often died at a time of year when they should have been in good physical condition.",
                "E",
              ],
            ] as const
          ).map(([text, answer]) =>
            pick(
              `Match the statement with the correct person (you may use a person more than once). ${text}`,
              [
                "Yuri Khudi",
                "Kirill Serotetto",
                "Adrian Lister",
                "Alexei Tikhonov",
                "Dan Fisher",
                "Bernard Buigues",
                "Naoki Suzuki",
              ],
              answer,
              WHO_SAID,
              4,
            ),
          ),
        },
        {
          questions: [
            gap(
              "24 Some researchers say that a marked rise in temperature impacted on mammoths by changing the type of ______ available. (NO MORE THAN TWO WORDS)",
              ["vegetation"],
              READ_GAP,
            ),
            gap(
              "25 Fisher concluded that many of the mammoth tusks he looked at displayed signs of ______ . (NO MORE THAN TWO WORDS)",
              ["human hunting", "hunting"],
              READ_GAP,
            ),
            gap(
              "26 Not long after Lyuba's death, the Mammuthus primigenius group she belonged to was replaced by another group that came from ______ . (NO MORE THAN TWO WORDS)",
              ["North America"],
              READ_GAP,
            ),
          ],
        },
      ],
    ),
    readingPassage(
      3,
      "27–40",
      "What makes a musical expert?",
      `What makes a musical expert?
How does someone become expert in music? And is it really possible to have a 'talent' for music?

Does that class of people acknowledged to be musical experts just have more of the same basic skills we are all endowed with, or do they have a set of abilities – or neural structures – that are totally different from those of the rest of us? Are high levels of musical achievement simply the result of training and practice, or are they based on innate brain structure – what we refer to as 'talent'? Talent can be defined as something that originates in genetic structures and that is identifiable by trained people who can recognize its existence before a person has achieved exceptional levels of performance. The emphasis on early identification means that to investigate it, we study the development of skills in children.

It is evident that some children acquire skills more rapidly than others: the age of onset for walking and talking varies widely, even between children in the same household. There may be genetic factors at work, but these are closely linked with other factors – with a presumably environmental component – such as motivation and family dynamics. Similar factors can influence musical development and can mask the contribution of genetics to musical ability.

Brain studies, so far, haven't been of much use in sorting out the issues. Gottfried Schlaug at Harvard collected brain scans of individuals with absolute pitch* (AP) and showed that a region in the brain called the planum temporale is larger in these people than in others. This suggests that the planum is involved in AP, but it's not clear if it starts out larger in people who eventually acquire AP, or if the acquisition of AP makes the planum increase in size.

Results of research into the areas of the brain involved in skilled motor movement are more conclusive. Studies of violin players have shown that the region of the brain responsible for controlling the movement of the left hand (the hand that requires greater precision in violin playing) increases in size as a result of practice. We do not know yet if the propensity for increase pre-exists in some people and not others.

The evidence against talent comes from research on how much training the experts do. Like experts in mathematics, chess, or sports, experts in music require lengthy periods of instruction and practice. In several studies, the very best music students were found to have practiced more than twice as much as the others. In another study, students were secretly divided into two groups based on teachers' perceptions of their talent. Several years later, it was found that the students who achieved the highest performance ratings had practiced the most, irrespective of which 'talent' group they had been assigned to, suggesting that practice does not merely correlate with achievement, but causes it.

Anders Ericsson, at Florida State University, approaches the topic of musical expertise as a general problem in cognitive psychology. He takes as a starting point the assumption that there are certain issues involved in becoming an expert at anything; that we can learn about musical expertise by studying expert chess players, athletes, artists, mathematicians, as well as the musicians themselves. The emerging picture from such studies is that ten thousand hours of practice is required to achieve the level of mastery associated with being a world-class expert – in anything. In study after study, of composers, ice skaters, concert pianists, chess players and master criminals, this number comes up again and again. Someone would do this amount of practice if they practiced, for example, roughly 20 hours a week for ten years. Of course, this does not address why some people do not seem to get anywhere when they practice, and why some people get more out of their practice sessions than others. But no-one has yet found a case in which true world-class expertise was accomplished in less time. It seems that it takes the brain this long to assimilate all that it needs to know to achieve true mastery.

The ten-thousand-hour theory is consistent with what we know about how the brain learns. Learning requires the assimilation and consolidation of information in neural tissue. The more experiences we have with something, the stronger the memory/learning trace for that experience becomes. Although people differ in how long it takes them to consolidate information neurally, it remains true that increased practice leads to a greater number of neural traces, which create stronger memory representation.

The classic rebuttal to this theory goes something like this: 'What about Mozart? I hear that he composed his first symphony at the age of four!' First, there is a factual error here: Mozart did not write it until he was eight. Still, this is unusual, to say the least. However, this early work received little acclaim and was not performed very often. In fact, the only reason we know about it is because the child who wrote it grew up to become Mozart. And Mozart had an expert teacher in his father, who was renowned as a teacher of musicians all over Europe. We do not know how much Mozart practiced, but if he started at age two and worked thirty-two hours a week (quite possible, given that his father was a stern taskmaster) he would have made his ten thousand hours by the time he composed his first symphony. This does not mean that there are no genetic factors involved in Mozart's greatness, but that inborn traits may not be the only cause.

* individuals with absolute pitch: people who can identify or sing any musical note correctly without help`,
      [
        {
          questions: [
            pick(
              "27 In the first paragraph, the writer suggests that a musician who is talented is someone",
              [
                "who is aware of being set apart from other people.",
                "whose brain structure is unlike that of other people.",
                "who can perform extremely well in early childhood.",
                "whose essential skills are more varied than those of ordinary people.",
              ],
              "C",
              READ_MC,
              4,
            ),
            pick(
              "28 According to the writer, what is unclear about the findings of Gottfried Schlaug?",
              [
                "which part of the brain is linked to a particular musical skill",
                "which type of musical skill leads to the greatest change in the brain",
                "whether a feature of the brain is a cause or an effect of a musical skill",
                "whether the acquisition of a musical skill is easier for some people than others",
              ],
              "C",
              READ_MC,
              4,
            ),
            pick(
              "29 According to the writer, what has been established by studies of violin players?",
              [
                "Changes may occur in the brain following violin practice.",
                "Left-handed violinists have a different brain structure from other people.",
                "A violinist's hand size is not due to practice but to genetic factors.",
                "Violinists are born with brains that have a particular structure.",
              ],
              "A",
              READ_MC,
              4,
            ),
            pick(
              "30 According to the writer, findings on the amount of practice done by expert musicians suggest that",
              [
                "talent may have little to do with expertise.",
                "practice may actually prevent the development of talent.",
                "talent may not be recognised by teachers.",
                "expertise may be related to quality of instruction.",
              ],
              "A",
              READ_MC,
              4,
            ),
          ],
        },
        {
          questions: [
            yesNo(
              "31 Anders Ericsson's work with cognitive psychology has influenced other researchers.",
              "NOT GIVEN",
            ),
            yesNo(
              "32 Different areas of expertise seem to have one specific thing in common.",
              "YES",
            ),
            yesNo(
              "33 In order to be useful, practice must be carried out regularly every day.",
              "NOT GIVEN",
            ),
            yesNo(
              "34 Anyone who practices for long enough can reach the level of a world-class expert.",
              "NO",
            ),
            yesNo(
              "35 Occasionally, someone can become an expert at global level with fewer than 10,000 hours' practice.",
              "NO",
            ),
            yesNo(
              "36 Existing knowledge of learning and cognitive skills supports the importance of practice.",
              "YES",
            ),
          ],
        },
        {
          questions: (
            [
              ["The young Mozart received a lot of 37 ______ from his father.", "E"],
              ["The symphony he wrote at the age of 38 ______ ...", "D"],
              ["... was not 39 ______ and may be of only academic interest.", "A"],
              ["Expertise is not solely the result of 40 ______ characteristics.", "G"],
            ] as const
          ).map(([text, answer]) =>
            pick(
              `Summary – Mozart. Choose the word from the list. ${text}`,
              [
                "popular",
                "artistic",
                "completed",
                "eight",
                "tuition",
                "encouragement",
                "inherited",
                "four",
                "practice",
                "two",
              ],
              answer,
              SUMMARY,
            ),
          ),
        },
      ],
    ),
    writingTask(
      1,
      `The table below shows the proportion of women in the labour force and women in management in five countries.
Summarise the information by selecting and reporting the main features, and make comparisons where relevant.

Country — women (%) in labour force — women (%) in management
Australia — 42 — 43
Egypt — 20 — 12
Sri Lanka — 42 — 9
Japan — 48 — 17
United States — 46 — 43`,
      `The table presents data on women in the workforce and in management in five countries.

At a glance, Australia, Sri Lanka, Japan and the United States have a fairly gender-balanced labour force compared with Egypt. However, as far as management is concerned, the table shows a substantial gender gap in all of the countries except Australia and the United States.

First and foremost, almost half of the workforce in Japan is female, at 48%. The United States follows closely, where 46% of positions are held by women. Women make up 42% of both the Australian and the Sri Lankan workforce, while the share of female workers in Egypt is the lowest, at 20%.

Turning to managerial positions, Australia and the United States hold the highest percentage, both at 43%. By contrast, only 17% of managers in Japan are women, and Egypt has just 12%. The most striking country is Sri Lanka, where only 9% of managers are female.

Australia is the only one of the five countries where the percentage of female managers is higher than the percentage of women in the workforce. (about 200 words)`,
    ),
    writingTask(
      2,
      `Write about the following topic:
The personal information of many individuals is held by large internet companies and organisations.
Do you think the advantages of this outweigh the disadvantages?
Give reasons for your answer and include any relevant examples from your own knowledge or experience.`,
      `There are growing concerns today about the storage of private data by major internet companies like Facebook and Google. In my opinion, the disadvantages of this trend outweigh its conveniences.

These companies would argue that their intentions are primarily to provide better services. This relates first of all to advertising. Facebook, for example, tracks user behaviour and then allows advertisers to target audience segments in order to show them relevant advertising. An individual might therefore see ads related to the kinds of restaurants and music they enjoy most. Secondly, the information is used to create helpful services for consumers. Google Maps is a good example of an entirely free platform, used by millions, that follows individuals, sells intelligence to businesses and makes life more convenient without any obvious drawbacks.

However, the misuse of big data has begun already and will only become worse in the future. The advertisements targeted at individuals are not always harmless. During a recent presidential election in the United States, foreign governments sought out vulnerable groups and fed them false information to influence voting behaviour. Unethical companies use the same targeting tools, often locating vulnerable individuals and encouraging their worst impulses, from fast food to barely legal pharmaceuticals. This is only the beginning: as this material becomes more comprehensive, there are legitimate concerns that authoritarian regimes working with companies will be able to create all-knowing police states.

In conclusion, the marginal benefits of private companies having access to personal information do not outweigh the current and future negatives. It is therefore important that governments regulate these companies and that individuals try to take back a degree of control. (Band 7 sample, about 290 words)`,
    ),
  ],
};

// =================================================================================================
// VOL 1 – Test 2
// =================================================================================================

const vol1test2: MockCourse = {
  title: "IELTS Actual Test – Vol 1, Test 2",
  level: "intermediate",
  description:
    "A complete IELTS Academic test: four Listening parts with their recordings, three Reading passages and both Writing tasks. " +
    SOURCE,
  lessons: [
    listeningPart(
      "vol1-test2",
      1,
      "Rental property application form",
      `Questions 1–10
Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.

Rental Property Application Form
• Name: Susan Smith (example)
• Phone number: 1 ______ (mobile)
• Email address: susansmith@ 2 ______
• Current address: 234 Becketts Road, Brisbane 4054
• New Zealand employer: Auckland Hospital
• Occupation: a 3 ______
• Rental start date: 8th February
• Preferred property type: first preference, a house with a 4 ______ ; second preference, an apartment with a big 5 ______
• Bedrooms: two
• Furnishings: a 6 ______ is required
• Maximum rent: 7 $ ______ per week
• Preferred location: near the 8 ______
• Other requirements: must have 9 ______ nearby; would like 10 ______ included in the rent`,
      [
        gap("Phone number: 1 ______ (mobile)", ["614381997"], FORM, 4),
        gap("Email address: susansmith@ 2 ______", ["post.com"], FORM, 4),
        gap("Occupation: a 3 ______", ["chemist"], FORM),
        gap("First preference: a house with a 4 ______", ["garden"], FORM),
        gap("Second preference: an apartment with a big 5 ______", ["balcony"], FORM),
        gap("Furnishings: a 6 ______ is required", ["fridge", "refrigerator"], FORM),
        gap("Maximum rent: $ 7 ______ per week", ["400"], FORM),
        gap("Preferred location: near the 8 ______", ["beach"], FORM),
        gap("Other requirements: must have 9 ______ nearby", ["parking"], FORM),
        gap("Would like 10 ______ included in the rent", ["electricity"], FORM),
      ],
    ),
    listeningPart(
      "vol1-test2",
      2,
      "The Pre-school Family Centre",
      `Questions 11–20
Complete the notes below. Write NO MORE THAN THREE WORDS AND/OR A NUMBER for each answer.

The Pre-school Family Centre
Features of the Pre-school Family Centre
• for children from 11 ______ to 5 years old
• run as a 12 ______ by parents, who attend with their children
• parents receive special 13 ______ from the centre
• children's activities organised in 14 ______ age groups
Facts about the Centre
• sessions from 9.30–12.30 each morning
• one afternoon session to help prepare older children for 15 ______ at school
• parents must make several 16 ______ before they enrol their child
• each centre is officially recognised and receives 17 ______ funding
Parents' Commitments
• take on responsibility for a special 18 ______
• attend one 19 ______
Practical Advice
• attend regularly to help your child gain 20 ______
• younger children may need to leave early
• provide a snack for your child`,
      [
        gap("For children from 11 ______ to 5 years old", ["3 months", "three months"], NOTES),
        gap(
          "Run as a 12 ______ by parents, who attend with their children",
          ["cooperative", "co-operative"],
          NOTES,
        ),
        gap("Parents receive special 13 ______ from the centre", ["training"], NOTES),
        gap("Children's activities organised in 14 ______ age groups", ["mixed"], NOTES),
        gap(
          "One afternoon session to help prepare older children for 15 ______ at school",
          ["reading"],
          NOTES,
        ),
        gap("Parents must make several 16 ______ before they enrol their child", ["visits"], NOTES),
        gap(
          "Each centre is officially recognised and receives 17 ______ funding",
          ["government"],
          NOTES,
        ),
        gap("Parents' commitments: take on responsibility for a special 18 ______", ["job"], NOTES),
        gap("Parents' commitments: attend one 19 ______", ["meeting"], NOTES),
        gap("Attend regularly to help your child gain 20 ______", ["confidence"], NOTES),
      ],
    ),
    listeningPart(
      "vol1-test2",
      3,
      "Presentation on foot injuries among sports players",
      `Questions 21–26
Choose the correct letter, A, B or C.

Questions 27 and 28
Choose TWO letters, A–E.
Which TWO treatment techniques did the female runner find useful for her swollen heel?
A massage   B ultrasound   C rest   D balancing exercises   E ice

Questions 29 and 30
Choose TWO letters, A–E.
Which TWO sports did the male sprinter find most effective during his rehabilitation programme?
A swimming   B weight-training   C running on grass   D cycling   E jumping`,
      [
        pick(
          "21 John and Cath's presentation plans are different in",
          ["the examples used.", "the order of information.", "the main points made."],
          "A",
          LISTEN_MC,
        ),
        pick(
          "22 What do the students agree about the anatomy section of their presentation?",
          [
            "It would be better if Cath spoke about it.",
            "It should be kept quite short.",
            "It should be based on information from the internet.",
          ],
          "B",
          LISTEN_MC,
        ),
        pick(
          "23 What do the students agree to include in the last section?",
          ["visuals of injuries", "demonstrations of treatment", "interviews with patients"],
          "B",
          LISTEN_MC,
        ),
        pick(
          "24 What is said about the different types of heel injury?",
          [
            "Diagnosis is straightforward.",
            "They are expensive to treat.",
            "Some are more serious than others.",
          ],
          "C",
          LISTEN_MC,
        ),
        pick(
          "25 On the subject of causes of heel injuries, the students agree to",
          [
            "focus on a single reason.",
            "reject certain approaches.",
            "use a source written by their professor.",
          ],
          "A",
          LISTEN_MC,
        ),
        pick(
          "26 What does Cath say about stretching as a treatment?",
          [
            "It is potentially risky.",
            "It is commonly confused with strengthening.",
            "It is the least effective part of treatment.",
          ],
          "A",
          LISTEN_MC,
        ),
        chooseSeveral(
          "27–28 Which TWO treatment techniques did the female runner find useful for her swollen heel?",
          ["massage", "ultrasound", "rest", "balancing exercises", "ice"],
          ["A", "C"],
          { L_SPECIFIC_DETAIL: 0.6, L_DISTRACTORS: 0.4 },
        ),
        chooseSeveral(
          "29–30 Which TWO sports did the male sprinter find most effective during his rehabilitation programme?",
          ["swimming", "weight-training", "running on grass", "cycling", "jumping"],
          ["B", "D"],
          { L_SPECIFIC_DETAIL: 0.6, L_DISTRACTORS: 0.4 },
        ),
      ],
    ),
    listeningPart(
      "vol1-test2",
      4,
      "Different types of supermarket layout",
      `Questions 31–36
Complete the table below. Write NO MORE THAN THREE WORDS for each answer.

Different Types of Supermarket Layout
• Grid – parallel aisles. Advantages: efficient use of floor space; controls 31 ______ . Disadvantages: uninteresting layout; shoppers can 32 ______ through their shopping.
• Free-form – 33 ______ organisation. Advantages: customers need more 34 ______ to find products. Disadvantages: poor use of space, so less 35 ______ .
• Boutique – displays arranged around a food speciality. Advantages: separates space into 36 ______ ; creates an attractive image. Disadvantages: poor use of space.

Questions 37–40
Which types of products are placed in each location in supermarkets? Choose FOUR answers, A–F.
A more expensive products
B most profitable products
C products reduced in price
D products aimed at children
E products requiring careful selection
F slow-moving products
Locations: 37 quieter areas   38 end of aisles   39 middle shelves   40 near the entrance`,
      [
        gap("Grid layout. Advantages: controls 31 ______", ["traffic flow"], NOTES),
        gap(
          "Grid layout. Disadvantages: shoppers can 32 ______ through their shopping",
          ["rush"],
          NOTES,
        ),
        gap("Free-form layout. Description: 33 ______ organisation", ["random"], NOTES),
        gap(
          "Free-form layout. Advantages: customers need more 34 ______ to find products",
          ["time"],
          NOTES,
        ),
        gap(
          "Free-form layout. Disadvantages: poor use of space, so less 35 ______",
          ["cost-effective", "cost effective"],
          NOTES,
        ),
        gap(
          "Boutique layout. Advantages: separates space into 36 ______",
          ["smaller areas"],
          NOTES,
        ),
        ...(
          [
            ["37 quieter areas", "E"],
            ["38 end of aisles", "F"],
            ["39 middle shelves", "A"],
            ["40 near the entrance", "B"],
          ] as const
        ).map(([text, answer]) =>
          pick(
            `Which type of product is placed in this location? ${text}`,
            [
              "more expensive products",
              "most profitable products",
              "products reduced in price",
              "products aimed at children",
              "products requiring careful selection",
              "slow-moving products",
            ],
            answer,
            LISTEN_MC,
          ),
        ),
      ],
    ),
    readingPassage(
      1,
      "1–13",
      "The Clipper Races",
      `The Clipper Races: an era of competition between cargo ships

During the seventeenth and eighteenth centuries, the British East India Company had the monopoly on trade with China and India. This meant that because no rival could legally import tea or other goods from these countries at this time, the company was rarely in a hurry to transport its merchandise. Instead, its priority was to minimise costs by carrying as much as possible on each ship. This meant that its ships – known as East Indiamen – were enormous, strong and very slow.

By 1800, the average East Indiaman could carry 1,200 tons of merchandise. The trading pattern for China tea usually meant the East Indiamen set sail from Britain in January, sailed round the Cape of Good Hope at the southernmost tip of Africa, and arrived in China in September. There they would load up that year's tea harvest, set off again and, depending on the wind and weather, aim to arrive back by the following September. So even with favourable sailing conditions, the round trip lasted almost two years, and if anything went wrong it could take a lot longer.

However, by 1834 the company had lost its trading monopolies, and tea had become a freely traded item. Having no more use for its great ships, the company sold them off, and many were bought by merchants or their captains, who continued to plough the seas between Britain and China. But now that tea could be traded freely, a few smart sailors began to realise that whoever brought each new harvest of tea to Britain first, stood to make the most money.

This was partly because if you were home first, you could sell your shipment of tea before your competitors even arrived, and partly because consumers in Britain in the nineteenth century believed that the fresher and earlier-picked the tea, the better the resulting drink. Tea traders now needed faster, sleeker ships to bring their precious cargo back. Nevertheless, in Britain this idea only caught on slowly, and while the 1840s saw a few faster ships launched, for the time being many merchants remained satisfied with the slow but reliable East Indiamen.

In fact it was the Americans who pioneered the first clipper ships. These vessels were fast and slender, with a narrow hull that was deeper at the back than at the front and masses of sails on tall masts. They earned their name from the way that they clipped off journey times. British merchants resolved to build their own clippers to rival the Americans and the first British tea clipper, Stornoway, was built in Aberdeen in 1850. More tea clippers were designed and built in Britain throughout the 1850s and 1860s; they had a narrower beam than their American equivalents, making them less powerful during storms, but faster in calmer weather.

There was a great spirit of competition between the British and American ships plying the tea trade, but to begin with the Americans had the edge. Then in 1851 a British ship owner, Richard Green, built the aptly named clipper Challenger, with the stated intention of beating the American ships. Loaded with tea, Challenger left China for London in 1852 at the same time as the American clipper Challenge, a much larger, older ship, already greatly admired for its speed. Large sums were bet on which would complete the journey first. In the event, the British ship beat its rival to London by two days, amid much jubilation. From then on, such international races grew in popularity.

After 1855, American participation in the British tea trade gradually stopped. But even without the Anglo-American rivalry, the competitive spirit continued. It was really ignited when new ports were opened up for trade in China. These included Foochow, which was much closer to the tea-producing areas than Canton, the port used previously. As a result, tea could be loaded onboard earlier and fresher, and the clippers could set off in late May or early June – sometimes not even taking time to fill out the official paperwork – racing back to Britain whatever the difficulties.

They sped down through the South China Sea and into the Indian Ocean, then raced to get round the southernmost tip of Africa at the Cape of Good Hope. Then it was north across the vast Atlantic, past the Azores, through the English Channel and into the estuary of the River Thames. Once there, they would be towed by tugs, up the river and into the docks.

The cargo of the winning ship could earn a premium of up to sixpence per pound – and so the captain and crew were rewarded by the owners of the cargo. But the races were about more than just money: the crews, about 40 men on each clipper, were expert sailors, proud of their ships, and they delighted in competing against each other. Without their enthusiasm, the races would never have happened, since getting the ship home as fast as possible required the crew to be totally dedicated and to sacrifice much of their rest for the duration of the race.`,
      [
        {
          questions: [
            trueFalse(
              "1 In the seventeenth and eighteenth centuries, the British East India Company faced a lot of competition.",
              "false",
            ),
            trueFalse(
              "2 Before 1800, cargo size was the most important consideration for the East India Company.",
              "true",
            ),
            trueFalse(
              "3 At best, voyages of the East Indiamen to China and back took nearly two years to complete.",
              "true",
            ),
            trueFalse(
              "4 Before 1834, voyages to and from China were considered to be highly dangerous.",
              "not_given",
            ),
            trueFalse(
              "5 After 1834, the ships which had served the East India Company stopped being used for commercial purposes.",
              "false",
            ),
            trueFalse(
              "6 In the nineteenth century, British drinkers preferred tea made from mature leaves to that made from younger leaves.",
              "false",
            ),
          ],
        },
        {
          questions: [
            gap(
              "Clipper races – the ships: the ships were remarkable for the number of 7 ______ they had.",
              ["sails"],
              READ_GAP,
            ),
            gap(
              "The performance of British tea clippers was particularly affected when there were 8 ______ at sea.",
              ["storms"],
              READ_GAP,
            ),
            gap(
              "The races: it was in a ship called 9 ______ that the British first competed successfully against the Americans.",
              ["Challenger"],
              READ_GAP,
            ),
            gap(
              "Competition increased when additional Chinese trading 10 ______ were established.",
              ["ports"],
              READ_GAP,
            ),
            gap(
              "Merchants were occasionally in such a hurry that they failed to complete the 11 ______ before leaving China.",
              ["paperwork"],
              READ_GAP,
            ),
            gap(
              "At the end of their journey, the ships needed the help of 12 ______ .",
              ["tugs"],
              READ_GAP,
            ),
            gap(
              "The rewards: the crews were motivated by both 13 ______ and their enthusiasm for the competition.",
              ["money"],
              READ_GAP,
            ),
          ],
        },
      ],
    ),
    readingPassage(
      2,
      "14–26",
      "Orientation of birds",
      `Orientation of birds

A For many of us, the way birds are able to orientate is both astounding and difficult to appreciate fully. For instance, the annual migration of the golden plover of the Pacific takes it from Alaska to Hawaii on a flight of well over 3000 kilometres, and if it were to deviate by only one degree, it would miss the island on which it nests.

B The first systematic studies on orientation in birds were made possible by the 'homing instinct' exhibited by so many species. Birds are caught at a time when they show an attachment to their territory, especially during the nesting season. They are taken to some spot, released, and the percentage of returns is recorded. The distance can be varied, and the direction, as well as the method of transporting them, and then the influence of climatic and other factors on their ability to find their way home can be studied. These experiments have shown a wide variation in ability to home, and three types of homing behaviour have been identified.

C In the first type, birds methodically explore the area in which they are released until they pick up some familiar feature, and then they quickly find their way back to the nest. Such birds possess a highly developed visual memory, as experiments with pigeons have shown. Domestic pigeons have been trained to peck at a certain point on an aerial photograph, with a system of rewards, and four years later the birds were still able to respond to this training when placed on the aerial photograph. Birds' eyes have a power of resolution two to three times greater than ours, enabling them to pick up very fine details. If a bird uses only this type of homing behaviour, however, it can only succeed if the point of release is not too far away. If the birds are transported 800 kilometres from their nest, it is only by good fortune that they find their way back as a result of long exploratory flights. Usually, the area known to a bird is its feeding territory. Released within this area, the birds soon make their return; release them outside it and far fewer return. However, if a bird is released for a second time in the same place, its visual memory comes into play, and the bird, no longer requiring tedious exploratory flights, will return much more quickly.

D The second type of homing behaviour is shown by birds that are capable of choosing their flight direction and holding to it for the rest of their journey. How do they decide what direction to take? They appear to choose their normal migration direction even if they are released in a different place from their usual starting point. If, for example, birds which normally fly to the north-east to reach latitude 45 degrees north are released at that latitude, they will immediately start flying north-east anyway. So if they're released further to the west, they'll maintain the correct direction, but fly west of their destination, and so fail to arrive.

E The third type of homing behaviour shows the highest degree of orientation. Released at one point, the birds immediately take stock of it, compare its position with that of the nest, decide on the direction and fly off. This happens even if the birds are in a country right off their migration routes, where they have never been before. In one example, a Laysan albatross returned to its nesting area on Midway Island in the middle of the Pacific, having flown over 5000 kilometres from the west coast of the USA in just over ten days. This is a perfect example of the third type of homing, for the albatross clearly couldn't rely on any landmarks over the vast expanse of the Pacific Ocean.

F The percentage of successful birds varies greatly, being highest in those species with a strong migratory behaviour. Thus the lesser black-backed gull is more migratory than the herring gull and more often reaches 'home'. Great migrants such as the swift have the highest percentage of returns. In one case, seven out of nine alpine swifts were recaptured at their nests after being displaced some 1400 kilometres; one made the journey in three days.

G What part does heredity play in all this? Two research studies suggest that instinctive, i.e. genetically inherited, behaviour patterns play a part in navigation. The first was carried out by Ernst Schüz and it is highly significant. Schüz caught first-year European storks and released them later, after the departure of the adult storks at a time when they normally make their south-west autumn migration to Africa. The recaptures showed that, in spite of the fact that there were no adults to guide them, the birds unanimously headed south-west. This was a most striking finding, for it showed that the birds had an innate and unlearned attraction for the African wintering area that they have occupied for thousands of years.

H The case of starlings is a little different. These birds have a great aptitude for homing, but this behaviour differs in the different age groups. Birds that were shifted to the south-east of their normal migration route split into two lots. The adults, in full possession of their gift for orientation, found their wintering area by modifying their direction by 90 degrees, whereas the juveniles sought their winter quarters to the south-east of their real position.`,
      [
        {
          questions: [
            gap(
              "Types of homing behaviour – first type: birds rely on their sophisticated 14 ______ . (NO MORE THAN TWO WORDS)",
              ["visual memory"],
              READ_GAP,
            ),
            gap(
              "Second type: birds select their accustomed 15 ______ , no matter where they are released.",
              ["migration direction"],
              READ_GAP,
            ),
            gap(
              "Second type: as a result, they may miss their 16 ______ .",
              ["destination"],
              READ_GAP,
            ),
            gap(
              "Third type: birds orientate correctly, even when released in an unfamiliar place and have no 17 ______ to make use of.",
              ["landmarks"],
              READ_GAP,
            ),
            gap(
              "Third type: one bird with this type of skill is the 18 ______ .",
              ["albatross", "Laysan albatross"],
              READ_GAP,
            ),
          ],
        },
        {
          questions: (
            [
              ["19 the effects of distance on some birds' ability to find their nests", "C"],
              [
                "20 a methodology for testing the general ability of birds to find their nests",
                "B",
              ],
              ["21 one aspect of physical ability in humans and birds", "C"],
              ["22 how some birds' migration was delayed for experimental purposes", "G"],
            ] as const
          ).map(([text, answer]) =>
            pick(
              `Which paragraph contains the following information? (You may use a letter more than once.) ${text}`,
              ["A", "B", "C", "D", "E", "F", "G", "H"].map((letter) => `Paragraph ${letter}`),
              answer,
              PARAGRAPH,
            ),
          ),
        },
        {
          questions: (
            [
              ["23 domestic pigeon", "C"],
              ["24 alpine swift", "F"],
              ["25 European stork", "A"],
              ["26 starling", "D"],
            ] as const
          ).map(([text, answer]) =>
            pick(
              `Which point does this bird illustrate? ${text}`,
              [
                "an ability to orientate without previous training",
                "the speed at which birds can fly",
                "the ability to remember things seen previously",
                "the effect of age on homing ability",
                "the strength required to fly a great distance",
                "a high success rate in finding nests",
                "the importance of seasonal cues for migrating birds",
              ],
              answer,
              WHO_SAID,
              4,
            ),
          ),
        },
      ],
    ),
    readingPassage(
      3,
      "27–40",
      "The role of accidents in business",
      `The role of accidents in business

In 1894 Dr John Kellogg and his brother, Will, were supervising a hospital and health spa in Michigan. The patients were on a restricted diet. One day, the brothers left cooked wheat untended for more than 24 hours. When they returned, they saw what they had done. It was no good to eat, but they decided to run the stale wheat through rollers, just to see how it would turn out. Normally, the process produced long sheets, but they were surprised to discover that this time the rollers created flat flakes. They baked them, and then tried the same thing with corn. From this accidental discovery came the cornflakes that generations have now been eating for breakfast.

Accidents happen; there is nothing predictable and orderly about innovation. Nobel laureate Sir Alan Hodgkin, who discovered how nerve cells transmit electrical impulses between the skin and the brain, commented: 'I believe that the record of my published papers conveys an impression of directedness and planning which does not at all coincide with the actual sequence of events.'

The same rule applies in business. The mistake that gave us cornflakes keeps repeating itself in the history of disruptive innovation, the kind that transforms markets. Louis Daguerre, for instance, discovered the technique that gave us photography in the 1830s, when drops of mercury from a shattered thermometer produced a photographic image. The microwave was discovered when Percy Spencer, a scientist with Raytheon, was testing a new vacuum tube and discovered that the sweet in his pocket had melted. The artificial sweetener, saccharin, was the unintentional result of a medical scientist's work on a chemical treatment for gastric ulcers. While working for the firm 3M, researcher Art Fry had no idea he was taking the first steps towards Post-it Notes when he used bits of adhesive office paper that could be easily lifted off the page to replace the scrap paper bookmarks that kept falling out of his hymn book.

Breakthrough and disruptive innovation are rarely driven by orderly process. Usually they come out of a chaotic, haphazard mess, which is why big companies, full of managers schooled in business programmes designed to eliminate random variation and mistakes, struggle with them. In these sorts of environments, accidents are called failures and are discouraged.

It is no surprise then that research from the late British economist Paul Geroski and London Business School's Constantinos Markides found that companies that were skilled at innovation were usually not that skilled when it came to commercialisation, and vice versa. Their book, Fast Second, divides businesses into 'colonists' and 'consolidators'. Small and nimble, colonists are adept at creating market niches but are terrible institution builders. Consolidators, with their strong cultures of discipline and cost control, know how to take clever ideas from other firms and turn them into mass-market items. Microsoft is a prime instance of this.

With companies spending hundreds of billions of dollars on research and development, US academics Robert Austin and Lee Devin examined how managers can encourage productive slip-ups. In their article Accident, Intention and Expectation in the Innovation Process, they argue that business processes actually prevent helpful mis-steps from occurring. According to their catalogue of accidents, not all false steps and mishaps are equal. Accidents, they say, come from unlikely mental associations such as memories and vague connections, looking for something and finding it in an unexpected way, looking for one thing and finding something else, and not looking for anything but finding something valuable.

Accident-prone innovation, they say, requires companies to get outside the 'cone of expectation'. It means throwing together groups from diverse backgrounds, and combining ideas in unpredictable ways. Other strategies also include having systems that watch out for accidents and examine them for value, generating them when they do not happen often enough, seizing on the useful ones, capturing their valuable features, and building on them to add value and give potential for useful accidents.

All this, however, requires thinking that is often counter-intuitive to the way businesses operate. In other words, it is the kind of thinking that goes against the beliefs of most business managers. It runs counter to the notion frequently pushed by consultants that you can 'harness' creativity and direct it to line up with intention. 'The cost of accidents ... In business, people tend to call such efforts failure.' (A line of the original paper is missing here.)

There are tentative signs that more companies are starting to realise that failure can lead to commercial gain, and that this is part of the risk-taking that underpins innovation. Australia's largest brewing company, for example, made a bad error when it launched a new beer called Empire Lager, pitched at younger consumers. Having spent a fortune creating a beer with a sweeter taste, designing a great-looking bottle and a television campaign, Foster's was left with a drink that no-one wanted to buy. The target market was more interested in brands built up by word of mouth.

Instead of writing off the unsuccessful product launch, Foster's used this lesson to go on and develop other brands instead. One of them, Pure Blonde, is now ranked as Australia's fifth-largest beer brand. Unlike Empire Lager, there has been almost no promotion and its sales are generated more by word of mouth.

Other companies are taking similar steps to study their own slip-ups. Intuit, the company behind financial tools such as Quicken, holds regular 'When Learning Hurts' sessions. But this sort of transformation is never easy. In a market that focuses on the short term, convincing employees and shareholders to tolerate failure and not play it safe is a big thing to ask.`,
      [
        {
          questions: [
            yesNo(
              "27 The delay in the process used by the Kellogg brothers affected the final product.",
              "YES",
            ),
            yesNo(
              "28 Sir Alan Hodgkin is an example of someone whose work proceeded in a logical and systematic way.",
              "NO",
            ),
            yesNo("29 Daguerre is an exception to the general rule of innovation.", "NO"),
            yesNo(
              "30 The discovery of saccharin occurred by accident during drug research.",
              "YES",
            ),
            yesNo(
              "31 The company 3M should have supported Art Fry by funding his idea of Post-it Notes.",
              "NOT GIVEN",
            ),
          ],
        },
        {
          questions: (
            [
              ["32 The usual business environment", "E"],
              ["33 Geroski and Markides's book", "G"],
              ["34 Microsoft is an example of a company which", "C"],
              ["35 The origin of useful accidents", "A"],
            ] as const
          ).map(([text, answer]) =>
            pick(
              `Complete the sentence with the correct ending. ${text} ...`,
              [
                "can be found in unusual thoughts and chance events.",
                "can be taught in business schools.",
                "has made a success from someone else's invention.",
                "is designed to nurture differences.",
                "is unlikely to lead to creative innovation.",
                "says that all mistakes are the same.",
                "shows that businesses are good at either inventing or selling.",
                "suggests ways of increasing the number of mistakes.",
              ],
              answer,
              READ_MC,
              4,
            ),
          ),
        },
        {
          questions: [
            pick(
              "36 How do Austin and Devin advise companies to get out of the 'cone of expectation'?",
              [
                "by decreasing the number of company systems",
                "by forming teams of different types of people",
                "by hiring new and creative people",
                "by holding regular brainstorming meetings",
              ],
              "B",
              READ_MC,
              4,
            ),
            pick(
              "37 In recommending 'counter-intuitive' thinking, what do Austin and Devin imply?",
              [
                "that failing at business is bad for staff morale",
                "that innovation cannot be planned for",
                "that most businesses should be devoted to avoiding mistakes",
                "that the cost of mistakes is an important consideration",
              ],
              "D",
              READ_MC,
              4,
            ),
            pick(
              "38 The writer describes the Empire Lager disaster in order to show that",
              [
                "success can come out of a business failure.",
                "the majority of companies now value risk-taking.",
                "TV advertising works better on older people.",
                "young beer drinkers do not like a sweet taste.",
              ],
              "A",
              READ_MC,
              4,
            ),
            pick(
              "39 Pure Blonde has been more successful than Empire Lager because",
              [
                "digital media other than TV were used.",
                "it was advertised under a different brand name.",
                "it was launched with very little advertising.",
                "the advertising budget was larger.",
              ],
              "C",
              READ_MC,
              4,
            ),
            pick(
              "40 The writer concludes that creating a culture that learns from mistakes",
              [
                "brings short-term financial gains.",
                "can be very difficult for some companies.",
                "holds no risk for workers.",
                "is a popular move with shareholders.",
              ],
              "B",
              READ_MC,
              4,
            ),
          ],
        },
      ],
    ),
    writingTask(
      1,
      `The two maps below show road access to a city hospital in 2007 and in 2010.
Summarise the information by selecting and reporting the main features, and make comparisons where relevant.

Maps: /media/seed/actual-tests/vol1-test2-writing-task-1.png`,
      `The two maps describe the changes that took place around a city hospital from 2007 to 2010. Overall, the largest changes involved transport, including additional public parking, a nearby bus station and two new roundabouts.

Most of the area underwent very little change. Ring Road, City Road and Hospital Road all remained largely the same, though two small lanes were built off Hospital Road to link up with the new bus station, and roundabouts were added at both ends of Hospital Road, where it meets Ring Road and City Road. The hospital building itself was unaltered, while the bus stops that had lined Hospital Road in 2007 were replaced by the bus station.

The other main changes concerned parking. In 2007 there was a single car park along Hospital Road for both staff and the public. By 2010 public and staff parking had been separated: the old car park became a staff car park, and a new public car park was added on the east side of the hospital, reached from Ring Road. (about 180 words)`,
    ),
    writingTask(
      2,
      `Write about the following topic:
As well as making money, businesses also have social responsibilities.
To what extent do you agree or disagree?
Give reasons for your answer and include any relevant examples from your own knowledge or experience.`,
      `Businesses have always sought to make a profit, but it is becoming increasingly common to hear people talk about the social obligations that companies have. I completely agree with the idea that businesses should do more for society than simply make money.

On the one hand, I accept that businesses must make money in order to survive in a competitive world. It seems logical that the priority of any company should be to cover its running costs, such as employees' wages and payments for buildings and utilities. On top of these costs, companies also need to invest in improvements and innovations if they wish to remain successful. If a company is unable to pay its bills or meet the changing needs of customers, any concerns about social responsibilities become irrelevant. In other words, a company can only make a positive contribution to society if it is in good financial health.

On the other hand, companies should not be run with the sole aim of maximising profit; they have a wider role to play in society. One social obligation that owners and managers have is to treat their employees well, rather than exploiting them. For example, they could pay a "living wage" to ensure that workers have a good quality of life. I also like the idea that businesses could use a proportion of their profits to support local charities, environmental projects or education initiatives. Finally, instead of trying to minimise their tax payments by using accounting loopholes, I believe that company bosses should be happy to contribute to society through the tax system.

In conclusion, I believe that companies should place as much importance on their social responsibilities as they do on their financial objectives. (about 280 words)`,
    ),
  ],
};

// =================================================================================================
// VOL 1 – Test 3
// =================================================================================================

const vol1test3: MockCourse = {
  title: "IELTS Actual Test – Vol 1, Test 3",
  level: "intermediate",
  description:
    "A complete IELTS Academic test: four Listening parts with their recordings, three Reading passages and both Writing tasks. " +
    SOURCE,
  lessons: [
    listeningPart(
      "vol1-test3",
      1,
      "Riverdale Pre-school",
      `Questions 1–10
Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.

Riverdale Pre-school
• Children: 20 in a class (example)
• Classes: first group – Mrs Oliver; second group – Mrs 1 ______
• Hours and days: Suzie will attend 3 days a week for a total of 2 ______ hours
Activities
• Outside time: running, playing, or something quieter; just got a new piece of equipment; intend to make a 3 ______
• Indoors: this year, 4 ______ activities are popular; they hear a 5 ______ every day
Fees
• Now costs $ 6 ______ per term
• Fees include: a trip to a 7 ______ this year; the chance to take home a 8 ______ every week
Do not forget
• Put a 9 ______ in Suzie's bag
• Arrange a visit; phone number: 10 ______`,
      [
        gap("Classes: second group – Mrs 1 ______", ["Keogh"], FORM, 4),
        gap(
          "Suzie will attend 3 days a week for a total of 2 ______ hours",
          ["15", "fifteen"],
          FORM,
        ),
        gap("Outside time: they intend to make a 3 ______", ["garden"], FORM),
        gap("Indoors: this year, 4 ______ activities are popular", ["music"], FORM),
        gap("Indoors: they hear a 5 ______ every day", ["story"], FORM),
        gap("Fees: now costs $ 6 ______ per term", ["470"], FORM),
        gap("Fees include a trip to a 7 ______ this year", ["farm"], FORM),
        gap("Fees include the chance to take home a 8 ______ every week", ["toy"], FORM),
        gap("Do not forget: put a 9 ______ in Suzie's bag", ["pillow"], FORM),
        gap("Arrange a visit; phone number: 10 ______", ["0914638520"], FORM, 4),
      ],
    ),
    listeningPart(
      "vol1-test3",
      2,
      "Part-time work for students",
      `Questions 11–15
Complete the sentences below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer.
11 Special conditions may apply to ______ students looking for a job.
12 The university Job Centre is located on the ______ .
13 The Job Centre remains open until ______ .
14 The only day the employment lawyer is available is ______ .
15 The university ______ regularly advertises new jobs.

Questions 16–20
Choose the correct letter, A, B or C.`,
      [
        gap(
          "11 Special conditions may apply to ______ students looking for a job.",
          ["overseas", "international"],
          NOTES,
        ),
        gap(
          "12 The university Job Centre is located on the ______ .",
          ["Woodside", "Woodside campus"],
          NOTES,
        ),
        gap(
          "13 The Job Centre remains open until ______ .",
          ["8", "8 pm", "8 p.m.", "8.00", "8:00", "eight"],
          NOTES,
        ),
        gap("14 The only day the employment lawyer is available is ______ .", ["Tuesday"], NOTES),
        gap("15 The university ______ regularly advertises new jobs.", ["website"], NOTES),
        pick(
          "16 At present, the university is offering part-time work in",
          ["its offices.", "the IT centre.", "the car parks."],
          "C",
          LISTEN_MC,
        ),
        pick(
          "17 Local employers visit the university",
          ["only in the first term.", "twice a term.", "throughout the year."],
          "C",
          LISTEN_MC,
        ),
        pick(
          "18 According to the speaker, a part-time job can",
          [
            "lead to a full-time job after graduation.",
            "provide a useful work record for the future.",
            "give the chance to develop team-work skills.",
          ],
          "B",
          LISTEN_MC,
        ),
        pick(
          "19 Students who work part-time",
          ["will be taxed.", "will be paid every week.", "will need private insurance."],
          "A",
          LISTEN_MC,
        ),
        pick(
          "20 Part-time student workers are advised to",
          ["give notice in writing.", "communicate by email.", "have a mobile phone."],
          "C",
          LISTEN_MC,
        ),
      ],
    ),
    listeningPart(
      "vol1-test3",
      3,
      "Research project",
      `Questions 21–26
Choose the correct letter, A, B or C.

Questions 27 and 28
Choose TWO letters, A–E.
Which TWO strategies will John use to encourage people to fill out his questionnaire?
A using simple language
B delivering the questionnaires in person
C making the questionnaires anonymous
D providing return envelopes
E trialling the questionnaire on friends

Questions 29 and 30
Choose TWO letters, A–E.
Which TWO pieces of advice does the tutor give John about his questionnaire?
A There should be a mixture of question types.
B Some questions should elicit personal information.
C There should be an introduction to explain the survey's purpose.
D A telephone number should be provided for queries.
E The questions should only take a few minutes to answer.`,
      [
        pick(
          "21 How did John choose the topic of his research project?",
          [
            "He thought the information would be useful for town planning.",
            "He has a special interest in the use of public services.",
            "He read about a similar study which had been done earlier.",
          ],
          "C",
          LISTEN_MC,
        ),
        pick(
          "22 During his research, John is expecting to find that",
          [
            "the use of public services has altered very little.",
            "a group of people has changed its habits.",
            "the most frequently used facility is the library.",
          ],
          "B",
          LISTEN_MC,
        ),
        pick(
          "23 What is the problem with using official records?",
          [
            "They may be lacking in detail.",
            "They may not be readily available.",
            "They may be difficult to analyse.",
          ],
          "A",
          LISTEN_MC,
        ),
        pick(
          "24 What does the tutor think about John using a questionnaire to get information?",
          [
            "He needs to do a course in questionnaire design first.",
            "He should use this method instead of looking at public records.",
            "He will find the practice he gets useful the following year.",
          ],
          "C",
          LISTEN_MC,
        ),
        pick(
          "25 Which new variable does John agree to add to his investigation?",
          ["occupation", "income group", "qualifications"],
          "C",
          LISTEN_MC,
        ),
        pick(
          "26 How many questionnaires will John distribute?",
          [
            "the same number as in the previous study",
            "a greater number than he needs for analysis",
            "the number recommended in the project guidelines",
          ],
          "B",
          LISTEN_MC,
        ),
        chooseSeveral(
          "27–28 Which TWO strategies will John use to encourage people to fill out his questionnaire?",
          [
            "using simple language",
            "delivering the questionnaires in person",
            "making the questionnaires anonymous",
            "providing return envelopes",
            "trialling the questionnaire on friends",
          ],
          ["D", "E"],
          { L_SPECIFIC_DETAIL: 0.6, L_DISTRACTORS: 0.4 },
        ),
        chooseSeveral(
          "29–30 Which TWO pieces of advice does the tutor give John about his questionnaire?",
          [
            "There should be a mixture of question types.",
            "Some questions should elicit personal information.",
            "There should be an introduction to explain the survey's purpose.",
            "A telephone number should be provided for queries.",
            "The questions should only take a few minutes to answer.",
          ],
          ["B", "C"],
          { L_SPECIFIC_DETAIL: 0.6, L_DISTRACTORS: 0.4 },
        ),
      ],
    ),
    listeningPart(
      "vol1-test3",
      4,
      "Driverless vehicle competition",
      `Questions 31–33
Complete the sentences below. Write NO MORE THAN TWO WORDS for each answer.
Driverless vehicle competition
31 Undergraduates from both the engineering school and the ______ department can definitely take part in the project.
32 The automated vehicles will have to avoid obstacles such as ______ .
33 The tutor mentions one vehicle which used technology such as ______ , lasers and laptops to measure its surroundings.

Questions 34–36
Choose the correct letter, A, B or C.

Questions 37–40
Complete the table below. Write ONE WORD ONLY for each answer.
Schedule
• Early May – introductory 37 ______ about the project
• Late May – essay giving information about relevant 38 ______ and experience
• June – visit to a factory
• September – workshop: discuss 39 ______ ; learn to use the design package
• December – submission of initial designs
• January – selection of the 40 ______`,
      [
        gap(
          "31 Undergraduates from both the engineering school and the ______ department can definitely take part in the project.",
          ["computer science"],
          NOTES,
        ),
        gap(
          "32 The automated vehicles will have to avoid obstacles such as ______ .",
          ["rocks"],
          NOTES,
        ),
        gap(
          "33 The tutor mentions one vehicle which used technology such as ______ , lasers and laptops to measure its surroundings.",
          ["video cameras", "cameras"],
          NOTES,
        ),
        pick(
          "34 The purpose of holding the race is to",
          [
            "interest students in careers in industry.",
            "help provide finance for universities.",
            "find useful new design features.",
          ],
          "C",
          LISTEN_MC,
        ),
        pick(
          "35 The tutor says success will depend on",
          ["the software design.", "good, solid construction.", "sophisticated mechanisms."],
          "A",
          LISTEN_MC,
        ),
        pick(
          "36 This year's competitors were surprised that the vehicles",
          [
            "were so easy to design.",
            "were as successful as they were.",
            "took such a short time to construct.",
          ],
          "B",
          LISTEN_MC,
        ),
        gap("Schedule. Early May: introductory 37 ______ about the project", ["seminar"], NOTES),
        gap(
          "Schedule. Late May: essay giving information about relevant 38 ______ and experience",
          ["skills"],
          NOTES,
        ),
        gap("Schedule. September workshop: discuss 39 ______", ["ideas"], NOTES),
        gap("Schedule. January: selection of the 40 ______", ["team"], NOTES),
      ],
    ),
    readingPassage(
      1,
      "1–13",
      "An important language development",
      `An important language development

Cuneiform, the world's first known system of handwriting, originated some 6,000 years ago in Sumer in what is now southern Iraq. It was most often inscribed on palm-sized, rectangular clay tablets measuring several centimetres across, although occasionally, larger tablets or cylinders were used. Clay was an excellent medium for writing. Other surfaces which have been employed – for example, parchment, papyrus and paper – are not long-lasting and are easily destroyed by fire and water. But clay has proved to be resistant to those particular kinds of damage.

The word 'cuneiform' actually refers to the marks or signs inscribed in the clay. The original cuneiform signs consisted of a series of lines – triangular, vertical, diagonal and horizontal. Sumerian writers would impress these lines into the wet clay with a stylus – a long, thin, pointed instrument which looked somewhat like a pen. Oddly, the signs were often almost too small to see with the naked eye. Cuneiform signs were used for the writing of at least a dozen languages. This is similar to how the Latin alphabet is used today for writing English, French, Spanish and German, for example.

Before the development of cuneiform, tokens were used by the Sumerians to record certain information. For example, they might take small stones and use them as tokens or representations of something else, like a goat. A number of tokens, then, might mean a herd of goats. These tokens might then be placed in a cloth container and provided to a buyer as a receipt for a transaction, perhaps five tokens for five animals. It was not that different from what we do today when we buy some bread and the clerk gives us back a piece of paper with numbers on it to confirm the exchange.

By the 4th century BCE, the Sumerians had adapted this system to a form of writing. They began putting tokens in a container resembling an envelope, and now made of clay instead of cloth. They then stamped the outside to indicate the number and type of tokens inside. A person could then 'read' what was stamped on the container and know what was inside.

Gradually, Sumerians developed symbols for words. When first developed, each symbol looked like the concrete thing it represented. For example, an image which resembled the drawing of a sheep meant just that. Then another level of abstraction was introduced when symbols were developed for intangible ideas such as 'female' or 'hot' or 'God'. Cuneiform, in other words, evolved from a way used primarily to track and store information into a way to represent the world symbolically. Over the centuries, the marks became ever more abstract, finally evolving into signs that looked nothing like what they referred to, just as the letters 'h-o-u-s-e' have no visual connection to the place we live in. At this last stage in the evolution of cuneiform, the signs took the form of triangles, which became common cuneiform signs.

As the marks became more abstract, the system became more efficient because there were fewer marks a reader needed to learn. But cuneiform also became more complex because society itself was becoming more complex, so there were more ideas and concepts that needed to be expressed. However, most linguists and historians agree cuneiform developed primarily as a tool for accounting. Of the cuneiform tablets that have been discovered, excavated and translated, about 75 percent contain this type of practical information, rather than artistic or imaginative work.

Cuneiform writing was used for thousands of years, but it eventually ceased to be used in everyday life. In fact, it died out and remained unintelligible for almost 2,000 years. In the 19th century, a British army officer, Henry Rawlinson, discovered cuneiform inscriptions which had been carved in the surface of rocks in the Behistun mountains in what is present-day Iran. Rawlinson made impressions of the marks on large pieces of paper, as he balanced dangerously on the surrounding rocks.

Rawlinson took his copies home to Britain and studied them for years to determine what each line stood for, and what each group of symbols meant. He found that in the writing on those particular rocks every word was repeated three times in three languages: Old Persian, Elamite and Babylonian. Since the meanings in these languages were already known to linguists, he could thus translate the cuneiform. Eventually, he fully decoded the cuneiform marks and he discovered that they described the life of Darius, a king of the Persian Empire in the 5th century BCE.`,
      [
        {
          questions: [
            trueFalse("1 Cuneiform tablets were produced in different shapes and sizes.", "true"),
            trueFalse(
              "2 When Sumerian writers marked on the clay tablets, the tablets were dry.",
              "false",
            ),
            trueFalse("3 Cuneiform was often difficult to read because of its size.", "true"),
            trueFalse("4 A number of languages adopted cuneiform.", "true"),
            trueFalse("5 Cuneiform signs can be found in some modern alphabets.", "not_given"),
          ],
        },
        {
          questions: [
            gap(
              "Before cuneiform: tokens, for example 6 ______ , were often used",
              ["stones"],
              READ_GAP,
            ),
            gap("The first tokens were kept in containers made of 7 ______", ["cloth"], READ_GAP),
            gap(
              "Tokens were used as a 8 ______ to give when selling something",
              ["receipt"],
              READ_GAP,
            ),
            gap(
              "By the 4th century BCE: tokens were put in a container that looked like a clay 9 ______",
              ["envelope"],
              READ_GAP,
            ),
            gap(
              "At first, signs looked like what they indicated, e.g. 10 ______",
              ["sheep"],
              READ_GAP,
            ),
            gap("Eventually, cuneiform signs were shaped like 11 ______", ["triangles"], READ_GAP),
            gap(
              "According to experts, cuneiform was mainly used for 12 ______",
              ["accounting"],
              READ_GAP,
            ),
            gap(
              "19th-century translation: Rawlinson copied inscriptions onto 13 ______",
              ["paper"],
              READ_GAP,
            ),
          ],
        },
      ],
    ),
    readingPassage(
      2,
      "14–26",
      "Children's comprehension of television advertising",
      `Children's comprehension of television advertising

A In 1874, long before the advent of television, the English Parliament passed a law to protect children 'from their own lack of experience and from the wiles of pushing tradesmen and moneylenders' (James, 1965). The act is one of the earliest governmental policies to address children's vulnerability to commercial exploitation and was produced before major corporations earned huge profits by marketing products directly to children. Yet the issues underlying this 19th-century policy remain much the same in the 21st century.

B Television has long been the predominant medium that advertisers have chosen for marketing products to children. It is estimated that the average child sees more than 40,000 television commercials a year, most of which are 15 to 30 seconds in length (Kunkel, 2001). According to another estimate, children aged 14 years and under make $24 billion in direct purchases and influence $190 billion in family purchases, underscoring the high stakes involved (McNeal, 1987).

C A number of factors have contributed to an unprecedented growth in both the amount and type of advertising directed at children. First and foremost among these are changes in the media environment. In decades past, television programming targeted at children was limited and relegated to time slots unpopular with their parents, such as Saturday mornings (Turow, 1981). Today, the number of channels received in the average US home has escalated with the diffusion of cable television and satellite technologies. In this new multi-channel era, there are numerous national program services devoted exclusively to children. Naturally, these channels deliver significant amounts of child-oriented marketing messages. Although parents may be pleased that their youngsters can now watch children's programming at any hour of the day, they may not recognize that such viewing opportunities entail much greater exposure to advertising than any previous generation of youth has experienced.

D Approximately 80% of all advertising targeted at children falls within four product categories: toys, cereals, candies, and fast-food restaurants (Kunkel et al, 1992). Commercials are highly effective at employing specific features designed to attract children's attention. For example, they use the strategy of introducing unique sound effects and rapidly moving images (Greer et al, 1982). The other most common persuasive strategy employed in advertising to children is to associate the product with playfulness and happiness, rather than to provide any actual product-related information (Kunkel et al, 1992). For example, a commercial featuring Ronald McDonald dancing, singing, and smiling in McDonald's restaurants without any mention of the actual food products available reflects a playful or happy theme. This strategy is also found frequently with cereal ads, which often include cartoon characters to help children identify the product. In contrast, most commercials fail to mention even the major grain used in each cereal.

E Another common feature of advertising to children is the use of product disclosures such as 'batteries not included' or 'each part sold separately'. Studies make clear that young children do not comprehend the intended meaning of these disclaimers. For example, fewer than one in four kindergarten through second grade children could grasp the meaning of 'some assembly required' in a commercial. In contrast, the use of child-friendly language such as 'you have to put it together' more than doubled the proportion of children who understood the qualifying message (Liebert et al, 1977). The phrase 'part of a balanced breakfast' is also a frequent disclosure included in most cereal ads to combat the concern that sugared cereal holds little nutritional value for children. Research shows that most children below age 7 years have no idea what the term 'balanced breakfast' means (Palmer & McDowell, 1981). Rather than informing young viewers about the importance of a nutritious breakfast, this common disclaimer actually leaves many children with the misimpression that cereal alone is sufficient for a meal. This pattern of employing creative terminology in advertising content so as to obscure certain information that might be unhelpful to the sponsor is a long-standing practice that often misleads the consumer (Geis, 1982).

F Very young children do not recognize that there are two fundamentally different categories of television content: programs and commercials. Most children below the age of 4 or 6 exhibit low awareness of the concept of commercials, frequently explaining them as if they were a scene in the program itself. Once this confusion diminishes, children first recognize the difference between programs and commercials based on either affective ('commercials are funnier than TV programs') or perceptual ('commercials are short and programs are long') cues (Blatt et al, 1972).

G Although most children's programs indicate that a commercial break is coming (e.g. by saying 'We'll be right back after these messages'), research reveals that these 'separators' generally do not help children to recognize advertising content (Palmer & McDowell, 1979). This likely occurs because they are not perceptually distinct from the adjacent programming that surrounds them; in fact, many separators feature characters that appear in the same show that the commercial has just interrupted. When an ad includes one of the characters featured in a program, this is known as host-selling. This type of advertising makes the task of discriminating between program and commercial content particularly difficult for young children (Kunkel, 1988) and is thus restricted in the US by the Federal Communications Commission during children's programs.

H In sum, because young children lack the cognitive skills and abilities of older children and adults, they do not comprehend commercial messages in the same way as more mature audiences, and are therefore uniquely susceptible to advertising influence.`,
      [
        {
          questions: (
            [
              ["14 a description of recent innovations in TV broadcasting", "C"],
              ["15 a mention of the main goods and services advertised to children", "D"],
              [
                "16 a reference to a current limitation on television advertising aimed at children",
                "G",
              ],
              ["17 two techniques used to encourage children to watch TV commercials", "D"],
              [
                "18 a type of advertisement that may make children believe the opposite of what is true",
                "E",
              ],
            ] as const
          ).map(([text, answer]) =>
            pick(
              `Which paragraph contains the following information? (You may use a letter more than once.) ${text}`,
              ["A", "B", "C", "D", "E", "F", "G", "H"].map((letter) => `Paragraph ${letter}`),
              answer,
              PARAGRAPH,
            ),
          ),
        },
        {
          questions: (
            [
              [
                "19 Ads often aim to teach children that a brand is fun rather than telling them about what is being sold.",
                "B",
              ],
              [
                "20 Originally, children's programmes were only broadcast when adults rarely watched TV.",
                "D",
              ],
              ["21 Children have a significant impact on what adults buy.", "C"],
              [
                "22 Tests showed that children can follow information if simple words are used.",
                "F",
              ],
            ] as const
          ).map(([text, answer]) =>
            pick(
              `Match the statement with the correct researcher(s). ${text}`,
              [
                "Kunkel",
                "Kunkel et al",
                "McNeal",
                "Turow",
                "Greer et al",
                "Liebert et al",
                "Palmer & McDowell",
                "Geis",
              ],
              answer,
              WHO_SAID,
              4,
            ),
          ),
        },
        {
          questions: [
            gap(
              "How very young children perceive commercials: these children often mistake an advertisement for a 23 ______ from the programme they are watching. (NO MORE THAN TWO WORDS)",
              ["scene"],
              READ_GAP,
            ),
            gap(
              "Children's TV programmes usually include announcements called 24 ______ to show that there is going to be a commercial break.",
              ["separators"],
              READ_GAP,
            ),
            gap(
              "The problem is made more difficult because of a technique called 25 ______ , whereby a person or cartoon figure from the programme is used to sell a product.",
              ["host-selling", "host selling"],
              READ_GAP,
            ),
            gap(
              "From the age of 4 or 6, children may recognise that advertisements are 26 ______ than actual TV programmes.",
              ["funnier", "shorter"],
              READ_GAP,
            ),
          ],
        },
      ],
    ),
    readingPassage(
      3,
      "27–40",
      "A New Voyage Round the World",
      `A New Voyage Round the World
A very old travel book that holds an unusual place in English literature

Part travelogue, part historical record of the Caribbean pirates, part scientific treatise, A New Voyage Round the World was William Dampier's account of his twelve-year series of journeys around the globe from 1679 to 1691. The wealth and novelty of Dampier's descriptions, combined with the highly entertaining accounts of his comrades' escapades, proved so popular with a public hungry for tales of discovery and adventure that A New Voyage went into its third reprint within a year of publication. So ground-breaking was Dampier's account that the writers Swift and Defoe were inspired to create two of the most famous books in the English language, Gulliver's Travels and Robinson Crusoe.

Dampier's commentators have portrayed him as an unusual, not to say peculiar, man. Notwithstanding his undoubted qualities as an observer, he has been variously characterised as aloof, arrogant, hot-tempered and a weak leader of men. When he arrived on the western coast of Australia, he promptly elected to leave and head north out of dislike for the cold of more southerly latitudes. This physical sensitivity has often been seized on by his detractors, who point out that, as a result, Dampier missed out on becoming the name forever associated with the European discovery of Australia, that honour instead going to Captain James Cook some 80 years later. Yet it should be remembered that he was able to endure a never-ending plague of discomforts and ailments in the tropics. And once, wrecked off Ascension Island in the South Atlantic Ocean, he managed with his crew to survive for five weeks without help, living entirely on turtles and goats.

What of his early life, then? Dampier was born in 1651 in Somerset, England, the son of a tenant farmer, George, and his wife Ann. His birthplace, Hymerford House, stands to this day. His parents died before he reached seniority and his guardians apprenticed the young William to a ship's captain, the boy having shown very early 'inclinations to see the world'. There was nothing in his childhood to set Dampier apart from the numerous other young boys who were sent to sea at this time.

Having made brief passages to France and Newfoundland, he completed a more extended voyage to Java, where he began to learn the art of navigation. Returning briefly to Somerset, a neighbour offered Dampier a position overseeing his plantation in Jamaica, which he took up for a time, but he soon returned to sea on a trading voyage among the Caribbean islands. From the viewpoint of posterity, the most significant aspect of this time was that, as plantation manager, Dampier first started to keep a journal.

Although Dampier wrote several books, A New Voyage Round the World is the most important and it is worth considering just why this text met with such success. Certainly, the book would not have done so well purely on the merits of Dampier's findings regarding meteorology and natural history, even though they broke new ground at the time. What appealed more to book buyers of this era was his narrative of life among the pirates of the Caribbean islands, whom he joined for several years after leaving Jamaica. These tales of adventure among rogues and villains who had no regard for the law sparked widespread interest among his countrymen back home. More important even than this, however, it is the superb nature of Dampier's prose, and his ability to communicate so vividly, that raised the book above the common lot.

Dampier himself admits in the book's preface that he received help with the writing of the book, and other evidence exists to suggest that he was assisted by an unknown source. But whatever outside assistance he may have had, the book still has certain problems. In particular, his observations about nature are sometimes roughly dropped into the narrative at very odd junctures and these asides can sometimes interrupt the flow of the story. Dampier himself kept his observations about nature entirely separate from the main body of his travels, and we should therefore hold James Knapton responsible, as he was in charge of checking and revising Dampier's text, and his publishing company brought the finished book to a wider audience.

Dampier's life has been chronicled in full by numerous biographers, and I refer the reader in particular to Clennell Wilkinson's excellent (and sadly out-of-print) 1929 biography, as well as the recent portrait by Anton Gill. In short, despite wide acclaim for his writing, Dampier was not blessed in the art of wealth accumulation. Travelling with the pirates, while providing subsistence and adventure, never netted him the treasure chest that a more astute financial operative might have acquired. He died in 1715, aged sixty-three, in Coleman Street, London.

We have then a man of myriad and colourful parts, and perhaps not always the easiest of sailors to get along with because of his arrogance and hot temper. But to dwell on these aspects today is to miss the point: it is A New Voyage Round the World that should provide the most illuminating and entertaining of Dampier's legacies. Above all, the text is studded with some wonderfully colourful expressions, and readers will enjoy some of the finest descriptions of storms in the English language, and the liberal wit throughout.`,
      [
        {
          questions: [
            pick(
              "27 Which of the following best summarises the writer's point in the first paragraph?",
              [
                "Dampier's book does not fall into a single category.",
                "Readers were not interested in books on the subject of travel.",
                "Today's readers do not appreciate the style of Dampier's writing.",
                "Dampier sailed round the world more quickly than anyone before.",
              ],
              "A",
              READ_MC,
              4,
            ),
            pick(
              "28 The writer refers to Swift and Defoe in order to",
              [
                "provide information regarding Dampier's sources.",
                "compare Dampier to two earlier writers.",
                "give an example of Dampier's influence.",
                "highlight two of Dampier's critics.",
              ],
              "C",
              READ_MC,
              4,
            ),
            pick(
              "29 Dampier left the western coast of Australia because",
              [
                "he wanted to get to the north before Cook arrived.",
                "he found the temperature there unpleasant.",
                "he had problems with his crews.",
                "he required medical attention.",
              ],
              "B",
              READ_MC,
              4,
            ),
            pick(
              "30 What does the writer suggest about Dampier in the second paragraph?",
              [
                "He could cope with physical hardship.",
                "He was a more adventurous explorer than Cook was.",
                "He had a kinder personality than he is given credit for.",
                "He was calm in a crisis.",
              ],
              "A",
              READ_MC,
              4,
            ),
            pick(
              "31 What information is given about Dampier's early life?",
              [
                "He had a difficult relationship with the people looking after him.",
                "He was different from other youths who went to sea.",
                "He wanted to travel from a young age.",
                "He came from a family of sailors.",
              ],
              "C",
              READ_MC,
              4,
            ),
          ],
        },
        {
          questions: (
            [
              [
                "The success of the book cannot solely be attributed to the originality of Dampier's 32 ______ .",
                "F",
              ],
              ["It seems certain that Dampier worked on the book with a mystery 33 ______ .", "E"],
              [
                "Descriptions of 34 ______ were inserted into the account of Dampier's adventures in a way that distracted the reader.",
                "C",
              ],
              [
                "It seems that the responsibility for the final version of the book lies with the 35 ______ .",
                "D",
              ],
            ] as const
          ).map(([text, answer]) =>
            pick(
              `Summary – The text of A New Voyage Round the World. Choose from the list. ${text}`,
              [
                "detailed illustrations",
                "traveller",
                "nature",
                "editor",
                "writer",
                "scientific observations",
                "the crew",
                "artist",
                "plain language",
              ],
              answer,
              SUMMARY,
            ),
          ),
        },
        {
          questions: [
            yesNo(
              "36 Many people wrote biographies of Dampier as a result of personal contact with him.",
              "NOT GIVEN",
            ),
            yesNo("37 Dampier was skilled at making money.", "NO"),
            yesNo("38 The writer presents Dampier as a patient man.", "NO"),
            yesNo(
              "39 A New Voyage Round the World is considered one of the most modern books of its time.",
              "NOT GIVEN",
            ),
            yesNo("40 Dampier supervised his neighbour's plantation in Jamaica.", "YES"),
          ],
        },
      ],
    ),
    writingTask(
      1,
      `The diagram shows how rainwater is collected for the use of drinking water in an Australian town.
Summarise the information by selecting and reporting the main features, and make comparisons where relevant.

Diagram: /media/seed/actual-tests/vol1-test3-writing-task-1.png`,
      `The diagram outlines an Australian town's method of collecting rainwater and turning it into drinking water.

Overall, rainwater from the drains of houses goes through four stages – collection, filtering, storage and chemical treatment – before it becomes drinking water.

As a first step, rainwater falls on the roofs of houses and runs down into drains. The drains channel the water into a series of pipes, which carry it to a water filter, where it is filtered. Next, the filtered water flows into a storage tank.

From the storage tank, water flows through pipes to a water treatment tank, where it is treated with chemicals. This process purifies the water and makes it fit for residents to drink. Finally, the water travels through a separate set of pipes back to the homes, where people use it as drinking water. Care is taken that these pipes are different from the drain pipes.

To summarise, the town follows a four-stage process of collecting, filtering, storing and treating to convert rainwater into pure drinking water. (about 180 words)`,
    ),
    writingTask(
      2,
      `Write about the following topic:
Many people are afraid to leave their home because of their fear of crime. Some people believe that more action should be taken to prevent crime, but others feel that little can be done.
Discuss both views and give your own opinion.
Give reasons for your answer and include any relevant examples from your own knowledge or experience.`,
      `The high crime rate has led many people to be afraid of leaving home, which damages social security and stability. There are conflicting views on whether crime can be prevented or not. Personally, I believe that measures can be taken to reduce crime effectively.

On the one hand, some people believe that there are solutions that will help people feel safer outside their homes. Firstly, offenders should be punished according to the severity of their crimes. Those who commit serious crimes such as murder should receive strict punishment, such as life imprisonment. Strict punishment could deter potential lawbreakers, who might be afraid of the consequences of being caught. Moreover, some people reoffend after being released because they cannot find a decent job and make a living. If education or vocational training were provided in prison, prisoners would be more likely to find work when they return to society. Lastly, schools can play an important role by providing moral lessons that help students develop a sound sense of right and wrong, which could reduce juvenile delinquency.

On the other hand, others argue that little can be done, for several reasons. To begin with, a fear of crime is a state of mind perpetuated by the media: we are constantly bombarded with negative news stories about violence on our streets, so whatever we do to reduce crime, people will still be scared. Another view is that crime is caused by wider structural problems in society that are too difficult to tackle, such as the growing income gap between the rich and the poor.

In conclusion, although tackling crime is challenging, I believe prevention can be achieved through the measures mentioned above. Both the government and the education system should take responsibility for building a secure society. (about 300 words)`,
    ),
  ],
};

export const actualTests: MockCourse[] = [vol1test1, vol1test2, vol1test3];
