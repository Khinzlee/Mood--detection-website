// Maps the detected expression to the robot's mood, and gives it things to say.
export const stateToMood = (s) =>
  ({
    smiling: 'cheering',
    sad: 'gentle',
    frowning: 'scolding',
    confused: 'curious',
    surprised: 'curious',
    neutral: 'demanding',
    noFace: 'idle',
  })[s] || 'idle';

export const LINES = {
  idle: ["Hello? Step in front of the camera. I can't see you."],
  demanding: ['Nobody gets past me without a smile.', 'I can wait all day. Can you?'],
  scolding: ["That frown won't lift anything. Try a smile.", 'Brows down, gate shut. Smile instead.'],
  gentle: [
    'Rough day? Even a 10-minute walk counts as a workout.',
    "No rush. Smile when you're ready and I'll open up.",
  ],
  cheering: ['There it is! Hold that smile…', 'Yes! Keep going, the gate is opening.'],
  curious: ["Hmm? Confused? Smile and I'll show you around."],
};
