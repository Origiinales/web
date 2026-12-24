// Before the response, so the shop already shows the change when the panel says it is saved
export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook('beforeResponse', async (event) => {
    if (event.method !== 'GET' && /^\/api\/admin\/(products|categories|settings)\b/.test(event.path)) await updatePublicStore()
  })
})
