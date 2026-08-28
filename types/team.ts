export type Team = {
  id: string;
  club_id: string;

  name: string;

  category: string | null;
  gender: string | null;
  number: number | null;

  sort_order: number | null;
};