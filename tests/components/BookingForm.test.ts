import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createBookingFormElement, getEventDisplayName } from '../../src/components/BookingForm/BookingForm';
import { BookingStatus, EventStatus, type Event, type Booking } from '../../src/models';

vi.mock('../../src/services/booking.service', () => ({
  BookingService: { createBooking: vi.fn() },
}));

import { BookingService } from '../../src/services/booking.service';

const mockedCreateBooking = vi.mocked(BookingService.createBooking);

const mockEvent: Event = {
  id: 1,
  code: 'evt-1',
  cityId: 1,
  cityName: 'Bogotá',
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
};

function fillInputs(
  el: HTMLElement,
  values: { name?: string; email?: string; quantity?: string },
): void {
  const nameInput = el.querySelector('#txt-nombre') as HTMLInputElement | null;
  const emailInput = el.querySelector('#txt-email') as HTMLInputElement | null;
  const quantityInput = el.querySelector('#txt-cantidad') as HTMLInputElement | null;
  if (nameInput && values.name !== undefined) nameInput.value = values.name;
  if (emailInput && values.email !== undefined) emailInput.value = values.email;
  if (quantityInput && values.quantity !== undefined) quantityInput.value = values.quantity;
}

function submitForm(el: HTMLElement): void {
  const form = el.querySelector('#form-reserva') as HTMLFormElement | null;
  form?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
}

