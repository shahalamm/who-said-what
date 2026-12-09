export type Intensity = "mild" | "spicy";

/** Who a question is mainly about. "group" questions make you name someone. */
export type Subject =
  | "gargi"
  | "shubhika"
  | "subhadev"
  | "shah"
  | "anubha"
  | "aparna"
  | "junaid"
  | "akansha"
  | "group";

export interface Question {
  id: string;
  text: string;
  intensity: Intensity;
  subject: Subject;
}

/**
 * Question bank written for one specific group of friends.
 *
 * Mild questions are affectionate teasing. Spicy ones are pointed enough to
 * start an argument. Nearly every question names somebody, or forces you to
 * name somebody in the answer -- generic opinion questions do not produce
 * guessable answers.
 *
 * To play with a different group, rewrite this file: nothing else depends on
 * the names.
 */
export const QUESTIONS: Question[] = [
  // ---------------------------------------------------------------- mild ----
  { id: "m01", intensity: "mild", subject: "gargi", text: "Gargi has been to 15 countries. Which one was the real mission, and what was she actually doing there?" },
  { id: "m02", intensity: "mild", subject: "gargi", text: "Gargi has never once joined us for lunch. What is she really doing in that hour?" },
  { id: "m03", intensity: "mild", subject: "gargi", text: "Gargi has a stake in businesses nobody has heard of. Which business does she secretly own, and how did we not notice?" },
  { id: "m04", intensity: "mild", subject: "shubhika", text: "Which of Shubhika's bakes would you pay real money for, and which one should never leave her kitchen?" },
  { id: "m05", intensity: "mild", subject: "shubhika", text: "Shubhika opens a bakery tomorrow. What is the signature item, and what is it called?" },
  { id: "m06", intensity: "mild", subject: "shubhika", text: "What is the single most Shubhika thing Shubhika does, and how long before someone says something?" },
  { id: "m07", intensity: "mild", subject: "subhadev", text: "Subhadev is going into construction. What does he build first, and who from this group does he hire?" },
  { id: "m08", intensity: "mild", subject: "subhadev", text: "Subhadev never misses a workout. What does he claim his routine is, and what is it actually?" },
  { id: "m09", intensity: "mild", subject: "subhadev", text: "Subhadev always tells the truth. What is the one question nobody here should ever ask him?" },
  { id: "m10", intensity: "mild", subject: "shah", text: "Shah is the quietest one in the room. What is he actually thinking while the rest of us talk?" },
  { id: "m11", intensity: "mild", subject: "shah", text: "Shah is a middle child. What is the most middle-child thing he does without realising it?" },
  { id: "m12", intensity: "mild", subject: "group", text: "Subhadev and Shah are both new fathers. Whose kid grows up more disciplined, and whose gets away with everything?" },
  { id: "m13", intensity: "mild", subject: "anubha", text: "Anubha already answers to apsara, Anubhav and Jain. What is the fourth nickname, and what earns it?" },
  { id: "m14", intensity: "mild", subject: "anubha", text: "Who started calling Anubha apsara, and why has it stuck this long?" },
  { id: "m15", intensity: "mild", subject: "aparna", text: "Aparna is getting married. Whose speech is most likely to ruin it, and what exactly do they say?" },
  { id: "m16", intensity: "mild", subject: "aparna", text: "Aparna swears blush pink suits her best. Which colour should someone here be banned from wearing, and who?" },
  { id: "m17", intensity: "mild", subject: "junaid", text: "Junaid replies to messages at hours no human should be awake. What is he doing at 2am that he calls work?" },
  { id: "m18", intensity: "mild", subject: "junaid", text: "Junaid is forced to take a week off with no laptop. What does he do on day two?" },
  { id: "m19", intensity: "mild", subject: "akansha", text: "Is there any meal where paneer is genuinely the wrong answer? Convince Akansha." },
  { id: "m20", intensity: "mild", subject: "akansha", text: "Karthik is Akansha's favourite manager. What does he do that the rest of us should steal?" },
  { id: "m21", intensity: "mild", subject: "akansha", text: "Akansha is the strictest person here. Which of her rules would you actually adopt for yourself?" },
  { id: "m22", intensity: "mild", subject: "group", text: "Gargi or Junaid: who is harder to get a straight answer out of, and what does asking them feel like?" },
  { id: "m23", intensity: "mild", subject: "group", text: "Shah or Akansha as your next-door neighbour. Who do you pick, and what is the deciding factor?" },
  { id: "m24", intensity: "mild", subject: "group", text: "This group is stuck in an airport for twelve hours. Who cracks first, and what do they do?" },

  // --------------------------------------------------------------- spicy ----
  { id: "s01", intensity: "spicy", subject: "gargi", text: "Gargi never tells a full story. What is the biggest thing she has left out, and why is she leaving it out?" },
  { id: "s02", intensity: "spicy", subject: "gargi", text: "Gargi has serious money and no explanation. Where is it really coming from?" },
  { id: "s03", intensity: "spicy", subject: "gargi", text: "If Gargi really is a secret agent, who here is her handler and who is being watched?" },
  { id: "s04", intensity: "spicy", subject: "gargi", text: "Gargi skips every lunch. Is she avoiding one specific person in this group? Who, and why?" },
  { id: "s05", intensity: "spicy", subject: "shubhika", text: "You are setting Shubhika up with someone you know. What do you have to warn them about first?" },
  { id: "s06", intensity: "spicy", subject: "shubhika", text: "Who in this group gives Shubhika the worst advice about finding someone, and what exactly did they say?" },
  { id: "s07", intensity: "spicy", subject: "subhadev", text: "Subhadev has a talent for starting fights between friends. What is the worst one he started, and who ended up paying for it?" },
  { id: "s08", intensity: "spicy", subject: "subhadev", text: "When Subhadev stirs something up, is he doing it on purpose or does he genuinely not notice? Back your answer." },
  { id: "s09", intensity: "spicy", subject: "subhadev", text: "Two people here fall out. Whose side does Subhadev take, and what does that say about him?" },
  { id: "s10", intensity: "spicy", subject: "subhadev", text: "Subhadev always tells the truth and he starts fights. Which of those two causes more damage in this group?" },
  { id: "s11", intensity: "spicy", subject: "shah", text: "Who takes the most advantage of Shah being kind, and how exactly do they do it?" },
  { id: "s12", intensity: "spicy", subject: "shah", text: "Shah needs to say no to someone in this group. Who should he start with, and what should he say?" },
  { id: "s13", intensity: "spicy", subject: "anubha", text: "Anubha will argue for capitalism at any opportunity. What is the strongest argument against her that she refuses to hear?" },
  { id: "s14", intensity: "spicy", subject: "anubha", text: "Should politics ever come up in this group's chat? What happened the last time it did?" },
  { id: "s15", intensity: "spicy", subject: "anubha", text: "What does Anubha defend in public that absolutely nobody else here would? Would you defend her for it?" },
  { id: "s16", intensity: "spicy", subject: "aparna", text: "Who is most likely to be quietly left off Aparna's invite list, and would they have deserved it?" },
  { id: "s17", intensity: "spicy", subject: "aparna", text: "Aparna has us all over in Kerala. Who is the worst houseguest of this lot, and what do they break?" },
  { id: "s18", intensity: "spicy", subject: "junaid", text: "Junaid is blunt to the point of damage. Is that honesty or just rudeness? Where exactly is the line?" },
  { id: "s19", intensity: "spicy", subject: "junaid", text: "Would you work for Junaid for double the money? What is your one condition?" },
  { id: "s20", intensity: "spicy", subject: "junaid", text: "Who here would last a full week reporting to Junaid, and who quits by Wednesday?" },
  { id: "s21", intensity: "spicy", subject: "akansha", text: "If Akansha had to fire one person in this group tomorrow, who goes and would she be right?" },
  { id: "s22", intensity: "spicy", subject: "akansha", text: "Strict management or friendly management? Defend your answer using someone in this room by name." },
  { id: "s23", intensity: "spicy", subject: "group", text: "The group must pick one person here as everyone's manager. Who is it, and who flatly refuses to report to them?" },

  // --- survival, betrayal and voting people off -----------------------------
  { id: "s24", intensity: "spicy", subject: "group", text: "Survival game. One person gets voted off tonight. Who is it, and what reason do you give them to their face?" },
  { id: "s25", intensity: "spicy", subject: "group", text: "Zombie apocalypse. You can take exactly two people from this group. Who comes, and who do you leave at the door?" },
  { id: "s26", intensity: "spicy", subject: "group", text: "The raft holds four and there are more of us than that. Who gets voted off the raft, and who argues hardest to keep them?" },
  { id: "s27", intensity: "spicy", subject: "group", text: "Someone in this group betrays the rest the moment it actually costs them something. Who, and what is the price?" },
  { id: "s28", intensity: "spicy", subject: "group", text: "Last one standing wins. Who takes the whole thing, and who is out in the first five minutes?" },
  { id: "s29", intensity: "spicy", subject: "group", text: "One parachute, and you are holding it. Who do you hand it to, and who never forgives you for it?" },
  { id: "s30", intensity: "spicy", subject: "group", text: "The whole group is questioned separately. Who cracks first, and who would never say a word?" },
  { id: "s31", intensity: "spicy", subject: "group", text: "You are in real trouble and can call one person here. Who do you call, and who would report you instead?" },
  { id: "s32", intensity: "spicy", subject: "group", text: "You can permanently remove one person from every future group plan. Who causes the least damage by leaving?" },

  // --- the rest -------------------------------------------------------------
  { id: "s33", intensity: "spicy", subject: "group", text: "Who here would you trust with a real secret, and who would you never tell anything?" },
  { id: "s34", intensity: "spicy", subject: "group", text: "Who is most different from the version of themselves they present at work?" },
  { id: "s35", intensity: "spicy", subject: "group", text: "Who here owes someone in this group a proper apology, and what is it for?" },
  { id: "s36", intensity: "spicy", subject: "group", text: "Who is most likely to leave this group chat first, and what finally pushes them?" },
];

const BY_INTENSITY: Record<Intensity, Question[]> = {
  mild: QUESTIONS.filter((q) => q.intensity === "mild"),
  spicy: QUESTIONS.filter((q) => q.intensity === "spicy"),
};

/**
 * Pick a question of the requested intensity that has not been used in this
 * game. Falls back to the other intensity, then to reusing the bank, so a long
 * game can never deadlock for want of questions.
 */
export function pickQuestion(intensity: Intensity, usedIds: Set<string>): Question {
  const preferred = BY_INTENSITY[intensity].filter((q) => !usedIds.has(q.id));
  if (preferred.length > 0) return randomOf(preferred);

  const anyUnused = QUESTIONS.filter((q) => !usedIds.has(q.id));
  if (anyUnused.length > 0) return randomOf(anyUnused);

  return randomOf(BY_INTENSITY[intensity].length ? BY_INTENSITY[intensity] : QUESTIONS);
}

function randomOf<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

export const QUESTION_COUNT = QUESTIONS.length;
