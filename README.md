SATO_Label_Generator_Service
==============

SATO Label Printer Emulator: https://trehoffman.github.io/SATO_Label_Generator_Service/

A static HTML/JavaScript/CSS page that renders SATO printer command (SBPL) label data as a preview in the browser. No server is required; open `index.html` directly or serve the folder from any static host such as GitHub Pages.

## Using it

- Type or paste SBPL code in the editor. Commands are highlighted, unknown ones are underlined in red, and the label redraws as you type.
- **Notation** switches between Non-Standard (`^A`) and Standard (`<A>`) code and converts the editor's code.
- **Load an example** and **Insert a command** fill the editor; the panel under the editor shows the format of the command at the cursor, with a link to its page in the reference.
- **Open file**, **Copy code** and **Download code** move code in and out; files of real printer data (ESC bytes) open as Standard code.
- Each label can be saved as SVG or as a PNG with one pixel per printer dot. The zoom buttons include an approximate actual size.
- The editor's code is kept in the browser between visits.

## Files

- `index.html`: the emulator page
- `js/sato-label-printer-emulator.js`: page UI and example labels
- `js/sato-label.js`: SBPL interpreter (renders each label as SVG in printer dots) and label builder
- `js/sato-barcode.js`: barcode, QR Code and Data Matrix encoders
- `js/sato-command-help.js`: command formats and parameter names taken from the programming reference, shown in the editor's hint panel
- `js/JsBarcode.all.min.js`: barcode library used for EAN/UPC, CODE128, MSI and UPC add-ons
- `css/sato-label-printer-emulator.css`: page styles, with light and dark themes
- `docs/CL4NX Programming Reference.pdf`: SATO programming reference
