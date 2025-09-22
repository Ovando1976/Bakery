// customer-app/lib/types.ts
export type MenuItemT = {
  id?: string;
  name: string;
  desc?: string;
  price?: number;
  photoUrl?: string;
  category?: "bread" | "pastry" | "cake" | "hot-food";
};