import { computed, Injectable, signal } from '@angular/core';
import type { Event } from '../models';

export interface CartItem {
  event: Event;
  quantity: number;
}

const CART_STORAGE_KEY = 'ticketera_cart_item';
const MAX_TICKETS_PER_ORDER = 10;

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly _item = signal<CartItem | null>(this.loadStoredItem());
  private readonly _drawerOpen = signal(false);

  readonly item = this._item.asReadonly();
  readonly drawerOpen = this._drawerOpen.asReadonly();
  readonly totalItems = computed(() => this._item()?.quantity ?? 0);
  readonly totalPrice = computed(() => {
    const current = this._item();
    return current ? current.event.price * current.quantity : 0;
  });

  addEvent(event: Event, quantity = 1): void {
    const current = this._item();
    const available = Math.max(1, event.capacity - event.ticketsSold);
    const maxQty = Math.min(MAX_TICKETS_PER_ORDER, available);

    const nextQty =
      current && current.event.id === event.id
        ? Math.min(maxQty, current.quantity + quantity)
        : Math.min(maxQty, Math.max(1, quantity));

    const nextItem: CartItem = { event, quantity: nextQty };
    this._item.set(nextItem);
    this.saveStoredItem(nextItem);
    this._drawerOpen.set(true);
  }

  updateQuantity(quantity: number): void {
    const current = this._item();
    if (!current) return;
    if (quantity <= 0) {
      this.clear();
      return;
    }
    const available = Math.max(1, current.event.capacity - current.event.ticketsSold);
    const maxQty = Math.min(MAX_TICKETS_PER_ORDER, available);
    const clamped = Math.min(maxQty, Math.max(1, Math.floor(quantity)));
    const nextItem: CartItem = { ...current, quantity: clamped };
    this._item.set(nextItem);
    this.saveStoredItem(nextItem);
  }

  clear(): void {
    this._item.set(null);
    this.removeStoredItem();
  }

  openDrawer(): void {
    this._drawerOpen.set(true);
  }

  closeDrawer(): void {
    this._drawerOpen.set(false);
  }

  private loadStoredItem(): CartItem | null {
    try {
      const raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(CART_STORAGE_KEY) : null;
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CartItem;
      if (!parsed?.event?.id || !parsed.quantity) return null;
      return {
        event: {
          ...parsed.event,
          eventDate: new Date(parsed.event.eventDate),
        },
        quantity: parsed.quantity,
      };
    } catch {
      return null;
    }
  }

  private saveStoredItem(item: CartItem): void {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(item));
      }
    } catch {
      // ignore storage errors
    }
  }

  private removeStoredItem(): void {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(CART_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }
}
