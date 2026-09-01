import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  ADMIN_EDITABLE_STATUSES,
  createAdminPanelElement,
  toCityPayload,
  toDateTimeLocalValue,
  toEventPayload,
  validateAdminForm,
  validateCityForm,
  type AdminFormValues,
  type CityFormValues,
} from '../../src/components/AdminPanel/AdminPanel';
import { AdminAuthService, promptAdminLogin } from '../../src/services/auth.service';
import {
  AdminRequestError,
  EventService,
  type CityOption,
} from '../../src/services/event.service';
import { EventStatus, type City, type Event } from '../../src/models';

vi.mock('../../src/services/auth.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../src/services/auth.service')>();
  return { ...actual, promptAdminLogin: vi.fn() };
});

const promptMock = vi.mocked(promptAdminLogin);

const cities: CityOption[] = [
  { id: 1, name: 'Bogotá' },
  { id: 2, name: 'Lima' },
];

function buildEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 7,
    code: 'evt-7',
    cityId: 2,
    cityName: 'Lima',
    name: 'Jazz Fusión',
    artist: 'Trío Horizontes',
    venue: 'Club 41',
    eventDate: new Date('2026-10-01T20:00:00'),
    eventTime: '20:00',
    price: 100,
    capacity: 200,
    ticketsSold: 0,
    imageUrl: '/x.webp',
    status: EventStatus.ON_SALE,
    featured: false,
    ...overrides,
  };
}

const validValues = (overrides: Partial<AdminFormValues> = {}): AdminFormValues => ({
  name: 'Noche Electrónica',
  artist: 'Los Sintetizadores',
  venue: 'La Media Torta',
  cityId: 1,
  capacity: 500,
  price: 45000,
  eventDate: '2026-09-12T21:00',
  eventTime: '21:00',
  imageUrl: '/x.webp',
  featured: true,
  status: EventStatus.ON_SALE,
  ...overrides,
});

function openPanel(
  options: {
    cities?: CityOption[];
    onEventSaved?: (event: Event) => void;
    onCitySaved?: (city: City) => void;
    onCityDeleted?: (cityId: number) => void;
  } = {},
): { section: HTMLElement } {
  const section = createAdminPanelElement({
    cities: options.cities ?? cities,
    onEventSaved: options.onEventSaved ?? (() => undefined),
    onCitySaved: options.onCitySaved ?? (() => undefined),
    onCityDeleted: options.onCityDeleted ?? (() => undefined),
  });
  return { section };
}

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

function setField(section: HTMLElement, id: string, value: string): void {
  const el = section.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`);
  if (el !== null) {
    el.value = value;
  }
}

function setChecked(section: HTMLElement, id: string, checked: boolean): void {
  const el = section.querySelector<HTMLInputElement>(`#${id}`);
  if (el !== null) {
    el.checked = checked;
  }
}

function formOf(section: HTMLElement): HTMLFormElement {
  return section.querySelector('#form-admin-evento') as HTMLFormElement;
}

function formVisible(section: HTMLElement): boolean {
  const container = section.querySelector('#contenedor-form-admin') as HTMLElement;
  return !container.classList.contains('hidden');
}

function fillValidForm(section: HTMLElement): void {
  setField(section, 'admin-name', 'Noche Electrónica');
  setField(section, 'admin-artist', 'Los Sintetizadores');
  setField(section, 'admin-venue', 'La Media Torta');
  setField(section, 'admin-city', '1');
  setField(section, 'admin-capacity', '500');
  setField(section, 'admin-price', '45000');
  setField(section, 'admin-fecha', '2026-09-12T21:00');
  setField(section, 'admin-hora', '21:00');
  setField(section, 'admin-imagen', '/x.webp');
  setField(section, 'admin-status', EventStatus.ON_SALE);
}

