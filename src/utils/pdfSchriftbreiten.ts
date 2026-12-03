/**
 * Breitentabelle für Helvetica in PDFs, die jsPDF schreibt.
 *
 * jsPDF schreibt mit Helvetica, ohne die Schrift einzubetten, und lässt dabei
 * die Breitentabelle (`/Widths`) weg. Der Viewer setzt dann mit seinen eigenen
 * Maßen. Das geht bei fast allen Zeichen gut, nur nicht beim Eurozeichen in
 * der PDF-Ansicht von macOS: sie setzt es nach den Adobe-Maßen 556/1000 em
 * breit, zeichnet es aber aus der Helvetica des Systems, und dort ist es
 * 744/1000 em breit. Das Zeichen ragt in das folgende Leerzeichen, aus
 * "1,90 € je Monat" wird "1,90 €je Monat", ein Komma dahinter verschwindet
 * fast. Im PDF steht das Leerzeichen trotzdem.
 *
 * Abhilfe ist eine Breitentabelle nach den Adobe-Maßen, in der das € eine
 * eigene Breite bekommt. Eine Breite, die überall genau passt, gibt es nicht:
 * Viewer mit eigener Ersatzschrift (Chrome, Acrobat) zeichnen das € so schmal
 * wie Adobe, bei 744 sähe es dort aus wie ein doppeltes Leerzeichen. 650 liegt
 * dazwischen: auf dem Mac etwas enger als ein Wortabstand, sonst etwas
 * weiter, in beiden klar getrennt, auch vor einem Komma. Gemessen wird mit
 * derselben Breite, damit rechtsbündige Spalten und Umbrüche zur Darstellung
 * passen.
 *
 * Exakt gleich in jedem Viewer würde es nur mit eingebetteter Schrift. Das
 * macht die PDFs deutlich größer und ist hier bewusst nicht gemacht.
 *
 * Die Datei importiert jsPDF nicht, auch nicht als Typ, wie `pdfText`. Sie
 * greift nur auf das zu, was jsPDF 4 dafür offenlegt (`getFontList`,
 * `internal.getFont`, den Haken `putFont`).
 */

/** Breite des Eurozeichens in Tausendstel em, siehe oben. */
export const EURO_BREITE = 650;

/** Erster und letzter Code der Tabelle, wie jsPDF sie ins PDF schreibt. */
const ERSTER_CODE = 32;
const LETZTER_CODE = 255;
const EURO_CODE = 0x80;

/**
 * Adobe-Maße (AFM der Standardschriften) in WinAnsi, Code 32 bis 255. Die
 * kursiven Schnitte haben dieselben Breiten. Unbelegte Codes stehen auf 0.
 */
const HELVETICA: readonly number[] = [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278,
    278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584,
    584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556,
    833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278,
    278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222,
    500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500,
    500, 334, 260, 334, 584, 0, 556, 0, 222, 556, 333, 1000, 556, 556, 333,
    1000, 667, 333, 1000, 0, 611, 0, 0, 222, 222, 333, 333, 350, 556, 1000, 333,
    1000, 500, 333, 944, 0, 500, 667, 278, 333, 556, 556, 556, 556, 260, 556,
    333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537,
    278, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667,
    1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778,
    778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556,
    556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556,
    556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500,
];

const HELVETICA_FETT: readonly number[] = [
    278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278,
    278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584,
    584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611,
    833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333,
    278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278,
    556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556,
    500, 389, 280, 389, 584, 0, 556, 0, 278, 556, 500, 1000, 556, 556, 333,
    1000, 667, 333, 1000, 0, 611, 0, 0, 278, 278, 500, 500, 350, 556, 1000, 333,
    1000, 556, 333, 944, 0, 500, 667, 278, 333, 556, 556, 556, 556, 280, 556,
    333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 611, 556,
    278, 333, 333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722,
    1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778,
    778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556,
    556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611,
    611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556,
];

const TABELLEN: Record<string, readonly number[]> = {
    Helvetica: HELVETICA,
    "Helvetica-Oblique": HELVETICA,
    "Helvetica-Bold": HELVETICA_FETT,
    "Helvetica-BoldOblique": HELVETICA_FETT,
};

/** Unicode der WinAnsi-Codes 0x80 bis 0x9F, 0 für unbelegt. */
const WINANSI_80_9F = [
    0x20ac, 0, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030,
    0x0160, 0x2039, 0x0152, 0, 0x017d, 0, 0, 0x2018, 0x2019, 0x201c, 0x201d,
    0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0, 0x017e,
    0x0178,
];

/** Das Unicode-Zeichen hinter einem WinAnsi-Code, sonst `undefined`. */
const unicodeVon = (code: number): number | undefined => {
    if (code >= 0x80 && code <= 0x9f) {
        return WINANSI_80_9F[code - 0x80] || undefined;
    }
    return code === 0x7f ? undefined : code;
};

/**
 * Breiten für `/FirstChar 32` bis `/LastChar 255` einer Standardschrift, mit
 * dem € auf `EURO_BREITE`. `undefined` für Schriften ohne Tabelle.
 */