describe('BookingForm Component', () => {
  beforeEach(() => {
    mockedCreateBooking.mockReset();
  });

  it('debe mostrar error de validación cuando el nombre está vacío', () => {
    const el = createBookingFormElement(mockEvent);
    fillInputs(el, { email: 'fan@correo.com', quantity: '2' });
    submitForm(el);

    const errorBlock = el.querySelector('#bloque-error') as HTMLElement | null;
    expect(errorBlock?.classList.contains('hidden')).toBe(false);
    expect(errorBlock?.textContent).toContain('El nombre es requerido.');
  });

  it('debe mostrar error cuando el email es inválido', () => {
    const el = createBookingFormElement(mockEvent);
    fillInputs(el, { name: 'Ana', email: 'correo-invalido', quantity: '2' });
    submitForm(el);

    const errorBlock = el.querySelector('#bloque-error') as HTMLElement | null;
    expect(errorBlock?.textContent).toContain('correo electrónico válido');
  });

  it('debe mostrar error cuando la cantidad está fuera de rango', () => {
    const el = createBookingFormElement(mockEvent);
    fillInputs(el, { name: 'Ana', email: 'fan@correo.com', quantity: '25' });
    submitForm(el);

    const errorBlock = el.querySelector('#bloque-error') as HTMLElement | null;
    expect(errorBlock?.textContent).toContain('entre 1 y 10');
  });

  it('debe inyectar feedback de carga durante el envío y confirmar al finalizar', async () => {
    let resolveBooking: (b: Booking) => void = () => undefined;
    mockedCreateBooking.mockImplementation(
      () =>
        new Promise<Booking>((resolve) => {
          resolveBooking = resolve;
        }),
    );

    const onSuccess = vi.fn();
    const el = createBookingFormElement(mockEvent, onSuccess);
    const button = el.querySelector('#btn-reservar') as HTMLButtonElement | null;

    fillInputs(el, { name: 'Ana', email: 'fan@correo.com', quantity: '2' });
    submitForm(el);

    // Estado de carga (feedback continuo, Pilar 3)
    expect(button?.disabled).toBe(true);
    expect(button?.textContent).toContain('Procesando reserva');

    resolveBooking({
      id: 'bk-1',
      eventId: 'evt-1',
      customerName: 'Ana',
      customerEmail: 'fan@correo.com',
      quantity: 2,
      unitPrice: 45000,
      totalPrice: 90000,
      status: BookingStatus.CONFIRMED,
      createdAt: new Date(),
    });

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(el.textContent).toContain('¡Reserva Confirmada!');
    expect(el.textContent).toContain('2 entrada(s)');
  });

  it('debe mostrar el error del servidor (409) sin confirmar', async () => {
    mockedCreateBooking.mockRejectedValue(
      new Error('No hay entradas suficientes para el evento seleccionado.'),
    );

    const onSuccess = vi.fn();
    const el = createBookingFormElement(mockEvent, onSuccess);

    fillInputs(el, { name: 'Ana', email: 'fan@correo.com', quantity: '2' });
    submitForm(el);

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(onSuccess).not.toHaveBeenCalled();
    const errorBlock = el.querySelector('#bloque-error') as HTMLElement | null;
    expect(errorBlock?.classList.contains('hidden')).toBe(false);
    expect(errorBlock?.textContent).toContain('No hay entradas suficientes');
  });

  it('debe omitir la insignia del evento cuando no hay evento seleccionado', () => {
    const el = createBookingFormElement();
    expect(el.textContent).not.toContain('SELECCIONADO');
    const form = el.querySelector('#form-reserva') as HTMLFormElement | null;
    expect(form?.getAttribute('data-event-id')).toBe('');
  });

  it('debe mostrar el nombre del evento como "artista - evento" en la insignia', () => {
    const el = createBookingFormElement(mockEvent);
    expect(el.textContent).toContain('Los Sintetizadores - Noche Electrónica');
  });

  it('getEventDisplayName usa solo el título cuando no hay artista', () => {
    const eventSinArtista: Event = {
      ...mockEvent,
      artist: '   ',
    };
    expect(getEventDisplayName(eventSinArtista)).toBe('Noche Electrónica');
    expect(getEventDisplayName(mockEvent)).toBe('Los Sintetizadores - Noche Electrónica');
  });

  it('debe mostrar error cuando el email está vacío', () => {
    const el = createBookingFormElement(mockEvent);
    fillInputs(el, { name: 'Ana', quantity: '2' });
    submitForm(el);

    const errorBlock = el.querySelector('#bloque-error') as HTMLElement | null;
    expect(errorBlock?.textContent).toContain('El correo electrónico es requerido.');
  });

  it('debe mostrar error cuando la cantidad está vacía', () => {
    const el = createBookingFormElement(mockEvent);
    fillInputs(el, { name: 'Ana', email: 'fan@correo.com' });
    submitForm(el);

    const errorBlock = el.querySelector('#bloque-error') as HTMLElement | null;
    expect(errorBlock?.textContent).toContain('Ingresa la cantidad de entradas.');
  });

  it('debe mostrar error cuando la cantidad no es un número', () => {
    const el = createBookingFormElement(mockEvent);
    fillInputs(el, { name: 'Ana', email: 'fan@correo.com', quantity: 'abc' });
    submitForm(el);

    const errorBlock = el.querySelector('#bloque-error') as HTMLElement | null;
    expect(errorBlock?.textContent).toContain('Ingresa la cantidad de entradas.');
  });

  it('debe pedir seleccionar un evento si no hay evento', () => {
    const el = createBookingFormElement();
    fillInputs(el, { name: 'Ana', email: 'fan@correo.com', quantity: '2' });
    submitForm(el);

    const errorBlock = el.querySelector('#bloque-error') as HTMLElement | null;
    expect(errorBlock?.textContent).toContain('Selecciona un evento para reservar.');
  });

  it('debe confirmar sin callback de éxito cuando no se provee', async () => {
    mockedCreateBooking.mockResolvedValue({
      id: 'bk-9',
      eventId: 'evt-1',
      customerName: 'Ana',
      customerEmail: 'fan@correo.com',
      quantity: 2,
      unitPrice: 45000,
      totalPrice: 90000,
      status: BookingStatus.CONFIRMED,
      createdAt: new Date(),
    });

    const el = createBookingFormElement(mockEvent);

    fillInputs(el, { name: 'Ana', email: 'fan@correo.com', quantity: '2' });
    submitForm(el);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(el.textContent).toContain('¡Reserva Confirmada!');
  });

  it('debe mostrar un mensaje genérico cuando el error no es una instancia de Error', async () => {
    mockedCreateBooking.mockRejectedValue('fallo plano');

    const el = createBookingFormElement(mockEvent);

    fillInputs(el, { name: 'Ana', email: 'fan@correo.com', quantity: '2' });
    submitForm(el);
    await new Promise((resolve) => setTimeout(resolve, 0));

    const errorBlock = el.querySelector('#bloque-error') as HTMLElement | null;
    expect(errorBlock?.textContent).toContain('No fue posible completar la reserva.');
  });

  it('debe permitir hacer otra reserva tras confirmar', async () => {
    mockedCreateBooking.mockResolvedValue({
      id: 'bk-7',
      eventId: 'evt-1',
      customerName: 'Ana',
      customerEmail: 'fan@correo.com',
      quantity: 2,
      unitPrice: 45000,
      totalPrice: 90000,
      status: BookingStatus.CONFIRMED,
      createdAt: new Date(),
    });

    const el = createBookingFormElement(mockEvent);
    document.body.appendChild(el);

    fillInputs(el, { name: 'Ana', email: 'fan@correo.com', quantity: '2' });
    submitForm(el);
    await new Promise((resolve) => setTimeout(resolve, 0));

    const btnNuevaReserva = el.querySelector('#btn-nueva-reserva') as HTMLButtonElement | null;
    btnNuevaReserva?.dispatchEvent(new Event('click', { bubbles: true }));

    const freshForm = document.body.querySelector('#form-reserva');
    expect(freshForm).not.toBeNull();
    expect(freshForm?.getAttribute('data-event-id')).toBe('1');

    document.body.innerHTML = '';
  });

  it('debe enviar el eventId como número (id del backend, no el code)', async () => {
    mockedCreateBooking.mockResolvedValue({
      id: 'bk-3',
      eventId: '1',
      customerName: 'Ana',
      customerEmail: 'fan@correo.com',
      quantity: 2,
      unitPrice: 45000,
      totalPrice: 90000,
      status: BookingStatus.CONFIRMED,
      createdAt: new Date(),
    });

    const el = createBookingFormElement(mockEvent);
    fillInputs(el, { name: 'Ana', email: 'fan@correo.com', quantity: '2' });
    submitForm(el);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(mockedCreateBooking).toHaveBeenCalledWith(
      expect.objectContaining({ eventId: 1 }),
    );
  });
});