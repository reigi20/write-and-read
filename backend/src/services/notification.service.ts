/** FILE: services/notification.service.ts - business rules for the notification bell. */
import * as notifications from '../repositories/notification.repository.js';
import type { Notification } from '../types/domain.js';
import { notFound } from '../utils/httpError.js';

export async function list(userId: number): Promise<{ items: Notification[]; unreadCount: number }> {
  const [items, unreadCount] = await Promise.all([
    notifications.listForUser(userId),
    notifications.unreadCount(userId),
  ]);
  return { items, unreadCount };
}

export async function markRead(userId: number, id: number): Promise<void> {
  const changed = await notifications.markRead(userId, id);
  // 0 rows = it does not exist or it belongs to somebody else: we do not reveal which.
  if (changed === 0) throw notFound('Notification not found');
}

export async function markAllRead(userId: number): Promise<void> {
  await notifications.markAllRead(userId);
}