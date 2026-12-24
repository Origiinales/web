<script setup lang="ts">
useHead({ title: 'Desistir del contrato | Origiinales' })

const route = useRoute()
const form = reactive({ orderNumber: String(route.query.pedido ?? ''), name: '', email: '', details: '' })
const step = ref<'form' | 'review' | 'sent'>('form')
const sending = ref(false)
const errorMessage = ref('')
const receipt = ref<{ createdAt: string, emailError: boolean }>()

function review() {
  errorMessage.value = ''
  step.value = 'review'
}

async function confirmWithdrawal() {
  sending.value = true
  try {
    receipt.value = await $fetch('/api/withdrawals', { method: 'POST', body: form })
    step.value = 'sent'
  }
  catch (e) {
    const { statusCode } = e as { statusCode?: number }
    errorMessage.value = statusCode === 400
      ? 'Revisa los datos e inténtalo de nuevo.'
      : ((statusCode === 422 || statusCode === 429) && serverMessage(e)) || 'No hemos podido registrar tu desistimiento. Inténtalo de nuevo o escríbenos por email.'
    step.value = 'form'
  }
  finally {
    sending.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl px-5 sm:px-8 pt-8 sm:pt-14 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
    <div class="lg:col-span-5">
      <h1 class="text-[clamp(2.75rem,1.6rem+4.2vw,5.25rem)] leading-[1.02] tracking-[-0.02em] text-balance">Desistir del contrato</h1>
      <p class="mt-6 text-xl leading-relaxed text-brand-soft max-w-[40ch]">
        Tienes 14 días naturales desde que recibes tu pedido para devolverlo, sin dar explicaciones.
      </p>
      <p class="mt-4 text-xl leading-relaxed text-brand-soft max-w-[40ch]">
        Los productos personalizados no admiten desistimiento. Tienes todos los detalles en las
        <NuxtLink to="/legal/condiciones-de-venta#desistimiento" class="underline underline-offset-6 decoration-brand-gold decoration-2 hover:text-brand-gold-ink transition-colors">condiciones de venta</NuxtLink>.
      </p>
      <p class="mt-4 text-xl leading-relaxed text-brand-soft max-w-[40ch]">
        También puedes escribir a
        <a href="mailto:origiinalcreaciones@gmail.com" class="underline underline-offset-6 decoration-brand-gold decoration-2 hover:text-brand-gold-ink transition-colors break-all">origiinalcreaciones@gmail.com</a>.
      </p>
    </div>

    <div class="lg:col-span-7 bg-brand-lilac p-6 sm:p-10">
      <div v-if="step === 'sent' && receipt" role="status" class="space-y-4 text-xl">
        <h2 class="text-3xl">Hemos recibido tu desistimiento</h2>
        <p>Pedido {{ form.orderNumber }}, presentado el {{ formatDateTime(receipt.createdAt) }}.</p>
        <p v-if="receipt.emailError" class="bg-brand-pink p-4">
          Ha quedado registrado, pero no hemos podido enviarte el acuse de recibo. Guarda una captura de esta página y escríbenos por email para que te lo mandemos.
        </p>
        <p v-else>Te hemos enviado un acuse de recibo a {{ form.email }}. Te escribiremos para explicarte cómo devolverlo.</p>
      </div>

      <div v-else-if="step === 'review'" class="space-y-6">
        <h2 class="text-3xl">Revisa los datos</h2>
        <dl class="space-y-3 text-xl">
          <div><dt class="text-lg text-brand-soft">Número de pedido</dt><dd>{{ form.orderNumber }}</dd></div>
          <div><dt class="text-lg text-brand-soft">Nombre</dt><dd>{{ form.name }}</dd></div>
          <div><dt class="text-lg text-brand-soft">Email para el acuse de recibo</dt><dd class="break-all">{{ form.email }}</dd></div>
          <div><dt class="text-lg text-brand-soft">Qué devuelves</dt><dd class="whitespace-pre-line">{{ form.details.trim() || 'Todo el pedido' }}</dd></div>
        </dl>
        <button type="button" class="h-14 w-full rounded-full bg-brand-dark text-white text-lg hover:bg-black active:scale-[0.99] transition cursor-pointer disabled:opacity-60" :disabled="sending" @click="confirmWithdrawal">
          Confirmar desistimiento
        </button>
        <button type="button" class="h-11 px-2 underline underline-offset-4 cursor-pointer" :disabled="sending" @click="step = 'form'">Cambiar los datos</button>
      </div>

      <form v-else class="space-y-6" @submit.prevent="review">
        <h2 class="text-3xl">Tu pedido</h2>
        <p v-if="errorMessage" class="bg-brand-pink p-4" role="alert">{{ errorMessage }}</p>
        <div class="space-y-2">
          <label for="order-number" class="block text-lg">Número de pedido</label>
          <input id="order-number" v-model.trim="form.orderNumber" required maxlength="30" autocomplete="off" class="field" placeholder="ORI-00000-XXXXXXXX" aria-describedby="order-number-help">
          <p id="order-number-help" class="text-brand-soft">Cópialo entero del email de confirmación. Si no lo encuentras, escríbenos por email.</p>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="space-y-2">
            <label for="name" class="block text-lg">Nombre</label>
            <input id="name" v-model.trim="form.name" required maxlength="100" autocomplete="name" class="field">
          </div>
          <div class="space-y-2">
            <label for="email" class="block text-lg">Email con el que compraste</label>
            <input id="email" v-model.trim="form.email" type="email" required maxlength="254" autocomplete="email" class="field">
          </div>
        </div>
        <div class="space-y-2">
          <label for="details" class="block text-lg">Si solo devuelves una parte, dinos qué (opcional)</label>
          <textarea id="details" v-model="form.details" rows="3" maxlength="1000" class="field py-3 resize-y" />
        </div>
        <button type="submit" class="h-14 w-full rounded-full bg-brand-dark text-white text-lg hover:bg-black active:scale-[0.99] transition cursor-pointer">
          Continuar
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
input.field {
  @apply h-13;
}
</style>