export const standardBreiten = (schrift: string): number[] | undefined => {
    const tabelle = TABELLEN[schrift];
    if (!tabelle) return undefined;
    const breiten = [...tabelle];
    breiten[EURO_CODE - ERSTER_CODE] = EURO_BREITE;
    return breiten;
};

/** Was hier von einer jsPDF-Schrift gebraucht wird (nicht in den Typen). */
type JsPdfSchrift = {
    postScriptName: string;
    encoding: string;
    isStandardFont: boolean;
    objectNumber: number;
    isAlreadyPutted?: boolean;
    metadata?: {
        Unicode?: { widths?: Record<string, number> & { fof?: number } };
    };
};

type JsPdfIntern = {
    events: {
        subscribe(
            thema: "putFont",
            rueckruf: (args: {
                font: JsPdfSchrift;
                out: (zeile: string) => void;
                newObject: () => number;
            }) => void,
        ): string;
    };
    getFont(name: string, stil: string): JsPdfSchrift;
};

/** Was hier vom jsPDF-Dokument selbst gebraucht wird. */
type JsPdfDokument = {
    internal: JsPdfIntern;
    getFontList(): Record<string, string[]>;
};

const versorgt = new WeakSet<object>();

/**
 * Gibt den Helvetica-Schriften eines jsPDF-Dokuments die Breitentabelle mit.
 * Einmal direkt nach `new jsPDF(...)` aufrufen, vor dem ersten Text.
 *
 * - **Messen:** jsPDF kennt für einige WinAnsi-Zeichen keine Breite und nimmt
 *   dann einen Mittelwert, beim € und beim geschützten Leerzeichen 0,53 em.
 *   Diese Lücken füllt die Tabelle, das € bekommt `EURO_BREITE`. Die übrigen
 *   Werte von jsPDF bleiben, damit sich kein Umbruch ohne Grund verschiebt.
 * - **Schreiben:** jsPDF schreibt das Schrift-Objekt sonst ohne `/Widths`.
 *   Der Haken `putFont` ist der Weg, den jsPDF dafür vorsieht: wer dort
 *   schreibt, setzt `isAlreadyPutted`, und jsPDF lässt sein eigenes weg.
 *   Geschrieben wird bei jeder Ausgabe neu, `output()` darf mehrfach laufen.
 */
export const mitSchriftbreiten = <T extends object>(doc: T): T => {
    if (versorgt.has(doc)) return doc;
    const dokument = doc as unknown as Partial<JsPdfDokument>;
    const intern = dokument.internal;
    // Still zurückfallen statt zu werfen: globals läuft auf vielen Seiten mit
    // jsPDF-Ständen, die hier nicht getestet werden, und `getFont`, `events`
    // und `putFont` sind Interna. Fehlen sie, entsteht das PDF wie bisher,
    // nur ohne Breitentabelle. In der Verwaltung darf derselbe Code laut
    // scheitern, dort prüfen Tests ihn gegen die installierte Version.
    if (
        typeof dokument.getFontList !== "function" ||
        typeof intern?.getFont !== "function" ||
        typeof intern.events?.subscribe !== "function"
    ) {
        return doc;
    }
    versorgt.add(doc);

    try {
        // Erst der Haken, dann die Messung: scheitert die Messung, steht die
        // Tabelle trotzdem im PDF und weicht nur wie bisher etwas ab.
        intern.events.subscribe("putFont", ({ font, out, newObject }) => {
            if (!font.isStandardFont || font.encoding !== "WinAnsiEncoding") {
                return;
            }
            const breiten = standardBreiten(font.postScriptName);
            if (!breiten) return;

            font.objectNumber = newObject();
            out("<<");
            out("/Type /Font");
            out("/BaseFont /" + font.postScriptName);
            out("/Subtype /Type1");
            out("/Encoding /WinAnsiEncoding");
            out("/FirstChar " + ERSTER_CODE);
            out("/LastChar " + LETZTER_CODE);
            out("/Widths [" + breiten.join(" ") + "]");
            out(">>");
            out("endobj");
            font.isAlreadyPutted = true;
        });

        for (const [name, stile] of Object.entries(dokument.getFontList!())) {
            for (const stil of stile) {
                const schrift = intern.getFont(name, stil);
                const breiten = standardBreiten(schrift.postScriptName);
                const unicode = schrift.metadata?.Unicode;
                if (!breiten || !unicode?.widths) continue;

                const alt = unicode.widths;
                const fof = alt.fof ?? 1;
                const neu: Record<string, number> = { ...alt };
                breiten.forEach((breite, index) => {
                    const zeichen = unicodeVon(index + ERSTER_CODE);
                    if (zeichen === undefined || breite === 0) return;
                    if (neu[zeichen] === undefined || zeichen === 0x20ac) {
                        neu[zeichen] = (breite * fof) / 1000;
                    }
                });
                unicode.widths = neu;
            }
        }
    } catch {
        // Was bis hierher geklappt hat, bleibt. Das PDF entsteht in jedem Fall.
        return doc;
    }

    return doc;
};
