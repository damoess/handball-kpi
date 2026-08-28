export const categories = [
  "Herren",
  "Frauen",
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "Minis",
];

export const genders = ["w", "m"];

export const numbers = [1, 2, 3, 4];

export function buildTeamName(
  category: string,
  gender: string,
  number: number
) {
  if (category === "Herren") return `Herren ${number}`;

  if (category === "Frauen") return `Frauen ${number}`;

  if (category === "Minis") return `Minis ${number}`;

  return `${gender}${category}${number}`;
}

export function buildSortOrder(
  category: string,
  gender: string,
  number: number
) {
  const base: Record<string, number> = {
    Herren: 10,
    Frauen: 30,
    A: 100,
    B: 200,
    C: 300,
    D: 400,
    E: 500,
    F: 600,
    Minis: 900,
  };

  if (category === "Herren") return 10 + number;

  if (category === "Frauen") return 30 + number;

  if (category === "Minis") return 900 + number;

  const genderOffset = gender === "m" ? 0 : 50;

  return base[category] + genderOffset + number;
}

export function isGenderDisabled(category: string) {
  return (
    category === "Herren" ||
    category === "Frauen" ||
    category === "Minis"
  );
}