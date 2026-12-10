import type { PlatformListing } from "@/lib/types/commerce";
import type { ProductCategoryId } from "@/lib/types/category";
import type { SustainabilityRating } from "@/lib/types/scoring";

export type Brand = {
  id: string;
  name: string;
  slug: string;
  website?: string;
  parentCompanyId?: string;
  country?: string;
  sustainabilityUrl?: string;
  notes?: string;
};

export type ParentCompany = {
  id: string;
  name: string;
  slug: string;
  website?: string;
  listingStatus?: "private" | "public" | "subsidiary" | "unknown";
  ticker?: string;
  country?: string;
  disclosureRegime?: string;
  reportRefs?: string[];
};

/** Present on products imported from the SusCo cosmetics catalogue workbook. */
export type CatalogueMeta = {
  listingId: string;
  groupId: string;
  comparisonGroup: string;
  department: string;
  range?: string;
  variant?: string;
  snapshotDate: string;
  /** When the product page was last read for evidence. */
  pageCheckedAt?: string;
  /** The store page no longer shows this product (soft 404 or 404). */
  pageNotFound?: boolean;
  imageMatch: string;
  /** Measured primary plastic packaging for this exact pack, when sourced. */
  primaryPackaging?: { plasticGrams: number; scope: "primary-packaging"; sourceUrl: string };
};

export type Product = {
  id: string;
  canonicalName: string;
  slug: string;
  brandId: string;
  brandName: string;
  parentCompanyId?: string;
  categoryId: ProductCategoryId;
  category: string;
  subcategory: string;
  productType: string;
  imageUrls: string[];
  description: string;
  ingredientsOrMaterials?: string;
  claimTags: string[];
  listings: PlatformListing[];
  rating: SustainabilityRating;
  productFactors: string[];
  brandFactors: string[];
  createdAt: string;
  updatedAt: string;
  catalogue?: CatalogueMeta;
};
