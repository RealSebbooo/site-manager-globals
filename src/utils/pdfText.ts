/**
 * Text so herrichten, dass er in einem PDF mit Standardschrift heil ankommt.
 *
 * jsPDF schreibt ohne eingebettete Schrift mit Helvetica, einer der vierzehn
 * Standardschriften. Die kennt nur die Kodierung WinAnsi: ASCII, Latin-1 mit
 * allen Umlauten und dem ß, dazu ein paar typografische Zeichen wie
 * Gedankenstrich, deutsche Anführungszeichen und das Eurozeichen. Steht in
 * einer Zeichenkette auch nur ein Zeichen darüber hinaus, schaltet jsPDF die
 * ganze Zeichenkette auf Zwei-Byte-Ausgabe um. Mit Standardschrift wird daraus
 * Zeichensalat, und zwar die ganze Zeile, nicht nur das eine Zeichen. pdf-lib
 * bricht in diesem Fall mit einem Fehler ab.
 *
 * Der häufigste Auslöser sind gar keine exotischen Zeichen, sondern Umlaute
 * in zerlegter Form: "u" plus kombinierendes Trema (U+0308) statt "ü". So
 * kommen Texte aus macOS, aus PDFs und aus manchen Webformularen. Darum steht
 * `normalize("NFC")` vorn, es setzt solche Paare wieder zu einem Zeichen
 * zusammen. Was danach noch außerhalb von WinAnsi liegt, wird ersetzt, wo es
 * einen sinnvollen Ersatz gibt, und sonst weggelassen.
 *
 * Text, der schon passt (ASCII, Umlaute als ein Zeichen), bleibt unverändert.
 * Die Datei braucht jsPDF nicht, `pdfText` geht auch mit pdf-lib.
 */

/** Die Zeichen von WinAnsi oberhalb von ASCII, die nicht in Latin-1 liegen. */
const WINANSI_EXTRA = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");

const istWinAnsi = (zeichen: string): boolean => {
    const code = zeichen.codePointAt(0) ?? 0;
    return (
        zeichen === "\n" ||
        (code >= 0x20 && code <= 0x7e) ||
        (code >= 0xa0 && code <= 0xff) ||
        WINANSI_EXTRA.has(zeichen)
    );
};

/** Ersatz für Zeichen, die WinAnsi nicht kennt, aber oft vorkommen. */
const ERSATZ: Record<string, string> = {
    "\t": " ",
    "\r": "",
    "\u2010": "-", // Bindestrich
    "\u2011": "-", // geschützter Bindestrich
    "\u2012": "\u2013", // Ziffernstrich wird Halbgeviertstrich
    "\u2015": "\u2014", // Querstrich wird Geviertstrich
    "\u2212": "-", // Minuszeichen
    "\u2192": "->",
    "\u2190": "<-",
    "\u21d2": "=>",
    "\u2264": "<=",
    "\u2265": ">=",
    "\u2260": "!=",
    "\u2248": "~",
    "\u2713": "x", // Häkchen
    "\u2714": "x",
    "\u2717": "-",
    "\u1e9e": "SS", // großes ß
    "\u0141": "L",
    "\u0142": "l",
    "\u0110": "D",
    "\u0111": "d",
    "\u2032": "'",
    "\u2033": '"',
};

/** Ersatz für ein einzelnes Zeichen außerhalb von WinAnsi, sonst leer. */
const ersetze = (zeichen: string): string => {
    const fest = ERSATZ[zeichen];
    if (fest !== undefined) return fest;

    // Alle Arten von Leerzeichen (schmal, geschützt schmal, Geviert …).
    if (/^[\u2000-\u200a\u202f\u205f\u3000]$/.test(zeichen)) return " ";

    // Buchstaben mit Akzent, die WinAnsi nicht hat ("č", "ő"): ohne Akzent.
    // Auch Ligaturen ("ﬁ") zerfallen hier in ihre Buchstaben.
    const zerlegt = zeichen.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
    if (zerlegt && zerlegt !== zeichen && [...zerlegt].every(istWinAnsi)) {
        return zerlegt;
    }

    return "";
};

/**
 * Gibt den Text so zurück, dass jedes Zeichen in WinAnsi liegt. Umlaute und
 * ß bleiben, wie sie sind; zerlegte Umlaute werden zusammengesetzt.
 */
export const pdfText = (text: string | null | undefined): string => {
    const zusammen = (text ?? "").normalize("NFC");
    let ergebnis = "";
    for (const zeichen of zusammen) {
        ergebnis += istWinAnsi(zeichen) ? zeichen : ersetze(zeichen);
    }
    return ergebnis;
};

const saeubere = (text: unknown): unknown =>
    typeof text === "string"
        ? pdfText(text)
        : Array.isArray(text)
          ? text.map(saeubere)
          : text;

/**
 * Die Methoden eines jsPDF-Dokuments, die Text annehmen. Nur Methoden des
 * Dokuments selbst: jspdf-autotable schreibt und misst über genau diese, die
 * Tabellen sind damit mit abgedeckt.
 */
const TEXT_METHODEN = [
    "text",
    "splitTextToSize",
    "getTextWidth",
    "getStringUnitWidth",
] as const;

/**
 * Hängt `pdfText` vor alle Textmethoden eines jsPDF-Dokuments. Einmal direkt
 * nach `new jsPDF(...)` aufrufen, dann ist jeder Text auf diesem Dokument
 * abgedeckt, auch der aus Hilfsfunktionen und aus `autoTable`. Gemessen wird
 * derselbe Text, der hinterher geschrieben wird, sonst stimmen Umbruch und
 * rechtsbündige Spalten nicht.
 *
 * Gesäubert wird nur das erste Argument, also der Text selbst. Optionen und
 * Koordinaten gehen unverändert durch; wer Text in einer Option übergibt,
 * muss ihn selbst über `pdfText` schicken.
 */
export const mitPdfText = <T extends object>(doc: T): T => {
    const offen = doc as unknown as Record<
        string,
        (text: unknown, ...rest: unknown[]) => unknown
    >;

    for (const name of TEXT_METHODEN) {
        const original = offen[name];
        if (typeof original !== "function") continue;
        offen[name] = function (this: unknown, text, ...rest) {
            return original.call(this, saeubere(text), ...rest);
        };
    }

    return doc;
};
