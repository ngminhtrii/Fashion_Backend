import type {
  UserRole,
  OrderStatus,
  ShippingStatus,
  PaymentMethod,
  PaymentStatus,
} from "../../common/constants/domain-values";

export interface UserEntity {
  id: string;
  userCode: number | null;
  name: string;
  email: string;
  password: string;
  phone: string | null;
  role: UserRole;
  isVerified: boolean;
  isActive: boolean;
  blockedAt: Date | null;
  avatarUrl: string | null;
  avatarPublicId: string | null;
  notifyNewProducts: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AddressEntity {
  id: string;
  userId: string;
  name: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  detail: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SessionEntity {
  id: string;
  userId: string;
  refreshToken: string;
  userAgent: string | null;
  ip: string | null;
  browserName: string | null;
  osName: string | null;
  lastActive: Date;
  isActive: boolean;
  expiresAt: Date;
  createdAt: Date;
}

export interface OtpEntity {
  id: string;
  email: string;
  code: string;
  type: string;
  expiresAt: Date;
  isUsed: boolean;
  createdAt: Date;
}

export interface BrandEntity {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  logoPublicId: string | null;
  isActive: boolean;
  deletedAt: Date | null;
  deletedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CategoryEntity {
  id: string;
  name: string;
  slug: string;
  type: string;
  description: string | null;
  bannerTitle: string | null;
  bannerSubtitle: string | null;
  bannerImageUrl: string | null;
  isActive: boolean;
  deletedAt: Date | null;
  deletedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ColorEntity {
  id: string;
  name: string;
  code: string | null;
  colors: string[] | null;
  type: string;
  deletedAt: Date | null;
  deletedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SizeEntity {
  id: string;
  value: string;
  description: string | null;
  type: string;
  deletedAt: Date | null;
  deletedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface HomepageSettingEntity {
  id: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  heroButtonText: string;
  heroButtonLink: string;
  sideTitle: string;
  sideSubtitle: string;
  sideImageUrl: string;
  updatedAt: Date;
}

export interface ProductImageEntity {
  id: string;
  productId: string;
  url: string;
  publicId: string;
  isMain: boolean;
  displayOrder: number;
}

export interface ProductEntity {
  id: string;
  productCode: number | null;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  brandId: string;
  gender: string | null;
  colors: string[];
  styles: string[];
  occasions: string[];
  fits: string[];
  seasons: string[];
  isActive: boolean;
  rating: number;
  numReviews: number;
  deletedAt: Date | null;
  deletedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface VariantEntity {
  id: string;
  productId: string;
  colorId: string;
  price: number;
  costPrice: number;
  percentDiscount: number;
  isActive: boolean;
  deletedAt: Date | null;
  deletedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface VariantImageEntity {
  id: string;
  variantId: string;
  url: string;
  publicId: string;
  isMain: boolean;
  displayOrder: number;
}

export interface VariantSizeEntity {
  id: string;
  variantId: string;
  sizeId: string;
  quantity: number;
  sku: string | null;
  isSizeAvailable: boolean;
}

export interface CartEntity {
  id: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CartItemEntity {
  id: string;
  cartId: string;
  variantId: string;
  sizeId: string;
  quantity: number;
  price: number;
  productName: string;
  image: string;
  isSelected: boolean;
  isAvailable: boolean;
  unavailableReason: string | null;
}

export interface OrderEntity {
  id: string;
  code: string;
  userId: string;
  shippingName: string;
  shippingPhone: string;
  shippingProvince: string;
  shippingDistrict: string;
  shippingWard: string;
  shippingDetail: string;
  note: string | null;
  subTotal: number;
  shippingFee: number;
  discount: number;
  totalAfterDiscountAndShipping: number;
  status: OrderStatus;
  shippingStatus: ShippingStatus;
  shipperId: string | null;
  assignedAt: Date | null;
  pickedUpAt: Date | null;
  pickupProofUrl: string | null;
  deliveryProofUrl: string | null;
  deliveryFailedAt: Date | null;
  deliveryFailReason: string | null;
  inventoryDeducted: boolean;
  couponId: string | null;
  couponCode: string | null;
  couponType: string | null;
  couponValue: number | null;
  couponMaxDiscount: number | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentTransactionId: string | null;
  paidAt: Date | null;
  hasCancelRequest: boolean;
  hasReturnRequest: boolean;
  cancelReason: string | null;
  cancelledAt: Date | null;
  deliveredAt: Date | null;
  confirmedAt: Date | null;
  shippingAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderItemEntity {
  id: string;
  orderId: string;
  variantId: string;
  sizeId: string;
  productName: string;
  quantity: number;
  price: number;
  image: string;
}

export interface OrderStatusHistoryEntity {
  id: string;
  orderId: string;
  status: string;
  note: string | null;
  updatedById: string | null;
  updatedAt: Date;
}

export interface OrderPaymentHistoryEntity {
  id: string;
  orderId: string;
  status: string;
  transactionId: string | null;
  amount: number | null;
  method: string | null;
  responseData: Record<string, unknown> | null;
  updatedAt: Date;
}

export interface PaymentTransactionEntity {
  id: string;
  orderId: string;
  gateway: string;
  gatewayTxnRef: string | null;
  transactionNo: string | null;
  amount: number;
  status: string;
  responseCode: string | null;
  rawResponse: Record<string, unknown> | null;
  createdAt: Date;
}

export interface CancelRequestEntity {
  id: string;
  orderId: string;
  userId: string;
  reason: string;
  status: string;
  adminResponse: string | null;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReturnRequestEntity {
  id: string;
  orderId: string;
  userId: string;
  reasonCategory: string;
  description: string;
  status: string;
  adminResponse: string | null;
  customerReturnTracking: string | null;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewEntity {
  id: string;
  userId: string;
  productId: string;
  orderItemId: string;
  rating: number;
  content: string;
  numberOfLikes: number;
  isActive: boolean;
  deletedAt: Date | null;
  deletedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewLikeEntity {
  id: string;
  reviewId: string;
  userId: string;
  createdAt: Date;
}

export interface WishlistEntity {
  id: string;
  userId: string;
  productId: string;
  variantId: string | null;
  addedAt: Date;
}

export interface CouponEntity {
  id: string;
  code: string;
  description: string;
  type: string;
  value: number;
  maxDiscount: number | null;
  minOrderValue: number;
  startDate: Date;
  endDate: Date;
  maxUses: number | null;
  currentUses: number;
  status: string;
  isPublic: boolean;
  imageUrl: string | null;
  imagePublicId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserCouponEntity {
  id: string;
  userId: string;
  couponId: string;
  collectedAt: Date;
  usedAt: Date | null;
  isUsed: boolean;
}

export interface ChatSessionEntity {
  id: string;
  userId: string | null;
  guestId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatMessageEntity {
  id: string;
  sessionId: string;
  role: string;
  content: string;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
}

export interface BlogCategoryEntity {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface BlogTagEntity {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
}

export interface BlogArticleEntity {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImageUrl: string | null;
  contentType: string;
  tone: string | null;
  audience: string | null;
  language: string;
  season: string | null;
  gender: string | null;
  style: string | null;
  status: string;
  publishedAt: Date | null;
  readTimeMinutes: number;
  hashtags: string[];
  ctaText: string | null;
  ctaLink: string | null;
  generatedByAi: boolean;
  regenerateCount: number;
  authorId: string | null;
  categoryId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BlogSeoEntity {
  id: string;
  articleId: string;
  metaTitle: string;
  metaDescription: string;
  ogImageUrl: string | null;
  keywords: string[];
  canonicalUrl: string | null;
  schemaJson: Record<string, unknown> | null;
  seoScore: number | null;
  internalLinks: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface FeaturedArticleEntity {
  id: string;
  articleId: string;
  sortOrder: number;
  activeFrom: Date | null;
  activeUntil: Date | null;
  createdAt: Date;
}

export interface BlogProductRefEntity {
  id: string;
  articleId: string;
  productId: string;
  sortOrder: number;
  label: string | null;
}

export interface AiContentGenEntity {
  id: string;
  articleId: string | null;
  adminUserId: string | null;
  inputJson: Record<string, unknown>;
  outputJson: Record<string, unknown> | null;
  model: string | null;
  status: string;
  errorMessage: string | null;
  createdAt: Date;
}

export interface TrendingKeywordEntity {
  id: string;
  keyword: string;
  searchCount: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
