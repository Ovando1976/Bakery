export const colors = {
  primary: "#5B8CFF",
  primaryDark: "#3A63F6",
  secondary: "#FF7AD9",
  sunrise: "#FFD166",
  mint: "#2DD4BF",
  sky: "#7DD3FC",
  ink: "#0F172A",
  card: "#FFFFFF",
  bg: "#F7FAFF",
  border: "#EEF2FF",
  // new
  rainbow: ["#FF6B6B","#FFB86C","#FFD166","#8CE99A","#64DFDF","#74C0FC","#B197FC"] as const,
};

export const radii = { xl: 24, lg: 16, md: 12 };

export const shadow = {
  card: {
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 20,
    elevation: 6,
  },
};

export const spacing = (n = 1) => n * 8;

export const font = {
  title: { fontSize: 26, fontWeight: "800" as const, letterSpacing: 0.2 },
  h2: { fontSize: 18, fontWeight: "700" as const },
  p: { fontSize: 14, lineHeight: 20 },
  tiny: { fontSize: 12, opacity: 0.7 },
};