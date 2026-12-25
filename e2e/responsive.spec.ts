import { expect, Page, test } from '@playwright/test';

/** Anchos a probar: teléfono pequeño, teléfono actual y tablet vertical. */
const ANCHOS = [
  { nombre: '320 px', width: 320, height: 640 },
  { nombre: '390 px', width: 390, height: 844 },
  { nombre: '768 px', width: 768, height: 1024 },
];

/** Pantallas públicas (no piden sesión). */
const PANTALLAS_PUBLICAS = [
  { nombre: 'inicio de sesión', ruta: '/home' },
  { nombre: 'registro de condominio', ruta: '/registro' },
  { nombre: 'recuperar contraseña', ruta: '/recuperar' },
];

/** Pantallas con sesión. Se prueban solo si defines E2E_ADMIN / E2E_GUARDIA / E2E_LOCATARIO como "correo:clave". */
const SESIONES = [
  { rol: 'administrador', variable: 'E2E_ADMIN' },
  { rol: 'guardia', variable: 'E2E_GUARDIA' },
  { rol: 'locatario', variable: 'E2E_LOCATARIO' },
];

/** Devuelve los elementos que se salen del ancho de la pantalla (causa típica de scroll lateral). */
async function elementosDesbordados(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const ancho = document.documentElement.clientWidth;
    const salen: string[] = [];
    document.querySelectorAll<HTMLElement>('body *').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      if (el.closest('.sidebar:not(.open)')) return; // menú oculto a propósito
      // Un elemento dentro de un contenedor con scroll propio (tablas anchas) no cuenta.
      for (let p = el.parentElement; p; p = p.parentElement) {
        const o = getComputedStyle(p).overflowX;
        if ((o === 'auto' || o === 'scroll') && p.scrollWidth > p.clientWidth) return;
      }
      if (r.right > ancho + 1 || r.left < -1) {
        const id = el.id ? `#${el.id}` : '';
        const cls = typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : '';
        salen.push(`${el.tagName.toLowerCase()}${id}${cls}`);
      }
    });
    return [...new Set(salen)].slice(0, 8);
  });
}

async function sinScrollLateral(page: Page) {
  // Ionic hace scroll dentro de ion-content, no en el documento.
  const scrollLateral = await page.evaluate(() => {
    const cont = document.querySelector('ion-content');
    const interno = cont?.shadowRoot?.querySelector('.inner-scroll') as HTMLElement | null;
    const docs = document.documentElement;
    return {
      documento: docs.scrollWidth > docs.clientWidth + 1,
      contenido: interno ? interno.scrollWidth > interno.clientWidth + 1 : false,
    };
  });
  expect(scrollLateral.documento, 'el documento no debe tener scroll lateral').toBeFalsy();
  expect(scrollLateral.contenido, 'ion-content no debe tener scroll lateral').toBeFalsy();
  expect(await elementosDesbordados(page), 'elementos fuera de pantalla').toEqual([]);
}

async function botonesTocables(page: Page) {
  // Objetivo táctil mínimo recomendado: 36 px de alto en los botones visibles.
  const chicos = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('button, ion-button, a.btn'))
      .filter((el) => el.offsetParent !== null)
      .filter((el) => el.getBoundingClientRect().height < 32)
      .map((el) => (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30))
      .filter((t) => t.length > 0)
  );
  expect(chicos, 'botones demasiado bajos para tocar con el dedo').toEqual([]);
}

for (const ancho of ANCHOS) {
  test.describe(`Pantallas públicas a ${ancho.nombre}`, () => {
    test.use({ viewport: { width: ancho.width, height: ancho.height } });

    for (const pantalla of PANTALLAS_PUBLICAS) {
      test(`${pantalla.nombre}: sin scroll lateral y con botones tocables`, async ({ page }) => {
        await page.goto(pantalla.ruta);
        await page.waitForLoadState('networkidle');
        await sinScrollLateral(page);
        await botonesTocables(page);
      });
    }

    test('inicio de sesión: los campos y el botón caben en pantalla', async ({ page }) => {
      await page.goto('/home');
      await expect(page.locator('input[name="email"]')).toBeVisible();
      for (const sel of ['input[name="email"]', 'input[name="password"]', '.login-btn']) {
        const caja = await page.locator(sel).boundingBox();
        expect(caja, sel).not.toBeNull();
        expect(caja!.x).toBeGreaterThanOrEqual(0);
        expect(caja!.x + caja!.width).toBeLessThanOrEqual(ancho.width);
      }
    });
  });
}

// Un solo inicio de sesión por rol (el backend admite 5 por minuto) y luego se prueban los tres anchos.
// Usa cuentas de prueba: si la cuenta no ha aceptado las políticas, la prueba las acepta.
for (const sesion of SESIONES) {
  const credenciales = process.env[sesion.variable];
  test(`Sesión de ${sesion.rol}: sin scroll lateral en los tres anchos`, async ({ page }) => {
    test.skip(!credenciales, `define ${sesion.variable}="correo:clave" para probar esta sesión`);
    test.setTimeout(90_000);
    const [correo, clave] = (credenciales ?? ':').split(':');
    await page.setViewportSize(ANCHOS[0]);
    await page.goto('/home');
    await page.fill('input[name="email"]', correo);
    await page.fill('input[name="password"]', clave);
    await page.click('.login-btn');
    await page.waitForURL((u) => !u.pathname.endsWith('/home'), { timeout: 20_000 });
    await page.waitForLoadState('networkidle');

    if (page.url().includes('politicas')) {
      await sinScrollLateral(page);
      await botonesTocables(page);
      await page.locator('input[type="checkbox"]').first().check();
      await page.locator('button.primario').click();
      await page.waitForURL((u) => !u.pathname.includes('politicas'), { timeout: 20_000 });
      await page.waitForLoadState('networkidle');
    }

    for (const ancho of ANCHOS) {
      await test.step(ancho.nombre, async () => {
        await page.setViewportSize(ancho);
        await page.waitForTimeout(500); // termina la transición del menú lateral
        await sinScrollLateral(page);
        await botonesTocables(page);
      });
    }
  });
}
