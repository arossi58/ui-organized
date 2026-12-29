# What a page says about itself

It shows in tabs, history, bookmarks, search results and every shared link. Starters leave their own text here.
Use the project's way of setting it (Next's `metadata`, a head component, the router), in one place per page.

| Piece | Rule |
| --- | --- |
| Title | This page first, then the product: "Invoice 2041 · Mossway". Under about 60 characters. Different on every page |
| Description | One or two plain sentences on what's here. Public pages only |
| `lang` | The language of the words, and it changes with them |
| Preview | `og:title`, `og:description`, `og:image`, `og:url`. The image has a whole `https` address, 1200×630, with `og:image:alt` |
| X | `twitter:card` set to `summary_large_image`. It reads the `og:` tags for the rest |
| Address | `rel="canonical"` where one page has several addresses. It matches `og:url` |
| Icon | An SVG that reads at 16px on light and dark tabs, an `.ico` or PNG fallback, and a 180×180 `apple-touch-icon` |
| `theme-color` | The colour at the top of the page, one per mode with `media` |

- **In an app, the title follows the view.** Change it on navigation and in a dialog with its own address. An unread count
  goes first: "(3) Inbox". After a failed form: "Error: Sign up".
- **The preview image is a small poster**: the name and one idea, at least 60px type, nothing important near the edges. Design it from
  the page's own system. A screenshot of the app is unreadable at that size.
- **Private pages**, previews and staging: `noindex`, and nothing personal in the title or image, since links get pasted into chats.
- **Structured data** only for what the page really shows. Never invent ratings, prices or reviews.

Check: read ten tabs side by side. Paste a link into a chat app once it's on a real address, since previews can't read localhost.