describe('AdminPanel', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    document.body.replaceChildren();
  });

  it('define los estados editables', () => {
    expect(ADMIN_EDITABLE_STATUSES).toEqual([
      EventStatus.SCHEDULED,
      EventStatus.ON_SALE,
      EventStatus.SOLD_OUT,
      EventStatus.CANCELED,
    ]);
  });

  it('toDateTimeLocalValue formatea en hora local con padding', () => {
    expect(toDateTimeLocalValue(new Date(2026, 8, 5, 6, 7))).toBe('2026-09-05T06:07');
    expect(toDateTimeLocalValue(new Date(2026, 0, 1, 0, 0))).toBe('2026-01-01T00:00');
  });

  it('validateAdminForm rechaza cada campo inválido', () => {
    expect(validateAdminForm(validValues({ name: '  ' }))).toContain('El nombre');
    expect(validateAdminForm(validValues({ venue: '' }))).toContain('El lugar');
    expect(validateAdminForm(validValues({ cityId: 0 }))).toContain('Selecciona una ciudad');
    expect(validateAdminForm(validValues({ cityId: Number.NaN }))).toContain('Selecciona una ciudad');
    expect(validateAdminForm(validValues({ capacity: 0 }))).toContain('La capacidad');
    expect(validateAdminForm(validValues({ capacity: 1.5 }))).toContain('La capacidad');
    expect(validateAdminForm(validValues({ capacity: Number.NaN }))).toContain('La capacidad');
    expect(validateAdminForm(validValues({ price: 0 }))).toContain('El precio');
    expect(validateAdminForm(validValues({ price: Number.NaN }))).toContain('El precio');
    expect(validateAdminForm(validValues({ eventDate: '' }))).toContain('La fecha');
    expect(validateAdminForm(validValues({ status: EventStatus.LIVE }))).toContain('El estado');
    expect(validateAdminForm(validValues({ status: EventStatus.FINISHED }))).toContain('El estado');
    expect(validateAdminForm(validValues())).toBeNull();
  });

  it('toEventPayload deriva la hora del datetime y agrega cityId al crear', () => {
    const payload = toEventPayload(validValues(), null);
    expect(payload).toMatchObject({
      name: 'Noche Electrónica',
      cityId: 1,
      eventTime: '21:00',
      eventDate: '2026-09-12T21:00',
      featured: true,
    });
  });

  it('toEventPayload usa la hora explícita si viene', () => {
    const payload = toEventPayload(validValues({ eventTime: '20:00' }), null);
    expect(payload).toHaveProperty('eventTime', '20:00');
  });

  it('toEventPayload deja vacía la hora si el datetime no incluye hora', () => {
    const payload = toEventPayload(validValues({ eventTime: '', eventDate: '2026-09-12' }), null);
    expect(payload).toHaveProperty('eventTime', '');
  });

  it('toEventPayload edita sin cityId y conserva el estado', () => {
    const payload = toEventPayload(validValues({ name: '  Edit  ' }), buildEvent());
    expect(payload).toHaveProperty('name', 'Edit');
    expect(payload).toHaveProperty('status', EventStatus.ON_SALE);
    expect(payload).not.toHaveProperty('cityId');
  });

  it('pinta el estado "Sin sesión" con el botón Salir oculto', () => {
    AdminAuthService.logout();
    const { section } = openPanel();
    expect(section.querySelector('#admin-estado')?.textContent).toBe('Sin sesión');
    expect((section.querySelector('#btn-salir-admin') as HTMLButtonElement).hidden).toBe(true);
  });

  it('pinta "Sesión activa" y muestra Salir cuando hay sesión', () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    const { section } = openPanel();
    expect(section.querySelector('#admin-estado')?.textContent).toBe('Sesión activa');
    expect((section.querySelector('#btn-salir-admin') as HTMLButtonElement).hidden).toBe(false);
  });

  it('abre el formulario "Nuevo evento" tras iniciar sesión', async () => {
    AdminAuthService.logout();
    promptMock.mockResolvedValue(true);
    const { section } = openPanel();

    (section.querySelector('#btn-nuevo-evento') as HTMLButtonElement).click();

    await vi.waitFor(() => expect(formVisible(section)).toBe(true));
    expect(promptMock).toHaveBeenCalledTimes(1);
    expect(section.querySelector('#form-admin-evento')?.textContent).toContain('Crear nuevo evento');
    expect(section.querySelector('#titulo-panel-admin')?.textContent).toContain('Nuevo evento');
  });

  it('no abre el formulario si el login se cancela', async () => {
    AdminAuthService.logout();
    promptMock.mockResolvedValue(false);
    const { section } = openPanel();

    (section.querySelector('#btn-nuevo-evento') as HTMLButtonElement).click();
    await flush();

    expect(formVisible(section)).toBe(false);
  });

  it('usa las ciudades cargadas al abrir el formulario de evento', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    vi.spyOn(EventService, 'getAllCities').mockResolvedValue([
      { id: 1, code: 'BOG', name: 'Bogotá' },
      { id: 2, code: 'LIM', name: 'Lima' },
    ]);
    const { section } = openPanel();

    await vi.waitFor(() => {
      expect(section.querySelectorAll('.btn-editar-ciudad').length).toBe(2);
    });

    (section.querySelector('#btn-nuevo-evento') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    const citySelect = section.querySelector('#admin-city') as HTMLSelectElement;
    expect(citySelect.options.length).toBe(cities.length + 1);
  });

  it('crea un evento con los valores del formulario y cierra el panel', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    const saved = buildEvent({ id: 9, featured: true });
    const createSpy = vi.spyOn(EventService, 'createEvent').mockResolvedValue(saved);
    const onEventSaved = vi.fn();
    const { section } = openPanel({ onEventSaved });

    (section.querySelector('#btn-nuevo-evento') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    setField(section, 'admin-name', '  Noche Electrónica  ');
    setField(section, 'admin-artist', 'Los Sintetizadores');
    setField(section, 'admin-venue', 'La Media Torta');
    setField(section, 'admin-city', '2');
    setField(section, 'admin-capacity', '500');
    setField(section, 'admin-price', '45000');
    setField(section, 'admin-fecha', '2026-09-12T21:00');
    setField(section, 'admin-hora', '');
    setField(section, 'admin-imagen', '/x.webp');
    setChecked(section, 'admin-featured', true);
    setField(section, 'admin-status', EventStatus.ON_SALE);

    formOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await vi.waitFor(() => expect(onEventSaved).toHaveBeenCalledWith(saved));
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Noche Electrónica',
        venue: 'La Media Torta',
        cityId: 2,
        eventTime: '21:00',
        status: EventStatus.ON_SALE,
        featured: true,
      }),
    );
    expect(formVisible(section)).toBe(false);
  });

  it('muestra el error de validación y no llama al servicio', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    const createSpy = vi.spyOn(EventService, 'createEvent').mockResolvedValue(buildEvent());
    const { section } = openPanel();

    (section.querySelector('#btn-nuevo-evento') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    setField(section, 'admin-name', '');
    formOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    const errorBlock = section.querySelector('#bloque-admin-error') as HTMLElement;
    expect(errorBlock.textContent).toContain('El nombre');
    expect(errorBlock.classList.contains('hidden')).toBe(false);
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('cancelar cierra y limpia el formulario', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    const { section } = openPanel();

    (section.querySelector('#btn-nuevo-evento') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    (section.querySelector('#btn-cancelar-form') as HTMLButtonElement).click();

    expect(formVisible(section)).toBe(false);
    expect(section.querySelector('#contenedor-form-admin')?.children.length).toBe(0);
    expect(section.querySelector('#titulo-panel-admin')?.textContent).toBe('Panel de administración');
  });

  it('edita un evento: precarga los valores y actualiza por PUT', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    const saved = buildEvent({ name: 'Jazz Fusión Edit' });
    const updateSpy = vi.spyOn(EventService, 'updateEvent').mockResolvedValue(saved);
    const onEventSaved = vi.fn();
    const { section } = openPanel({ onEventSaved });

    section.dispatchEvent(new CustomEvent('admin:edit', { detail: buildEvent() }));
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    expect((section.querySelector('#admin-name') as HTMLInputElement).value).toBe('Jazz Fusión');
    expect((section.querySelector('#admin-city') as HTMLSelectElement).value).toBe('2');
    expect((section.querySelector('#admin-status') as HTMLSelectElement).value).toBe(
      EventStatus.ON_SALE,
    );
    expect(section.querySelector('#form-admin-evento')?.textContent).toContain(
      'Editar: Jazz Fusión',
    );
    expect(section.querySelector('#titulo-panel-admin')?.textContent).toContain('Editar evento');

    setField(section, 'admin-name', 'Jazz Fusión Edit');
    formOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await vi.waitFor(() => expect(onEventSaved).toHaveBeenCalledWith(saved));
    expect(updateSpy).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ name: 'Jazz Fusión Edit' }),
    );
    expect(updateSpy.mock.calls[0][1]).not.toHaveProperty('cityId');
  });

  it('editar con ciudad y estado ausentes deja los selects sin selección', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    const { section } = openPanel({ cities: [{ id: 1, name: 'Bogotá' }] });

    section.dispatchEvent(
      new CustomEvent('admin:edit', {
        detail: buildEvent({ cityId: 2, status: EventStatus.LIVE }),
      }),
    );
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    expect((section.querySelector('#admin-city') as HTMLSelectElement).value).toBe('');
    expect((section.querySelector('#admin-status') as HTMLSelectElement).value).toBe(
      EventStatus.SCHEDULED,
    );
  });

  it('editar precarga el checkbox "Destacado"', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    const { section } = openPanel();

    section.dispatchEvent(
      new CustomEvent('admin:edit', { detail: buildEvent({ featured: true }) }),
    );
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    expect((section.querySelector('#admin-featured') as HTMLInputElement).checked).toBe(true);
  });

  it('Salir cierra sesión, limpia el formulario y actualiza el estado', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    const { section } = openPanel();
    expect(section.querySelector('#admin-estado')?.textContent).toBe('Sesión activa');

    (section.querySelector('#btn-nuevo-evento') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    (section.querySelector('#btn-salir-admin') as HTMLButtonElement).click();

    expect(AdminAuthService.isLoggedIn()).toBe(false);
    expect(section.querySelector('#admin-estado')?.textContent).toBe('Sin sesión');
    expect((section.querySelector('#btn-salir-admin') as HTMLButtonElement).hidden).toBe(true);
    expect(formVisible(section)).toBe(false);
  });

  it('muestra el mensaje de un error genérico', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    vi.spyOn(EventService, 'createEvent').mockRejectedValue(new Error('boom genérico'));
    const { section } = openPanel();

    (section.querySelector('#btn-nuevo-evento') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    fillValidForm(section);
    formOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await vi.waitFor(() =>
      expect(
        (section.querySelector('#bloque-admin-error') as HTMLElement).textContent,
      ).toContain('boom genérico'),
    );
    expect(formVisible(section)).toBe(true);
  });

  it('muestra el mensaje por defecto si el error no es una instancia de Error', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    vi.spyOn(EventService, 'createEvent').mockRejectedValue('raw-string');
    const { section } = openPanel();

    (section.querySelector('#btn-nuevo-evento') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    fillValidForm(section);
    formOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await vi.waitFor(() =>
      expect(
        (section.querySelector('#bloque-admin-error') as HTMLElement).textContent,
      ).toContain('No fue posible guardar el evento.'),
    );
  });

  it('trata los AdminRequestError no-401 como genéricos', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    vi.spyOn(EventService, 'createEvent').mockRejectedValue(
      new AdminRequestError(409, 'conflicto server'),
    );
    const { section } = openPanel();

    (section.querySelector('#btn-nuevo-evento') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    fillValidForm(section);
    formOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await vi.waitFor(() =>
      expect(
        (section.querySelector('#bloque-admin-error') as HTMLElement).textContent,
      ).toContain('conflicto server'),
    );
  });

  it('reintenta guardar tras un 401 si el re-login tiene éxito', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    const saved = buildEvent({ id: 3 });
    const createSpy = vi
      .spyOn(EventService, 'createEvent')
      .mockRejectedValueOnce(new AdminRequestError(401, 'caducó'))
      .mockResolvedValueOnce(saved);
    promptMock.mockImplementation(() => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      return Promise.resolve(true);
    });
    const onEventSaved = vi.fn();
    const { section } = openPanel({ onEventSaved });

    (section.querySelector('#btn-nuevo-evento') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    fillValidForm(section);
    formOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await vi.waitFor(() => expect(onEventSaved).toHaveBeenCalledWith(saved));
    expect(createSpy).toHaveBeenCalledTimes(2);
    expect(AdminAuthService.isLoggedIn()).toBe(true);
    expect(formVisible(section)).toBe(false);
  });

  it('cancela el guardado si el re-login se rechaza', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    vi.spyOn(EventService, 'createEvent').mockRejectedValueOnce(
      new AdminRequestError(401, 'caducó'),
    );
    promptMock.mockResolvedValue(false);
    const { section } = openPanel();

    (section.querySelector('#btn-nuevo-evento') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    fillValidForm(section);
    formOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await vi.waitFor(() =>
      expect(
        (section.querySelector('#bloque-admin-error') as HTMLElement).textContent,
      ).toContain('Acceso cancelado'),
    );
  });

  it('muestra el error del reintento si el segundo intento falla con Error', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    vi.spyOn(EventService, 'createEvent')
      .mockRejectedValueOnce(new AdminRequestError(401, 'caducó'))
      .mockRejectedValueOnce(new Error('retry boom'));
    promptMock.mockResolvedValue(true);
    const { section } = openPanel();

    (section.querySelector('#btn-nuevo-evento') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    fillValidForm(section);
    formOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await vi.waitFor(() =>
      expect(
        (section.querySelector('#bloque-admin-error') as HTMLElement).textContent,
      ).toContain('retry boom'),
    );
  });

  it('muestra el mensaje por defecto si el reintento falla sin Error', async () => {
    sessionStorage.setItem('ticketera.admin.token', 'admin-token');
    vi.spyOn(EventService, 'createEvent')
      .mockRejectedValueOnce(new AdminRequestError(401, 'caducó'))
      .mockRejectedValueOnce('oops');
    promptMock.mockResolvedValue(true);
    const { section } = openPanel();

    (section.querySelector('#btn-nuevo-evento') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(formVisible(section)).toBe(true));

    fillValidForm(section);
    formOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await vi.waitFor(() =>
      expect(
        (section.querySelector('#bloque-admin-error') as HTMLElement).textContent,
      ).toContain('No fue posible guardar el evento.'),
    );
  });

  describe('gestión de ciudades', () => {
    const cityFormVisible = (section: HTMLElement): boolean => {
      const container = section.querySelector('#contenedor-form-admin') as HTMLElement;
      return !container.classList.contains('hidden') &&
        container.querySelector('#form-admin-ciudad') !== null;
    };

    const fillCityForm = (section: HTMLElement, code: string, name: string): void => {
      setField(section, 'admin-city-code', code);
      setField(section, 'admin-city-name', name);
    };

    const cityFormOf = (section: HTMLElement): HTMLFormElement =>
      section.querySelector('#form-admin-ciudad') as HTMLFormElement;

    it('validateCityForm rechaza cada campo inválido', () => {
      expect(validateCityForm({ code: '', name: 'Lima' })).toContain('El código');
      expect(validateCityForm({ code: 'lim', name: 'Lima' })).toContain('mayúsculas');
      expect(validateCityForm({ code: 'BOG', name: '  ' })).toContain('El nombre');
      expect(validateCityForm({ code: 'BOG', name: 'Bogotá' })).toBeNull();
    });

    it('toCityPayload normaliza el código y recorta el nombre', () => {
      expect(toCityPayload({ code: '  lim ', name: ' Lima ' }, null)).toEqual({
        code: 'LIM',
        name: 'Lima',
      });
    });

    it('abre el formulario "Nueva ciudad" tras iniciar sesión', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      const { section } = openPanel();

      (section.querySelector('#btn-nueva-ciudad') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(cityFormVisible(section)).toBe(true));

      expect(section.querySelector('#form-admin-ciudad')?.textContent).toContain('Crear nueva ciudad');
      expect(section.querySelector('#titulo-panel-admin')?.textContent).toContain('Nueva ciudad');
    });

    it('no abre el formulario de ciudad si el login se cancela', async () => {
      sessionStorage.clear();
      promptMock.mockResolvedValue(false);
      const { section } = openPanel();

      (section.querySelector('#btn-nueva-ciudad') as HTMLButtonElement).click();
      await flush();

      expect(cityFormVisible(section)).toBe(false);
    });

    it('crea una ciudad y la agrega a la lista', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      const savedCity = { id: 4, code: 'MAD', name: 'Madrid' };
      const createCitySpy = vi
        .spyOn(EventService, 'createCity')
        .mockResolvedValue(savedCity);
      const onCitySaved = vi.fn();
      const { section } = openPanel({ onCitySaved });

      (section.querySelector('#btn-nueva-ciudad') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(cityFormVisible(section)).toBe(true));

      fillCityForm(section, 'MAD', 'Madrid');
      cityFormOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() => expect(onCitySaved).toHaveBeenCalledWith(savedCity));
      expect(createCitySpy).toHaveBeenCalledWith({ code: 'MAD', name: 'Madrid' });
      expect(cityFormVisible(section)).toBe(false);
    });

    it('ordena la lista al guardar una ciudad cuando hay varias ciudades', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'getAllCities').mockResolvedValue([
        { id: 1, code: 'BOG', name: 'Bogotá' },
        { id: 2, code: 'LIM', name: 'Lima' },
      ]);
      const savedCity = { id: 4, code: 'MAD', name: 'Madrid' };
      const createCitySpy = vi.spyOn(EventService, 'createCity').mockResolvedValue(savedCity);
      const onCitySaved = vi.fn();
      const { section } = openPanel({ onCitySaved });

      await vi.waitFor(() => {
        expect(section.querySelectorAll('.btn-editar-ciudad').length).toBe(2);
      });

      (section.querySelector('#btn-nueva-ciudad') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(cityFormVisible(section)).toBe(true));
      fillCityForm(section, 'MAD', 'Madrid');
      cityFormOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() => expect(onCitySaved).toHaveBeenCalledWith(savedCity));
      expect(createCitySpy).toHaveBeenCalledWith({ code: 'MAD', name: 'Madrid' });
      expect(section.querySelector('#contenedor-ciudades')?.textContent).toContain('Madrid');
    });

    it('ordena la lista al reintentar guardar una ciudad con varias ciudades', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'getAllCities').mockResolvedValue([
        { id: 1, code: 'BOG', name: 'Bogotá' },
        { id: 2, code: 'LIM', name: 'Lima' },
      ]);
      const savedCity = { id: 5, code: 'BOG', name: 'Bogotá Actualizada' };
      const createCitySpy = vi
        .spyOn(EventService, 'createCity')
        .mockRejectedValueOnce(new AdminRequestError(401, 'caducó'))
        .mockResolvedValueOnce(savedCity);
      promptMock.mockImplementation(() => {
        sessionStorage.setItem('ticketera.admin.token', 'nuevo-token');
        return Promise.resolve(true);
      });
      const onCitySaved = vi.fn();
      const { section } = openPanel({ onCitySaved });

      await vi.waitFor(() => {
        expect(section.querySelectorAll('.btn-editar-ciudad').length).toBe(2);
      });

      (section.querySelector('#btn-nueva-ciudad') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(cityFormVisible(section)).toBe(true));
      fillCityForm(section, 'BOG', 'Bogotá Actualizada');
      cityFormOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() => expect(onCitySaved).toHaveBeenCalledWith(savedCity));
      expect(createCitySpy).toHaveBeenCalledTimes(2);
      expect(section.querySelector('#contenedor-ciudades')?.textContent).toContain('Bogotá Actualizada');
    });

    it('muestra error de validación de ciudad y no llama al servicio', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      const createCitySpy = vi.spyOn(EventService, 'createCity');
      const { section } = openPanel();

      (section.querySelector('#btn-nueva-ciudad') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(cityFormVisible(section)).toBe(true));

      fillCityForm(section, 'lim', 'Lima');
      cityFormOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      const errorBlock = section.querySelector('#bloque-admin-ciudad-error') as HTMLElement;
      await vi.waitFor(() => {
        expect(errorBlock.textContent).toContain('mayúsculas');
      });
      expect(errorBlock.classList.contains('hidden')).toBe(false);
      expect(createCitySpy).not.toHaveBeenCalled();
    });

    it('renderiza las ciudades con botones de editar y eliminar', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'getAllCities').mockResolvedValue([
        { id: 1, code: 'BOG', name: 'Bogotá' },
        { id: 2, code: 'LIM', name: 'Lima' },
      ]);
      const { section } = openPanel();

      await vi.waitFor(() => {
        expect(section.querySelectorAll('.btn-editar-ciudad').length).toBe(2);
      });
      expect(section.querySelector('#contenedor-ciudades')?.textContent).toContain('Bogotá');
      expect(section.querySelector('#contenedor-ciudades')?.textContent).toContain('Lima');
    });

    it('edita una ciudad precargando los valores', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'getAllCities').mockResolvedValue([
        { id: 2, code: 'LIM', name: 'Lima' },
      ]);
      const savedCity = { id: 2, code: 'LIM', name: 'Lima Metropolitana' };
      const updateCitySpy = vi.spyOn(EventService, 'updateCity').mockResolvedValue(savedCity);
      const onCitySaved = vi.fn();
      const { section } = openPanel({ onCitySaved });

      await vi.waitFor(() => {
        expect(section.querySelectorAll('.btn-editar-ciudad').length).toBe(1);
      });
      (section.querySelector('.btn-editar-ciudad') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(cityFormVisible(section)).toBe(true));

      expect((section.querySelector('#admin-city-code') as HTMLInputElement).value).toBe('LIM');
      expect((section.querySelector('#admin-city-name') as HTMLInputElement).value).toBe('Lima');
      expect(section.querySelector('#form-admin-ciudad')?.textContent).toContain('Editar: Lima');

      fillCityForm(section, 'LIM', 'Lima Metropolitana');
      cityFormOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() => expect(onCitySaved).toHaveBeenCalledWith(savedCity));
      expect(updateCitySpy).toHaveBeenCalledWith(2, { code: 'LIM', name: 'Lima Metropolitana' });
      expect(cityFormVisible(section)).toBe(false);
    });

    it('elimina una ciudad tras confirmar', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'getAllCities').mockResolvedValue([
        { id: 1, code: 'BOG', name: 'Bogotá' },
      ]);
      const deleteSpy = vi.spyOn(EventService, 'deleteCity').mockResolvedValue(undefined);
      const onCityDeleted = vi.fn();
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      const { section } = openPanel({ onCityDeleted });

      await vi.waitFor(() => {
        expect(section.querySelectorAll('.btn-eliminar-ciudad').length).toBe(1);
      });
      (section.querySelector('.btn-eliminar-ciudad') as HTMLButtonElement).click();

      await vi.waitFor(() => expect(onCityDeleted).toHaveBeenCalledWith(1));
      expect(deleteSpy).toHaveBeenCalledWith(1);
    });

    it('no elimina la ciudad si se cancela el confirm', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'getAllCities').mockResolvedValue([
        { id: 1, code: 'BOG', name: 'Bogotá' },
      ]);
      const deleteSpy = vi.spyOn(EventService, 'deleteCity');
      vi.spyOn(window, 'confirm').mockReturnValue(false);
      const { section } = openPanel();

      await vi.waitFor(() => {
        expect(section.querySelectorAll('.btn-eliminar-ciudad').length).toBe(1);
      });
      (section.querySelector('.btn-eliminar-ciudad') as HTMLButtonElement).click();
      await flush();

      expect(deleteSpy).not.toHaveBeenCalled();
    });

    it('muestra el mensaje al fallar la eliminación de una ciudad', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'getAllCities').mockResolvedValue([
        { id: 1, code: 'BOG', name: 'Bogotá' },
      ]);
      vi.spyOn(EventService, 'deleteCity').mockRejectedValue(new Error('boom ciudad'));
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
      const { section } = openPanel();

      await vi.waitFor(() => {
        expect(section.querySelectorAll('.btn-eliminar-ciudad').length).toBe(1);
      });
      (section.querySelector('.btn-eliminar-ciudad') as HTMLButtonElement).click();

      await vi.waitFor(() => expect(alertSpy).toHaveBeenCalled());
      expect(alertSpy.mock.calls[0][0]).toContain('boom ciudad');
    });

    it('reintenta eliminar tras un 401 con re-login exitoso', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'getAllCities').mockResolvedValue([
        { id: 1, code: 'BOG', name: 'Bogotá' },
      ]);
      const deleteSpy = vi
        .spyOn(EventService, 'deleteCity')
        .mockRejectedValueOnce(new AdminRequestError(401, 'caducó'))
        .mockResolvedValueOnce(undefined);
      promptMock.mockImplementation(() => {
        sessionStorage.setItem('ticketera.admin.token', 'nuevo-token');
        return Promise.resolve(true);
      });
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      const onCityDeleted = vi.fn();
      const { section } = openPanel({ onCityDeleted });

      await vi.waitFor(() => {
        expect(section.querySelectorAll('.btn-eliminar-ciudad').length).toBe(1);
      });
      (section.querySelector('.btn-eliminar-ciudad') as HTMLButtonElement).click();

      await vi.waitFor(() => expect(onCityDeleted).toHaveBeenCalledWith(1));
      expect(deleteSpy).toHaveBeenCalledTimes(2);
    });

    it('cancela la eliminación si el re-login de ciudad se rechaza', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'getAllCities').mockResolvedValue([
        { id: 1, code: 'BOG', name: 'Bogotá' },
      ]);
      vi.spyOn(EventService, 'deleteCity').mockRejectedValueOnce(
        new AdminRequestError(401, 'caducó'),
      );
      promptMock.mockResolvedValue(false);
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      const { section } = openPanel();

      await vi.waitFor(() => {
        expect(section.querySelectorAll('.btn-eliminar-ciudad').length).toBe(1);
      });
      (section.querySelector('.btn-eliminar-ciudad') as HTMLButtonElement).click();
      await flush();

      expect(section.querySelectorAll('.btn-eliminar-ciudad').length).toBe(1);
    });

    it('muestra el error del reintento al fallar la eliminación de ciudad', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'getAllCities').mockResolvedValue([
        { id: 1, code: 'BOG', name: 'Bogotá' },
      ]);
      vi.spyOn(EventService, 'deleteCity')
        .mockRejectedValueOnce(new AdminRequestError(401, 'caducó'))
        .mockRejectedValueOnce(new Error('retry boom'));
      promptMock.mockResolvedValue(true);
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
      const { section } = openPanel();

      await vi.waitFor(() => {
        expect(section.querySelectorAll('.btn-eliminar-ciudad').length).toBe(1);
      });
      (section.querySelector('.btn-eliminar-ciudad') as HTMLButtonElement).click();

      await vi.waitFor(() => expect(alertSpy).toHaveBeenCalled());
      expect(alertSpy.mock.calls[0][0]).toContain('retry boom');
    });

    it('reintenta guardar una ciudad tras un 401 con re-login exitoso', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      const savedCity = { id: 5, code: 'BOG', name: 'Bogotá' };
      const createCitySpy = vi
        .spyOn(EventService, 'createCity')
        .mockRejectedValueOnce(new AdminRequestError(401, 'caducó'))
        .mockResolvedValueOnce(savedCity);
      promptMock.mockImplementation(() => {
        sessionStorage.setItem('ticketera.admin.token', 'nuevo-token');
        return Promise.resolve(true);
      });
      const onCitySaved = vi.fn();
      const { section } = openPanel({ onCitySaved });

      (section.querySelector('#btn-nueva-ciudad') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(cityFormVisible(section)).toBe(true));
      fillCityForm(section, 'BOG', 'Bogotá');
      cityFormOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() => expect(onCitySaved).toHaveBeenCalledWith(savedCity));
      expect(createCitySpy).toHaveBeenCalledTimes(2);
      expect(cityFormVisible(section)).toBe(false);
    });

    it('muestra el error del reintento si falla el guardado de ciudad', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'createCity')
        .mockRejectedValueOnce(new AdminRequestError(401, 'caducó'))
        .mockRejectedValueOnce(new Error('retry boom'));
      promptMock.mockResolvedValue(true);
      const { section } = openPanel();

      (section.querySelector('#btn-nueva-ciudad') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(cityFormVisible(section)).toBe(true));
      fillCityForm(section, 'BOG', 'Bogotá');
      cityFormOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() =>
        expect(
          (section.querySelector('#bloque-admin-ciudad-error') as HTMLElement).textContent,
        ).toContain('retry boom'),
      );
      expect(cityFormVisible(section)).toBe(true);
    });

    it('cancela el guardado de ciudad si el re-login se rechaza', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'createCity').mockRejectedValueOnce(
        new AdminRequestError(401, 'caducó'),
      );
      promptMock.mockResolvedValue(false);
      const { section } = openPanel();

      (section.querySelector('#btn-nueva-ciudad') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(cityFormVisible(section)).toBe(true));
      fillCityForm(section, 'BOG', 'Bogotá');
      cityFormOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() =>
        expect(
          (section.querySelector('#bloque-admin-ciudad-error') as HTMLElement).textContent,
        ).toContain('Acceso cancelado'),
      );
    });

    it('muestra el mensaje al fallar el guardado de ciudad con error genérico', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'createCity').mockRejectedValue(new Error('boom genérico ciudad'));
      const { section } = openPanel();

      (section.querySelector('#btn-nueva-ciudad') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(cityFormVisible(section)).toBe(true));
      fillCityForm(section, 'BOG', 'Bogotá');
      cityFormOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() =>
        expect(
          (section.querySelector('#bloque-admin-ciudad-error') as HTMLElement).textContent,
        ).toContain('boom genérico ciudad'),
      );
    });

    it('muestra el mensaje por defecto si el guardado de ciudad falla sin Error', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'createCity').mockRejectedValue('raw-string-ciudad');
      const { section } = openPanel();

      (section.querySelector('#btn-nueva-ciudad') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(cityFormVisible(section)).toBe(true));
      fillCityForm(section, 'BOG', 'Bogotá');
      cityFormOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() =>
        expect(
          (section.querySelector('#bloque-admin-ciudad-error') as HTMLElement).textContent,
        ).toContain('No fue posible guardar la ciudad.'),
      );
      expect(cityFormVisible(section)).toBe(true);
    });

    it('muestra el mensaje por defecto si el reintento de guardado de ciudad falla sin Error', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'createCity')
        .mockRejectedValueOnce(new AdminRequestError(401, 'caducó'))
        .mockRejectedValueOnce('oops-ciudad');
      promptMock.mockResolvedValue(true);
      const { section } = openPanel();

      (section.querySelector('#btn-nueva-ciudad') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(cityFormVisible(section)).toBe(true));
      fillCityForm(section, 'BOG', 'Bogotá');
      cityFormOf(section).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() =>
        expect(
          (section.querySelector('#bloque-admin-ciudad-error') as HTMLElement).textContent,
        ).toContain('No fue posible guardar la ciudad.'),
      );
      expect(cityFormVisible(section)).toBe(true);
    });

    it('muestra el mensaje por defecto si la eliminación de ciudad falla sin Error', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'getAllCities').mockResolvedValue([
        { id: 1, code: 'BOG', name: 'Bogotá' },
      ]);
      vi.spyOn(EventService, 'deleteCity').mockRejectedValue('raw-delete');
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
      const { section } = openPanel();

      await vi.waitFor(() => {
        expect(section.querySelectorAll('.btn-eliminar-ciudad').length).toBe(1);
      });
      (section.querySelector('.btn-eliminar-ciudad') as HTMLButtonElement).click();

      await vi.waitFor(() => expect(alertSpy).toHaveBeenCalled());
      expect(alertSpy.mock.calls[0][0]).toContain('No fue posible eliminar la ciudad.');
    });

    it('muestra el mensaje por defecto si el reintento de eliminación falla sin Error', async () => {
      sessionStorage.setItem('ticketera.admin.token', 'admin-token');
      vi.spyOn(EventService, 'getAllCities').mockResolvedValue([
        { id: 1, code: 'BOG', name: 'Bogotá' },
      ]);
      vi.spyOn(EventService, 'deleteCity')
        .mockRejectedValueOnce(new AdminRequestError(401, 'caducó'))
        .mockRejectedValueOnce('raw-retry');
      promptMock.mockResolvedValue(true);
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
      const { section } = openPanel();

      await vi.waitFor(() => {
        expect(section.querySelectorAll('.btn-eliminar-ciudad').length).toBe(1);
      });
      (section.querySelector('.btn-eliminar-ciudad') as HTMLButtonElement).click();

      await vi.waitFor(() => expect(alertSpy).toHaveBeenCalled());
      expect(alertSpy.mock.calls[0][0]).toContain('No fue posible eliminar la ciudad.');
    });
  });
});