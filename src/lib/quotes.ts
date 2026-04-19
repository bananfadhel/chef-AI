const QUOTES = [
  "Take care of your body. It's the only place you have to live. — Jim Rohn",
  "Let food be thy medicine and medicine be thy food. — Hippocrates",
  "Your diet is a bank account. Good food choices are good investments.",
  "Small steps every day lead to big results.",
  "Discipline is choosing what you want most over what you want now.",
  "You don't have to be extreme, just consistent.",
  "Eat well, move daily, hydrate often, sleep deeply.",
  "Progress, not perfection.",
  "The body achieves what the mind believes.",
  "Wellness is the natural state of your body.",
];

export function quoteOfTheDay(): string {
  const day = Math.floor(Date.now() / 86_400_000);
  return QUOTES[day % QUOTES.length];
}
