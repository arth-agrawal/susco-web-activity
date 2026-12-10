import type { SustainabilityRating } from "@/lib/types/scoring";
import type { Product } from "@/lib/types/product";

export type UserChoiceAction = "saved" | "bought" | "avoided" | "compared";

/** The rating as it stood when the choice was logged, kept small for localStorage. */
export type RatingSnapshot = Pick<
  SustainabilityRating,
  "band" | "numericScore" | "confidence"
> &
  Partial<Pick<SustainabilityRating, "coverage" | "missingData">>;

export type UserChoice = {
  id: string;
  userId: string;
  productId: string;
  action: UserChoiceAction;
  ratingAtTime: RatingSnapshot;
  note?: string;
  createdAt: string;
};

export type TrackedProduct = UserChoice & {
  product: Product;
};

export type TrackerStats = {
  productsChecked: number;
  choicesSaved: number;
  boughtCount: number;
  avoidedCount: number;
  comparedCount: number;
  betterChoices: number;
  averageRating: string;
  publicStreak: number;
  categoryProgress: Array<{
    categoryId: string;
    label: string;
    checked: number;
    betterChoices: number;
    progress: number;
  }>;
};

export type UserBadge = {
  id: string;
  label: string;
  description: string;
  unlockedAt?: string;
  tone: "green" | "mint" | "amber" | "stone";
};

export type UserProfile = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  bio?: string;
  isPublic: boolean;
  memberSince: string;
  stats: TrackerStats;
  badges: UserBadge[];
};
