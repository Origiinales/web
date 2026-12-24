export default defineNuxtRouteMiddleware(() => {
  const { loggedIn } = useUserSession()
  if (loggedIn.value) return
  if (import.meta.dev && useRuntimeConfig().public.devLogin) return navigateTo('/auth/dev', { external: true })
  return navigateTo('/admin/login')
})
