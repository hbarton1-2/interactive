export const MODES = {
  destination: {
    prompt: "Where do you live now?",
    title: "Select the commuting zone you live in now",
    mapLabel: "Chance you grew up here",
    headline: cz => `Where do people living in ${cz} come from?`,
    top: (name, pct, same) => same
    ? `Our best guess: you grew up right here in ${name} (${pct}).`
    : `Our best guess: you grew up in ${name} (${pct}).`,
    next: "Next most likely places you grew up:",
  },
  origin: {
    prompt: "Where did you grow up?",
    title: "Select the commuting zone you lived in at 16",
    mapLabel: "Chance you live here now",
    headline: cz => `Where do people who grew up in ${cz} live now?`,
    top: (name, pct, same) => same
    ? `Our best guess: you still live in ${name} (${pct}).`
    : `Our best guess: you live in ${name} (${pct}).`,
    next: "Next most likely places you live now:",
  },
};
