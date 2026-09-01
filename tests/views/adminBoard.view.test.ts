import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AdminBoardView } from '../../src/views/adminBoard.view';
import { EventStatus, type Event, type City } from '../../src/models';
import type { CityOption } from '../../src/services/event.service';

vi.mock('../../src/components/EventCard', () => ({
  createEventCardElement: vi.fn(),
}));
vi.mock('../../src/components/AdminPanel', () => ({
  createAdminPanelElement: vi.fn(),
}));

import { createEventCardElement } from '../../src/components/EventCard';
import { createAdminPanelElement } from '../../src/components/AdminPanel';

const cardMock = vi.mocked(createEventCardElement);
const panelMock = vi.mocked(createAdminPanelElement);

function buildEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 1,
    code: 'evt-1',
    cityId: 1,
    cityName: 'Santiago',
    name: 'Noche Electrónica',
    artist: 'Los Sintetizadores',
    venue: 'La Media Torta',
    eventDate: new Date('2026-09-12T21:00:00'),
    eventTime: '21:00',
    price: 45000,
    capacity: 500,
    ticketsSold: 190,
    status: EventStatus.ON_SALE,
    featured: false,
    ...overrides,
  };
}

const event1 = buildEvent({ id: 1, name: 'Noche Electrónica' });
const event2 = buildEvent({ id: 2, name: 'Jazz Fusión' });

const cities: CityOption[] = [
  { id: 1, name: 'Santiago' },
  { id: 2, name: 'Lima' },
];

const IDS = ['admin-status', 'contenedor-grid-admin', 'contenedor-admin'];

function setDom(ids: string[]): void {
  document.body.innerHTML = ids.map((id) => `<div id="${id}"></div>`).join('');
}

function getEl(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (el === null) throw new Error(`No existe #${id} en el DOM.`);
  return el;
}

function captureClickHandlers(container: HTMLElement): Array<(e: PointerEvent) => void> {
  const handlers: Array<(e: PointerEvent) => void> = [];
  const original = container.addEventListener.bind(container);
  vi.spyOn(container, 'addEventListener').mockImplementation(((
    type: string,
    cb: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ) => {
    if (type === 'click' && typeof cb === 'function') {
      handlers.push(cb as (e: PointerEvent) => void);
    }
    return original(type, cb as EventListenerOrEventListenerObject, options);
  }) as typeof container.addEventListener);
  return handlers;
}

