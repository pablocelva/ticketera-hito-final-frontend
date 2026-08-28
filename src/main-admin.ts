import './styles/global.css';
import { AdminAuthService, promptAdminLogin } from './services/auth.service';
import { EventService } from './services/event.service';
import { AdminBoardView } from './views/adminBoard.view';

async function bootstrap(): Promise<void> {
  const view = new AdminBoardView();

  if (!AdminAuthService.isLoggedIn()) {
    const granted = await promptAdminLogin();
    if (!granted) {
      view.showMessage('Acceso denegado. Debes iniciar sesión como administrador para continuar.');
      return;
    }
  }

  view.setOnEdit((event) => view.openAdminEditor(event));

  const refresh = async (): Promise<void> => {
    view.showLoading();
    try {
      const events = await EventService.getAllEvents();
      view.renderEvents(events);
      view.renderAdminPanel(EventService.getCityOptions(events), () => void refresh());
    } catch (error) {
      console.error('[Ticketera-Admin] Error al cargar los eventos:', error);
      view.showMessage('No se pudieron cargar los eventos. Inténtalo de nuevo.');
    }
  };

  await refresh();
}

await bootstrap();