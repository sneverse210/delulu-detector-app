export interface RealityCheckQuestion {
  readonly id: string;
  readonly question: string;
  readonly groundedAnswer: string;
  readonly dodgingAnswer: string;
}

export const REALITY_CHECK_QUESTIONS: readonly RealityCheckQuestion[] = [
  {
    id: 'rc-others',
    question: 'Do they act like this with literally everyone else too?',
    groundedAnswer: 'Honestly, yes — they are just friendly.',
    dodgingAnswer: "It's complicated, ours feels different...",
  },
  {
    id: 'rc-dry-text',
    question: 'If you stopped texting first for 3 days, would they message you?',
    groundedAnswer: 'Probably not, I always start the chat.',
    dodgingAnswer: 'They are just super busy this month!',
  },
  {
    id: 'rc-ask-out',
    question: 'Have they actually made concrete plans to hang out one-on-one?',
    groundedAnswer: 'No, not yet — only vague hints.',
    dodgingAnswer: 'We are basically building up to it...',
  },
  {
    id: 'rc-mixed-signals',
    question: 'When your best friend reads their texts, what do they say?',
    groundedAnswer: 'They told me to touch grass.',
    dodgingAnswer: 'My friend just does not know the backstory!',
  },
  {
    id: 'rc-wait-time',
    question: 'Did they take 11 hours to reply with a 3-word message?',
    groundedAnswer: 'Yes, and I still smiled.',
    dodgingAnswer: 'Good things take time to craft...',
  },
  {
    id: 'rc-delulu-swap',
    question: 'If a stranger told you this same story, would you call it a sign?',
    groundedAnswer: 'Definitely not, I would laugh.',
    dodgingAnswer: 'You just had to be there in person.',
  },
  {
    id: 'rc-breadcrumbing',
    question: 'Are you reading more into emojis than their actual words?',
    groundedAnswer: 'Yes, guilty as charged.',
    dodgingAnswer: 'Emojis carry deeper subtext, okay?',
  },
  {
    id: 'rc-direct-word',
    question: 'Have they said anything romantic without needing a decoder ring?',
    groundedAnswer: 'No, zero clear romantic words.',
    dodgingAnswer: 'Some people show feelings subtly...',
  },
  {
    id: 'rc-schedule',
    question: 'Do you rearrange your day around when they might be online?',
    groundedAnswer: 'Okay yeah, maybe a little.',
    dodgingAnswer: 'Our schedules just magically align!',
  },
  {
    id: 'rc-group-hang',
    question: 'Have your only hangouts been in group settings so far?',
    groundedAnswer: 'Yes, strictly group chats and group hangs.',
    dodgingAnswer: 'Groups are just the prequel era!',
  },
  {
    id: 'rc-social-overthink',
    question: 'Did you check who else liked their post before deciding yours mattered?',
    groundedAnswer: 'Yes, I did full forensic research.',
    dodgingAnswer: 'Context is important for science!',
  },
  {
    id: 'rc-future-plot',
    question: 'Have you already imagined introducing them to your friends?',
    groundedAnswer: 'Yes, I need to calm down.',
    dodgingAnswer: 'It is just proactive planning!',
  },
] as const;

const FALLBACK_REALITY_CHECK: RealityCheckQuestion = {
  id: 'rc-others',
  question: 'Do they act like this with literally everyone else too?',
  groundedAnswer: 'Honestly, yes — they are just friendly.',
  dodgingAnswer: "It's complicated, ours feels different...",
};

export function pickRealityCheckQuestion(
  usedIds: readonly string[],
  rng: () => number = Math.random,
): RealityCheckQuestion {
  const available = REALITY_CHECK_QUESTIONS.filter((item) => !usedIds.includes(item.id));
  const pool = available.length > 0 ? available : REALITY_CHECK_QUESTIONS;
  const index = Math.floor(rng() * pool.length);
  const safeIndex = Math.min(Math.max(index, 0), pool.length - 1);
  return pool[safeIndex] ?? REALITY_CHECK_QUESTIONS[0] ?? FALLBACK_REALITY_CHECK;
}
