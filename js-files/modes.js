export const MODES = {
  destination: {
    prompt: "Where do you live now?",
    title: "Select the commuting zone you live in now",
    mapLabel: "Chance you grew up here",
    headline: cz => `Where do people living in ${cz} come from?`,
  },
  origin: {
    prompt: "Where did you grow up?",
    title: "Select the commuting zone you lived in at 16",
    mapLabel: "Chance you live here now",
    headline: cz => `Where do people who grew up in ${cz} live now?`,
  },
};
