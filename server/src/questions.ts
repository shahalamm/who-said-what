export type Intensity = "mild" | "spicy";

/** Who a question is mainly about. "group" questions name nobody. */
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
 * start an argument. Every question asks for an opinion, a reason or a choice,
 * so the answers are distinctive enough to be guessable.
 *
 * To play with a different group, rewrite this file: nothing else depends on
 * the names.
 */
export const QUESTIONS: Question[] = [
  // ---------------------------------------------------------------- mild ----
  { id: "m01", intensity: "mild", subject: "gargi", text: "Gargi has been to 15 countries. Which one was the real mission, and what was she actually doing there?" },
  { id: "m02", intensity: "mild", subject: "gargi", text: "Gargi has never once joined us for lunch. What is she really doing in that hour?" },
  { id: "m03", intensity: "mild", subject: "shubhika", text: "Which of Shubhika's bakes would you pay real money for, and which one should never leave her kitchen?" },
  { id: "m04", intensity: "mild", subject: "shubhika", text: "Shubhika opens a bakery tomorrow. What is the one signature item, and what is it called?" },
  { id: "m05", intensity: "mild", subject: "subhadev", text: "Subhadev is going into construction. What does he build first, and who from this group does he hire?" },
  { id: "m06", intensity: "mild", subject: "subhadev", text: "Subhadev always tells the truth. What is the one question you would never dare ask him?" },
  { id: "m07", intensity: "mild", subject: "shah", text: "Shah is the quietest one in the room. What is he actually thinking while the rest of us talk?" },
  { id: "m08", intensity: "mild", subject: "shah", text: "Shah is a middle child. What is the most middle-child thing he does without realising it?" },
  { id: "m09", intensity: "mild", subject: "group", text: "Two new fathers here: Subhadev and Shah. Whose kid grows up more disciplined, and why?" },
  { id: "m10", intensity: "mild", subject: "anubha", text: "Anubha already answers to three names. What should the fourth nickname be, and what earns it?" },
  { id: "m11", intensity: "mild", subject: "aparna", text: "Aparna is getting married. Whose speech is most likely to ruin the wedding, and what do they say?" },
  { id: "m12", intensity: "mild", subject: "aparna", text: "Aparna swears blush pink suits her best. Which colour should someone in this group be banned from wearing?" },
  { id: "m13", intensity: "mild", subject: "junaid", text: "Junaid replies to messages at hours no human should be awake. What is he doing at 2am that he calls work?" },
  { id: "m14", intensity: "mild", subject: "akansha", text: "Is there any meal where paneer is genuinely the wrong answer? Convince Akansha." },
  { id: "m15", intensity: "mild", subject: "akansha", text: "Karthik is Akansha's favourite manager. What does he do that the rest of us should steal?" },
  { id: "m16", intensity: "mild", subject: "akansha", text: "Akansha is the strictest person here. Which of her rules would you actually adopt for yourself?" },
  { id: "m17", intensity: "mild", subject: "group", text: "This group is stuck in an airport for twelve hours. Who cracks first, and what do they do?" },
  { id: "m18", intensity: "mild", subject: "group", text: "Who here would last longest without their phone, and who folds within the hour?" },
  { id: "m19", intensity: "mild", subject: "group", text: "One person here is secretly the most dramatic. Name them and the moment that proves it." },
  { id: "m20", intensity: "mild", subject: "group", text: "We can send one person to negotiate a raise for all of us. Who goes, and what do they open with?" },
  { id: "m21", intensity: "mild", subject: "group", text: "Which two people here would be a disaster as flatmates, and what is the very first fight about?" },
  { id: "m22", intensity: "mild", subject: "group", text: "Who would plan the best trip for this group, and who should never be allowed near the planning?" },
  { id: "m23", intensity: "mild", subject: "group", text: "This group starts a business tomorrow. What is it, and who gets fired first?" },
  { id: "m24", intensity: "mild", subject: "group", text: "Whose desk would tell you the most about them if you turned up unannounced? What would you find?" },

  // --------------------------------------------------------------- spicy ----
  { id: "s01", intensity: "spicy", subject: "gargi", text: "Gargi never tells a full story. What is the biggest thing she has left out, and why is she leaving it out?" },
  { id: "s02", intensity: "spicy", subject: "gargi", text: "Gargi has a stake in half the businesses we know about. Where is that money really coming from?" },
  { id: "s03", intensity: "spicy", subject: "gargi", text: "If Gargi really is a secret agent, who here is her handler and who is being watched?" },
  { id: "s04", intensity: "spicy", subject: "shubhika", text: "Who in this group gives the worst dating advice, and what exactly did they say?" },
  { id: "s05", intensity: "spicy", subject: "shubhika", text: "You are setting Shubhika up with someone you know. What do you have to warn them about first?" },
  { id: "s06", intensity: "spicy", subject: "subhadev", text: "Subhadev calls himself a true feminist. What does he genuinely get right, and where is his blind spot?" },
  { id: "s07", intensity: "spicy", subject: "group", text: "Who here talks loudest about their principles and acts on them the least?" },
  { id: "s08", intensity: "spicy", subject: "shah", text: "Shah is the kindest person here. Is kindness ever a liability at work? Where should he draw the line?" },
  { id: "s09", intensity: "spicy", subject: "shah", text: "Who takes the most advantage of Shah being nice, and how do they do it?" },
  { id: "s10", intensity: "spicy", subject: "anubha", text: "Anubha will argue for capitalism at any opportunity. What is the strongest argument against her that she refuses to hear?" },
  { id: "s11", intensity: "spicy", subject: "anubha", text: "Should politics ever come up in this group's chat? What happened the last time it did?" },
  { id: "s12", intensity: "spicy", subject: "group", text: "Who here changes their opinion depending on who is in the room?" },
  { id: "s13", intensity: "spicy", subject: "aparna", text: "Aparna should have Shah over in Kerala. Who would be the worst houseguest of this lot, and what do they break?" },
  { id: "s14", intensity: "spicy", subject: "aparna", text: "Who is most likely to be quietly left off a wedding invite list, and would they have deserved it?" },
  { id: "s15", intensity: "spicy", subject: "junaid", text: "Junaid is blunt to the point of damage. Is that honesty or just rudeness? Where is the line?" },
  { id: "s16", intensity: "spicy", subject: "junaid", text: "Would you work for Junaid for double the money? What is your one condition?" },
  { id: "s17", intensity: "spicy", subject: "group", text: "Who here needs to be told to log off and go home, and what would it actually take?" },
  { id: "s18", intensity: "spicy", subject: "akansha", text: "Is strict management better than friendly management? Defend your answer using someone in this room." },
  { id: "s19", intensity: "spicy", subject: "group", text: "The group must pick one person here as everyone's manager. Who is it, and who refuses to report to them?" },
  { id: "s20", intensity: "spicy", subject: "group", text: "Who here would you trust with a real secret, and who would you never tell anything?" },
  { id: "s21", intensity: "spicy", subject: "group", text: "Who is most likely to leave this group chat first, and what finally pushes them?" },
  { id: "s22", intensity: "spicy", subject: "group", text: "Who is most different from the version of themselves they present at work?" },
  { id: "s23", intensity: "spicy", subject: "group", text: "We vote one person off the next group holiday. Who goes, and what is the official reason we give them?" },
  { id: "s24", intensity: "spicy", subject: "group", text: "Who here owes someone in this group a proper apology, and what is it for?" },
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
