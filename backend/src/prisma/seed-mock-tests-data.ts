// Four real IELTS practice tests (Reading, Listening, Writing, Speaking). Minh Tâm entered them
// in the instructor studio; they were converted from the database dump on the branch
// dev/minhtam/mockTest. Unlike seed-data.ts (written for this project), this is real test material.
//
// Reading and Listening are marked automatically. Writing and Speaking are prompts only: the
// platform has no essay or speaking question type, so learners practise and mark them complete.
// Recordings and pictures are Google Drive links (Supabase uploads did not work for Tâm).
import type { CourseLevel, QuestionGroup, SkillWeights } from "./seed-data.ts";

export type MockLesson = {
  title: string;
  content: string;
  skills: SkillWeights;
  // Reading and Listening lessons end with their questions; Writing and Speaking have none
  quiz?: { title: string; timeLimitSeconds?: number; groups: QuestionGroup[] };
};

export type MockCourse = {
  title: string;
  description: string;
  level: CourseLevel;
  // Core lessons in order: a mock test is taken part by part
  lessons: MockLesson[];
};

export const mockTests: MockCourse[] = [
  {
    title: "IELTS Mock Test – Reading 01",
    level: "intermediate",
    description:
      "A full IELTS Academic Reading test: three passages, 38 questions, about 20 minutes per passage.",
    lessons: [
      {
        title: "Reading Passage 1",
        content:
          "You should spend about 20 minutes on Questions 1-13, which are based on Reading Passage 1.",
        skills: {
          R_SKIM_HEADINGS: 1,
          R_SCAN_DETAIL: 1,
          R_TFNG: 1,
          R_INFERENCE: 1,
          R_VOCAB_CONTEXT: 1,
        },
        quiz: {
          title: "Reading Passage 1: questions",
          timeLimitSeconds: 1200,
          groups: [
            {
              passage: {
                type: "reading_text",
                title: "Reading Passage 1 – Stonehenge",
                content: `For centuries, historians and archaeologists have puzzled over the many mysteries of Stonehenge, a prehistoric monument that took an estimated 1,500 years to erect. Located on Salisbury Plain in southern England, it is comprised of roughly 100 massive upright stones placed in a circular layout.

Archaeologists believe England's most iconic prehistoric ruin was built in several stages, with the earliest constructed 5,000 or more years ago. First, Neolithic* Britons used primitive tools, which may have been fashioned out of deer antlers, to dig a massive circular ditch and bank, or henge. Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.

Several hundred years later, it is thought, Stonehenge's builders hoisted an estimated 80 bluestones, 43 of which remain today, into standing positions and placed them in either a horseshoe or circular formation. These stones have been traced all the way to the Preseli Hills in Wales, some 300 kilometres from Stonehenge. How, then, did prehistoric builders without sophisticated tools or engineering haul these boulders, which weigh up to four tons, over such a great distance?

According to one long-standing theory among archaeologists, Stonehenge's builders fashioned sledges and rollers out of tree trunks to lug the bluestones from the Preseli Hills. They then transferred the boulders onto rafts and floated them first along the Welsh coast and then up the River Avon toward Salisbury Plain; alternatively, they may have towed each stone with a fleet of vessels. More recent archaeological hypotheses have them transporting the bluestones with supersized wicker baskets on a combination of ball bearings and long grooved planks, hauled by oxen.

As early as the 1970s, geologists have been adding their voices to the debate over how Stonehenge came into being. Challenging the classic image of industrious builders pushing, carting, rolling or hauling giant stones from faraway Wales, some scientists have suggested that it was glaciers, not humans, that carried the bluestones to Salisbury Plain. Most archaeologists have remained sceptical about this theory, however, wondering how the forces of nature could possibly have delivered the exact number of stones needed to complete the circle.

The third phase of construction took place around 2000 BCE. At this point, sandstone slabs - known as 'sarsens' - were arranged into an outer crescent or ring; some were assembled into the iconic three-pieced structures called trilithons that stand tall in the centre of Stonehenge. Some 50 of these stones are now visible on the site, which may once have contained many more. Radiocarbon dating has revealed that work continued at Stonehenge until roughly 1600 BCE, with the bluestones in particular being repositioned multiple times.

But who were the builders of Stonehenge? In the 17th century, archaeologist John Aubrey made the claim that Stonehenge was the work of druids, who had important religious, judicial and political roles in Celtic* society. This theory was widely popularized by the antiquarian William Stukeley, who had unearthed primitive graves at the site. Even today, people who identify as modern druids continue to gather at Stonehenge for the summer solstice. However, in the mid-20th century, radiocarbon dating demonstrated that Stonehenge stood more than 1,000 years before the Celts inhabited the region.

Many modern historians and archaeologists now agree that several distinct tribes of people contributed to Stonehenge, each undertaking a different phase of its construction. Bones, tools and other artefacts found on the site seem to support this hypothesis. The first stage was achieved by Neolithic agrarians who were likely to have been indigenous to the British Isles. Later, it is believed, groups with advanced tools and a more communal way of life left their mark on the site. Some believe that they were immigrants from the European continent, while others maintain that they were probably native Britons, descended from the original builders.

If the facts surrounding the architects and construction of Stonehenge remain shadowy at best, the purpose of the striking monument is even more of a mystery. While there is consensus among the majority of modern scholars that Stonehenge once served the function of burial ground, they have yet to determine what other purposes it had.

In the 1960s, the astronomer Gerald Hawkins suggested that the cluster of megalithic stones operated as a form of calendar, with different points corresponding to astrological phenomena such as solstices, equinoxes and eclipses occurring at different times of the year. While his theory has received a considerable amount of attention over the decades, critics maintain that Stonehenge's builders probably lacked the knowledge necessary to predict such events or that England's dense cloud cover would have obscured their view of the skies.

More recently, signs of illness and injury in the human remains unearthed at Stonehenge led a group of British archaeologists to speculate that it was considered a place of healing, perhaps because bluestones were thought to have curative powers.`,
              },
              questions: [
                {
                  type: "gap_fill",
                  text: "Construction - Stage 1: the ditch and henge were dug, possibly using tools made from ______",
                  answer: ["Antlers"],
                  explanation:
                    "First, Neolithic* Britons used primitive tools, which may have been fashioned out of deer antlers, to dig a massive circular ditch and bank, or henge.",
                  difficulty: 2,
                  skills: {
                    R_SKIM_HEADINGS: 0.2,
                    R_SCAN_DETAIL: 0.8,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Construction - Stage 1: ______ may have been arranged in deep pits inside the circle",
                  answer: ["Posts"],
                  explanation:
                    "Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.",
                  difficulty: 2,
                  skills: {
                    R_SCAN_DETAIL: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Construction - Stage 2: archaeological: builders used ______ to make sledges and rollers",
                  answer: ["Tree trunks"],
                  explanation:
                    "According to one long-standing theory among archaeologists, Stonehenge's builders fashioned sledges and rollers out of tree trunks to lug the bluestones from the Preseli Hills.",
                  difficulty: 2,
                  skills: {
                    R_SCAN_DETAIL: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Construction - Stage 2: archaeological: ______ pulled them on giant baskets",
                  answer: ["oxen"],
                  explanation:
                    "More recent archaeological hypotheses have them transporting the bluestones with supersized wicker baskets on a combination of ball bearings and long grooved planks, hauled by oxen.",
                  difficulty: 2,
                  skills: {
                    R_SCAN_DETAIL: 0.8,
                    R_SKIM_HEADINGS: 0.2,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Construction - Stage 2: geological: they were brought from Wales by ______",
                  answer: ["Glaciers"],
                  explanation:
                    "Challenging the classic image of industrious builders pushing, carting, rolling or hauling giant stones from faraway Wales, some scientists have suggested that it was glaciers, not humans, that carried the bluestones to Salisbury Plain.",
                  difficulty: 2,
                  skills: {
                    R_SCAN_DETAIL: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Builders: a theory arose in the 17th century that its builders were Celtic ______",
                  answer: ["Druids"],
                  explanation:
                    'But who were the builders of Stonehenge? In the 17th century, archaeologist John Aubrey made the claim that Stonehenge was the work of druids, who had important religious, judicial and political roles in Celtic" society.',
                  difficulty: 2,
                  skills: {
                    R_SCAN_DETAIL: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Purpose: many experts agree it has been used as a ______ site",
                  answer: ["Burial"],
                  explanation:
                    "While there is consensus among the majority of modern scholars that Stonehenge once served the function of burial ground, they have yet to determine what other purposes it had.",
                  difficulty: 2,
                  skills: {
                    R_SCAN_DETAIL: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Purpose: in the 1960s, it was suggested that it worked as a kind of ______",
                  answer: ["Calendar"],
                  explanation:
                    "In the 1960s, the astronomer Gerald Hawkins suggested that the cluster of megalithic stones operated as a form of calendar, with different points corresponding to astrological phenomena such as solstices, equinoxes and eclipses occurring at different times of the year.",
                  difficulty: 2,
                  skills: {
                    R_SCAN_DETAIL: 1,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "During the third phase of construction, sandstone slabs were placed in both the outer areas and the middle of the Stonehenge site.",
                  answer: "true",
                  explanation:
                    "The third phase of construction took place around 2000 BCE. At this point, sandstone slabs - known as 'sarsens' - were arranged into an outer crescent or ring; some were assembled into the iconic three-pieced structures called trilithons that stand tall in the centre of Stonehenge. Some 50 of these stones are now visible on the site, which may once have contained many more. Radiocarbon dating has revealed that work continued at Stonehenge until roughly 1600 BCE, with the bluestones in particular being repositioned multiple times.",
                  difficulty: 3,
                  skills: {
                    R_TFNG: 1,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "There is scientific proof that the bluestones stood in the same spot until approximately 1600 BCE.",
                  answer: "false",
                  explanation:
                    "The third phase of construction took place around 2000 BCE. At this point, sandstone slabs - known as 'sarsens' - were arranged into an outer crescent or ring; some were assembled into the iconic three-pieced structures called trilithons that stand tall in the centre of Stonehenge. Some 50 of these stones are now visible on the site, which may once have contained many more. Radiocarbon dating has revealed that work continued at Stonehenge until roughly 1600 BCE, with the bluestones in particular being repositioned multiple times.",
                  difficulty: 3,
                  skills: {
                    R_TFNG: 1,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "John Aubrey's claim about Stonehenge was supported by 20th-century findings.",
                  answer: "false",
                  explanation:
                    'But who were the builders of Stonehenge? In the 17th century, archaeologist John Aubrey made the claim that Stonehenge was the work of druids, who had important religious, judicial and political roles in Celtic" society. This theory was widely popularized by the antiquarian William Stukeley, who had unearthed primitive graves at the site. Even today, people who identify as modern druids continue to gather at Stonehenge for the summer solstice. However, in the mid-20th century, radiocarbon dating demonstrated that Stonehenge stood more than 1,000 years before the Celts inhabited the region.',
                  difficulty: 3,
                  skills: {
                    R_TFNG: 1,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "Objects discovered at Stonehenge seem to indicate that it was constructed by a number of different groups of people.",
                  answer: "true",
                  explanation:
                    "Many modern historians and archaeologists now agree that several distinct tribes of people contributed to Stonehenge, each undertaking a different phase of its construction. Bones, tools and other artefacts found on the site seem to support this hypothesis. The first stage was achieved by Neolithic agrarians who were likely to have been indigenous to the British Isles. Later, it is believed, groups with advanced tools and a more communal way of life left their mark on the site. Some believe that they were immigrants from the European continent, while others maintain that they were probably native Britons, descended from the original builders.",
                  difficulty: 3,
                  skills: {
                    R_TFNG: 1,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "Criticism of Gerald Hawkins' theory about Stonehenge has come mainly from other astronomers.",
                  answer: "not_given",
                  difficulty: 4,
                  skills: {
                    R_TFNG: 0.8,
                    R_SKIM_HEADINGS: 0.2,
                  },
                },
              ],
            },
          ],
        },
      },
      {
        title: "Reading Passage 2",
        content:
          "You should spend about 20 minutes on Questions 14–26, which are based on Reading Passage 2 below.",
        skills: {
          R_SKIM_HEADINGS: 1,
          R_SCAN_DETAIL: 1,
          R_TFNG: 1,
          R_INFERENCE: 1,
          R_VOCAB_CONTEXT: 1,
        },
        quiz: {
          title: "Reading Passage 2: questions",
          timeLimitSeconds: 1200,
          groups: [
            {
              passage: {
                type: "reading_text",
                title: "Reading Passage 2 – Living with artificial intelligence",
                content: `Powerful artificial intelligence (AI) needs to be reliably aligned with human values, but does this mean AI will eventually have to police those values?

This has been the decade of AI, with one astonishing feat after another. A chess-playing AI that can defeat not only all human chess players, but also all previous human-programmed chess machines, after learning the game in just four hours? That's yesterday's news, what's next? True, these prodigious accomplishments are all in so-called narrow AI, where machines perform highly specialised tasks. But many experts believe this restriction is very temporary. By mid-century, we may have artificial general intelligence (AGI) - machines that can achieve human-level performance on the full range of tasks that we ourselves can tackle.

If so, there's little reason to think it will stop there. Machines will be free of many of the physical constraints on human intelligence. Our brains run at slow biochemical processing speeds on the power of a light bulb, and their size is restricted by the dimensions of the human birth canal. It is remarkable what they accomplish, given these handicaps. But they may be as far from the physical limits of thought as our eyes are from the incredibly powerful Webb Space Telescope.

Once machines are better than us at designing even smarter machines, progress towards these limits could accelerate. What would this mean for us? Could we ensure a safe and worthwhile coexistence with such machines? On the plus side, AI is already useful and profitable for many things, and super AI might be expected to be super useful, and super profitable. But the more powerful AI becomes, the more important it will be to specify its goals with great care. Folklore is full of tales of people who ask for the wrong thing, with disastrous consequences - King Midas, for example, might have wished that everything he touched turned to gold, but didn't really intend this to apply to his breakfast.

So we need to create powerful AI machines that are 'human-friendly' - that have goals reliably aligned with our own values. One thing that makes this task difficult is that we are far from reliably human-friendly ourselves. We do many terrible things to each other and to many other creatures with whom we share the planet. If superintelligent machines don't do a lot better than us, we'll be in deep trouble. We'll have powerful new intelligence amplifying the dark sides of our own fallible natures.

For safety's sake, then, we want the machines to be ethically as well as cognitively superhuman. We want them to aim for the moral high ground, not for the troughs in which many of us spend some of our time. Luckily they'll be smart enough for the job. If there are routes to the moral high ground, they'll be better than us at finding them, and steering us in the right direction.

However, there are two big problems with this utopian vision. One is how we get the machines started on the journey, the other is what it would mean to reach this destination. The 'getting started' problem is that we need to tell the machines what they're looking for with sufficient clarity that we can be confident they will find it - whatever 'it' actually turns out to be. This won't be easy, given that we are tribal creatures and conflicted about the ideals ourselves. We often ignore the suffering of strangers, and even contribute to it, at least indirectly. How then, do we point machines in the direction of something better?

As for the 'destination' problem, we might, by putting ourselves in the hands of these moral guides and gatekeepers, be sacrificing our own autonomy - an important part of what makes us human. Machines who are better than us at sticking to the moral high ground may be expected to discourage some of the lapses we presently take for granted. We might lose our freedom to discriminate in favour of our own communities, for example.

Loss of freedom to behave badly isn't always a bad thing, of course: denying ourselves the freedom to put children to work in factories, or to smoke in restaurants are signs of progress. But are we ready for ethical silicon police limiting our options? They might be so good at doing it that we won't notice them; but few of us are likely to welcome such a future.

These issues might seem far-fetched, but they are to some extent already here. AI already has some input into how resources are used in our National Health Service (NHS) here in the UK, for example. If it was given a greater role, it might do so much more efficiently than humans can manage, and act in the interests of taxpayers and those who use the health system. However, we'd be depriving some humans (e.g. senior doctors) of the control they presently enjoy. Since we'd want to ensure that people are treated equally and that policies are fair, the goals of AI would need to be specified correctly.

We have a new powerful technology to deal with - itself, literally, a new way of thinking. For our own safety, we need to point these new thinkers in the right direction, and get them to act well for us. It is not yet clear whether this is possible, but if it is, it will require a cooperative spirit, and a willingness to set aside self-interest.

Both general intelligence and moral reasoning are often thought to be uniquely human capacities. But safety seems to require that we think of them as a package: if we are to give general intelligence to machines, we'll need to give them moral authority, too. And where exactly would that leave human beings? All the more reason to think about the destination now, and to be careful about what we wish for.`,
              },
              questions: [
                {
                  type: "multiple_choice",
                  text: "What point does the writer make about AI in the first paragraph?",
                  options: [
                    {
                      id: "A",
                      text: "It is difficult to predict how quickly AI will progress.",
                    },
                    {
                      id: "B",
                      text: "Much can be learned about the use of AI in chess machines.",
                    },
                    {
                      id: "C",
                      text: "The future is unlikely to see limitations on the capabilities of AI.",
                    },
                    {
                      id: "D",
                      text: "Experts disagree on which specialised tasks AI will be able to perform.",
                    },
                  ],
                  answer: "C",
                  difficulty: 4,
                  skills: {
                    R_INFERENCE: 0.9,
                    R_SKIM_HEADINGS: 0.1,
                  },
                },
                {
                  type: "multiple_choice",
                  text: "What is the writer doing in the second paragraph?",
                  options: [
                    {
                      id: "A",
                      text: "explaining why machines will be able to outperform humans",
                    },
                    {
                      id: "B",
                      text: "describing the characteristics that humans and machines share",
                    },
                    {
                      id: "C",
                      text: "giving information about the development of machine intelligence",
                    },
                    {
                      id: "D",
                      text: "indicating which aspects of humans are the most advanced",
                    },
                  ],
                  answer: "A",
                  difficulty: 4,
                  skills: {
                    R_SCAN_DETAIL: 0.2,
                    R_INFERENCE: 0.8,
                  },
                },
                {
                  type: "multiple_choice",
                  text: "Why does the writer mention the story of King Midas?",
                  options: [
                    {
                      id: "A",
                      text: "to compare different visions of progress",
                    },
                    {
                      id: "B",
                      text: "to illustrate that poorly defined objectives can go wrong",
                    },
                    {
                      id: "C",
                      text: "to emphasise the need for cooperation",
                    },
                    {
                      id: "D",
                      text: "to point out the financial advantages of a course of action",
                    },
                  ],
                  answer: "B",
                  difficulty: 4,
                  skills: {
                    R_SCAN_DETAIL: 1,
                  },
                },
                {
                  type: "multiple_choice",
                  text: "What challenge does the writer refer to in the fourth paragraph?",
                  options: [
                    {
                      id: "A",
                      text: "encouraging humans to behave in a more principled way",
                    },
                    {
                      id: "B",
                      text: "deciding which values we want AI to share with us",
                    },
                    {
                      id: "C",
                      text: "creating a better world for all creatures on the planet",
                    },
                    {
                      id: "D",
                      text: "ensuring AI is more human-friendly than we are ourselves",
                    },
                  ],
                  answer: "D",
                  difficulty: 4,
                  skills: {
                    R_SCAN_DETAIL: 1,
                  },
                },
                {
                  type: "multiple_choice",
                  text: "What does the writer suggest about the future of AI in the fifth paragraph?",
                  options: [
                    {
                      id: "A",
                      text: "The safety of machines will become a key issue.",
                    },
                    {
                      id: "B",
                      text: "It is hard to know what impact machines will have on the world.",
                    },
                    {
                      id: "C",
                      text: "Machines will be superior to humans in certain respects.",
                    },
                    {
                      id: "D",
                      text: "Many humans will oppose machines having a wider role.",
                    },
                  ],
                  answer: "C",
                  difficulty: 4,
                  skills: {
                    R_SCAN_DETAIL: 0.8,
                    R_SKIM_HEADINGS: 0.2,
                  },
                },
                {
                  type: "multiple_choice",
                  text: "Which of the following best summarises the writer's argument in the sixth paragraph?",
                  options: [
                    {
                      id: "A",
                      text: "More intelligent machines will result in greater abuses of power.",
                    },
                    {
                      id: "B",
                      text: "Machine learning will share very few features with human learning.",
                    },
                    {
                      id: "C",
                      text: "There are a limited number of people with the knowledge to program machines.",
                    },
                    {
                      id: "D",
                      text: "Human shortcomings will make creating the machines we need more difficult.",
                    },
                  ],
                  answer: "D",
                  difficulty: 4,
                  skills: {
                    R_SCAN_DETAIL: 0.2,
                    R_INFERENCE: 0.8,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "Machines with the ability to make moral decisions may prevent us from promoting the interests of our communities.",
                  answer: "true",
                  explanation:
                    "Machines who are better than us at sticking to the moral high ground may be expected to discourage some of the lapses we presently take for granted. We might lose our freedom to discriminate in favour of our own communities",
                  difficulty: 3,
                  skills: {
                    R_TFNG: 1,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "Silicon police would need to exist in large numbers in order to be effective.",
                  answer: "not_given",
                  difficulty: 3,
                  skills: {
                    R_TFNG: 1,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "Many people are comfortable with the prospect of their independence being restricted by machines.",
                  answer: "false",
                  explanation:
                    "But are we ready for ethical silicon police limiting our options? They might be so good at doing it that we won’t notice them; but few of us are likely to welcome such a future.",
                  difficulty: 3,
                  skills: {
                    R_TFNG: 1,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "If we want to ensure that machines act in our best interests, we all need to work together.",
                  answer: "true",
                  explanation:
                    "It is not yet clear whether this is possible, but if it is, it will require a cooperative spirit, and a willingness to set aside self-interest.",
                  difficulty: 3,
                  skills: {
                    R_TFNG: 1,
                  },
                },
                {
                  type: "matching",
                  text: `Complete the summary with the correct option, A–F.

Using AI in the UK health system
AI currently has a limited role in the way 11 ______ are allocated in the health service. The positive aspect of AI having a bigger role is that it would be more efficient and lead to patient benefits. However, such a change would result, for example, in certain 12 ______ not having their current level of 13 ______ . It is therefore important that AI goals are appropriate so that discriminatory practices could be avoided.`,
                  options: {
                    items: [
                      {
                        id: "11",
                        text: "Gap 11",
                      },
                      {
                        id: "12",
                        text: "Gap 12",
                      },
                      {
                        id: "13",
                        text: "Gap 13",
                      },
                    ],
                    choices: [
                      {
                        id: "A",
                        text: "medical practitioners",
                      },
                      {
                        id: "B",
                        text: "specialised tasks",
                      },
                      {
                        id: "C",
                        text: "available resources",
                      },
                      {
                        id: "D",
                        text: "reduced illness",
                      },
                      {
                        id: "E",
                        text: "professional authority",
                      },
                      {
                        id: "F",
                        text: "technology experts",
                      },
                    ],
                  },
                  answer: {
                    "11": "C",
                    "12": "A",
                    "13": "E",
                  },
                  difficulty: 4,
                  skills: {
                    R_SKIM_HEADINGS: 0.1,
                    R_SCAN_DETAIL: 0.6,
                    R_VOCAB_CONTEXT: 0.3,
                  },
                },
              ],
            },
          ],
        },
      },
      {
        title: "Reading Passage 3",
        content:
          "You should spend about 20 minutes on Questions 1-14, which are based on Reading Passage 3 below.",
        skills: {
          R_SKIM_HEADINGS: 1,
          R_SCAN_DETAIL: 1,
          R_TFNG: 1,
          R_INFERENCE: 1,
          R_VOCAB_CONTEXT: 1,
        },
        quiz: {
          title: "Reading Passage 3: questions",
          timeLimitSeconds: 1200,
          groups: [
            {
              passage: {
                type: "reading_text",
                title: "Reading Passage 3 – An ideal city",
                content: `Leonardo da Vinci's ideal city was centuries ahead of its time

The word 'genius' is universally associated with the name of Leonardo da Vinci. A true Renaissance man, he embodied scientific spirit, artistic talent and humanist sensibilities. Five hundred years have passed since Leonardo died in his home at Château du Clos Lucé, outside Tours, France. Yet far from fading into insignificance, his thinking has carried down the centuries and still surprises today.

The Renaissance marked the transition from the 15th century to modernity and took place after the spread of the plague in the 14th century, which caused a global crisis resulting in some 200 million deaths across Europe and Asia. Today, the world is on the cusp of a climate crisis, which is predicted to cause widespread displacement, extinctions and death, if left unaddressed. Then, as now, radical solutions were called for to revolutionise the way people lived and safeguard humanity against catastrophe.

Around 1486 – after a pestilence that killed half the population in Milan, Italy - Leonardo turned his thoughts to urban planning problems. Following a typical Renaissance trend, he began to work on an 'ideal city' project, which – due to its excessive costs - would remain unfulfilled. Yet given that unsustainable urban models are a key cause of global climate change today, it's only natural to wonder how Leonardo might have changed the shape of modern cities.

Although the Renaissance is renowned as an era of incredible progress in art and architecture, it is rarely noted that the 15th century also marked the birth of urbanism as a true academic discipline. The rigour and method behind the conscious conception of a city had been largely missing in Western thought until the moment when prominent Renaissance men pushed forward large-scale urban projects in Italy, such as the reconfiguration of the town of Pienza and the expansion of the city of Ferrara. These works surely inspired Leonardo's decision to rethink the design of medieval cities, with their winding and overcrowded streets and with houses piled against one another.

It is not easy to identify a coordinated vision of Leonardo's ideal city because of his disordered way of working with notes and sketches. But from the largest collection of Leonardo's papers ever assembled, a series of innovative thoughts can be reconstructed regarding the foundation of a new city along the Ticino River, which runs from Switzerland into Italy and is 248 kilometres long. He designed the city for the easy transport of goods and clean urban spaces, and he wanted a comfortable and spacious city, with well-ordered streets and architecture. He recommended 'high, strong walls', with 'towers and battlements of all necessary and pleasant beauty'.

His plans for a modern and 'rational' city were consistent with Renaissance ideals. But, in keeping with his personality, Leonardo included several innovations in his urban design. Leonardo wanted the city to be built on several levels, linked with vertical outdoor staircases. This design can be seen in some of today's high-rise buildings but was unconventional at the time. Indeed, this idea of taking full advantage of the interior spaces wasn't implemented until the 1920s and 1930s, with the birth of the Modernist movement.

While in the upper layers of the city, people could walk undisturbed between elegant palaces and streets, the lower layer was the place for services, trade, transport and industry. But the true originality of Leonardo's vision was its fusion of architecture and engineering. Leonardo designed extensive hydraulic plants to create artificial canals throughout the city. The canals, regulated by clocks and basins, were supposed to make it easier for boats to navigate inland. Leonardo also thought that the width of the streets ought to match the average height of the adjacent houses: a rule still followed in many contemporary cities across Italy, to allow access to sun and reduce the risk of damage from earthquakes.

Although some of these features existed in Roman cities, before Leonardo's drawings there had never been a multi-level, compact modern city which was thoroughly technically conceived. Indeed, it wasn't until the 19th century that some of his ideas were applied. For example, the subdivision of the city by function - with services and infrastructures located in the lower levels and wide and well-ventilated boulevards and walkways above for residents – is an idea that can be found in Georges-Eugène Haussmann's renovation of Paris under Emperor Napoleon III between 1853 and 1870.

Today, Leonardo's ideas are not simply valid, they actually suggest a way forward for urban planning. Many scholars think that the compact city, built upwards instead of outwards, integrated with nature (especially water systems), with efficient transport infrastructure, could help modern cities become more efficient and sustainable. This is yet another reason why Leonardo was aligned so closely with modern urban planning and centuries ahead of his time.`,
              },
              questions: [
                {
                  type: "true_false_not_given",
                  text: "People first referred to Leonardo da Vinci as a genius 500 years ago.",
                  answer: "not_given",
                  explanation:
                    "“The word ‘genius’ is universally associated with the name of Leonardo da Vinci….Five hundred years have passed since Leonardo died in his home at Chateau du Clos Luce, outside Tours, France.”",
                  difficulty: 4,
                  skills: {
                    R_TFNG: 0.9,
                    R_INFERENCE: 0.1,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "The current climate crisis is predicted to cause more deaths than the plague.",
                  answer: "not_given",
                  explanation:
                    "“Today, the world is on the cusp of a climate crisis, which is predicted to cause widespread displacement, extinctions and death, if left unaddressed.”",
                  difficulty: 4,
                  skills: {
                    R_TFNG: 0.8,
                    R_SCAN_DETAIL: 0.2,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "Some of the challenges we face today can be compared to those of earlier times.",
                  answer: "true",
                  explanation:
                    "“Then, as now, radical solutions were called for to revolutionise the way people lived and safeguard humanity against catastrophe.”",
                  difficulty: 3,
                  skills: {
                    R_TFNG: 1,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "Leonardo da Vinci’s ‘ideal city’ was constructed in the 15th century.",
                  answer: "false",
                  explanation:
                    "“he began to work on an ‘ideal city’ project, which – due to its excessive costs – would remain unfulfilled.”",
                  difficulty: 3,
                  skills: {
                    R_TFNG: 1,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "Poor town planning is a major contributor to climate change.",
                  answer: "true",
                  explanation:
                    "“Yet given that unsustainable urban models are a key cause of global climate change today, it’s only natural to wonder how Leonardo might have changed the shape of modern cities.”",
                  difficulty: 3,
                  skills: {
                    R_TFNG: 0.8,
                    R_SCAN_DETAIL: 0.2,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "In Renaissance times, local people fought against the changes to Pienza and Ferrara.",
                  answer: "not_given",
                  explanation:
                    "“The rigour and method behind the conscious conception of a city had been largely missing in Western thought until the moment when prominent Renaissance men pushed forward large-scale urban projects in Italy, such as the reconfiguration of the town of Pienza and the expansion of the city of Ferrara.”",
                  difficulty: 3,
                  skills: {
                    R_TFNG: 0.8,
                    R_INFERENCE: 0.2,
                  },
                },
                {
                  type: "true_false_not_given",
                  text: "Leonardo da Vinci maintained organized documentation of his design work.",
                  answer: "false",
                  explanation:
                    "“It is not easy to identify a coordinated vision of Leonardo’s ideal city because of his disordered way of working with notes and sketches.”",
                  difficulty: 3,
                  skills: {
                    R_TFNG: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "A collection of Leonardo da Vinci's paperwork reveals his design of a new city beside the Ticino River. This was to provide better 8 ______ for trade and a less polluted environment.",
                  answer: ["transport"],
                  difficulty: 4,
                  skills: {
                    R_VOCAB_CONTEXT: 0.5,
                    R_SCAN_DETAIL: 0.5,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Although Leonardo da Vinci's city shared many of the ideals of his time, some of his innovations were considered unconventional in their design. They included features that can be seen in some tower blocks today, such as 9 ______ on the exterior of a building.",
                  answer: ["staircases"],
                  difficulty: 4,
                  skills: {
                    R_VOCAB_CONTEXT: 0.5,
                    R_SCAN_DETAIL: 0.5,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Leonardo da Vinci wasn't only an architect. His expertise in 10 ______ was evident in his plans for artificial canals within his ideal city. He also believed that the height of houses should relate to the width of streets in case earthquakes occurred.",
                  answer: ["engineering"],
                  difficulty: 4,
                  skills: {
                    R_VOCAB_CONTEXT: 0.5,
                    R_SCAN_DETAIL: 0.5,
                  },
                },
                {
                  type: "gap_fill",
                  text: "He also believed that the height of houses should relate to the width of streets in case earthquakes occurred. The design of many cities in Italy today follows this 11 ______ .",
                  answer: ["rule"],
                  difficulty: 4,
                  skills: {
                    R_SCAN_DETAIL: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "While some cities from 12 ______ times have aspects that can also be found in Leonardo's designs, his ideas weren't put into practice until long after his death.",
                  answer: ["Roman"],
                  difficulty: 4,
                  skills: {
                    R_SCAN_DETAIL: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "13 ______ is one example of a city that was redesigned in the 19th century in the way that Leonardo had envisaged.",
                  answer: ["Paris"],
                  difficulty: 4,
                  skills: {
                    R_VOCAB_CONTEXT: 0.4,
                    R_SCAN_DETAIL: 0.6,
                  },
                },
                {
                  type: "gap_fill",
                  text: "His ideas are also relevant to today's world, where building 14 ______ no longer seems to be the best approach.",
                  answer: ["outwards"],
                  difficulty: 4,
                  skills: {
                    R_SCAN_DETAIL: 0.7,
                    R_VOCAB_CONTEXT: 0.3,
                  },
                },
              ],
            },
          ],
        },
      },
    ],
  },
  {
    title: "IELTS Mock Test – Listening 01",
    level: "intermediate",
    description: "A full IELTS Listening test in four parts. Each part links to its recording.",
    lessons: [
      {
        title: "Listening Part 1",
        content: `Audio (opens in Google Drive): https://drive.google.com/file/d/1uc_Az_pUS4a-f6QTqnD5-OZBXJAXTuxl/view?usp=drive_link

Play the recording once, then answer questions 1–10.`,
        skills: {
          L_FORM_COMPLETION: 1,
        },
        quiz: {
          title: "Listening Part 1: questions",
          groups: [
            {
              passage: {
                type: "reading_text",
                title: "Listening Part 1 – Working at Milo’s Restaurants",
                content: `Audio (opens in Google Drive): https://drive.google.com/file/d/1uc_Az_pUS4a-f6QTqnD5-OZBXJAXTuxl/view?usp=drive_link

[ PART 1 Questions 1–10 ]

--- Questions 1–5.---

Complete the notes below.
Write ONE WORD ONLY for each answer.

Working at Milo's Restaurants

Benefits
• 1 ______ provided for all staff
• 2 ______ during weekdays at all Milo's Restaurants
• 3 ______ provided after midnight

Person specification
• must be prepared to work well in a team
• must care about maintaining a high standard of 4 ______
• must have a qualification in 5 ______

--- Questions 6–10 ---

Complete the notes below.
Write ONE WORD AND/OR A NUMBER for each answer.

Job Title 1: Breakfast supervisor

• Location: 6 ______ Street
• Job title: Breakfast supervisor
• Responsibilities include:
	• Checking portions, etc. are correct
	• Making sure 7 ______ is clean
• Pay and conditions:
	• Starting salary 8 £ ______ per hour
	• Start work at 5.30 a.m.

Job Title 2: Junior chef

• Location: City Road
• Job title: Junior chef
• Responsibilities include:
	• Supporting senior chefs
	• Maintaining stock and organising 9 ______
• Pay and conditions:
	• Annual salary £23,000
	• No work on a 10 ______ once a month`,
              },
              questions: [
                {
                  type: "gap_fill",
                  text: "Benefits: 1 ______ provided for all staff",
                  answer: ["training"],
                  difficulty: 3,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Benefits: 2 ______ during weekdays at all Milo's Restaurants",
                  answer: ["discount"],
                  difficulty: 3,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Benefits: 3 ______ provided after midnight",
                  answer: ["taxi"],
                  difficulty: 3,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Person specification: must care about maintaining a high standard of 4 ______",
                  answer: ["service"],
                  difficulty: 3,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Person specification: must have a qualification in 5 ______",
                  answer: ["English"],
                  difficulty: 3,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Breakfast supervisor. Location: 6 ______ Street",
                  answer: ["Wivenhoe"],
                  difficulty: 3,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Breakfast supervisor. Responsibilities include: Making sure 7 ______ is clean",
                  answer: ["equipment"],
                  difficulty: 3,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Breakfast supervisor. Pay and conditions: Starting salary 8 £ ______ per hour",
                  answer: ["9.75"],
                  difficulty: 3,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Junior chef. Responsibilities include: Maintaining stock and organising 9 ______",
                  answer: ["deliveries"],
                  difficulty: 3,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Junior chef. Pay and conditions: No work on a 10 ______ once a month",
                  answer: ["Sunday"],
                  difficulty: 3,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
              ],
            },
          ],
        },
      },
      {
        title: "Listening Part 2",
        content: `Audio (opens in Google Drive): https://drive.google.com/file/d/1Wey1K4Tse0SCIs8z3v_AQO0GB8ZVI1tp/view?usp=sharing

Map for questions 5–10 (opens in Google Drive): https://drive.google.com/file/d/1fMfw_21W14qB9NkBGZHlNIncezXbIXcF/view?usp=drive_link`,
        skills: {
          L_SPECIFIC_DETAIL: 1,
          L_MAP_LABELLING: 1,
          L_DISTRACTORS: 1,
        },
        quiz: {
          title: "Listening Part 2: questions",
          groups: [
            {
              passage: {
                type: "reading_text",
                title: "Listening Part 2 – A housing development",
                content: `Audio (opens in Google Drive): https://drive.google.com/file/d/1Wey1K4Tse0SCIs8z3v_AQO0GB8ZVI1tp/view?usp=sharing

Map for questions 5–10: https://drive.google.com/file/d/1fMfw_21W14qB9NkBGZHlNIncezXbIXcF/view?usp=drive_link`,
              },
              questions: [
                {
                  type: "matching",
                  text: `Question 1 and 2
Choose TWO answers: mark the two correct options Y and the other three N.

What are the TWO main reasons why this site has been chosen for the housing development?`,
                  options: {
                    items: [
                      {
                        id: "A",
                        text: "A. It has suitable geographical features.",
                      },
                      {
                        id: "B",
                        text: "B. There is easy access to local facilities.",
                      },
                      {
                        id: "C",
                        text: "C. It has good connections with the airport.",
                      },
                      {
                        id: "D",
                        text: "D. The land is of little agricultural value.",
                      },
                      {
                        id: "E",
                        text: "E. It will be convenient for workers.",
                      },
                    ],
                    choices: [
                      {
                        id: "Y",
                        text: "one of the two answers",
                      },
                      {
                        id: "N",
                        text: "not an answer",
                      },
                    ],
                  },
                  answer: {
                    A: "N",
                    B: "Y",
                    C: "N",
                    D: "N",
                    E: "Y",
                  },
                  difficulty: 3,
                  skills: {
                    L_SPECIFIC_DETAIL: 1,
                  },
                },
                {
                  type: "matching",
                  text: `Questions 3 and 4
Choose TWO answers: mark the two correct options Y and the other three N.

Which TWO aspects of the planned housing development have people given positive feedback about?`,
                  options: {
                    items: [
                      {
                        id: "A",
                        text: "A. the facilities for cyclists",
                      },
                      {
                        id: "B",
                        text: "B. the impact on the environment",
                      },
                      {
                        id: "C",
                        text: "C. the encouragement of good relations between residents",
                      },
                      {
                        id: "D",
                        text: "D. the low cost of all the accommodation",
                      },
                      {
                        id: "E",
                        text: "E. the rural location",
                      },
                    ],
                    choices: [
                      {
                        id: "Y",
                        text: "one of the two answers",
                      },
                      {
                        id: "N",
                        text: "not an answer",
                      },
                    ],
                  },
                  answer: {
                    A: "N",
                    B: "Y",
                    C: "Y",
                    D: "N",
                    E: "N",
                  },
                  difficulty: 3,
                  skills: {
                    L_SPECIFIC_DETAIL: 1,
                  },
                },
                {
                  type: "matching",
                  text: `Questions 5–10

Label the map (link above): choose the correct letter, A–I, for items 5–10.`,
                  options: {
                    items: [
                      {
                        id: "5",
                        text: "Item 5",
                      },
                      {
                        id: "6",
                        text: "Item 6",
                      },
                      {
                        id: "7",
                        text: "Item 7",
                      },
                      {
                        id: "8",
                        text: "Item 8",
                      },
                      {
                        id: "9",
                        text: "Item 9",
                      },
                      {
                        id: "10",
                        text: "Item 10",
                      },
                    ],
                    choices: [
                      {
                        id: "A",
                        text: "Location A on the map",
                      },
                      {
                        id: "B",
                        text: "Location B on the map",
                      },
                      {
                        id: "C",
                        text: "Location C on the map",
                      },
                      {
                        id: "D",
                        text: "Location D on the map",
                      },
                      {
                        id: "E",
                        text: "Location E on the map",
                      },
                      {
                        id: "F",
                        text: "Location F on the map",
                      },
                      {
                        id: "G",
                        text: "Location G on the map",
                      },
                      {
                        id: "H",
                        text: "Location H on the map",
                      },
                      {
                        id: "I",
                        text: "Location I on the map",
                      },
                    ],
                  },
                  answer: {
                    "5": "G",
                    "6": "C",
                    "7": "D",
                    "8": "B",
                    "9": "H",
                    "10": "A",
                  },
                  difficulty: 4,
                  skills: {
                    L_MAP_LABELLING: 0.8,
                    L_DISTRACTORS: 0.2,
                  },
                },
              ],
            },
          ],
        },
      },
      {
        title: "Listening Part 3",
        content: `Audio (opens in Google Drive): https://drive.google.com/file/d/1sIMwfCnPalst2QyYSVEpmbFSAb7Ibda8/view?usp=drive_link

Two students, Adam and Michelle, discuss the Laki eruption of 1783.`,
        skills: {
          L_SPECIFIC_DETAIL: 1,
          L_GIST: 1,
          L_DISTRACTORS: 1,
        },
        quiz: {
          title: "Listening Part 3: questions",
          groups: [
            {
              passage: {
                type: "reading_text",
                title: "Listening Part 3 – The Laki eruption",
                content:
                  "Audio (opens in Google Drive): https://drive.google.com/file/d/1sIMwfCnPalst2QyYSVEpmbFSAb7Ibda8/view?usp=drive_link",
              },
              questions: [
                {
                  type: "multiple_choice",
                  text: "Why do the students think the Laki eruption of 1783 is so important?",
                  options: [
                    {
                      id: "A",
                      text: "It was the most severe eruption in modern times.",
                    },
                    {
                      id: "B",
                      text: "It led to the formal study of volcanoes.",
                    },
                    {
                      id: "C",
                      text: "It had a profound effect on society.",
                    },
                  ],
                  answer: "C",
                  difficulty: 3,
                  skills: {
                    L_SPECIFIC_DETAIL: 0.2,
                    L_GIST: 0.8,
                  },
                },
                {
                  type: "multiple_choice",
                  text: "What surprised Adam about observations made at the time?",
                  options: [
                    {
                      id: "A",
                      text: "the number of places producing them",
                    },
                    {
                      id: "B",
                      text: "the contradictions in them",
                    },
                    {
                      id: "C",
                      text: "the lack of scientific data to support them",
                    },
                  ],
                  answer: "A",
                  difficulty: 3,
                  skills: {
                    L_SPECIFIC_DETAIL: 1,
                  },
                },
                {
                  type: "multiple_choice",
                  text: "According to Michelle, what did the contemporary sources say about the Laki haze?",
                  options: [
                    {
                      id: "A",
                      text: "People thought it was similar to ordinary fog.",
                    },
                    {
                      id: "B",
                      text: "It was associated with health issues.",
                    },
                    {
                      id: "C",
                      text: "It completely blocked out the sun for weeks.",
                    },
                  ],
                  answer: "B",
                  difficulty: 3,
                  skills: {
                    L_SPECIFIC_DETAIL: 1,
                  },
                },
                {
                  type: "multiple_choice",
                  text: "Adam corrects Michelle when she claims that Benjamin Franklin",
                  options: [
                    {
                      id: "A",
                      text: "came to the wrong conclusion about the cause of the haze.",
                    },
                    {
                      id: "B",
                      text: "was the first to identify the reason for the haze.",
                    },
                    {
                      id: "C",
                      text: "supported the opinions of other observers about the haze.",
                    },
                  ],
                  answer: "B",
                  difficulty: 3,
                  skills: {
                    L_SPECIFIC_DETAIL: 1,
                  },
                },
                {
                  type: "matching",
                  text: `Questions 5 and 6
Choose TWO answers: mark the two correct options Y and the other three N.

Which TWO issues following the Laki eruption surprised the students?`,
                  options: {
                    items: [
                      {
                        id: "A",
                        text: "A. how widespread the effects were",
                      },
                      {
                        id: "B",
                        text: "B. how long-lasting the effects were",
                      },
                      {
                        id: "C",
                        text: "C. the number of deaths it caused",
                      },
                      {
                        id: "D",
                        text: "D. the speed at which the volcanic ash cloud spread",
                      },
                      {
                        id: "E",
                        text: "E. how people ignored the warning signs",
                      },
                    ],
                    choices: [
                      {
                        id: "Y",
                        text: "one of the two answers",
                      },
                      {
                        id: "N",
                        text: "not an answer",
                      },
                    ],
                  },
                  answer: {
                    A: "Y",
                    B: "Y",
                    C: "N",
                    D: "N",
                    E: "N",
                  },
                  difficulty: 3,
                  skills: {
                    L_SPECIFIC_DETAIL: 0.7,
                    L_DISTRACTORS: 0.3,
                  },
                },
                {
                  type: "matching",
                  text: `Questions 7–10

What comment do the students make about each country? Choose FOUR answers, A–F.`,
                  options: {
                    items: [
                      {
                        id: "7",
                        text: "7. Iceland",
                      },
                      {
                        id: "8",
                        text: "8. Egypt",
                      },
                      {
                        id: "9",
                        text: "9. UK",
                      },
                      {
                        id: "10",
                        text: "10. USA",
                      },
                    ],
                    choices: [
                      {
                        id: "A",
                        text: "This country suffered the most severe loss of life.",
                      },
                      {
                        id: "B",
                        text: "The impact on agriculture was predictable.",
                      },
                      {
                        id: "C",
                        text: "There was a significant increase in deaths of young people.",
                      },
                      {
                        id: "D",
                        text: "Animals suffered from a sickness.",
                      },
                      {
                        id: "E",
                        text: "This country saw the highest rise in food prices in the world.",
                      },
                      {
                        id: "F",
                        text: "It caused a particularly harsh winter.",
                      },
                    ],
                  },
                  answer: {
                    "7": "D",
                    "8": "A",
                    "9": "C",
                    "10": "F",
                  },
                  difficulty: 3,
                  skills: {
                    L_SPECIFIC_DETAIL: 0.7,
                    L_DISTRACTORS: 0.3,
                  },
                },
              ],
            },
          ],
        },
      },
      {
        title: "Listening Part 4",
        content: `Audio (opens in Google Drive): https://drive.google.com/file/d/1zEoJhXr0ZrwjTnjFxI1ZsD2MCaa1CgYS/view?usp=drive_link

A talk about the history of pockets.`,
        skills: {
          L_FORM_COMPLETION: 1,
          L_DISTRACTORS: 1,
        },
        quiz: {
          title: "Listening Part 4: questions",
          groups: [
            {
              passage: {
                type: "reading_text",
                title: "Listening Part 4 – Pockets",
                content: `Audio (opens in Google Drive): https://drive.google.com/file/d/1zEoJhXr0ZrwjTnjFxI1ZsD2MCaa1CgYS/view?usp=drive_link

PART 4 Questions 1–10
Complete the notes below.

Write ONE WORD ONLY for each answer.

--- Pockets ---

Reason for choice of subject
• They are 1 ______ but can be overlooked by consumers and designers.

Pockets in men's clothes
• Men started to wear 2 ______ in the 18th century.
• A 3 ______ sewed pockets into the lining of the garments.
• The wearer could use the pockets for small items.
• Bigger pockets might be made for men who belonged to a certain type of 4 ______ .

Pockets in women's clothes
• Women's pockets were less 5 ______ than men's.
• Women were very concerned about pickpockets.
• Pockets were produced in pairs using 6 ______ to link them together.
• Pockets hung from the women's 7 ______ under skirts and petticoats.
• Items such as 8 ______ could be reached through a gap in the material.
• Pockets, of various sizes, stayed inside clothing for many decades.
• When dresses changed shape, hidden pockets had a negative effect on the 9 ______ of women.
• Bags called 'pouches' became popular, before women carried a 10 ______ .`,
              },
              questions: [
                {
                  type: "gap_fill",
                  text: `Reason for choice of subject
• They are 1 ______ but can be overlooked by consumers and designers.`,
                  answer: ["convenient"],
                  difficulty: 3,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Pockets in men's clothes: Men started to wear 2 ______ in the 18th century.",
                  answer: ["suits"],
                  difficulty: 4,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Pockets in men's clothes: A 3 ______ sewed pockets into the lining of the garments.",
                  answer: ["tailor"],
                  difficulty: 4,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Pockets in men's clothes: Bigger pockets might be made for men who belonged to a certain type of 4 ______ .",
                  answer: ["profession"],
                  difficulty: 4,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Pockets in women's clothes: Women's pockets were less 5 ______ than men's.",
                  answer: ["visible"],
                  difficulty: 3,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Pockets in women's clothes: Pockets were produced in pairs using 6 ______ to link them together.",
                  answer: ["string", "strings"],
                  difficulty: 3,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Pockets in women's clothes: Pockets hung from the women's 7 ______ under skirts and petticoats.",
                  answer: ["waist", "waists"],
                  difficulty: 4,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Pockets in women's clothes: Items such as 8 ______ could be reached through a gap in the material.",
                  answer: ["perfume"],
                  difficulty: 4,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Pockets in women's clothes: When dresses changed shape, hidden pockets had a negative effect on the 9 ______ of women.",
                  answer: ["image"],
                  difficulty: 4,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
                {
                  type: "gap_fill",
                  text: "Pockets in women's clothes: Bags called 'pouches' became popular, before women carried a 10 ______ .",
                  answer: ["handbag"],
                  difficulty: 4,
                  skills: {
                    L_FORM_COMPLETION: 1,
                  },
                },
              ],
            },
          ],
        },
      },
    ],
  },
  {
    title: "IELTS Mock Test – Writing 01",
    level: "intermediate",
    description:
      "IELTS Academic Writing Task 1 and Task 2. Write your answers on paper or in a document; they are not marked automatically.",
    lessons: [
      {
        title: "Writing Task 1",
        content: `You should spend about 20 minutes on this task.

The chart in the link below shows the number of households in the US by their annual income in 2007, 2011 and 2015.
Summarise the information by selecting and reporting the main features, and make comparisons where relevant.

Write at least 150 words.

https://drive.google.com/file/d/1OaPwMph6cHwmJnH4bKbIYY-wBuHg8hM2/view?usp=drive_link`,
        skills: {
          W_TENSES: 1,
          W_CONDITIONALS: 1,
          W_INVERSION: 1,
          W_COHESION: 1,
          W_COLLOCATIONS: 1,
        },
      },
      {
        title: "Writing Task 2",
        content: `You should spend about 40 minutes on this task.

Write about the following topic:

"Some university students want to learn about other subjects in addition to their main subjects. Others believe it is more important to give all their time and attention to studying for a qualification."

Discuss both these views and give your own opinion.

Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.`,
        skills: {
          W_TENSES: 1,
          W_COLLOCATIONS: 1,
          W_CONDITIONALS: 1,
          W_INVERSION: 1,
          W_COHESION: 1,
        },
      },
    ],
  },
  {
    title: "IELTS Mock Test – Speaking 01",
    level: "intermediate",
    description:
      "The three parts of the IELTS Speaking test, with the examiner’s questions to practise aloud.",
    lessons: [
      {
        title: "Speaking Part 1",
        content: `The examiner asks you about yourself, your home, work or studies and other familiar topics.

EXAMPLE: Science
- Did you like studying science when you were at school? [Why/Why not?]
- What do you remember about your science teachers at school?
- How interested are you in science now? [Why/Why not?]
- What do you think has been an important recent scientific development? [Why?]`,
        skills: {
          S_LEXICAL_RANGE: 1,
        },
      },
      {
        title: "Speaking Part 2",
        content: `Describe a tourist attraction in your country that you would recommend.

You should say:
• what the tourist attraction is
• where in your country this tourist attraction is
• what visitors can see and do at this tourist attraction
and explain why you would recommend this tourist attraction.

You will have to talk about the topic for one to two minutes. You have one minute to think about what you are going to say. You can make some notes to help you if you wish.`,
        skills: {
          S_LEXICAL_RANGE: 1,
        },
      },
      {
        title: "Speaking Part 3",
        content: `Discussion topics:

# Museums and art galleries

Example questions:
What are the most popular museums and art galleries in ... / where you live?
Do you believe that all museums and art galleries should be free?
What kinds of things make a museum or art gallery an interesting place to visit?

# The holiday industry

Example questions:
Why, do you think, do some people book package holidays rather than travelling independently?
Would you say that large numbers of tourists cause problems for local people?
What sort of impact can large holiday resorts have on the environment?`,
        skills: {
          S_LEXICAL_RANGE: 1,
        },
      },
    ],
  },
];
