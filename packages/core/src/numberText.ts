/**
 * The text a NumberField writes a number as, shared by the libraries built on
 * Ark.
 *
 * Ark's number input takes its value as text and reads that text as if it had
 * been typed in the field's own locale and format. So a number has to be
 * written that way first: `String(0.25)` in a percent field reads as 0.25%, and
 * `String(1299.5)` in German reads as 12995.
 */

/**
 * A number as the field writes it, exactly as zag does: in `Intl.NumberFormat`
 * for `locale` when there is a `format`, and `String(value)` when there is
 * none. Empty for no number.
 */
export function numberText(
  value: number | null | undefined,
  locale: string,
  format?: Intl.NumberFormatOptions,
): string {
  if (value == null || Number.isNaN(value)) return "";
  return format ? new Intl.NumberFormat(locale, format).format(value) : String(value);
}

/** The text a controlled field hands its machine, kept while it is typed. */
export interface NumberFieldText {
  /** The machine says the box now holds `text`, which reads as `number`. */
  report(text: string, number: number, locale: string, format?: Intl.NumberFormatOptions): void;
  /** The text to hand the machine for a controlled `value`. */
  text(value: number | null, locale: string, format?: Intl.NumberFormatOptions): string;
}

/**
 * Keeps a controlled field's text while someone types.
 *
 * A parent that feeds each number straight back as `value` would otherwise
 * have the text rewritten on every key: "1." would lose its point and "1.2"
 * would become "$1.20". So the text is built again only when the number, the
 * locale or the format changes. Then it is what the box already holds, if
 * that reads as the same number, and the number written afresh if not.
 *
 * One per field, held for the field's lifetime.
 */
export function createNumberFieldText(): NumberFieldText {
  let box: Written | undefined;
  let given: Written | undefined;
  return {
    report(text, number, locale, format) {
      box = { text, number, key: keyOf(locale, format) };
    },
    text(value, locale, format) {
      const number = value ?? Number.NaN;
      const key = keyOf(locale, format);
      if (given && given.key === key && sameNumber(given.number, number)) return given.text;
      const text =
        box && box.key === key && sameNumber(box.number, number)
          ? box.text
          : numberText(number, locale, format);
      given = box = { text, number, key };
      return text;
    },
  };
}

interface Written {
  text: string;
  number: number;
  /** The locale and format the text is written in. */
  key: string;
}

const keyOf = (locale: string, format?: Intl.NumberFormatOptions) =>
  `${locale} ${format ? JSON.stringify(format) : ""}`;

/** No number matches no number, so an empty box or a lone "-" is kept too. */
const sameNumber = (a: number, b: number) => a === b || (Number.isNaN(a) && Number.isNaN(b));
