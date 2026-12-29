# Feedback and states

**Loading**
| Wait | Show |
| --- | --- |
| Under 100ms | Nothing |
| 100ms to 1s | The pressed control's busy state. Delay spinners by about 300ms, so fast loads don't flicker |
| 1 to 10s | Skeleton in the shape of the content, or progress |
| Over 10s | Real progress, what's happening, and permission to leave |

- Keep old content visible while refreshing. Load parts independently. Nothing jumps when content lands.
- Update at once and roll back on failure, for actions that nearly always succeed.

**Empty**
- First use: what goes here, why it's useful, and the one action that fills it.
- No results: what was searched, and how to widen it.
- Finished: say so, briefly. Nothing to do is a good state.
- No permission: say who can grant it.

**Errors**
- What happened, what it means for them, what to do next. No codes on their own and no blame.
- As close to the cause as possible: field, then section, then page. One broken panel
  shouldn't take the page down.
- Always a way on: retry, go back, contact. Keep their work.

**Success**
- Take people to what they made: scroll to the new row and focus it.
- Usually the changed screen is enough. Confirm out loud when the result isn't visible.
- Booking, paying, sending and signing in or out always get a confirmation people can see, that says what's now true.
  A closing sheet, a buzz or a screen reader announcement alone isn't one.

**Toasts**
- For results they can miss. Never the only place for an error or something to act on.
- Small, and clear of the row actions, primary button and navigation. Plain confirmations go by themselves. Only one
  with an action waits.
- One at a time, 5 seconds or more, pausing on hover and focus. Announced politely.
- With Undo, give 8 to 10 seconds, or keep undo elsewhere.

**Destructive actions**
| Can it be undone? | Do |
| --- | --- |
| Yes | Just do it, and offer Undo |
| No, small | Confirm, naming the thing: "Delete Q3 report?" with buttons Delete and Keep |
| No, large or shared | Ask them to type the name. State the consequence and the count |

- A message, payment or anything else that reaches someone can't be undone. Hold it for some seconds with a Stop, or
  say plainly that it's sent.
- Style only the final button as destructive. Focus starts on the safe one.

**Notifications**
- Interrupt only for what's urgent and theirs. Batch the rest. Settings live where it's read.
- Ask for push permission after they've seen the value, never on arrival.
- A reminder switch that's on while the system blocks it is a broken promise. Say so where the thing is due, with the way
  to fix it, and not only in settings. Cover what's late as well as what's coming.
