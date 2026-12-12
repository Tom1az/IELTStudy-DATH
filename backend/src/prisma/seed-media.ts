// The recordings and videos of the seed courses: their transcripts, and the script that
// backend/media-gen/ turns into the files in frontend/public/media/seed/.
// This file is the single source for both: the seed stores each transcript as the passage's
// `content`, and the generator speaks exactly the same words.
//
// A line or slide item may carry `tts`: what the voice says when it differs from what is shown,
// usually phonemes in [[ ]] to force a stress or a vowel (the transcript shows normal spelling).
import type { SeedPassage } from "./seed-data.ts";

// Neural voices from the Piper project (backend/media-gen/README.md lists their licences)
export type VoiceId = "cori" | "alba" | "northern" | "vctk";

export type ScriptLine = { speaker?: string; text: string; tts?: string };

export type AudioSpec = {
  type: "listening_audio";
  title: string;
  // Path under frontend/public/media/, also the passage's media_path
  mediaPath: string;
  // speaker -> voice; "" is the voice for lines without a speaker
  voices: Record<string, VoiceId>;
  lines: ScriptLine[];
};

export type SlideItem = { text?: string; say: string; tts?: string };

export type Slide =
  | { kind: "title"; heading: string; subheading: string; items: SlideItem[] }
  | { kind: "points"; heading: string; items: SlideItem[] }
  // An example sentence in a large quote box, then its explanation
  | { kind: "example"; heading: string; quote: string; items: SlideItem[] }
  // The Hollins Park map, with letters only or with the answers filled in
  | { kind: "map"; heading: string; reveal: boolean; items: SlideItem[] };

export type VideoSpec = {
  type: "video";
  title: string;
  mediaPath: string;
  voice: VoiceId;
  // Shown in the video's corner, e.g. "IELTS Listening"
  label: string;
  slides: Slide[];
  // A second voice for one slide's lines (the map video's tour guide)
  guide?: { voice: VoiceId; slide: number };
};

export type MediaSpec = AudioSpec | VideoSpec;

// The transcript a passage shows: "Speaker: text" lines for audio, one paragraph per slide for video
export const transcriptOf = (spec: MediaSpec) => {
  if (spec.type === "listening_audio") {
    return spec.lines.map((l) => (l.speaker ? `${l.speaker}: ${l.text}` : l.text)).join("\n");
  }
  return spec.slides.map((s) => s.items.map((i) => i.say).join(" ")).join("\n\n");
};

export const toSeedPassage = (spec: MediaSpec): SeedPassage => ({
  type: spec.type,
  title: spec.title,
  content: transcriptOf(spec),
  mediaPath: spec.mediaPath,
});

// ---------------------------------------------------------------------------------------------
// Voices for the quiz recordings in seed-data.ts (their transcripts live there, with the questions)

export const QUIZ_AUDIO_VOICES: Record<string, Record<string, VoiceId>> = {
  "seed/diagnostic/listening-1.mp3": { Receptionist: "cori", Caller: "northern" },
  "seed/diagnostic/listening-2.mp3": { "": "vctk" },
  "seed/courses/foundations/booking.mp3": { Woman: "alba", Man: "northern" },
};

// ---------------------------------------------------------------------------------------------
// Lesson media, by lesson title. Lesson titles are unique across the seed courses.

const P = "seed/lessons/";