describe('AdminBoardView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cardMock.mockImplementation((event: Event) => {
      const article = document.createElement('article');
      article.setAttribute('data-id', String(event.id));
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.setAttribute('data-action', 'editar');
      article.appendChild(edit);
      return article;
    });
    panelMock.mockImplementation(() => {
      const section = document.createElement('section');
      section.classList.add('admin-panel');
      return section;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('showLoading y showMessage actualizan #admin-status', () => {
    setDom(IDS);
    const view = new AdminBoardView();
    view.showLoading();
    expect(getEl('admin-status').textContent).toBe('Cargando eventos...');
    view.showMessage('Acceso denegado');
    expect(getEl('admin-status').textContent).toBe('Acceso denegado');
  });

  it('renderEvents crea tarjetas en modo admin', () => {
    setDom(IDS);
    const view = new AdminBoardView();
    view.renderEvents([event1, event2]);

    expect(cardMock).toHaveBeenCalledTimes(2);
    expect(cardMock).toHaveBeenCalledWith(event1, { adminMode: true });
    expect(cardMock).toHaveBeenCalledWith(event2, { adminMode: true });
    expect(getEl('contenedor-grid-admin').children.length).toBe(2);
    expect(getEl('admin-status').textContent).toBe('');
  });

  it('renderEvents muestra mensaje cuando no hay eventos', () => {
    setDom(IDS);
    const view = new AdminBoardView();
    view.renderEvents([]);

    expect(getEl('contenedor-grid-admin').children.length).toBe(0);
    expect(getEl('admin-status').textContent).toBe('No hay eventos registrados.');
  });

  it('renderEvents no hace nada sin el contenedor de grilla', () => {
    setDom(['admin-status']);
    const view = new AdminBoardView();
    view.renderEvents([event1]);
    expect(cardMock).not.toHaveBeenCalled();
  });

  it('renderEvents tolera tarjetas que fallan individualmente', () => {
    setDom(IDS);
    const view = new AdminBoardView();
    cardMock.mockImplementationOnce(() => {
      throw new Error('card boom');
    });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    view.renderEvents([event1, event2]);

    expect(getEl('contenedor-grid-admin').children.length).toBe(1);
    expect(errorSpy).toHaveBeenCalled();
  });

  it('tolera la ausencia de #admin-status', () => {
    setDom(['contenedor-grid-admin', 'contenedor-admin']);
    const view = new AdminBoardView();
    view.showLoading();
    view.showMessage('x');
    view.renderEvents([event1]);
    view.renderEvents([]);
    expect(cardMock).toHaveBeenCalledTimes(1);
  });

  it('clic en "editar" de una tarjeta invoca onEdit con el evento', () => {
    setDom(IDS);
    const grid = getEl('contenedor-grid-admin');
    const handlers = captureClickHandlers(grid);
    const view = new AdminBoardView();
    const onEdit = vi.fn();
    view.setOnEdit(onEdit);
    view.renderEvents([event1, event2]);

    expect(handlers.length).toBe(1);
    const cards = grid.querySelectorAll('article');
    const editBtn = cards[1].querySelector('[data-action="editar"]') as HTMLElement | null;
    handlers[0]({ target: editBtn } as unknown as PointerEvent);

    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEdit).toHaveBeenCalledWith(event2);
  });

  it('ignora clics sin objetivo', () => {
    setDom(IDS);
    const grid = getEl('contenedor-grid-admin');
    const handlers = captureClickHandlers(grid);
    const view = new AdminBoardView();
    const onEdit = vi.fn();
    view.setOnEdit(onEdit);
    view.renderEvents([event1]);

    handlers[0]({ target: null } as unknown as PointerEvent);

    expect(onEdit).not.toHaveBeenCalled();
  });

  it('ignora clics fuera del botón "editar"', () => {
    setDom(IDS);
    const grid = getEl('contenedor-grid-admin');
    const handlers = captureClickHandlers(grid);
    const view = new AdminBoardView();
    const onEdit = vi.fn();
    view.setOnEdit(onEdit);
    view.renderEvents([event1]);

    const article = grid.querySelector('article') as HTMLElement;
    handlers[0]({ target: article } as unknown as PointerEvent);

    expect(onEdit).not.toHaveBeenCalled();
  });

  it('ignora clics en "editar" sin tarjeta con data-id', () => {
    setDom(IDS);
    const grid = getEl('contenedor-grid-admin');
    const handlers = captureClickHandlers(grid);
    const view = new AdminBoardView();
    const onEdit = vi.fn();
    view.setOnEdit(onEdit);
    view.renderEvents([event1]);

    const editBtn = grid.querySelector('[data-action="editar"]') as HTMLElement;
    editBtn.closest = (selector: string): HTMLElement | null =>
      selector === '[data-action="editar"]' ? editBtn : null;
    handlers[0]({ target: editBtn } as unknown as PointerEvent);

    expect(onEdit).not.toHaveBeenCalled();
  });

  it('ignora clics en "editar" sin un callback registrado', () => {
    setDom(IDS);
    const grid = getEl('contenedor-grid-admin');
    const handlers = captureClickHandlers(grid);
    const view = new AdminBoardView();
    view.renderEvents([event1]);

    const editBtn = grid.querySelector('[data-action="editar"]') as HTMLElement;
    handlers[0]({ target: editBtn } as unknown as PointerEvent);
  });

  it('ignora clics en "editar" sin evento coincidente en la grilla', () => {
    setDom(IDS);
    const grid = getEl('contenedor-grid-admin');
    const handlers = captureClickHandlers(grid);
    const view = new AdminBoardView();
    const onEdit = vi.fn();
    view.setOnEdit(onEdit);
    view.renderEvents([event1]);

    const editBtn = grid.querySelector('[data-action="editar"]') as HTMLElement;
    const fake = document.createElement('article');
    fake.setAttribute('data-id', '999');
    editBtn.closest = (selector: string): HTMLElement | null =>
      selector === '[data-action="editar"]' ? editBtn : fake;
    handlers[0]({ target: editBtn } as unknown as PointerEvent);

    expect(onEdit).not.toHaveBeenCalled();
  });

  it('renderAdminPanel crea el panel de administración', () => {
    setDom(IDS);
    const view = new AdminBoardView();
    const onSaved = vi.fn();
    view.renderAdminPanel(cities, onSaved);

    expect(panelMock).toHaveBeenCalledWith({
      cities,
      onEventSaved: onSaved,
      onCitySaved: expect.any(Function),
      onCityDeleted: expect.any(Function),
    });
    expect(getEl('contenedor-admin').children.length).toBe(1);
  });

  it('renderAdminPanel usa callbacks por defecto cuando no se pasan', () => {
    setDom(IDS);
    const view = new AdminBoardView();
    const onSaved = vi.fn();
    view.renderAdminPanel(cities, onSaved);

    const options = panelMock.mock.calls[0][0] as {
      onEventSaved: (event: Event) => void;
      onCitySaved: (city: City) => void;
      onCityDeleted: (cityId: number) => void;
    };
    expect(() => options.onCitySaved({ id: 1, code: 'X', name: 'Ciudad' })).not.toThrow();
    expect(() => options.onCityDeleted(1)).not.toThrow();
  });

  it('renderAdminPanel tolera errores al crear el panel', () => {
    setDom(IDS);
    const view = new AdminBoardView();
    panelMock.mockImplementationOnce(() => {
      throw new Error('panel boom');
    });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    view.renderAdminPanel(cities, vi.fn());

    expect(getEl('contenedor-admin').children.length).toBe(0);
    expect(errorSpy).toHaveBeenCalled();
  });

  it('renderAdminPanel no hace nada sin #contenedor-admin', () => {
    setDom(['admin-status', 'contenedor-grid-admin']);
    const view = new AdminBoardView();
    view.renderAdminPanel(cities, vi.fn());
    expect(panelMock).not.toHaveBeenCalled();
  });

  it('openAdminEditor emite admin:edit sobre el panel', () => {
    setDom(IDS);
    const view = new AdminBoardView();
    view.renderAdminPanel(cities, vi.fn());

    const panel = getEl('contenedor-admin').firstElementChild as HTMLElement;
    const listener = vi.fn();
    panel.addEventListener('admin:edit', listener);

    view.openAdminEditor(event1);

    expect(listener).toHaveBeenCalledTimes(1);
    const detail = (listener.mock.calls[0][0] as CustomEvent<Event>).detail;
    expect(detail).toBe(event1);
  });

  it('openAdminEditor no hace nada si no hay panel', () => {
    setDom(IDS);
    const view = new AdminBoardView();
    view.openAdminEditor(event1);
  });
});