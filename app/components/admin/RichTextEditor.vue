<script setup lang="ts">
import { EditorContent, useEditor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'

const model = defineModel<string>({ default: '' })

const editor = useEditor({
  content: model.value,
  extensions: [
    StarterKit.configure({
      heading: false,
      blockquote: false,
      codeBlock: false,
      code: false,
      horizontalRule: false,
      strike: false,
      underline: false,
      link: { openOnClick: false },
    }),
  ],
  editorProps: { attributes: { class: 'prose max-w-none min-h-32 px-3 py-2 focus:outline-none', 'aria-label': 'Descripción' } },
  onUpdate: ({ editor }) => {
    model.value = editor.isEmpty ? '' : editor.getHTML()
  },
})

watch(model, (value) => {
  if (editor.value && value !== editor.value.getHTML()) editor.value.commands.setContent(value, { emitUpdate: false })
})

function setLink() {
  if (!editor.value) return
  const current = editor.value.getAttributes('link').href as string | undefined
  const url = prompt('Dirección del enlace (déjala vacía para quitarlo)', current ?? 'https://')
  if (url === null) return
  const chain = editor.value.chain().focus().extendMarkRange('link')
  if (url.trim() === '') chain.unsetLink().run()
  else chain.setLink({ href: url.trim() }).run()
}

const btn = (active: boolean) => ['rounded px-2 py-1 text-sm hover:bg-brand-pink focus:outline-none focus:ring-2 focus:ring-brand-gold', active ? 'bg-brand-pink font-semibold' : '']
</script>

<template>
  <ClientOnly>
    <div v-if="editor" class="rounded-md border border-gray-300 bg-white focus-within:border-brand-gold">
      <div class="flex flex-wrap gap-1 border-b border-gray-200 p-1">
        <button type="button" :class="btn(editor.isActive('bold'))" aria-label="Negrita" @click="editor.chain().focus().toggleBold().run()"><strong>N</strong></button>
        <button type="button" :class="btn(editor.isActive('italic'))" aria-label="Cursiva" @click="editor.chain().focus().toggleItalic().run()"><em>C</em></button>
        <button type="button" :class="btn(editor.isActive('bulletList'))" aria-label="Lista" @click="editor.chain().focus().toggleBulletList().run()">• Lista</button>
        <button type="button" :class="btn(editor.isActive('orderedList'))" aria-label="Lista numerada" @click="editor.chain().focus().toggleOrderedList().run()">1. Lista</button>
        <button type="button" :class="btn(editor.isActive('link'))" aria-label="Enlace" @click="setLink">Enlace</button>
      </div>
      <EditorContent :editor="editor" />
    </div>
    <template #fallback>
      <p class="text-sm text-gray-500">Cargando el editor…</p>
    </template>
  </ClientOnly>
</template>