export const LESSON_MEDIA: Record<string, MediaSpec[]> = {
  // ===== IELTS Foundations =====
  "Listening for numbers and spelling": [
    {
      type: "video",
      title: "Video: catching names, numbers and dates",
      mediaPath: `${P}numbers-and-spelling.mp4`,
      voice: "cori",
      label: "IELTS Listening",
      slides: [
        {
          kind: "title",
          heading: "Listening for numbers and spelling",
          subheading: "Listening Section 1",
          items: [
            {
              say: "In this lesson, you'll learn how to catch names, numbers and dates in Section 1 of the IELTS Listening test.",
            },
          ],
        },
        {
          kind: "points",
          heading: "Three things to listen for",
          items: [
            {
              text: "Names are often spelled: H-A-R-T-L-E-Y",
              say: "First, names. Speakers often spell them letter by letter, so write down each letter as you hear it.",
            },
            {
              text: "Numbers come in chunks: 0161 · 498 · 0723",
              say: "Second, numbers. Phone numbers are read in small groups, and zero is often said as 'oh'.",
            },
            {
              text: "Dates: the 14th of March = 14 March",
              say: "Third, dates. Write them in the same format as the question.",
            },
          ],
        },
        {
          kind: "example",
          heading: "Watch for corrections",
          quote: "Classes start on the 12th of March. Sorry, I mean the 14th.",
          items: [
            {
              say: "Speakers often correct themselves, so the first answer you hear is not always the final one.",
            },
            {
              text: "Keep listening until the speaker finishes the point",
              say: "Keep listening until the speaker has finished the point, and then write your answer.",
            },
          ],
        },
        {
          kind: "points",
          heading: "Before you write",
          items: [
            {
              text: "Check the word limit, e.g. ONE WORD AND/OR A NUMBER",
              say: "Before you write, check the word limit in the instructions.",
            },
            {
              text: "Check your spelling: a misspelled answer is wrong",
              say: "And check your spelling, because an answer with a spelling mistake is marked wrong.",
            },
            {
              text: "Now try the practice recording below",
              say: "Now play the practice recording below and write down the details you hear.",
            },
          ],
        },
      ],
    },
    {
      type: "listening_audio",
      title: "Practice recording: enrolling at a language school",
      mediaPath: `${P}enrolling.mp3`,
      // The student spells a name, and this voice spells most clearly
      voices: { Receptionist: "northern", Student: "alba" },
      lines: [
        {
          speaker: "Receptionist",
          text: "Good afternoon, Bridgeport Language School. How can I help you?",
        },
        {
          speaker: "Student",
          text: "Hello. I'd like to enrol on the evening English course, please.",
        },
        { speaker: "Receptionist", text: "Certainly. Could I have your surname?" },
        { speaker: "Student", text: "Yes, it's Whitcombe. W-H-I-T-C-O-M-B-E." },
        { speaker: "Receptionist", text: "Thank you. And a contact number?" },
        { speaker: "Student", text: "It's 07700 900 412." },
        { speaker: "Receptionist", text: "The course starts on Monday the 3rd of October." },
        { speaker: "Student", text: "Oh, I thought it was the 10th." },
        {
          speaker: "Receptionist",
          text: "No, the 10th is the second week. It definitely starts on the 3rd. The fee is 240 pounds for the term.",
        },
        { speaker: "Student", text: "Is there a discount for students?" },
        {
          speaker: "Receptionist",
          text: "Yes, students pay 195 pounds. Just bring your student card on the first evening.",
        },
      ],
    },
  ],
  "Present and past tenses": [
    {
      type: "video",
      title: "Video: present perfect or past simple?",
      mediaPath: `${P}present-and-past.mp4`,
      voice: "northern",
      label: "IELTS Writing",
      slides: [
        {
          kind: "title",
          heading: "Present perfect or past simple?",
          subheading: "Grammar for Writing Task 1",
          items: [
            {
              say: "This lesson explains when to use the present perfect and when to use the past simple. Getting this right matters in Writing Task 1, where you describe changes over time.",
            },
          ],
        },
        {
          kind: "example",
          heading: "Past simple: a finished time",
          quote: "The number of students rose in 2010.",
          items: [
            { say: "Use the past simple for an action at a finished time." },
            {
              text: "Time words: in 2010, last year, three months ago",
              say: "Look for time words such as in 2010, last year, or three months ago.",
            },
          ],
        },
        {
          kind: "example",
          heading: "Present perfect: up to now",
          quote: "The number of students has risen since 2010.",
          items: [
            { say: "Use the present perfect for a change that continues up to now." },
            {
              text: "Time words: since, for, so far, recently",
              say: "Its time words include since, for, so far, and recently.",
            },
          ],
        },
        {
          kind: "points",
          heading: "Check the agreement too",
          items: [
            {
              text: "The number of students has risen. (singular)",
              say: "Also check agreement. 'The number of' takes a singular verb,",
            },
            {
              text: "A number of students have complained. (plural)",
              say: "but 'a number of' means 'many', so it takes a plural verb.",
            },
            {
              text: "Your turn: is the time finished, or does it continue?",
              say: "When you describe a chart, ask yourself: is this time finished, or does it continue up to now?",
            },
          ],
        },
      ],
    },
  ],
  "Word stress basics": [
    {
      type: "video",
      title: "Video: simple rules for word stress",
      mediaPath: `${P}word-stress.mp4`,
      voice: "cori",
      label: "IELTS Speaking",
      slides: [
        {
          kind: "title",
          heading: "Word stress basics",
          subheading: "Pronunciation for Speaking",
          items: [
            {
              say: "In this lesson, you'll learn some simple rules for word stress. Clear stress helps the examiner understand you in the Speaking test.",
            },
          ],
        },
        {
          kind: "points",
          heading: "Nouns and verbs",
          items: [
            {
              text: "PREsent (noun) · preSENT (verb)",
              say: "Many two-syllable words change their stress with their meaning. As a noun, present is stressed on the first syllable. As a verb, present is stressed on the second.",
              tts: "Many two-syllable words change their stress with their meaning. As a noun, [[ pɹˈɛzənt ]] is stressed on the first syllable. As a verb, [[ pɹɪzˈɛnt ]] is stressed on the second.",
            },
            {
              text: "REcord · reCORD · OBject · obJECT",
              say: "The same is true for the noun record and the verb record, and for the noun object and the verb object.",
              tts: "The same is true for the noun [[ ɹˈɛkɔːd ]] and the verb [[ ɹɪkˈɔːd ]], and for the noun [[ ˈɒbdʒɛkt ]] and the verb [[ əbdʒˈɛkt ]].",
            },
          ],
        },
        {
          kind: "points",
          heading: "Endings move the stress",
          items: [
            {
              text: "-graphy: phoTOgraphy",
              say: "Words ending in graphy stress the syllable before the ending: photography.",
            },
            {
              text: "-ic: photoGRAPHic",
              say: "Words ending in ic stress the syllable just before it: photographic.",
            },
            { text: "-tion: inforMAtion", say: "And so do words ending in tion: information." },
          ],
        },
        {
          kind: "points",
          heading: "Your turn",
          items: [
            {
              text: "Listen to the practice recording below",
              say: "Now listen to the practice recording below.",
            },
            {
              text: "Repeat each word and tap on the stressed syllable",
              say: "Repeat each word, and tap the table on the stressed syllable.",
            },
          ],
        },
      ],
    },
    {
      type: "listening_audio",
      title: "Practice recording: hear the stress",
      mediaPath: `${P}word-stress-practice.mp3`,
      voices: { "": "cori" },
      lines: [
        {
          text: "Listen and repeat. The noun is stressed on the first syllable, and the verb on the second.",
        },
        { text: "A present. To present.", tts: "A [[ pɹˈɛzənt ]]. To [[ pɹɪzˈɛnt ]]." },
        { text: "A record. To record.", tts: "A [[ ɹˈɛkɔːd ]]. To [[ ɹɪkˈɔːd ]]." },
        { text: "An object. To object.", tts: "An [[ ˈɒbdʒɛkt ]]. To [[ əbdʒˈɛkt ]]." },
        { text: "Now three words from the same family. Listen to how the stress moves." },
        { text: "Photograph. Photography. Photographic." },
        { text: "Economy. Economic. Economics." },
      ],
    },
  ],
  "Spelling names, numbers and dates": [
    {
      type: "listening_audio",
      title: "Practice recording: letters, numbers and dates",
      mediaPath: `${P}letters-numbers-dates.mp3`,
      voices: { "": "alba" }, // the clearest voice for letters
      lines: [
        {
          text: "Let's practise the letters that are easy to confuse. Listen: H, A, J, K.",
          tts: "Let's practise the letters that are easy to confuse. Listen: H-A-J-K.",
        },
        { text: "Now: B, C, D, E, G, P, T, V.", tts: "Now: B-C-D-E-G-P-T-V." },
        { text: "Now spell this surname with me: Graves. G-R-A-V-E-S." },
        {
          text: "Phone numbers are read in chunks. Listen: 0161 498 0723. Zero is often said as 'oh', and two of the same number can be said as 'double': double five.",
        },
        {
          text: "Dates can be said in two ways: the fifth of June, or June the fifth. Write them the way the question shows, for example 5 June.",
        },
        {
          text: "Finally, listen for numbers that sound alike: fifteen and fifty, thirteen and thirty. Fifteen is stressed at the end, and fifty at the start.",
        },
      ],
    },
  ],
  "Following directions on a map": [
    {
      type: "video",
      title: "Video: label the map of Hollins Park",
      mediaPath: `${P}map-hollins-park.mp4`,
      voice: "cori",
      label: "IELTS Listening",
      guide: { voice: "northern", slide: 1 },
      slides: [
        {
          kind: "map",
          heading: "Label the map",
          reveal: false,
          items: [
            {
              say: "Look at the map of Hollins Park. Before you listen, find the main gate, the lake and the boathouse.",
            },
            {
              say: "You will hear a guide. Match five places to the letters A to F: the café, the rose garden, the playground, the observatory and the toilets. One letter is not used.",
            },
          ],
        },
        {
          kind: "map",
          heading: "Listen to the guide",
          reveal: false,
          items: [
            {
              say: "Welcome to Hollins Park. We're standing at the main gate, at the south end of the park.",
            },
            {
              say: "Straight ahead of you is the lake. The café is on its western shore, just to the left of the boathouse.",
            },
            {
              say: "If you follow the path along the right of the lake, you'll come to the rose garden.",
            },
            {
              say: "The children's playground is opposite the rose garden, on the other side of the path.",
            },
            { say: "At the far end of the park, behind the lake, there's the old observatory." },
            {
              say: "And the toilets? They're next to the main gate, on your right as you come in.",
            },
          ],
        },
        {
          kind: "map",
          heading: "Answers",
          reveal: true,
          items: [
            {
              say: "Here are the answers. A is the café, B is the rose garden, C is the playground, D is the observatory and E is the toilets. F is not used.",
            },
            {
              say: "Notice how the guide used left, right, opposite and behind. Learn these words before the test.",
            },
          ],
        },
      ],
    },
  ],
  "Sounds that change meaning": [
    {
      type: "listening_audio",
      title: "Practice recording: long and short sounds",
      mediaPath: `${P}sounds.mp3`,
      voices: { "": "alba" },
      lines: [
        { text: "Listen to the long sound in sheep and the short sound in ship. Sheep. Ship." },
        {
          text: "Leave. Live. Feel. Fill. Seat. Sit.",
          tts: "Leave. [[ lˈɪv ]]. Feel. Fill. Seat. Sit.",
        },
        {
          text: "Now the -ed ending. After t or d, it is an extra syllable: wanted, needed, decided.",
        },
        { text: "After other sounds, it is not: played, walked, stopped." },
      ],
    },
  ],

  // ===== Reading and Writing Strategies =====
  "True, False or Not Given": [
    {
      type: "video",
      title: "Video: True, False or Not Given",
      mediaPath: `${P}tfng.mp4`,
      voice: "cori",
      label: "IELTS Reading",
      slides: [
        {
          kind: "title",
          heading: "True, False or Not Given",
          subheading: "A Reading question type",
          items: [
            {
              say: "This lesson shows you how to answer True, False, Not Given questions in IELTS Reading.",
            },
          ],
        },
        {
          kind: "points",
          heading: "Three possible answers",
          items: [
            {
              text: "TRUE: the text says the same thing, in other words",
              say: "Choose True when the text says the same thing as the statement, usually in different words.",
            },
            {
              text: "FALSE: the text says the opposite",
              say: "Choose False when the text says the opposite.",
            },
            {
              text: "NOT GIVEN: the text says nothing about it",
              say: "Choose Not Given when the text gives no information either way.",
            },
          ],
        },
        {
          kind: "example",
          heading: "An example",
          quote: "Coffee was first cultivated in Yemen in the fifteenth century.",
          items: [
            {
              text: "Coffee was first grown in Yemen.  TRUE",
              say: "Coffee was first grown in Yemen. That's True: grown is a paraphrase of cultivated.",
            },
            {
              text: "Coffee was first grown in Egypt.  FALSE",
              say: "Coffee was first grown in Egypt. That's False, because the text says Yemen.",
            },
            {
              text: "Yemen still grows more coffee than Egypt.  NOT GIVEN",
              say: "Yemen still grows more coffee than Egypt. That's Not Given: the text doesn't compare them.",
            },
          ],
        },
        {
          kind: "points",
          heading: "The golden rule",
          items: [
            {
              text: "Never use your own knowledge",
              say: "Finally, never use your own knowledge. Only what the text says counts.",
            },
            {
              text: "Practise with the quiz in this course",
              say: "Now practise with the True, False, Not Given quiz in this course.",
            },
          ],
        },
      ],
    },
  ],
  "Linking ideas with cohesive devices": [
    {
      type: "video",
      title: "Video: choosing the right linker",
      mediaPath: `${P}cohesive-devices.mp4`,
      voice: "northern",
      label: "IELTS Writing",
      slides: [
        {
          kind: "title",
          heading: "Linking ideas",
          subheading: "Cohesive devices for Writing",
          items: [
            {
              say: "Cohesive devices link your ideas together, and they count towards your Writing score for coherence and cohesion.",
            },
          ],
        },
        {
          kind: "points",
          heading: "Match the linker to the logic",
          items: [
            {
              text: "Contrast: however, whereas, nevertheless",
              say: "Choose the linker that matches the relationship between the ideas. For contrast, use however, whereas or nevertheless.",
            },
            {
              text: "Result: therefore, as a result, consequently",
              say: "For a result, use therefore, as a result or consequently.",
            },
            {
              text: "Example: for instance, such as",
              say: "And to give an example, use for instance or such as.",
            },
          ],
        },
        {
          kind: "example",
          heading: "An example",
          quote: "Public transport is cheap. However, it is often overcrowded.",
          items: [
            {
              say: "Public transport is cheap. However, it is often overcrowded. The second idea contrasts with the first, so it needs a contrast linker.",
            },
          ],
        },
        {
          kind: "points",
          heading: "Don't overuse them",
          items: [
            {
              text: "Not every sentence needs a linker",
              say: "But don't start every sentence with a linker.",
            },
            {
              text: "Mix them: However, … / … whereas …",
              say: "Mix linkers at the start of a sentence with ones in the middle, such as whereas, and use them only where they make the logic clearer.",
            },
          ],
        },
      ],
    },
  ],
  "Conditionals in academic writing": [
    {
      type: "video",
      title: "Video: three conditionals for essays",
      mediaPath: `${P}conditionals.mp4`,
      voice: "cori",
      label: "IELTS Writing",
      slides: [
        {
          kind: "title",
          heading: "Conditionals in academic writing",
          subheading: "Grammar for Writing Task 2",
          items: [
            {
              say: "Conditionals let you discuss causes and consequences in an essay, including events that did not happen.",
            },
          ],
        },
        {
          kind: "example",
          heading: "First conditional: a real possibility",
          quote: "If governments invest in cycling, traffic will fall.",
          items: [
            {
              text: "if + present simple, will + verb",
              say: "Use the first conditional for a real future possibility: if plus the present simple, then will.",
            },
          ],
        },
        {
          kind: "example",
          heading: "Second conditional: an imagined present",
          quote: "If cities banned cars, the air would be cleaner.",
          items: [
            {
              text: "if + past simple, would + verb",
              say: "Use the second conditional for an imagined present or future: if plus the past simple, then would.",
            },
          ],
        },
        {
          kind: "example",
          heading: "Third conditional: an imagined past",
          quote: "If the policy had been introduced earlier, emissions would have fallen.",
          items: [
            {
              text: "if + past perfect, would have + past participle",
              say: "Use the third conditional for an imagined past: if plus the past perfect, then would have plus the past participle.",
            },
          ],
        },
        {
          kind: "points",
          heading: "Your turn",
          items: [
            {
              text: "Write one sentence of each type about your city",
              say: "Now write one sentence of each type about a problem in your city.",
            },
          ],
        },
      ],
    },
  ],

  // ===== Band 7+ Mastery =====
  "Inversion for emphasis": [
    {
      type: "video",
      title: "Video: inversion for emphasis",
      mediaPath: `${P}inversion.mp4`,
      voice: "northern",
      label: "IELTS Writing",
      slides: [
        {
          kind: "title",
          heading: "Inversion for emphasis",
          subheading: "A Band 7+ structure",
          items: [
            { say: "Inversion is an advanced structure that adds emphasis to formal writing." },
          ],
        },
        {
          kind: "example",
          heading: "The pattern",
          quote: "Rarely have we seen such rapid growth.",
          items: [
            {
              text: "negative adverbial + auxiliary + subject",
              say: "When a sentence starts with a negative or limiting adverbial, put the auxiliary verb before the subject.",
            },
          ],
        },
        {
          kind: "points",
          heading: "Common openers",
          items: [
            {
              text: "Not only did he miss the deadline, but he also…",
              say: "Common openers include not only,",
            },
            {
              text: "No sooner had I sat down than the phone rang.",
              say: "no sooner, which goes with than,",
            },
            {
              text: "Hardly had we arrived when the train left.",
              say: "hardly, which goes with when,",
            },
            {
              text: "Under no circumstances should you leave early.",
              say: "and under no circumstances.",
            },
          ],
        },
        {
          kind: "points",
          heading: "Use it sparingly",
          items: [
            {
              text: "Once or twice in an essay is enough",
              say: "Use inversion once or twice in an essay. Too much of it sounds unnatural.",
            },
          ],
        },
      ],
    },
  ],
  "Collocations for Task 2": [
    {
      type: "video",
      title: "Video: collocations for Task 2",
      mediaPath: `${P}collocations.mp4`,
      voice: "cori",
      label: "IELTS Writing",
      slides: [
        {
          kind: "title",
          heading: "Collocations for Task 2",
          subheading: "Vocabulary for Writing",
          items: [
            {
              say: "Collocations are words that naturally go together. Using them accurately raises your score for lexical resource.",
            },
          ],
        },
        {
          kind: "points",
          heading: "Learn them as chunks",
          items: [
            { text: "take measures", say: "Learn verb and noun pairs as chunks: take measures," },
            { text: "pose a threat", say: "pose a threat," },
            { text: "raise awareness", say: "raise awareness," },
            { text: "meet a demand", say: "and meet a demand." },
          ],
        },
        {
          kind: "points",
          heading: "Common mistakes",
          items: [
            {
              text: "take measures (not: make measures)",
              say: "Avoid common mistakes. We take measures; we don't make them.",
            },
            { text: "make a mistake (not: do a mistake)", say: "We make a mistake, not do one." },
            {
              text: "express an opinion (not: say an opinion)",
              say: "And we express an opinion, rather than say one.",
            },
          ],
        },
        {
          kind: "points",
          heading: "Your turn",
          items: [
            {
              text: "Keep a list by topic: environment, education, health",
              say: "Keep a list of collocations by topic, such as the environment, education and health.",
            },
          ],
        },
      ],
    },
  ],
  "Inference and the writer's view": [
    {
      type: "video",
      title: "Video: reading the writer's view",
      mediaPath: `${P}inference.mp4`,
      voice: "northern",
      label: "IELTS Reading",
      slides: [
        {
          kind: "title",
          heading: "Inference and the writer's view",
          subheading: "Reading between the lines",
          items: [
            {
              say: "Some Reading questions ask what the writer implies, rather than what the text says directly.",
            },
          ],
        },
        {
          kind: "points",
          heading: "Hedging shows uncertainty",
          items: [
            {
              text: "may · appears to · remains to be seen",
              say: "Hedging words show that the writer is not certain: may, appears to, and remains to be seen.",
            },
          ],
        },
        {
          kind: "points",
          heading: "Evaluative words show attitude",
          items: [
            {
              text: "a welcome change  (positive)",
              say: "Evaluative adjectives reveal the writer's attitude. A welcome change is positive,",
            },
            { text: "a troubling trend  (negative)", say: "and a troubling trend is negative." },
          ],
        },
        {
          kind: "points",
          heading: "Check your inference",
          items: [
            {
              text: "Point to the phrase that supports it",
              say: "Always check your inference against a phrase in the text you can point to. If you can't find one, it's probably not the answer.",
            },
          ],
        },
      ],
    },
  ],
  "Catching distractors and the speaker's main point": [
    {
      type: "listening_audio",
      title: "Practice recording: getting to the conference",
      mediaPath: `${P}distractors.mp3`,
      voices: { Tom: "northern", Sarah: "cori" },
      lines: [
        { speaker: "Tom", text: "Have you decided how you're getting to the conference in Leeds?" },
        {
          speaker: "Sarah",
          text: "I was going to take the train, because it's the fastest. But the tickets are almost ninety pounds.",
        },
        { speaker: "Tom", text: "What about driving?" },
        {
          speaker: "Sarah",
          text: "I thought about it, but parking near the venue is a nightmare. So in the end I've booked the coach. It takes an hour longer, but it's only twenty-five pounds.",
        },
        { speaker: "Tom", text: "And are you coming back the same day?" },
        {
          speaker: "Sarah",
          text: "That was the plan, because it finishes at six. But I've found a cheap hotel, so I'll stay the night and come back on Saturday morning.",
        },
        { speaker: "Tom", text: "So the main reason you chose the coach was..." },
        { speaker: "Sarah", text: "The price, really. I'm paying for it myself this time." },
      ],
    },
  ],
  "Fluency, intonation and lexical range": [
    {
      type: "listening_audio",
      title: "Model answer: Speaking Part 1",
      mediaPath: `${P}speaking-part1-model.mp3`,
      voices: { Examiner: "northern", Candidate: "alba" },
      lines: [
        { speaker: "Examiner", text: "Do you prefer reading books or watching films?" },
        {
          speaker: "Candidate",
          text: "Well, to be honest, I'd say films, mainly because I can watch them with friends. That said, when I'm travelling I usually take a novel, since it's easier to get absorbed in a story on a long journey.",
        },
        { speaker: "Examiner", text: "Did you read a lot as a child?" },
        {
          speaker: "Candidate",
          text: "Not as much as I'd have liked. I was more into sport, actually. It was only at secondary school that I really got hooked on reading, thanks to a brilliant English teacher.",
        },
      ],
    },
  ],
};

// The lesson's media as seed passages, or none
export const lessonMediaFor = (lessonTitle: string): SeedPassage[] =>
  (LESSON_MEDIA[lessonTitle] ?? []).map(toSeedPassage);
