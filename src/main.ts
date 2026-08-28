import './styles/global.css';
import { EventService } from './services/event.service';
import { EventBoardView } from './views/eventBoard.view';
import { createFooterElement } from './components/Footer';
import {
  applyEventFilter,
  getAvailableCities,
  getAvailableStatuses,
  type EventFilter,
} from './utils/event.filter.utils';
import { filterToQuery, queryToFilter } from './utils/url.filter.utils';
import type { Event } from './models';

async function bootstrap(): Promise<void> {
  const view = new EventBoardView();
  const footerContainer = document.getElementById('contenedor-footer');
  footerContainer?.replaceChildren(createFooterElement());

  let currentEvents: Event[] = [];
  let filter: EventFilter = queryToFilter(window.location.search);

  const updateUrl = (next: EventFilter): void => {
    const query = filterToQuery(next);
    const url = query === '' ? window.location.pathname : `?${query}`;
    window.history.replaceState(null, '', url);
  };

  const render = (): void => {
    const visible = applyEventFilter(currentEvents, filter);
    view.renderFilterBar(
      getAvailableCities(currentEvents),
      getAvailableStatuses(currentEvents),
      filter,
      (nextFilter) => {
        filter = nextFilter;
        updateUrl(filter);
        render();
      },
    );
    view.renderEvents(visible);
  };

  const refresh = async (): Promise<void> => {
    view.showLoading();
    try {
      currentEvents = await EventService.getAllEvents();
    } catch (error) {
      console.error('[Ticketera] Error crítico durante la inicialización:', error);
      view.showError(
        'No pudimos cargar la cartelera en este momento. Verifica tu conexión e inténtalo de nuevo.',
        () => void refresh(),
      );
      return;
    }
    render();
  };

  await refresh();
}

await bootstrap();