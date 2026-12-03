import { expect, test, type Page } from "@playwright/test";

// Plan, fase 4: registrarse, aceptar el aviso, contestar el cuestionario,
// abrir Hoy, terminar el bloque A y ver 1 día en Progreso.

const MAILPIT = "http://127.0.0.1:54324";

async function enlaceDeConfirmacion(correo: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const lista = await (await fetch(`${MAILPIT}/api/v1/search?query=to:${encodeURIComponent(correo)}`)).json();
    const id = lista.messages?.[0]?.ID;
    if (id) {
      const msg = await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json();
      const enlace = String(msg.HTML || msg.Text).match(/href="([^"]+verify[^"]+)"/)?.[1];
      if (enlace) return enlace.replace(/&amp;/g, "&");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No llegó el correo de confirmación a ${correo}`);
}

async function contestarCuestionario(page: Page) {
  await page.getByLabel("¿Cómo te llamas?").fill("Prueba");
  await page.getByLabel("Fecha de nacimiento").fill("1999-04-12");
  await page.getByRole("button", { name: "Siguiente" }).click();
  for (const pregunta of await page.locator("fieldset.pregunta-si-no").all()) {
    await pregunta.getByRole("radio", { name: "No", exact: true }).check();
  }
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("radio", { name: "Empezar a moverme" }).check();
  await page.getByRole("radio", { name: "15 min" }).check();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("radio", { name: /Nunca he entrenado/ }).check();
  await page.getByRole("button", { name: "Terminar" }).click();
}

test("registro → aviso → cuestionario → Hoy → bloque A → Progreso", async ({ page }) => {
  const correo = `e2e-${Date.now()}@higanbana.test`;

  await page.goto("/");
  await page.getByRole("link", { name: "Crear cuenta gratis" }).click();
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña").fill("ClaveSegura123");
  await page.getByRole("checkbox", { name: "Tengo 18 años o más." }).check();
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/revisa-tu-correo/, { timeout: 30_000 });

  await page.goto(await enlaceDeConfirmacion(correo));
  await expect(page.getByRole("heading", { name: "Tu privacidad" })).toBeVisible({ timeout: 20_000 });
  await page.getByRole("checkbox", { name: /Leí y acepto/ }).check();
  await page.getByRole("checkbox", { name: /consentimiento expreso/ }).check();
  await page.getByRole("button", { name: "Continuar" }).click();

  await contestarCuestionario(page);

  // Hoy: si toca descanso, se adelanta la siguiente sesión.
  await expect(page.getByText("Hola, Prueba")).toBeVisible();
  const adelantar = page.getByRole("link", { name: /Adelantar la del/ });
  if (await adelantar.isVisible()) {
    await adelantar.click();
  } else {
    await page.getByRole("button", { name: "Listo" }).waitFor({ state: "visible", timeout: 2000 }).catch(() => {});
    await page.getByRole("link", { name: "Empezar" }).click();
  }

  // Con 15 minutos solo hay bloque A: se completa ejercicio por ejercicio.
  for (let i = 0; i < 10; i++) {
    if (await page.getByRole("heading", { name: "¡Sesión completa!" }).isVisible()) break;
    await page.getByRole("radio", { name: "Bien" }).check();
    await page.getByRole("button", { name: "Listo, siguiente" }).click();
    await page.waitForTimeout(300);
  }
  await expect(page.getByRole("heading", { name: "¡Sesión completa!" })).toBeVisible();

  await page.getByRole("link", { name: "Ver mi progreso" }).click();
  await expect(page.getByTestId("total-dias")).toHaveText("1");
});

test("una persona menor de 18 no puede usar la app", async ({ page }) => {
  const correo = `e2e-menor-${Date.now()}@higanbana.test`;
  await page.goto("/registro");
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña").fill("ClaveSegura123");
  await page.getByRole("checkbox", { name: "Tengo 18 años o más." }).check();
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/revisa-tu-correo/, { timeout: 30_000 });
  await page.goto(await enlaceDeConfirmacion(correo));
  await page.getByRole("checkbox", { name: /Leí y acepto/ }).check();
  await page.getByRole("checkbox", { name: /consentimiento expreso/ }).check();
  await page.getByRole("button", { name: "Continuar" }).click();
  const hace17 = `${new Date().getFullYear() - 17}-01-01`;
  await page.getByLabel("¿Cómo te llamas?").fill("Menor");
  await page.getByLabel("Fecha de nacimiento").fill(hace17);
  await page.getByRole("button", { name: "Siguiente" }).click();
  for (const pregunta of await page.locator("fieldset.pregunta-si-no").all()) {
    await pregunta.getByRole("radio", { name: "No", exact: true }).check();
  }
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("radio", { name: "Empezar a moverme" }).check();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("radio", { name: /Nunca he entrenado/ }).check();
  await page.getByRole("button", { name: "Terminar" }).click();
  await expect(page.getByRole("heading", { name: "Solo para mayores de 18" })).toBeVisible();
});

test("quien marcó síntomas al esfuerzo puede corregir sus respuestas", async ({ page }) => {
  const correo = `e2e-sintomas-${Date.now()}@higanbana.test`;
  await page.goto("/registro");
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña").fill("ClaveSegura123");
  await page.getByRole("checkbox", { name: "Tengo 18 años o más." }).check();
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/revisa-tu-correo/, { timeout: 30_000 });
  await page.goto(await enlaceDeConfirmacion(correo));
  await page.getByRole("checkbox", { name: /Leí y acepto/ }).check();
  await page.getByRole("checkbox", { name: /consentimiento expreso/ }).check();
  await page.getByRole("button", { name: "Continuar" }).click();

  // Primera vez: "Sí" a síntomas con esfuerzo
  await page.getByLabel("¿Cómo te llamas?").fill("Itza");
  await page.getByLabel("Fecha de nacimiento").fill("1998-03-02");
  await page.getByRole("button", { name: "Siguiente" }).click();
  for (const pregunta of await page.locator("fieldset.pregunta-si-no").all()) {
    const sintomas = (await pregunta.textContent())?.includes("dolor en el pecho");
    await pregunta.getByRole("radio", { name: sintomas ? "Sí" : "No", exact: true }).check();
  }
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("radio", { name: "Empezar a moverme" }).check();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("radio", { name: /Nunca he entrenado/ }).check();
  await page.getByRole("button", { name: "Terminar" }).click();
  await expect(page.getByRole("heading", { name: "Antes de empezar, consulta" })).toBeVisible();

  // Corrige: el nombre ya viene lleno; la seguridad se vuelve a contestar
  await page.getByRole("button", { name: "Cambiar mis respuestas" }).click();
  await expect(page.getByLabel("¿Cómo te llamas?")).toHaveValue("Itza");
  await page.getByRole("button", { name: "Siguiente" }).click();
  for (const pregunta of await page.locator("fieldset.pregunta-si-no").all()) {
    await pregunta.getByRole("radio", { name: "No", exact: true }).check();
  }
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Terminar" }).click();
  await expect(page.getByText("Hola, Itza")).toBeVisible();
});
