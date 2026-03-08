// Configuración principal de la aplicación Angular (standalone, sin NgModules)
import { ApplicationConfig } from '@angular/core';
import { provideRouter, withPreloading, PreloadAllModules } from '@angular/router';
import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './core/interceptors/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    // Registrar rutas con precarga de todos los módulos lazy al iniciar la app
    provideRouter(routes, withPreloading(PreloadAllModules)),
    // Registrar HttpClient con el interceptor que inyecta el JWT en cada petición
    provideHttpClient(withInterceptors([authInterceptor]))
  ]
};
