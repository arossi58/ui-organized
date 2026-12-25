---
"@ui-organized/angular": minor
---

Every Angular form control now works with Angular's own forms and with a plain HTML form.

- **AngleSlider, ColorPicker, DatePicker, DateRangeInput, FileUpload, Range, SignaturePad and PromptInput** take `[formControl]`, `formControlName` and `[(ngModel)]`. Bound to one they threw `Cannot read properties of null (reading 'writeValue')` (#326). Each reports its value as it changes, follows `disable()`, and is marked touched once the reader leaves it. FileUpload's value is its `File[]`, DateRangeInput's `{ start, end }`, and SignaturePad's its stroke paths. PromptInput's host is itself a `<form>`, so `[(ngModel)]` on it needs `[ngModelOptions]="{ standalone: true }"`.
- **Combobox** is marked touched when its input loses focus, and **Editable** when an edit ends by Enter or Escape as well as by a blur, so errors shown "once touched" appear for both.
- **Select** sends the value it starts with. Its hidden native select had no option selected until the value changed, so a form sent the first option, while the trigger showed the right one (#317).
- **FileUpload** sends its files. It emptied its file input after every pick, so a form sent an empty field and a required one could never be submitted (#319). The accepted files are now written back onto the input whenever the list changes, as in the other three libraries, so a removed file leaves the form too.
