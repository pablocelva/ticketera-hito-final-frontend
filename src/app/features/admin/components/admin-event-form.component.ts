import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule, Save, X } from 'lucide-angular';
import { EventStatus, type City, type Event } from '../../../core/models';
import {
  EventService,
  type CreateEventPayload,
  type UpdateEventPayload,
} from '../../../core/services/event.service';
import { EVENT_STATUS_LABELS } from '../../../shared/utils/event-filter.utils';

const ADMIN_EDITABLE_STATUSES: EventStatus[] = [
  EventStatus.SCHEDULED,
  EventStatus.ON_SALE,
  EventStatus.SOLD_OUT,
  EventStatus.CANCELED,
];

function toDateInputValue(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

@Component({
  selector: 'app-admin-event-form',
  imports: [ReactiveFormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      aria-labelledby="admin-event-form-title"
      class="animate-fade-up rounded-2xl bg-zinc-950 border border-violet-600/40 p-6 space-y-5"
    >
      <div class="flex items-center justify-between">
        <h3 id="admin-event-form-title" class="text-base font-black uppercase tracking-wider text-white">
          {{ editingEvent() ? 'Editar Evento' : 'Nuevo Evento' }}
        </h3>
        <button
          type="button"
          (click)="cancelled.emit()"
          aria-label="Cerrar editor de evento"
          class="text-zinc-400 hover:text-white p-1 cursor-pointer"
        >
          <lucide-icon [img]="XIcon" class="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="grid grid-cols-1 md:grid-cols-2 gap-4" novalidate>
        <div class="space-y-1">
          <label for="ev-name" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
            Nombre del evento
          </label>
          <input
            id="ev-name"
            type="text"
            formControlName="name"
            class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-600"
          />
        </div>

        <div class="space-y-1">
          <label for="ev-artist" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
            Artista
          </label>
          <input
            id="ev-artist"
            type="text"
            formControlName="artist"
            class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-600"
          />
        </div>

        <div class="space-y-1">
          <label for="ev-venue" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
            Lugar / Venue
          </label>
          <input
            id="ev-venue"
            type="text"
            formControlName="venue"
            class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-600"
          />
        </div>

        <div class="space-y-1">
          <label for="ev-city" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
            Ciudad
          </label>
          <select
            id="ev-city"
            formControlName="cityId"
            class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-600"
          >
            <option [ngValue]="0" disabled>Selecciona una ciudad</option>
            @for (city of cities(); track city.id) {
              <option [ngValue]="city.id">{{ city.name }}</option>
            }
          </select>
        </div>

        <div class="space-y-1">
          <label for="ev-date" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
            Fecha
          </label>
          <input
            id="ev-date"
            type="date"
            formControlName="eventDate"
            class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-600"
          />
        </div>

        <div class="space-y-1">
          <label for="ev-time" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
            Hora
          </label>
          <input
            id="ev-time"
            type="time"
            formControlName="eventTime"
            class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-600"
          />
        </div>

        <div class="space-y-1">
          <label for="ev-capacity" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
            Capacidad
          </label>
          <input
            id="ev-capacity"
            type="number"
            min="1"
            formControlName="capacity"
            class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-600"
          />
        </div>

        <div class="space-y-1">
          <label for="ev-price" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
            Precio (CLP)
          </label>
          <input
            id="ev-price"
            type="number"
            min="0"
            formControlName="price"
            class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-600"
          />
        </div>

        <div class="space-y-1">
          <label for="ev-status" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
            Estado
          </label>
          <select
            id="ev-status"
            formControlName="status"
            class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-600"
          >
            @for (st of editableStatuses; track st) {
              <option [value]="st">{{ statusLabels[st] }}</option>
            }
          </select>
        </div>

        <div class="space-y-1">
          <label for="ev-image" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
            URL de imagen (opcional)
          </label>
          <input
            id="ev-image"
            type="url"
            formControlName="imageUrl"
            placeholder="https://..."
            class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600"
          />
        </div>

        <div class="md:col-span-2 flex items-center gap-2 pt-1">
          <input
            id="ev-featured"
            type="checkbox"
            formControlName="featured"
            class="rounded bg-zinc-900 border-zinc-700 text-violet-600 focus:ring-violet-600"
          />
          <label for="ev-featured" class="text-xs font-bold text-zinc-300">
            Marcar como evento destacado en portada
          </label>
        </div>

        @if (errorMessage()) {
          <div
            role="alert"
            aria-live="polite"
            class="md:col-span-2 text-xs font-bold text-red-400 bg-red-950/70 border border-red-800/80 rounded-lg p-3"
          >
            {{ errorMessage() }}
          </div>
        }

        <div class="md:col-span-2 flex justify-end gap-3 pt-3 border-t border-zinc-800">
          <button
            type="button"
            (click)="cancelled.emit()"
            class="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-300 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            [disabled]="submitting()"
            class="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
          >
            <lucide-icon [img]="SaveIcon" class="w-4 h-4" aria-hidden="true" />
            <span>{{ submitting() ? 'Guardando...' : 'Guardar Evento' }}</span>
          </button>
        </div>
      </form>
    </section>
  `,
})
export class AdminEventFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly eventService = inject(EventService);

  readonly cities = input<City[]>([]);
  readonly editingEvent = input<Event | null>(null);
  readonly saved = output<Event>();
  readonly cancelled = output<void>();

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly editableStatuses = ADMIN_EDITABLE_STATUSES;
  protected readonly statusLabels = EVENT_STATUS_LABELS;
  protected readonly SaveIcon = Save;
  protected readonly XIcon = X;

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    artist: ['', [Validators.required]],
    venue: ['', [Validators.required]],
    cityId: [0, [Validators.required, Validators.min(1)]],
    eventDate: [toDateInputValue(new Date()), [Validators.required]],
    eventTime: ['20:00', [Validators.required]],
    capacity: [100, [Validators.required, Validators.min(1)]],
    price: [15000, [Validators.required, Validators.min(0)]],
    imageUrl: [''],
    featured: [false],
    status: [EventStatus.ON_SALE],
  });

  constructor() {
    effect(() => {
      const ev = this.editingEvent();
      this.errorMessage.set(null);
      if (ev) {
        this.form.patchValue({
          name: ev.name,
          artist: ev.artist,
          venue: ev.venue,
          cityId: ev.cityId,
          eventDate: toDateInputValue(ev.eventDate),
          eventTime: ev.eventTime,
          capacity: ev.capacity,
          price: ev.price,
          imageUrl: ev.imageUrl ?? '',
          featured: ev.featured,
          status: ev.status,
        });
      } else {
        this.form.reset({
          name: '',
          artist: '',
          venue: '',
          cityId: this.cities()[0]?.id ?? 0,
          eventDate: toDateInputValue(new Date()),
          eventTime: '20:00',
          capacity: 100,
          price: 15000,
          imageUrl: '',
          featured: false,
          status: EventStatus.ON_SALE,
        });
      }
    });
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.errorMessage.set('Completa todos los campos obligatorios con valores válidos.');
      return;
    }

    const raw = this.form.getRawValue();
    this.submitting.set(true);
    this.errorMessage.set(null);

    const existing = this.editingEvent();
    const request$ = existing
      ? this.eventService.updateEvent(existing.id, {
          name: raw.name.trim(),
          artist: raw.artist.trim(),
          venue: raw.venue.trim(),
          eventDate: raw.eventDate,
          eventTime: raw.eventTime,
          capacity: Number(raw.capacity),
          price: Number(raw.price),
          imageUrl: raw.imageUrl.trim(),
          featured: raw.featured,
          status: raw.status,
        } satisfies UpdateEventPayload)
      : this.eventService.createEvent({
          cityId: Number(raw.cityId),
          name: raw.name.trim(),
          artist: raw.artist.trim(),
          venue: raw.venue.trim(),
          eventDate: raw.eventDate,
          eventTime: raw.eventTime,
          capacity: Number(raw.capacity),
          price: Number(raw.price),
          imageUrl: raw.imageUrl.trim(),
          featured: raw.featured,
          status: raw.status,
        } satisfies CreateEventPayload);

    request$.subscribe({
      next: (savedEvent) => {
        this.submitting.set(false);
        this.saved.emit(savedEvent);
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.errorMessage.set(
          err instanceof Error ? err.message : 'No se pudo guardar el evento.',
        );
      },
    });
  }
}
