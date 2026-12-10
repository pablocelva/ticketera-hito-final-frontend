import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule, MapPin, Plus, Trash2 } from 'lucide-angular';
import type { City } from '../../../core/models';
import { EventService } from '../../../core/services/event.service';

@Component({
  selector: 'app-admin-city-manager',
  imports: [ReactiveFormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      aria-labelledby="admin-cities-title"
      class="rounded-2xl bg-zinc-950 border border-zinc-800 p-5 space-y-4"
    >
      <div class="flex items-center gap-2">
        <lucide-icon [img]="MapPinIcon" class="w-4 h-4 text-violet-400" aria-hidden="true" />
        <h3 id="admin-cities-title" class="text-sm font-black uppercase tracking-wider text-white">
          Gestión de Ciudades
        </h3>
      </div>

      <form [formGroup]="form" (ngSubmit)="onCreate()" class="flex flex-wrap gap-2" novalidate>
        <input
          type="text"
          formControlName="code"
          placeholder="Código (ej: SCL)"
          aria-label="Código de ciudad"
          class="w-32 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-violet-600"
        />
        <input
          type="text"
          formControlName="name"
          placeholder="Nombre de la ciudad"
          aria-label="Nombre de ciudad"
          class="flex-1 min-w-44 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-violet-600"
        />
        <button
          type="submit"
          [disabled]="submitting()"
          class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
        >
          <lucide-icon [img]="PlusIcon" class="w-3.5 h-3.5" aria-hidden="true" />
          <span>Agregar</span>
        </button>
      </form>

      @if (errorMessage()) {
        <div role="alert" aria-live="polite" class="text-xs font-bold text-red-400">
          {{ errorMessage() }}
        </div>
      }

      <ul class="divide-y divide-zinc-800/80">
        @for (city of cities(); track city.id) {
          <li class="py-2.5 flex items-center justify-between gap-2 text-xs">
            <span class="text-zinc-200">
              <strong class="font-mono text-violet-400 mr-2">{{ city.code }}</strong>
              {{ city.name }}
            </span>
            <button
              type="button"
              (click)="onDelete(city.id)"
              [attr.aria-label]="'Eliminar ciudad ' + city.name"
              class="text-zinc-400 hover:text-red-400 p-1 transition-colors cursor-pointer"
            >
              <lucide-icon [img]="TrashIcon" class="w-4 h-4" aria-hidden="true" />
            </button>
          </li>
        }
      </ul>
    </section>
  `,
})
export class AdminCityManagerComponent {
  private readonly fb = inject(FormBuilder);
  private readonly eventService = inject(EventService);

  readonly cities = input<City[]>([]);
  readonly changed = output<void>();

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly MapPinIcon = MapPin;
  protected readonly PlusIcon = Plus;
  protected readonly TrashIcon = Trash2;

  protected readonly form = this.fb.nonNullable.group({
    code: ['', [Validators.required]],
    name: ['', [Validators.required]],
  });

  protected onCreate(): void {
    const { code, name } = this.form.getRawValue();
    if (code.trim() === '' || name.trim() === '') {
      this.errorMessage.set('Código y nombre de ciudad son obligatorios.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.eventService.createCity({ code: code.trim().toUpperCase(), name: name.trim() }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.form.reset();
        this.changed.emit();
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.errorMessage.set(err instanceof Error ? err.message : 'Error al crear la ciudad.');
      },
    });
  }

  protected onDelete(id: number): void {
    this.errorMessage.set(null);
    this.eventService.deleteCity(id).subscribe({
      next: () => this.changed.emit(),
      error: (err: unknown) => {
        this.errorMessage.set(
          err instanceof Error ? err.message : 'No se pudo eliminar la ciudad.',
        );
      },
    });
  }
}
