// FILE: types/domain.ts - the project's own data types, shared by repositories, services and controllers.
// Types shared by repositories, services and controllers. They describe what the API sends to clients.

export interface User {
  id: number;
  username: string;
  email: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  createdAt: Date;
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
  createdAt: Date;
  genre: Genre;
  author: { id: number; username: string; displayName: string, avatarUrl: string | null};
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

export interface AuthResult {
  user: User;
  token: string;
}

/** A work as shown on the writer's own dashboard. */
export interface MyWork extends WorkCard {
  draftChapterCount: number;
}

export type ChapterStatus = 'draft' | 'published';

/** A chapter without its text (used in lists, so locked content never travels by accident). */
export interface ChapterSummary {
  id: number;
  workId: number;
  number: number;
  title: string;
  status: ChapterStatus;
  isPaid: boolean;
  priceCents: number | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Chapter extends ChapterSummary {
  content: string; // Markdown
}

export interface WorkDetail {
  work: WorkCard;
  chapters: ChapterSummary[];
  likedByMe: boolean;
  followingAuthor: boolean;
}

export interface ChapterForReader {
  chapter: Chapter;
  prevNumber: number | null;
  nextNumber: number | null;
}

/** One completed purchase, with enough data to show it and link to the chapter. */
export interface PurchaseItem {
  id: number;
  amountCents: number;
  currency: string;
  purchasedAt: Date;
  work: { id: number; title: string };
  chapter: { number: number; title: string };
}

export interface Comment {
  id: number;
  content: string;
  createdAt: Date;
  author: { id: number; username: string; displayName: string; avatarUrl: string | null };
}

export interface PublicProfile{
  user:{ id:number; username: string; displayName: string; bio: string|null; avatarUrl: string|null; createdAt: Date; followerCount: number};
  works: WorkCard[];
  following: boolean;
}

export interface Notification {
  id: number;
  type: 'new_chapter' | 'new_comment';
  isRead: boolean;
  createdAt: string;
  actor: { username: string; displayName: string } | null; // who commented (only for new_comment)
  work: { id: number; title: string };
  chapter: { number: number; title: string };
}

export interface MyWork extends WorkCard {
  draftChapterCount: number;
  commentCount: number; // comments on all chapters of the work
}