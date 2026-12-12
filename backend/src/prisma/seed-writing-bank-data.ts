// The Writing question bank the team shared in docs/report/đề: Task 1 prompts (charts, tables,
// processes and maps) and Task 2 essay questions from past exams, 2013–2020.
//
// Task 1: 35 of the 100 pictures in "4.Task1- Question Bank", five per chart type; each picture
// holds the prompt and the chart. They are in frontend/public/media/seed/writing-bank/.
// Task 2: all 290 questions of "5. Task 2 - Question Bank" (the booklet "Ideas for IELTS Writing"
// by Luyện Quang Kiên), read with OCR, grouped by exam year and dated as in the booklet.
//
// Writing has no question type the platform can mark, so these are lessons to practise with:
// learners write an answer and mark the lesson complete.
import type { MockCourse, MockLesson } from "./seed-mock-tests-data.ts";
import type { SkillWeights } from "./seed-data.ts";

const SOURCE =
  "Source: Task 1 question bank and the booklet Ideas for IELTS Writing (Luyện Quang Kiên), used for study only.";

const TASK1_TAGS: SkillWeights = { W_COHESION: 1, W_TENSES: 1, W_COLLOCATIONS: 1 };
const TASK2_TAGS: SkillWeights = {
  W_COHESION: 1,
  W_COLLOCATIONS: 1,
  W_CONDITIONALS: 1,
  W_INVERSION: 1,
};

const task1Lesson = (kind: string, first: number, titles: string[]): MockLesson => ({
  title: `Task 1 – ${kind}`,
  content: [
    `Five Task 1 questions with ${kind.toLowerCase()}. Spend about 20 minutes on each and write at least 150 words: an overview of the main trends or stages, then the key figures and comparisons.`,
    ...titles.map(
      (title, i) =>
        `Question ${first + i} – ${title}: /media/seed/writing-bank/task1-${String(first + i).padStart(2, "0")}.jpg`,
    ),
  ].join("\n"),
  skills: TASK1_TAGS,
});

const task2Lesson = (year: string, questions: [string, string][]): MockLesson => ({
  title: `Task 2 – ${year} exam questions`,
  content: [
    `${questions.length} Task 2 questions set in ${year === "2013" ? "2013 and earlier" : year}. Choose one, spend about 40 minutes and write at least 250 words with a clear position, two developed main paragraphs and a conclusion.`,
    "",
    ...questions.map(([date, text]) => `• ${date}: ${text}`),
  ].join("\n"),
  skills: TASK2_TAGS,
});

// Two courses, so each opens on its own: lessons inside a course unlock one after another
export const writingTask1Bank: MockCourse = {
  title: "IELTS Writing Task 1 Question Bank",
  level: "intermediate",
  description:
    "35 Writing Task 1 questions, five for each type: line graphs, bar charts, tables, pie charts, processes, maps and mixed charts. " +
    SOURCE,
  lessons: [
    task1Lesson("Line graphs", 1, [
      "Cinema attendance by age group in Great Britain, 1984–2000",
      "Money spent on books in Germany, France, Italy and Austria, 1995–2005",
      "Consumption of fish and meat in a European country, 1979–2004",
      "Rates of smoking in Someland, 1960–2000",
      "UK production of paper, wood pulp and sawn wood, 1980–2000",
    ]),
    task1Lesson("Bar charts", 6, [
      "Leisure time of men and women by employment status",
      "Age of women giving birth to their first child",
      "Households with cars in one European country, 1971–2001",
      "Female unemployment in the UK, 2013 and 2014",
      "British emigration to selected destinations, 2004–2007",
    ]),
    task1Lesson("Tables", 11, [
      "Kiwi fruit exports from New Zealand, 2010–2012",
      "Average weekly salaries of men and women by occupation",
      "Underground railway systems in six cities",
      "Visitors to the UK and their spending, 2003–2008",
      "Waste production in six countries over twenty years",
    ]),
    task1Lesson("Pie charts", 16, [
      "Annual spending by a UK school, 1981, 1991 and 2001",
      "Main reasons for migration to and from the UK, 2007",
      "What Australian school graduates did, 1980, 1990 and 2000",
      "Online sales for retail sectors in Canada, 2005 and 2010",
      "Qualifications of graduates at an engineering company, 1998 and 2008",
    ]),
    task1Lesson("Processes and diagrams", 21, [
      "Design of a modern landfill for household waste",
      "How a central heating system works",
      "Manufacturing ceramic pots",
      "How glass is recycled",
      "How coffee is produced and prepared for sale",
    ]),
    task1Lesson("Maps", 26, [
      "Felixstowe, 1967 and 2001",
      "An office building now and in the future",
      "The waterfront at Darwin, 2009 and 2014",
      "Forton Valley City, 2000 and 2010",
      "Happy Valley Shopping Centre, 1982 and 2012",
    ]),
    task1Lesson("Mixed charts", 31, [
      "Why people travel to work by bicycle or by car",
      "New graduates in the UK and their employment, 1992–2002",
      "Distribution of the world's water and its use",
      "The cost of studying abroad in four countries",
      "UK steel production, demand and workers",
    ]),
  ],
};

