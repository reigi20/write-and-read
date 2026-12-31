// FILE: api/types.ts - the shape of the data the API sends. Written by hand from docs/api-contract.md.
// Dates arrive as ISO strings in JSON (not Date objects), hence `string`.
export interface User {
  id: number;
  username: string;
  email: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Genre {
  id: number;
  name: string;
}

export type WorkSort = 'likes' | 'followers' | 'recent';

export interface WorkCard {
  id: number;
  title: string;
  synopsis: string | null;
  coverUrl: string | null;
  status: string;
  createdAt: string;
  genre: Genre;
  author: { id: number; username: string; displayName: string; avatarUrl: string | null  };
  tags: string[];
  likeCount: number;
  authorFollowerCount: number;
  chapterCount: number;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** One entry of ApiError.details for validation errors. */
export interface FieldError {
  field: string;
  message: string;
}

export interface ChapterSummary {
  id: number;
  workId: number;
  number: number;
  title: string;
  // Why a union type: a chapter can only be one of these two states.
  status: 'draft' | 'published';
  isPaid: boolean;
  // `string | null` = "may be missing": TypeScript then forces us to handle null before using it.
  priceCents: number | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  content: string;
}

export interface WorkDetail {
  work: WorkCard;
  chapters: ChapterSummary[];
  likedByMe: boolean;
  followingAuthor: boolean;
}

export interface ChapterResponse {
  chapter: ChapterSummary;
  prevNumber: number | null;
  nextNumber: number | null;
}

export interface PayWallDetails{
  chapterNumber: number;
  priceCents: number;
  currency: string;
  loginRequired: boolean;
}

// `extends`: MyWork is a WorkCard plus one extra field. No need to copy the other fields.
export interface MyWork extends WorkCard{
  draftChapterCount: number;
}

export interface PurchaseItem {
  id: number;
  amountCents: number;
  currency: string;
  purchasedAt: string; // ISO date text: JSON turns dates into strings
  work: { id: number; title: string };
  chapter: { number: number; title: string };
}

export interface Comment {
  id: number;
  content: string;
  createdAt: string; // the API sends a date as text
  author: { id: number; username: string; displayName: string; avatarUrl: string | null; };
}

export interface PublicProfile {
  user: {
    id: number;
    username: string;
    displayName: string;
    bio: string | null;
    avatarUrl: string | null;
    createdAt: string;
    followerCount: number;
  };
  works: WorkCard[];
  following: boolean;
}

export interface AppNotification {
  id: number;
  type: "new_chapter" | "new_comment";
  isRead: boolean;
  createdAt: string;
  actor: { username: string; displayName: string } | null;
  work: { id: number; title: string };
  chapter: { number: number; title: string };
}

export interface NotificationList {
  items: AppNotification[];
  unreadCount: number;
}

export interface MyWork extends WorkCard {
  draftChapterCount: number;
  commentCount: number;
}