export type Intensity = "mild" | "spicy";

export type Category =
  | "friendships"
  | "dating"
  | "money"
  | "work"
  | "social-media"
  | "everyday";

export interface Question {
  id: string;
  text: string;
  intensity: Intensity;
  category: Category;
}

/**
 * Seed question bank.
 *
 * Every question asks for an opinion or a reason, so answers are more
 * interesting than "yes" / "no". Deliberately divisive, but none of them ask
 * anyone to disclose trauma, private information, or intimate experiences --
 * they are about etiquette, judgement and taste.
 */
export const QUESTIONS: Question[] = [
  // ---------------------------------------------------------------- mild ----
  { id: "m01", intensity: "mild", category: "money", text: "A friend forgets their wallet at dinner for the third time this year. How do you handle the bill tonight?" },
  { id: "m02", intensity: "mild", category: "everyday", text: "What is the most overrated food that everyone pretends to love, and what gives it away?" },
  { id: "m03", intensity: "mild", category: "social-media", text: "How many posts about the same holiday is too many? Defend your number." },
  { id: "m04", intensity: "mild", category: "friendships", text: "A friend is twenty-five minutes late every single time you meet. What do you start doing about it?" },
  { id: "m05", intensity: "mild", category: "everyday", text: "Window seat or aisle seat, and what is the real argument for yours?" },
  { id: "m06", intensity: "mild", category: "work", text: "Camera on or camera off as the default in meetings? Make the case." },
  { id: "m07", intensity: "mild", category: "money", text: "A big group restaurant bill: split evenly or pay for what you ordered? Why that way?" },
  { id: "m08", intensity: "mild", category: "social-media", text: "Is it fine to unfollow a close friend purely because their posting irritates you? Explain yourself." },
  { id: "m09", intensity: "mild", category: "everyday", text: "Which household chore is everyone doing wrong, and what is the correct way?" },
  { id: "m10", intensity: "mild", category: "friendships", text: "How long can a friend keep something they borrowed before it is simply theirs now?" },
  { id: "m11", intensity: "mild", category: "work", text: "Name a meeting that should always have been a message. Why does it keep surviving?" },
  { id: "m12", intensity: "mild", category: "everyday", text: "Which rule of public transport etiquette do people break constantly, and what should happen to them?" },
  { id: "m13", intensity: "mild", category: "money", text: "Is tipping for counter service reasonable? What is your actual rule?" },
  { id: "m14", intensity: "mild", category: "social-media", text: "You look great in a group photo and everyone else looks terrible. Post it or not? Why?" },
  { id: "m15", intensity: "mild", category: "work", text: "Someone keeps presenting shared work as their own in standup. What is your move?" },
  { id: "m16", intensity: "mild", category: "everyday", text: "What is the pettiest thing you would genuinely end a road trip over?" },
  { id: "m17", intensity: "mild", category: "friendships", text: "What makes a group chat worth muting forever, and what do you say when someone notices?" },
  { id: "m18", intensity: "mild", category: "everyday", text: "Which widely loved film is actually bad? What is your evidence?" },
  { id: "m19", intensity: "mild", category: "money", text: "A friend requests four pounds for a coffee they bought you last week. Reasonable or absurd, and why?" },
  { id: "m20", intensity: "mild", category: "work", text: "Should your work calendar say what the meeting is really about? Where is the line?" },
  { id: "m21", intensity: "mild", category: "social-media", text: "What is a fair reply time for a text from a close friend, and what officially counts as ignoring them?" },
  { id: "m22", intensity: "mild", category: "everyday", text: "Which life hack does everyone repeat that plainly does not work?" },
  { id: "m23", intensity: "mild", category: "friendships", text: "Nobody in the group plans anything. Whose job is it now, and how did they get it?" },
  { id: "m24", intensity: "mild", category: "work", text: "Is it acceptable to decline a meeting with no reason given? Defend your answer." },
  { id: "m25", intensity: "mild", category: "everyday", text: "One small thing about your town should be changed immediately. Why that one?" },
  { id: "m26", intensity: "mild", category: "social-media", text: "Would you tell a friend their post was embarrassing, or let it stay up? What decides it?" },

  // --------------------------------------------------------------- spicy ----
  { id: "s01", intensity: "spicy", category: "money", text: "Two people in the group earn triple what everyone else does. How should a group holiday actually be paid for?" },
  { id: "s02", intensity: "spicy", category: "dating", text: "A friend starts dating someone you used to date. What were they obliged to tell you first?" },
  { id: "s03", intensity: "spicy", category: "friendships", text: "Your friend's partner is openly rude to them in front of everyone. Do you say something, and to whom?" },
  { id: "s04", intensity: "spicy", category: "money", text: "A friend owes you a serious amount and keeps posting expensive nights out. What do you do about it?" },
  { id: "s05", intensity: "spicy", category: "work", text: "You discover a teammate is paid far more for the same job. What is your next move?" },
  { id: "s06", intensity: "spicy", category: "dating", text: "Reading someone's whole social media before a first date: research or surveillance? Where is your line?" },
  { id: "s07", intensity: "spicy", category: "friendships", text: "A friend asks you to back up a lie to their partner about where they were. What is your answer?" },
  { id: "s08", intensity: "spicy", category: "money", text: "Should a wedding gift scale with how expensive the wedding was? Explain the logic." },
  { id: "s09", intensity: "spicy", category: "work", text: "Is it acceptable to interview elsewhere while your team is mid-crisis? Why?" },
  { id: "s10", intensity: "spicy", category: "social-media", text: "A friend posts an opinion you find indefensible. Engage, mute, or unfollow -- and why that one?" },
  { id: "s11", intensity: "spicy", category: "dating", text: "Who should pay on a first date, and what does the answer actually signal?" },
  { id: "s12", intensity: "spicy", category: "friendships", text: "A friend cancels last minute every time. How many times before you stop inviting them, and what do you tell them?" },
  { id: "s13", intensity: "spicy", category: "money", text: "Is it fair to expect family to lend you money interest-free? Make the case." },
  { id: "s14", intensity: "spicy", category: "work", text: "Would you report a colleague for padding expenses? What amount changes your answer?" },
  { id: "s15", intensity: "spicy", category: "dating", text: "How far into dating someone is it fine to still be on the apps? Justify your number." },
  { id: "s16", intensity: "spicy", category: "social-media", text: "Is it alright to post a photo of someone else's child without asking them? Why?" },
  { id: "s17", intensity: "spicy", category: "friendships", text: "Your friend's new business is a bad idea and they want your money. What do you actually say?" },
  { id: "s18", intensity: "spicy", category: "money", text: "Should whoever earns the most always pick the restaurant? Why or why not?" },
  { id: "s19", intensity: "spicy", category: "work", text: "Is doing the bare minimum a reasonable answer to a bad manager, or a cop-out? Defend it." },
  { id: "s20", intensity: "spicy", category: "dating", text: "Should couples share phone passwords? What is the real reason behind your answer?" },
  { id: "s21", intensity: "spicy", category: "friendships", text: "One friend always turns up to dinners empty-handed. Do you raise it or absorb it forever?" },
  { id: "s22", intensity: "spicy", category: "social-media", text: "Is screenshotting a private message to show someone else ever justified? When exactly?" },
  { id: "s23", intensity: "spicy", category: "work", text: "Your manager takes credit for your idea in front of leadership. What do you do in the room?" },
  { id: "s24", intensity: "spicy", category: "money", text: "Should an inheritance be split equally between siblings regardless of who did the caring? Why?" },
  { id: "s25", intensity: "spicy", category: "dating", text: "Name a real dealbreaker that people pretend is shallow. Defend it." },
  { id: "s26", intensity: "spicy", category: "friendships", text: "Who gets to decide a friendship is over: the one who walks away or the one who stays?" },
  { id: "s27", intensity: "spicy", category: "social-media", text: "Should there be a rule about posting someone's news before they have told their own people? What is it?" },
  { id: "s28", intensity: "spicy", category: "everyday", text: "Is it ever right to recline your seat fully on a short flight? Make your case." },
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
