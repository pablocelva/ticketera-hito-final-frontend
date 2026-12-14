import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CartService } from './cart.service';
import { EventStatus, type Event } from '../models';

const sampleEvent: Event = {
  id: 1,
  code: 'EVT-1',
  cityId: 1,
  cityName: 'Santiago',
  name: 'Jazz Live',
  venue: 'Teatro',
  capacity: 100,
  ticketsSold: 10,
  artist: 'Trío',
  eventDate: new Date(2026, 11, 20),
  eventTime: '20:00',
  price: 15000,
  featured: true,
  status: EventStatus.ON_SALE,
};

describe('CartService', () => {
  let service: CartService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(CartService);
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('adds event, opens drawer, updates quantity, and clears cart', () => {
    service.addEvent(sampleEvent, 2);
    expect(service.drawerOpen()).toBe(true);
    expect(service.totalItems()).toBe(2);
    expect(service.totalPrice()).toBe(30000);

    service.updateQuantity(5);
    expect(service.totalItems()).toBe(5);
    expect(service.totalPrice()).toBe(75000);

    service.updateQuantity(0);
    expect(service.item()).toBeNull();
    expect(service.totalItems()).toBe(0);

    service.closeDrawer();
    expect(service.drawerOpen()).toBe(false);
  });
});