export const writingTask2Bank: MockCourse = {
  title: "IELTS Writing Task 2 Question Bank",
  level: "intermediate",
  description:
    "290 Writing Task 2 questions from past exams, 2013–2020, one lesson per year with the exam dates. " +
    SOURCE,
  lessons: [
    task2Lesson("2020", [
      [
        "04/01/2020",
        "Today, there are more men's than women's sports on TV. Why? Should TV channels give equal time for women's and men's sports?",
      ],
      [
        "11/01/2020",
        "Spoken communication is more powerful than written communication. To what extent do you agree or disagree?",
      ],
      [
        "16/01/2020",
        "Films were produced by big companies in the past, but today individuals are able to make films. Do you think this trend is positive or negative?",
      ],
      [
        "18/01/2020",
        "Some people claim that mental strength is more important for success in sports. Others believe that it is more important for sportspeople to be strong and fit. Discuss both views and give your opinion.",
      ],
      [
        "01/02/2020",
        "People are having more and more sugar-based drinks. What are the reasons? What are the solutions to make people drink less?",
      ],
      [
        "08/02/2020",
        "The use of social media is replacing face-to-face interactions among many people in society. Do you think the advantages outweigh the disadvantages?",
      ],
      [
        "13/02/2020",
        "Some people believe that reading stories from a book is better than watching TV or playing computer games for children. To what extent do you agree or disagree?",
      ],
      [
        "22/02/2020",
        "Online shopping is becoming more popular. How could this trend affect our environment and the kinds of work required?",
      ],
      [
        "05/03/2020",
        "Some people argue job satisfaction is more important than job security. Others believe a permanent job is more important. Discuss both these views and give your own opinion.",
      ],
      [
        "07/03/2020",
        "Some say that news has no connection with most people's lives, and it is a waste of time for most of us to read newspapers and watch television news programs. Do you agree or disagree?",
      ],
      [
        "14/03/2020",
        "Advertisements are becoming more and more common in our everyday life. Is it a positive or negative development?",
      ],
      [
        "21/03/2020",
        "Watching a live performance such as a play, concert, or sports event is more enjoyable than watching the same event on television. To what extent do you agree or disagree?",
      ],
      [
        "30/04/2020",
        "Many people are travelling to other countries. Why? Is it a positive or negative development?",
      ],
      [
        "09/05/2020",
        "In today's world, private companies rather than governments pay for and conduct most scientific research. Do you think the advantages outweigh disadvantages?",
      ],
      [
        "16/05/2020",
        "Today parents spend little free time with their children. Why is it the case? Who are more affected: parents or children?",
      ],
      [
        "21/05/2020",
        "Governments should spend more money on medical research to protect citizens' health rather than on protecting the environment. Do you agree or disagree?",
      ],
      [
        "23/05/2020",
        "Some people think paying taxes is a big enough contribution to their society, while others think people have more responsibilities as members of society than only paying taxes. Discuss and give your opinion.",
      ],
      [
        "28/05/2020",
        "Some people think that sports play an important role in the development of society. Others think it is nothing more than a leisure activity. Discuss both views and give your opinion.",
      ],
      [
        "30/05/2020",
        "Some education systems make students focus on certain subjects from the age of 15, while others require students to study a wide range of subjects until they leave school. What are the benefits of each system? Which is better?",
      ],
      [
        "04/06/2020",
        "Research into new types of medicine and treatments is essential to improve health and deal with diseases. Who do you think should fund this research: private companies, individuals or the government?",
      ],
      [
        "06/06/2020",
        "It is not necessary to travel to other places to learn about other cultures. We can learn from books, films and the Internet. To what extent do you agree or disagree?",
      ],
      [
        "13/06/2020",
        "Cyclists and car drivers today share the same road. What are the problems? What can be done to solve these problems?",
      ],
      [
        "18/06/2020",
        "In some countries around the world men and women are having children late in life. What are the reasons for this development? What are the effects on society and family life?",
      ],
      [
        "20/06/2020",
        "Some cities create housing areas by providing taller buildings. Others create housing by building houses on a wider area of land. What solution is better?",
      ],
      [
        "25/06/2020",
        "Some people believe that the government should take care of old people and provide financial support after they retire. Others say individuals should save during their working years to fund their own retirement. What is your opinion?",
      ],
      [
        "27/06/2020",
        "The qualities that help people reach success in modern life cannot be learned in university or other academic institutions. To what extent do you agree or disagree?",
      ],
      [
        "02/07/2020",
        "Young people are now spending more and more time and money following fashion trends. What is your opinion? Is this a positive or negative development?",
      ],
      [
        "04/07/2020",
        "As a part of education, students should spend a period of time living in another country to learn its language and culture. To what extent do you agree or disagree?",
      ],
      [
        "09/07/2020",
        "Today social skills are being more and more emphasized by employers. Some people believe that social skills are important besides good qualifications for their job success. To what extent do you agree or disagree?",
      ],
      [
        "11/07/2020",
        "In some countries people spend long hours at work. Why does this happen? Is it positive or negative development?",
      ],
    ]),
    task2Lesson("2019", [
      [
        "05/01/2019",
        "In the modern world, it is no longer necessary for people to use food or products from animals such as medicine and clothing. To what extent do you agree or disagree?",
      ],
      [
        "12/01/2019",
        "Environmental protection is the responsibility of politicians, not individuals as individuals can do too little. To what extent do you agree or disagree?",
      ],
      [
        "17/01/2019",
        "Some people think that the best way to improve road safety is to increase the minimum legal age for driving a car or motorbike. To what extent do you agree or disagree?",
      ],
      [
        "19/01/2019",
        "Some people think that newspapers are the best way to learn news. However, others believe that they can learn news better through other forms of media. Discuss both views and give your opinion?",
      ],
      [
        "02/02/2019",
        "More and more people want to buy clothes, cars and other items with famous brands. What are the reasons? Do you think it is a positive or negative development?",
      ],
      [
        "09/02/2019",
        "In most successful organizations, some people believe that communication between managers and workers is important, while other people say that other factors are more important. Discuss and give your opinion.",
      ],
      [
        "14/02/2019",
        "Some people claim that public museums and art galleries will not be needed because people can see historical objects and works of art by using a computer. Do you agree or disagree with this opinion?",
      ],
      [
        "02/03/2019",
        "The world of work is rapidly changing, and employees cannot depend on having the same work or the same work conditions for life. Discuss the possible causes and suggest ways to prepare people for work in the future.",
      ],
      [
        "09/03/2019",
        "Some people believe that the only purpose of films is to entertain. Others say films should have educational value. Discuss both views and give your opinion.",
      ],
      [
        "14/03/2019",
        "In some countries, small town-centre shops are going out of business because people tend to drive to large out-of-town stores. Asa result, people without cars have limited access to out-of-town stores, which may result in an increase in the use of cars. Do you think the disadvantages of this change outweigh its advantages?",
      ],
      [
        "06/04/2019",
        "People have little understanding of the importance of the natural world. What are the reasons and how can people learn more about the natural world?",
      ],
      [
        "13/04/2019",
        "A wide variety of food that can be grown in other areas. As a result, people eat more food produced in other regions than local food. Do you think the advantages of this trend outweigh the disadvantages?",
      ],
      [
        "25/04/2019",
        "In many countries today, people in cities either live alone or in small family units, rather than in large family groups. Is this a positive or negative trend?",
      ],
      [
        "27/04/2019",
        "Some people think that planning for the future is a waste of time. They believe it is more important to focus on the present. To what extent do you agree or disagree?",
      ],
      [
        "04/05/2019",
        "Today many children spend a lot of time playing computer games and little time on sports. Why is it? Is it a positive or negative development?",
      ],
      [
        "11/05/2019",
        "Some businesses find that their new employees lack basic interpersonal skills such as cooperation. What are the causes and suggest possible solutions?",
      ],
      [
        "18/05/2019",
        "Advertising is all around us. Some people say that it is a positive part of our lives. To what extent do you agree or disagree?",
      ],
      [
        "23/05/2019",
        "In many cities, there is little control on the design and construction of new houses. Some people think that people can choose to build houses in their own styles instead of building them with the same as the old house style in local areas. Do the advantages outweigh the disadvantages?",
      ],
      [
        "01/06/2019",
        "Many developing countries are currently expanding their tourist industries. Why is this the case? Is it a positive development?",
      ],
      [
        "07/06/2019",
        "More and more people are becoming seriously overweight. Some people think a solution can be to increase the price of fattening foods. To what extent do you agree or disagree?",
      ],
      [
        "13/06/2019",
        "In many countries today, people in cities either live alone or in small family units, rather than in large family groups. Is this a positive or negative trend? 18/6/2019 - BC Task 2: Governments should invest in teaching science subjects rather than in other subjects for their countries to develop. To what extent do you agree or disagree?",
      ],
      [
        "26/06/2019",
        "An increased number of people today change their career and living places several times in their lives. Is it a positive or negative development?",
      ],
      [
        "29/06/2019",
        "Some people think that sending criminals to prison is not an effective way to deal with them, and that education and training are better. To what extent do you agree or disagree?",
      ],
      [
        "06/07/2019",
        "Many types of food are delivered from far away. Some people think that eating local food is more environmentally and economically beneficial. Do you think the advantages of eating local food outweigh its disadvantages?",
      ],
      [
        "07/07/2019",
        "The world of work is rapidly changing, and employees cannot depend on having the same work or the same working conditions for life. Discuss the possible causes and suggest ways to prepare for people to work in the future.",
      ],
      [
        "18/07/2019",
        "People say that reading for pleasure helps people to develop imagination and better language skills than watching TV. To what extent do you agree or disagree?",
      ],
      [
        "20/07/2019",
        "Nowadays, there is a trend that reports of media focus on problems and emergencies rather than on positive developments. Some people think it is harmful to individuals and society. To what extent do you agree or disagree?",
      ],
      [
        "24/07/2019",
        "International travel is becoming cheaper than before, so more and more countries open their doors to tourists. Do the advantages of the increased tourism outweigh the disadvantages?",
      ],
      [
        "27/07/2019",
        "Students should be taught academic knowledge so that they can pass exams, while skills such as cooking, or dressing should not be taught. To what extent do you agree or disagree?",
      ],
      [
        "01/08/2019",
        "The cost of living is higher in many countries. What are the effects of higher prices on individuals and society? What is the best way for people to deal with this problem?",
      ],
      [
        "10/08/2019",
        "Some people think that zoos are all cruel and should be closed down. Others however believe that zoos can be useful in protecting wild animals. Discuss both opinions and give your own opinion.",
      ],
      [
        "17/08/2019",
        "Some people argue that we should do research on our family history. Others agree with the view that we should focus on the present and future generations. Discuss both views and give your own opinion.",
      ],
      [
        "24/08/2019",
        "When a new town is planned, it is more important to develop public parks and sports facilities than shopping centres for people to spend their free time in. To what extent do you agree or disagree? Dé 2: - Task 1: Table - Task 2: Environmental protection is the responsibility of politicians, not individuals as individuals can do too little. To what extent do you agree or disagree?",
      ],
      [
        "07/09/2019",
        "The increase in the production of consumer goods results in damage to the natural environment. What are the causes of this? What can be done to solve this problem?",
      ],
      [
        "14/09/2019",
        "Some people think that cultural traditions may be destroyed when they are used as money-making attractions aimed at tourists. Others believe it is the only way to save these traditions. Discuss on both sides and give your opinion.",
      ],
      [
        "28/09/2019",
        "Fossil fuels (coal, oil and natural gas) are the main sources of energy in many countries. However, in some countries, the use of alternative sources (wind and solar energy) are encouraged. Do you think it is a positive or negative development?",
      ],
      [
        "05/10/2019",
        "Governmental investment in the arts, such as music and theatre, is a waste of money. Governments must invest this money in public services instead. To what extent do you agree?",
      ],
      [
        "12/10/2019",
        "Nowadays animal experiments are widely used to develop new medicines and to test the safety of other products. Some people argue that these experiments should be banned because it is morally wrong to cause animals to suffer, while others are in favour of them because of their benefits to humanity. Discuss and give your opinion.",
      ],
      [
        "19/10/2019",
        "Many people are now spending more and more time travelling to work or school. Some people believe that this has negative development while others think there are some benefits. Discuss both views and give your opinion.",
      ],
      [
        "26/10/2019",
        "Although more and more people read the news on the Internet, newspapers will remain the main source of news for most people. Do you agree or disagree with the statement?",
      ],
      [
        "02/11/2019",
        "People often think about creating an ideal society, but most of the time fail in making this happen. What is your opinion about an ideal society? How can we create an ideal society?",
      ],
      [
        "07/01/2019",
        "In many countries, imprisonment is the most common solution to crimes. However, some people believe that better education will be a more effective solution. To what extent do you agree or disagree?",
      ],
      [
        "16/11/2019",
        "International travel is becoming cheaper, and countries are opening their doors to more and more tourists. Do the advantages of increased tourism outweigh its disadvantages?",
      ],
      [
        "23/11/2019",
        "Some people believe that young people know about international pop and movie stars but know very less about famous people from the history in their own country. Why is this? How can more interest be created in young people to gain more knowledge about their own famous people from history?",
      ],
      [
        "30/11/2019",
        "Countries should try to produce all the food for the population and import as little food as possible. To what extent do you agree or disagree?",
      ],
      [
        "07/12/2019",
        "Some people think that advertising aimed at children should be banned. To what extent do you agree or disagree?",
      ],
      [
        "12/12/2019",
        "A few languages are increasingly spoken in different countries, while the usage of others is rapidly declining. Is this a positive or a negative development?",
      ],
      [
        "14/12/2019",
        "Some people think that children should begin their formal education at a very early age. Some think they should begin at least seven years old. Discuss both views and give your opinion.",
      ],
    ]),
    task2Lesson("2018", [
      [
        "06/01/2018",
        "Some people think that it is more beneficial to take part in sports which are played in teams, like football, while other people think that taking part in individual sports, like tennis or swimming, is better. Discuss both views and give your own opinion.",
      ],
      [
        "13/01/2018",
        "People living in large cities today face many problems in their everyday life. What are these problems? Should governments encourage people to move to smaller regional towns?",
      ],
      [
        "18/01/2018",
        "Maintaining public libraries is a waste of money since computer technology can replace their functions. Do you agree or disagree?",
      ],
      [
        "20/01/2018",
        "Research shows that business meetings, discussions and training are happening online nowadays. Do the advantages outweigh the disadvantages?",
      ],
      [
        "01/02/2018",
        "Scientific research should be carried out and controlled by the governments rather than private companies. Do you agree or disagree?",
      ],
      [
        "03/02/2018",
        "The only way to improve safety of our roads is to give much stricter punishments for driving offences. What extent do you agree or disagree?",
      ],
      [
        "24/02/2018",
        "Nowadays, some employers think that formal academic qualifications are more important than life experience or personal qualities when they look for new employees. Why is it the case? Is it a positive or negative development?",
      ],
      [
        "03/03/2018",
        "Some people think that newly built houses should follow the style of old houses in local areas. Others think that people should have freedom to build houses of their own style. Discuss both these views and give your own opinion.",
      ],
      [
        "10/03/2018",
        "When designing a building, the most important factor is intended use of the building rather than its outward appearance. To what extent do you agree or disagree?",
      ],
      [
        "15/03/2018",
        "Some people believe that it is more important to teach children the literature of their own country than other countries. Do you agree or disagree?",
      ],
      [
        "24/03/2018",
        "Museums and art galleries should concentrate on works that show the history and culture of their own country rather than works of the other parts in the world. To what extent do you agree or disagree?",
      ],
      [
        "07/04/2018",
        "Some people think the government funding should not be used for supporting art and culture, while others think supporting cultural activities may be beneficial for the population and the culture. Discuss both these views and give your own opinion.",
      ],
      [
        "14/04/2018",
        "In today's world of advanced science and technology, we still greatly value our artists such as musicians, painters and writers. What can arts tell us about life that science and technology cannot?",
      ],
      [
        "21/04/2018",
        "Organized tour to remote areas and community is increasingly popular. Is this a positive or negative development?",
      ],
      [
        "26/04/2018",
        "It is more important to spend public money promoting a healthy lifestyle in order to prevent illness than to spend it on the treatment of people who are already ill. To what extent do you agree or disagree?",
      ],
      [
        "05/05/2018",
        'These days people in some countries are living in a "throw-away" society which means people use things in a short time then throw them away. What are the causes and the problems?',
      ],
      [
        "12/05/2018",
        "Some people think that a huge amount of time and money is spent on the protection of wild animals, and that this money could be better spent on the human population.To what extent do you agree or disagree with this opinion?",
      ],
      [
        "19/05/2018",
        "The range of technology available to people is increasing the gap between the rich and the poor. Others think it has an opposite effect. Discuss both views and give your opinions.",
      ],
      [
        "24/05/2018",
        "The media should include more stories which report good news. To what extent do you agree or disagree?",
      ],
      [
        "02/06/2018",
        "Nowadays, international tourism is the biggest industry in the world. Unfortunately, international tourism creates tension rather than understanding between people from different cultures. To what extent do you agree or disagree with this opinion?",
      ],
      [
        "07/06/2018",
        "Traffic and housing problems could be solved by moving large companies, factories and their employees to the countryside. Do you agree or disagree?",
      ],
      [
        "23/06/2018",
        "In many places, people's lifestyle is changing rapidly, and this affects family relationships. Do you think the advantages of those developments outweigh the disadvantages?",
      ],
      [
        "30/06/2018",
        "Large shopping malls are replacing small shops. Do you think it is a positive or negative development?",
      ],
      [
        "07/07/2018",
        "Many people say that universities should only offer places to young students with highest marks, others say they should accept people with all ages, even if they did not do well at school. Discuss both views and give your own opinion.",
      ],
      [
        "19/07/2018",
        "Education for young people is important in many countries. However, some people think that the government should spend more money- on education for the adult population who cannot read and write. To what extent do you agree or disagree?",
      ],
      [
        "21/07/2018",
        "Many university students live with their families, while others live away from home because their universities are in different places. What are the advantages and disadvantages of both situations?",
      ],
      [
        "28/07/2018",
        "Some people say that economic growth is the only way to end hunger and poverty, while others say that economic growth is damaging the environment so it should be stopped. Discuss both views and give your opinion.",
      ],
      [
        "02/08/2018",
        "Some cities have little control on the design and construction of housing and office buildings. People think that they are free to choose the design they like. Do you think the advantages outweigh the disadvantages?",
      ],
      [
        "11/08/2018",
        "It is a natural process for animal species to become extinct (e.g. Dinosaur, dodos...) There is no reason why people should try to prevent this from happening. Do you agree or disagree?",
      ],
      [
        "18/08/2018",
        "In the modern world, it is possible to shop, work and communicate with people via the Internet and live without any face-to-face contact with others. Is it a positive or negative development?",
      ],
      [
        "25/08/2018",
        "For school children, their teachers have more influence on their intelligence and social development than their parents. To what extent do you agree or disagree?",
      ],
      [
        "08/09/2018",
        "Given the high unemployment rate, it is recommended that the government only provide primary education and no secondary education. What do you think?",
      ],
      [
        "13/09/2018",
        "Some people think that the most important thing about being rich is it gives a person the opportunity to help other people. Do you agree or disagree?",
      ],
      [
        "15/09/2018",
        "Most of the world's problems are caused by overpopulation. Do you agree or disagree?",
      ],
      [
        "29/09/2018",
        "Some teachers think that international student exchange would be beneficial for all teenage school students. Do you think its advantages will outweigh the disadvantages?",
      ],
      [
        "11/10/2018",
        "Individuals can do nothing to improve the environment; only governments and large companies can make a difference. To what extent do you agree or disagree?",
      ],
      [
        "13/10/2018",
        "Many museums and historical sites are mainly visited by tourists but not local people. Why is this the case and what can be done to attract more local people to visit these places?",
      ],
      [
        "20/10/2018",
        "In recent years, the family structure has changed, as well as family roles. What are the changes occurring? Do you think these changes are positive or negative?",
      ],
      [
        "27/10/2018",
        "Sport is becoming a business with high income for professionals and more companies have become involved in financial and other ways. Is it a positive or negative development?",
      ],
      [
        "03/11/2018",
        "There are more workers who work from home and more students who study from home. This is because computer technology is more and more easily accessible and cheaper. Do you think it is a positive or negative development?",
      ],
      [
        "10/11/2018",
        "Some people think governments should spend money on faster means of public transport. However, others think money should be spent on other priorities (e.g. cost, environment).",
      ],
      [
        "17/11/2018",
        "Nowadays, there is a trend that reports of media focus on problems and emergencies rather than positive developments. Some people think it is harmful to individuals and to society. To what extent do you agree or disagree?",
      ],
      [
        "01/12/2018",
        "Some people think that it is more effective for students to study in a group, while others believe that it is better for them to study alone. Discuss both views and give your own opinion.",
      ],
      [
        "08/12/2018",
        "Most people try to balance between their work and other parts of their lives. Unfortunately, not many achieve this balance. What are the reasons for this and what can be done to solve this?",
      ],
      [
        "13/12/2018",
        "Some say that sports play an important role in society. Others, however, think that it is nothing more than a leisure activity. Discuss both views and give your own opinion.",
      ],
      [
        "15/12/2018",
        "Some people do not go directly to college but travel or work for a short time. Do you think the advantages outweigh the disadvantages?",
      ],
    ]),
    task2Lesson("2017", [
      [
        "07/01/2017",
        "Some universities offer online courses as an alternative to classes delivered on campus. Do you think this is a positive or negative development?",
      ],
      [
        "12/01/2017",
        "It is neither possible nor useful for a country to provide university places for a high proportion of young people. To what extent do you agree or disagree?",
      ],
      [
        "14/01/2017",
        "In schools and universities, girls tend to choose arts while boys like science. What are the reasons for this trend and do you think this tendency should be changed?",
      ],
      [
        "21/01/2017",
        "Nowadays young people spend too much of their free time in shopping malls. Some people fear that this may have negative effects on young people and the society they live in. To what extent do you agree or disagree?",
      ],
      [
        "11/02/2017",
        "It is better for college students to live in schools than live at home with their parents. Do you agree or disagree?",
      ],
      [
        "16/02/2017",
        "Many people think modern communication technology is having some negative effects on social relationships. Do you agree or disagree?",
      ],
      [
        "18/02/2017",
        "Do you agree or disagree with the statement that the government should invest more money in science education rather than other subjects to develop the country.",
      ],
      [
        "04/03/2017",
        "Some people think that developing countries need financial help from international organizations. Others think that it is practical aid and advice that is needed. Discuss these views and give your own opinion.",
      ],
      [
        "18/03/2017",
        "Some people think that governments should ban dangerous sports, while others think people should have freedom to do any sports or activity. Discuss both views and give your own opinion.",
      ],
      [
        "25/03/2017",
        "The best way to solve the world's environmental problem is to increase the cost of fuel. Do you agree or disagree?",
      ],
      [
        "30/03/2017",
        "The society would benefit from a ban on all forms of advertising because it serves no useful purpose, and can even be damaging. Do you agree or disagree?",
      ],
      [
        "08/04/2017",
        "Consumers are faced with an increasing number of advertisements from competing companies. To what extent do you think consumers are influenced by advertisements? What measures can be taken to protect them?",
      ],
      [
        "20/04/2017",
        "Scientists say that in the future humanity will speak the same language. Do you think this is a positive or negative social development?",
      ],
      [
        "22/04/2017",
        "Some people think that people who choose a job early and keep doing it are more likely to get a satisfying career life than those who frequently change jobs. To what extent do you agree or disagree?",
      ],
      [
        "06/05/2017",
        "Some people think that good health is very important to every person, so medical service should not be run by profit-making companies. Do the advantages of private health care outweigh the disadvantages?",
      ],
      [
        "13/05/2017",
        "People should look after their health for personal benefits, rather than a duty for a society. What extent do you agree or disagree?",
      ],
      [
        "20/05/2017",
        "Some people think a job not only provides income but also social life. Others think it is better to develop social life with people you do not work with. Discuss both views and give your opinion.",
      ],
      [
        "25/05/2017",
        "Parents often give children everything they ask for and do what they like. Is it good for children? What are the consequences when they grow up?",
      ],
      [
        "03/06/2017",
        "As the number of cars increases, more money has to be spent on road systems. Some people think the government should pay for this. Others, however, think that the user should cover the costs. Discuss and give your opinion.",
      ],
      [
        "08/06/2017",
        "Some people say that it is possible for a county to be both economically successful and have a clean environment. Others disagree. Discuss both views and give your opinion.",
      ],
      [
        "17/06/2017",
        "Space travel has been possible for some time and some people believe that space tourism could be developed in the future. Do you think it is a positive or negative development?",
      ],
      [
        "24/06/2017",
        "Scientists predict in the near future cars will be driven by computers, not people. Why? Do you think it is a positive or negative development?",
      ],
      [
        "08/07/2017",
        "Everyone should stay at school until 18. To what extent do you agree or disagree?",
      ],
      [
        "15/07/2017",
        "Many animal species are becoming extinct due to human activities on land and in sea. What are the reasons and solutions?",
      ],
      [
        "20/07/2017",
        "Some people are born to be leaders, others believe leadership can be learnt. Discuss and give your opinion.",
      ],
      [
        "29/07/2017",
        "In some parts of the world it is increasingly popular to research the history of one's own family. Why do people want to do this? Is it a positive or negative development?",
      ],
      [
        "03/08/2017",
        "Some people think it is more important to spend money on roads and motorways than on public transport systems. To what extent do you agree?",
      ],
      [
        "12/08/2017",
        "Solving environmental problems should be the responsibility of one international organisation rather than each national government. Do you agree or disagree?",
      ],
      [
        "19/08/2017",
        "Writing, reading and maths are the three recognized traditional subjects. Computer skill should also be the fourth largest branch. Do you agree or disagree?",
      ],
      [
        "26/08/2017",
        "In many countries, children are becoming overweight and unhealthy. Some people think that the government should take the responsibility. To what extent do you agree or disagree?",
      ],
      [
        "09/09/2017",
        "Anybody can use a mobile phone to answer work and personal calls at any time, seven days a week. Does this development have more positive or negative effects on individuals and society?",
      ],
      [
        "16/09/2017",
        "Students leave high school without learning the way how to manage their money. What are the reasons and solutions?",
      ],
      [
        "21/09/2017",
        "As life expectancy is increasing, people work after retirement with pay. Alternatively, some people start to work at a young age. Are these positive or negative impacts?",
      ],
      [
        "30/09/2017",
        "The best way to reduce youth crimes is to educate parents with parental skills. To what extent do you agree or disagree?",
      ],
      [
        "05/10/2017",
        "More and more people in the city live in small spaces and without outdoor space. Do you think it is a negative or positive development?",
      ],
      [
        "14/10/2017",
        "There have been many inventions in human history. Some people think the most important one is the internet. To what extent do you agree or disagree with this opinion?",
      ],
      [
        "21/10/2017",
        "Some people say that the increasing business and cultural contact between countries is a positive development, while others think that many countries will lose their national identities as a result. Discuss both views and give your own opinion.",
      ],
      [
        "28/10/2017",
        "Students learn far more from their teachers than from other sources (the Internet or television). To what extent do you agree or disagree?",
      ],
      [
        "02/11/2017",
        "Aging population is good for business, the economy and society. Others disagree. Discuss both views and give your opinion.",
      ],
      [
        "11/11/2017",
        "People in many countries are spending less time with their family. What are the reasons, and effects of this?",
      ],
      [
        "25/11/2017",
        "The news media have become too much influence in people's lives today and this is a negative development. To what extent do you agree or disagree?",
      ],
      [
        "02/12/2017",
        "Schools are no longer necessary because children can get so much information available through the internet, and they can study just as well at home. To what extent do you agree or disagree?",
      ],
      [
        "09/12/2017",
        "People think that children nowadays have more freedom. To what extent do you agree or disagree?",
      ],
      [
        "14/12/2017",
        "Some people think that children should start school at a very early age, but others believe that they should not go to school until they are older. Discuss both these views and give your opinion.",
      ],
      [
        "16/12/2017",
        "The users of social media, such as Facebook, Twitter, are replacing face-to-face contact in this century. Do you think the advantages of this outweigh the disadvantages?",
      ],
    ]),
    task2Lesson("2016", [
      [
        "09/01/2016",
        "It is more important for schoolchildren to learn about local history than world history. To what extent do you agree or disagree?",
      ],
      [
        "14/01/2016",
        "Many museums and historical sites are mainly visited by tourists but not local people. Why is this the case and what can be done to attract more local people to visit these places?",
      ],
      [
        "23/01/2016",
        "Nowadays, more and more people read news on the internet. However, newspapers remain the most important sources of news. Give your opinion based on your experience and give examples.",
      ],
      [
        "20/02/2016",
        "Some people believe the government should spend money on building train and subway lines to reduce traffic congestion. Others think that building more and wider roads is the better way. Discuss both views and give your opinion.",
      ],
      [
        "27/02/2016",
        "More and more young people from wealthy countries are spending a short time in communities in poorer nations doing unpaid work such as teaching or building houses. Why? Who benefits more from this, the community or these young people?",
      ],
      [
        "05/03/2016",
        "In recent years, the family structure has changed, as well as family roles. What types of changes are occuring? Do you think these changes are positive or negative?",
      ],
      [
        "07/05/2016",
        "- Task 2: Nowadays, most large companies operate multi-nationally. To what extent should those companies have responsibility towards local communities in which they operate?",
      ],
      [
        "12/03/2016",
        "- Task 2: Some people think that it is good for a country's culture to import foreign movies and TV programmes. Others think that it is better to produce them locally. Discuss both views and give your opinion.",
      ],
      [
        "19/03/2016",
        "People can buy cheaper products nowadays. Do the advantages outweigh the disadvantages?",
      ],
      [
        "02/04/2016",
        "It is impossible to help all people in the world, so governments should only focus on citizens of their own countries. To what extent do you agree or disagree?",
      ],
      [
        "16/04/2016",
        "In the future, it seems more difficult to live on Earth. Some people think more money should be spent on researching other planets to live, such as Mars. To what extent do you agree or disagree with this statement?",
      ],
      [
        "21/04/2016",
        "Nowadays, more and more older people who need employment compete with the younger people for the same jobs. What problems does this cause? What are the solutions?",
      ],
      [
        "19/05/2016",
        "It is observed that in many countries not enough students are choosing to study science subjects. What are the causes? What are the effects on society?",
      ],
      [
        "21/05/2016",
        "In developing countries, children in rural communities have limited access to education. Some people believe that the problem can be solved by providing more schools and teachers, while others think that the problem can be solved by providing computers and Internet access. Discuss both views and give your own opinion.",
      ],
      [
        "28/05/2016",
        "Nowadays, young people admire media and sports stars though they often do not set a good example. Do you think this is a positive or negative development?",
      ],
      [
        "04/06/2016",
        "It is suggested that everyone should have a car, a television and a fridge. Do the disadvantages of this development for society outweigh the advantages?",
      ],
      [
        "18/06/2016",
        "Cycling is more environmentally friendly than other forms of transport. Why is it not popular in many places? How can we increase its popularity?",
      ],
      [
        "25/06/2016",
        "Some people think it is more important for the government to spend public money on promoting a healthy lifestyle in order to prevent illnesses than to spend it on the treatment of people who are already ill. To what extent do you agree or disagree?",
      ],
      [
        "09/07/2016",
        "Studies suggested that nowadays children watch much more television than they did in the past and spend less time on active or creative things. What are the reasons? And what measures should be taken to encourage children to spend more time on active or creative activities?",
      ],
      [
        "14/07/2016",
        "Every day, millions of tons of food are wasted all over the world. Why do you think this is happening? How can we solve this problem?",
      ],
      [
        "16/07/2016",
        "In many countries, governments spend a large amount of money on improving Internet access. Why is it happening and do you think it is the most appropriate use of government money?",
      ],
      [
        "30/07/2016",
        "Many people say the gap between rich and poor people is wider, as rich people become richer and poor people grow poorer. What problems could this situation cause and what measures can be done to address those problems? 10.",
      ],
      [
        "04/08/2016",
        "In many countries, people now wear Western clothes (suits, jeans) rather than traditional clothing. Why? Is this a positive or negative development?",
      ],
      [
        "13/08/2016",
        "Not so many people use a bicycle although it has many benefits. Why? How can we encourage people to use bicycles as a main means of transport?",
      ],
      [
        "20/08/2016",
        "In some cities people are choosing cars instead of bicycles, while in other cities bikes are replacing cars. Why is this the case? Which trend do you think is better?",
      ],
      [
        "27/08/2016",
        "With the rapid advancement of communication technology, as can be seen in smartphones, tablets and other mobile devices, some people believe that the disadvantages of such development outweigh the advantages. To what extent do you agree or disagree?",
      ],
      [
        "10/09/2016",
        "Some people think that studying from the past teaches us nothing about today's life. Others argue that history is a valuable source of information. Discuss both views and give your opinion.",
      ],
      [
        "15/09/2016",
        "Research has shown that overeating is as harmful as smoking. Therefore, the advertising of certain food products should be banned in the same way as the advertising of cigarettes is in some countries. To what extent do you agree or disagree?",
      ],
      [
        "24/09/2016",
        "Fossil fuel is the main source of energy. In some countries, the use of alternative sources of energy is encouraged. To what extent do you think is it a positive or negative development?",
      ],
      [
        "08/10/2016",
        "Some people think that men and women have different qualities. Therefore, some certain jobs are more suitable for men and some jobs are more suitable for women. To what extent do you agree or disagree? 10.",
      ],
      [
        "22/10/2016",
        "Some people think that everyone has the right to have access to university education, and that government should make it free for all students no matter what financial background they are from. To what extent do you agree or disagree with this opinion?",
      ],
      [
        "29/10/2016",
        "In many countries, more and more people choose to buy imported food rather than food produced locally. Why do people buy imported food? What could be done to encourage people to buy local food?",
      ],
      [
        "19/11/2016",
        "Some people say that we do not need printed newspapers any more. To what extent do you agree or disagree with this opinion?",
      ],
      [
        "26/11/2016",
        "Advertisements are becoming more and more common in everyday life. Is it a positive or negative development?",
      ],
      [
        "10/12/2016",
        "More people than ever before are travelling to other countries now. Why? Is this a positive development or negative development?",
      ],
      [
        "15/12/2016",
        "To what extent crime is the product of human nature. Is it possible to stop it?",
      ],
      [
        "17/12/2016",
        "Some people say that young people learn useful skills by playing electronic and computer games. Others say that young people who play electronic and computer games are wasting their time. Discuss both views and give your opinion.",
      ],
    ]),
    task2Lesson("2015", [
      [
        "16/06/2015",
        "Nowadays, most large companies operate multi-nationally. To what extent should those companies have responsibility towards the local communities in which they operate?",
      ],
      [
        "10/01/2015",
        "Leaders and directors in an organisation are normally older people. Some people think younger leader would be better. Do you agree or disagree?",
      ],
      [
        "17/01/2015",
        "Some people think that there should be some strict controls about noise. Others think that they could just make as much noise as they want. Discuss both views and give your opinion.",
      ],
      [
        "29/01/2015",
        "It is now possible for scientists and tourists to travel to remote natural environment, such as the South pole. Do the advantages of this development outweigh the disadvantages?",
      ],
      [
        "31/01/2015",
        "Some people say that too much attention and too many resources are given to the protection of wild animals and birds. Do you agree or disagree about this opinion?",
      ],
      [
        "07/02/2015",
        "Many museums and historical sites are mainly visited by tourists but not local people. Why is this the case and what can be done to attract more local people to visit these places? 11.",
      ],
      [
        "12/02/2015",
        "Some people think that the best way to ensure road safety is to increase the minimum legal age for driving cars or riding motorbikes. To what extent do you agree or disagree?",
      ],
      [
        "28/02/2015",
        "Some students prefer to take a year off between school and university to work or to travel. Do the advantages of this outweigh the disadvantages?",
      ],
      [
        "14/03/2015",
        "Nowadays, many families have both parents working. Some working parents believe other family members like grandparents can take care of their children, while others think childcare centres provide the best care. Discuss both views and give your own opinion.",
      ],
      [
        "21/03/2015",
        "Some people think that famous people can help international aid organizations to draw attention to important problems. Others believe that the celebrities can make the problems seem less important. Discuss both views and give your opinion. 11)",
      ],
      [
        "28/03/2015",
        "Some people think that the increasing use of computers and mobile phones in communication has negative effects on young people's reading and writing skills. To what extent do you agree or disagree?",
      ],
      [
        "11/04/2015",
        "Nowadays, more and more older people who need employment compete with the younger people at the same jobs. What are the problems this causes? What are solutions?",
      ],
      [
        "18/04/2015",
        "Some people think that schools should reward students who show the best academic results, while others believe that it is more important to reward students who show improvements. Discuss both views and give your own opinion.",
      ],
      [
        "25/04/2015",
        "Young people who commit crimes should be treated in the same way as adults who commit crimes. To what extent do you agree or disagree?",
      ],
      [
        "09/05/2015",
        "Developments in technology have brought various environmental problems. Some believe that people need to live simpler lives to solve such problems. Others, however, believe technology is the way to solve these problems. Discuss both views and give your own opinion",
      ],
      [
        "16/05/2015",
        "Many people argue that in order to improve educational quality, high school students are encouraged to make comments on or even give criticism to their teachers. Others think it will lead to loss of respect and discipline in the classroom. Discuss both views and give your own opinion.",
      ],
      [
        "30/05/2015",
        "many people believe that international tourism is a bad thing for their country. What are the reasons? How can we change these negative attitudes?",
      ],
      [
        "06/06/2015",
        "Some people prefer to help or directly support the local community for people who need it. However, others prefer to give money to national or international charities, discuss both views and give your own opinion.",
      ],
      [
        "13/06/2015",
        "With many problems of transport and accommodation in cities, some governments are encouraging businesses to move to rural areas. Do you think the advantages of this outweigh the disadvantages?",
      ],
      [
        "18/06/2015",
        "In some countries, a high proportion of criminal acts are committed by teenagers. Why has this happened? What can be done to deal with this?",
      ],
      [
        "27/06/2015",
        "people today do not feel safe either at home or when they are out. What are the causes? What are the solutions?",
      ],
      [
        "04/07/2015",
        "Some people think that young people should be required to do unpaid work helping people in the community. Are the disadvantages of this requirement greater than the benefits for the community and individuals?",
      ],
      [
        "11/07/2015",
        "Advertising discourages people from being different individuals by making us want to be and to look the same. To what extent do you agree or disagree?",
      ],
      [
        "23/07/2015",
        "Some people say taxes should be spent on health care. Other people say that there are more important priorities for tax-payers' money. Discus both these views and give your own opinion",
      ],
      [
        "25/07/2015",
        "As well as making money, businesses should also have social responsibilities. Do you agree or disagree?",
      ],
      [
        "01/08/2015",
        "The world's natural resources are consumed at an ever-increasing rate. What are the dangers of this situation? What should we do?",
      ],
      [
        "08/08/2015",
        "Some people who have been in prison become good citizens later. Many think that having these people to give a talk to school students is the best way to tell them about the dangers of committing a crime.Do you agree or disagree?",
      ],
      [
        "13/08/2015",
        "international travel can make people prejudiced rather than broad minded. Why do people fail to benefit when they travel? What can we do to improve their understanding of the countries they visit?",
      ],
      [
        "29/08/2015",
        "Some people think that the government should give financial support to artists, musicians and poets. Others think that it is a waste of money. Discuss both views and give your opinion.",
      ],
      [
        "12/09/2015",
        "Fewer and fewer people walk on a daily basis. What are the reasons and how to encourage them to spend their time walking?",
      ],
      [
        "19/09/2015",
        "Everyone should become vegetarian because they do not need to eat meat to have a healthy diet. Do you agree or disagree?",
      ],
      [
        "26/09/2015",
        "Studies show that many criminals have a low level of education. For this reason, people believe that the best way to reduce crime is to educate people in prison so they can get a job when they leave prison. Do you agree or disagree?",
      ],
      [
        "08/10/2015",
        "In some countries, secondary schools aim to provide a general education across a range of subjects. In others, children focus on a narrow range of subjects related to a particular career. Which of these two systems is more appropriate in today's world?",
      ],
      [
        "24/10/2015",
        "Students today can easily access information online, so libraries are no longer necessary. Do you agree or disagree?",
      ],
      [
        "31/10/2015",
        "Scientists agree that people are damaging their health by eating too much junk food. Some people think that the answer to this problem is to educate people. Others think education will not work. Discuss both views and give your opinion.",
      ],
      [
        "07/11/2015",
        "Whether or not someone achieves their aims is mostly by a question of luck. To what extent do you agree or disagree?",
      ],
      [
        "14/11/2015",
        "The consumption of the world's resources is increasing at a dangerous rate. What are the causes and solutions?",
      ],
      [
        "21/11/2015",
        "Too much emphasis is placed on going to university for academic education. People should be encouraged to do vocational training, because there is a lack of qualified tradespeople such as electricians or plumbers. To what extent do you agree or disagree? 13)",
      ],
      [
        "03/12/2015",
        "The government and individuals are spending too much money on national celebrations like new year or festivals. Do you agree or disagree?",
      ],
      [
        "05/12/2015",
        "There is a general increase in anti-social behaviors and lack of respect for others. What are the causes and solutions?",
      ],
      [
        "19/12/2015",
        "Children are facing more pressure nowadays from academic, social and commercial perspectives. What are the causes of these pressures and what measures should be taken' to reduce' these pressures? 13.",
      ],
    ]),
    task2Lesson("2014", [
      [
        "18/01/2014",
        "Many students find it difficult to concentrate or pay attention at school. What are the reasons? What could be done?",
      ],
      [
        "25/01/2014",
        "International community must act immediately to ensure all nations reduce their consumption of fossil fuels e.g. gas and oil. To what extent do you agree or disagree?",
      ],
      [
        "15/02/2014",
        "Some people think success in life comes from hard work and determination. Others think money and appearance are more important. Discuss both sides and give your opinion?",
      ],
      [
        "22/02/2014",
        "Children's education is expensive. In some countries, the government pays some or all of the costs. Do the advantages outweigh its disadvantages?",
      ],
      [
        "01/03/2014",
        "Living in big cities is bad for people's health. To what extent do you agree or disagree with this opinion?",
      ],
      [
        "08/03/2014",
        "Some people say that all young people should have full-time education until they are 18 years old. To what extent do you agree or disagree with this opinion? 13)",
      ],
      [
        "15/03/2014",
        "It is important for all towns and cities to have large public spaces such as squares and parks. Do you agree or disagree with this statement?",
      ],
      [
        "05/04/2014",
        "An increasing number of people change their career and places of residence several times during their lifetime. Is this positive or negative development?",
      ],
      [
        "12/04/2014",
        "Some people think the main purpose of education is to make individuals useful to society; others say education helps them to achieve personal ambitions. Discuss both views and give your opinion.",
      ],
      [
        "24/04/2014",
        "An increasing number of advertisements on TV aim at children. What are the effects of television advertising? Should television advertising be controlled? 13.",
      ],
      [
        "10/05/2014",
        "Nowadays, as women and men have to work full time, household duties should be equally divided. Do you agree or disagree?",
      ],
      [
        "17/05/2014",
        "Some children can learn more efficiently by watching TV. Therefore, children should watch TV regularly both in school and at home. Do you agree or disagree?.",
      ],
      [
        "24/05/2014",
        "Many young people who leave school hold a negative attitude towards learning. Why does this happen? What are the solutions?",
      ],
      [
        "07/06/2014",
        "Some people believe that if the police force carries guns, this encourages a higher level of violence in society. To what extent do you agree or disagree with this opinion?",
      ],
      [
        "28/06/2014",
        "With the increasing demand for energy sources such as oil and gas, should people be looking for sources of oil and gas in remote and untouched places? Do the advantages of this outweigh the disadvantages of damaging such areas?",
      ],
      [
        "10/07/2014",
        "Some countries achieve success in international sports by building specialized facilities to train top athletes, instead of providing sports facilities that everyone can use. Do you think this is positive or negative development?",
      ],
      [
        "19/07/2014",
        "Some people think that the government has the duty to ensure its citizens have a healthy diet, while others argue it is the responsibility of each individual. Discuss both views and give your opinion?",
      ],
      [
        "26/07/2014",
        "Some people think that environmental problems are too big for individuals to solve. Others believe individuals can also do some things to solve these problems. Discuss both views and give your own opinion?",
      ],
      [
        "02/08/2014",
        "In many parts of the world, children and teenagers are committing more crimes. Why is this happening? How should they be punished?",
      ],
      [
        "09/08/2014",
        "Some people think that governments should ban dangerous sports, while others think people should have freedom to do any sports or activity. Discuss both views and give your own opinion",
      ],
      [
        "16/08/2014",
        "In some countries, governments are encouraging industries and businesses to move out of the cities and into regional areas. Do you think the advantages outweigh the disadvantages?",
      ],
      [
        "06/09/2014",
        "As major cities in the world are growing today, so do their problems. What are problems for young people who are living in the cities as the result of continued growth? How problems might be solved?",
      ],
      [
        "20/09/2014",
        "Some people think that introducing new technology can improve people's quality of life in developing countries. However, others believe that free education should be offered. Discuss both views and give your opinion.?",
      ],
      [
        "27/09/2014",
        "In recent years, more and more people tend to live individually. What are the causes of this trend? Does this have a positive or negative effect on society?",
      ],
      [
        "02/10/2014",
        "Government funding in university should only be used to provide scholarship for the best students. All other funding can be found from student fees and private organizations. To what extent do you agree or disagree?",
      ],
      [
        "11/10/2014",
        "Today more and more people are using mobile phones and computers. Thus, the communication ability is losing. To what extent do you agree or disagree?",
      ],
      [
        "18/10/2014",
        "Some people think that it is not necessary to go to other countries to study other cultures. We can learn from books, films and the internet. Do you agree or disagree?",
      ],
      [
        "25/10/2014",
        "Some people think that job satisfaction is more important while other people think that a stable job is more important. Discuss both views and give your opinion.",
      ],
      [
        "01/11/2014",
        "It is better for people to be unemployed than people to be employed but they do not enjoy the job. Do you agree or disagree?",
      ],
      [
        "08/11/2014",
        "Some people believe that crime is a result of social problems and poverty, others think that crime is a result of a bad person's nature. Discuss and give your opinion?",
      ],
      [
        "22/11/2014",
        "In some countries, shopping online is replacing shopping at stores. Do you think it is a positive or negative development?",
      ],
      [
        "06/12/2014",
        "Some people think that it is best to live in a horizontal city while others think of a vertical city. Discuss both views and give your opinion.",
      ],
    ]),
    task2Lesson("2013", [
      [
        "04/11/2201",
        "It is difficult for people in the city to get enough physical exercise. What are the causes and solutions?",
      ],
      [
        "23/23",
        "Nowadays, not enough students choose science subjects in university in many countries. What are the reasons for this problem? What are the effects on the society?",
      ],
      [
        "14/03/2013",
        "When designing a building, the functionality is more important than the outward appearance. Do you agree or disagree with this idea?",
      ],
      [
        "18/4",
        "Nowadays animal experiments are widely used to develop new medicines and to test the safety of other products. Some people argue that these experiments should be banned because it is morally wrong to cause animals to suffer, while others are in favor of them because of their benefits to humanity. Discuss both views and give your own opinion",
      ],
      [
        "6/6",
        "Governments should not have to provide care or financial support for elderly people because it is the responsibility of each person to prepare for retirement and support him or herself. To what extent do you agree or disagree with this opinion?",
      ],
      [
        "22/6",
        "Tourism is an excellent way to develop a country, but it can also cause harm. How can countries ensure that tourism benefits the development?",
      ],
      [
        "29/8",
        "Scientists believe that computers will become more intelligent than human beings. Some people find it is a positive trend while others think it is a negative development. Discuss both points and give your own opinion. 15,",
      ],
      [
        "12/0",
        "Economic progress is one way to measure a country's success. Some people believe that there are other factors that should be considered when measuring the success of a country. What are the other factors? Do you think there is a factor that is more important than the others?",
      ],
      [
        "06/10/2013",
        "A rise in the standard of living in a country often only seems to benefit cities rather than rural areas. What problems might these differences cause? How might these problems be reduced?",
      ],
      [
        "30/11/2013",
        "More and more people want to own famous brands of cars, clothes and other items. What are the reasons for this? Is this a negative or positive trend?",
      ],
      [
        "07/02/2013",
        "In recent years, tourists have paid attention to preserving both the culture and environment of the places they visit. However, some people think that it is impossible to be a responsible tourist. To what extent do you agree or disagree with this opinion?",
      ],
    ]),
  ],
};
