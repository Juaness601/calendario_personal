# AgendaJ✨

**Tu día, en orden y sin abrumarte.**

FocusDay es una aplicación web (instalable en el celular y accesible desde el computador) pensada para organizar lo que tienes que hacer cada día sin caer en listas infinitas que solo generan estrés. 

La idea es simple: en lugar de acumular pendientes por todos lados, eliges un día en el calendario, ordenas tus tareas estrictamente por importancia del **#1 al #N** y te concentras en resolver una cosa a la vez.

---

### ¿Cómo funciona?

1. **Entras y ves tu calendario:** De un vistazo sabes qué días tienen tareas pendientes (punto ámbar) y qué días ya lograste cerrar al 100% (punto verde).
2. **Eliges un día y priorizas del 1 al N:** Todas tus tareas del día van en una sola lista numerada por importancia real. La tarea **#1** siempre se destaca arriba como tu enfoque principal para que no te distraigas con el resto.
3. **Etiquetas por área de tu vida:** Cada tarea tiene un color según lo que sea — *Cosas importantes*, *Negocios a futuro*, *Estudio*, *Oficio casa* o *Juegos* — y puedes filtrar por categoría con un toque si quieres enfocarte en un solo tema.
4. **Cierras tu día sin culpa:** Al revisar cada tarea tienes 3 opciones claras:
   * ✅ **Completa:** ¡Lograda! Pasa a tu lista de cerradas del día.
   * ❌ **Incompleta:** Queda registrada si decidiste descartarla o ya no aplica.
   * ➡️ **Continuar mañana:** Si no te alcanzó el tiempo, la pasas automáticamente al día siguiente con un clic, sin tener que volver a escribirla.

---

### Sincronización y uso en celular 📱💻

* **En tu celular:** Ábrela desde el navegador (Chrome o Safari) y dale a **"Agregar a pantalla de inicio"**. Quedará instalada con su propio ícono como cualquier otra app.
* **Entre dispositivos:** Al conectar tu cuenta, lo que anotes desde el computador aparecerá al instante en tu teléfono (y si aún no conectas la nube, igual funciona guardando todo en tu navegador).

---

### Tecnologías detrás del proyecto

* **Interfaz:** Next.js, React y Tailwind CSS (diseño *Mobile-First* y soporte PWA).
* **Base de datos y autenticación:** Supabase (PostgreSQL + Auth + Realtime) con respaldo automático en `localStorage`.
* **Despliegue:** Vercel.
