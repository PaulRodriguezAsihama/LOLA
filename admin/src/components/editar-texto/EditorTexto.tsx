'use client'

import React, { useEffect } from 'react'
import { useEditor, EditorContent, Editor } from '@tiptap/react'
import { StarterKit } from '@tiptap/starter-kit'
import { Underline } from '@tiptap/extension-underline'
import { Link } from '@tiptap/extension-link'
import { Divider, IconButton, Tooltip } from '@mui/material'
import FormatBoldIcon from '@mui/icons-material/FormatBold'
import FormatItalicIcon from '@mui/icons-material/FormatItalic'
import FormatUnderlinedIcon from '@mui/icons-material/FormatUnderlined'
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted'
import FormatListNumberedIcon from '@mui/icons-material/FormatListNumbered'
import FormatQuoteIcon from '@mui/icons-material/FormatQuote'
import CodeIcon from '@mui/icons-material/Code'
import TextFieldsIcon from '@mui/icons-material/TextFields'
import FormatClearIcon from '@mui/icons-material/FormatClear'

interface MenuBarProps {
  editor: Editor | null
}

const MenuBar = ({ editor }: MenuBarProps) => {
  if (!editor) return null

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
      <Tooltip title='Negrita'>
        <IconButton
          onMouseDown={e => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleBold().run()}
          color={editor.isActive('bold') ? 'primary' : 'default'}
        >
          <FormatBoldIcon />
        </IconButton>
      </Tooltip>

      <Tooltip title='Cursiva'>
        <IconButton
          onMouseDown={e => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          color={editor.isActive('italic') ? 'primary' : 'default'}
        >
          <FormatItalicIcon />
        </IconButton>
      </Tooltip>

      <Tooltip title='Subrayado'>
        <IconButton
          onMouseDown={e => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          color={editor.isActive('underline') ? 'primary' : 'default'}
        >
          <FormatUnderlinedIcon />
        </IconButton>
      </Tooltip>

      <Tooltip title='Encabezado (H1)'>
        <IconButton
          onMouseDown={e => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          color={editor.isActive('heading', { level: 1 }) ? 'primary' : 'default'}
        >
          <TextFieldsIcon style={{ fontSize: '1.2rem' }} />
        </IconButton>
      </Tooltip>

      <Tooltip title='Encabezado (H2)'>
        <IconButton
          onMouseDown={e => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          color={editor.isActive('heading', { level: 2 }) ? 'primary' : 'default'}
        >
          <TextFieldsIcon style={{ fontSize: '1rem' }} />
        </IconButton>
      </Tooltip>

      <Tooltip title='Encabezado (H3)'>
        <IconButton
          onMouseDown={e => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          color={editor.isActive('heading', { level: 3 }) ? 'primary' : 'default'}
        >
          <TextFieldsIcon style={{ fontSize: '0.85rem' }} />
        </IconButton>
      </Tooltip>

      <Tooltip title='Lista con viñetas'>
        <IconButton
          onMouseDown={e => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          color={editor.isActive('bulletList') ? 'primary' : 'default'}
        >
          <FormatListBulletedIcon />
        </IconButton>
      </Tooltip>

      <Tooltip title='Lista enumerada'>
        <IconButton
          onMouseDown={e => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          color={editor.isActive('orderedList') ? 'primary' : 'default'}
        >
          <FormatListNumberedIcon />
        </IconButton>
      </Tooltip>

      <Tooltip title='Cita'>
        <IconButton
          onMouseDown={e => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          color={editor.isActive('blockquote') ? 'primary' : 'default'}
        >
          <FormatQuoteIcon />
        </IconButton>
      </Tooltip>

      <Tooltip title='Código'>
        <IconButton
          onMouseDown={e => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          color={editor.isActive('codeBlock') ? 'primary' : 'default'}
        >
          <CodeIcon />
        </IconButton>
      </Tooltip>

      <Tooltip title='Quitar formato'>
        <IconButton
          onMouseDown={e => e.preventDefault()}
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
        >
          <FormatClearIcon />
        </IconButton>
      </Tooltip>
    </div>
  )
}
interface EditorTextoProps {
  onContentChange: (html: string) => void
  onEditorBlur?: (html: string) => void
  initialHtml?: string
}

const EditorTexto = ({ onContentChange, onEditorBlur, initialHtml = '' }: EditorTextoProps) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Link.configure({
        openOnClick: false
      })
    ],
    content: initialHtml,
    editorProps: {
      attributes: {
        class: 'prose prose-md sm:prose lg:prose-lg focus:outline-none max-w-none min-h-[200px]'
      }
    },
    onUpdate: ({ editor }) => {
      onContentChange(editor.getHTML())
    },
    onBlur: ({ editor }) => {
      setTimeout(() => {
        if (!editor.options.element.contains(document.activeElement)) {
          onEditorBlur?.(editor.getHTML())
        }
      }, 0)
    }
  })
  useEffect(() => {
    if (editor && initialHtml) {
      const currentHtml = editor.getHTML()
      if (initialHtml !== currentHtml) {
        editor.commands.setContent(initialHtml)
      }
    }
  }, [editor, initialHtml])

  if (!editor) return null

  return (
    <div style={{ border: '1px solid #ccc', padding: '1rem', width: '100%' }}>
      <MenuBar editor={editor} />
      <Divider sx={{ my: 2 }} />
      <EditorContent editor={editor} />

      <style jsx global>{`
        .ProseMirror h1 {
          font-size: 1.8rem;
          margin-bottom: 0.5rem;
        }
        .ProseMirror h2 {
          font-size: 1.5rem;
          margin-bottom: 0.5rem;
        }
        .ProseMirror h3 {
          font-size: 1.2rem;
          margin-bottom: 0.5rem;
        }
        .ProseMirror ul {
          list-style: disc;
          margin-left: 1.5rem;
          margin-bottom: 1rem;
        }
        .ProseMirror ol {
          list-style: decimal;
          margin-left: 1.5rem;
          margin-bottom: 1rem;
        }
        .ProseMirror blockquote {
          border-left: 4px solid var(--mui-palette-divider);
          padding-left: 1rem;
          color: var(--mui-palette-text-secondary);
          margin-left: 0;
          margin-right: 0;
          font-style: italic;
        }
      `}</style>
    </div>
  )
}

export default EditorTexto
