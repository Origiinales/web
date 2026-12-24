<script setup lang="ts">
const { data: settings } = await useFetch('/api/settings')

const form = reactive({ name: '', email: '', eventType: '', date: '', message: '', botField: '' })
const status = ref<'idle' | 'sending' | 'sent' | 'error'>('idle')
const errorMessage = ref('')

async function submit() {
  status.value = 'sending'
  try {
    await $fetch('/api/contact', { method: 'POST', body: form })
    status.value = 'sent'
  }
  catch (e) {
    errorMessage.value = (e as { statusCode?: number }).statusCode === 400
      ? 'Revisa los datos e inténtalo de nuevo.'
      : serverMessage(e) || 'No hemos podido enviar tu mensaje. Inténtalo de nuevo o escríbenos por email.'
    status.value = 'error'
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl px-5 sm:px-8 pt-8 sm:pt-14 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
    <div class="lg:col-span-5">
      <h1 class="text-[clamp(2.75rem,1.6rem+4.2vw,5.25rem)] leading-[1.02] tracking-[-0.02em] text-balance">Hablemos de tu evento</h1>
      <p class="mt-6 text-xl leading-relaxed text-brand-soft max-w-[36ch]">
        Cuéntame qué estás celebrando y hagamos algo único.
      </p>

      <a
        v-if="settings?.whatsappNumber"
        :href="`https://wa.me/${settings.whatsappNumber}?text=Hola,%20me%20gustaría%20más%20información%20sobre...`"
        target="_blank"
        rel="noopener noreferrer"
        class="mt-9 inline-flex items-center gap-3 h-13 px-7 rounded-full bg-brand-dark text-white text-lg hover:bg-black active:scale-[0.98] transition"
      >
        <svg class="size-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.008-.57-.008-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
        Escribir por WhatsApp
      </a>

      <ul class="mt-10 space-y-3 text-xl">
        <li><a href="mailto:origiinalcreaciones@gmail.com" class="underline underline-offset-6 decoration-brand-gold decoration-2 hover:text-brand-gold-ink transition-colors break-all">origiinalcreaciones@gmail.com</a></li>
        <li><a href="https://instagram.com/origiinales" target="_blank" rel="noopener noreferrer" class="underline underline-offset-6 decoration-brand-gold decoration-2 hover:text-brand-gold-ink transition-colors">Instagram · @origiinales</a></li>
      </ul>
    </div>

    <div class="lg:col-span-7 bg-brand-lilac p-6 sm:p-10">
      <p v-if="status === 'sent'" class="text-2xl py-12 text-center" role="status">
        ¡Mensaje enviado! Te responderé lo antes posible.
      </p>
      <form v-else class="space-y-6" @submit.prevent="submit">
        <h2 class="text-3xl">Pide tu presupuesto</h2>
        <div class="hidden" aria-hidden="true">
          <input v-model="form.botField" name="bot-field" tabindex="-1" autocomplete="off">
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="space-y-2">
            <label for="name" class="block text-lg">Nombre</label>
            <input id="name" v-model="form.name" type="text" name="name" autocomplete="name" required class="field" placeholder="Tu nombre">
          </div>
          <div class="space-y-2">
            <label for="email" class="block text-lg">Email</label>
            <input id="email" v-model="form.email" type="email" name="email" autocomplete="email" required maxlength="254" class="field" placeholder="tu@email.com">
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="space-y-2">
            <label for="event-type" class="block text-lg">Tipo de evento</label>
            <div class="relative">
              <select id="event-type" v-model="form.eventType" name="event-type" class="field appearance-none pr-10">
                <option value="" disabled>Selecciona una opción</option>
                <option value="Boda">Boda</option>
                <option value="Bautizo">Bautizo</option>
                <option value="Comunión">Comunión</option>
                <option value="Cumpleaños">Cumpleaños</option>
                <option value="Otro">Otro</option>
              </select>
              <svg class="absolute right-4 top-1/2 -translate-y-1/2 size-4 text-brand-soft pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
          <div class="space-y-2">
            <label for="date" class="block text-lg">Fecha del evento</label>
            <input id="date" v-model="form.date" type="date" name="date" class="field">
          </div>
        </div>

        <div class="space-y-2">
          <label for="message" class="block text-lg">Cuéntame más</label>
          <textarea id="message" v-model="form.message" name="message" rows="5" class="field py-3 resize-y" placeholder="Detalles, ideas, número aproximado de invitados…" />
        </div>

        <p v-if="status === 'error'" class="bg-brand-pink p-4" role="alert">
          {{ errorMessage }}
        </p>

        <button
          type="submit"
          :disabled="status === 'sending'"
          class="h-14 w-full rounded-full bg-brand-dark text-white text-lg hover:bg-black active:scale-[0.99] transition cursor-pointer disabled:opacity-60"
        >
          {{ status === 'sending' ? 'Enviando…' : 'Enviar mensaje' }}
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.field {
  @apply w-full px-4 bg-white text-lg text-brand-dark placeholder:text-brand-soft focus:outline-2 focus:outline-brand-gold-ink;
}
input.field,
select.field {
  @apply h-13;
}
</style>
