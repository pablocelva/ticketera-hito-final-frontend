import { computed, Injectable, signal } from '@angular/core';
import type { Event } from '../models';

export interface CartItem {
  event: Event;
  quantity: number;
}

const CART_STORAGE_KEY = 'ticketera_cart_items';
const MAX_TICKETS_PER_EVENT = 10;

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly _items = signal<CartItem[]>(this.loadStoredItems());
  private readonly _drawerOpen = signal(false);

  readonly items = this._items.asReadonly();
  readonly drawerOpen = this._drawerOpen.asReadonly();
  readonly totalItems = computed(() =>
    this._items().reduce((sum, item) => sum + item.quantity, 0),
  );
  readonly totalPrice = computed(() =>
    this._items().reduce((sum, item) => sum + item.event.price * item.quantity, 0),
  );

  addEvent(event: Event, quantity = 1): void {
    const available = Math.max(1, event.capacity - event.ticketsSold);
    const maxQty = Math.min(MAX_TICKETS_PER_EVENT, available);

    this._items.update((list) => {
      const idx = list.findIndex((i) => i.event.id === event.id);
      if (idx >= 0) {
        const updated = [...list];
        const nextQty = Math.min(maxQty, updated[idx].quantity + quantity);
        updated[idx] = { event, quantity: nextQty };
        return updated;
      }
      return [...list, { event, quantity: Math.min(maxQty, Math.max(1, quantity)) }];
    });

    this.saveStoredItems(this._items());
    this._drawerOpen.set(true);
  }

  updateQuantity(eventId: number, quantity: number): void {
    if (quantity <= 0) {
      this.removeEvent(eventId);
      return;
    }
    this._items.update((list) =>
      list.map((item) => {
        if (item.event.id !== eventId) return item;
        const available = Math.max(1, item.event.capacity - item.event.ticketsSold);
        const maxQty = Math.min(MAX_TICKETS_PER_EVENT, available);
        return { ...item, quantity: Math.min(maxQty, Math.max(1, Math.floor(quantity))) };
      }),
    );
    this.saveStoredItems(this._items());
  }

  removeEvent(eventId: number): void {
    this._items.update((list) => list.filter((i) => i.event.id !== eventId));
    this.saveStoredItems(this._items());
  }

  clear(): void {
    this._items.set([]);
    this.removeStoredItems();
  }

  openDrawer(): void {
    this._drawerOpen.set(true);
  }

  closeDrawer(): void {
    this._drawerOpen.set(false);
  }

  private loadStoredItems(): CartItem[] {
    try {
      const raw =
        typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(CART_STORAGE_KEY) : null;
      if (!raw) return [];
      const parsed = JSON.parse(raw) as CartItem[];
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((i) => i?.event?.id && i.quantity > 0)
        .map((i) => ({
          event: { ...i.event, eventDate: new Date(i.event.eventDate) },
          quantity: i.quantity,
        }));
    } catch {
      return [];
    }
  }

  private saveStoredItems(items: CartItem[]): void {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
      }
    } catch {
      // ignore storage errors
    }
  }

  private removeStoredItems(): void {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(CART_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }
}
