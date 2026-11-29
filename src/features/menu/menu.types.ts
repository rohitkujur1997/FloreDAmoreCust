export interface MenuCategory {
  id: string;
  name: string;
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  imageUrl: string | null;
  videoUrl: string | null;
  gifUrl: string | null;
  popular: boolean;
  price: number;
  taxMode: "inclusive" | "exclusive";
  taxRate: number;
  taxName: string;
  available: boolean;
  sortOrder: number;
}

export interface MenuCatalogue {
  categories: MenuCategory[];
  items: MenuItem[];
}
