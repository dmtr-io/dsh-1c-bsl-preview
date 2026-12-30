# 1C code in the document preview

![1C code highlighting and search panel in the DSH Sidebar](images/preview.png)

The plugin replaces the built-in preview for `.bsl` and `.os` files in the DSH right Sidebar: it highlights 1C syntax and adds in-file search.

## Opening a file

- Click a `.bsl` or `.os` file in the file tree or a link — the preview tab opens with highlighting.
- The toolbar shows the language (`BSL` or `OneScript`) and the **Find in file** and **Copy** buttons.
- When a tab has several renderers, choose this one from the viewer menu; turning the plugin off restores the plain text view.

## Search

- Use the **Find in file** button or `Ctrl+F` (`⌘F` on macOS) while focus is in the code area.
- `Enter` / `Shift+Enter` moves to the next / previous match; `Esc` closes the search panel.
- The **Match case** toggle changes case sensitivity; all matches are highlighted, the current one is outlined and scrolled into the centre.
- While the file is only partially loaded, search covers the loaded prefix and reports that no matches were found in the loaded content.

## Copy, wrap, and line navigation

- **Copy** copies the whole file text.
- Wrapping follows the wrap toggle in the tab header.
- Source-line links scroll to the requested line number.

## Limitations

- The renderer handles only `.bsl` and `.os`; other file types use the built-in DSH renderers.
- Search is single-line and has no regular expressions or whole-word matching.
- Highlighting is simplified and non-semantic, so exotic constructs may be coloured imprecisely.
- While the file is partially loaded, search and line navigation cover loaded lines only.

## Turning it off

Disable the plugin in **Plugins** and the preview returns to the plain text view.