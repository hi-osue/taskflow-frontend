/**
 * ============================================================
 *  VALIDADORES PERSONALIZADOS DE ANGULAR
 *  Uso en FormGroup:
 *    cedula: ['', [Validators.required, cedulaEcuatoriana]]
 *    password: ['', [Validators.required, passwordSegura]]
 * ============================================================
 */
import { AbstractControl, ValidationErrors } from '@angular/forms';

/**
 * Valida una cédula ecuatoriana usando el algoritmo oficial
 * del Registro Civil del Ecuador.
 *
 * Reglas:
 *  1. Exactamente 10 dígitos numéricos
 *  2. Los 2 primeros dígitos = provincia (01 a 24)
 *  3. Dígito verificador (posición 10) calculado con módulo 10
 *
 * @returns null si es válida | { cedulaInvalida: true } si no lo es
 */
export function cedulaEcuatoriana(control: AbstractControl): ValidationErrors | null {
  const valor = control.value;

  // Si no hay valor, dejar que Validators.required lo maneje
  if (!valor) return null;

  // Debe tener exactamente 10 dígitos
  if (!/^\d{10}$/.test(valor)) return { cedulaInvalida: true };

  // Verificar que la provincia sea válida (01-24)
  const provincia = parseInt(valor.substring(0, 2), 10);
  if (provincia < 1 || provincia > 24) return { cedulaInvalida: true };

  const digitos = valor.split('').map(Number);
  const verificador = digitos[9]; // último dígito es el verificador

  // Algoritmo de módulo 10: posiciones pares se multiplican por 2
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let val = digitos[i] * (i % 2 === 0 ? 2 : 1);
    if (val > 9) val -= 9; // si el resultado supera 9, restar 9
    suma += val;
  }

  const resultado = (10 - (suma % 10)) % 10;

  // Si el dígito calculado coincide con el verificador, la cédula es válida
  return resultado === verificador ? null : { cedulaInvalida: true };
}

/**
 * Valida que una contraseña cumpla con los requisitos mínimos de seguridad:
 *  - Mínimo 8 caracteres
 *  - Al menos una letra mayúscula (A-Z)
 *  - Al menos un número (0-9)
 *
 * @returns null si cumple todos los requisitos | objeto con errores específicos
 */
export function passwordSegura(control: AbstractControl): ValidationErrors | null {
  const valor = control.value;

  // Si no hay valor, dejar que Validators.required lo maneje
  if (!valor) return null;

  const errores: ValidationErrors = {};

  // Verificar longitud mínima
  if (valor.length < 8)
    errores['minLength'] = 'La contraseña debe tener al menos 8 caracteres';

  // Verificar al menos una mayúscula
  if (!/[A-Z]/.test(valor))
    errores['mayuscula'] = 'Debe contener al menos una letra mayúscula';

  // Verificar al menos un número
  if (!/[0-9]/.test(valor))
    errores['numero'] = 'Debe contener al menos un número';

  // Retornar null si no hay errores, o el objeto de errores si los hay
  return Object.keys(errores).length > 0 ? errores : null;
}

/**
 * Valida que un campo contenga solo caracteres numéricos.
 * Útil para campos como cédula, teléfono, edad.
 *
 * @returns null si es válido | { soloNumeros: true } si contiene otros caracteres
 */
export function soloNumeros(control: AbstractControl): ValidationErrors | null {
  const valor = control.value;
  if (!valor) return null;
  return /^\d+$/.test(valor) ? null : { soloNumeros: true };
}

/**
 * Mensajes de error predefinidos para mostrar en los templates HTML.
 * Uso:  {{ VALIDATION_MSGS['cedulaInvalida'] }}
 */
export const VALIDATION_MSGS: Record<string, string> = {
  required:       'Este campo es requerido',
  email:          'El correo electrónico no es válido',
  cedulaInvalida: 'La cédula ecuatoriana no es válida',
  soloNumeros:    'Solo se permiten números',
  // Angular genera 'minlength' en minuscula con Validators.minLength()
  minlength:      'Minimo 2 caracteres requeridos',
  maxlength:      'Se excedio el maximo de caracteres permitidos',
  // passwordSegura usa sus propias claves camelCase
  minLength:      'La contrasena debe tener al menos 8 caracteres',
  mayuscula:      'Debe contener al menos una letra mayuscula',
  numero:         'Debe contener al menos un numero',
  min:            'La edad minima es 18 anos',
  max:            'La edad maxima es 80 anos',
};
